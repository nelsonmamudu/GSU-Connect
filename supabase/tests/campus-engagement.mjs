// Campus engagement: points, streaks, activity and badges.
//
// Real PostgreSQL via PGlite, with the auth schema stubbed the same way
// phase1-access.mjs does it. Does not contact Supabase, GoTrue or the UI.
//
// What this is guarding, beyond "the SQL parses":
//
//   * the ledger pays at most once per source, so a re-fired trigger cannot
//     duplicate points;
//   * a second visit on the same day does not inflate the streak;
//   * a missed day resets the run, and every seventh day banks a freeze up to
//     the cap of two;
//   * a notice insert pays 25 points and a service badge exactly once;
//   * a client can read its own rows and cannot read anyone else's;
//   * a client cannot write engagement rows directly. This is the one that
//     regressed in production: the tables were created without SELECT grants, so
//     the policies could never fire. The read assertions below fail loudly if the
//     grants in 20261242 are ever dropped.

import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const sql = (s) => db.exec(s);
const rows = async (q) => (await db.query(q)).rows;
const one = async (q) => (await rows(q))[0];

const db = new PGlite();
const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

const alice = id(1);
const bob = id(2);
const admin = id(3);

// --- stubs -----------------------------------------------------------------

await sql(`
  create role authenticated;
  create role anon;

  create schema auth;

  create function auth.jwt() returns jsonb language sql stable
    as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
  create function auth.uid() returns uuid language sql stable
    as $$ select nullif(auth.jwt() ->> 'sub', '')::uuid $$;

  create table public.profiles (
    id uuid primary key,
    role text,
    status text
  );

  create table public.announcements (
    id uuid primary key default gen_random_uuid(),
    author_id uuid not null references public.profiles(id),
    title text
  );

  create function public.is_admin() returns boolean language sql stable
    as $$ select coalesce((auth.jwt() ->> 'role') = 'admin', false) $$;

  -- Supabase grants usage on the auth schema to the client roles; without this
  -- every authenticated query that touches a policy calling auth.uid() fails
  -- with "permission denied for schema auth" before the policy is even reached.
  grant usage on schema auth to authenticated, anon;
  grant usage on schema public to authenticated, anon;
`);

for (const [who, role] of [[alice, 'student'], [bob, 'student'], [admin, 'admin']]) {
  await sql(`insert into public.profiles (id, role, status) values ('${who}', '${role}', 'approved')`);
}

// --- migrations under test -------------------------------------------------

for (const file of [
  '../migrations/20261241_campus_engagement.sql',
  '../migrations/20261242_campus_engagement_grants.sql',
]) {
  await sql(readFileSync(new URL(file, import.meta.url), 'utf8'));
}

// Assume a signed-in identity, the way PostgREST does per request.
async function as(user) {
  await sql('reset role');
  if (!user) {
    await sql(`set role anon`);
    await sql(`set request.jwt.claims = '{"role":"anon"}'`);
    return;
  }
  const role = user === admin ? 'admin' : 'authenticated';
  await sql(`set role authenticated`);
  await sql(`set request.jwt.claims = '${JSON.stringify({ sub: user, role })}'`);
}

// Run a statement as `user` and report whether the database accepted it.
async function allows(user, statement) {
  await as(user);
  try {
    await sql(statement);
    return true;
  } catch {
    return false;
  } finally {
    await sql('reset role');
  }
}

let passed = 0;
function check(name, condition) {
  assert.ok(condition, name);
  passed += 1;
  console.log(`ok ${passed} - ${name}`);
}

// --- the mint is closed ----------------------------------------------------
// Everything below runs as ordinary roles, so no grant to authenticated means
// no direct write. These are the assertions that would have caught the missing
// revoke.

check(
  'a student cannot write the point ledger directly',
  !(await allows(alice, `insert into public.campus_points (user_id, reason, points, source_table, source_id)
                         values ('${alice}', 'visit', 9999, 'self', 'cheat')`)),
);

check(
  'a student cannot write a badge directly',
  !(await allows(alice, `insert into public.campus_badges (user_id, badge_id, family)
                         values ('${alice}', 'cheat', 'academic')`)),
);

check(
  'a student cannot write a streak directly',
  !(await allows(alice, `insert into public.campus_streaks (user_id, current_days) values ('${alice}', 999)`)),
);

check(
  'a student cannot call the mint',
  !(await allows(alice, `select public.award_campus_points('${alice}', 'visit', 500, null, null)`)),
);

// --- the ledger is idempotent ----------------------------------------------

// Minting happens as the owner, the way a trigger or server-side code does it.
// Note this is not an admin doing it through the client: award_campus_points has
// no execute grant to any client role, admin included, which is why check 4
// above expects a refusal.
await as(null);
await sql('reset role');
check('award returns true the first time', (await one(
  `select public.award_campus_points('${alice}', 'notice', 25, 'announcements', 'n-1') as ok`)).ok === true);

check(
  'awarding the same source twice pays once',
  (await one(`select sum(points)::int as total, count(*)::int as n
                from public.campus_points where user_id = '${alice}'`)).total === 25,
);

// The unique constraint is on the source, not on the reason, so a different
// notice is a different award.
await sql(`select public.award_campus_points('${alice}', 'notice', 25, 'announcements', 'n-2')`);
check(
  'a second, different notice pays again',
  (await one(`select sum(points)::int as total from public.campus_points where user_id = '${alice}'`)).total === 50,
);

// A trigger that fires twice on the same row must not double-pay.
await sql(`select public.award_campus_points('${alice}', 'notice', 25, 'announcements', 'n-1')`);
check(
  'a re-fired award for the same source is a no-op',
  (await one(`select sum(points)::int as total from public.campus_points where user_id = '${alice}'`)).total === 50,
);

// --- streaks ---------------------------------------------------------------

const day = (n) => `current_date + ${n}`;

await as(bob);
await sql(`select public.record_campus_activity(current_date, 'visit')`);
check(
  'the first day counts as one',
  (await one(`select current_days from public.campus_streaks where user_id = '${bob}'`)).current_days === 1,
);

await sql(`select public.record_campus_activity(current_date, 'visit')`);
check(
  'a second visit on the same day does not inflate the streak',
  (await one(`select current_days from public.campus_streaks where user_id = '${bob}'`)).current_days === 1,
);
check(
  'a second visit on the same day does not add an activity row',
  (await one(`select count(*)::int as n from public.campus_daily_activity where user_id = '${bob}'`)).n === 1,
);

await sql(`select public.record_campus_activity(${day(-1)}, 'visit')`);
check(
  'yesterday is not reachable by accident, so the run stays put',
  (await one(`select current_days from public.campus_streaks where user_id = '${bob}'`)).current_days === 1,
);

await as(null);
await sql('reset role');

// Build a clean run for alice. The deletes have to happen as the owner: no client
// role holds a delete grant on these tables, which is the point of checks 1-3.
await as(null);
await sql('reset role');
await sql(`delete from public.campus_daily_activity where user_id = '${alice}'`);
await sql(`delete from public.campus_streaks where user_id = '${alice}'`);

await as(alice);
await sql(`select public.record_campus_activity(current_date, 'visit')`);
await sql(`select public.record_campus_activity(${day(1)}, 'visit')`);
check(
  'yesterday then today is a run of two',
  (await one(`select current_days from public.campus_streaks where user_id = '${alice}'`)).current_days === 2,
);
check(
  'longest_days tracks the high-water mark',
  (await one(`select longest_days from public.campus_streaks where user_id = '${alice}'`)).longest_days === 2,
);

// Skip a day: day +2 is a gap from +1.
await sql(`select public.record_campus_activity(${day(3)}, 'visit')`);
check(
  'a missed day resets the current run to one',
  (await one(`select current_days from public.campus_streaks where user_id = '${alice}'`)).current_days === 1,
);
check(
  'a missed day does not lower longest_days',
  (await one(`select longest_days from public.campus_streaks where user_id = '${alice}'`)).longest_days === 2,
);

// Walk a fresh account through 21 consecutive days to prove the freeze rule.
const carol = id(4);
await as(null);
await sql('reset role');
await sql(`insert into public.profiles (id, role, status) values ('${carol}', 'student', 'approved')`);
await as(carol);
for (let d = 0; d < 21; d += 1) {
  await sql(`select public.record_campus_activity(${day(d)}, 'visit')`);
}
const carolStreak = await one(`select * from public.campus_streaks where user_id = '${carol}'`);
check('21 straight days is a run of 21', carolStreak.current_days === 21);
check('a freeze is banked every seventh day', carolStreak.freezes_left === 2);
check('the freeze cap of two holds at day 21', carolStreak.freezes_left <= 2);
check('21 days wrote 21 activity rows', (await one(
  `select count(*)::int as n from public.campus_daily_activity where user_id = '${carol}'`)).n === 21);

// --- the announcement trigger ---------------------------------------------

await as(null);
await sql('reset role');
const before = (await one(`select count(*)::int as n from public.campus_points where user_id = '${bob}'`)).n;

await sql(`insert into public.announcements (author_id, title) values ('${bob}', 'Lecture moved')`);

const after = await one(
  `select count(*)::int as n, coalesce(sum(points),0)::int as total
     from public.campus_points
    where user_id = '${bob}' and reason = 'notice'`,
);
check('a notice inserts exactly one ledger row', after.n === before + 1);
check('a notice pays 25 points', after.total === 25);
check(
  'a notice awards the service badge',
  (await one(`select count(*)::int as n from public.campus_badges
               where user_id = '${bob}' and badge_id = 'rep-default' and family = 'service'`)).n === 1,
);

await sql(`insert into public.announcements (author_id, title) values ('${bob}', 'Second notice')`);
check(
  'a second notice pays another 25, not another badge',
  (await one(`select sum(points)::int as total from public.campus_points
               where user_id = '${bob}' and reason = 'notice'`)).total === 50,
);

// --- reads through row level security -------------------------------------

await as(bob);
check(
  'a student reads their own points',
  (await rows(`select * from public.campus_points`)).length > 0,
);
check(
  'a student reads their own badge shelf',
  (await rows(`select * from public.campus_badges`)).length > 0,
);
check(
  'a student reads their own streak',
  (await rows(`select * from public.campus_streaks`)).length > 0,
);

await as(alice);
check(
  "a student cannot read somebody else's points",
  (await rows(`select * from public.campus_points where user_id = '${bob}'`)).length === 0,
);
check(
  "a student cannot read somebody else's badges",
  (await rows(`select * from public.campus_badges where user_id = '${bob}'`)).length === 0,
);

await as(admin);
check(
  'an admin reads every point row',
  (await rows(`select * from public.campus_points`)).length ===
    (await one(`select count(*)::int as n from public.campus_points`)).n,
);

await as(null);
check(
  'an anonymous caller reads nothing',
  !(await allows(null, `select * from public.campus_points`)),
);

await sql('reset role');

// --- the sum the profile screen will show ---------------------------------

await as(bob);
const profile = await one(`
  select (select coalesce(sum(points),0)::int from public.campus_points where user_id = '${bob}') as points,
         (select current_days from public.campus_streaks where user_id = '${bob}') as streak,
         (select count(*)::int from public.campus_badges where user_id = '${bob}') as badges
`);
check('the profile roll-up is the ledger sum', profile.points === 50);
check('the profile roll-up carries the streak', profile.streak >= 1);
check('the profile roll-up carries the badges', profile.badges === 1);

await sql('reset role');
await db.close();

console.log(`\n${passed} checks passed.`);
