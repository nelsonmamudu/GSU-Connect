// Saved posts, reactions, mutes and trending scope (20261318).
//
// Real PostgreSQL via PGlite. Does not contact Supabase, GoTrue or the UI.
//
// The harness carries only the shapes the migration touches, then runs the
// real migration file. It proves:
//   * saved posts, reactions and mutes are owner-only under RLS;
//   * reaction counts are numbers only, and answer only for readable posts;
//   * muting hides the person's posts (named and anonymous) and comments,
//     while the muted person's own view is unchanged;
//   * trending terms come only from posts the caller may read, and an
//     out-of-scope-only term never appears.
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const db = new PGlite();
const sql = (s) => db.exec(`reset role;${s}`);
const run = (s) => db.exec(s); // keeps the role set by act()
const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

const alice = id(1); // CS
const bob = id(2); // CS
const carol = id(3); // EE
const p1 = id(11); // bob, everyone: "CSC 205 revision on harmattan dust"
const p2 = id(12); // carol, dept EE: quantumsecretword x2 + CSC 205
const p3 = id(13); // bob, everyone: "CSC 205 notes harmattan revision"
const p4 = id(14); // bob, anonymous whisper
const p5 = id(15); // carol, dept EE: quantumsecretword again
const p6 = id(16); // carol, everyone: comment thread host

async function act(uid) {
  await sql(
    `set role authenticated; set request.jwt.claims='${JSON.stringify({ sub: uid, role: 'authenticated' })}'`,
  );
}
async function q(statement) {
  return (await db.query(statement)).rows;
}
async function fails(fn) {
  try {
    await fn();
    return false;
  } catch {
    return true;
  }
}

const migration = readFileSync(
  new URL('../migrations/20261318_saved_posts_reactions_mutes.sql', import.meta.url),
  'utf8'
);

await sql(`
  create role anon;
  create role authenticated;
  create role service_role;
  create schema auth;
  create schema phase1_private;
  create publication supabase_realtime;
  grant usage on schema auth, phase1_private to authenticated, anon;

  create function auth.jwt() returns jsonb language sql stable
    as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
  create function auth.uid() returns uuid language sql stable
    as $$ select nullif(auth.jwt() ->> 'sub', '')::uuid $$;
  create table auth.users (id uuid primary key);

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
    as $$ select exists (select 1 from public.profiles where id = auth.uid() and status = 'approved' and role in ('admin','founder')) $$;

  create table public.confessions (
    id uuid primary key,
    content text not null default '',
    status text not null default 'approved',
    audience text not null default 'everyone',
    author_id uuid,
    author_department text,
    author_name text,
    expires_at timestamptz,
    post_as text not null default 'anonymous',
    poll_question text,
    created_at timestamptz not null default now()
  );

  create table phase1_private.confession_comments (
    id uuid primary key default gen_random_uuid(),
    post_id uuid not null,
    author_id uuid not null,
    body text not null,
    status text not null default 'approved',
    parent_id uuid,
    created_at timestamptz not null default now()
  );
  create table phase1_private.post_reply_likes (
    reply_id uuid not null,
    user_id uuid not null,
    primary key (reply_id, user_id)
  );
`);

await sql(migration);

await sql(`
  create or replace function phase1_private.named_reply_post(p_post uuid)
  returns uuid
  language sql
  stable
  security definer
  set search_path = ''
  as $function$
    select c.id
    from public.confessions c
    where c.id = p_post
      and c.post_as = 'named'
      and c.status = 'approved'
      and public.can_read_confession(c.id)
  $function$;

  insert into auth.users (id) values
    ('${alice}'), ('${bob}'), ('${carol}');
  insert into public.profiles (id, full_name, department) values
    ('${alice}', 'Alice', 'CS'),
    ('${bob}', 'Bob', 'CS'),
    ('${carol}', 'Carol', 'EE');

  insert into public.confessions (id, content, audience, author_id, author_department, author_name, post_as) values
    ('${p1}', '{"__gsu":1,"text":"CSC 205 revision on harmattan dust"}', 'everyone', '${bob}', 'CS', 'Bob', 'named'),
    ('${p2}', '{"__gsu":1,"text":"quantumsecretword quantumsecretword CSC 205"}', 'dept', '${carol}', 'EE', 'Carol', 'named'),
    ('${p3}', '{"__gsu":1,"text":"CSC 205 notes harmattan revision"}', 'everyone', '${bob}', 'CS', 'Bob', 'named'),
    ('${p4}', '{"__gsu":1,"text":"anonymous whisper by bob"}', 'everyone', '${bob}', null, null, 'anonymous'),
    ('${p5}', '{"__gsu":1,"text":"quantumsecretword discussion again"}', 'dept', '${carol}', 'EE', 'Carol', 'named'),
    ('${p6}', '{"__gsu":1,"text":"host post for comments"}', 'everyone', '${carol}', 'EE', 'Carol', 'named');

  insert into phase1_private.confession_comments (post_id, author_id, body) values
    ('${p6}', '${bob}', 'muted words here'),
    ('${p6}', '${alice}', 'visible words here');
`);

// --- Saved posts are owner-only -------------------------------------------
await act(alice);
await run(`insert into public.saved_posts (user_id, post_id) values ('${alice}', '${p1}')`);
assert.equal((await q(`select post_id from public.saved_posts`)).length, 1);

await act(bob);
assert.equal((await q(`select post_id from public.saved_posts`)).length, 0, 'bob must not see alice saved posts');
assert.equal(
  await fails(() => run(`insert into public.saved_posts (user_id, post_id) values ('${alice}', '${p3}')`)),
  true,
  'bob must not write into alice saved posts',
);

// --- Reaction counts: numbers only, readable posts only --------------------
await act(alice);
await run(`insert into public.post_reactions (user_id, post_id, emoji) values ('${alice}', '${p1}', '👍')`);
await act(bob);
await run(`insert into public.post_reactions (user_id, post_id, emoji) values ('${bob}', '${p1}', '❤️')`);
await run(`insert into public.post_reactions (user_id, post_id, emoji) values ('${bob}', '${p2}', '👍')`);
await act(carol);
await run(`insert into public.post_reactions (user_id, post_id, emoji) values ('${carol}', '${p1}', '👍')`);

await act(alice);
const counts = await q(`select * from public.post_reaction_counts(array['${p1}']::uuid[])`);
const byEmoji = Object.fromEntries(counts.map((r) => [r.emoji, Number(r.reaction_count)]));
assert.equal(byEmoji['👍'], 2);
assert.equal(byEmoji['❤️'], 1);
for (const row of counts) {
  assert.deepEqual(Object.keys(row).sort(), ['emoji', 'post_id', 'reaction_count'], 'counts expose no user id');
}
assert.equal(
  (await q(`select * from public.post_reaction_counts(array['${p2}']::uuid[])`)).length,
  0,
  'alice must get no counts for a post outside her scope',
);
assert.equal(
  await fails(() => sql(`set role anon; select * from public.post_reaction_counts(array['${p1}']::uuid[])`)),
  true,
  'anon must not read reaction counts',
);
await act(alice);

// --- Trending respects scope ----------------------------------------------
const aliceTerms = (await q(`select term from public.trending_topics(6)`)).map((r) => r.term);
assert.ok(aliceTerms.includes('CSC 205'), `alice trending should include CSC 205, got ${aliceTerms}`);
assert.ok(aliceTerms.includes('harmattan'));
assert.ok(!aliceTerms.includes('quantumsecretword'), 'out-of-scope term must never appear for alice');

await act(carol);
const carolTerms = (await q(`select term from public.trending_topics(6)`)).map((r) => r.term);
assert.ok(carolTerms.includes('quantumsecretword'), 'carol should see her own department term');

// --- Comments visible before the mute --------------------------------------
await act(alice);
let replies = await q(`select body from public.list_post_replies('${p6}')`);
assert.equal(replies.length, 2);

// --- Mute hides posts and comments -----------------------------------------
await run(`insert into public.muted_users (user_id, muted_user_id) values ('${alice}', '${bob}')`);

const readable = async (postId) => (await q(`select public.can_read_confession('${postId}') as ok`))[0].ok;
assert.equal(await readable(p1), false, 'muted named post must be unreadable');
assert.equal(await readable(p4), false, 'muted anonymous whisper must be unreadable');
assert.equal(await readable(p6), true, 'other people posts stay readable');

replies = await q(`select body from public.list_post_replies('${p6}')`);
assert.deepEqual(replies.map((r) => r.body), ['visible words here'], 'muted reply must be hidden');
const replyCounts = await q(`select reply_count from public.post_reply_counts(array['${p6}']::uuid[])`);
assert.equal(Number(replyCounts[0].reply_count), 1, 'reply count must match the visible thread');

const anonComments = await q(`select body from public.list_anonymous_comments('${p6}')`);
assert.deepEqual(anonComments.map((r) => r.body), ['visible words here'], 'muted anonymous comment must be hidden');
const commentCounts = await q(`select approved_count from public.confession_comment_counts(array['${p6}']::uuid[])`);
assert.equal(Number(commentCounts[0].approved_count), 1);

// The muted person sees their own post normally.
await act(bob);
assert.equal(await readable(p1), true, 'author still reads their own post');

// Mute rows are owner-only too.
await act(bob);
assert.equal((await q(`select muted_user_id from public.muted_users`)).length, 0, 'bob must not see who muted him');

// --- Empty trending once nothing is left to read ---------------------------
await sql(`delete from public.confessions`); // reset role inside sql()
await act(alice);
assert.equal((await q(`select term from public.trending_topics(6)`)).length, 0, 'no posts means no topics');

console.log('post-engagement: all assertions passed');
await db.close();
