-- Phase 4 (Final Interface Blueprint §7.3, §7.8–§7.9):
--   1. Signed replies + reply likes on NAMED Pulse posts only. Anonymous
--      whispers keep LAUNCH_SCOPE.anonymousComments = false: every RPC below
--      rejects a post whose post_as <> 'named', and rows stay in
--      phase1_private.confession_comments behind security-definer RPCs.
--   2. Student event RSVPs ("Going" on Pulse / Calendar) without granting
--      students INSERT on public.events.
--   3. Personal timetable / study-block entries so any approved student can use
--      the Final Timetable & Calendar "+" action without loosening events RLS.
--
-- Rollback: supabase/rollbacks/20261245_phase4_post_replies_and_schedule_down.sql

-- 1. Reply likes ------------------------------------------------------------

create table if not exists phase1_private.post_reply_likes (
  reply_id uuid not null references phase1_private.confession_comments(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (reply_id, user_id)
);

alter table phase1_private.post_reply_likes enable row level security;
revoke all on table phase1_private.post_reply_likes from public, anon, authenticated;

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
$function$;

revoke all on function phase1_private.named_reply_post(uuid) from public, anon, authenticated;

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
    and c.post_id = any(coalesce(p_posts, '{}'::uuid[]))
  group by c.post_id;
$function$;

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

create or replace function public.submit_post_reply(p_post uuid, p_body text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_id uuid;
  v_body text := btrim(coalesce(p_body, ''));
begin
  if not public.is_approved() then raise exception 'Approved account required'; end if;
  if char_length(v_body) < 1 or char_length(v_body) > 500 then
    raise exception 'Reply must be between 1 and 500 characters';
  end if;
  if phase1_private.named_reply_post(p_post) is null then
    raise exception 'This post is not open for replies';
  end if;
  insert into phase1_private.confession_comments (post_id, author_id, body, status, parent_id)
  values (p_post, auth.uid(), v_body, 'approved', null)
  returning id into v_id;
  return v_id;
end;
$function$;

create or replace function public.toggle_post_reply_like(p_reply uuid)
returns table (liked boolean, like_count bigint)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_uid uuid := auth.uid();
  v_post uuid;
  v_liked boolean;
  v_count bigint;
begin
  if not public.is_approved() then raise exception 'Approved account required'; end if;
  select c.post_id into v_post
  from phase1_private.confession_comments c
  where c.id = p_reply and c.status = 'approved';
  if v_post is null or phase1_private.named_reply_post(v_post) is null then
    raise exception 'Reply is no longer available';
  end if;
  if exists (
    select 1 from phase1_private.post_reply_likes l
    where l.reply_id = p_reply and l.user_id = v_uid
  ) then
    delete from phase1_private.post_reply_likes l
    where l.reply_id = p_reply and l.user_id = v_uid;
    v_liked := false;
  else
    insert into phase1_private.post_reply_likes (reply_id, user_id)
    values (p_reply, v_uid)
    on conflict (reply_id, user_id) do nothing;
    v_liked := true;
  end if;
  select count(*) into v_count
  from phase1_private.post_reply_likes l
  where l.reply_id = p_reply;
  return query select v_liked, v_count;
end;
$function$;

revoke all on function public.post_reply_counts(uuid[]) from public, anon;
revoke all on function public.list_post_replies(uuid) from public, anon;
revoke all on function public.submit_post_reply(uuid, text) from public, anon;
revoke all on function public.toggle_post_reply_like(uuid) from public, anon;
grant execute on function public.post_reply_counts(uuid[]) to authenticated;
grant execute on function public.list_post_replies(uuid) to authenticated;
grant execute on function public.submit_post_reply(uuid, text) to authenticated;
grant execute on function public.toggle_post_reply_like(uuid) to authenticated;

-- 2. Event RSVPs ------------------------------------------------------------

create table if not exists phase1_private.event_rsvps (
  event_id uuid not null references public.events(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (event_id, user_id)
);

alter table phase1_private.event_rsvps enable row level security;
revoke all on table phase1_private.event_rsvps from public, anon, authenticated;

create or replace function public.my_event_rsvps()
returns table (event_id uuid)
language sql
stable
security definer
set search_path = ''
as $function$
  select r.event_id
  from phase1_private.event_rsvps r
  where public.is_approved() and r.user_id = auth.uid();
$function$;

create or replace function public.event_rsvp_counts(p_events uuid[])
returns table (event_id uuid, going_count bigint)
language sql
stable
security definer
set search_path = ''
as $function$
  select r.event_id, count(*)::bigint as going_count
  from phase1_private.event_rsvps r
  where public.is_approved()
    and r.event_id = any(coalesce(p_events, '{}'::uuid[]))
  group by r.event_id;
$function$;

create or replace function public.toggle_event_rsvp(p_event uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_uid uuid := auth.uid();
begin
  if not public.is_approved() then raise exception 'Approved account required'; end if;
  if not exists (select 1 from public.events e where e.id = p_event) then
    raise exception 'Event not found';
  end if;
  if exists (
    select 1 from phase1_private.event_rsvps r
    where r.event_id = p_event and r.user_id = v_uid
  ) then
    delete from phase1_private.event_rsvps r
    where r.event_id = p_event and r.user_id = v_uid;
    return false;
  end if;
  insert into phase1_private.event_rsvps (event_id, user_id)
  values (p_event, v_uid)
  on conflict (event_id, user_id) do nothing;
  return true;
end;
$function$;

revoke all on function public.my_event_rsvps() from public, anon;
revoke all on function public.event_rsvp_counts(uuid[]) from public, anon;
revoke all on function public.toggle_event_rsvp(uuid) from public, anon;
grant execute on function public.my_event_rsvps() to authenticated;
grant execute on function public.event_rsvp_counts(uuid[]) to authenticated;
grant execute on function public.toggle_event_rsvp(uuid) to authenticated;

-- 3. Personal schedule entries ----------------------------------------------

create table if not exists phase1_private.personal_schedule_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 2 and 140),
  course_code text,
  kind text not null default 'class' check (kind in ('class', 'event', 'due', 'exam')),
  entry_date date not null,
  start_time text not null check (start_time ~ '^\d{2}:\d{2}$'),
  end_time text check (end_time ~ '^\d{2}:\d{2}$'),
  venue text,
  created_at timestamptz not null default now()
);

create index if not exists personal_schedule_user_date_idx
  on phase1_private.personal_schedule_entries (user_id, entry_date, start_time);

alter table phase1_private.personal_schedule_entries enable row level security;
revoke all on table phase1_private.personal_schedule_entries from public, anon, authenticated;

create or replace function public.list_personal_schedule()
returns table (
  id uuid,
  title text,
  course_code text,
  kind text,
  entry_date date,
  start_time text,
  end_time text,
  venue text
)
language sql
stable
security definer
set search_path = ''
as $function$
  select e.id, e.title, e.course_code, e.kind, e.entry_date, e.start_time, e.end_time, e.venue
  from phase1_private.personal_schedule_entries e
  where public.is_approved() and e.user_id = auth.uid()
  order by e.entry_date asc, e.start_time asc;
$function$;

create or replace function public.add_personal_schedule_entry(
  p_title text,
  p_course_code text,
  p_kind text,
  p_date date,
  p_start_time text,
  p_end_time text,
  p_venue text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_id uuid;
  v_title text := btrim(coalesce(p_title, ''));
  v_kind text := coalesce(nullif(btrim(p_kind), ''), 'class');
  v_start text := left(btrim(coalesce(p_start_time, '')), 5);
  v_end text := nullif(left(btrim(coalesce(p_end_time, '')), 5), '');
begin
  if not public.is_approved() then raise exception 'Approved account required'; end if;
  if char_length(v_title) < 2 or char_length(v_title) > 140 then
    raise exception 'Title must be between 2 and 140 characters';
  end if;
  if v_kind not in ('class', 'event', 'due', 'exam') then
    raise exception 'Invalid entry type';
  end if;
  if p_date is null then raise exception 'Choose a date'; end if;
  if v_start !~ '^([01]\d|2[0-3]):[0-5]\d$' then
    raise exception 'Choose a valid start time';
  end if;
  if v_end is not null and (v_end !~ '^([01]\d|2[0-3]):[0-5]\d$' or v_end <= v_start) then
    raise exception 'End time must be after the start time';
  end if;
  insert into phase1_private.personal_schedule_entries
    (user_id, title, course_code, kind, entry_date, start_time, end_time, venue)
  values
    (auth.uid(), v_title, nullif(upper(btrim(coalesce(p_course_code, ''))), ''), v_kind,
     p_date, v_start, v_end, nullif(btrim(coalesce(p_venue, '')), ''))
  returning id into v_id;
  return v_id;
end;
$function$;

create or replace function public.delete_personal_schedule_entry(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if not public.is_approved() then raise exception 'Approved account required'; end if;
  delete from phase1_private.personal_schedule_entries e
  where e.id = p_id and e.user_id = auth.uid();
end;
$function$;

revoke all on function public.list_personal_schedule() from public, anon;
revoke all on function public.add_personal_schedule_entry(text, text, text, date, text, text, text) from public, anon;
revoke all on function public.delete_personal_schedule_entry(uuid) from public, anon;
grant execute on function public.list_personal_schedule() to authenticated;
grant execute on function public.add_personal_schedule_entry(text, text, text, date, text, text, text) to authenticated;
grant execute on function public.delete_personal_schedule_entry(uuid) to authenticated;
