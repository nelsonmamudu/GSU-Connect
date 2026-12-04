-- Rollback: remove the freeze-spending rule and the cohort leaderboard.
--
-- Puts record_campus_activity back to the version that reset a streak on any
-- gap, drops the leaderboard function, and widens the freeze cap back to two so
-- nothing inserted under the old rule fails.
--
-- It does not delete data. A day written with counted_by = 'freeze' stays, and
-- so does any freeze that was spent; the columns are unchanged. After this, a
-- bridged day simply looks like a day someone showed up.

drop function if exists public.campus_cohort_leaderboard(date);
drop function if exists public.campus_week_start(date);

alter table public.campus_streaks drop constraint if exists campus_streaks_freezes_left_check;
alter table public.campus_streaks
  add constraint campus_streaks_freezes_left_check
  check (freezes_left between 0 and 2);

-- Put the column constraint back to what the database accepts without a freeze,
-- but keep every value that was there before this migration. Dropping it
-- outright would also have dropped 'notice', 'vote' and 'material', which are
-- written by code outside this repo.
do $do$
declare
  existing text;
begin
  select pg_get_constraintdef(c.oid) into existing
    from pg_constraint c
   where c.conname = 'campus_daily_activity_counted_by_check'
     and c.conrelid = 'public.campus_daily_activity'::regclass;

  if existing is not null and existing like '%freeze%' then
    alter table public.campus_daily_activity
      drop constraint campus_daily_activity_counted_by_check;
    alter table public.campus_daily_activity
      add constraint campus_daily_activity_counted_by_check
      check (counted_by in ('visit', 'post', 'notice', 'vote', 'material'));
  end if;
end
$do$;

-- Back to the pre-rescue body: any gap resets, no freeze is ever spent.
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
