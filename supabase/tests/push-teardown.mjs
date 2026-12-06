// Disposable PGlite fixture for 20261246_push_session_teardown.sql.
//
// Checks that a push row follows the session that registered it, that moving a
// token moves its session, that account deletion removes the rows, and that the
// sender's list skips revoked sessions, expired users and deleted users.
//
// Does not touch the production database, Auth, Vault or pg_net.
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const migration = readFileSync(
  new URL('../migrations/20261246_push_session_teardown.sql', import.meta.url),
  'utf8'
);
const rollback = readFileSync(
  new URL('../rollbacks/20261246_push_session_teardown_down.sql', import.meta.url),
  'utf8'
);

// md5(pg_get_functiondef(...)) of the live production definitions before 20261246.
const LIVE_MD5 = {
  register_push_device: 'e49580156f86d475808a83ba2d8b7cab',
  delete_own_account: '36eef25c153a5c4c99e02e005bcacd76',
};

const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const tok = (name) => `fcm-token-${name}-${'x'.repeat(24)}`;

const live = id(1); // approved, session present
const revoked = id(2); // approved, session revoked
const expired = id(3); // expires_at in the past
const deleted = id(4); // deletes their own account
const legacy = id(5); // row from before the migration (session_id null)
const pending = id(6); // not approved
const lapsed = id(7); // session past not_after
const mover = id(8); // takes over live's token on a shared phone
const sess = (n) => id(100 + n);

async function makeDb() {
  const db = new PGlite();
  const sql = (s) => db.exec(s);

  // The live shapes this migration depends on (see 20261226_notifications.sql and
  // the phase1 wrappers), reduced to the columns it reads.
  await sql(`
    create role anon;
    create role authenticated;
    create role service_role;
    create schema auth;
    create schema phase1_private;
    create table auth.users(id uuid primary key);
    create table auth.sessions(id uuid primary key, user_id uuid not null, not_after timestamptz);

    create function auth.uid() returns uuid language sql stable
      as $$select (nullif(current_setting('request.jwt.claims', true), '')::jsonb->>'sub')::uuid$$;
    create function auth.jwt() returns jsonb language sql stable
      as $$select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb$$;

    create table public.profiles(
      id uuid primary key,
      status text not null,
      full_name text,
      expires_at timestamptz,
      anonymized_at timestamptz
    );

    create table public.push_devices(
      token text primary key,
      user_id uuid not null references auth.users(id) on delete cascade,
      platform text not null default 'web',
      user_agent text,
      enabled boolean not null default true,
      created_at timestamptz not null default now(),
      last_seen_at timestamptz not null default now()
    );
    alter table public.push_devices enable row level security;
    revoke all on table public.push_devices from anon, authenticated;

    create function public.active_app_session() returns boolean language sql stable security definer
      set search_path = '' as $$
      select exists(select from auth.sessions s
                     where s.user_id = auth.uid() and s.id = nullif(auth.jwt()->>'session_id','')::uuid)
    $$;

    -- Live body, minus storage and recovery cleanup: anonymise, keep the auth user.
    create function phase1_private.delete_own_account() returns jsonb language plpgsql security definer
      set search_path = '' as $$
    begin
      update public.profiles set full_name = 'Former student', anonymized_at = now(), expires_at = now()
       where id = auth.uid();
      return jsonb_build_object('deleted', true);
    end $$;

    grant usage on schema auth to authenticated, service_role;
  `);

  await sql(`
    insert into auth.users values
      ('${live}'), ('${revoked}'), ('${expired}'), ('${deleted}'), ('${legacy}'),
      ('${pending}'), ('${lapsed}'), ('${mover}');

    insert into public.profiles(id, status, full_name, expires_at) values
      ('${live}',    'approved', 'Live',    null),
      ('${revoked}', 'approved', 'Revoked', null),
      ('${expired}', 'approved', 'Expired', now() - interval '1 day'),
      ('${deleted}', 'approved', 'Deleted', null),
      ('${legacy}',  'approved', 'Legacy',  now() + interval '30 days'),
      ('${pending}', 'pending',  'Pending', null),
      ('${lapsed}',  'approved', 'Lapsed',  null),
      ('${mover}',   'approved', 'Mover',   null);

    insert into auth.sessions(id, user_id, not_after) values
      ('${sess(1)}', '${live}', null),
      ('${sess(2)}', '${revoked}', null),
      ('${sess(3)}', '${expired}', null),
      ('${sess(4)}', '${deleted}', null),
      ('${sess(6)}', '${pending}', null),
      ('${sess(7)}', '${lapsed}', now() - interval '1 minute'),
      ('${sess(8)}', '${mover}', null);

    -- Inserted before the migration, the way production holds its one row today.
    insert into public.push_devices(token, user_id, platform) values ('${tok('legacy')}', '${legacy}', 'web');
  `);

  await sql(migration);
  return { db, sql };
}

const asUser = (sql, uid, session) =>
  sql(
    `set role authenticated; set request.jwt.claims = '${JSON.stringify({ sub: uid, session_id: session })}'`
  );
const reset = (sql) => sql(`reset role; reset request.jwt.claims`);

async function register(db, sql, uid, session, token, platform = 'android') {
  await asUser(sql, uid, session);
  await db.query('select public.register_push_device($1, $2, $3)', [token, platform, 'test-agent']);
  await reset(sql);
}

const deliverable = async (db, sql, users) => {
  await sql('set role service_role');
  const { rows } = await db.query(
    'select token, user_id from public.push_deliverable_devices($1::uuid[]) order by token',
    [users]
  );
  await reset(sql);
  return rows;
};

// 1. register stores the session; the legacy row keeps session_id null.
{
  const { db, sql } = await makeDb();
  await register(db, sql, live, sess(1), tok('live'));
  const { rows } = await db.query(
    'select token, user_id, session_id, platform, enabled from public.push_devices order by token'
  );
  const byToken = Object.fromEntries(rows.map((r) => [r.token, r]));
  assert.equal(byToken[tok('live')].session_id, sess(1), 'register stores auth.jwt()->>session_id');
  assert.equal(byToken[tok('live')].user_id, live);
  assert.equal(byToken[tok('live')].platform, 'android');
  assert.equal(byToken[tok('legacy')].session_id, null, 'existing rows stay legacy (null)');
  console.log('ok 1 - register_push_device records the registering session; legacy rows stay null');
  await db.close();
}

// 2. One token, one owner: registering it under another account moves the row
//    and its session (a shared phone after sign-out + sign-in).
{
  const { db, sql } = await makeDb();
  await register(db, sql, live, sess(1), tok('shared'));
  await register(db, sql, mover, sess(8), tok('shared'));
  const { rows } = await db.query(
    'select user_id, session_id, enabled from public.push_devices where token = $1',
    [tok('shared')]
  );
  assert.equal(rows.length, 1, 'still exactly one row for the token');
  assert.equal(rows[0].user_id, mover, 'row moved to the new account');
  assert.equal(rows[0].session_id, sess(8), 'session moved with it');
  const got = await deliverable(db, sql, [live, mover]);
  assert.deepEqual(got.map((r) => r.user_id), [mover], 'the old account no longer receives on that token');
  console.log('ok 2 - re-registering moves the token and its session to the new account');
  await db.close();
}

// 3. The sender's list: revoked session, expired user and deleted user are
//    skipped; live and legacy rows are delivered.
{
  const { db, sql } = await makeDb();
  await register(db, sql, live, sess(1), tok('live'));
  await register(db, sql, revoked, sess(2), tok('revoked'));
  await register(db, sql, expired, sess(3), tok('expired'));
  await register(db, sql, deleted, sess(4), tok('deleted'));
  await register(db, sql, pending, sess(6), tok('pending'));
  await register(db, sql, lapsed, sess(7), tok('lapsed'));

  const everyone = [live, revoked, expired, deleted, legacy, pending, lapsed];
  const before = await deliverable(db, sql, everyone);
  assert.ok(before.some((r) => r.user_id === revoked), 'revoked user receives while the session exists');
  assert.ok(before.some((r) => r.user_id === deleted), 'deleted user receives before deleting');

  // Sign-out elsewhere / suspension: Auth deletes the session row.
  await sql(`delete from auth.sessions where id = '${sess(2)}'`);
  // Account deletion through the real wrapper.
  await asUser(sql, deleted, sess(4));
  await db.query('select public.delete_own_account()');
  await reset(sql);

  const after = await deliverable(db, sql, everyone);
  assert.deepEqual(
    after.map((r) => r.user_id).sort(),
    [legacy, live].sort(),
    'only the live session and the legacy row are deliverable'
  );
  assert.ok(!after.some((r) => r.user_id === revoked), 'revoked session skipped');
  assert.ok(!after.some((r) => r.user_id === expired), 'expired user skipped');
  assert.ok(!after.some((r) => r.user_id === deleted), 'deleted user skipped');
  assert.ok(!after.some((r) => r.user_id === pending), 'unapproved user skipped');
  assert.ok(!after.some((r) => r.user_id === lapsed), 'session past not_after skipped');

  // A disabled row is never delivered, even with a live session.
  await sql(`update public.push_devices set enabled = false where token = '${tok('live')}'`);
  const disabled = await deliverable(db, sql, [live]);
  assert.equal(disabled.length, 0, 'disabled row skipped');

  // Only the users asked for come back.
  await sql(`update public.push_devices set enabled = true where token = '${tok('live')}'`);
  const one = await deliverable(db, sql, [legacy]);
  assert.deepEqual(one.map((r) => r.user_id), [legacy], 'filtered to the requested user ids');
  console.log('ok 3 - push_deliverable_devices skips a revoked session, an expired user and a deleted user');
  await db.close();
}

// 4. delete_own_account deletes the caller's rows, and nobody else's.
{
  const { db, sql } = await makeDb();
  await register(db, sql, deleted, sess(4), tok('deleted-a'));
  await register(db, sql, deleted, sess(4), tok('deleted-b'), 'web');
  await register(db, sql, live, sess(1), tok('live'));
  await asUser(sql, deleted, sess(4));
  const { rows: result } = await db.query('select public.delete_own_account() as r');
  await reset(sql);
  assert.deepEqual(result[0].r, { deleted: true }, 'still returns the private function result');
  const { rows } = await db.query('select user_id from public.push_devices order by user_id');
  assert.ok(!rows.some((r) => r.user_id === deleted), "caller's rows are gone");
  assert.ok(rows.some((r) => r.user_id === live), "other users' rows remain");
  const { rows: auth } = await db.query('select 1 from auth.users where id = $1', [deleted]);
  assert.equal(auth.length, 1, 'the auth user is kept (anonymised), so only the explicit delete removes rows');
  console.log('ok 4 - delete_own_account removes the caller\'s push rows only');
  await db.close();
}

// 5. Without an active session, delete_own_account refuses and deletes nothing.
{
  const { db, sql } = await makeDb();
  await register(db, sql, deleted, sess(4), tok('deleted'));
  await sql(`delete from auth.sessions where id = '${sess(4)}'`);
  await asUser(sql, deleted, sess(4));
  await assert.rejects(db.query('select public.delete_own_account()'), /Approved account required/);
  await reset(sql);
  const { rows } = await db.query('select 1 from public.push_devices where user_id = $1', [deleted]);
  assert.equal(rows.length, 1, 'nothing deleted when the call is refused');
  console.log('ok 5 - delete_own_account keeps its active-session gate');
  await db.close();
}

// 6. Only the service role may call the sender's list.
{
  const { db, sql } = await makeDb();
  for (const role of ['anon', 'authenticated']) {
    await sql(`set role ${role}`);
    await assert.rejects(
      db.query(`select * from public.push_deliverable_devices(array['${live}']::uuid[])`),
      /permission denied/,
      `${role} must not read deliverable tokens`
    );
    await reset(sql);
  }
  await sql('set role service_role');
  await db.query(`select * from public.push_deliverable_devices(array['${live}']::uuid[])`);
  await reset(sql);
  // Clients still cannot read the table directly.
  await asUser(sql, live, sess(1));
  await assert.rejects(db.query('select token from public.push_devices'), /permission denied/);
  await reset(sql);
  console.log('ok 6 - push_deliverable_devices is service-role only; the table stays closed to clients');
  await db.close();
}

// 7. The rollback restores the live definitions byte for byte and removes the rest.
{
  const { db, sql } = await makeDb();
  await register(db, sql, live, sess(1), tok('live'));
  await sql(rollback);

  const { rows: col } = await db.query(
    `select 1 from information_schema.columns where table_schema = 'public' and table_name = 'push_devices' and column_name = 'session_id'`
  );
  assert.equal(col.length, 0, 'session_id dropped');
  const { rows: fn } = await db.query(
    `select 1 from pg_proc where proname = 'push_deliverable_devices'`
  );
  assert.equal(fn.length, 0, 'push_deliverable_devices dropped');
  const { rows: defs } = await db.query(
    `select proname, md5(pg_get_functiondef(oid)) as md5 from pg_proc
      where pronamespace = 'public'::regnamespace and proname in ('register_push_device', 'delete_own_account')`
  );
  assert.deepEqual(
    Object.fromEntries(defs.map((r) => [r.proname, r.md5])),
    LIVE_MD5,
    'restored definitions are identical to production before 20261246'
  );

  // The restored functions still work against the restored table.
  await register(db, sql, mover, sess(8), tok('live'));
  const { rows } = await db.query('select user_id from public.push_devices where token = $1', [tok('live')]);
  assert.equal(rows[0].user_id, mover, 'old register still moves the token');
  for (const role of ['anon']) {
    await sql(`set role ${role}`);
    await assert.rejects(db.query(`select public.register_push_device('${tok('x')}')`), /permission denied/);
    await reset(sql);
  }
  console.log('ok 7 - rollback restores the live functions exactly and drops the column and the sender function');
  await db.close();
}

console.log('push-teardown: all checks passed');
