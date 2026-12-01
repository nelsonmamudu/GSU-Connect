// Disposable PGlite fixture for 20261230_client_errors_read.sql.
//
// The report table is intentionally unreadable by clients. The only way in is
// this function, so the checks that matter are: the founder gets the reports,
// everyone else is refused by the database rather than by the UI, and the list
// cannot be used to pull an unbounded amount of data.
//
// Does not touch the production database.
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const migration = readFileSync(
  new URL('../migrations/20261230_client_errors_read.sql', import.meta.url),
  'utf8'
);

const founder = '00000000-0000-4000-8000-000000000001';
const student = '00000000-0000-4000-8000-000000000002';

async function makeDb() {
  const db = new PGlite();
  const sql = (statement) => db.exec(statement);

  await sql(`
    create role anon;
    create role authenticated;

    create schema auth;
    create function auth.uid() returns uuid language sql stable as $$
      select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
    $$;

    create table public.profiles (id uuid primary key, role text);

    create function public.is_founder() returns boolean language sql stable as $$
      select exists (
        select 1 from public.profiles p where p.id = auth.uid() and p.role = 'founder'
      )
    $$;

    create table public.client_errors (
      id bigserial primary key,
      created_at timestamptz not null default now(),
      kind text,
      message text not null,
      stack text,
      route text,
      release text,
      user_agent text
    );

    insert into public.profiles (id, role) values ('${founder}', 'founder');
    insert into public.profiles (id, role) values ('${student}', 'student');

    insert into public.client_errors (created_at, kind, message, stack, route, release)
    values (now() - interval '2 hours', 'render', 'first crash', 'stack one', '/feed', 'abc123');
    insert into public.client_errors (created_at, kind, message, stack, route, release)
    values (now() - interval '1 hour', 'error', 'second crash', 'stack two', '/chats', 'abc123');
  `);

  await sql(migration);
  return db;
}

async function asUser(db, userId, run) {
  await db.exec(`select set_config('request.jwt.claim.sub', '${userId}', false)`);
  return run();
}

const db = await makeDb();

await asUser(db, founder, async () => {
  const { rows } = await db.query('select id, message, route, release from public.client_errors_recent(10)');
  assert.equal(rows.length, 2, 'the founder sees both reports');
  assert.equal(rows[0].message, 'second crash', 'newest first');
  assert.equal(rows[1].message, 'first crash');
  assert.equal(rows[0].route, '/chats');
  assert.equal(rows[0].release, 'abc123');
  // No account identifiers exist in the table, so none can leak from the reader.
  assert.deepEqual(Object.keys(rows[0]).sort(), ['id', 'message', 'release', 'route']);
  console.log('✔ the founder reads crash reports, newest first');
});

await asUser(db, student, async () => {
  await assert.rejects(
    () => db.query('select * from public.client_errors_recent(10)'),
    /Not authorized to read crash reports/,
    'a student is refused by the database, not just by the UI'
  );
  console.log('✔ a non-founder is refused');
});

await db.exec(`select set_config('request.jwt.claim.sub', '', false)`);
await assert.rejects(
  () => db.query('select * from public.client_errors_recent(10)'),
  /Not authorized to read crash reports/,
  'signed-out callers are refused'
);
console.log('✔ a signed-out caller is refused');

await asUser(db, founder, async () => {
  const { rows } = await db.query('select id from public.client_errors_recent(0)');
  assert.equal(rows.length, 1, 'a limit below one is raised to one');
  const { rows: capped } = await db.query('select id from public.client_errors_recent(100000)');
  assert.equal(capped.length, 2, 'an absurd limit cannot ask for more than exists');
});
console.log('✔ the limit is clamped');

await db.close();
console.log('all crash-report reader checks passed');
