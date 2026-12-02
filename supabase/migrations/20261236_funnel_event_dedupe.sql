-- Make funnel events countable once per session.
--
-- The client queues events in local storage and resends anything the server did
-- not acknowledge. That is at-least-once by design: if a request reached the
-- database but its response was lost, the next page load sends the same batch
-- again, and a busy morning shows two sign-ups where there was one.
--
-- The fix is a server-side key. `dedupe_key` is generated from the three things
-- that make an event distinct: its name, the session it happened in and the
-- signup step it records. A returning user in a new session is a new count, and
-- reaching step 1 and step 2 in the same session stays two events.
--
-- Sessions are deliberately part of the key and days are not: one person
-- finishing signup twice from two browsers is two signups, which is what the
-- funnel is measuring.
--
-- Events with no session (anything recorded before a session existed) keep a
-- null key, and nulls never collide, so nothing that cannot be attributed is
-- silently dropped.
--
-- Duplicates already in the table are collapsed first: the earliest row for each
-- key is kept, later copies are deleted, so the unique index can be built. The
-- table is empty at the time of writing; this is here so the migration is safe
-- on a database that has been collecting events.
--
-- Rollback: supabase/rollbacks/20261236_funnel_event_dedupe_down.sql

alter table public.funnel_events
  add column if not exists dedupe_key text generated always as (
    case
      when session_id is null then null
      else event || ':' || session_id || ':' || coalesce(meta->>'step', '')
    end
  ) stored;

delete from public.funnel_events e
using public.funnel_events keeper
where e.dedupe_key is not null
  and e.dedupe_key = keeper.dedupe_key
  and (keeper.created_at, keeper.id::text) < (e.created_at, e.id::text);

create unique index if not exists funnel_events_dedupe_key_idx
  on public.funnel_events (dedupe_key);
