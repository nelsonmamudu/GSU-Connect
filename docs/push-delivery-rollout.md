# Push delivery rollout

Migrations 20261302–20261304 create service-role-only per-notification/device
state and lease-fenced attempts. The dispatcher no longer marks a queued request
as pushed; it backs off queued and no-device notifications. The matching
`supabase/functions/push-send` worker persists the full recipient list before
sending, retries unclear/failed responses, and records delivery only for an FCM
success response with a message name. After an uncertain send a retry may cause
a duplicate: delivery is at-least-once, not exactly-once. Retention cleanup can
still remove old notifications under the existing retention policy.

**Deployment order matters:** 20261302 intentionally disables the named
`gsu-push-dispatch` cron job because the previously deployed worker marks failed
and no-device notifications pushed. Deploy and verify the matching worker and
its service-role RPC access first, then explicitly re-enable the job. Do not
re-enable it with the old worker. Staging remains paused pending that deployment;
no push worker deployment or FCM credentials are assumed by the local mocked
and SQL transition tests. The dispatcher now retries unpushed records beyond
the old 20-minute window: assess the existing backlog before re-enabling so old
notifications do not unexpectedly reach users. Production requires an owner-approved release.

Old signup clients without the current policy version will be rejected after
20261300. Roll out a client that reads app_settings before enforcing the server
check; the current client refuses signup when the setting cannot be loaded.
