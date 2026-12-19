# Storage ownership map — current code and unresolved drift

This is an inventory, not a completed deletion design. Review deployed bucket settings and older objects separately; repository routing alone does not establish where every existing object lives.

| Logical bucket / use | New upload path | Read path | Current deletion path / gap |
|---|---|---|---|
| `avatars` | B2 via `/api/media/presign` and `mediaStorage.ts` router | Public media CDN | `remove()` still targets Supabase Storage, not B2. Replaced avatars can remain public. |
| `chat-media` (including public statuses, moments and marketplace images) | B2 via the same router | Public media CDN | Supabase `remove()` does not delete B2. Image variants may add a separate thumbnail and `media_assets` row. |
| `resources` | B2 via the same router for new routed uploads; older Supabase objects may exist | Public media CDN for routed objects | Supabase `remove()` does not delete B2. Separate Supabase resources bucket policies cover legacy objects. |
| `chat-files` | Supabase Storage | Private, signed URL | Existing best-effort client deletion is not a durable queue. With `VITE_PRIVATE_CAMPUS_MEDIA` enabled, campus video/status media may also use this path. |
| `id-cards` | Supabase Storage | Private, role-checked signed URL | Proof-cleanup worker handles eligible queued proofs and orphans; live operation must be verified. |
| `notice-attachments` | Supabase Storage | Private, signed URL | Notice deletion currently does not provide a durable object-cleanup path. |

Staging's Supabase `resources` bucket has approved-user read, upload and delete policies; production is reported to have only the owner-admin elevated rule. Production's Supabase `avatars` bucket is reported public while staging's is private. This inventory does **not** change either bucket or assert that public/private flags are safe for legacy objects. The owner must review legacy URLs and intended compatibility before changing production flags or policies.

The required unified, authenticated, idempotent deletion queue and worker for B2 and Supabase, retries, thumbnails, avatars, notice attachments and Moments remain **unimplemented**. On 2026-12-19 the staging Supabase secret-name inventory contained no B2 credentials; the existing B2 upload endpoint is production-only. An end-to-end staging deletion test requires an owner-provisioned isolated test bucket and scoped credentials; do not point tests at the production public bucket. Account-deletion copy currently promises photos and sent pictures may remain; the owner must approve precise replacement wording before changing that promise. **Proposed wording for review only, not a current capability:** “When you delete your account, we will schedule your profile photo and pictures you sent for deletion from our media storage. Deletion may be delayed while retries run. Copies saved by other people may remain.” This wording must not be published until the implementation and its actual coverage have been verified. Neither requirement excuses the remaining implementation work. No production bucket or data was modified here.
