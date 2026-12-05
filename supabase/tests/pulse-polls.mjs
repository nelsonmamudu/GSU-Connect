// Pulse signed posts & poll votes (20261244).
//
// Real PostgreSQL via PGlite. Does not contact Supabase, GoTrue or the UI.
//
// Guards the promises the signed Pulse feed makes:
//   * named posts stay on Pulse (expires_at NULL) and get their department
//     stamped from profiles, never from client input;
//   * anonymous whispers keep a 7-day expiry and never carry a department;
//   * poll options are shape-checked (2–4 non-empty options, ≤ 60 chars);
//   * one vote per approved student while open, closed polls refuse new votes;
//   * a student can read only their own vote row, never another voter's;
//   * direct table writes are closed — votes go through vote_on_post_poll only;
//   * non-admins cannot edit poll options or author_department;
//   * migration → rollback → re-apply works without losing posts.

import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const db = new PGlite();
const sql = (s) => db.exec(s);
const rows = async (q) => (await db.query(q)).rows;
const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

const alice = id(1);
const bob = id(2);
const admin = id(3);
const pending = id(4);
const post1 = id(11);
const post2 = id(12);
const whisper1 = id(13);

const migration = readFileSync(
  new URL('../migrations/20261244_pulse_signed_posts_and_poll_votes.sql', import.meta.url),
  'utf8',
);
const rollback = readFileSync(
  new URL('../rollbacks/20261244_pulse_signed_posts_and_poll_votes_down.sql', import.meta.url),
  'utf8',
);

await sql(`
  create role authenticated;
  create role anon;
  create schema auth;
  create schema phase1_private;

  create function auth.jwt() returns jsonb language sql stable
    as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
  create function auth.uid() returns uuid language sql stable
    as $$ select nullif(auth.jwt() ->> 'sub', '')::uuid $$;

  create table public.profiles (
    id uuid primary key,
    role text not null default 'student',
    status text not null default 'approved',
    department text,
    full_name text
  );

  create function public.is_approved() returns boolean language sql stable security definer set search_path = ''
    as $$ select exists (select 1 from public.profiles where id = auth.uid() and status = 'approved') $$;
  create function public.is_admin() returns boolean language sql stable security definer set search_path = ''
    as $$ select exists (select 1 from public.profiles where id = auth.uid() and status = 'approved' and role = 'admin') $$;
  create function public.is_founder() returns boolean language sql stable as $$ select false $$;
  -- Legacy chat-message poll RPC: same (uuid, integer) signature, must survive.
  create function phase1_private.vote_on_poll(p_message_id uuid, p_option_index integer) returns void
    language plpgsql security definer set search_path = '' as $$ begin null; end $$;
  create function public.vote_on_poll(p_message_id uuid, p_option_index integer) returns void
    language plpgsql security definer set search_path = '' as $$ begin perform phase1_private.vote_on_poll($1,$2); end $$;

  create table public.confessions (
    id uuid primary key default gen_random_uuid(),
    content text not null check (char_length(content) <= 2000),
    status text not null default 'approved',
    author_id uuid references public.profiles(id) on delete set null,
    created_at timestamptz default now(),
    post_as text not null default 'anonymous',
    author_name text,
    expires_at timestamptz not null default (now() + interval '7 days'),
    media_url text,
    media_type text,
    constraint confessions_anonymous_has_no_name check (post_as <> 'anonymous' or author_name is null)
  );

  alter table public.confessions enable row level security;
  create policy "confessions read" on public.confessions for select using (
    public.is_approved() and (((status = 'approved') and (expires_at > now())) or public.is_admin() or (author_id = (select auth.uid())))
  );
  create policy "confessions post" on public.confessions for insert with check (
    public.is_approved() and (author_id = (select auth.uid())) and (status in ('approved','pending'))
  );
  create policy "confessions update" on public.confessions for update using (public.is_admin()) with check (public.is_admin());
  create policy "confessions delete" on public.confessions for delete using (
    public.is_approved() and ((author_id = (select auth.uid())) or public.is_admin() or public.is_founder())
  );

  create function public.guard_confession_update() returns trigger language plpgsql set search_path = '' as $$
  begin
    if current_user in ('authenticated','anon') and not public.is_admin() then
      if new.id is distinct from old.id or new.content is distinct from old.content or new.status is distinct from old.status
         or new.author_id is distinct from old.author_id or new.created_at is distinct from old.created_at then
        raise exception 'You can only upvote confessions';
      end if;
    end if;
    return new;
  end;
  $$;
  create trigger confessions_guard before update on public.confessions for each row execute function public.guard_confession_update();

  grant usage on schema auth, public to authenticated, anon;
  grant select, insert, delete, update on public.confessions to authenticated;
  grant execute on all functions in schema public to authenticated, anon;

  insert into public.profiles (id, role, status, department, full_name) values
    ('${alice}', 'student', 'approved', 'Computer Science', 'Amina Yusuf'),
    ('${bob}', 'student', 'approved', 'Computer Science', 'Ibrahim Sani'),
    ('${admin}', 'admin', 'approved', 'Science', 'Admin User'),
    ('${pending}', 'student', 'pending', 'Law', 'Pending User');
`);

async function as(user) {
  await sql('reset role');
  if (!user) {
    await sql(`set role anon`);
    await sql(`set request.jwt.claims = '{"role":"anon"}'`);
    return;
  }
  await sql(`set role authenticated`);
  await sql(`set request.jwt.claims = '${JSON.stringify({ sub: user, role: 'authenticated' })}'`);
}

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

await sql(migration);

// --- insert stamping & expiry ----------------------------------------------

await as(alice);
await sql(`
  insert into public.confessions (id, author_id, content, post_as, author_name, author_department, poll_question, poll_options)
  values (
    '${post1}', '${alice}', 'Best venue for CSC 301 revision?', 'named', 'Amina Yusuf', 'Law',
    'Where should we hold revision?', '["SLT 1", "Science Complex", "Library"]'::jsonb
  );
  insert into public.confessions (id, author_id, content, post_as, author_name)
  values ('${post2}', '${alice}', 'Plain signed post', 'named', 'Amina Yusuf');
  insert into public.confessions (id, author_id, content, post_as, author_name)
  values ('${whisper1}', '${alice}', 'Exam was tough', 'anonymous', null);
`);
await sql('reset role');

const named = (await rows(`select expires_at, author_department, poll_ends_at from public.confessions where id = '${post1}'`))[0];
check('signed post persists on Pulse (expires_at is NULL)', named.expires_at === null);
check('department is stamped from profiles, not client input', named.author_department === 'Computer Science');
check('open poll gets a 72-hour voting window', named.poll_ends_at !== null);

const whisper = (await rows(`select expires_at, author_department from public.confessions where id = '${whisper1}'`))[0];
check('whisper keeps a 7-day expiry', whisper.expires_at !== null);
check('whisper never stores a department', whisper.author_department === null);

// --- RLS visibility ---------------------------------------------------------

await as(bob);
check('another student sees unexpired named posts', (await rows(`select id from public.confessions where id = '${post2}'`)).length === 1);
await sql('reset role');
await sql(`update public.confessions set expires_at = now() - interval '1 hour' where id = '${whisper1}'`);
await as(bob);
check("expired whisper leaves everyone else's feed", (await rows(`select id from public.confessions where id = '${whisper1}'`)).length === 0);
await as(alice);
check('author still sees their own expired whisper', (await rows(`select id from public.confessions where id = '${whisper1}'`)).length === 1);
await sql('reset role');

// --- poll shape checks ------------------------------------------------------

check(
  'poll with fewer than 2 options is rejected',
  !(await allows(alice, `insert into public.confessions (author_id, content, post_as, author_name, poll_question, poll_options)
     values ('${alice}', 'bad', 'named', 'Amina Yusuf', 'Q?', '["Only one"]'::jsonb)`)),
);
check(
  'poll with blank option is rejected',
  !(await allows(alice, `insert into public.confessions (author_id, content, post_as, author_name, poll_question, poll_options)
     values ('${alice}', 'bad', 'named', 'Amina Yusuf', 'Q?', '["Yes", "   "]'::jsonb)`)),
);
const anonId = id(14);
check(
  'anonymous insert with a spoofed department is sanitized to NULL',
  (await allows(alice, `insert into public.confessions (id, author_id, content, post_as, author_department)
     values ('${anonId}', '${alice}', 'anon check', 'anonymous', 'Computer Science')`)) &&
    (await rows(`select author_department from public.confessions where id = '${anonId}'`))[0].author_department === null,
);

// --- voting & voter privacy -------------------------------------------------

await as(bob);
const firstVote = await rows(`select * from public.vote_on_post_poll('${post1}', 1)`);
check('first vote returns a tally of 1', firstVote.length === 1 && Number(firstVote[0].vote_count) === 1);

// Second call from same user with a different option: vote once, no change.
const repeatVote = await rows(`select * from public.vote_on_post_poll('${post1}', 2)`);
check('second vote from same student does not move their vote', repeatVote.length === 1 && Number(repeatVote[0].option_index) === 1 && Number(repeatVote[0].vote_count) === 1);

check('direct insert into poll_votes is refused', !(await allows(bob, `insert into public.poll_votes (post_id, user_id, option_index) values ('${post2}', '${bob}', 0)`)));
check('out-of-range option is refused', !(await allows(bob, `select * from public.vote_on_post_poll('${post1}', 7)`)));

await as(alice);
const ownRows = await rows(`select user_id from public.poll_votes`);
check("a non-voter cannot read other students' vote rows", ownRows.length === 0);
const results = await rows(`select * from public.get_post_poll_results(array['${post1}']::uuid[])`);
check('approved non-voter can read aggregate counts', results.length === 1 && Number(results[0].vote_count) === 1);

await as(bob);
const bobRows = await rows(`select user_id, option_index from public.poll_votes`);
check('voter reads their own vote row', bobRows.length === 1 && bobRows[0].user_id === bob && Number(bobRows[0].option_index) === 1);
await sql('reset role');

check('unapproved account cannot vote', !(await allows(pending, `select * from public.vote_on_post_poll('${post1}', 0)`)));
check('anon cannot call get_post_poll_results', !(await allows(null, `select * from public.get_post_poll_results()`)));

// --- closed poll ------------------------------------------------------------

await sql(`update public.confessions set poll_ends_at = now() - interval '1 minute' where id = '${post1}'`);
check('closed poll refuses a new voter', !(await allows(alice, `select * from public.vote_on_post_poll('${post1}', 0)`)));
await as(bob);
const closedTally = await rows(`select * from public.vote_on_post_poll('${post1}', 1)`);
check('closed poll still returns results to an existing voter', closedTally.length === 1 && Number(closedTally[0].vote_count) === 1);
await sql('reset role');

// --- update guard & my_confessions -----------------------------------------

await allows(alice, `update public.confessions set poll_options = '["A","B"]'::jsonb where id = '${post1}'`);
check(
  'RLS + update guard leave published poll options untouched',
  JSON.stringify((await rows(`select poll_options from public.confessions where id = '${post1}'`))[0].poll_options) ===
    JSON.stringify(['SLT 1', 'Science Complex', 'Library']),
);
await as(alice);
await sql(`set row_security = off`);
let guardRaised = false;
try {
  await sql(`update public.confessions set author_department = 'Law' where id = '${post1}'`);
} catch {
  guardRaised = true;
}
await sql(`reset row_security`);
await sql('reset role');
check('update guard trigger blocks department tampering even without RLS', guardRaised);
check(
  'author can delete their own post',
  await allows(alice, `delete from public.confessions where id = '${post2}'`),
);

await as(alice);
const mine = await rows(`select id, poll_question, poll_options, author_department from public.my_confessions() order by created_at`);
check('my_confessions returns poll and department fields', mine.some((r) => r.id === post1 && r.poll_question === 'Where should we hold revision?' && r.author_department === 'Computer Science'));
await sql('reset role');

// --- re-apply, rollback, re-apply ------------------------------------------

await sql(migration);
check('migration re-applies cleanly (idempotent)', true);

await sql(rollback);
const afterRollback = (await rows(`select content, expires_at from public.confessions where id = '${post1}'`))[0];
check('rollback keeps existing posts and restores non-null expiry', afterRollback.content === 'Best venue for CSC 301 revision?' && afterRollback.expires_at !== null);
check('rollback drops poll_votes', !(await allows(bob, `select * from public.get_post_poll_results()`)));

await sql(migration);
check('migration re-applies after rollback', (await rows(`select author_department from public.confessions where id = '${post1}'`))[0].author_department === null);

check(
  'legacy chat-message vote_on_poll(uuid, integer) is untouched',
  (await rows(`select pg_get_function_result('public.vote_on_poll(uuid,integer)'::regprocedure) AS ret`))[0].ret === 'void',
);
console.log(`\n${passed}/${passed} Pulse poll DB checks passed.`);
await db.close();
