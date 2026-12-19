# Additional unresolved security findings

Do not deploy this draft as a completed remediation. These findings require design, implementation and tests.

- `record_funnel_events(jsonb)` is an anonymous-executable SECURITY DEFINER on staging. Its current body accepts caller-supplied `user_id`, arbitrary event/meta/session values and an unbounded JSON array. Direct table RLS does not constrain this function. Dedupe does not constitute a rate limit because callers choose the session ID. Bind authenticated identities to `auth.uid()`, define the intended anonymous signup behavior and event/metadata allowlist, limit batch sizes and rate, and verify the signup flow before rolling out a correction. Production definition and privileges must be checked read-only; do not assume they match staging.
- The function-grants generator renders a current-chain manifest into historical 20261259. Current and historical inventories must be separated, and actual staging and production ACLs independently compared; a clean generated-file diff alone would not establish safety.
- Owner-facing sign-out copy says saved offline files remain, while branch code now attempts to clear the captured user's offline library. Owner must approve exact copy before changing the public promise; behavioral and race tests remain required.
- Full moderation scope, confession report role matrix, B/D/E, durable media deletion, retention and account-deletion work remain incomplete. See the other security inventories and draft PR; none of these are production rollout approvals.
