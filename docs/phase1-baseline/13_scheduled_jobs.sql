-- Phase 1 baseline: scheduled work in production.
-- Source: cron.job. One job.
--
-- Daily at 02:00 the database anonymises accounts whose expires_at passed more
-- than 90 days ago: it deletes the recovery email row and overwrites full_name
-- with 'Former student', leaving the profile row in place so message and
-- confession history keeps its foreign keys.
--
-- pg_cron must be installed before this runs (see 01_extensions.sql).

select cron.schedule(
  'anonymize-expired-accounts',
  '0 2 * * *',
  $$SELECT public.anonymize_expired_accounts()$$
);

-- Job id 1, active, schedule '0 2 * * *'.

-- ---------------------------------------------------------------------------
-- Not scheduled, but present in production as callable functions
-- ---------------------------------------------------------------------------
-- The proof cleanup worker is event driven rather than polled. Inserting into
-- phase1_private.proof_cleanup fires notify_proof_worker, which posts to the
-- endpoint stored in vault.decrypted_secrets as entry_cleanup_url. The
-- edge functions entry_cleanup_batch, entry_cleanup_batch_approved,
-- entry_cleanup_ack and entry_orphan_batch exist for the retry path but have no
-- cron job pointing at them.
--
-- Phase 1 note: dispatch_proof_cleanup reads two vault secrets by name,
-- entry_cleanup_url and entry_cleanup_token. A staging project will need both
-- values in vault or every approval will raise a warning and skip the dispatch
-- (it is wrapped in an exception handler, so approval itself still succeeds).
