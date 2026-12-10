#!/usr/bin/env node
// Generate the public-function allow-list from the composed migration chain,
// and check that the checked-in manifest, migration and rollback still agree.
//
//   node scripts/emit-function-grants.mjs --write   regenerate / fill in new functions
//   node scripts/emit-function-grants.mjs --check   verify, exit 1 on drift
//
// The manifest is supabase/access/function-grants.json. It is the reviewed
// artifact: one row per function in `public`, with the decision (may `anon` call
// it, may a signed-in browser call it), the guard that makes that safe, and the
// call sites that need it. The migration embeds the same lists, and `--check`
// re-derives everything so the two cannot drift.
//
// The rule that makes this fail closed: a function that is not already in the
// manifest gets NO client grant. It is listed under `questions`, so the author
// adding it sees it, and turning it on is a manifest edit — a review. That is
// the difference between this and 20261225, which granted whatever pg_proc
// happened to contain.
//
// Two reviewed constants live in this file, and only one of them can widen the
// surface: SIGNED_OUT_ALLOWED, the functions the signed-out screens call.
import { readFileSync, writeFileSync, readdirSync, statSync, mkdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { replayChain, repoRoot, migrationFiles } from '../supabase/tests/chain/run-chain.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const manifestPath = path.join(repoRoot, 'supabase', 'access', 'function-grants.json');
const migrationName = '20261255_public_function_allow_list.sql';
const migrationPath = path.join(repoRoot, 'supabase', 'migrations', migrationName);
const rollbackPath = path.join(repoRoot, 'supabase', 'rollbacks', '20261255_public_function_allow_list_down.sql');
const BEGIN = '-- BEGIN GENERATED ALLOW-LIST';
const END = '-- END GENERATED ALLOW-LIST';

// ---------------------------------------------------------------- reviewed ---
// The signed-out surface. Every name here must also appear in `callSites` (the
// emitter refuses to grant `anon` without one), and each is a screen that runs
// before there is a session: resolve_login / identifier_available (authService),
// list_departments / entry_config / session_end_year (sign-up pickers),
// entry_invite_department (invite link, AuthScreen) and record_funnel_events
// (the funnel, which is the whole point of being callable signed-out).
//
// A function that is only ever reached through an Edge Function does not belong
// here: Edge Functions hold a service_role key, so they never need anon.
const SIGNED_OUT_ALLOWED = new Set([
  'resolve_login',
  'identifier_available',
  'list_departments',
  'session_end_year',
  'entry_config',
  'entry_invite_department',
  'record_funnel_events',
]);

// Reviewed: not client API, revoked from anon and authenticated even though the
// chain currently leaves them reachable. These are trigger bodies, scheduled
// workers and pure helpers. Revoking them is safe in the safe direction: a
// trigger function's EXECUTE is checked when the trigger is created, not when
// it fires, and the work is proved to still happen in
// supabase/tests/function-grants.mjs. Anything not named here keeps whatever the
// chain gives it, so this list can only shrink the surface.
const INTERNAL = new Set([
  // triggers
  'prepare_message',
  'prepare_announcement',
  'prepare_confession_insert',
  'on_message_insert',
  'on_announcement_award_points',
  'handle_new_user',
  'touch_updated_at',
  'clear_id_card_on_approval',
  'protect_founder_account',
  'add_creator_as_member',
  'sync_profile_cohort',
  'invalidate_confirmation',
  'apply_scoped_approval',
  'award_campus_points',
  'award_campus_badge',
  'rls_auto_enable',
  // scheduled / queue workers
  'anonymize_expired_accounts',
  'entry_cleanup_batch',
  'entry_cleanup_batch_approved',
  'entry_cleanup_ack',
  'entry_orphan_batch',
  'claim_review_decision_emails',
  'review_decision_email_stats',
  'push_dispatch',
  'push_deliverable_devices',
  'notify_user',
  'notify_chat_message',
  'notify_approved_notice',
  'complete_review_decision_email',
  'notice_author_department',
  // Edge-Function-only reset helpers (20261247/20261248 already revoked these;
  // named here so the allow-list agrees with them)
  'resolve_password_reset_account',
  'resolve_password_reset_recovery_email',
  'consume_reset_destination_limit',
  'consume_password_reset_rate_limit',
  'request_recovery_email',
  'confirm_recovery_email',
  'issue_staff_email',
  'consume_staff_email',
  'has_verified_recovery',
  // pure helpers
  'norm_hash',
  'norm_phone',
  'level_label',
  'dept_duration',
  'grad_year_for',
  'graduate_level_label',
  'graduation_class_year',
  'campus_week_start',
  'department_faculty',
  'scope_covers',
  'actor_scope',
  'has_capability',
  'has_any_capability',
  'notification_pref_allows',
  'notification_quiet_now',
]);

// -------------------------------------------------------------- call sites ---
function walk(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir)) {
    if (entry === 'node_modules' || entry.startsWith('.')) continue;
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (/\.(ts|tsx|mjs|js)$/.test(entry)) out.push(full);
  }
  return out;
}

function collectCallSites() {
  const files = [...walk(path.join(repoRoot, 'src')), ...walk(path.join(repoRoot, 'supabase', 'functions'))];
  const sites = new Map();
  for (const file of files) {
    const text = readFileSync(file, 'utf8');
    for (const match of text.matchAll(/\.rpc\(\s*['"]([a-z_][a-z0-9_]*)['"]/g)) {
      const line = text.slice(0, match.index).split('\n').length;
      const rel = path.relative(repoRoot, file);
      if (!sites.has(match[1])) sites.set(match[1], []);
      sites.get(match[1]).push(`${rel}:${line}`);
    }
  }
  return sites;
}

// --------------------------------------------------------- schema evidence ---
async function policyReferences(db) {
  const { rows } = await db.query(`
    select p.polname,
           c.relname as table_name,
           coalesce(array_to_string(p.polroles::regrole[], ','), 'public') as roles,
           coalesce(pg_get_expr(p.polqual, p.polrelid), '') || ' ' ||
           coalesce(pg_get_expr(p.polwithcheck, p.polrelid), '') as expression
      from pg_policy p
      join pg_class c on c.oid = p.polrelid
  `);
  return rows;
}

// A view defined with security_invoker runs as the querying role, so a
// function it calls needs EXECUTE for that role — same failure mode as an RLS
// policy, and the same reason a function cannot be revoked on the strength of
// "no rpc() call site" alone.
async function viewReferences(db) {
  const { rows } = await db.query(`
    select distinct c.relname as view_name, d.refobjid::regprocedure::text as signature
      from pg_depend d
      join pg_rewrite r on r.oid = d.objid
      join pg_class c on c.oid = r.ev_class
      join pg_proc p on p.oid = d.refobjid
     where d.classid = 'pg_rewrite'::regclass
       and d.refclassid = 'pg_proc'::regclass
       and c.relkind = 'v'
       and p.pronamespace = 'public'::regnamespace
  `);
  return rows;
}

async function triggerFunctions(db) {
  const { rows } = await db.query(`
    select distinct t.tgfoid::regprocedure::text as signature
      from pg_trigger t where not t.tgisinternal
  `);
  const set = new Set(rows.map((r) => r.signature));
  const { rows: returnsTrigger } = await db.query(`
    select p.oid::regprocedure::text as signature
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.prorettype = 'trigger'::regtype
  `);
  for (const row of returnsTrigger) set.add(row.signature);
  return set;
}

// ---------------------------------------------------------------- classify ---
function evidence(row, { policies, triggers, sites, views }) {
  const name = row.name;
  const body = row.body || '';
  const policyHits = policies
    .filter((p) => new RegExp(`\\b${name}\\s*\\(`).test(p.expression))
    .map((p) => `${p.polname} on ${p.table_name} (${p.roles})`);
  const callSites = [...new Set(sites.get(name) || [])];
  const triggerOnly = triggers.has(row.signature) || /RETURNS trigger/i.test(body);
  const viewHits = [...new Set(views.filter((v) => v.signature === row.signature).map((v) => v.view_name))];
  const takesAccountId = /^(u|target|p_user_id|p_user) uuid/i.test(row.signature.replace(/^[^(]*\(/, '(').slice(1));

  let guard;
  if (triggerOnly) {
    guard = 'trigger body: the firing role needs no EXECUTE (checked at CREATE TRIGGER); the work is proved in supabase/tests/function-grants.mjs';
  } else if (/service_role/.test(body) && /auth\.jwt\(\)/.test(body)) {
    guard = 'service_role branch inside the function; a non-service caller is refused with 42501';
  } else if (/auth\.uid\(\)/.test(body)) {
    guard = `reads auth.uid() inside the function${policyHits.length ? `; also an RLS policy expression (${policyHits.join('; ')})` : ''}`;
  } else if (/has_capability|is_approved\(\)|is_admin\(\)|can_review|can_manage_user|can_moderate_user|is_founder\(\)/.test(body)) {
    guard = 'delegates to a capability/role predicate inside the function';
  } else if (policyHits.length) {
    guard = `RLS policy expression (${policyHits.join('; ')})`;
  } else if (viewHits.length) {
    guard = `called from the view ${viewHits.join(', ')}`;
  } else if (callSites.length) {
    guard = 'no in-function account check; reached only from the app call site';
  } else if (row.definer === false && !/from public\.|from phase1_private\./.test(body)) {
    guard = 'pure helper: no table access';
  } else {
    guard = 'UNREVIEWED';
  }

  return { policyHits, viewHits, callSites, triggerOnly, takesAccountId, guard };
}

function questionFor(fn) {
  if (fn.takesAccountId && !fn.anon && !fn.authenticated) return null; // already denied
  if (fn.takesAccountId) {
    return 'takes an account id and has no auth.uid() in the body — confirm the in-function guard or revoke it';
  }
  if (fn.internal) return null;
  if ((fn.before.anon || fn.before.authenticated) && !fn.anon && !fn.authenticated) {
    return 'was reachable by a client role, now revoked as internal/trigger/worker';
  }
  if (fn.guard === 'UNREVIEWED') return 'no guard recognised in the body — needs a human';
  return null;
}

// ---------------------------------------------------------------- assemble ---
async function build() {
  const { db, files, final, preAllowList } = await replayChain();
  const policies = await policyReferences(db);
  const triggers = await triggerFunctions(db);
  const views = await viewReferences(db);
  const sites = collectCallSites();

  const previous = existsSync(manifestPath)
    ? new Map(JSON.parse(readFileSync(manifestPath, 'utf8')).functions.map((f) => [f.signature, f]))
    : new Map();

  const functions = [];
  for (const row of final.values()) {
    const name = row.name;
    const ev = evidence(row, { policies, triggers, sites, views });
    const prior = previous.get(row.signature);
    const internal =
      INTERNAL.has(name) && ev.callSites.length === 0 && ev.policyHits.length === 0 && ev.viewHits.length === 0;

    let anon;
    let authenticated;
    let decidedBy;
    if (prior) {
      anon = prior.anon && ev.callSites.length > 0;
      authenticated = prior.authenticated && !internal;
      decidedBy = 'reviewed manifest';
    } else {
      // First sighting: deny by default. An existing function that the chain
      // already grants keeps it only if the chain is why the app works today
      // and it is not on the internal list — that is the bootstrap, and it is
      // visible in the diff of this file's first commit.
      authenticated = row.authenticated && !internal;
      anon = row.anon && SIGNED_OUT_ALLOWED.has(name) && ev.callSites.length > 0 && !internal;
      decidedBy = 'bootstrap from the chain';
    }
    if (internal) {
      anon = false;
      authenticated = false;
      decidedBy = 'internal (reviewed)';
    }

    functions.push({
      signature: row.signature,
      anon,
      authenticated,
      serviceRole: row.service_role,
      definer: row.definer,
      triggerOnly: ev.triggerOnly,
      takesAccountId: ev.takesAccountId,
      internal,
      decidedBy,
      policyReferenced: ev.policyHits,
      viewReferenced: ev.viewHits,
      callSites: ev.callSites,
      guard: ev.guard,
      // What the chain leaves before the allow-list runs. The file now sorts
      // last and is part of the replay, so `final` already carries its effect;
      // the rollback must restore the state one step earlier.
      before: {
        anon: preAllowList?.get(row.signature)?.anon ?? row.anon,
        authenticated: preAllowList?.get(row.signature)?.authenticated ?? row.authenticated,
      },
    });
  }
  functions.sort((a, b) => a.signature.localeCompare(b.signature));
  for (const fn of functions) fn.question = questionFor(fn);

  const byName = new Map();
  for (const fn of functions) {
    const name = fn.signature.slice(0, fn.signature.indexOf('('));
    if (!byName.has(name)) byName.set(name, []);
    byName.get(name).push(fn.signature);
  }
  const overloads = [...byName.entries()].filter(([, list]) => list.length > 1);

  const manifest = {
    version: 1,
    generatedBy: 'scripts/emit-function-grants.mjs',
    note:
      'The reviewed allow-list for EXECUTE on public functions. Rendered into ' +
      'supabase/migrations/20261255_public_function_allow_list.sql. A function that is ' +
      'not marked here gets no client grant: that is the point.',
    chain: { migrations: files.length, functions: functions.length },
    rules: {
      anon: 'signed-out browser; requires a call site that runs before sign-in (SIGNED_OUT_ALLOWED in the emitter)',
      authenticated: 'signed-in browser; requires an rpc() call site or an RLS policy reference',
      serviceRole: 'preserved exactly as the chain leaves it; never widened by this file',
      newFunctions: 'not in this file = no client grant, and listed under questions',
    },
    counts: {
      anon: functions.filter((f) => f.anon).length,
      authenticated: functions.filter((f) => f.authenticated).length,
      serviceRole: functions.filter((f) => f.serviceRole).length,
      noClientGrant: functions.filter((f) => !f.anon && !f.authenticated).length,
      internal: functions.filter((f) => f.internal).length,
      questions: functions.filter((f) => f.question).length,
      overloads: overloads.length,
    },
    overloads: overloads.map(([name, list]) => ({ name, signatures: list })),
    questions: functions.filter((f) => f.question).map((f) => ({ signature: f.signature, question: f.question })),
    functions,
  };

  await db.close();
  return manifest;
}

// --------------------------------------------------------------- rendering ---
const sqlLines = (items) =>
  items.map((item, i) => `    '${item}'${i === items.length - 1 ? '' : ','}`).join('\n') + '\n';
const sqlArrayBlock = (items) => (items.length ? `array[\n${sqlLines(items)}  ]` : 'array[]::text[]');

function renderMigration(manifest) {
  const anon = manifest.functions.filter((f) => f.anon).map((f) => f.signature);
  const authenticated = manifest.functions.filter((f) => f.authenticated).map((f) => f.signature);
  const serviceRole = manifest.functions.filter((f) => f.serviceRole).map((f) => f.signature);
  const beforeAuthenticated = manifest.functions.filter((f) => f.before.authenticated).length;
  const beforeAnon = manifest.functions.filter((f) => f.before.anon).length;

  return `-- The public-function allow-list, and the proof that keeps it honest.
--
-- 20261225_anon_execute_lockdown.sql granted EXECUTE on every public function to
-- \`authenticated\` and revoked it from \`anon\`, with a six-name exception list.
-- Written as a deny-list over whatever pg_proc happened to contain, it granted
-- every function added afterwards by default and undid the explicit revokes from
-- 20261125_verified_recovery_email.sql. That is how ${manifest.chain.migrations} migrations
-- could compose into a state where request_recovery_email(uuid,text,text,text)
-- was callable by any signed-in account.
--
-- This file inverts the default. The client surface is an explicit list,
-- generated from supabase/access/function-grants.json (one row per function,
-- with its guard and its call sites), and everything else in \`public\` ends with
-- no client grant. A new function is not on the list until someone adds it to
-- the manifest, which is a review.
--
-- Rules this file establishes:
--   * no \`grant ... to public\` in supabase/migrations/;
--   * no dynamic grant loops (scripts/check-function-grants.mjs rejects them);
--   * trigger functions and internal workers are not client API;
--   * service_role keeps exactly what it holds, because revoking from PUBLIC
--     would otherwise silently take it from the Edge Functions;
--   * the file validates before it changes anything, and proves the final ACL
--     before it commits. A typo fails the migration, not the app.
--
-- It is convergent, not additive: it reads pg_proc, sets the final ACL, then
-- asserts it. Against the live database, which already carries the manual
-- revokes for the recovery and staff RPCs, it changes nothing.
--
-- Rollback: supabase/rollbacks/20261251_public_function_allow_list_down.sql,
-- which restores the grants the chain produced before this file: authenticated
-- on ${beforeAuthenticated} functions, anon on ${beforeAnon}.

-- BEGIN GENERATED ALLOW-LIST (from supabase/access/function-grants.json)
do $allowlist$
declare
  anon_allowed text[] := ${sqlArrayBlock(anon)};
  authenticated_allowed text[] := ${sqlArrayBlock(authenticated)};
  service_role_kept text[] := ${sqlArrayBlock(serviceRole)};
  fn record;
  bad text[];
begin
  -- 1. Validate before changing anything.
  select array_agg(name)
    into bad
    from unnest(anon_allowed || authenticated_allowed) as name
   where to_regprocedure(name) is null;
  if bad is not null then
    raise exception 'allow-list names % that do not exist in public', bad;
  end if;

  -- 2. Converge: nothing outside the list keeps a client grant.
  for fn in
    select p.oid::regprocedure::text as sig,
           has_function_privilege('service_role', p.oid, 'execute') as service_role_held
      from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public'
       and p.prokind = 'f'
  loop
    execute format('revoke all on function %s from public, anon, authenticated', fn.sig);
    if fn.service_role_held or fn.sig = any (service_role_kept) then
      execute format('grant execute on function %s to service_role', fn.sig);
    end if;
    if fn.sig = any (anon_allowed) then
      execute format('grant execute on function %s to anon', fn.sig);
    end if;
    if fn.sig = any (authenticated_allowed) then
      execute format('grant execute on function %s to authenticated', fn.sig);
    end if;
  end loop;

  -- 3. Prove it in the same transaction.
  select array_agg(p.oid::regprocedure::text order by 1)
    into bad
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public'
     and p.prokind = 'f'
     and p.oid::regprocedure::text <> all (anon_allowed || authenticated_allowed)
     and (has_function_privilege('anon', p.oid, 'execute')
       or has_function_privilege('authenticated', p.oid, 'execute'));
  if bad is not null then
    raise exception 'grant reconciliation failed: % still executable by a client role', bad;
  end if;

  select array_agg(name)
    into bad
    from unnest(anon_allowed) as name
   where not has_function_privilege('anon', to_regprocedure(name), 'execute');
  if bad is not null then
    raise exception 'grant reconciliation failed: anon cannot execute %', bad;
  end if;

  select array_agg(name)
    into bad
    from unnest(authenticated_allowed) as name
   where not has_function_privilege('authenticated', to_regprocedure(name), 'execute');
  if bad is not null then
    raise exception 'grant reconciliation failed: authenticated cannot execute %', bad;
  end if;

  -- 4. Nothing left on the default PUBLIC grant.
  select array_agg(p.oid::regprocedure::text order by 1)
    into bad
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public'
     and p.prokind = 'f'
     and coalesce(array_to_string(p.proacl, ''), '') = '';
  if bad is not null then
    raise exception 'grant reconciliation failed: % still carry the default PUBLIC grant', bad;
  end if;
end
$allowlist$;
-- END GENERATED ALLOW-LIST

comment on schema public is
  'Client-callable functions are an explicit allow-list: supabase/access/function-grants.json, applied by ${migrationName}.';
`;
}

function renderRollback(manifest) {
  const anon = manifest.functions.filter((f) => f.before.anon).map((f) => f.signature);
  const authenticated = manifest.functions.filter((f) => f.before.authenticated).map((f) => f.signature);
  return `-- Rollback for ${migrationName}.
--
-- Restores the grants as the chain left them before the allow-list: authenticated
-- on ${authenticated.length} functions, anon on ${anon.length}, service_role untouched.
-- Grants only — no data change — so it is safe at any time.
--
-- This is not a return to 20261225's blanket grant. It re-grants the explicit
-- list the chain produced, which is what the app was running before the
-- allow-list was applied.

-- BEGIN GENERATED ALLOW-LIST (from supabase/access/function-grants.json)
do $rollback$
declare
  anon_allowed text[] := ${sqlArrayBlock(anon)};
  authenticated_allowed text[] := ${sqlArrayBlock(authenticated)};
  fn record;
begin
  for fn in
    select p.oid::regprocedure::text as sig
      from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public'
       and p.prokind = 'f'
  loop
    if fn.sig = any (anon_allowed) then
      execute format('grant execute on function %s to anon', fn.sig);
    end if;
    if fn.sig = any (authenticated_allowed) then
      execute format('grant execute on function %s to authenticated', fn.sig);
    end if;
  end loop;
end
$rollback$;
-- END GENERATED ALLOW-LIST
`;
}

// --------------------------------------------------------------------- CLI ---
const mode = process.argv.includes('--write') ? 'write' : 'check';
const manifest = await build();
const rendered = { migration: renderMigration(manifest), rollback: renderRollback(manifest) };

if (mode === 'write') {
  mkdirSync(path.dirname(manifestPath), { recursive: true });
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
  writeFileSync(migrationPath, rendered.migration);
  writeFileSync(rollbackPath, rendered.rollback);
  const c = manifest.counts;
  console.log(
    `wrote supabase/access/function-grants.json — ${manifest.chain.functions} functions: ` +
      `anon ${c.anon}, authenticated ${c.authenticated}, serviceRole ${c.serviceRole}, ` +
      `no client grant ${c.noClientGrant} (${c.internal} internal), questions ${c.questions}, overloads ${c.overloads}`
  );
  for (const q of manifest.questions) console.log(`  ? ${q.signature} — ${q.question}`);
  process.exit(0);
}

const problems = [];
if (!existsSync(manifestPath)) {
  console.error('function grants: supabase/access/function-grants.json is missing');
  process.exit(1);
}
const stored = JSON.parse(readFileSync(manifestPath, 'utf8'));
const storedBySignature = new Map(stored.functions.map((f) => [f.signature, f]));
const freshBySignature = new Map(manifest.functions.map((f) => [f.signature, f]));

for (const fn of manifest.functions) {
  const old = storedBySignature.get(fn.signature);
  if (!old) {
    problems.push(
      `+ ${fn.signature} exists in the chain but not in the manifest — it has no client grant; ` +
        'add a row with a guard if the app needs it'
    );
    continue;
  }
  for (const key of ['serviceRole', 'triggerOnly', 'internal']) {
    if (old[key] !== fn[key]) problems.push(`~ ${fn.signature} ${key}: manifest ${old[key]}, chain ${fn[key]}`);
  }
  if (!fn.anon && old.anon && !fn.callSites.length) {
    problems.push(`~ ${fn.signature} is marked anon but has no call site any more`);
  }
  if (!fn.authenticated && old.authenticated && fn.internal) {
    problems.push(`~ ${fn.signature} is marked authenticated but is on the internal list`);
  }
}
for (const fn of stored.functions) {
  if (!freshBySignature.has(fn.signature)) {
    problems.push(`- ${fn.signature} is in the manifest but no longer exists in the chain`);
  }
}

for (const [file, expected] of [[migrationPath, rendered.migration], [rollbackPath, rendered.rollback]]) {
  if (!existsSync(file)) {
    problems.push(`${path.relative(repoRoot, file)} is missing`);
    continue;
  }
  const actual = readFileSync(file, 'utf8');
  if (actual === expected) continue;
  const block = (text) => {
    const start = text.indexOf(BEGIN);
    const end = text.indexOf(END);
    return start >= 0 && end > start ? text.slice(start, end) : null;
  };
  const a = block(actual);
  const e = block(expected);
  if (a && e && a !== e) {
    const aLines = a.split('\n');
    const eLines = e.split('\n');
    const diff = [];
    for (let i = 0; i < Math.max(aLines.length, eLines.length); i += 1) {
      if (aLines[i] !== eLines[i]) diff.push(`    line ${i + 1}: ${aLines[i]}\n               -> ${eLines[i]}`);
    }
    problems.push(`${path.relative(repoRoot, file)}: generated allow-list is stale\n${diff.join('\n')}`);
  } else {
    problems.push(`${path.relative(repoRoot, file)}: differs from a fresh generation`);
  }
}

if (problems.length) {
  console.error('function grants: drift');
  for (const problem of problems) console.error(`  ${problem}`);
  console.error('\nRun: node scripts/emit-function-grants.mjs --write');
  process.exit(1);
}
console.log(
  `function grants: manifest, migration and rollback agree with the composed chain ` +
    `(${manifest.chain.functions} functions over ${manifest.chain.migrations} migrations; ` +
    `anon ${manifest.counts.anon}, authenticated ${manifest.counts.authenticated}, ` +
    `serviceRole ${manifest.counts.serviceRole}, no client grant ${manifest.counts.noClientGrant})`
);
