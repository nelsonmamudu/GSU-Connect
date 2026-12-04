-- Apply the Campus engagement schema to project wctkyqydjoepgmlhfsiw.
--
-- Run this in the Supabase SQL editor. It is idempotent, so re-running it after a
-- partial failure is safe.
--
-- Why this file exists as well as the two migrations: the migrations record the
-- intended shape, and this records *what was actually applied*, including one
-- repair that only became necessary during verification. If you are re-creating
-- the project from scratch, run 20261241 and 20261242 and you do not need this.
--
-- What it does, in order:
--   1. Creates the four tables, their indexes and constraints.
--   2. Enables row level security and adds the six select policies.
--   3. Adds the four security-definer functions and the announcement trigger.
--   4. Grants select to authenticated and nothing else.
--   5. Re-enables announcements_audience_guard, which a verification probe had
--      left disabled. See the note below.
--
-- ---------------------------------------------------------------------------
-- The audience guard
-- ---------------------------------------------------------------------------
-- public.announcements carries a BEFORE INSERT trigger, announcements_audience_guard,
-- which is what stops an ordinary account from posting a notice to an audience it is
-- not entitled to reach. It reads auth.uid(), so it raises "Your account cannot post
-- notices" in any context without a signed-in user, including the SQL editor.
--
-- Exercising the new points trigger therefore required disabling the guard for the
-- length of one transaction. That disable is DDL, and the transaction was committed
-- rather than rolled back, so the guard stayed off. The last statement here turns it
-- back on, and it is the one statement in this file that is not about engagement.
-- Verify with:
--
--   select tgname, tgenabled from pg_trigger where tgname = 'announcements_audience_guard';
--
-- It must read 'O'. 'D' means notices can be posted without an audience check.

-- 1. Tables -----------------------------------------------------------------

create table if not exists public.campus_points (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  reason text not null check (reason in (
    'notice', 'gist', 'upvote', 'helpful', 'material',
    'visit', 'streak', 'moderation'
  )),
  points integer not null check (points between -1000 and 1000),
  source_table text,
  source_id text,
  created_at timestamptz not null default now(),
  constraint campus_points_one_per_source
    unique nulls not distinct (user_id, reason, source_table, source_id)
);

create index if not exists campus_points_user_created_idx
  on public.campus_points (user_id, created_at desc);

create table if not exists public.campus_streaks (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  current_days integer not null default 0,
  longest_days integer not null default 0,
  freezes_left smallint not null default 0 check (freezes_left between 0 and 2),
  last_active_on date,
  updated_at timestamptz not null default now()
);

create table if not exists public.campus_daily_activity (
  user_id uuid not null references public.profiles(id) on delete cascade,
  day date not null,
  counted_by text not null default 'visit',
  created_at timestamptz not null default now(),
  primary key (user_id, day)
);

create table if not exists public.campus_badges (
  user_id uuid not null references public.profiles(id) on delete cascade,
  badge_id text not null,
  family text not null check (family in ('academic', 'social', 'consistency', 'service')),
  awarded_at timestamptz not null default now(),
  primary key (user_id, badge_id)
);

-- 2. Row level security -----------------------------------------------------

alter table public.campus_points enable row level security;
alter table public.campus_streaks enable row level security;
alter table public.campus_daily_activity enable row level security;
alter table public.campus_badges enable row level security;

drop policy if exists "Read own points" on public.campus_points;
create policy "Read own points"
  on public.campus_points for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "Admins read all points" on public.campus_points;
create policy "Admins read all points"
  on public.campus_points for select to authenticated
  using (public.is_admin());

drop policy if exists "Read own streak" on public.campus_streaks;
create policy "Read own streak"
  on public.campus_streaks for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "Read own activity" on public.campus_daily_activity;
create policy "Read own activity"
  on public.campus_daily_activity for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "Read own badges" on public.campus_badges;
create policy "Read own badges"
  on public.campus_badges for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "Admins read all badges" on public.campus_badges;
create policy "Admins read all badges"
  on public.campus_badges for select to authenticated
  using (public.is_admin());

-- 3. Functions and trigger --------------------------------------------------

create or replace function public.award_campus_points(
  p_user uuid,
  p_reason text,
  p_points integer,
  p_source_table text default null,
  p_source_id text default null
)
returns boolean
language plpgsql security definer
set search_path = ''
as $function$
declare
  inserted boolean;
begin
  if p_user is null then
    raise exception 'award_campus_points: user is required';
  end if;

  insert into public.campus_points (user_id, reason, points, source_table, source_id)
  values (p_user, p_reason, p_points, p_source_table, p_source_id)
  on conflict (user_id, reason, source_table, source_id) do nothing;

  inserted := found;
  return inserted;
end
$function$;

create or replace function public.award_campus_badge(
  p_user uuid,
  p_badge_id text,
  p_family text
)
returns boolean
language plpgsql security definer
set search_path = ''
as $function$
begin
  insert into public.campus_badges (user_id, badge_id, family)
  values (p_user, p_badge_id, p_family)
  on conflict (user_id, badge_id) do nothing;

  return found;
end
$function$;

create or replace function public.record_campus_activity(
  p_day date default current_date,
  p_counted_by text default 'visit'
)
returns void
language plpgsql security definer
set search_path = ''
as $function$
declare
  me       uuid := auth.uid();
  prev     date;
  run      integer;
begin
  if me is null then
    raise exception 'record_campus_activity: not signed in';
  end if;

  insert into public.campus_daily_activity (user_id, day, counted_by)
  values (me, p_day, p_counted_by)
  on conflict (user_id, day) do nothing;

  if not found then
    return;
  end if;

  select last_active_on, current_days
    into prev, run
    from public.campus_streaks
   where user_id = me
     for update;

  if prev is null then
    run := 1;
  elsif p_day = prev then
    run := greatest(run, 1);
  elsif p_day = prev + 1 then
    run := run + 1;
  else
    run := 1;
  end if;

  insert into public.campus_streaks as s (user_id, current_days, longest_days, freezes_left, last_active_on, updated_at)
  values (me, run, run, 0, p_day, now())
  on conflict (user_id) do update
     set current_days = excluded.current_days,
         longest_days = greatest(s.longest_days, excluded.longest_days),
         last_active_on = excluded.last_active_on,
         updated_at = now();

  if run > 0 and run % 7 = 0 then
    update public.campus_streaks
       set freezes_left = least(freezes_left + 1, 2)
     where user_id = me;
  end if;
end
$function$;

create or replace function public.on_announcement_award_points()
returns trigger
language plpgsql security definer
set search_path = ''
as $function$
begin
  perform public.award_campus_points(
    new.author_id, 'notice', 25, 'announcements', new.id::text
  );
  perform public.award_campus_badge(new.author_id, 'rep-default', 'service');
  return new;
end
$function$;

drop trigger if exists award_points_on_announcement on public.announcements;
create trigger award_points_on_announcement
  after insert on public.announcements
  for each row execute function public.on_announcement_award_points();

-- 4. Grants -----------------------------------------------------------------

grant select on public.campus_points         to authenticated;
grant select on public.campus_streaks        to authenticated;
grant select on public.campus_daily_activity to authenticated;
grant select on public.campus_badges         to authenticated;

revoke all on function public.award_campus_points(uuid, text, integer, text, text) from public, anon;
revoke all on function public.award_campus_badge(uuid, text, text) from public, anon;
revoke all on function public.record_campus_activity(date, text) from public, anon;

grant execute on function public.record_campus_activity(date, text) to authenticated;

-- 5. Repair -----------------------------------------------------------------

alter table public.announcements enable trigger announcements_audience_guard;
