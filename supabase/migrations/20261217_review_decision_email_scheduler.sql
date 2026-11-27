-- 20261217_review_decision_email_scheduler.sql
-- Wakes the durable review-decision email worker once a minute.
--
-- The bearer token and worker URL are read from Supabase Vault at execution
-- time. Neither value is embedded in this migration or in cron.job.command.
-- Before applying, create Vault secrets named:
--   review_decision_worker_url
--   review_decision_worker_token
-- The token must match the Edge Function secret REVIEW_DECISION_WORKER_SECRET.
--
-- ROLLBACK:
--   select cron.unschedule('review-decision-email-every-minute');
--   drop function if exists phase1_private.wake_review_decision_email();

begin;

create or replace function phase1_private.wake_review_decision_email()
returns bigint
language plpgsql
security definer
set search_path = pg_catalog, phase1_private
as $$
declare
  worker_url text;
  worker_token text;
  request_id bigint;
begin
  select decrypted_secret
    into worker_url
    from vault.decrypted_secrets
   where name = 'review_decision_worker_url'
   order by created_at desc
   limit 1;

  select decrypted_secret
    into worker_token
    from vault.decrypted_secrets
   where name = 'review_decision_worker_token'
   order by created_at desc
   limit 1;

  if nullif(worker_url, '') is null or nullif(worker_token, '') is null then
    raise exception using
      errcode = '55000',
      message = 'Review decision email worker Vault configuration is missing.';
  end if;

  select net.http_post(
    url := worker_url,
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' || worker_token,
      'Content-Type', 'application/json'
    ),
    body := '{"source":"cron"}'::jsonb,
    timeout_milliseconds := 10000
  ) into request_id;

  return request_id;
end;
$$;

revoke all on function phase1_private.wake_review_decision_email() from public, anon, authenticated;

-- Keep cron metadata secret-free: the command contains only this private wake-up
-- function name. Replace an earlier copy if a migration is replayed manually.
do $$
declare
  existing_job bigint;
begin
  select jobid into existing_job
    from cron.job
   where jobname = 'review-decision-email-every-minute'
   limit 1;
  if existing_job is not null then
    perform cron.unschedule(existing_job);
  end if;
  perform cron.schedule(
    'review-decision-email-every-minute',
    '* * * * *',
    'select phase1_private.wake_review_decision_email()'
  );
end;
$$;

commit;
