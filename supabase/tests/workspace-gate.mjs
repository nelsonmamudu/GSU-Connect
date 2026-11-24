// Isolated PostgreSQL engine. Verifies 20261211_workspace_gate_coverage.sql:
//
//   * an unapproved account can no longer read chat_invites, while an approved
//     one still sees exactly its own invites (the gate combines with, and does
//     not replace, the existing audience policy);
//   * the tables deliberately left ungated still work for pending accounts, so
//     the migration does not close a signup path;
//   * announcements/confessions/statuses/message_reports do not regain the
//     permissive policy that 20261130 removed.
//
// Does not contact Supabase. Uses synthetic profiles and JWT claims, not Auth.
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const migration = readFileSync(
  new URL('../migrations/20261211_workspace_gate_coverage.sql', import.meta.url),
  'utf8'
);
const rollback = readFileSync(
  new URL('../rollbacks/20261211_workspace_gate_coverage_down.sql', import.meta.url),
  'utf8'
);

const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const approved = id(10);
const pending = id(20);
const other = id(21);
const chat = id(30);

async function makeDb() {
  const db = new PGlite();
  const sql = (s) => db.exec(s);

  // Tables first: SQL function bodies are validated at creation time.
  await sql(`
    create role authenticated;
    create role anon;
    create schema auth;
    create table auth.sessions(id uuid primary key, user_id uuid);

    create table public.profiles(id uuid primary key, status text);
    create table public.chat_invites(
      id uuid primary key, chat_id uuid, user_id uuid, invited_by uuid
    );
    create table public.account_recovery(id uuid primary key, user_id uuid, email text);
    create table public.entry_changes(id uuid primary key, user_id uuid);
    create table public.announcements(id uuid primary key);
    create table public.confessions(id uuid primary key);
    create table public.statuses(id uuid primary key);
    create table public.message_reports(id uuid primary key);
  `);

  // Minimal stand-ins for the helpers the real policies call.
  await sql(`
    create function auth.uid() returns uuid language sql stable
      as $$select nullif(current_setting('request.jwt.claims', true)::jsonb->>'sub', '')::uuid$$;
    -- Also SECURITY DEFINER in production (it reads auth.sessions).
    create function public.active_app_session() returns boolean language sql stable security definer
      as $$select exists(select from auth.sessions where user_id = auth.uid())$$;
    -- SECURITY DEFINER in production: it reads profiles on the caller's behalf,
    -- so authenticated needs no direct SELECT grant on profiles.
    create function public.is_approved() returns boolean language sql stable security definer as $$
      select public.active_app_session()
        and exists(select from public.profiles where id = auth.uid() and status = 'approved')
    $$;
  `);

  await sql(`
    grant usage on schema auth, public to authenticated, anon;
    grant select, insert, update, delete on
      public.chat_invites, public.account_recovery, public.entry_changes,
      public.announcements, public.confessions, public.statuses, public.message_reports
      to authenticated;
    grant select, insert on public.chat_invites to anon;
  `);

  // The chat_invites policies that predate this migration (20261208).
  await sql(`
    alter table public.chat_invites enable row level security;
    create policy "invitee or inviter reads" on public.chat_invites
      for select to authenticated
      using (user_id = auth.uid() or invited_by = auth.uid());
    create policy "group creator sends invites" on public.chat_invites
      for insert to authenticated
      with check (invited_by = auth.uid());

    alter table public.account_recovery enable row level security;
    create policy "Users read own recovery email" on public.account_recovery
      for select to authenticated using (user_id = auth.uid());

    alter table public.entry_changes enable row level security;
    create policy own_entry_signal on public.entry_changes
      for select to authenticated
      using (user_id = auth.uid() and public.active_app_session());

    -- The four tables 20261130 un-gated: RLS on, deliberately no gate.
    alter table public.announcements enable row level security;
    alter table public.confessions enable row level security;
    alter table public.statuses enable row level security;
    alter table public.message_reports enable row level security;
  `);

  await sql(`
    insert into public.profiles values ('${approved}', 'approved'), ('${pending}', 'pending');
    insert into auth.sessions values ('${id(100)}', '${approved}'), ('${id(200)}', '${pending}');
    insert into public.chat_invites values
      ('${id(1)}', '${chat}', '${approved}', '${other}'),
      ('${id(2)}', '${chat}', '${other}', '${approved}'),
      ('${id(3)}', '${chat}', '${other}', '${other}'),
      ('${id(4)}', '${chat}', '${pending}', '${other}');
    insert into public.account_recovery values ('${id(5)}', '${pending}', 'p@example.test');
    insert into public.entry_changes values ('${id(6)}', '${pending}');
  `);
  return { db, sql };
}

async function hasPolicy(db, table, policy) {
  const { rows } = await db.query(
    `select 1 from pg_policies where schemaname='public' and tablename=$1 and policyname=$2`,
    [table, policy]
  );
  return rows.length > 0;
}

const asUser = (sql, uid) =>
  sql(`set role authenticated; set request.jwt.claims = '${JSON.stringify({ sub: uid })}'`);
const count = async (db, table) =>
  (await db.query(`select count(*)::int as n from public.${table}`)).rows[0].n;

// 1. Baseline: before the migration a pending account still reads the invite
//    addressed to it. This is the hole being closed.
{
  const { db, sql } = await makeDb();
  await asUser(sql, pending);
  assert.equal(await count(db, 'chat_invites'), 1, 'pending account reads its invite before the fix');
  await asUser(sql, approved);
  assert.equal(await count(db, 'chat_invites'), 2, 'approved account sees the two it is on');
  console.log('ok 1 - baseline: an unapproved account still reads its chat invite');
}

// 2. After the migration that read is denied, and the approved account is
//    unaffected: the gate is restrictive, so it narrows without replacing.
{
  const { db, sql } = await makeDb();
  await sql(migration);
  await asUser(sql, pending);
  assert.equal(await count(db, 'chat_invites'), 0, 'gate must deny an unapproved account');
  await asUser(sql, approved);
  assert.equal(await count(db, 'chat_invites'), 2, 'approved account must be unaffected');
  console.log('ok 2 - gate denies an unapproved account and leaves an approved one alone');
}

// 3. The gate also blocks writes from an unapproved account (with check).
{
  const { db, sql } = await makeDb();
  await sql(migration);
  await asUser(sql, pending);
  await assert.rejects(
    sql(`insert into public.chat_invites values ('${id(8)}','${chat}','${other}','${pending}')`),
    /row-level security/,
    'with check must reject an unapproved inviter'
  );
  console.log('ok 3 - gate also blocks writes from unapproved accounts');
}

// 4. The deliberate exclusions still work for a pending account. This is the
//    signup regression a blanket gate would cause.
{
  const { db, sql } = await makeDb();
  await sql(migration);
  await asUser(sql, pending);
  assert.equal(await count(db, 'account_recovery'), 1, 'pending account must read its recovery email');
  assert.equal(await count(db, 'entry_changes'), 1, 'pending account must read its entry signal');
  console.log('ok 4 - pre-approval reads survive (account_recovery, entry_changes)');
}

// 5. Additive: the four tables 20261130 closed stay closed to a gate.
{
  const { db, sql } = await makeDb();
  await sql(migration);
  for (const t of ['announcements', 'confessions', 'statuses', 'message_reports']) {
    assert.ok(!(await hasPolicy(db, t, 'workspace_gate')), `${t} must not regain a workspace gate`);
  }
  console.log('ok 5 - additive: 20261130 un-gated tables stay un-gated');
}

// 6. Idempotent, and the rollback returns chat_invites to its previous state.
{
  const { db, sql } = await makeDb();
  await sql(migration);
  await sql(migration);
  assert.ok(await hasPolicy(db, 'chat_invites', 'workspace_gate'));
  await sql(rollback);
  assert.ok(!(await hasPolicy(db, 'chat_invites', 'workspace_gate')));
  await asUser(sql, pending);
  assert.equal(await count(db, 'chat_invites'), 1, 'rollback restores previous visibility');
  console.log('ok 6 - idempotent, and rollback restores the previous state');
}

console.log('\nall workspace gate checks passed');
