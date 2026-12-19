# Additional unresolved security findings

Do not deploy this draft as a completed remediation. These findings require design, implementation and tests.

- Staging migration 20261278 revokes anonymous funnel execution and direct client inserts, binds user identity to `auth.uid()`, and validates event names, batch/session/metadata size and per-user rate. Signed-out events are intentionally discarded by the updated client. 20261280 cascades counter deletion with the auth account; stale counter retention for active accounts is unresolved, and metadata contents remain caller-provided. Production definition and privileges must be checked read-only; do not assume they match staging. Existing clients may retain an unsendable anonymous queue until updated.
- The function-grants emitter now separates the current-chain manifest from frozen historical 20261259 artifacts and verifies final ACLs in replay. This does not prove actual staging or production ACLs match; live inventories still need comparison.
- Owner-facing sign-out copy says saved offline files remain, while branch code now attempts to clear the captured user's offline library. Owner must approve exact copy before changing the public promise; behavioral and race tests remain required.
- Full moderation scope, confession report role matrix, B/D/E, durable media deletion, retention and account-deletion work remain incomplete. See the other security inventories and draft PR; none of these are production rollout approvals.
