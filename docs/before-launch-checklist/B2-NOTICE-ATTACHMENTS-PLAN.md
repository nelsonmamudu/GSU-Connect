# Plan: notice attachments from Supabase Storage to B2

Checked 3 December 2026. This is the notice-board slice of
`docs/b2-media-migration.md`; that document covers the bucket, the presign
endpoint and the `media.gsuconnect.com` Worker, and this one says what changes
for notices specifically and in which order.

Status today: `notice-attachments` is a **private** Supabase bucket (8 MB,
JPEG/PNG/WebP/PDF). Approved accounts read every object, uploads go to the
author's own folder, and `noticeAttachmentUrlForDisplay()` returns a 120-second
signed link. New rows store the object path; rows written before 3 December
store a public URL, which the helper converts to a path before signing.

## 1. The one thing that cannot be copied from the other media

`chat-files`, `chat-media` and `avatars` are semi-public by design: the app
already leaked them through public buckets and the move only stops the leaking.
Notice attachments are different. They are readable **only by approved
accounts**, and the `media.gsuconnect.com` Worker serves every key it can read
to anyone who has the URL (`DENIED_PREFIXES` is only `private/` and
`id-cards/`).

So the bytes may not land under a prefix the Worker serves. Notice keys must
start with `private/`, and the Worker's existing guard then 404s them. Reads go
through an authenticated hop that never appears in an `<img src>`:

```
browser ──GET /api/media/notice?key=…──► Vercel route ──► Supabase Auth (verify)
   │            (Authorization: Bearer <supabase token>)      └─► is_approved() RPC
   └── 200 { url } ──► <img src> / PDF link ──► B2 signed GET (120 s) ──► bytes
```

The signed URL, not the route, is what the element loads. That keeps the
current shape: a two-minute link that stops working after it expires.

## 2. Object layout

| purpose  | key                                        | max size | who may write   |
| -------- | ------------------------------------------ | -------- | --------------- |
| `notice` | `private/notice/<uid>/<uuid>.<ext>`        | 8 MB     | approved accounts |

Same `<uid>/<uuid>.<ext>` tail as today, so a row's stored value stays readable
by a human and the author folder matches the upload policy that already exists.

## 3. Components to add, in order

1. **Presign purpose `notice`** in `api/media/presign.js`: prefix
   `private/notice/`, 8 MB cap, mime set `image/jpeg`, `image/png`,
   `image/webp`, `application/pdf`. It reuses the existing `B2_KEY_ID` /
   `B2_APPLICATION_KEY` variables, so no new Vercel secret is needed.
2. **Read route `api/media/notice.js`** (GET): verifies the bearer token,
   calls the `is_approved` check with the caller's client, rejects `private/`
   keys that do not match `private/notice/`, then returns
   `{ url: <signed GET, 120 s> }` with `Cache-Control: no-store`. A pending,
   rejected or signed-out caller gets 403.
3. **Client helper** (`src/services/supabaseService.ts`):
   `uploadNoticeAttachment` calls the presign endpoint and PUTs the file
   itself; `noticeAttachmentUrlForDisplay` switches on the stored shape:
   - `private/notice/…` → fetch the read route with the session token, return
     its `url`;
   - a Supabase object path or legacy public URL → current signed-link path,
     unchanged, until backfill finishes;
   - `data:` or another host → returned as-is, as today.
4. **Delete path**: when a notice is deleted, remove the B2 object as well as
   the row (best effort, like `removeStorageObjectBestEffort`).

The upload switch is a client flag (`VITE_B2_NOTICE_ATTACHMENTS`), off by
default, following `src/config/storageFlags.ts`, so it can be turned off
without a code revert.

## 4. Backfill

1. List objects in `notice-attachments` with the service role (the bucket is
   private, so the service key is the only reader).
2. Copy each object to `private/notice/<same path>` in B2; verify the byte
   length matches before recording the move.
3. Record `(announcement_id, old_path, new_key)` in a small table
   `notice_attachment_moves` so the rewrite is reviewable and reversible.
4. Update `announcements.media_url` to the new key for the moved rows only.
   Legacy rows keep working through the Supabase branch of the helper, so the
   rewrite can be paused at any point.
5. Re-run until a listing pass finds nothing unmatched.

Nothing in this plan deletes Supabase objects. They stay until the B2 rows have
been read in production for a few days and the read route has been checked.

## 5. Rollback

- Turn `VITE_B2_NOTICE_ATTACHMENTS` off: new uploads go back to Supabase
  Storage and the helper's B2 branch stops being chosen for new rows.
- Rows already rewritten to `private/notice/…` keep working only while the read
  route is deployed. If the route is withdrawn, rewrite those rows back to
  their old paths from `notice_attachment_moves` first.
- B2 objects are never removed by rollback; they are only cleaned up after a
  deliberate decision.

## 6. Verification checklist

- Presign: approved account gets `uploadUrl` + `key` under
  `private/notice/<uid>/`; a pending account gets 403; a 9 MB file and a GIF
  are refused; the key never escapes the caller's folder.
- PUT: succeeds with the ticket's `Content-Type`; an altered `Content-Type` is
  a 403 `SignatureDoesNotMatch`.
- Worker denial: `https://media.gsuconnect.com/private/notice/...` returns 404,
  so a guessed key cannot leak bytes.
- Read route: signed-out 401; pending account 403; approved account gets a
  working two-minute URL; the same URL 3 minutes later fails; the URL serves
  `image/jpeg` for a photo and `application/pdf` for a PDF.
- UI: a notice with a photo renders in the list and in the expanded card; a
  notice with a PDF opens the same way; a legacy row (Supabase path or public
  URL) still renders after the change; deleting a notice removes its object.
- Backfill: object count in B2 equals the moved-row count; one moved and one
  legacy row are both opened in the deployed app before the upload flag flips.

## 7. Risks to settle before starting

- **The signed link is now issued by our route, not Supabase's.** The route has
  to keep the 120-second window and `no-store`; a cache in front of it would
  hand a stale URL to the next viewer.
- **Direct-to-B2 reads bypass Cloudflare's cache.** The 24-hour edge cache in
  the Worker does not apply to `private/` keys, so every notice view is a B2
  read. At notice-board volume this is small, but it is the cost that the
  worker path was avoiding for the public media.
- **Orphaned objects.** A notice deleted mid-upload, or a row deleted after
  B2 upload, leaves an object behind. Add a periodic sweep comparing
  `announcements.media_url` against the bucket prefix, or a B2 lifecycle rule
  on `private/` if one can be scoped safely.
- **PDF rendering.** `Content-Disposition: inline` and the right
  `Content-Type` must be signed into the GET ticket, or mobile browsers
  download the file instead of opening the existing preview.

## 8. Open questions for the owner

1. Keep the two-minute link, or lengthen it now that the route also incurs a
   function call per view?
2. Should old notice attachments be copied at all, or simply left in Supabase
   until they age out of the notice board (notices expire)?
3. Is the B2 egress cost saving worth the extra authenticated hop for a bucket
   this small, or should notice attachments stay on Supabase Storage while the
   larger media moves first?

Until those are answered, the current private bucket plus signed reads is the
working state, and the only breakage to fix is the deployed app: it still
builds public URLs for notice attachments until the local fix commit is pushed.
