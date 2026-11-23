# Media migration: Supabase Storage → Backblaze B2

Status: **backend + Cloudflare side only.** The browser upload path is not wired
yet (`src/services/supabaseService.ts` still calls `supabase.storage`). This
document is the operator checklist for the two things that must exist before
that code can be written: the presign endpoint on Vercel and the
`media.gsuconnect.com` Worker on Cloudflare.

Supabase stays the identity and record store: Auth issues the session, Postgres
keeps the rows, and the path/key strings already stored in
`profiles.photo_url`, `messages.media_url`, `resources.file_url`,
`confessions.media_url`, `moments.media_url` remain the source of truth. Only
the bytes move.

```
browser ──POST /api/media/presign──► Vercel function ──► Supabase Auth (verify)
   │                                      └─────────────► B2 app key (sign PUT)
   │
   └──PUT file──────────────► s3.us-west-004.backblazeb2.com/gsu-connect-media/<key>

browser ──GET https://media.gsuconnect.com/<key>──► Cloudflare Worker ──signed GET──► B2
```

## 1. Object layout

The presign endpoint decides the key; the client never supplies a path.

| purpose    | key prefix                   | max size | who may write                        |
| ---------- | ---------------------------- | -------- | ------------------------------------ |
| `avatar`   | `avatars/<uid>/<uuid>.<ext>` | 2 MB     | approved accounts                    |
| `chat`     | `chat-files/<uid>/<uuid>.<ext>` | 5 MB  | approved accounts                    |
| `resource` | `resources/<uid>/<uuid>.<ext>` | 10 MB  | approved accounts                    |
| `campus`   | `chat-media/<uid>/<uuid>.<ext>` | 60 MB | approved accounts                    |
| `proof`    | `private/id-cards/<uid>/<uuid>.<ext>` | 3 MB | pending, rejected, approved     |

Prefixes deliberately mirror the Supabase buckets they replace, so existing
strings such as `chat-files/<chatId>/<uuid>_photo.jpg` keep the same shape and
any row-level cleanup logic stays readable.

`private/` is the important one: entry/verification evidence (the current
`id-cards` bucket, which is private and reviewed only by staff) must never be
served from a public hostname. The Worker returns 404 for that prefix, and the
presign response carries `fileUrl: null` for those uploads — store `key` and
read the bytes through a staff-only path later, not through `media.`.

## 2. Backblaze B2 setup

### 2.1 Bucket

- Bucket `gsu-connect-media`, **Private** (as created).
- **Bucket Info** — set both keys, then Update Bucket:

  ```json
  { "Cache-Control": "public, max-age=86400" }
  ```

  The Worker signs every read with an `Authorization` header, and Cloudflare
  does not cache responses to requests carrying that header unless the origin
  says it may. Without this, every view is a B2 read.

- Lifecycle rule (optional, for the `private/` proof path): hide and then delete
  files that have not been approved. The existing Supabase-side cleanup job
  (`api/proof-cleanup.js`) removes Storage objects; after cutover, its
  `db.storage.from('id-cards').remove(...)` call is the piece that has to be
  repointed at B2, and a lifecycle rule is the backstop.

### 2.2 Application keys — two, not one

Do not use the master key, and do not give the Worker write access.

| Key                    | Capabilities                             | Bucket      | Used by                |
| ---------------------- | ---------------------------------------- | ----------- | ---------------------- |
| `gsu-connect-presign`  | `listFiles`, `readFiles`, `writeFiles`   | gsu-connect-media | Vercel presign endpoint |
| `gsu-connect-media-read` | `readFiles` only, **no** `listFiles`, **no** `writeFiles` | gsu-connect-media | Cloudflare Worker |

The presign key goes in Vercel only, the read key in Cloudflare only. Neither
ever reaches the browser.

Note: `writeFiles` on the presign key can write any key in the bucket. The
endpoint constrains *keys* and *types*, not B2 capabilities, so a leaked presign
secret means a corrupted bucket — rotate it immediately and re-upload from
Postgres-tracked keys if that happens.

### 2.3 CORS (required for direct browser PUT)

B2 has no CORS controls in the web console for these operations; use the `b2`
CLI with a key that has `writeBuckets` capability.

```bash
pip install --upgrade b2            # or: brew install b2-tools
b2 account authorize               # master/account key, not the app keys above

b2 bucket update --cors-rules "$(cat cloudflare/media-worker/cors-rules.json)" \
  gsu-connect-media allPrivate
```

The rules in `cloudflare/media-worker/cors-rules.json` allow exactly three
origins and only the operations the flow needs:

- `s3_put` — the presigned PUT itself,
- `s3_head` — existence/size checks after upload,
- `s3_get` — direct-to-B2 reads during rollout only; once reads go through
  `media.gsuconnect.com` you can drop it,
- `allowedHeaders: ["content-type"]` — browsers preflight this because
  `image/jpeg` is not a CORS-safelisted value, and the presigned URL signs it.

Keep localhost in the list only while developing. `gsu-connect.vercel.app` is
there because that origin is still live during the domain transition. Remove
either once its deployment is retired.

Verify:

```bash
b2 bucket get gsu-connect-media | grep -A20 corsRules
```

Browser preflight sanity check, once an origin is allowed:

```bash
curl -i -X OPTIONS 'https://s3.us-west-004.backblazeb2.com/gsu-connect-media/x' \
  -H 'Origin: https://gsuconnect.com' \
  -H 'Access-Control-Request-Method: PUT' \
  -H 'Access-Control-Request-Headers: content-type'
# expect: access-control-allow-origin: https://gsuconnect.com
#         access-control-allow-methods: ... PUT ...
#         access-control-allow-headers: content-type
```

## 3. Vercel environment variables

Add these in **Project → Settings → Environment Variables** for Production (and
Preview/Development if you test there). None are `VITE_`-prefixed: they must
never be bundled into the client.

| Variable | Value | Notes |
| --- | --- | --- |
| `B2_KEY_ID` | `gsu-connect-presign` key ID | not secret, but server-side only |
| `B2_APPLICATION_KEY` | application key | secret; mark as Sensitive |
| `B2_ENDPOINT` | `https://s3.us-west-004.backblazeb2.com` | with scheme |
| `B2_REGION` | `us-west-004` | |
| `B2_BUCKET_NAME` | `gsu-connect-media` | |
| `B2_PUBLIC_BASE_URL` | `https://media.gsuconnect.com` | no trailing slash needed; used to build `fileUrl` |
| `B2_SIGN_CONTENT_LENGTH` | *(optional)* `true` | adds a hard byte ceiling to the signature; leave unset until the client is confirmed to send `Content-Length` |

Already present and reused by the endpoint: `VITE_SUPABASE_URL`,
`VITE_SUPABASE_ANON_KEY` (token verification), `SUPABASE_SERVICE_ROLE_KEY`
(profile status lookup — the endpoint falls back to the user-scoped client when
absent).

`B2_PUBLIC_BASE_URL` is what makes `fileUrl` point at Cloudflare. If it is
missing the endpoint still returns `key` and `uploadUrl` but `fileUrl: null`, so
a half-configured deployment fails loudly rather than writing
`backblazeb2.com` URLs into Postgres rows.

Redeploy after adding them; Vercel does not apply new variables to existing
builds.

## 4. Cloudflare Worker setup

Everything lives in `cloudflare/media-worker/`:

```
cloudflare/media-worker/
├── index.js              # signed-request proxy, private-prefix denial, edge cache
├── wrangler.toml         # bucket, endpoint, cache TTL, custom domain
├── package.json          # aws4fetch + wrangler
├── .dev.vars.template    # local secret stub
└── cors-rules.json       # B2 bucket CORS (applied with the b2 CLI, not wrangler)
```

Deploy:

```bash
cd cloudflare/media-worker
npm install
npx wrangler login
# 1. fill in B2_APPLICATION_KEY_ID in wrangler.toml (or set it in the dashboard)
# 2. store the read-only application key as a secret:
npx wrangler secret put B2_APPLICATION_KEY
# 3. ship it (creates the media.gsuconnect.com DNS record + certificate):
npx wrangler deploy
```

`wrangler.toml` sets `routes = [{ pattern = "media.gsuconnect.com", custom_domain = true }]`.
Because `gsuconnect.com` is already served by Cloudflare, Wrangler creates the
proxied CNAME and certificate itself. **Do not also add a manual DNS record for
`media`** — a duplicate/unproxied record is the usual cause of "Worker not
reachable" or a certificate mismatch.

Worker behaviour that matters:

- Only `GET`/`HEAD`; everything else is 405. Uploads bypass the Worker.
- `private/` and `id-cards/` prefixes are 404 — proof documents cannot leak
  through the media host even if a key is guessed.
- `ALLOW_LIST_BUCKET = "false"`, so `/` and bucket-listing requests 404.
- `CACHE_TTL_SECONDS = "86400"` gives edge caching for whole-file GETs. Set it
  to `"0"` to disable (e.g. while debugging). Range requests and `HEAD` always
  go upstream.
- The `ETag` header is stripped from responses so object versions are not
  exposed.
- If an avatar or post image is replaced, the key changes (new UUID), so a
  cached entry can never serve stale bytes.

Smoke test after deploy (before any frontend work):

```bash
# 1. a missing object must 404, not 500
curl -i https://media.gsuconnect.com/avatars/nobody/missing.jpg

# 2. a private key must 404 even if it exists
curl -i https://media.gsuconnect.com/private/id-cards/anything.pdf

# 3. put a real object in the bucket (B2 UI or `b2 upload-file`), then:
curl -i https://media.gsuconnect.com/avatars/test/hello.jpg   # 200 + image/jpeg
curl -iI https://media.gsuconnect.com/avatars/test/hello.jpg  # 200, no ETag
```

Then the end-to-end backend check, with a real user access token:

```bash
curl -sS -X POST https://gsuconnect.com/api/media/presign \
  -H "Authorization: Bearer $SUPABASE_ACCESS_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"purpose":"avatar","contentType":"image/jpeg","size":1024}'
# -> { uploadUrl, fileUrl, key, method: "PUT", headers, expiresAt }

curl -X PUT "<uploadUrl>" -H 'Content-Type: image/jpeg' --data-binary @photo.jpg
curl -i "<fileUrl>"    # 200 through Cloudflare
```

If the PUT returns 403 with `SignatureDoesNotMatch`, the browser sent a
different `Content-Type` than the ticket; if it returns a CORS error, the B2
bucket rule is missing that origin.

## 5. What is intentionally NOT done yet

- No client changes: `uploadCampusMedia`, avatar upload, `uploadIdCardFile`,
  resource upload, chat attachments and voice notes all still call
  `supabase.storage`.
- No data migration: existing objects stay in Supabase Storage, and the
  `media.gsuconnect.com` Worker only knows about B2. Existing rows keep working
  until their bytes are copied and their paths rewritten.
- No change to `api/proof-cleanup.js`; its Storage API `remove()` still targets
  Supabase.
- No signed-URL *read* endpoint for `private/` proofs. Until one exists, keep
  the current Supabase flow for those documents.

The next step is a single helper in the client —
`requestUpload(purpose, file) -> { uploadUrl, fileUrl, key, headers }` followed
by one `fetch(uploadUrl, { method: 'PUT', headers, body: file })` — that the five
existing upload call sites delegate to.
