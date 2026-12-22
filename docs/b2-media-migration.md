# Public media on Backblaze B2

The public media buckets (`avatars`, `chat-media`, `resources`) live in the
private B2 bucket `gsu-connect-media` and are read through the Cloudflare Worker
at `https://media.gsuconnect.com`. Private files (`chat-files`, `id-cards`,
`notice-attachments`) stay in Supabase Storage. Supabase remains the identity and
record store.

## Upload flow

```
browser ─POST /api/media/presign─► signed PUT for quarantine/<uuid> + upload token
browser ─PUT file────────────────► B2 S3 API (quarantine/ only)
browser ─POST /api/media/verify──► check size and type, copy to
                                   <bucket>/<uid>/<uuid>.<ext>, check the copy,
                                   delete the quarantine object
browser ─GET media.gsuconnect.com/<key>─► Worker ─signed GET─► B2
```

- Both routes require a signed-in account for which `is_approved()` is true, and
  both refuse to run on non-production deployments
  (`api/_lib/deploymentGuard.js`).
- Presign ignores client paths. It picks both keys and binds them to the user in
  an HMAC token valid for one hour. The PUT URL lasts five minutes.
- Verify trusts only what is stored: size from `HEAD`, type from magic numbers
  (the declared type only picks between formats sharing a ZIP or OLE container),
  and no `Content-Encoding`. A published object that passes is never overwritten.
- The Worker refuses `quarantine/`, `private/` and `id-cards/`, serves the stored
  Content-Type with `nosniff`, and drops query strings.

| bucket       | max size | types                                                        |
| ------------ | -------- | ------------------------------------------------------------ |
| `avatars`    | 2 MB     | JPEG, PNG, WebP                                              |
| `chat-media` | 25 MB    | those, MP3/M4A/AAC/Ogg/WebM/WAV, MP4/WebM/MOV/Ogg video, PDF |
| `resources`  | 10 MB    | images, PDF, text, Word, Excel, PowerPoint, ZIP              |

The limits and types are in `api/_lib/mediaPolicy.js`.

## B2 setup

**Bucket** `gsu-connect-media`, private.

**CORS** (direct browser PUT): `./scripts/b2-apply-cors.sh`. A PUT that fails
with a CORS error usually means the origin is missing from
`cloudflare/media-worker/cors-rules.json`; `SignatureDoesNotMatch` means the
browser sent a different `Content-Type` than presign signed.

**Lifecycle**: `./scripts/b2-apply-lifecycle.sh` hides and deletes anything left
under `quarantine/` after a day. Both scripts need the `b2` CLI and a key with
`writeBuckets` (the master key works). Without the script, add a custom rule in
the web console: prefix `quarantine/`, hide 1 day after upload, delete 1 day
after hiding.

**Application keys**, both restricted to this bucket:

| key                | capabilities                                          | where                    |
| ------------------ | ----------------------------------------------------- | ------------------------ |
| write (`B2_WRITE_*`) | `readFiles`, `writeFiles`, `deleteFiles`, `listBuckets` | Vercel, production only  |
| read (`B2_APPLICATION_*`) | `readFiles`                                  | Cloudflare Worker secret |

Check existing keys with `b2 key list --long`. An earlier version of this
document created the write key without `deleteFiles`: verify then fails after
the copy, so **every upload fails**. Without `listBuckets`, B2 answers 403
instead of 404 for a missing object (verify copes, and logs `verify-head`).

## Vercel environment (production only)

| variable | notes |
| --- | --- |
| `B2_WRITE_ACCESS_KEY_ID`, `B2_WRITE_SECRET_ACCESS_KEY` | the write key; mark Sensitive |
| `B2_BUCKET_NAME` | default `gsu-connect-media` |
| `B2_ENDPOINT` | default `https://s3.us-west-004.backblazeb2.com` |
| `B2_REGION` | default `us-west-004` |
| `MEDIA_PUBLIC_BASE_URL` | default `https://media.gsuconnect.com`. The deletion-queue SQL only recognises that origin. |
| `MEDIA_UPLOAD_TOKEN_SECRET` | optional; signs upload tokens. Falls back to the write secret. Set a random value (`openssl rand -hex 32`); changing it voids uploads in progress. |

Session checks use `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. Redeploy
after changing variables.

## Worker

```bash
cd cloudflare/media-worker
npm install
npx wrangler secret put B2_APPLICATION_KEY_ID
npx wrangler secret put B2_APPLICATION_KEY     # the read-only key
npx wrangler deploy
```

`wrangler.toml` attaches the Worker to `media.gsuconnect.com/*` as a zone route.
Smoke test after deploying:

```bash
curl -i  https://media.gsuconnect.com/quarantine/anything        # 404
curl -sI "https://media.gsuconnect.com/<a public key>?response-content-type=text/html" \
  | grep -i '^content-type'                                      # the stored type
```

## Rolling out a change to the upload API

The web app and the installed Android app call the same routes, and the APK
ships its own copy of the client. A change to the request or response shape
breaks installed apps until they update, and open browser tabs until they reload.

The quarantine flow is such a change: clients built before it send no `size` and
never call verify, so their public media uploads fail. After deploying, release
a new APK (bump `android/version.properties`, run the `android-apk-release`
workflow) so the app's update prompt reaches users.
