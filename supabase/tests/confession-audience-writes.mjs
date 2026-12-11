// The audience rule on the confession write and reader RPCs (20261257).
//
// Real PostgreSQL via PGlite. Does not contact Supabase, GoTrue or the UI.
//
// 20261254 put the audience test in public.can_read_confession() and taught the
// poll and reply RPCs to call it. This suite holds the rest to the same rule:
//
//   * a post scoped to another department cannot be upvoted, reported or
//     commented on, and the refusal is the same message a missing post gives,
//     so the caller cannot tell a real post from an out-of-scope one;
//   * the thread, the comment count and the upvote tally return nothing for
//     that post, again the same as for an id that does not exist;
//   * the same calls by a student in the post's own department still succeed.
//
// The harness carries only the shapes the migration touches; the predicate
// itself is the body 20261254 shipped in production.
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const db = new PGlite();
const sql = (s) => db.exec(`reset role;${s}`);
const rows = async (q, params) => {
  await db.exec('reset role');
  return (await db.query(q, params)).rows;
};
const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

const alice = id(1); // CS
const bob = id(2); // EE
const post = id(11);
const missing = id(99);

const migration = readFileSync(
  new URL('../migrations/20261257_confession_audience_writes.sql', import.meta.url),
  'utf8'
);

try {
  await sql(`
    create role anon;
    create role authenticated;
    create role service_role;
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
      as $$ select exists (select 1 from public.profiles where id = auth.uid() and status = 'approved' and role in ('admin','founder')) $$;

    create table public.confessions (
      id uuid primary key,
      status text not null default 'approved',
      audience text not null default 'everyone',
      author_id uuid,
      author_department text,
      expires_at timestamptz,
      post_as text not null default 'anonymous'
    );
    create table public.confession_upvotes (
      confession_id uuid references public.confessions(id) on delete cascade,
      user_id uuid,
      primary key (confession_id, user_id)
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
    create table phase1_private.confession_reports (
      post_id uuid not null,
      reporter_id uuid not null,
      reason text,
      details text,
      status text not null default 'open',
      primary key (post_id, reporter_id)
    );
    create table phase1_private.confession_comment_reports (
      comment_id uuid not null,
      reporter_id uuid not null,
      reason text,
      primary key (comment_id, reporter_id)
    );

    -- The tally view as the deployed database has it: security_invoker off,
    -- so it runs as its owner and the caller's policies never apply.
    create view public.confession_upvote_counts with (security_invoker = false) as
    select u.confession_id, count(*)::bigint as upvote_count
    from public.confession_upvotes u
    join public.confessions c
      on c.id = u.confession_id and c.status = 'approved'
    group by u.confession_id;
    grant select on public.confession_upvote_counts to authenticated;

    -- The predicate as 20261254 ships it.
    create function public.can_read_confession(p_post uuid) returns boolean
    language sql stable security definer set search_path = '' as $function$
      select exists (
        select 1 from public.confessions c
        where c.id = p_post
          and (
            public.is_admin()
            or c.author_id = (select auth.uid())
            or (
              public.is_approved()
              and c.status = 'approved'
              and (c.expires_at is null or c.expires_at > now())
              and (
                c.audience = 'everyone'
                or (
                  c.audience in ('dept','class')
                  and coalesce(nullif(btrim(c.author_department), ''),
                               (select pa.department from public.profiles pa where pa.id = c.author_id))
                      = (select p.department from public.profiles p where p.id = (select auth.uid()))
                )
              )
            )
          )
      )
    $function$;
    grant execute on function public.can_read_confession(uuid) to authenticated;

    grant usage on schema public, phase1_private, auth to authenticated, anon;

    insert into public.profiles (id, department, full_name) values
      ('${alice}', 'Computer Science', 'Alice CS'),
      ('${bob}', 'Electrical Engineering', 'Bob EE');

    -- Alice writes a post narrowed to her department.
    insert into public.confessions (id, audience, author_id, author_department, post_as)
      values ('${post}', 'dept', '${alice}', 'Computer Science', 'named');
    -- One comment on it, from Alice.
    insert into phase1_private.confession_comments (id, post_id, author_id, body)
      values ('${id(21)}', '${post}', '${alice}', 'first');
  `);

  await sql(migration);

  // The two public wrappers production already has; they only delegate, so the
  // gate under test lives in the private function and the counts function.
  await sql(`
    create function public.toggle_confession_upvote(p_confession_id uuid)
    returns table (upvoted boolean, upvote_count bigint)
    language plpgsql security definer set search_path = '' as $$
    begin
      if not public.is_approved() then raise exception 'Approved account required'; end if;
      return query select * from phase1_private.toggle_confession_upvote($1);
    end $$;
    create function public.get_confession_upvote_counts(p_confession_ids uuid[] default null::uuid[])
    returns table (confession_id uuid, upvote_count bigint)
    language plpgsql stable security definer set search_path = '' as $$
    begin
      if not public.is_approved() then raise exception 'Approved account required'; end if;
      return query select * from phase1_private.get_confession_upvote_counts($1);
    end $$;
    revoke all on function public.toggle_confession_upvote(uuid) from public, anon, authenticated;
    revoke all on function public.get_confession_upvote_counts(uuid[]) from public, anon, authenticated;
    grant execute on function public.toggle_confession_upvote(uuid) to authenticated;
    grant execute on function public.get_confession_upvote_counts(uuid[]) to authenticated;
    grant execute on function public.report_confession(uuid, text) to authenticated;
    grant execute on function public.submit_anonymous_comment(uuid, text, uuid) to authenticated;
    grant execute on function public.report_anonymous_comment(uuid, text) to authenticated;
    grant execute on function public.list_anonymous_comments(uuid, timestamptz, uuid) to authenticated;
    grant execute on function public.confession_comment_counts(uuid[]) to authenticated;
  `);

  // The policies the view must respect once it runs as the caller.
  await sql(`
    grant select on public.confession_upvotes to authenticated;
    grant select (id, status) on public.confessions to authenticated;
    alter table public.confession_upvotes enable row level security;
    alter table public.confessions enable row level security;
    create policy "own upvote read" on public.confession_upvotes for select
      using (user_id = (select auth.uid()));
    create policy "audience read" on public.confessions for select
      using (public.can_read_confession(id));
  `);

  const act = (who) => sql(`set role authenticated; set request.jwt.claims='${JSON.stringify({ sub: who, role: 'student' })}'`);
  const call = async (name, args = []) => {
    await db.exec('reset role');
    return (await db.query(`select * from public.${name}(${args.map((_, i) => '$' + (i + 1)).join(',')})`, args)).rows;
  };
  const refuses = async (name, args, pattern) => {
    await assert.rejects(
      (async () => { await db.exec('reset role'); await db.query(`select * from public.${name}(${args.map((_, i) => '$' + (i + 1)).join(',')})`, args); })(),
      pattern
    );
  };
  const refusal = async (name, args) => {
    try {
      await db.exec('reset role');
      await db.query(`select * from public.${name}(${args.map((_, i) => '$' + (i + 1)).join(',')})`, args);
      return null;
    } catch (error) {
      return String(error.message);
    }
  };

  // --- a student in another department --------------------------------------
  await act(bob);
  await refuses('toggle_confession_upvote', [post], /Confession not found/);
  await refuses('report_confession', [post, 'harassment'], /That post no longer exists/);
  await refuses('submit_anonymous_comment', [post, 'let me in'], /This post is not open for comments/);
  assert.deepEqual(await call('list_anonymous_comments', [post]), [], 'the thread is not served');
  assert.deepEqual(await call('confession_comment_counts', [[post]]), [], 'the comment tally is not served');
  assert.deepEqual(await call('get_confession_upvote_counts', [[post]]), [], 'the upvote tally is not served');
  await refuses('report_anonymous_comment', [id(21), 'threat'], /This comment cannot be reported/);

  // The parallel tally view is granted to authenticated; it must obey the same
  // audience rule instead of exposing every approved post's count.
  assert.ok(
    (await rows(`select coalesce(array_to_string(reloptions, ','), '') as o from pg_class where oid = 'public.confession_upvote_counts'::regclass`))[0]
      .o.includes('security_invoker=true'),
    'the tally view runs as the caller'
  );
  assert.deepEqual(
    (await db.query('select * from public.confession_upvote_counts where confession_id = $1', [post])).rows,
    [],
    'the tally view answers nothing outside the audience'
  );
  assert.ok(
    !(await rows(`select has_table_privilege('anon', 'public.confession_upvote_counts', 'SELECT') as ok`))[0].ok,
    'anon cannot read the tally view'
  );
  // With a real vote on the post, an owner-rights view would answer 1 here.
  await rows(`insert into public.confession_upvotes (confession_id, user_id) values ('${post}', '${alice}')`);
  await act(bob);
  assert.deepEqual(
    (await db.query('select * from public.confession_upvote_counts where confession_id = $1', [post])).rows,
    [],
    'the tally view hides a count that exists'
  );
  await rows(`delete from public.confession_upvotes where confession_id = '${post}'`);

  // The same refusals for an id that does not exist: nothing confirms a post.
  assert.equal(
    await refusal('toggle_confession_upvote', [missing]),
    await refusal('toggle_confession_upvote', [post]),
    'an out-of-scope post answers exactly like a missing one (upvote)'
  );
  assert.equal(
    await refusal('report_confession', [missing, 'harassment']),
    await refusal('report_confession', [post, 'harassment']),
    'an out-of-scope post answers exactly like a missing one (report)'
  );
  assert.equal(
    await refusal('submit_anonymous_comment', [missing, 'x']),
    await refusal('submit_anonymous_comment', [post, 'x']),
    'an out-of-scope post answers exactly like a missing one (comment)'
  );
  assert.deepEqual(await call('list_anonymous_comments', [missing]), [], 'a missing post serves no thread either');
  assert.deepEqual(await call('confession_comment_counts', [[missing]]), [], 'a missing post has no comment tally either');
  assert.deepEqual(await call('get_confession_upvote_counts', [[missing]]), [], 'a missing post has no upvote tally either');

  // Nothing was written by the refused calls.
  assert.deepEqual(await rows(`select * from public.confession_upvotes`), [], 'no vote was recorded');
  assert.deepEqual(await rows(`select * from phase1_private.confession_reports`), [], 'no report was recorded');
  assert.equal((await rows(`select count(*)::int as n from phase1_private.confession_comments`))[0].n, 1);
  assert.equal((await rows(`select status from public.confessions where id = '${post}'`))[0].status, 'approved');

  // --- a student in the post's own department -------------------------------
  await act(alice);
  const first = await call('toggle_confession_upvote', [post]);
  assert.equal(first[0].upvoted, true, 'the author can upvote her own post');
  assert.equal(Number(first[0].upvote_count), 1);
  const second = await call('toggle_confession_upvote', [post]);
  assert.equal(second[0].upvoted, false, 'and can take the upvote back');
  assert.equal(Number(second[0].upvote_count), 0);
  const third = await call('toggle_confession_upvote', [post]);
  assert.equal(third[0].upvoted, true);

  await call('report_confession', [post, 'harassment']);
  assert.equal((await rows(`select count(*)::int as n from phase1_private.confession_reports where post_id = '${post}'`))[0].n, 1);

  const comment = await call('submit_anonymous_comment', [post, 'still here']);
  assert.ok(comment[0].submit_anonymous_comment, 'a comment in her own department is accepted');
  assert.equal((await call('list_anonymous_comments', [post])).length, 2);
  assert.equal(Number((await call('confession_comment_counts', [[post]]))[0].approved_count), 2);
  assert.equal(Number((await call('get_confession_upvote_counts', [[post]]))[0].upvote_count), 1);
  assert.equal(
    Number((await db.query('select upvote_count from public.confession_upvote_counts where confession_id = $1', [post])).rows[0].upvote_count),
    1,
    'the tally view answers inside the audience'
  );

  // A reply to her own comment, and reporting Bob's comment from inside scope.
  await call('submit_anonymous_comment', [post, 'reply', id(21)]);
  await sql(`insert into phase1_private.confession_comments (id, post_id, author_id, body)
             values ('${id(22)}','${post}','${bob}','from bob')`);
  await act(alice);
  await call('report_anonymous_comment', [id(22), 'threat']);
  assert.equal((await rows(`select count(*)::int as n from phase1_private.confession_comment_reports`))[0].n, 1);

  // --- signed-out callers keep nothing --------------------------------------
  await sql('set role anon');
  await assert.rejects(
    (async () => { await db.query('select * from public.toggle_confession_upvote($1)', [post]); })(),
    /permission denied/
  );

  console.log('PASS confession audience writes: out-of-scope upvote, report and anonymous comment are refused with the same error as a missing post, their readers return nothing, and the same calls inside the post\'s department still succeed.');
} finally {
  await db.close();
}
