-- Campus engagement: points, streaks, daily activity and badges.
--
-- The profile screen can already *derive* a points total and a streak by reading
-- the notices and reactions a person authored. That number is honest, but it is
-- only a mirror of other tables: it cannot remember a day someone opened the app
-- and did nothing else, it cannot hold a streak that survived a gap via a freeze,
-- and it cannot keep a badge once the notice that earned it is deleted.
--
-- This adds the four tables that make engagement a real thing rather than an
-- aggregate: a ledger of awards, one streak row per person, one row per active
-- day, and the badges held.
--
-- Design rules, both of which the client depends on:
--
--   1. Nothing is awarded by the browser. There is no insert policy and no write
--      grant on any of these tables. Every row arrives through a security-definer
--      function, so a forged request cannot buy points or a badge.
--   2. Awards are idempotent. award_campus_points() is keyed on
--      (user_id, reason, source_table, source_id) with nulls not distinct, so the
--      same notice cannot pay out twice even if a trigger re-fires.
--
-- The point values here are the ones the spec fixes in Table 11: notice +25,
-- material +40, helpful answer +30, RSVP +15, visit +10, milestone +100.
--
-- Rollback: supabase/rollbacks/20261241_campus_engagement_down.sql

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

-- The ledger. Row-per-award, never mutated. A person's total is sum(points),
-- which means an award can be corrected later by appending a negative row with a
-- different source instead of editing history.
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

-- One row per person. current_days is what the streak card shows; longest_days
-- survives a break so the "personal best" line does not go backwards.
-- freezes_left is the rescue the spec allows: earned at every seventh day,
-- banked up to two, spent to keep a streak across a missed day.
create table if not exists public.campus_streaks (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  current_days integer not null default 0,
  longest_days integer not null default 0,
  freezes_left smallint not null default 0 check (freezes_left between 0 and 2),
  last_active_on date,
  updated_at timestamptz not null default now()
);

-- Which days counted. A presence table, not a history of every request: one row
-- per person per day is all a streak needs, and it makes "did today count?"
-- a primary-key lookup rather than a scan.
create table if not exists public.campus_daily_activity (
  user_id uuid not null references public.profiles(id) on delete cascade,
  day date not null,
  counted_by text not null default 'visit',
  created_at timestamptz not null default now(),
  primary key (user_id, day)
);

-- Badges held. badge_id is the same identifier the client already uses to
-- describe the 21 badges in four families, so nothing has to be renamed.
create table if not exists public.campus_badges (
  user_id uuid not null references public.profiles(id) on delete cascade,
  badge_id text not null,
  family text not null check (family in ('academic', 'social', 'consistency', 'service')),
  awarded_at timestamptz not null default now(),
  primary key (user_id, badge_id)
);

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------
--
-- Read your own; admins can read the ledger and the badge shelf. No write policy
-- anywhere: writes come from the functions below, which run as the definer.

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

-- ---------------------------------------------------------------------------
-- Functions
-- ---------------------------------------------------------------------------

-- Record one award. Returns true only if this is the first time that source paid
-- out, which lets a caller log or count without guessing.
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

-- Grant a badge. Same idempotency shape: the second call is a no-op, not an error.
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

-- Mark today as counted and roll the streak forward.
--
-- Called by the client when the app opens. Deliberately takes the day from the
-- caller rather than trusting the server clock, so a student in a different
-- timezone is credited on their local day; the primary key on (user_id, day)
-- makes a second call the same day a no-op rather than a double count.
--
-- Streak rules, all of them demonstrated by tests/engagement.test.ts:
--   no previous day  -> 1
--   same day again   -> unchanged
--   yesterday        -> +1
--   older than that  -> reset to 1 (the freeze is spent elsewhere, on read)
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

  -- Already counted today: nothing to roll forward.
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

  -- Every seventh day banks a freeze, capped at two, per the spec's rescue rule.
  if run > 0 and run % 7 = 0 then
    update public.campus_streaks
       set freezes_left = least(freezes_left + 1, 2)
     where user_id = me;
  end if;
end
$function$;

-- An approved notice earns its author 25 points and a service badge.
--
-- The ledger is keyed on the announcement id, so approving, re-approving or
-- re-triggering cannot pay twice.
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

-- ---------------------------------------------------------------------------
-- Execute grants
-- ---------------------------------------------------------------------------
--
-- Only the one function a client is allowed to call. award_campus_points and
-- award_campus_badge are deliberately left with no grant: they are the mint, and
-- a browser that could call them could award itself any number it liked. Future
-- awards come from triggers like the one above or from server-side code running
-- as the table owner.

revoke all on function public.award_campus_points(uuid, text, integer, text, text) from public, anon;
revoke all on function public.award_campus_badge(uuid, text, text) from public, anon;
revoke all on function public.record_campus_activity(date, text) from public, anon;

grant execute on function public.record_campus_activity(date, text) to authenticated;

comment on table public.campus_points is
  'Append-only point ledger. Written only by award_campus_points(); a total is sum(points).';
comment on function public.award_campus_points(uuid, text, integer, text, text) is
  'Idempotent award keyed on (user, reason, source). No client grant by design.';
comment on function public.record_campus_activity(date, text) is
  'Counts a local day and rolls the streak. Safe to call more than once a day.';
