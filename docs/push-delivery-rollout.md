# Push delivery rollout

## Worker and retry rules

Migrations 20261302–20261304 and 20261311 are already in the repository and in
production/staging. They create service-role-only per-notification/device state,
lease-fenced attempts, the dispatcher backoff, and the five-attempt terminal rule.
This change updates the `supabase/functions/push-send` worker and its committed
bundle (`supabase/functions/push-send/dist/index.js`); it adds no migration and
applies no SQL.

- **Per-device attempts:** the worker calls `prepare_push_device` for every
  recipient before any external send, then `claim_push_device` per device.
  `claim_push_device` counts every claim, including an expired lease, and gives
  that device at most five attempts. `finish_push_device` stores a growing
  backoff: one minute, five minutes, thirty minutes, then two hours. The fifth
  retryable failure becomes `permanent_failure` for that device only. Other
  devices on the same notification continue independently.
- **Pushed only on confirmed delivery:** the worker never bulk-marks a
  notification as pushed. It calls `finish_push_device` with `delivered` only
  for an FCM HTTP 2xx response that contains a message `name`. A notification
  stays eligible in `push_dispatch` while any device row is pending, retryable,
  or has an expired processing lease; it leaves the queue when every device row
  is delivered or permanently failed.
- **No-device notifications:** `mark_push_no_devices` sets the notification to
  `permanent_failure` without setting `pushed_at`, and creates no delivery row.
  `push_dispatch` does not select it again, so it is handled on the first pass.
- **Ambiguous FCM replies:** a network error, timeout, unreadable reply, HTTP
  failure, or HTTP 2xx with no message `name` records `retryable_failure`. The
  worker sends again after the backoff. Delivery is at-least-once: a retry can
  cause a duplicate, and a duplicate is allowed rather than losing a send.
  Only HTTP 404 `UNREGISTERED` is treated as a permanent device failure, and that
  token is disabled.
- **Generic lock-screen bodies:** the worker never forwards the stored
  `notification.body`. It sends a generic body for every kind: `chat` → `New
  message`, `notice` → `New notice`, `moderation` → `New moderation update`,
  `system` → `New notification`, `mention` → `New mention`, `class_reminder` →
  `Class reminder`, `study_streak` → `Study streak update` (unknown kinds use
  `New notification`). This covers rows created before the generic-body change
  and rows that still hold message text. Payload `data` contains only routing
  metadata: `link`, `kind` and `notification_id`.

The previously committed `dist/index.js` still used the old `markPushed` /
`pushed_at` path and must not be deployed. Build and verify the bundle before
deploying.

**Production check, 22 December 2026 (read-only):** `gsu-push-dispatch` is
**active**, and the deployed `push-send` (version 5, 6 December) is still the old
worker. It forwards `notification.body` to the lock screen, marks failed sends as
pushed and disables devices on `INVALID_ARGUMENT`.
`phase1_private.push_delivery` is empty, so the per-device path has never run
there. Until this bundle is deployed, the owner can stop the old worker with
`select cron.alter_job((select jobid from cron.job where jobname = 'gsu-push-dispatch'), active => false);`
(this stops all push notifications). The five RPCs the new worker calls already
exist in production with matching signatures.

**Deployment order matters:** 20261302 pauses the named `gsu-push-dispatch` cron
job because the old worker marks failed and no-device notifications pushed.
Keep the job paused. Verify the existing migrations and Vault/function access,
deploy the matching worker bundle, verify staging behaviour, and only then let
the owner decide whether to re-enable the job. Do not re-enable it with the old
worker. Staging remains paused pending that deployment; no push worker
deployment or FCM credentials are assumed by the local mocked and SQL tests.
The dispatcher retries unpushed records beyond the old 20-minute window, so
assess the backlog before re-enabling. Production requires an owner-approved
release.

Old signup clients without the current policy version will be rejected after
20261300. Roll out a client that reads `app_settings` before enforcing the
server check; the current client refuses signup when the setting cannot be
loaded.

## Owner-run staging deployment (leave dispatch paused)

1. Check out the reviewed PR revision locally and install the Supabase CLI.
   Confirm the target is **staging** `rdtlgmxlvhpxfhnadfoq`, not production.
2. Confirm staging migrations `20261302` through `20261311` are recorded and
   the dispatch job is paused:

   ```sql
   select active from cron.job where jobname = 'gsu-push-dispatch';
   -- expect false
   ```

   Do not enable it as part of this procedure. No migration is added by this
   change; confirm `20261302`, `20261303`, `20261304` and `20261311` are present.
3. In staging's Supabase dashboard, verify the existing Edge Function secrets
   `FIREBASE_SERVICE_ACCOUNT` and `PUSH_FUNCTION_TOKEN` are configured, and the
   Vault entries `push_function_url` and `push_function_token` point to staging
   and use the same bearer. Do not put secret values in Git or chat.
4. Build and check the bundle locally before deploying:

   ```sh
   npm ci
   npm run lint
   npm run test:notifications
   node scripts/build-push-function.mjs
   git diff --exit-code supabase/functions/push-send/dist/index.js
   ```

   The last command must show no diff. If it shows a diff, stop and commit the
   rebuilt bundle in the PR before deploying.
5. From the repository root, deploy only the staging push function:

   ```sh
   supabase functions deploy push-send --project-ref rdtlgmxlvhpxfhnadfoq
   ```

   `supabase/config.toml` pins the existing `verify_jwt = false` setting for
   this function; the worker still checks its dedicated bearer token. Do not
   change Vercel JWT settings.
6. Check the deployed function before any synthetic data:
   - Confirm the deployment version is the new bundle and inspect logs for
     startup/internal errors.
   - Call the staging function with no bearer and confirm HTTP 401.
   - With the staging bearer (never print it), call with
     `{"notification_ids":[]}` and confirm HTTP 200 with
     `{"sent":0,"failed":0,"skipped":0}`.
   - Confirm `push-send` still uses `verify_jwt = false` and the service-role
     RPC grants exist (`prepare_push_device`, `claim_push_device`,
     `finish_push_device`, `mark_push_no_devices`, `push_deliverable_devices`).
7. Leave the cron job paused. Review the backlog, credentials, logs and the
   owner's separate approval before any later decision to resume scheduling.

## Prove retry and no-device behaviour on staging

Use two isolated, approved synthetic staging accounts and synthetic records
only. Do not send to real users. The SQL below runs in the staging SQL editor
(as a privileged role). Replace `<...>` placeholders; never paste secrets into
your shell history or chat.

Set up the two synthetic users (account A has one deliberately malformed device
token so FCM returns a retryable response; account B has no enabled device):

```sql
-- Use two existing synthetic approved accounts, or create isolated ones.
-- Account A: malformed token, not a real FCM registration token.
insert into public.push_devices (token, user_id, platform, enabled)
values ('synthetic-invalid-fcm-token-for-retry-proof', '<retry-user-uuid>', 'web', true)
on conflict (token) do update set enabled = true, user_id = excluded.user_id;

-- Account B must have no enabled devices.
update public.push_devices set enabled = false where user_id = '<no-device-user-uuid>';

-- Two isolated notifications. The retry row intentionally carries old text to
-- prove the worker does not need stored body text.
insert into public.notifications (id, user_id, kind, title, body, link)
values
  ('<retry-notification-id>', '<retry-user-uuid>', 'chat', 'Synthetic', 'old private text', '?chat=<synthetic-chat-id>'),
  ('<no-device-notification-id>', '<no-device-user-uuid>', 'system', 'Synthetic no device', 'old private text', '?notifications=1');
```

Trigger the worker for the retry notification with the Vault bearer, without
printing the secret:

```sql
select net.http_post(
  url := (select decrypted_secret from vault.decrypted_secrets where name = 'push_function_url'),
  headers := jsonb_build_object(
    'Content-Type', 'application/json',
    'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'push_function_token')
  ),
  body := jsonb_build_object('notification_ids', jsonb_build_array('<retry-notification-id>')),
  timeout_milliseconds := 10000
);
select pg_sleep(5);
```

Check the retry result:

```sql
select n.id, n.push_delivery_state, n.pushed_at,
       d.token, d.state, d.attempts,
       round(extract(epoch from d.next_attempt_at - now()))::int as retry_seconds
  from public.notifications n
  join phase1_private.push_delivery d on d.notification_id = n.id
 where n.id = '<retry-notification-id>';
```

Expected after the first call: `state = 'retryable_failure'`, `attempts = 1`,
`pushed_at is null`, and `retry_seconds` is about 60 seconds (the one-minute
backoff). If FCM returned 404 `UNREGISTERED` instead of 400 `INVALID_ARGUMENT`,
the token is correctly treated as permanent; replace the synthetic token with a
malformed one to exercise the retry path.

Prove the backoff blocks an immediate retry, then prove the next backoff and
give-up:

```sql
-- Immediate second trigger: still attempts = 1, no new FCM send.
select net.http_post(
  url := (select decrypted_secret from vault.decrypted_secrets where name = 'push_function_url'),
  headers := jsonb_build_object(
    'Content-Type', 'application/json',
    'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'push_function_token')
  ),
  body := jsonb_build_object('notification_ids', jsonb_build_array('<retry-notification-id>')),
  timeout_milliseconds := 10000
);
select pg_sleep(5);
select attempts, state, round(extract(epoch from next_attempt_at - now()))::int as retry_seconds
  from phase1_private.push_delivery where notification_id = '<retry-notification-id>';
-- expect attempts = 1, state = retryable_failure, retry_seconds <= 60

-- Make the device due, trigger again: attempts = 2 and next delay is 300s.
update phase1_private.push_delivery set next_attempt_at = now()
 where notification_id = '<retry-notification-id>';
select net.http_post(
  url := (select decrypted_secret from vault.decrypted_secrets where name = 'push_function_url'),
  headers := jsonb_build_object(
    'Content-Type', 'application/json',
    'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'push_function_token')
  ),
  body := jsonb_build_object('notification_ids', jsonb_build_array('<retry-notification-id>')),
  timeout_milliseconds := 10000
);
select pg_sleep(5);
select attempts, state, round(extract(epoch from next_attempt_at - now()))::int as retry_seconds
  from phase1_private.push_delivery where notification_id = '<retry-notification-id>';
-- expect attempts = 2, retryable_failure, retry_seconds about 300

-- Make the device due with next_attempt_at = now() and repeat the same full
-- net.http_post call for attempts 3, 4 and 5. After attempt 5 expect
-- state = permanent_failure, attempts = 5, and pushed_at still null. A sixth
-- trigger must leave attempts at 5.
```

For the no-device proof, trigger its notification once:

```sql
select net.http_post(
  url := (select decrypted_secret from vault.decrypted_secrets where name = 'push_function_url'),
  headers := jsonb_build_object(
    'Content-Type', 'application/json',
    'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'push_function_token')
  ),
  body := jsonb_build_object('notification_ids', jsonb_build_array('<no-device-notification-id>')),
  timeout_milliseconds := 10000
);
select pg_sleep(5);
select id, push_delivery_state, pushed_at from public.notifications
 where id = '<no-device-notification-id>';
select count(*) as delivery_rows from phase1_private.push_delivery
 where notification_id = '<no-device-notification-id>';
```

Expected: `push_delivery_state = 'permanent_failure'`, `pushed_at is null`, and
`delivery_rows = 0`. Confirm dispatch will not select it again:

```sql
select count(*) as dispatch_eligible
  from public.notifications n
  left join public.notification_preferences np on np.user_id = n.user_id
 where n.id = '<no-device-notification-id>'
   and n.next_push_attempt_at <= now()
   and ((n.pushed_at is null and n.push_delivery_state = 'pending') or exists (
     select 1 from phase1_private.push_delivery d
     join public.push_devices dev on dev.token = d.token and dev.user_id = n.user_id and dev.enabled
    where d.notification_id = n.id
      and ((d.state in ('pending','retryable_failure') and d.next_attempt_at <= now())
        or (d.state = 'processing' and d.lease_until <= now()))
   ))
   and coalesce(np.push_enabled, true)
   and not public.notification_quiet_now(np.quiet_hours_start, np.quiet_hours_end);
-- expect 0
```

Clean up the synthetic records (cascade removes their `push_delivery` rows):

```sql
delete from public.notifications where id in ('<retry-notification-id>', '<no-device-notification-id>');
delete from public.push_devices where token = 'synthetic-invalid-fcm-token-for-retry-proof';
```

Staging dispatch remains paused until the owner reviews these results, the
backlog, credentials and logs. Production must repeat the same order with an
owner-approved release; never re-enable the cron job with the old bundle.
