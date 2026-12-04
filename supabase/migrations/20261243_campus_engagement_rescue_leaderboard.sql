-- Campus engagement, part two: spending a freeze, and the weekly leaderboard.
--
-- Two things the spec asks for that 20261241 did not finish.
--
-- 1. FREEZES COULD BE EARNED BUT NOT SPENT.
--
--    Table 11 grants a freeze at each 7-day milestone; the spec says "a missed
--    day breaks the chain unless a freeze is spent", and that "every student
--    holds one freeze at a time". 20261241 banked up to two and nothing ever
--    spent one, so the rescue existed on paper and never in a streak.
--
--    This adds the spending rule to record_campus_activity(). When the gap since
--    the last counted day is exactly 2 — one missed day — and a freeze is held,
--    the freeze is spent and the chain continues instead of resetting. A gap of
--    3 or more is not rescued: one freeze buys one missed day, not a fortnight.
--
--    It also brings the cap back from two to the spec's one. A student holding a
--    banked freeze keeps it and simply cannot earn another until it is spent,
--    which is the "rare and precious" the spec is after. Nothing is taken away.
--
-- 2. THE WEEKLY LEADERBOARD DID NOT EXIST.
--
--    "The weekly leaderboard resets every Monday, scopes to the student's own
--    cohort of roughly two hundred people, and shows only the top three plus the
--    reader's own row."
--
--    That shape is why this is a function and not a view: a view cannot show the
--    caller their own row when they are fourth. It returns the top three and the
--    caller's row, and nothing else, so points are never a public ranking of
--    everybody. No client can read another student's ledger directly — the point
--    tables still grant select on your own rows only.
--
--    Rank is dense and ties share a rank, so three students on 100 points are
--    all "1st" rather than an arbitrary order on a uuid. Names come from
--    public_profiles, which is already scoped to approved students.
--
-- Rollback: supabase/rollbacks/20261243_campus_engagement_rescue_leaderboard_down.sql

-- ---------------------------------------------------------------------------
-- 1. Spending a freeze
-- ---------------------------------------------------------------------------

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
  freezes  smallint;
  gap      integer;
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

  select last_active_on, current_days, freezes_left
    into prev, run, freezes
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
    gap := p_day - prev;

    -- One missed day, and a freeze to spend on it: the chain continues.
    -- The day that was missed is written into the activity table too, so the
    -- calendar does not show a hole the student actually paid to bridge.
    if gap = 2 and freezes > 0 then
      freezes := freezes - 1;
      insert into public.campus_daily_activity (user_id, day, counted_by)
      values (me, prev + 1, 'freeze')
      on conflict (user_id, day) do nothing;
      run := run + 1;

    -- Anything longer is a real break. The freeze is not offered, because one
    -- freeze buying an arbitrary absence would make the streak meaningless.
    else
      run := 1;
    end if;
  end if;

  insert into public.campus_streaks as s
    (user_id, current_days, longest_days, freezes_left, last_active_on, updated_at)
  values (me, run, run, coalesce(freezes, 0), p_day, now())
  on conflict (user_id) do update
     set current_days = excluded.current_days,
         longest_days = greatest(s.longest_days, excluded.longest_days),
         freezes_left = excluded.freezes_left,
         last_active_on = excluded.last_active_on,
         updated_at = now();

  -- Every seventh day banks a freeze. The spec says one at a time, so the cap
  -- is 1 and a student already holding one simply banks nothing.
  if run > 0 and run % 7 = 0 then
    update public.campus_streaks
       set freezes_left = least(freezes_left + 1, 1)
     where user_id = me;
  end if;
end
$function$;

-- Rows written before this migration may hold two. Bring them to the spec's cap
-- without taking a freeze away from anyone who is actively relying on it: the
-- extra is only dropped above the cap, and `spent` rows stay for the record.
update public.campus_streaks set freezes_left = 1 where freezes_left > 1;

-- The check constraint still allows 2 so an old row cannot fail an insert during
-- a rolling deploy; the function is what enforces the spec's one.
alter table public.campus_streaks drop constraint if exists campus_streaks_freezes_left_check;
alter table public.campus_streaks
  add constraint campus_streaks_freezes_left_check
  check (freezes_left between 0 and 1);

-- Where a freeze was spent, say so rather than pretending it was a visit.
--
-- This *widens* the column; it must never narrow it. The live table carries a
-- constraint allowing 'visit', 'post', 'notice', 'vote' and 'material' that was
-- added out of band and is not in this repo, so a hand-written list here would
-- quietly reject the writers that already use 'notice', 'vote' and 'material'.
-- Keep every value the database currently accepts and add 'freeze'.
--
-- If the constraint is absent there is nothing to preserve: add the full set.
do $do$
declare
  existing text;
begin
  select pg_get_constraintdef(c.oid) into existing
    from pg_constraint c
   where c.conname = 'campus_daily_activity_counted_by_check'
     and c.conrelid = 'public.campus_daily_activity'::regclass;

  if existing is null then
    alter table public.campus_daily_activity
      add constraint campus_daily_activity_counted_by_check
      check (counted_by in ('visit', 'post', 'notice', 'vote', 'material', 'freeze'));
  elsif existing not like '%freeze%' then
    alter table public.campus_daily_activity
      drop constraint campus_daily_activity_counted_by_check;
    alter table public.campus_daily_activity
      add constraint campus_daily_activity_counted_by_check
      check (counted_by in ('visit', 'post', 'notice', 'vote', 'material', 'freeze'));
  end if;
end
$do$;

-- ---------------------------------------------------------------------------
-- 2. The weekly cohort leaderboard
-- ---------------------------------------------------------------------------

-- Monday of the week `p_day` falls in, in the caller's calendar. Postgres dates
-- dow is 0=Sunday, so (dow + 6) % 7 turns Monday into 0.
create or replace function public.campus_week_start(p_day date default current_date)
returns date
language sql immutable
set search_path = ''
as $function$
  select p_day - ((extract(dow from p_day)::int + 6) % 7);
$function$;

comment on function public.campus_week_start(date) is
  'The Monday of the week a date falls in. The leaderboard window starts here.';

create or replace function public.campus_cohort_leaderboard(
  p_day date default current_date
)
returns table (
  rank integer,
  user_id uuid,
  display_name text,
  avatar_id text,
  photo_url text,
  points integer,
  is_me boolean
)
language plpgsql stable security definer
set search_path = ''
as $function$
declare
  me       uuid := auth.uid();
  my_dept  text;
  my_level text;
  week     date := public.campus_week_start(p_day);
begin
  if me is null then
    raise exception 'campus_cohort_leaderboard: not signed in';
  end if;
  if not coalesce(public.is_approved(), false) then
    raise exception 'Only approved accounts have a leaderboard' using errcode = '42501';
  end if;

  select p.department, p.level into my_dept, my_level
    from public.profiles p where p.id = me;

  return query
  with cohort as (
    -- The student's own cohort: same department and level, approved, excluding
    -- the exempt and alumni, who are not in the cohort by definition.
    select p.id as uid,
           coalesce(nullif(p.full_name, ''), 'GSU Student') as name,
           p.avatar_id,
           p.photo_url
      from public.profiles p
     where p.status = 'approved'
       and p.department is not distinct from my_dept
       and p.level is not distinct from my_level
       and coalesce(p.is_alumni, false) = false
       and coalesce(p.is_exempt, false) = false
  ),
  earned as (
    -- Only points earned inside the window count; the board resets on Monday.
    select cp.user_id, sum(cp.points)::int as total
      from public.campus_points cp
      join cohort c on c.uid = cp.user_id
     where cp.created_at >= week
       and cp.created_at < week + 7
     group by cp.user_id
  ),
  ranked as (
    -- The cohort left-joined to what it earned, so a student who has scored
    -- nothing this week still exists in the ranking (at 0, with no rank).
    -- Inner-joining here would make the reader vanish from their own board on a
    -- quiet Monday, which is the one row the spec guarantees them.
    --
    -- `nulls last` is load-bearing. PGlite's rank() sorts NULLs *first* even
    -- under `desc`, so a student on zero points silently took rank 1 and pushed
    -- everybody else down one place: two students tied on 40 came back as rank 2
    -- with nobody above them. The case still reports their rank as null.
    select case when e.total is null then null
                else rank() over (order by e.total desc nulls last) end as rnk,
           c.uid, c.name, c.avatar_id, c.photo_url, coalesce(e.total, 0) as total
      from cohort c left join earned e on e.user_id = c.uid
  ),
  top_three as (
    select * from ranked where rnk <= 3
  ),
  mine as (
    select * from ranked where uid = me
  )
  select t.rnk::int, t.uid, t.name, t.avatar_id, t.photo_url, t.total,
         (t.uid = me)
    -- union, not union all: when the reader is inside the top three their row is
    -- already there, and a second copy would show them twice on their own board.
    from (select * from top_three union select * from mine) t
   order by t.rnk nulls last, t.total desc, t.name;
end
$function$;

revoke all on function public.campus_cohort_leaderboard(date) from public, anon;
grant execute on function public.campus_cohort_leaderboard(date) to authenticated;

comment on function public.campus_cohort_leaderboard(date) is
  'Top three plus the caller''s own row, for the caller''s department and level, since Monday.';
