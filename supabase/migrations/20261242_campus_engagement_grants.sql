-- Read grants for the engagement tables.
--
-- The tables in 20261241 were created with row level security on and policies
-- written, but no table privileges. In Postgres a policy only filters rows the
-- role is already allowed to read, so `authenticated` could not read even its own
-- points: the client would have got "permission denied" rather than an empty
-- shelf. This grants exactly the one verb the screens need.
--
-- Read only, on purpose. There is no insert, update or delete grant on any of
-- these tables and there must not be one: every write goes through the
-- security-definer functions, so a student cannot award themselves points or a
-- badge even with a hand-rolled request. The revokes below make that explicit
-- rather than implied by omission.
--
-- Rollback: supabase/rollbacks/20261242_campus_engagement_grants_down.sql

grant select on public.campus_points         to authenticated;
grant select on public.campus_streaks        to authenticated;
grant select on public.campus_daily_activity to authenticated;
grant select on public.campus_badges         to authenticated;

revoke insert, update, delete on public.campus_points         from anon, authenticated;
revoke insert, update, delete on public.campus_streaks        from anon, authenticated;
revoke insert, update, delete on public.campus_daily_activity from anon, authenticated;
revoke insert, update, delete on public.campus_badges         from anon, authenticated;
