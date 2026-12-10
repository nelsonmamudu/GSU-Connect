-- One shared predicate for "may this account read this post?", used by both the
-- table policy and every SECURITY DEFINER function that serves a post's polls
-- and replies.
--
-- strix-security found that 20261253 put the audience test on the confessions
-- *policy* only. The poll and reply RPCs run as the definer, so they never
-- evaluate a row policy: an approved student in another department could still
-- read a narrowed post's poll tallies, vote in it, and read its whole reply
-- thread — including repliers' names and departments — just by holding the id.
--
-- The lesson from the first fix is that two copies of a confidentiality rule
-- drift. So there is now one function, and both the policy and the RPCs call it.

create or replace function public.can_read_confession(p_post uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from public.confessions c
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
              c.audience in ('dept', 'class')
              -- A named post stores its author's department on the row. An
              -- anonymous row cannot: 20261253 keeps that column null there so
              -- the anonymity does not leak. Resolve it from the author's
              -- profile instead, inside this definer function.
              and coalesce(
                nullif(btrim(c.author_department), ''),
                (select pa.department from public.profiles pa where pa.id = c.author_id)
              ) = (
                select p.department from public.profiles p where p.id = (select auth.uid())
              )
            )
          )
        )
      )
  );
$function$;

comment on function public.can_read_confession(uuid) is
  'True when the signed-in account may read this post, including its audience scope. Used by the confessions policy and by the poll/reply RPCs so the rule has one definition.';

revoke all on function public.can_read_confession(uuid) from public;
grant execute on function public.can_read_confession(uuid) to authenticated;

-- The policy now delegates, so a change to the rule cannot leave the table and
-- the functions disagreeing.
drop policy if exists "confessions read" on public.confessions;
create policy "confessions read" on public.confessions
  for select using (public.can_read_confession(id));

-- 1. Poll tallies ------------------------------------------------------------
-- Also keeps the default-argument case honest: with no ids it used to return
-- every poll on campus, so it now silently drops the ones this account may not
-- read rather than erroring.
create or replace function phase1_private.get_post_poll_results(p_post_ids uuid[] default null::uuid[])
returns table (post_id uuid, option_index smallint, vote_count bigint)
language sql
stable
security definer
set search_path = ''
as $function$
  select v.post_id, v.option_index, count(*)::bigint as vote_count
  from public.poll_votes v
  join public.confessions c
    on c.id = v.post_id
   and c.status = 'approved'
  where public.is_approved()
    and (c.expires_at is null or c.expires_at > now())
    and public.can_read_confession(v.post_id)
    and (p_post_ids is null or v.post_id = any(p_post_ids))
  group by v.post_id, v.option_index;
$function$;

-- 2. Voting ------------------------------------------------------------------
-- The audience is checked inside the same locked read that already resolves the
-- poll, so a cross-department vote cannot slip between a check and an insert.
-- Everything else in this function is reproduced verbatim from 20261244.
create or replace function phase1_private.vote_on_post_poll(p_post_id uuid, p_option_index integer)
returns table (option_index smallint, vote_count bigint)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_uid uuid := auth.uid();
  v_options_len int;
  v_ends_at timestamptz;
  v_visible boolean;
begin
  if v_uid is null then
    raise exception 'Not signed in';
  end if;
  if not public.is_approved() then
    raise exception 'Account not approved';
  end if;

  select jsonb_array_length(c.poll_options), c.poll_ends_at, public.can_read_confession(c.id)
    into v_options_len, v_ends_at, v_visible
    from public.confessions c
   where c.id = p_post_id
     and c.status = 'approved'
     and (c.expires_at is null or c.expires_at > now())
     for update;

  -- One message for "gone" and "not for you": telling a caller that a post
  -- exists but is out of their scope would confirm a post they were never meant
  -- to know about.
  if not found or v_options_len is null or not coalesce(v_visible, false) then
    raise exception 'That poll is no longer available';
  end if;
  if p_option_index is null or p_option_index < 0 or p_option_index >= v_options_len then
    raise exception 'Invalid poll option';
  end if;

  if v_ends_at is not null and v_ends_at <= now() then
    if not exists (
      select 1 from public.poll_votes v
      where v.post_id = p_post_id and v.user_id = v_uid
    ) then
      raise exception 'Voting has closed on this poll';
    end if;
  else
    insert into public.poll_votes (post_id, user_id, option_index)
    values (p_post_id, v_uid, p_option_index)
    on conflict (post_id, user_id) do nothing;
  end if;

  return query
    select v.option_index, count(*)::bigint
    from public.poll_votes v
    where v.post_id = p_post_id
    group by v.option_index
    order by v.option_index;
end;
$function$;

-- 3. Reply counts ------------------------------------------------------------
create or replace function public.post_reply_counts(p_posts uuid[])
returns table (post_id uuid, reply_count bigint)
language sql
stable
security definer
set search_path = ''
as $function$
  select c.post_id, count(*)::bigint as reply_count
  from phase1_private.confession_comments c
  join public.confessions p
    on p.id = c.post_id
   and p.post_as = 'named'
   and p.status = 'approved'
  where public.is_approved()
    and c.status = 'approved'
    and public.can_read_confession(c.post_id)
    and c.post_id = any(coalesce(p_posts, '{}'::uuid[]))
  group by c.post_id;
$function$;

-- 4. Reply threads -----------------------------------------------------------
-- Body is reproduced from 20261245 with one addition: the audience gate, before
-- any row is returned.
create or replace function public.list_post_replies(p_post uuid)
returns table (
  id uuid,
  body text,
  created_at timestamptz,
  author_id uuid,
  author_name text,
  author_role text,
  author_department text,
  like_count bigint,
  liked_by_me boolean,
  mine boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $function$
begin
  if not public.is_approved() then raise exception 'Approved account required'; end if;
  if phase1_private.named_reply_post(p_post) is null then
    raise exception 'This post is not open for replies';
  end if;
  if not public.can_read_confession(p_post) then
    raise exception 'This post is not open for replies';
  end if;
  return query
    select c.id,
           c.body,
           c.created_at,
           p.id as author_id,
           p.full_name as author_name,
           p.role as author_role,
           p.department as author_department,
           (select count(*) from phase1_private.post_reply_likes l where l.reply_id = c.id)::bigint as like_count,
           exists(
             select 1 from phase1_private.post_reply_likes l
             where l.reply_id = c.id and l.user_id = auth.uid()
           ) as liked_by_me,
           (c.author_id = auth.uid()) as mine
    from phase1_private.confession_comments c
    join public.profiles p on p.id = c.author_id and p.status = 'approved'
    where c.post_id = p_post
      and c.status = 'approved'
    order by c.created_at asc, c.id asc;
end;
$function$;

-- 5. The reply gate itself ---------------------------------------------------
-- `named_reply_post` is what both the reply insert path and list_post_replies
-- use to decide whether a post is open for replies, so the audience belongs
-- here rather than only in the reader: otherwise a student in another
-- department could still *post* a reply to a narrowed thread even though they
-- can no longer read it.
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

revoke all on function phase1_private.named_reply_post(uuid) from public, anon, authenticated;
