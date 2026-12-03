-- Rollback: drop the read grants on the engagement tables.
--
-- Leaves the tables in place. Screens that read points, streaks or badges will
-- start failing with "permission denied" until the grants are restored; that is
-- the expected state if you are deliberately closing the read path.

revoke select on public.campus_points         from authenticated;
revoke select on public.campus_streaks        from authenticated;
revoke select on public.campus_daily_activity from authenticated;
revoke select on public.campus_badges         from authenticated;
