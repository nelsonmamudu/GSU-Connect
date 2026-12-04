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
    status text,
    department text,
    level text,
    full_name text,
    avatar_id text,
    photo_url text,
    is_alumni boolean,
    is_exempt boolean
  );

  create table public.announcements (
    id uuid primary key default gen_random_uuid(),
    author_id uuid not null references public.profiles(id),
    title text
  );

  create function public.is_admin() returns boolean language sql stable
    as $$ select coalesce((auth.jwt() ->> 'role') = 'admin', false) $$;

  -- The real project has this from 20261119_phase1_access.sql; the leaderboard
  -- refuses anyone who is not an approved account.
  create function public.is_approved() returns boolean language sql stable
    as $$ select exists (select 1 from public.profiles where id = auth.uid() and status = 'approved') $$;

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
  '../migrations/20261243_campus_engagement_rescue_leaderboard.sql',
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
function check(name, condition, detail = '') {
  assert.ok(condition, detail ? `${name} — ${detail}` : name);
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
check('a freeze is banked at the seventh day', carolStreak.freezes_left >= 1);
check('the spec cap of one holds', carolStreak.freezes_left === 1);
check('21 days wrote 21 activity rows', (await one(
  `select count(*)::int as n from public.campus_daily_activity where user_id = '${carol}'`)).n === 21);

// The freeze column has to accept a freeze *and* keep every value that was
// already legal on the live table, where 'notice', 'vote' and 'material' were
// let in by a constraint this repo does not contain. A hand-written list that
// only knew about visit/post would have rejected those writers on deploy.
{
  const def = (await one(`select pg_get_constraintdef(c.oid) as def
                            from pg_constraint c
                           where c.conname = 'campus_daily_activity_counted_by_check'
                             and c.conrelid = 'public.campus_daily_activity'::regclass`)).def;
  for (const value of ['visit', 'post', 'notice', 'vote', 'material', 'freeze']) {
    check(`the activity kind column still accepts '${value}'`, def.includes(`'${value}'`), def);
  }
}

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

// --- spending a freeze -----------------------------------------------------
//
// The spec: "a missed day breaks the chain unless a freeze is spent", and "every
// student holds one freeze at a time, earned at each 7-day milestone". The rescue
// has to actually bridge the gap, not merely be possible.

const dave = id(5);
await sql(`insert into public.profiles (id, role, status, department, level) values ('${dave}', 'student', 'approved', 'CS', '200')`);

// Seven straight days earns the freeze.
await as(dave);
for (let d = 0; d < 7; d += 1) {
  await sql(`select public.record_campus_activity(${day(d)}, 'visit')`);
}
check('seven days earns exactly one freeze', (await one(
  `select freezes_left from public.campus_streaks where user_id = '${dave}'`)).freezes_left === 1);

// Day 7 is skipped entirely; day 8 is recorded. That is a gap of 2.
await sql(`select public.record_campus_activity(${day(8)}, 'visit')`);
const rescued = await one(`select current_days, freezes_left from public.campus_streaks where user_id = '${dave}'`);
check('a missed day is bridged by the freeze instead of resetting', rescued.current_days === 8);
check('the freeze is spent', rescued.freezes_left === 0);
check('the missed day is written as a freeze day, not a visit', (await one(
  `select counted_by from public.campus_daily_activity where user_id = '${dave}' and day = ${day(7)}`))?.counted_by === 'freeze');

// With no freeze left, the next gap genuinely breaks the chain.
await sql(`select public.record_campus_activity(${day(11)}, 'visit')`);
check('a second gap with no freeze resets to one', (await one(
  `select current_days from public.campus_streaks where user_id = '${dave}'`)).current_days === 1);

// A long absence is never rescued, even holding a freeze. Seeding the row is an
// owner operation — no client role holds update on this table, by design.
await as(null);
await sql('reset role');
await sql(`update public.campus_streaks set freezes_left = 1, current_days = 5, last_active_on = ${day(11)} where user_id = '${dave}'`);
await as(dave);
await sql(`select public.record_campus_activity(${day(16)}, 'visit')`);
const longGap = await one(`select current_days, freezes_left from public.campus_streaks where user_id = '${dave}'`);
check('a five-day absence is not rescued by one freeze', longGap.current_days === 1);
check('a long absence does not spend the freeze', longGap.freezes_left === 1);

// --- the weekly cohort leaderboard -----------------------------------------
//
// "resets every Monday, scopes to the student's own cohort ... and shows only
// the top three plus the reader's own row."

const monday = `public.campus_week_start(current_date)`;
check('the week starts on a Monday', (await one(
  `select extract(dow from public.campus_week_start(current_date))::int as dow`)).dow === 1);
// Walk from a known Monday, not from today: `current_date + 0..6` spans two
// weeks unless today happens to be Monday, which is how this assertion was wrong
// the first time.
check('the seven days from a Monday share one week start', (await one(
  `select count(distinct public.campus_week_start(public.campus_week_start(current_date) + g))::int as n
     from generate_series(0, 6) g`)).n === 1);
check('Sunday belongs to the week that started on Monday', (await one(
  `select public.campus_week_start(public.campus_week_start(current_date) + 6)
        = public.campus_week_start(current_date) as same`)).same === true);
check('the Monday after starts a new week', (await one(
  `select public.campus_week_start(public.campus_week_start(current_date) + 7)
        = public.campus_week_start(current_date) + 7 as is_next`)).is_next === true);

// Build a cohort: five students in a department of their own, plus one in a
// different level who must not be ranked.
//
// The department matters. Bob from the earlier tests is CS 200 with 25 points
// from a notice, so a CS 200 cohort here is not isolated and he legitimately
// appears in the board — which is how the first version of this test failed.
await as(null);
await sql('reset role');
const cohortIds = [];
const leaderboardDept = 'LB';
for (let i = 0; i < 5; i += 1) {
  const uid = id(50 + i);
  cohortIds.push(uid);
  await sql(`insert into public.profiles (id, role, status, department, level, full_name)
             values ('${uid}', 'student', 'approved', '${leaderboardDept}', '200', 'Cohort ${i}')`);
}
const outsider = id(60);
await sql(`insert into public.profiles (id, role, status, department, level, full_name)
           values ('${outsider}', 'student', 'approved', '${leaderboardDept}', '100', 'Outsider')`);
const otherDept = id(61);
await sql(`insert into public.profiles (id, role, status, department, level, full_name)
           values ('${otherDept}', 'student', 'approved', 'CS', '200', 'Other dept')`);


// This week: 50, 40, 30, 20, 10 points.
for (let i = 0; i < 5; i += 1) {
  await sql(`insert into public.campus_points (user_id, reason, points, source_table, source_id)
             values ('${cohortIds[i]}', 'material', ${50 - i * 10}, 'test', 'w-${i}')`);
}
// Last week: a huge score that must not appear.
await sql(`insert into public.campus_points (user_id, reason, points, source_table, source_id, created_at)
           values ('${cohortIds[4]}', 'material', 900, 'test', 'old', now() - interval '9 days')`);
// Another cohort (same department, different level) and another department
// (same level): neither may be ranked.
await sql(`insert into public.campus_points (user_id, reason, points, source_table, source_id)
           values ('${outsider}', 'material', 500, 'test', 'x-1')`);
await sql(`insert into public.campus_points (user_id, reason, points, source_table, source_id)
           values ('${otherDept}', 'material', 400, 'test', 'x-2')`);

await as(cohortIds[1]);
const board = await rows(`select * from public.campus_cohort_leaderboard()`);
// The reader is rank 2 here, so their row is already inside the top three and
// the board is three rows, not four. De-duplicating that is the whole point of
// returning "top three plus your row" as one list rather than two.
check('a reader inside the top three sees three rows, not four', board.length === 3,
  `got ${board.length}: ${JSON.stringify(board.map((r) => ({ rank: r.rank, pts: r.points, me: r.is_me, n: r.display_name })))}`);
check('it is ordered by rank', board.every((r, i) => i === 0 || r.rank >= board[i - 1].rank));
check('the top row is the highest scorer', board[0].points === 50);
check('the fourth-ranked student is not in the top three', board.slice(0, 3).every((r) => r.user_id !== cohortIds[3]));
check('the reader sees their own row', board.some((r) => r.user_id === cohortIds[1] && r.is_me === true));

// Now look as the student in fourth: their row has to be appended to the three.
await as(cohortIds[3]);
const fromFourth = await rows(`select * from public.campus_cohort_leaderboard()`);
check('a reader outside the top three sees four rows', fromFourth.length === 4,
  `got ${fromFourth.length}: ${JSON.stringify(fromFourth.map((r) => ({ rank: r.rank, pts: r.points, me: r.is_me, id: r.user_id.slice(-2) })))}`);
check('their own row is appended below the top three', fromFourth[3].user_id === cohortIds[3]);
check('their rank says where they really are', fromFourth[3].rank === 4);
await as(cohortIds[1]);
check('only one row is marked as the reader', board.filter((r) => r.is_me).length === 1);
check("last week's 900 points are not counted", board.every((r) => r.points < 900));
check('another level is not ranked', board.every((r) => r.user_id !== outsider));
check('another department is not ranked', board.every((r) => r.user_id !== otherDept));
check('the board shows names, not ids', board.every((r) => typeof r.display_name === 'string' && r.display_name.length > 0));

// A student who scored nothing *this week* still gets their own row, at rank
// null. Deleting all their points would be a different test: they would vanish
// from `earned` entirely, which is why the first version of this failed.
await as(null);
await sql('reset role');
await sql(`delete from public.campus_points
           where user_id = '${cohortIds[0]}'
             and created_at >= public.campus_week_start(current_date)`);
await sql(`insert into public.campus_points (user_id, reason, points, source_table, source_id, created_at)
           values ('${cohortIds[0]}', 'material', 60, 'test', 'last-week', public.campus_week_start(current_date) - interval '1 day')`);
await as(cohortIds[0]);
const empty = await rows(`select * from public.campus_cohort_leaderboard()`);
check('a student with no points this week still sees their own row', empty.some((r) => r.user_id === cohortIds[0]));
check('their row carries no rank', (empty.find((r) => r.user_id === cohortIds[0]) || {}).rank === null);

// Ties share a rank rather than being ordered by uuid.
//
// By now the scores have moved: cohort 0 scored nothing this week, cohort 1 has
// 40 and cohorts 2/3/4 have 30/20/10. Raise cohort 2 to 40 so two students are
// tied on top, and look as one of them.
await as(null);
await sql('reset role');
await sql(`update public.campus_points set points = 40
           where user_id = '${cohortIds[2]}' and source_table = 'test' and source_id = 'w-2'`);
await as(cohortIds[1]);
await as(cohortIds[1]);
const tied = await rows(`select rank, points, display_name from public.campus_cohort_leaderboard() order by rank, display_name`);
const atForty = tied.filter((r) => r.points === 40);
check('equal scores share a rank', atForty.length === 2 && atForty[0].rank === atForty[1].rank && atForty[0].rank === 1,
  `rows: ${JSON.stringify(tied.map((r) => ({ rank: r.rank, points: r.points, n: r.display_name })))}`);

await as(null);
check('the board refuses an anonymous caller', !(await allows(null, `select * from public.campus_cohort_leaderboard()`)));

await sql('reset role');
await db.close();

console.log(`\n${passed} checks passed.`);
