-- Rollback: stop de-duplicating funnel events.
--
-- The client falls back to a plain insert as soon as the column is gone, so run
-- this only together with the build that changes the client back.

drop index if exists public.funnel_events_dedupe_key_idx;

alter table public.funnel_events
  drop column if exists dedupe_key;
