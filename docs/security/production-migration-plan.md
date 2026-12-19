# Production migration plan — draft, not authorization to deploy

Production was not queried or modified in this session. This plan is a review checklist, not evidence that the production schema matches the local replay. Stop if a prerequisite fails; never repair the ledger by inventing entries, replay old files wholesale, or deploy the cleanup worker as part of this plan.

## Preconditions

1. Capture production schema, owners, grants, policies, triggers, bucket configuration, migration ledger and definitions of every affected function **read-only**; compare with staging and the exact SQL reviewed at release. Resolve duplicate historical migration versions and production-only entries individually as described in `migration-reconciliation.md`. Run the chain and grant checks against a representative isolated production-schema clone with synthetic data. The repository baseline is not proof of live compatibility.
2. Confirm actual `confessions` columns. Production has no `confessions.upvotes`: the corrected 20261271 and 20261277 must not depend on it; vote relations are `confession_upvotes` and `confession_upvote_counts`. Do not replay 20261116/17 merely to resolve drift. Never apply the original staging-only 20261271 draft (hash in reconciliation document).
3. Coordinate client release: 20261271 changes confession column grants and derives author server-side; 20261278 disables anonymous funnel writes. Test older clients, admin clients, reporter inserts, the proof policies and deep links. Verify founder and moderation policy with the owner. Collect owner-approved rollback definitions for affected live objects; do not roll back by restoring staging-only definitions. Verify backups and a recovery procedure with the owner without running a restore here.
4. Compare migration versions and hashes against the target ledger and catalog. If an object or ledger entry already exists with different semantics, stop and prepare an additive reviewed reconciliation; the queue migrations contain non-idempotent creates. Do not modify staging history to disguise its corrected draft.

## Review order and checkpoints

Apply only through an owner-approved release process, after isolated rehearsal, in order and with transaction boundaries and recorded migration versions. This is a proposed grouping, not a blanket recommendation to execute.

| Version | Effect and checkpoint |
|---|---|
| 20261270 | RLS follow-up: inspect effective policies, owner-only status updates and proof/resource policies before and after. |
| 20261271 | Confession identity/column grants and review projection; verify client compatibility and no dependency on the absent legacy column. |
| 20261272 | Founder branch of `is_admin`; compare live production definition first, ensuring no loss of stronger protections. |
| 20261273 | Private-schema privileges; inventory server and client consumers and exposed schemas before revocation. |
| 20261274 | Status update trigger; verify owner/admin and immutable field behavior. |
| 20261275 | Settings projection and support write revocation; check deployed clients and current policy composition. |
| 20261276 | ID-card path guards; test inserts, updates, ownership and existing objects. |
| 20261277 | Reassert column-free confession update guard, reconciling the staging draft; compare function definition before and after. |
| 20261278 | Authenticated-only funnel ingestion, bounds and limits; coordinate signed-out behavior and client deployment. |
| 20261279 | Interim active-founder-only confession/comment moderation and serious-reason audited reveal; confirm owner accepts narrower access and test denial and audit atomically. |
| 20261280 | Cascade funnel counters on auth-user deletion; precheck orphan rows before validation. |
| 20261281–82 | Queue and expired lease handling; verify grants and synthetic queue tests. No provider deletion or scheduling. |
| 20261283–84 | Narrow message enqueue and interim reference preflight only; no safe concurrent deletion guarantee. Validate production table/column/function definitions and storage catalog. Keep worker disabled. |
| 20261285 | Content/avatar producer triggers and fail-closed preflight; inventory B2 and private legacy media, trigger order, shared references, object ownership, and all existing producers. No physical deletes. |
| 20261286–87 | Account cleanup and random surrogate profile email; the existing anonymize cron starts using the replacement function immediately. Halt until impacts, legal retention, expired-profile candidate counts and execution timing are reviewed; test auth email and remaining content behavior. |
| 20261288–89 | Queue known account uploads, delete funnel rows; inspect user deletion paths, unsupported uploads and row dependencies. No provider deletion. |
| 20261290 | Adds server-managed resolution clock, bounded retention function and **inactive** daily 03:15 UTC cron. Before any separate activation review candidate counts, legal holds, owner-approved periods and legacy rows; unresolved/previously resolved reports with unknown resolution timestamps are retained. Unrecognized or unqueueable media rows remain. Inspect and alert on backlog. |


| 20261291–96 | Recovery/expiration audit, review-session and scope guards, actor binding and active-session expiry. Compare live founder binding and moderation predicates, retain transactional serious-reason audits, and rehearse denied and founder-authorized paths. |
| 20261297–98 | Feature write guards and resource moderation preservation. Compare policies and trigger ordering; test affected legitimate and denied writes. |
| 20261299 | Notice account-state and expiry behavior; review the separate notice expiry plan and cron effects. |
| 20261300–01 | Signup policy version and identifier rate limiting; coordinate published policy version, client release and limiter configuration. |
| 20261302–05 | Per-device push delivery, retry/backoff and fair rate limiting. Deployment deliberately pauses push; follow `../push-delivery-rollout.md`, verify worker and secrets before separate activation. Staging push remains paused. |
| 20261306 | Profile column allowlist and proof attachment RPC; release updated client together, compare stronger production guard and preserve all proof storage policies. Old clients can fail to attach proof. |
| 20261307 | Append-only consent events and verified policy hash registry; establish exact published bytes and owner verification before recording a hash. Do not invent or backfill one. |
| 20261308 | Own-data export categories; check grants, privacy exclusions and pagination. Offset pagination is not a transactional snapshot. |
| 20261309 | Supabase Storage bucket size/MIME limits; inventory existing and permitted client uploads and preserve public CDN flags. These do not validate direct B2 bytes. |
| 20261310 | Require active session for proof RPC; test current and expired sessions and coordinate the updated client. |
| 20261311 | Search and notice recipients may be signed out but must remain approved and unexpired; callers still need an active approved session. Push devices receive a five-attempt cap and bounded backoff; no-device outcomes are terminal. Review retry state, legacy delivery rows and matching worker before any separate activation. |

After each group compare intended definitions and ACLs to actual catalog, run owner-approved synthetic functional checks, and monitor errors. If a checkpoint fails, halt; use reviewed, object-specific rollback or forward correction after assessing client impact. Do not erase ledger rows or queued records to conceal a failure. Keep provider worker undeployed and unscheduled until fencing, all producers, isolated-provider tests and rollout approval are complete.

## Specific catalog drift gates

- Compare `guard_id_card_path()` and insert companion definitions, trigger attachment and proof object ownership; 20261276 fixes backslash/path handling on staging. Preserve `entry_proof_*` and `elevated_proof_read` storage policies and exercise them as affected roles.
- Production avatars bucket is reportedly public; staging is private. Keep production setting unchanged until legacy URLs and CDN compatibility are inventoried and an owner approves a separate change. `resources` policies also reportedly differ; compare the full `storage.objects` policy set and bucket flags before release.
- Check table **and column** grants plus effective RLS for app_settings: staging exposes only three keys to anon/authenticated while authenticated writes remain `is_admin()`-gated; do not replace existing production privileges without checking consumers. Verify support path: direct INSERT is revoked from browsers on staging; verify the shipped mailto support route and any separately deployed support handler before promotion; no support-request API implementation was found in this checkout.
- Inspect profile table and column UPDATE privileges, all permissive and restrictive policies, trigger guards, and each protected field. Owner reports production's guard is stronger; never overwrite it with a weaker staging definition. Compare founder/session binding and moderation predicates, not merely function grants.
- 20261271's corrected version has no `confessions.upvotes`; validate vote counts through `confession_upvotes` and `confession_upvote_counts`. Staging's legacy column is not a production prerequisite and must not be dropped there without a separate dependency/rollback review.
- Compare default ACL owner, extensions, cron, PostgREST schemas, service-role permissions and deployment secrets. Staging could not alter `supabase_admin` default ACL. Release must halt for any unexplained difference or missing precondition; this list cannot claim completeness until production read-only inventory is available.

## Owner decisions and follow-ups

- Approve the moderation access model, safe founder staging verification, and production read-only inventory access.
- Confirm release sequencing for legacy clients and anonymous funnel loss; review settings and support consumers.
- Approve retention periods and any changed deletion wording; establish backup, restore, provider versioning and legal-hold requirements.
- Arrange a separate test bucket and scoped test credentials and approve operational worker rollout only after end-to-end safeguards are complete; see `media-cleanup-staging.md`.
- Arrange the privileged staging default-ACL correction with the database owner; verify PostgREST exposure and leaked-password protection.

## Staging retention operational notes

Migration 20261290 is applied to staging and the `gsu-retention-cleanup` cron is enabled daily at 03:15 UTC; production activation remains separately gated. Synthetic rollback tests ran against a prechecked empty set of real eligible rows. Existing resolved reports lack a trustworthy resolution clock, so they are intentionally retained indefinitely unless separately reviewed; future transitions to `resolved` start the 180-day clock. Each invocation processes at most 500 per category by default (hard maximum 1000), with `SKIP LOCKED`; unsupported media rows are left intact and may create a backlog. Owner approval, monitoring and reviewed activation are required before production scheduling. The separate provider worker remains disabled and undeployed.
