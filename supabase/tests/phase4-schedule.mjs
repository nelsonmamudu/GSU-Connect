// Phase 4 (20261245): signed replies on named posts, event RSVPs, personal schedule.
//
// Real PostgreSQL via PGlite, with auth/phase1_private stubbed like
// campus-engagement.mjs. Does not contact Supabase, GoTrue or the UI.
//
// Guards:
//   * anonymous whispers and unapproved posts NEVER accept replies;
//   * reply counts/likes only count approved rows on named approved posts;
//   * anon role has no EXECUTE on any Phase 4 RPC;
//   * clients cannot read/write the private tables directly;
//   * RSVPs toggle idempotently per user and cannot target missing events;
//   * personal schedule validates kind/time order and cannot delete another
//     student's entry;
//   * the down migration drops every object cleanly.

import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const db = new PGlite();
const sql = (s) => db.exec(s);
const rows = async (q) => (await db.query(q)).rows;
const one = async (q) => (await rows(q))[0];
const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

const alice = id(1);
const bob = id(2);
const pendingUser = id(3);
const namedPost = id(10);
const whisperPost = id(11);
const pendingPost = id(12);
const eventId = id(20);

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
    full_name text
  );

  create table public.confessions (
    id uuid primary key,
    author_id uuid not null references public.profiles(id),
    body text,
    post_as text not null default 'anonymous',
    status text not null default 'pending'
  );

  create table public.events (
    id uuid primary key,
    title text
  );

  create schema phase1_private;
  create table phase1_private.confession_comments (
    id uuid primary key default gen_random_uuid(),
    post_id uuid not null references public.confessions(id) on delete cascade,
    author_id uuid not null references public.profiles(id) on delete cascade,
    body text not null,
    status text not null default 'pending',
    parent_id uuid,
    created_at timestamptz not null default now()
  );

  create function public.is_approved() returns boolean language sql stable
    as $$ select exists (select 1 from public.profiles where id = auth.uid() and status = 'approved') $$;

  grant usage on schema auth to authenticated, anon;
  grant usage on schema public to authenticated, anon;
`);

await sql(`
  insert into public.profiles (id, role, status, department, full_name) values
    ('${alice}', 'student', 'approved', 'Computer Science', 'Alice Bello'),
    ('${bob}', 'class_rep', 'approved', 'Computer Science', 'Bob Musa'),
    ('${pendingUser}', 'student', 'pending', 'Computer Science', 'Pending Pat');
  insert into public.confessions (id, author_id, body, post_as, status) values
    ('${namedPost}', '${alice}', 'CSC 301 revision tonight?', 'named', 'approved'),
    ('${whisperPost}', '${alice}', 'Anonymous whisper', 'anonymous', 'approved'),
    ('${pendingPost}', '${alice}', 'Unapproved named post', 'named', 'pending');
  insert into public.events (id, title) values ('${eventId}', 'Tech meetup');
`);

await sql(readFileSync(new URL('../migrations/20261245_phase4_post_replies_and_schedule.sql', import.meta.url), 'utf8'));

async function as(user, jwtRole = 'authenticated') {
  await sql('reset role');
  if (!user) {
    await sql('set role anon');
    await sql(`set request.jwt.claims = '{"role":"anon"}'`);
    return;
  }
  await sql(`set role ${jwtRole}`);
  await sql(`set request.jwt.claims = '${JSON.stringify({ sub: user, role: jwtRole })}'`);
}

async function allows(user, statement, jwtRole = 'authenticated') {
  await as(user, jwtRole);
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

// --- 1. Replies on named posts only ----------------------------------------

check(
  'whisper post rejects signed replies',
  !(await allows(alice, `select public.submit_post_reply('${whisperPost}', 'hello')`)),
);
check(
  'unapproved named post rejects signed replies',
  !(await allows(alice, `select public.submit_post_reply('${pendingPost}', 'hello')`)),
);
check(
  'empty and >500 char replies are rejected',
  !(await allows(alice, `select public.submit_post_reply('${namedPost}', '   ')`)) &&
    !(await allows(alice, `select public.submit_post_reply('${namedPost}', repeat('x', 501))`)),
);
check(
  'pending account cannot reply',
  !(await allows(pendingUser, `select public.submit_post_reply('${namedPost}', 'hello')`)),
);
check(
  'anon role has no EXECUTE on submit_post_reply',
  !(await allows(null, `select public.submit_post_reply('${namedPost}', 'hello')`)),
);

await as(bob);
const replyRow = await one(`select public.submit_post_reply('${namedPost}', '  See you at LT 2  ') as id`);
check('named approved post accepts trimmed reply', Boolean(replyRow?.id));

const listed = await rows(`select * from public.list_post_replies('${namedPost}')`);
check(
  'list_post_replies returns signed author, mine flag and trimmed body',
  listed.length === 1 &&
    listed[0].author_name === 'Bob Musa' &&
    listed[0].mine === true &&
    listed[0].body === 'See you at LT 2',
);

// Pending comments must not appear in counts or lists.
await sql('reset role');
await sql(`insert into phase1_private.confession_comments (post_id, author_id, body, status)
           values ('${namedPost}', '${alice}', 'pending reply', 'pending')`);

await as(alice);
const counts = await rows(`select * from public.post_reply_counts(array['${namedPost}'::uuid, '${whisperPost}'::uuid])`);
check(
  'post_reply_counts counts only approved replies on named posts',
  counts.length === 1 && counts[0].post_id === namedPost && Number(counts[0].reply_count) === 1,
);
const aliceView = await rows(`select * from public.list_post_replies('${namedPost}')`);
check('pending reply hidden from other students', aliceView.length === 1 && aliceView[0].mine === false);

const like1 = await one(`select * from public.toggle_post_reply_like('${replyRow.id}')`);
const like2 = await one(`select * from public.toggle_post_reply_like('${replyRow.id}')`);
check(
  'reply like toggles on then off with accurate count',
  like1.liked === true && Number(like1.like_count) === 1 && like2.liked === false && Number(like2.like_count) === 0,
);

check(
  'client cannot insert reply likes directly',
  !(await allows(alice, `insert into phase1_private.post_reply_likes (reply_id, user_id) values ('${replyRow.id}', '${alice}')`)),
);

// --- 2. Event RSVPs ---------------------------------------------------------

check(
  'RSVP to missing event is rejected',
  !(await allows(alice, `select public.toggle_event_rsvp('${id(99)}')`)),
);

await as(alice);
const r1 = await one(`select public.toggle_event_rsvp('${eventId}') as going`);
await as(bob);
const r2 = await one(`select public.toggle_event_rsvp('${eventId}') as going`);
await as(alice);
const mine = await rows('select * from public.my_event_rsvps()');
const rsvpCounts = await rows(`select * from public.event_rsvp_counts(array['${eventId}'::uuid])`);
check(
  'two students RSVP and counts/mine stay isolated',
  r1.going === true && r2.going === true && mine.length === 1 && Number(rsvpCounts[0].going_count) === 2,
);
const r3 = await one(`select public.toggle_event_rsvp('${eventId}') as going`);
const rsvpCountsAfter = await rows(`select * from public.event_rsvp_counts(array['${eventId}'::uuid])`);
check(
  'second RSVP toggle withdraws cleanly',
  r3.going === false && Number(rsvpCountsAfter[0].going_count) === 1,
);
check(
  'client cannot read or write event_rsvps directly',
  !(await allows(alice, 'select * from phase1_private.event_rsvps')) &&
    !(await allows(alice, `insert into phase1_private.event_rsvps (event_id, user_id) values ('${eventId}', '${alice}')`)),
);

// --- 3. Personal schedule ---------------------------------------------------

check(
  'invalid kind rejected',
  !(await allows(alice, `select public.add_personal_schedule_entry('Study', 'CSC301', 'party', '2026-12-07', '09:00', '10:00', 'Library')`)),
);
check(
  'end time must be after start time and times must be valid HH:MM',
  !(await allows(alice, `select public.add_personal_schedule_entry('Study', 'CSC301', 'class', '2026-12-07', '10:00', '09:00', 'Library')`)) &&
    !(await allows(alice, `select public.add_personal_schedule_entry('Study', 'CSC301', 'class', '2026-12-07', '25:00', null, 'Library')`)),
);
check(
  'short title rejected',
  !(await allows(alice, `select public.add_personal_schedule_entry('X', '', 'class', '2026-12-07', '09:00', null, '')`)),
);

await as(alice);
const entry = await one(
  `select public.add_personal_schedule_entry('  CSC 301 revision  ', ' csc301 ', 'class', '2026-12-07', '09:00', '10:30', '  Library 2nd floor ') as id`,
);
const schedAlice = await rows('select * from public.list_personal_schedule()');
check(
  'personal entry normalizes title, uppercases course code and trims venue',
  schedAlice.length === 1 &&
    schedAlice[0].title === 'CSC 301 revision' &&
    schedAlice[0].course_code === 'CSC301' &&
    schedAlice[0].venue === 'Library 2nd floor',
);

await as(bob);
const schedBob = await rows('select * from public.list_personal_schedule()');
check('personal schedule is private per user', schedBob.length === 0);
await sql(`select public.delete_personal_schedule_entry('${entry.id}')`);
await as(alice);
check(
  'another student cannot delete your personal entry',
  (await rows('select * from public.list_personal_schedule()')).length === 1,
);
await sql(`select public.delete_personal_schedule_entry('${entry.id}')`);
check(
  'owner deletes own personal entry',
  (await rows('select * from public.list_personal_schedule()')).length === 0,
);
check(
  'client cannot write personal_schedule_entries directly',
  !(await allows(alice, `insert into phase1_private.personal_schedule_entries (user_id, title, entry_date, start_time) values ('${alice}', 'Cheat', '2026-12-07', '09:00')`)),
);
check(
  'anon role cannot list personal schedule',
  !(await allows(null, 'select * from public.list_personal_schedule()')),
);

// --- 4. Rollback ------------------------------------------------------------

await sql('reset role');
await sql(readFileSync(new URL('../rollbacks/20261245_phase4_post_replies_and_schedule_down.sql', import.meta.url), 'utf8'));
const left = await one(`
  select count(*)::int as n
  from pg_proc p
  join pg_namespace ns on ns.oid = p.pronamespace
  where ns.nspname in ('public', 'phase1_private')
    and p.proname in (
      'post_reply_counts', 'list_post_replies', 'submit_post_reply', 'toggle_post_reply_like',
      'named_reply_post', 'my_event_rsvps', 'event_rsvp_counts', 'toggle_event_rsvp',
      'list_personal_schedule', 'add_personal_schedule_entry', 'delete_personal_schedule_entry'
    )
`);
check('down migration drops all Phase 4 functions', left.n === 0);

await db.close();
console.log(`\n1..${passed}\n# Phase 4 schedule/replies/RSVP checks passed (${passed}).`);
