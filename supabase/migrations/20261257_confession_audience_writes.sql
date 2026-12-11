-- 20261257_confession_audience_writes.sql
--
-- 20261254 gave the audience rule one definition, public.can_read_confession(),
-- and taught the poll and reply RPCs to call it. strix-security then found the
-- write and reader RPCs that still did not:
--
--   * public.toggle_confession_upvote() resolved the post with only
--     status = 'approved', so an approved student in another department could
--     upvote a dept/class-scoped post and read its whole tally.
--   * public.report_confession() raised only when the row was absent, so an
--     out-of-scope id answered success. Three approved accounts outside the
--     audience could hide a narrowed post from the department it was written
--     for.
--   * public.submit_anonymous_comment() checked is_approved() and
--     status = 'approved' only, so an out-of-scope student could write an
--     anonymous comment into a thread they cannot read.
--   * report_anonymous_comment(), list_anonymous_comments(),
--     confession_comment_counts() and get_confession_upvote_counts() served
--     rows and tallies for posts outside the caller's audience.
--
-- The allow-list did not catch this because the manifest only recorded that a
-- function reads auth.uid(); that says nothing about which posts it may act on.
--
-- Same rule for every path: call public.can_read_confession() and never tell a
-- caller whether an out-of-scope post exists. Writers raise the error the path
-- already raised for a missing row; readers return nothing, which is what they
-- return for an id that does not exist.
--
-- ROLLBACK: supabase/rollbacks/20261257_confession_audience_writes_down.sql

begin;

-- ---------------------------------------------------------------------------
-- 1. Upvotes: check the audience inside the locked read that already resolves
--    the post, so the vote cannot slip between a check and an insert.
-- ---------------------------------------------------------------------------
create or replace function phase1_private.toggle_confession_upvote(p_confession_id uuid)
returns table (upvoted boolean, upvote_count bigint)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_uid uuid := auth.uid();
  v_voted boolean;
  v_count bigint;
  v_visible boolean;
begin
  if v_uid is null then
    raise exception 'Not signed in';
  end if;
  if not public.is_approved() then
    raise exception 'Account not approved';
  end if;
  select public.can_read_confession(c.id)
    into v_visible
    from public.confessions c
   where c.id = p_confession_id and c.status = 'approved'
     for update;
  -- One message for "gone" and "not for you": confirming that a post exists
  -- but is out of scope would tell a caller about a post they may not read.
  if not found or not coalesce(v_visible, false) then
    raise exception 'Confession not found';
  end if;

  delete from public.confession_upvotes u
  where u.confession_id = p_confession_id and u.user_id = v_uid;
  if found then
    v_voted := false;
  else
    insert into public.confession_upvotes (confession_id, user_id)
    values (p_confession_id, v_uid);
    v_voted := true;
  end if;

  select count(*) into v_count
  from public.confession_upvotes
  where confession_id = p_confession_id;
  return query select v_voted, v_count;
end;
$function$;

revoke all on function phase1_private.toggle_confession_upvote(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2. Reports: a report from outside the audience must not answer success.
-- ---------------------------------------------------------------------------
create or replace function public.report_confession(p_post uuid, p_reason text default 'other')
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_count int;
begin
  if not public.is_approved() then raise exception 'Approved account required'; end if;
  -- Absent and out-of-scope answer the same, before anything is written.
  if not exists (select 1 from public.confessions c where c.id = p_post)
     or not public.can_read_confession(p_post) then
    raise exception 'That post no longer exists';
  end if;
  insert into phase1_private.confession_reports (post_id, reporter_id, reason, details)
  values (p_post, auth.uid(), left(coalesce(p_reason, 'other'), 40), null)
  on conflict (post_id, reporter_id) do nothing;

  select count(*) into v_count
  from phase1_private.confession_reports
  where post_id = p_post and status = 'open';

  -- Three separate reports hide a post until a moderator looks at it.
  if v_count >= 3 then
    update public.confessions set status = 'hidden' where id = p_post and status = 'approved';
  end if;
end;
$function$;

-- ---------------------------------------------------------------------------
-- 3. Anonymous comments: the write path needs the audience too.
-- ---------------------------------------------------------------------------
create or replace function public.submit_anonymous_comment(p_post uuid, p_body text, p_parent uuid default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_id uuid;
  v_body text := btrim(coalesce(p_body, ''));
  v_parent uuid;
begin
  if not public.is_approved() then raise exception 'Approved account required'; end if;
  if char_length(v_body) < 1 or char_length(v_body) > 500 then
    raise exception 'Comment must be between 1 and 500 characters';
  end if;
  -- Same message for a post that is gone and one that is out of scope.
  if not exists (select 1 from public.confessions c where c.id = p_post and c.status = 'approved')
     or not public.can_read_confession(p_post) then
    raise exception 'This post is not open for comments';
  end if;
  if p_parent is not null then
    select coalesce(c.parent_id, c.id) into v_parent
    from phase1_private.confession_comments c
    where c.id = p_parent and c.post_id = p_post and c.status = 'approved';
    if v_parent is null then raise exception 'That comment is no longer available'; end if;
  end if;
  insert into phase1_private.confession_comments (post_id, author_id, body, status, parent_id)
  values (p_post, auth.uid(), v_body, 'approved', v_parent)
  returning id into v_id;
  return v_id;
end
$function$;

-- Report a comment only when its post is inside the caller's audience.
create or replace function public.report_anonymous_comment(p_comment uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if not public.is_approved() then raise exception 'Approved account required'; end if;
  if p_reason not in ('harassment','doxxing','threat','other') then
    raise exception 'Unknown report reason';
  end if;
  if not exists (
    select 1 from phase1_private.confession_comments c
    where c.id = p_comment and c.status = 'approved' and c.author_id <> auth.uid()
      and public.can_read_confession(c.post_id)
  ) then
    raise exception 'This comment cannot be reported';
  end if;
  insert into phase1_private.confession_comment_reports (comment_id, reporter_id, reason)
  values (p_comment, auth.uid(), p_reason)
  on conflict (comment_id, reporter_id) do nothing;
end
$function$;

-- Read a thread only for a post the caller may read. An unknown id and an
-- out-of-scope id both return no rows, so neither confirms the post exists.
create or replace function public.list_anonymous_comments(
  p_post uuid,
  p_before_time timestamptz default null,
  p_before_id uuid default null
)
returns table (
  id uuid,
  body text,
  status text,
  created_at timestamptz,
  alias text,
  parent_id uuid,
  parent_alias text,
  mine boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $function$
begin
  if not public.is_approved() then raise exception 'Approved account required'; end if;
  if not public.can_read_confession(p_post) then return; end if;
  return query
    with base as (
      select c.id, c.body, c.status, c.created_at, c.author_id, c.parent_id
      from phase1_private.confession_comments c
      where c.post_id = p_post and c.status = 'approved'
    ), firsts as (
      select b.author_id, min(b.created_at) as first_at from base b group by b.author_id
    ), ranked as (
      select f.author_id, row_number() over (order by f.first_at, f.author_id) as n from firsts f
    )
    select b.id, b.body, b.status, b.created_at, 'Anonymous ' || r.n::text,
           b.parent_id,
           case when pb.id is null then null else 'Anonymous ' || pr.n::text end,
           b.author_id = auth.uid()
    from base b
    join ranked r on r.author_id = b.author_id
    left join base pb on pb.id = b.parent_id
    left join ranked pr on pr.author_id = pb.author_id
    where (p_before_time is null or (b.created_at, b.id) < (p_before_time, coalesce(p_before_id, '00000000-0000-0000-0000-000000000000'::uuid)))
    order by b.created_at desc, b.id desc
    limit 50;
end
$function$;

-- ---------------------------------------------------------------------------
-- 4. Counts: the tally has the same audience as the thread it counts.
-- ---------------------------------------------------------------------------
create or replace function public.confession_comment_counts(p_posts uuid[])
returns table (post_id uuid, approved_count bigint)
language plpgsql
stable
security definer
set search_path = ''
as $function$
begin
  if not public.is_approved() then raise exception 'Approved account required'; end if;
  return query
    select c.post_id, count(*)::bigint
    from phase1_private.confession_comments c
    where c.post_id = any(p_posts) and c.status = 'approved'
      and public.can_read_confession(c.post_id)
    group by c.post_id;
end
$function$;

create or replace function phase1_private.get_confession_upvote_counts(p_confession_ids uuid[] default null::uuid[])
returns table (confession_id uuid, upvote_count bigint)
language sql
stable
security definer
set search_path = ''
as $function$
  select u.confession_id, count(*)::bigint as upvote_count
  from public.confession_upvotes u
  join public.confessions c
    on c.id = u.confession_id
   and c.status = 'approved'
  where public.is_approved()
    and public.can_read_confession(u.confession_id)
    and (p_confession_ids is null or u.confession_id = any(p_confession_ids))
  group by u.confession_id;
$function$;

revoke all on function phase1_private.get_confession_upvote_counts(uuid[]) from public, anon, authenticated;

-- The RPC is not the only tally surface. public.confession_upvote_counts is
-- separately granted to authenticated and, where it runs as its owner, the
-- caller's policies on confession_upvotes and confessions never apply, so it
-- answered with every approved post's tally. The deployed view carries no
-- reloptions (confirmed in the live catalog, and in
-- docs/phase1-baseline/09_views.sql), even though 20261118 asked for
-- security_invoker: a later recreate dropped the option. Set it here so the
-- view runs as the caller and the same audience rule decides what it returns.
alter view public.confession_upvote_counts set (security_invoker = true);
revoke all on public.confession_upvote_counts from anon;

-- ---------------------------------------------------------------------------
-- 5. Grants. The four functions above that exist only in production are
--    created here, so the chain gets the same ACL the allow-list gives them:
--    authenticated and service_role, never PUBLIC or anon.
-- ---------------------------------------------------------------------------
revoke all on function public.submit_anonymous_comment(uuid, text, uuid) from public, anon;
grant execute on function public.submit_anonymous_comment(uuid, text, uuid) to authenticated, service_role;

revoke all on function public.report_anonymous_comment(uuid, text) from public, anon;
grant execute on function public.report_anonymous_comment(uuid, text) to authenticated, service_role;

revoke all on function public.list_anonymous_comments(uuid, timestamptz, uuid) from public, anon;
grant execute on function public.list_anonymous_comments(uuid, timestamptz, uuid) to authenticated, service_role;

revoke all on function public.confession_comment_counts(uuid[]) from public, anon;
grant execute on function public.confession_comment_counts(uuid[]) to authenticated, service_role;

comment on function public.can_read_confession(uuid) is
  'True when the signed-in account may read this post, including its audience scope. Used by the confessions policy and by every post reader and writer — polls, replies, upvotes, reports, anonymous comments and their counts — so the rule has one definition.';

notify pgrst, 'reload schema';

commit;
