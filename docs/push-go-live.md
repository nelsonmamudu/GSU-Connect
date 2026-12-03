# Turning push on

Push is already wired end to end in the code; it stays silent until the Firebase
project exists and its values reach the places that expect them. This is the
whole switch-on, in the order that avoids dead ends.

Push is an **extra** delivery, never the only one: the bell and the inbox fill up
from the database whether or not any of this is configured. Nothing here can
break the in-app notifications.

## 1. Firebase project

1. console.firebase.google.com → **Add project** → `gsu-connect` (the name is
   already assumed by `.env.example`; any name works as long as the values below
   match each other).
2. In the project: **Add app → Web**, nickname `GSU Connect`, do **not** tick
   Firebase Hosting.
3. Copy the `firebaseConfig` values from the snippet it shows.
4. **Project settings → Cloud Messaging → Web Push certificates → Generate key
   pair.** That value is the VAPID key.

The web config is public by design — it names the project, it authorises nothing.
The commit-worthy list is exactly these six:

```
VITE_FIREBASE_API_KEY
VITE_FIREBASE_AUTH_DOMAIN
VITE_FIREBASE_PROJECT_ID
VITE_FIREBASE_STORAGE_BUCKET
VITE_FIREBASE_MESSAGING_SENDER_ID
VITE_FIREBASE_APP_ID
```

plus the VAPID key, which is the seventh value in the same group:

```
VITE_FIREBASE_VAPID_KEY
```

`src/lib/push.ts` treats push as configured only when the API key, project id,
sender id, app id **and** VAPID key are all present. A half-filled group is the
one failure mode that looks like "push is broken" — the app will say "Push is not
set up for this campus yet" in Me → Notifications.

## 2. Vercel

Add the seven values to **Production** (and Preview, if you want to test on a
preview URL) in the Vercel project's Environment Variables. They are baked into
the bundle at build time, so **nothing changes until a new deployment runs** —
paste the values, then redeploy `main`.

Check the built bundle really carries them:

```bash
curl -s https://gsuconnect.com/assets/$(curl -s https://gsuconnect.com | grep -o '/assets/[^"]*\.js' | head -1 | cut -d/ -f3) | grep -c AIza
```

A non-zero count means the Firebase config is in the shipped JavaScript.

## 3. The sender: push-send edge function

The browser only ever holds the public config and an FCM token. The private
service account that is allowed to *send* stays in the function.

1. Firebase → **Project settings → Service accounts → Generate new private
   key**. That JSON is a secret; never commit it, never paste it into the app.
2. Make a long random token for the function:

   ```bash
   openssl rand -hex 32
   ```

3. Set the function's secrets and deploy it:

   ```bash
   supabase secrets set \
     FIREBASE_SERVICE_ACCOUNT="$(cat ~/gsu-connect-firebase.json)" \
     PUSH_FUNCTION_TOKEN=<the random token>
   supabase functions deploy push-send --no-verify-jwt
   ```

   `--no-verify-jwt` is correct: the caller is the database, carrying
   `PUSH_FUNCTION_TOKEN`, not a student's session.

## 4. Tell the database where the function is

`push_dispatch()` reads two Vault secrets and does nothing at all while they are
missing. Run `supabase/ops/push_vault_secrets.sql` in the SQL editor after
filling in the project ref and the same random token.

Then confirm both exist:

```sql
select name, length(decrypted_secret) from vault.decrypted_secrets
 where name in ('push_function_url', 'push_function_token');
```

The one-minute `gsu-push-dispatch` cron job was created by
`20261226_notifications.sql`. Confirm it is scheduled:

```sql
select jobname, schedule, active from cron.job where jobname = 'gsu-push-dispatch';
```

## 5. Prove it rings

1. On a phone with Chrome, open `https://gsuconnect.com`, sign in, then
   **Me → Notifications**: turn on push and allow the permission prompt.
2. Confirm the device registered:

   ```sql
   select platform, enabled, created_at from push_devices order by created_at desc limit 5;
   ```

3. Send something addressed to yourself. Any real notification works; the
   quickest is a notice in your own department, or, from the SQL editor:

   ```sql
   select public.notify_user('<your-profile-uuid>', 'system', 'Push test', 'If this is on the lock screen, push works.', '/chats', null);
   ```

4. Wait up to a minute — the cron picks it up — then check the function ran:

   ```sql
   select id, pushed_at from notifications order by created_at desc limit 5;
   ```

   `pushed_at` set with a notification on the phone means the whole chain works.
   `pushed_at` set with nothing on the phone means the token or the sender is
   wrong; check the edge function's logs for `SENDER_ID_MISMATCH` (the browser
   minted a token for a different Firebase project than the service account) or
   `UNREGISTERED` (the token died; the function disables it itself).

## 6. The installed Android app

| Where the app is open | Push |
|---|---|
| Chrome on a phone, `gsuconnect.com` | web push (§1–§4, plus §5 to prove it) |
| Installed from Chrome ("Add to home screen") | web push, same switch |
| The Play build (Capacitor WebView) | native push — needs the three steps below |

A WebView has no service worker, so the shell uses the Capacitor plugin
instead. It mints an Android token for the same Firebase project and registers
it as `android`; the sender and the inbox were already platform-agnostic. The
code is in `src/lib/nativePush.ts` and only loads after the shell is detected, so
the web bundle is unchanged.

The one thing that cannot be committed is Firebase's Android config file.

1. **Add the Android app to Firebase.** console.firebase.google.com → the
   `gsu-connect-32e81` project → **Add app → Android**. The package name must be
   exactly `com.gsuconnect.app` (it is the `applicationId` in
   `android/app/build.gradle`). Download `google-services.json` and put it at
   `android/app/google-services.json` — git-ignored, never committed.
2. **Sync the project**, which copies the plugin into the Android sources:

   ```bash
   npm install
   npm run android:sync
   ```

3. **Rebuild the bundle.** `android/app/build.gradle` applies the
   `com.google.gms.google-services` plugin only when that JSON exists, so an
   earlier build keeps working until you add the file; after adding it, an AAB
   must be rebuilt for push to be inside the app at all.

Then prove it the same way as §5, with two differences: the device row says
`android`, and nothing has to be open for the notification to appear.

```sql
select platform, enabled, created_at from push_devices order by created_at desc limit 5;
```

The permission prompt appears the first time push is switched on in the app
(Me → Notifications). If the filter row says "Get notified when the app is
closed" and stays there, the token never arrived: check that
`google-services.json` is the one for `com.gsuconnect.app` in the
`gsu-connect-32e81` project. Tapping a notification opens the `?chat=` /
`?notice=` screen its payload names, the same one the web notification opens.
