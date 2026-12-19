# Media deletion: staged foundation and remaining implementation

**Parked:** B2 post-PUT ingestion validation and CDN cache purge are not built. Keep the media cleanup worker disabled until both are implemented and the other safeguards below are satisfied.

Migrations 20261281–20261282 create a service-role-only queue with deduplication, leased claims, stale-lease rejection, bounded exponential retry and terminal failures, including worker crashes. 20261283 enqueues a private `chat-files` message attachment on delete-for-everyone only when the Storage catalog records the message sender as its uploader and the path belongs to the chat. The branch adds `api/media-cleanup.js` with Supabase Storage and AWS SDK DeleteObject paths. **Other producers are not wired, no schedule is configured, and the worker is not deployed.** Shared-reference and object-reuse protection remain unimplemented, so even queued message objects are not yet safe for automatic deletion. Never manually enqueue production paths to test it.

Before wiring producers, define and test authorization and shared-reference rules for message envelopes, confession/status/media paths, resources, marketplace arrays, avatar updates, notice attachments and Moments. An S3 DeleteObject can leave historical B2 versions or delete markers; confirm the bucket's versioning and lifecycle semantics and implement version-aware erasure where needed before claiming physical deletion. Validate the object belongs to the deleted content owner; media_assets and thumbnail keys are user-writable and must not be trusted without validating the full bucket and owner prefix. Ensure a still-referenced or re-uploaded object cannot be deleted by an old job; the present queue deduplicates permanently by provider/bucket/key and does not solve object-key reuse. Atomically enqueue original and thumbnail before losing the owning row; remove metadata only after both are confirmed gone. These are implementation tasks, not owner decisions.

## Isolated provider integration owner step

1. Create a separate non-production B2 test bucket; grant dedicated credentials only the minimum object-delete permission for that bucket. Do not reuse production B2 credentials or share secret values in chat.
2. Configure a staging-only worker environment with staging Supabase service credentials and the isolated B2 endpoint, region and bucket. Existing endpoint deliberately refuses preview/non-production operation, so a staging-specific deployment and guard review are required; never weaken the production guard merely for testing.
3. Upload uniquely named synthetic original and thumbnail objects to the isolated bucket and a private staging Supabase Storage bucket. Use an owner-approved test harness to enqueue only these objects after the producer/reference safeguards exist. Run the staging-only worker and verify both providers and metadata; repeat to verify idempotency. Test transient provider errors and terminal retry, then remove synthetic rows and objects and confirm no leftovers.
4. Review and set monitoring for `dead` jobs, lease expiration and queue age. Deploy and schedule only after integration and authorization tests pass and the owner approves operational rollout.

Current local tests use PGlite plus a mocked Supabase adapter and a mocked S3 HTTP transport, exercising an AWS-signed DELETE; staging SQL tests use rolled-back synthetic queue rows only. They do not prove real Supabase Storage or B2 deletion.

## Partial chat reference check (20261284)

Staging migration 20261284 defers a shared chat-file job and adds a service-role-only preflight; the local worker refuses deletion when preflight fails or is unavailable. This is **not a concurrency or key-reuse safeguard**: another reference or overwrite can occur after the preflight and before the provider delete, and the reference inventory is incomplete. Do not deploy, schedule, or invoke the worker until an atomic fencing/generation design covers every relevant writer and provider. The other requested producers and original/thumbnail handling remain unimplemented. The preflight is an interim conservative check, not authorization to delete objects.

A rollback-only staging synthetic test covered a shared chat attachment and preflight denial. Local mock tests cover preflight denial and the queue; no real provider deletes were attempted.

The HTTP handler is explicitly disabled in this branch, including for authenticated cron requests; the separately exported worker routine is only for local adapter tests and is not a deployment. Re-enabling requires reviewed code changes after the safeguards above. No deployment or schedule is configured.
