-- Record funnel events through one function, so duplicates are ignored without
-- handing every signed-in account read access to the analytics table.
--
-- PostgREST's upsert needs SELECT on the target table to resolve the conflict,
-- and this table deliberately has no read policy: it holds user ids and the
-- text of sign-up errors. Rather than grant reads to every account, the write
-- goes through a function that runs with the definer's rights and does the
-- conflict handling inside the database.
--
-- The conflict target is the generated `dedupe_key` added in
-- 20261236_funnel_event_dedupe.sql: event name, session and signup step. A
-- resent batch therefore lands as nothing at all, and a returning user in a new
-- session counts again.
--
-- Rollback: supabase/rollbacks/20261237_record_funnel_events_down.sql

create or replace function public.record_funnel_events(events jsonb)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  inserted integer;
begin
  if events is null or jsonb_typeof(events) <> 'array' then
    return 0;
  end if;

  with incoming as (
    select
      (e->>'event') as event,
      nullif(e->>'user_id', '')::uuid as user_id,
      nullif(e->>'session_id', '') as session_id,
      coalesce(e->'meta', '{}'::jsonb) as meta
    from jsonb_array_elements(events) as e
  ), written as (
    insert into public.funnel_events (event, user_id, session_id, meta)
    select event, user_id, session_id, meta
    from incoming
    where event is not null
    on conflict (dedupe_key) do nothing
    returning 1
  )
  select count(*) into inserted from written;

  return coalesce(inserted, 0);
end;
$$;

revoke all on function public.record_funnel_events(jsonb) from public, anon;
grant execute on function public.record_funnel_events(jsonb) to authenticated;
