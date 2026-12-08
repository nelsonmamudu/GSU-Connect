# Repo vs production schema — gap report (Batch 1, Task 1b)

> **Safety update, 2026-11-21:** This is a historical audit, not a tested restoration recipe. Do not follow the recommendations below to run the capture script or replay a live snapshot before historical migrations. The script fails Bash syntax validation, is unverified, excludes managed-schema objects including the app's `auth.users` trigger and Storage policies, and omits grants. A complete schema/history and staging isolation plan is still required. `pg_dump` must be at least as new as the server major version (17 for the inspected project).

Read-only audit, 2026-11-19. Nothing applied; no DDL executed.

## Headline

The repo does **not** contain a baseline. It has eight migration files, all hardening/Phase 1
(`20261116` … `20261123`). A database built from them cannot hold a single profile: `public.profiles`
itself is not in the repo.

The four objects you named are **already in the repo** — not missing:

| Object | Where in repo |
|---|---|
| `public.elevated_workspace_access()` | `supabase/migrations/20261122_owner_staff.sql:1738` |
| `phase1_private.evidence(profiles)` | `20261122_owner_staff.sql:1760` |
| `phase1_private.guard_staff_approval()` | `20261122_owner_staff.sql` |
| `phase1_private.rep_invites` table | `20261120_entry_flow.sql:1670` |

They are missing from **`main`**, which only has `20261116`–`20261118`. That is the merge problem in
Task 1a, not schema drift.

## What is genuinely missing (live, not in any repo migration)

Measured by comparing `pg_proc` / `pg_class` / `pg_policies` against object names parsed from every
`supabase/migrations/*.sql` at `origin/arena/4f501d54-gsu-connect` (60 functions, 15 tables, 31 policies,
15 triggers defined in the repo).

| Category | Live | In repo | Missing |
|---|---|---|---|
| Functions (`public` + `phase1_private`) | 129 | 60 | **69** |
| Tables (`public` + `phase1_private`) | 35 | 15 | **20** |
| Policies (`public` + `storage`) | 127 | 31 | **77** |
| Triggers (`public`) | 25 | 15 | **12** |

### Missing tables (20)

`public.account_recovery`, `public.announcements`, `public.app_settings`, `public.calls`,
`public.chat_members`, `public.chats`, `public.confessions`, `public.departments`, `public.events`,
`public.lecturer_radars`, `public.marketplace_listings`, `public.message_reports`, `public.messages`,
`public.polls`, `public.profiles`, `public.public_lookups`, `public.resources`, `public.rides_errands`,
`public.statuses`, `public.support_requests`.

### Missing functions (69)

Phase-1 wrappers: `phase1_private.set_role`, `set_recovery_email`, `resubmit_signup`,
`update_own_pending_details`, `verify_alumni_account`, `delete_own_account`, `admin_*`, `search_people`,
`start_dm`, `my_dms`, and the chat/confession RPC copies; public side: `handle_new_user`,
`sync_profile_cohort`, `guard_profile_update`, `guard_status_update`, `guard_call_update`,
`guard_confession_update`, `guard_poll_update`, `clear_id_card_on_approval`,
`anonymize_expired_accounts`, `resolve_password_reset_recovery_email`, `get_my_account_status`,
`dept_duration`, `grad_year_for`, `level_label`, `list_departments`, `my_role`, `norm_hash`,
`norm_phone`, `on_message_insert`, `prepare_message`, `add_creator_as_member`, `rls_auto_enable`,
`session_end_year`, `touch_updated_at`, plus the public wrappers of every `phase1_private` function.

The full machine-checked list:

```sql
-- functions live but not in repo
select n.nspname||'.'||p.proname
from pg_proc p join pg_namespace n on n.oid=p.pronamespace
where n.nspname in ('public','phase1_private') and p.prokind='f'
  and (n.nspname||'.'||p.proname) not in ( <names parsed from supabase/migrations> );
```

### Missing policies (77 of 127)

The 12 missing triggers are the ones attached to base tables that do not exist in the repo (`messages`, `calls`, `polls`, `confessions`, `statuses`, chat membership). Everything that governs the base tables — `chats`, `chat_members`, `messages`, `polls`, `calls`,
`resources`, `events`, `announcements`, `statuses`, `marketplace_listings`, `rides_errands`,
`departments`, `app_settings`, `message_reports` — plus the chat/avatar storage policies.
Only the Phase 1 additions (`workspace_gate`, `elevated_*`, `entry_proof_*`, `current_session_profile`,
`profiles read`) are in the repo.

## Why I did not hand-write the baseline migration

Function bodies can be reproduced exactly (`pg_get_functiondef`), but tables cannot be safely
reconstructed from `pg_catalog` by hand — column order, defaults, identity sequences, check
constraints, foreign-key actions and index definitions all have to match, and a subtly wrong
baseline is worse than none. The supported tool is a schema-only dump, which needs the direct
Postgres connection string; this sandbox has no `psql`, no `pg_dump`, no Supabase CLI and no DB
password, and the connector only offers SQL execution.

So the repo gets `scripts/capture-live-schema.sh`, which produces
`supabase/migrations/00000000000000_live_baseline.sql` from `pg_dump --schema-only` and is ordered
before every existing migration. Run it from a machine with `pg_dump` and the project's
`SUPABASE_DB_URL`, review the diff, commit.

**UNVERIFIED:** the script has not run (no `pg_dump` here), and "a fresh database equals production"
is therefore not proven. What *is* proven is the gap table above, by direct catalog queries.

## Rollback

The baseline migration is a new file with no dependants — delete it. `scripts/capture-live-schema.sh`
and this report are new files — delete them. No database object is created or altered by this task.

---

## 2026-12-08 operator runbook — hardening migrations 20261247–20261250 and HSTS

This section is the only part of this file that is an operational procedure. The
historical audit above remains a snapshot; it is **not** a restoration recipe.
Do not use it to replay a baseline or to recreate production from scratch.

### Scope

These instructions cover only:

- `supabase/migrations/20261247_password_reset_unverified_fallback.sql`
- `supabase/migrations/20261248_revoke_legacy_reset_resolver.sql`
- `supabase/migrations/20261249_real_account_deletion.sql`
- `supabase/migrations/20261250_revoke_recovery_and_staff_rpcs.sql`
- the `Strict-Transport-Security` header now carried by `vercel.json`

They do **not** provision the missing baseline. If any dependency is absent, stop
and fix the schema plan first; do not edit the migrations to make them limp
through a half-recreated production.

### Pre-flight

1. Confirm the restore point before opening a SQL window: full logical backup,
   plus a written restore target and the operator who can run it. A dump that has
   not been restored somewhere is not a backup.
2. Confirm the production ledger is at `20261246` or otherwise accounts for
   every file before `20261247`. Production may contain objects that never
   landed in the repo (see the audit above). If the ledger disagrees with the
   catalog, stop and reconcile the ledger rather than assuming the object.
3. Deploy the Edge Functions from this commit **before** applying the migrations,
   at minimum `password-reset`. The function tolerates the new RPC being absent
   (it logs and allows), so the safe order is function first, database second.
   Applying `20261247` first would enable the sign-up-address fallback before
   the deployed reset function calls `consume_reset_destination_limit`.
4. Rehearse the chain on staging, not merely on PGlite: install a disposable
   staging branch, apply `20261247` → `20261250` in order, deploy the same
   functions, and exercise reset and deletion with disposable accounts only.
   Keep `npm run test:views`, `npm run test:entry` and `npm run test:phase1`
   green as local evidence; they do not prove production roles, extensions or
   grants.
5. Confirm SMTP/Brevo and Supabase Auth settings are configured as for the
   current release. `APP_URL` must remain the exact production HTTPS origin.

### Apply

Apply the files in ascending order, one statement batch at a time, in a SQL
console/migration runner with the database owner role. Do not paste them into
PostgREST, the client, or an ad-hoc `psql` session without a backup identifier:

1. `20261247_password_reset_unverified_fallback.sql`
   - Adds the sign-up-address fallback to `resolve_password_reset_account()` and
     the new `consume_reset_destination_limit()` service-role ceiling.
   - Afterwards, the deployed reset function starts calling the new ceiling; if
     its logs show `destination limit unavailable`, the migration did not land or
     the function is still old — investigate before sending more mail.
2. `20261248_revoke_legacy_reset_resolver.sql`
   - Revokes `resolve_password_reset_recovery_email()` from anon and
     authenticated; service role keeps EXECUTE for compatibility.
3. `20261249_real_account_deletion.sql`
   - Replaces the anonymising `phase1_private.delete_own_account()` with a real
     deletion path and the shared inert sentinel for surviving shared-thread
     messages.
4. `20261250_revoke_recovery_and_staff_rpcs.sql`
   - Narrows `request_recovery_email`, `confirm_recovery_email`,
     `issue_staff_email`, `consume_staff_email`, `has_verified_recovery` and
     `consume_password_reset_rate_limit` to service role, and adds the
     in-function account check as a second line of defence.

Do not reorder. `20261250` deliberately runs after the historical blanket-grant
file and after `20261249`; earlier execution leaves the cross-account primitive
open again.

### Verify in production

Run these as a database owner. They are read-only:

```sql
-- No API role holds EXECUTE on the recovery/staff/reset-rate-limit RPCs.
select has_function_privilege('anon', p.oid, 'execute') as anon_exec,
       has_function_privilege('authenticated', p.oid, 'execute') as authenticated_exec,
       p.proname
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in (
    'request_recovery_email', 'confirm_recovery_email',
    'issue_staff_email', 'consume_staff_email',
    'has_verified_recovery', 'consume_password_reset_rate_limit',
    'consume_reset_destination_limit', 'resolve_password_reset_account'
  );
-- every anon_exec / authenticated_exec must be false

-- The fallback resolver names the fallback column but never the synthetic domain.
select count(*) from public.account_recovery
where lower(btrim(email)) like '%@gsuconnect.app'
   or lower(btrim(email)) like '%@gsuconnect.invalid'; -- audit only; not an error by itself
```

Then verify behaviour on throwaway staging/production-approved test accounts:

- Password reset for a pending account whose verified inbox is absent reaches
  the sign-up address; the address is not logged anywhere.
- The generic reset response is identical for unknown identifiers, missing
  addresses, synthetic destinations and exhausted ceilings.
- Account deletion erases the profile/auth/lookup/recovery rows and re-points
  surviving messages to `Deleted account`; chat history in another account is
  not deleted.
- The owner cannot be deleted, and deleting the last approved founder/faculty
  admin is refused.

### HSTS

`vercel.json` now sends `Strict-Transport-Security: max-age=63072000;
includeSubDomains; preload` on every response. Before relying on it in the
release:

- confirm every production subdomain is permanently HTTPS, including preview and
  asset hosts you control;
- do not submit the domain to the preload list until the owner is certain about
  `includeSubDomains` — removal from preload is not quick;
- if a subdomain breaks, remove or reduce the header and redeploy immediately;
  browsers will keep the previous max-age for its duration even after the deploy.

### Rollback and incident response

- If `20261247` misbehaves, re-run the function definitions from
  `20261215_password_reset_account_return_types.sql` and drop
  `public.consume_reset_destination_limit(text, integer, integer)` only after no
  released password-reset function calls it.
- If `20261248` is rolled back by restoring grants, you re-open the enumeration
  oracle it closes; prefer forward-fixing the caller instead.
- `20261249` is deliberately irreversible for deleted accounts: deleted rows are
  not recoverable from the migration. Restore from the pre-change backup if a
  deletion was executed against the wrong account, and leave the sentinel row in
  place if any message references it.
- `20261250` must not be "temporarily" reversed by re-granting EXECUTE to
  `authenticated`. If an operator needs break-glass access, use the service
  role and audit the statement.
- Every failure inside a single file above is transactional; the file rolls back
  as a unit. If verification fails afterwards, stop: do not apply the remaining
  files on top of a partial verification.
