-- 20261327_pending_reminder_email.sql
-- Send the pending-signup reminder through the review email worker instead of
-- stamping profiles.last_reminder_at without sending anything.
--
-- Flow:
--   1. The review-decision-email Edge Function forwards the reviewer's own JWT
--      and calls public.prepare_pending_reminder(target). The database re-checks
--      the active approved review session, can_review(target), pending status,
--      the 20-hour cooldown and the private verified recovery inbox. It reserves
--      a short-lived attempt row and returns the destination + stable Brevo
--      idempotency key only to that authorized reviewer.
--   2. The Edge Function sends one message through Brevo.
--   3. On provider acceptance it calls public.complete_pending_reminder(...,
--      'sent'), which sets last_reminder_at = now(). On failure it calls with
--      'failed', which only clears the reservation; last_reminder_at is not
--      changed.
--
-- Both RPCs are authenticated-only and fail closed for anyone who is not an
-- active approved reviewer for the target. No new anonymous surface exists.
-- The old public.nudge_pending_signup(target) no longer stamps the timestamp:
-- it keeps its session gate and refuses, because a database call alone cannot
-- deliver an email.
--
-- ROLLBACK:
--   drop function if exists public.complete_pending_reminder(uuid, uuid, text);
--   drop function if exists public.prepare_pending_reminder(uuid);
--   drop table if exists phase1_private.pending_reminder_reservations;
--   (restore public.nudge_pending_signup from the pre-20261327 definition)

begin;

-- Short-lived reservation so two reviewers clicking at once cannot both send
-- inside the cooldown window. Holds no destination address or email content.
create table phase1_private.pending_reminder_reservations (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  event_key uuid not null default gen_random_uuid() unique,
  actor_id uuid not null references public.profiles(id) on delete cascade,
  reserved_at timestamptz not null default clock_timestamp(),
  expires_at timestamptz not null default clock_timestamp() + interval '5 minutes'
);

alter table phase1_private.pending_reminder_reservations enable row level security;
revoke all on phase1_private.pending_reminder_reservations
  from public, anon, authenticated;

comment on table phase1_private.pending_reminder_reservations is
  'One in-flight pending-signup reminder per applicant. Holds no destination address, message body or reviewer data beyond the acting reviewer id.';

create function public.prepare_pending_reminder(target uuid)
returns table (event_key uuid, recovery_email text, first_name text)
language plpgsql
volatile
security definer
set search_path = ''
as $fn$
declare
  v_key uuid;
  v_email text;
  v_first text;
  v_last timestamptz;
begin
  if not phase1_private.review_session_active() then
    raise exception 'Active approved session required' using errcode = '42501';
  end if;
  if target is null or not public.can_review(target) then
    raise exception 'You cannot review this applicant' using errcode = '42501';
  end if;

  select p.last_reminder_at,
         coalesce(nullif(split_part(btrim(p.full_name), ' ', 1), ''), 'there')
    into v_last, v_first
    from public.profiles p
   where p.id = target and p.status = 'pending';
  if not found then
    raise exception 'That applicant is no longer pending';
  end if;
  if v_last is not null and v_last > now() - interval '20 hours' then
    raise exception 'Already reminded in the last 20 hours';
  end if;

  select nullif(btrim(v.email), '')
    into v_email
    from phase1_private.verified_recovery v
   where v.user_id = target;
  if v_email is null
     or v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]{2,}$' then
    raise exception 'No recovery email on file';
  end if;

  delete from phase1_private.pending_reminder_reservations r
   where r.user_id = target and r.expires_at <= clock_timestamp();

  insert into phase1_private.pending_reminder_reservations as r (user_id, actor_id)
  values (target, auth.uid())
  on conflict (user_id) do nothing
  returning r.event_key into v_key;
  if v_key is null then
    raise exception 'A reminder is already being sent. Wait a moment and try again.';
  end if;

  return query select v_key as event_key, v_email as recovery_email, v_first as first_name;
end
$fn$;

revoke all on function public.prepare_pending_reminder(uuid) from public, anon;
grant execute on function public.prepare_pending_reminder(uuid) to authenticated;

comment on function public.prepare_pending_reminder(uuid) is
  'Authenticated reviewer only: re-checks active approved session, can_review(target), pending status, 20-hour cooldown and the verified recovery inbox; reserves a reminder attempt and returns the destination and idempotency key to the caller.';

create function public.complete_pending_reminder(
  target uuid,
  p_event_key uuid,
  outcome text
) returns timestamptz
language plpgsql
volatile
security definer
set search_path = ''
as $fn$
declare
  v_sent_at timestamptz;
begin
  if not phase1_private.review_session_active() then
    raise exception 'Active approved session required' using errcode = '42501';
  end if;
  if target is null or not public.can_review(target) then
    raise exception 'You cannot review this applicant' using errcode = '42501';
  end if;
  if outcome not in ('sent', 'failed') then
    raise exception 'Invalid reminder outcome';
  end if;

  perform 1
    from phase1_private.pending_reminder_reservations r
   where r.user_id = target and r.event_key = p_event_key
     for update;
  if not found then
    raise exception 'Reminder request not found or expired';
  end if;

  if outcome = 'sent' then
    update public.profiles p
       set last_reminder_at = clock_timestamp(), updated_at = clock_timestamp()
     where p.id = target
       and p.status = 'pending'
       and (p.last_reminder_at is null or p.last_reminder_at <= now() - interval '20 hours')
    returning p.last_reminder_at into v_sent_at;
  end if;

  delete from phase1_private.pending_reminder_reservations r
   where r.user_id = target and r.event_key = p_event_key;

  if outcome = 'sent' then
    return coalesce(v_sent_at, clock_timestamp());
  end if;
  return null;
end
$fn$;

revoke all on function public.complete_pending_reminder(uuid, uuid, text) from public, anon;
grant execute on function public.complete_pending_reminder(uuid, uuid, text) to authenticated;

comment on function public.complete_pending_reminder(uuid, uuid, text) is
  'Authenticated reviewer only: records last_reminder_at only when outcome is sent and the provider accepted the message; failed attempts only release the reservation.';

-- The old RPC can no longer pretend a reminder was sent. Keep the active-session
-- gate first so existing session-expiry checks still report the same refusal.
create or replace function public.nudge_pending_signup(target uuid)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $fn$
begin
  if not phase1_private.review_session_active() then
    raise exception 'Active approved session required' using errcode = '42501';
  end if;
  raise exception 'Reminders are sent through the review reminder email action' using errcode = 'P0001';
end
$fn$;

notify pgrst, 'reload schema';

commit;
