-- Let signed-out visitors record funnel events.
--
-- The events that matter most here happen before anyone signs in: opening the
-- auth screen, reaching and completing signup steps, a failed sign-in. On those
-- screens the browser has no session and runs as `anon`, so the recording
-- function has to be executable by that role or the whole top of the funnel is
-- invisible.
--
-- It is a definer function, so anon gets no read access and no table rights: it
-- can only add event rows, and the dedupe key caps what one session can add to
-- one row per event per step.
--
-- Rollback: supabase/rollbacks/20261239_funnel_events_anon_execute_down.sql

grant execute on function public.record_funnel_events(jsonb) to anon;
