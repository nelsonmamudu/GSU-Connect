-- Rollback for 20261257_confession_audience_writes.sql.
--
-- Restores the bodies exactly as they were applied before this migration: the
-- audience check is removed again, so this file must only be used if the new
-- gate itself is wrong. Note that restoring it re-opens the six findings.

begin;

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
begin
  if v_uid is null then
    raise exception 'Not signed in';
  end if;
  if not public.is_approved() then
    raise exception 'Account not approved';
  end if;
  perform 1 from public.confessions c
   where c.id = p_confession_id and c.status = 'approved'
     for update;
  if not found then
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
  if not exists (select 1 from public.confessions c where c.id = p_post) then
    raise exception 'That post no longer exists';
  end if;
  insert into phase1_private.confession_reports (post_id, reporter_id, reason, details)
  values (p_post, auth.uid(), left(coalesce(p_reason, 'other'), 40), null)
  on conflict (post_id, reporter_id) do nothing;

  select count(*) into v_count
  from phase1_private.confession_reports
  where post_id = p_post and status = 'open';

  if v_count >= 3 then
    update public.confessions set status = 'hidden' where id = p_post and status = 'approved';
  end if;
end;
$function$;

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
  if not exists (select 1 from public.confessions c where c.id = p_post and c.status = 'approved') then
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
  ) then
    raise exception 'This comment cannot be reported';
  end if;
  insert into phase1_private.confession_comment_reports (comment_id, reporter_id, reason)
  values (p_comment, auth.uid(), p_reason)
  on conflict (comment_id, reporter_id) do nothing;
end
$function$;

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
    and (p_confession_ids is null or u.confession_id = any(p_confession_ids))
  group by u.confession_id;
$function$;

-- Back to the owner-rights view the deployed database had before this change.
alter view public.confession_upvote_counts reset (security_invoker);
grant select on public.confession_upvote_counts to authenticated;

notify pgrst, 'reload schema';

commit;
