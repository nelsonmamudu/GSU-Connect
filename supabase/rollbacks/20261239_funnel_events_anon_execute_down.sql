-- Rollback: stop signed-out visitors from recording funnel events.
--
-- The auth-screen and signup steps go dark immediately; run this only with the
-- client change that stops sending before sign-in.

revoke execute on function public.record_funnel_events(jsonb) from anon;
