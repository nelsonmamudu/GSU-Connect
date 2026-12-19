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

## Owner-run staging deployment (leave dispatch paused)

1. Check out the reviewed PR revision locally and install the Supabase CLI.
   Confirm the target is **staging** `rdtlgmxlvhpxfhnadfoq`, not production.
2. Confirm staging migrations `20261302` through `20261305` are recorded and
   `select active from cron.job where jobname = 'gsu-push-dispatch'` is false.
   Do not enable it as part of this procedure.
3. In staging's Supabase dashboard, verify the existing Edge Function secrets
   `FIREBASE_SERVICE_ACCOUNT` and `PUSH_FUNCTION_TOKEN` are configured, and the
   Vault entries `push_function_url` and `push_function_token` point to staging
   and use the same bearer. Do not put secret values in Git or chat.
4. From the repository root, deploy only the staging push function:

   ```sh
   supabase functions deploy push-send --project-ref rdtlgmxlvhpxfhnadfoq
   ```

   `supabase/config.toml` pins the existing `verify_jwt = false` setting for
   this function; the worker still checks its dedicated bearer token. Do not
   change Vercel JWT settings. Confirm the deployed function version and logs.
5. With a synthetic staging account and isolated test device, verify unauthorized
   calls are refused and exercise success, retryable failure and no-device paths.
   Confirm per-device state and `pushed_at` reflect only confirmed FCM success;
   clean up the synthetic records. Do not send to real users as a test.
6. Leave the cron job paused. Review the backlog, credentials, logs and the
   owner's separate approval before any later decision to resume scheduling.

## Retry correction (20261311)

Staging migration 20261311 counts each device claim, including an expired lease, and terminates after five attempts. Retry delays are one minute, five minutes, thirty minutes and two hours. A notification with no enabled devices is marked permanently failed without setting `pushed_at`. Staging dispatch remains paused; do not activate it until the matching worker deployment and safeguards above are reviewed.
