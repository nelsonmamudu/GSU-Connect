-- Rollback: drop the funnel recording function.
--
-- Run this only together with the build that goes back to a direct insert.

drop function if exists public.record_funnel_events(jsonb);
