#!/usr/bin/env node
// Maintain a reviewed current-chain public-function ACL manifest.
// --write adds newly observed functions with no client grant; review any grant
// explicitly before checking. --check compares every role against the replay.
// Historical 20261259 migration and rollback are frozen and hash-checked;
// later functions must never be backdated into those artifacts.
import { readFileSync, writeFileSync, readdirSync, statSync, mkdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { replayChain, repoRoot } from '../supabase/tests/chain/run-chain.mjs';

const manifestPath = path.join(repoRoot, 'supabase', 'access', 'function-grants.json');
const migrationName = '20261259_public_function_allow_list.sql';
const migrationPath = path.join(repoRoot, 'supabase', 'migrations', migrationName);
const rollbackPath = path.join(repoRoot, 'supabase', 'rollbacks', '20261259_public_function_allow_list_down.sql');

// ---------------------------------------------------------------- reviewed ---
// The signed-out surface. Every name here must also appear in `callSites` (the
// emitter refuses to grant `anon` without one), and each is a screen that runs
// before there is a session: resolve_login / identifier_available (authService),
// list_departments / entry_config / session_end_year (sign-up pickers),
// and entry_invite_department (invite link, AuthScreen).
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
  'redeem_invite_code',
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
  'claim_media_deletions',
  'finish_media_deletion',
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
  'age_band_for',
  'is_minor',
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
      anon = prior.anon && SIGNED_OUT_ALLOWED.has(name) && ev.callSites.length > 0;
      authenticated = prior.authenticated && !internal;
      decidedBy = 'reviewed manifest';
    } else {
      // First sighting is denied until explicitly reviewed, even if the chain grants it.
      authenticated = false;
      anon = false;
      decidedBy = 'new function denied pending review';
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
      // Historical snapshot before 20261259; later functions have no historical entry.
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
      'Reviewed current-chain EXECUTE decisions; historical migration 20261259 is frozen separately. A new client grant requires explicit review.',
    chain: { migrations: files.length, functions: functions.length },
    rules: {
      anon: 'signed-out browser; requires a call site that runs before sign-in (SIGNED_OUT_ALLOWED in the emitter)',
      authenticated: 'signed-in browser; requires an rpc() call site or an RLS policy reference',
      serviceRole: 'preserved exactly as the chain leaves it; never widened by this file',
      newFunctions: 'not in this file = no reviewed client grant; actual grants fail the check',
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

// --------------------------------------------------------------------- CLI ---
const mode = process.argv.includes('--write') ? 'write' : 'check';
const manifest = await build();
// Historical SQL is immutable: do not backdate today’s functions into it.
const historicalHashes = new Map([[migrationPath, '1e622cbed634ad941be3ef233e010e739d1bedda28101043079a8fa29a005bc0'], [rollbackPath, '91f8e963219431657c59e6205ff6a6d2e3b5f698d1ea9db3c1e1b45eeccb5136']]);

if (mode === 'write') {
  mkdirSync(path.dirname(manifestPath), { recursive: true });
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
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

for (const [file, expected] of historicalHashes) {
  if (!existsSync(file) || createHash('sha256').update(readFileSync(file)).digest('hex') !== expected) {
    problems.push(`${path.relative(repoRoot, file)}: immutable historical artifact changed`);
  }
}
// Compare reviewed decisions with actual end-of-chain ACL, not the historical
// allow-list. This catches both unexpected grants and silently lost privileges.
const { db: auditDb, final: actual } = await replayChain();
for (const row of stored.functions) {
  const live = actual.get(row.signature);
  if (!live) continue;
  for (const [key, column] of [['anon','anon'], ['authenticated','authenticated'], ['serviceRole','service_role']]) {
    if (row[key] !== live[column]) problems.push(`~ ${row.signature}: ${key} reviewed=${row[key]} chain=${live[column]}`);
  }
  if (live.acl === '') problems.push(`~ ${row.signature}: default PUBLIC ACL remains`);
}
await auditDb.close();

if (problems.length) {
  console.error('function grants: drift');
  for (const problem of problems) console.error(`  ${problem}`);
  console.error('\nRun: node scripts/emit-function-grants.mjs --write');
  process.exit(1);
}
console.log(
  `function grants: reviewed current ACL matches the composed chain and historical artifacts are unchanged ` +
    `(${manifest.chain.functions} functions over ${manifest.chain.migrations} migrations; ` +
    `anon ${manifest.counts.anon}, authenticated ${manifest.counts.authenticated}, ` +
    `serviceRole ${manifest.counts.serviceRole}, no client grant ${manifest.counts.noClientGrant})`
);
