-- Rollback: remove the identity from funnel_events.id.
--
-- Only run this if the table is being dropped or rebuilt; without the identity
-- no insert can succeed.

alter table public.funnel_events
  alter column id drop identity if exists;
