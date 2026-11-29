-- 20261216_review_decision_email_outbox.sql
-- Transactional outbox for account-review decision email.
--
-- The review RPCs and their grants are deliberately untouched. Their existing
-- profile status update fires phase1_private.entry_changed(), which now appends
-- one private outbox row only when status transitions to approved/rejected.
-- Provider work happens later in an Edge Function, so mail outages never roll
-- back the review. The outbox stores no email address, rejection reason, proof
-- path, reviewer identity or other review detail.

begin;

create table phase1_private.review_decision_email_outbox (
  id bigint generated always as identity primary key,
  event_key uuid not null default gen_random_uuid() unique,
  user_id uuid not null references public.profiles(id) on delete cascade,
  decision text not null check (decision in ('approved', 'rejected')),
  queued_at timestamptz not null default clock_timestamp(),
  next_attempt_at timestamptz not null default clock_timestamp(),
  claimed_at timestamptz,
  first_attempt_at timestamptz,
  attempt_count integer not null default 0 check (attempt_count between 0 and 4),
  failure_count integer not null default 0 check (failure_count between 0 and 4),
  last_failure_code text check (
    last_failure_code is null or last_failure_code ~ '^[a-z0-9_-]{1,40}$'
  ),
  sent_at timestamptz,
  skipped_at timestamptz,
  failed_at timestamptz,
  check (num_nonnulls(sent_at, skipped_at, failed_at) <= 1)
);

create index review_decision_email_due_idx
  on phase1_private.review_decision_email_outbox (next_attempt_at, id)
  where sent_at is null and skipped_at is null and failed_at is null;

alter table phase1_private.review_decision_email_outbox enable row level security;
revoke all on phase1_private.review_decision_email_outbox
  from public, anon, authenticated;

comment on table phase1_private.review_decision_email_outbox is
  'Private transactional outbox: one row for each approved/rejected status transition. Stores no destination, rejection reason, proof metadata, or reviewer data.';
comment on column phase1_private.review_decision_email_outbox.event_key is
  'Stable Brevo idempotency key reused on every retry of this decision.';

create or replace function phase1_private.entry_changed() returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
begin
  insert into public.entry_changes values(new.id, clock_timestamp())
  on conflict(user_id) do update set changed_at = excluded.changed_at;

  if new.status = 'approved' and old.status <> 'approved' then
    insert into phase1_private.proof_cleanup(path)
    select name
    from storage.objects
    where bucket_id = 'id-cards'
      and split_part(name, '/', 1) = new.id::text
    on conflict do nothing;
  end if;

  if new.status is distinct from old.status
     and new.status in ('approved', 'rejected') then
    begin
      insert into phase1_private.review_decision_email_outbox(user_id, decision)
      values (new.id, new.status);
    exception when others then
      -- Email infrastructure must never roll back the review decision. Do not
      -- include the account, reviewer, destination or database error in logs.
      raise warning 'review decision email could not be queued';
    end;
  end if;

  return new;
end
$fn$;

-- Claim due jobs atomically. A claim abandoned by a crashed worker becomes due
-- again after five minutes and keeps the same provider idempotency key. Brevo's
-- key window is 30 minutes, so an unresolved event becomes a retained terminal
-- failure after 25 minutes rather than risking a duplicate after the key expires.
create function public.claim_review_decision_emails(p_limit integer default 25)
returns table (
  job_id bigint,
  event_key uuid,
  decision text,
  recovery_email text,
  first_name text,
  login_label text,
  attempt_no integer
)
language sql
volatile
security definer
set search_path = ''
as $fn$
  with expired as (
    update phase1_private.review_decision_email_outbox q
    set failed_at = clock_timestamp(),
        claimed_at = null,
        next_attempt_at = 'infinity'::timestamptz,
        last_failure_code = 'idempotency_window_expired'
    where q.sent_at is null
      and q.skipped_at is null
      and q.failed_at is null
      and q.first_attempt_at is not null
      and q.first_attempt_at <= clock_timestamp() - interval '25 minutes'
    returning q.id
  ), due as (
    select q.id
    from phase1_private.review_decision_email_outbox q
    where q.sent_at is null
      and q.skipped_at is null
      and q.failed_at is null
      and q.next_attempt_at <= clock_timestamp()
      and q.attempt_count < 4
      and (q.claimed_at is null or q.claimed_at < clock_timestamp() - interval '5 minutes')
      and not exists (select 1 from expired e where e.id = q.id)
    order by q.next_attempt_at, q.id
    for update skip locked
    limit least(greatest(coalesce(p_limit, 25), 1), 50)
  ), claimed as (
    update phase1_private.review_decision_email_outbox q
    set claimed_at = clock_timestamp(),
        first_attempt_at = coalesce(q.first_attempt_at, clock_timestamp()),
        attempt_count = q.attempt_count + 1
    from due
    where q.id = due.id
    returning q.id, q.event_key, q.user_id, q.decision, q.attempt_count
  )
  select
    c.id,
    c.event_key,
    c.decision,
    v.email,
    coalesce(nullif(split_part(btrim(p.full_name), ' ', 1), ''), 'there'),
    case when nullif(btrim(p.staff_id), '') is not null then 'staff ID' else 'matric number' end,
    c.attempt_count
  from claimed c
  join public.profiles p on p.id = c.user_id
  left join phase1_private.verified_recovery v on v.user_id = c.user_id
  order by c.id
$fn$;

revoke all on function public.claim_review_decision_emails(integer)
  from public, anon, authenticated;
grant execute on function public.claim_review_decision_emails(integer)
  to service_role;

comment on function public.claim_review_decision_emails(integer) is
  'Service-role worker claim. Resolves the current private verified recovery inbox only after claiming; never exposes rejection reasons, proof, or reviewer data.';

create function public.complete_review_decision_email(
  p_job_id bigint,
  p_outcome text,
  p_failure_code text default null
) returns text
language plpgsql
volatile
security definer
set search_path = ''
as $fn$
declare
  v_state text;
  v_code text := lower(coalesce(p_failure_code, 'provider_error'));
begin
  if p_outcome = 'sent' then
    update phase1_private.review_decision_email_outbox q
    set sent_at = clock_timestamp(),
        claimed_at = null,
        next_attempt_at = 'infinity'::timestamptz,
        last_failure_code = null
    where q.id = p_job_id
      and q.claimed_at is not null
      and q.sent_at is null and q.skipped_at is null and q.failed_at is null;
    if found then return 'sent'; end if;
  elsif p_outcome = 'skipped' then
    update phase1_private.review_decision_email_outbox q
    set skipped_at = clock_timestamp(),
        claimed_at = null,
        next_attempt_at = 'infinity'::timestamptz,
        last_failure_code = null
    where q.id = p_job_id
      and q.claimed_at is not null
      and q.sent_at is null and q.skipped_at is null and q.failed_at is null;
    if found then return 'skipped'; end if;
  elsif p_outcome = 'failed' then
    if v_code !~ '^[a-z0-9_-]{1,40}$' then
      v_code := 'provider_error';
    end if;
    update phase1_private.review_decision_email_outbox q
    set failure_count = q.failure_count + 1,
        last_failure_code = v_code,
        claimed_at = null,
        failed_at = case when q.attempt_count >= 4 then clock_timestamp() end,
        next_attempt_at = case q.attempt_count
          when 1 then clock_timestamp() + interval '2 minutes'
          when 2 then clock_timestamp() + interval '5 minutes'
          when 3 then clock_timestamp() + interval '10 minutes'
          else 'infinity'::timestamptz
        end
    where q.id = p_job_id
      and q.claimed_at is not null
      and q.sent_at is null and q.skipped_at is null and q.failed_at is null
    returning case when q.failed_at is null then 'retry' else 'failed' end
    into v_state;
    return v_state;
  else
    raise exception 'Invalid review email outcome';
  end if;

  return null;
end
$fn$;

revoke all on function public.complete_review_decision_email(bigint, text, text)
  from public, anon, authenticated;
grant execute on function public.complete_review_decision_email(bigint, text, text)
  to service_role;

create function public.review_decision_email_stats()
returns table (pending bigint, sent bigint, skipped bigint, failed bigint, failures bigint)
language sql
stable
security definer
set search_path = ''
as $fn$
  select
    count(*) filter (where sent_at is null and skipped_at is null and failed_at is null),
    count(*) filter (where sent_at is not null),
    count(*) filter (where skipped_at is not null),
    count(*) filter (where failed_at is not null),
    coalesce(sum(failure_count), 0)
  from phase1_private.review_decision_email_outbox
$fn$;

revoke all on function public.review_decision_email_stats()
  from public, anon, authenticated;
grant execute on function public.review_decision_email_stats()
  to service_role;

notify pgrst, 'reload schema';
commit;
