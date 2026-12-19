# Proof deletion — design and runbook (Batch 1)

Status: **repository configuration described below; live deployment and cleanup success have not been verified in this session.**

## Current repository behaviour

`vercel.json` schedules `GET /api/proof-cleanup` daily at 03:00 UTC. The handler requires `CRON_SECRET` and refuses to run outside production; it does **not** have the old unconditional production 503 gate. It deletes only approved queued proofs and verified orphans, then acknowledges successful deletions. A preview is intentionally blocked even if a secret is present.

The old production 503 statement and empty-cron description referred to a historical pause after `pg_net` request headers were found readable. Do not infer the live scheduler, queue, bucket, or worker health from repository configuration alone. Confirm deployment environment, secret scope, scheduler status and queue behaviour before claiming deletion is operational. No proof-cleanup success path was run against staging: the handler explicitly refuses non-production execution.

## Scheduler choice (Batch 1b)

**Repository configuration: Vercel Cron, once daily** → `GET /api/proof-cleanup`, authenticated by `CRON_SECRET`.
Vercel Hobby allows **2 cron jobs, at most one run per day** (sub-daily schedules are rejected at
deploy), so the window is "within 24 hours", which the UI now states.

There is **no pg_net, no Edge Function and no token in the database**. The approval-time dispatch is
gone entirely: the queue holds paths only, and the single deletion path is the Vercel function.

## What the worker does

1. `entry_cleanup_batch_approved(100)` — queue rows joined to `profiles.status='approved'`, so a
   pending/rejected/suspended owner is never returned. `storage.remove()`, then
   `entry_cleanup_ack(paths)`, which deletes the row only when the object is genuinely gone.
2. `entry_orphan_batch(50)` — `id-cards` objects whose first path segment has no profile row.
3. Never touch `pending`, `rejected` or `suspended` accounts' files.
4. Running twice in a row is a no-op the second time; the response is counts only.

## Audit record

`phase1_private.proof_audit (profile_id, proof_type, approved_by, approved_at)` — no path, no
filename, no bytes. Populated by the `record_proof_audit` trigger at approval; failures are warned,
never allowed to block an approval.

## Provisioning

```sql
-- only the migration; nothing is scheduled in Postgres
-- \i supabase/migrations/20261124_proof_cleanup_worker.sql
```

In Vercel: add `CRON_SECRET` (Production) with a random value, then redeploy. Vercel attaches
`Authorization: Bearer $CRON_SECRET` to cron invocations of `/api/proof-cleanup`.

## Rollback

```sql
drop function if exists public.entry_cleanup_batch_approved(integer);
drop function if exists public.entry_orphan_batch(integer);
drop trigger if exists record_proof_audit on public.profiles;
drop function if exists phase1_private.record_proof_audit();
drop table if exists phase1_private.proof_audit;
```

Removing the `crons` entry from `vercel.json` stops the schedule immediately. No existing
object is dropped or altered by the migration, so rollback changes database behaviour and must be reviewed against the current live state before use.

## Dry run (read-only, run 2026-11-19)

| owner_state | action | files | bytes |
|---|---|---|---|
| pending | KEEP | 2 | 90 B |

`queued_rows = 0`, `queued_but_missing = 0`, `approved_with_path = 0`.

So **nothing would be deleted today** — every file belongs to a pending account. The bucket holds
only 2 files total (both test uploads), which also means the E2E test below has no production
evidence to show yet.

## End-to-end test (test account only)

`scripts/proof-cleanup-e2e.mjs` uploads a 1×1 PNG to a QA profile (`status='pending'` and
email/matric containing `tst`), links it, approves the profile through the normal triggers, then
drains the queue and asserts: object gone, `entry_cleanup_ack` returns true, storage listing empty,
and (with `CHECK_AUDIT=1`) an audit row exists. It refuses to run without `ALLOW_TEST_DATA=1`.

**UNVERIFIED:** I could not execute it — the sandbox holds no service-role key or direct Postgres
connection, and the task forbids touching production until you approve.
