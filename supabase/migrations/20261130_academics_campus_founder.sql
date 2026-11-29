-- 20261130_academics_campus_founder.sql
-- Founder role, instant campus posts with reporting, targeted notices,
-- 7-day feed retention and 24-hour video moments.

-- ---------------------------------------------------------------
-- 1. Founder = admin rights plus the owner account
-- ---------------------------------------------------------------
create or replace function public.is_founder()
returns boolean
language sql
stable
security definer
set search_path to ''
as $$
  select public.is_approved()
    and exists (select 1 from phase1_private.app_owner where account = auth.uid())
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path to ''
as $$
  select public.is_approved()
    and exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'admin'
    )
    or public.is_founder()
$$;

-- ---------------------------------------------------------------
-- 2. Close the permissive "workspace_gate" ALL policies.
--    They let any approved account update or delete announcements,
--    confessions, statuses and moderation reports.
-- ---------------------------------------------------------------
drop policy if exists workspace_gate on public.announcements;
drop policy if exists workspace_gate on public.confessions;
drop policy if exists workspace_gate on public.statuses;
drop policy if exists workspace_gate on public.message_reports;

-- ---------------------------------------------------------------
-- 3. Targeted notices: school / faculty / department / level
-- ---------------------------------------------------------------
alter table public.announcements
  add column if not exists audience_kind text not null default 'school',
  add column if not exists audience_value text;

alter table public.announcements
  drop constraint if exists announcements_audience_kind_check;
alter table public.announcements
  add constraint announcements_audience_kind_check
  check (audience_kind in ('school', 'faculty', 'department', 'level'));

-- Existing rows: "All GSU" was the school-wide scope; anything else was a
-- department scope.
update public.announcements
set audience_kind = case when scope = 'All GSU' then 'school' else 'department' end,
    audience_value = case when scope = 'All GSU' then null else scope end
where audience_value is null and audience_kind = 'school';

create or replace function public.guard_announcement_audience()
returns trigger
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_role text;
  v_dept text;
  v_level text;
  v_faculty text;
begin
  select p.role, p.department, p.level
    into v_role, v_dept, v_level
  from public.profiles p where p.id = auth.uid();

  if public.is_founder() or v_role = 'admin' then
    return new;
  end if;

  if v_role = 'lecturer' then
    -- Older clients defaulted to a school-wide row; keep them working by
    -- narrowing the notice to the lecturer's own department.
    if new.audience_kind = 'school' then
      new.audience_kind := 'department';
      new.audience_value := v_dept;
    end if;
    if new.audience_kind = 'department' and new.audience_value is distinct from v_dept then
      raise exception 'Lecturers can only post to their own department';
    end if;
    if new.audience_kind = 'level' and new.audience_value is distinct from v_level then
      raise exception 'Lecturers can only post to their own level';
    end if;
    if new.audience_kind = 'faculty' then
      select d.faculty into v_faculty from public.departments d where d.name = v_dept;
      if new.audience_value is distinct from v_faculty then
        raise exception 'Lecturers can only post to their own faculty';
      end if;
    end if;
    return new;
  end if;

  -- Reps and helpers can never reach a wider audience. A mismatched row is
  -- narrowed to their own level or department instead of being accepted.
  if v_role in ('class_rep', 'classRep') then
    if new.audience_kind <> 'level' or new.audience_value is distinct from v_level then
      new.audience_kind := 'level';
      new.audience_value := v_level;
    end if;
    return new;
  end if;

  if v_role in ('dept_helper', 'deptHelper') then
    if new.audience_kind <> 'department' or new.audience_value is distinct from v_dept then
      new.audience_kind := 'department';
      new.audience_value := v_dept;
    end if;
    return new;
  end if;

  raise exception 'Your account cannot post notices';
end;
$$;

drop trigger if exists announcements_scope_guard on public.announcements;
drop trigger if exists announcements_audience_guard on public.announcements;
create trigger announcements_audience_guard
before insert or update on public.announcements
for each row execute function public.guard_announcement_audience();

-- ---------------------------------------------------------------
-- 4. Campus feed: post straight away, report for review,
--    keep for 7 days, allow one image.
-- ---------------------------------------------------------------
alter table public.confessions
  add column if not exists expires_at timestamptz not null default (now() + interval '7 days'),
  add column if not exists media_url text,
  add column if not exists media_type text;

alter table public.confessions
  drop constraint if exists confessions_media_type_check;
alter table public.confessions
  add constraint confessions_media_type_check
  check (media_type is null or media_type = 'image');

alter table public.confessions
  alter column status set default 'approved';

-- Posts are published immediately. The trigger still refuses a forged status
-- on update, so only admins/founder can change a post's state.
drop policy if exists "confessions submit" on public.confessions;
create policy "confessions post"
on public.confessions for insert to authenticated
with check (
  public.is_approved()
  and author_id = (select auth.uid())
  -- A deploy keeps the previously shipped client working while it posts
  -- `pending`; the new client posts straight into the feed.
  and status in ('approved', 'pending')
);

drop policy if exists "confessions read" on public.confessions;
create policy "confessions read"
on public.confessions for select to authenticated
using (
  public.is_approved() and (
    (status = 'approved' and expires_at > now())
    or public.is_admin()
    or author_id = (select auth.uid())
  )
);

grant select (id, content, status, created_at, post_as, author_name, media_url, media_type, expires_at)
  on public.confessions to authenticated;

create table if not exists phase1_private.confession_reports (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.confessions(id) on delete cascade,
  reporter_id uuid not null,
  reason text not null default 'other',
  details text,
  status text not null default 'open',
  created_at timestamptz not null default now(),
  unique (post_id, reporter_id)
);

create or replace function public.report_confession(p_post uuid, p_reason text default 'other')
returns void
language plpgsql
security definer
set search_path to ''
as $$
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

  -- Three separate reports hide a post until a moderator looks at it.
  if v_count >= 3 then
    update public.confessions set status = 'hidden' where id = p_post and status = 'approved';
  end if;
end;
$$;

create or replace function public.list_confession_reports()
returns table (
  id uuid,
  post_id uuid,
  reason text,
  details text,
  status text,
  created_at timestamptz,
  report_count bigint,
  post_text text,
  post_status text,
  post_author uuid
)
language plpgsql
stable
security definer
set search_path to ''
as $$
begin
  if not public.is_admin() then raise exception 'Moderator access required'; end if;
  return query
  select r.id, r.post_id, r.reason, r.details, r.status, r.created_at,
         count(*) over (partition by r.post_id) as report_count,
         c.content, c.status, c.author_id
  from phase1_private.confession_reports r
  join public.confessions c on c.id = r.post_id
  where r.status = 'open'
  order by r.created_at desc;
end;
$$;

create or replace function public.review_confession(p_post uuid, p_decision text)
returns void
language plpgsql
security definer
set search_path to ''
as $$
begin
  if not public.is_admin() then raise exception 'Moderator access required'; end if;
  if p_decision not in ('approve', 'remove') then raise exception 'Unknown decision'; end if;

  update public.confessions
  set status = case when p_decision = 'approve' then 'approved' else 'removed' end
  where id = p_post;

  update phase1_private.confession_reports
  set status = 'resolved'
  where post_id = p_post and status = 'open';
end;
$$;

grant execute on function public.report_confession(uuid, text) to authenticated;
grant execute on function public.list_confession_reports() to authenticated;
grant execute on function public.review_confession(uuid, text) to authenticated;

-- A post stays on its author's profile even after it leaves the feed.
create or replace function public.my_confessions()
returns table (
  id uuid, content text, status text, created_at timestamptz,
  post_as text, media_url text, media_type text, expires_at timestamptz
)
language plpgsql
stable
security definer
set search_path to ''
as $$
begin
  if not public.is_approved() then raise exception 'Approved account required'; end if;
  return query
    select c.id, c.content, c.status, c.created_at, c.post_as,
           c.media_url, c.media_type, c.expires_at
    from public.confessions c
    where c.author_id = auth.uid()
    order by c.created_at desc;
end;
$$;

-- ---------------------------------------------------------------
-- 5. Moments: 60-second videos that disappear after 24 hours
-- ---------------------------------------------------------------
create table if not exists public.moments (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null default auth.uid(),
  media_url text not null,
  poster_url text,
  duration_seconds int not null default 0,
  status text not null default 'approved',
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '24 hours'),
  constraint moments_duration_check check (duration_seconds between 0 and 60)
);

alter table public.moments enable row level security;

drop policy if exists "moments read" on public.moments;
create policy "moments read"
on public.moments for select to authenticated
using (public.is_approved() and (expires_at > now() or author_id = (select auth.uid()) or public.is_admin()));

drop policy if exists "moments post" on public.moments;
create policy "moments post"
on public.moments for insert to authenticated
with check (public.is_approved() and author_id = (select auth.uid()) and status = 'approved');

drop policy if exists "moments delete" on public.moments;
create policy "moments delete"
on public.moments for delete to authenticated
using (author_id = (select auth.uid()) or public.is_admin());

create or replace function public.guard_moment_insert()
returns trigger
language plpgsql
set search_path to ''
as $$
begin
  if new.duration_seconds > 60 then
    raise exception 'Moments can be at most 60 seconds long';
  end if;
  new.expires_at := now() + interval '24 hours';
  return new;
end;
$$;

drop trigger if exists moments_guard on public.moments;
create trigger moments_guard
before insert on public.moments
for each row execute function public.guard_moment_insert();

grant select, insert, delete on public.moments to authenticated;

-- Video needs to be allowed in the media bucket.
update storage.buckets
set allowed_mime_types = array[
      'image/jpeg','image/png','image/webp','audio/mpeg','audio/mp4','audio/aac',
      'audio/ogg','audio/webm','audio/wav','audio/x-m4a','application/pdf',
      'video/mp4','video/webm','video/quicktime','video/ogg'
    ],
    file_size_limit = 26214400
where id = 'chat-media';
