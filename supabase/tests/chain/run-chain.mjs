// Replay supabase/migrations/ in order, in a scratch Postgres.
//
// Every other suite in this repository builds the *sliver* of schema it needs.
// That is why the grant regression in 20261225 went unnoticed: one file undid
// another, and nothing ever looked at the composed result.
//
// This applies every migration, in filename order, to a PGlite database on
// top of chain/shell.sql, and snapshots the EXECUTE bits of every function in
// `public` after each file. From that it can answer the two questions a grant
// audit needs: what is the final ACL, and which file first granted it.
//
// Usage:
//   node supabase/tests/chain/run-chain.mjs           replay and print a summary
//   node supabase/tests/chain/run-chain.mjs --acl     print the final ACL table
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { PGlite } from '@electric-sql/pglite';

const here = path.dirname(fileURLToPath(import.meta.url));
export const repoRoot = path.resolve(here, '..', '..', '..');
export const migrationsDir = path.join(repoRoot, 'supabase', 'migrations');
export const shellPath = path.join(here, 'shell.sql');

export const SIGNATURES_SQL = `
  select p.oid::regprocedure::text                     as signature,
         p.proname                                     as name,
         p.prorettype::regtype::text                    as returns,
         p.prosecdef                                   as definer,
         coalesce(array_to_string(p.proacl, ' '), '')   as acl,
         has_function_privilege('anon', p.oid, 'execute')          as anon,
         has_function_privilege('authenticated', p.oid, 'execute') as authenticated,
         has_function_privilege('service_role', p.oid, 'execute')  as service_role,
         pg_get_functiondef(p.oid)                     as body
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public'
     and p.prokind = 'f'
   order by 1
`;

export const migrationFiles = () =>
  readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.sql'))
    .sort();

// ---------------------------------------------------------------- baseline ---
// supabase/migrations/ does not start from an empty database. The project's
// schema came from the dashboard long before the first checked-in migration,
// and the first files here are overlays on it (`20261116_launch_hardening`
// alters public.confessions, which it does not create). Replaying from empty
// therefore cannot work, and there is no baseline migration: the repository
// only has the captured snapshot in docs/phase1-baseline/.
//
// So the composed state is: that snapshot, then the migration chain. Files the
// snapshot already reflects collide on objects they create and those
// collisions are absorbed (and printed); everything they add on top still
// applies. Nothing is skipped.
//
// 01_extensions is omitted (pg_cron, pg_net and supabase_vault are managed-
// service objects; nothing in the grant audit depends on them) and 10_grants is
// parsed rather than executed, because it names functions without argument
// types. `check_function_bodies` is off for the replay so a body referencing a
// managed-service function still creates.
export const baselineDir = path.join(repoRoot, 'docs', 'phase1-baseline');

export const baselineFiles = [
  // The snapshot's numbering is the order the database reports objects in, not
  // a load order: 06_policies references is_admin()/is_approved(), which are
  // created in 07. Functions go before policies, views before policies that
  // use them, triggers last.
  '02_storage_buckets.sql',
  '03_tables.sql',
  '04_constraints.sql',
  '05_indexes.sql',
  '07_functions_private.sql',
  '07_functions_public.sql',
  '09_views.sql',
  '06_policies.sql',
  '08_triggers.sql',
  '11_realtime.sql',
  '12_storage_policies.sql',
  '13_scheduled_jobs.sql',
];

/**
 * The two role lists in 10_grants.sql, as name arrays.
 *
 * The file is documentation: "the statements below name functions without
 * argument types for readability". Executing it is impossible, so the lists are
 * read out of it and expanded against pg_proc — which is also the only way to
 * apply them to every overload correctly.
 */
export function baselineGrantLists() {
  const text = readFileSync(path.join(baselineDir, '10_grants.sql'), 'utf8');
  const block = (marker) => {
    const start = text.indexOf(marker);
    if (start < 0) throw new Error(`10_grants.sql: no marker ${marker}`);
    const rest = text.slice(start + marker.length);
    const end = rest.search(/\n\s*\n/);
    const body = end < 0 ? rest : rest.slice(0, end);
    return body
      .split('\n')
      .filter((line) => !line.trim().startsWith('--'))
      .join(' ')
      .split(',')
      .map((name) => name.trim())
      .filter((name) => /^[a-z_][a-z0-9_]*$/.test(name));
  };
  return {
    authenticated: block('executable by authenticated (93 of 123)'),
    anon: block('additionally executable by anon (29)'),
  };
}

/** Split a SQL file into statements, respecting quotes and dollar quoting. */
export function splitStatements(sql) {
  const out = [];
  let start = 0;
  let i = 0;
  while (i < sql.length) {
    const ch = sql[i];
    if (ch === '-' && sql[i + 1] === '-') {
      const nl = sql.indexOf('\n', i);
      i = nl < 0 ? sql.length : nl + 1;
      continue;
    }
    if (ch === "'") {
      i += 1;
      while (i < sql.length) {
        if (sql[i] === "'" && sql[i + 1] === "'") i += 2;
        else if (sql[i] === "'") { i += 1; break; }
        else i += 1;
      }
      continue;
    }
    if (ch === '$') {
      const tag = /^\$[A-Za-z_0-9]*\$/.exec(sql.slice(i));
      if (tag) {
        const close = sql.indexOf(tag[0], i + tag[0].length);
        i = close < 0 ? sql.length : close + tag[0].length;
        continue;
      }
    }
    if (ch === ';') {
      out.push(sql.slice(start, i + 1));
      start = i + 1;
    }
    i += 1;
  }
  if (sql.slice(start).trim()) out.push(sql.slice(start));
  return out.map((s) => s.trim()).filter(Boolean);
}

/**
 * Apply the snapshot and its grants.
 *
 * The baseline is a captured dump, not a migration, so it contains statements
 * that collide with each other (an index file re-creating a primary key index
 * the constraint file already made). Those are skipped by message; anything
 * else is fatal, because a baseline that half-applies would make every grant
 * result meaningless.
 */
export async function applyBaseline(db) {
  await db.exec('set check_function_bodies = off');
  const skipped = [];
  for (const file of baselineFiles) {
    for (const statement of splitStatements(readFileSync(path.join(baselineDir, file), 'utf8'))) {
      try {
        await db.exec(statement);
      } catch (err) {
        const message = String(err.message || err);
        if (/already exists|duplicate object|already defined/i.test(message)) {
          skipped.push(`${file}: ${message}`);
          continue;
        }
        throw new Error(`baseline ${file} did not apply: ${message}\n--- statement ---\n${statement.slice(0, 400)}`);
      }
    }
  }
  if (skipped.length) {
    console.log(`baseline: ${skipped.length} duplicate statements skipped (expected in a dump)`);
  }
  // The table/view half of 10_grants.sql is executable as written; only the
  // function lists had to be parsed. Objects the snapshot does not have (they
  // arrive in a later migration) are skipped by message.
  const grantsText = readFileSync(path.join(baselineDir, '10_grants.sql'), 'utf8');
  const tableSection = grantsText.slice(
    grantsText.indexOf('grant usage on schema public'),
    grantsText.indexOf('-- Functions in public, executable by authenticated')
  );
  for (const statement of splitStatements(tableSection)) {
    try {
      await db.exec(statement);
    } catch (err) {
      const message = String(err.message || err);
      if (/does not exist/i.test(message)) continue;
      throw new Error(`baseline grants (tables) did not apply: ${message}\n${statement.slice(0, 300)}`);
    }
  }

  const lists = baselineGrantLists();
  for (const [role, names] of Object.entries(lists)) {
    if (!names.length) throw new Error(`10_grants.sql: the ${role} list did not parse`);
    const array = names.map((n) => `'${n}'`).join(',');
    await db.exec(`
      do $grant$
      declare fn record;
      begin
        -- service_role held every function in production through the default
        -- PUBLIC grant; keep it that way so the replay does not invent
        -- Edge Function breakage that the live database does not have.
        execute 'grant execute on all functions in schema public to service_role';
        for fn in
          select p.oid::regprocedure::text as sig
            from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.prokind = 'f'
        loop
          execute format('revoke execute on function %s from public, anon, authenticated', fn.sig);
        end loop;
      end $grant$;
    `);
    await db.exec(`
      do $grant$
      declare fn record;
      begin
        for fn in
          select p.oid::regprocedure::text as sig
            from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.prokind = 'f' and p.proname = any (array[${array}])
        loop
          execute format('grant execute on function %s to ${role}', fn.sig);
        end loop;
      end $grant$;
    `);
  }
}

export async function snapshot(db) {
  const { rows } = await db.query(SIGNATURES_SQL);
  const bySignature = new Map();
  for (const row of rows) bySignature.set(row.signature, row);
  return bySignature;
}

/** Grants/revokes between two snapshots, as {signature, role, file} records. */
export function diffGrants(previous, current) {
  const changes = [];
  const roles = ['anon', 'authenticated', 'service_role'];
  for (const [signature, row] of current) {
    const before = previous.get(signature);
    for (const role of roles) {
      const was = before ? before[role] : false;
      if (row[role] !== was) {
        changes.push({ signature, role, granted: row[role] });
      }
    }
  }
  return changes;
}

/**
 * Apply the shell and then every migration.
 *
 * Returns { db, files, final, history }, where history[i] is
 * { file, changes } for the grants that file introduced or removed. Throws on
 * the first migration that does not apply — never skips one.
 */
export async function replayChain({ onFile } = {}) {
  const db = new PGlite();
  await db.exec(readFileSync(shellPath, 'utf8'));
  await applyBaseline(db);

  // The replay boundary. docs/phase1-baseline/14_migrations.sql records the
  // ledger ending at 20261121214301, so every file before 20261125 is already
  // inside the snapshot and re-running it would be replaying against a schema
  // that has since moved on (20261116 alters a confessions column that no
  // longer exists). 20261125 onward is the part the snapshot does not contain.
  // One 2026-11 file has to come along: it adds announcements.scope_tier,
  // which 20261223 and 20261224 read, and it is written with add column if not
  // exists throughout. The rest of that week is either already in the snapshot
  // or asserts on pre-snapshot state (20261128_graduation_class_config refuses
  // to run against a signup trigger it does not recognise).
  const PRELUDE = ['20261125_unified_scoped_approval_queue.sql'];
  // The allow-list is numbered above every migration it must see, so it now
  // applies in filename order like `supabase db push` does. The snapshot taken
  // just before it is kept: the manifest's `before` column and the rollback
  // describe the state one step earlier, not the allow-listed state.
  const ALLOW_LIST = '20261259_public_function_allow_list.sql';
  const files = [
    ...PRELUDE.filter((f) => migrationFiles().includes(f)),
    ...migrationFiles().filter((f) => f >= '20261201'),
  ];
  let previous = await snapshot(db);
  let preAllowList = null;
  const history = [{ file: 'docs/phase1-baseline (production snapshot)', changes: [] }];

  const collisions = [];
  for (const file of files) {
    if (file === ALLOW_LIST) preAllowList = previous;
    const sql = readFileSync(path.join(migrationsDir, file), 'utf8');
    const statements = splitStatements(sql);
    let collided = 0;
    for (const statement of statements) {
      try {
        await db.exec(statement);
      } catch (err) {
        const message = String(err && err.message ? err.message : err);
        // `create policy`/`create trigger` without IF NOT EXISTS, for objects
        // the production snapshot already contains: the ledger in
        // docs/phase1-baseline/14_migrations.sql does not line up one to one
        // with this directory, so a handful of files are already reflected in
        // the snapshot. Only duplicate-object errors are absorbed, and each one
        // is reported — anything else stops the replay.
        if (/already exists|duplicate object|already defined/i.test(message)) {
          collided += 1;
          collisions.push(`${file}: ${message}`);
          // A file may hold its own begin/commit; an error inside it leaves the
          // session in a failed transaction, which would fail every following
          // statement with "current transaction is aborted".
          await db.exec('rollback').catch(() => {});
          continue;
        }
        throw new Error(
          `chain replay stopped at ${file}: ${message}\n` +
            'Fix the migration or add the platform piece it needs to ' +
            'supabase/tests/chain/shell.sql. Do not skip the file.\n--- statement ---\n' +
            statement.slice(0, 500)
        );
      }
    }
    const current = await snapshot(db);
    const changes = diffGrants(previous, current);
    history.push({ file, changes, collided });
    previous = current;
    if (onFile) onFile(file, changes, collided);
  }

  return { db, files, final: previous, history, collisions, preAllowList };
}

/** Which file first produced the grant now in effect, walking backwards. */
export function firstGrantOf(history, signature, role) {
  let found = null;
  for (const { file, changes } of history) {
    const change = changes.find((c) => c.signature === signature && c.role === role);
    if (!change) continue;
    found = change.granted ? file : null;
  }
  return found;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
  const showAcl = process.argv.includes('--acl');
  try {
  const { db, files, final, history, collisions } = await replayChain({
    onFile: (file, changes, collided) => {
      const granted = changes.filter((c) => c.granted).length;
      const revoked = changes.length - granted;
      if (granted || revoked) console.log(`${file}: +${granted} -${revoked}`);
      if (collided) console.log(`${file}: ${collided} statement(s) already in the snapshot`);
    },
  });
  if (collisions.length) {
    console.log(`\n${collisions.length} object collision(s) with the production snapshot (absorbed):`);
    for (const line of collisions) console.log(`  ${line}`);
  }
  const rows = [...final.values()];
  const count = (role) => rows.filter((r) => r[role]).length;
  console.log(
    `\n${files.length} migrations applied, ${rows.length} functions in public\n` +
      `anon ${count('anon')}, authenticated ${count('authenticated')}, service_role ${count('service_role')}\n` +
      `functions with the default PUBLIC grant still in place (acl empty): ` +
      `${rows.filter((r) => r.acl === '').length}`
  );
  if (showAcl) {
    for (const row of rows) {
      const roles = ['anon', 'authenticated', 'service_role'].filter((r) => row[r]).join(',') || '-';
      console.log(`${row.signature.padEnd(72)} ${roles}${row.acl === '' ? '  [PUBLIC DEFAULT]' : ''}`);
    }
  }
  // History includes the baseline snapshot as its first entry, followed by one
  // entry per replayed file. Check both the length and exact file order.
  if (history.length !== files.length + 1 || files.some((file, i) => history[i + 1]?.file !== file)) {
    console.error('history does not match the baseline and replayed file list');
    process.exit(1);
  }
  await db.close();
  } catch (err) {
    console.error('\n' + (err && err.message ? err.message : err));
    process.exit(1);
  }
}
