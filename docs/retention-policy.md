# Retention policy — recommendations, not deployed jobs

These are proposed defaults for owner review, not a claim that scheduled deletion exists. Do not deploy a cleanup job until its effect on the staging schema, moderation evidence and linked media has been tested.

| Data | Proposed period | Current status / caution |
|---|---:|---|
| Client crash logs | 30 days | No new cleanup job implemented here; stacks can contain accidental identifiers. |
| Funnel events | 12 months | The original migration performed a one-time prune; this is not proof of recurring retention. Authenticated recording only on staging after 20261278. |
| Funnel rate counters | One hour after the last window | Account deletion cascades counters after 20261280; no periodic cleanup is implemented. |
| Notifications | 90 days after creation | No new cleanup job; consider unread and pending-push notifications before implementation. |
| Resolved reports | 180 days after resolution | Proposed only; preserve open reports and legal/safety holds. Check actual resolution timestamps and audit requirements before implementation. |
| Statuses and Moments | After expiry | Linked object deletion and thumbnail cleanup must succeed through the durable queue; merely deleting the row is insufficient. No new retention job is active. |
| Expired account profiles | Existing 90-day grace after expiry | Existing function scrubs only a subset of identifying fields; comprehensive anonymisation remains unfinished. |

Backups, B2 object versions, provider deletion delays and copies held by recipients have not been independently verified. The existing public deletion promise has not been changed. Proposed replacement wording for owner approval is in `docs/security/storage-ownership-map.md`; do not publish it until the coverage is implemented and verified.
