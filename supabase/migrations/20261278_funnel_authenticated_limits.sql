-- Authenticated-only funnel recording. The caller never chooses the account ID.
-- Signing-out events are no longer sent to this RPC; this intentionally loses
-- unauthenticated funnel visibility until a separately reviewed solution exists.
create table if not exists phase1_private.funnel_rate_limits (
  user_id uuid primary key,
  window_start timestamptz not null,
  hits integer not null check (hits > 0)
);
alter table phase1_private.funnel_rate_limits enable row level security;
revoke all on phase1_private.funnel_rate_limits from public, anon, authenticated;
revoke insert on public.funnel_events from public, anon, authenticated;
revoke usage on sequence public.funnel_events_id_seq from public, anon, authenticated;

create or replace function public.record_funnel_events(events jsonb)
returns integer language plpgsql security definer set search_path = '' as $fn$
declare
  actor uuid := auth.uid();
  item jsonb;
  event_name text;
  sid text;
  metadata jsonb;
  inserted integer := 0;
  affected integer;
  hits integer;
begin
  if actor is null then raise exception 'Authentication required' using errcode = '42501'; end if;
  if events is null or jsonb_typeof(events) <> 'array' or jsonb_array_length(events) > 50
     or octet_length(events::text) > 131072 then
    raise exception 'Invalid funnel batch' using errcode = '22023';
  end if;
  insert into phase1_private.funnel_rate_limits as limits(user_id,window_start,hits)
  values (actor, now(), 1)
  on conflict (user_id) do update set
    window_start = case when limits.window_start <= now() - interval '1 hour' then now() else limits.window_start end,
    hits = case when limits.window_start <= now() - interval '1 hour' then 1 else limits.hits + 1 end
  returning limits.hits into hits;
  if hits > 120 then raise exception 'RATE_LIMITED' using errcode = 'P0001'; end if;
  for item in select value from jsonb_array_elements(events) loop
    if jsonb_typeof(item) <> 'object' then raise exception 'Invalid event' using errcode='22023'; end if;
    event_name := item->>'event';
    sid := nullif(item->>'session_id', '');
    metadata := coalesce(item->'meta', '{}'::jsonb);
    if event_name is null or event_name <> all (array[
      'auth_view','signup_step_reached','signup_step_completed','signup_proof_selected',
      'signup_submitted','auth_error','status_gate_view','proof_upload_started',
      'proof_upload_succeeded','proof_upload_failed','status_change','recovery_prompt_shown',
      'recovery_email_sent','recovery_email_confirmed'
    ]) or octet_length(coalesce(sid,'')) > 128 or jsonb_typeof(metadata) <> 'object'
       or octet_length(metadata::text) > 2048 then
      raise exception 'Invalid event' using errcode = '22023';
    end if;
    insert into public.funnel_events(event,user_id,session_id,meta)
      values (event_name, actor, sid, metadata) on conflict (dedupe_key) do nothing;
    get diagnostics affected = row_count;
    inserted := inserted + affected;
  end loop;
  return inserted;
end;
$fn$;
revoke all on function public.record_funnel_events(jsonb) from public, anon, authenticated;
grant execute on function public.record_funnel_events(jsonb) to authenticated;
