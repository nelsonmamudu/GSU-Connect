-- Rollback: remove Campus engagement persistence.
--
-- Drops the trigger and the four functions first, then the tables, so nothing is
-- left referring to a table that no longer exists.
--
-- This deletes every point, streak, active day and badge that has been recorded.
-- The profile screen does not break: src/lib/engagement.ts still has its derived
-- path, which rebuilds a points total and a streak from notices and reactions. The
-- numbers will be lower (no visit points, no freezes, no milestone badges), and the
-- ledger-driven counters go to zero.
--
-- Order matters: the trigger lives on public.announcements, which is not dropped.

drop trigger if exists award_points_on_announcement on public.announcements;

drop function if exists public.on_announcement_award_points();
drop function if exists public.record_campus_activity(date, text);
drop function if exists public.award_campus_badge(uuid, text, text);
drop function if exists public.award_campus_points(uuid, text, integer, text, text);

drop table if exists public.campus_badges;
drop table if exists public.campus_daily_activity;
drop table if exists public.campus_streaks;
drop table if exists public.campus_points;
