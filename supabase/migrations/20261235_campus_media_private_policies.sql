-- Give campus broadcast media a private home it can actually be read from.
--
-- Status photos and moment videos are uploaded to the public `chat-media`
-- bucket, where every object is readable by anyone with the link, forever, and
-- no retention rule can reach the bytes. The switch that moves them to the
-- private `chat-files` bucket already exists in the client
-- (VITE_PRIVATE_CAMPUS_MEDIA) but was never turned on, because `chat-files` had
-- no policy that let an ordinary account write to or read from it: only
-- elevated staff could touch that bucket at all. Turning the switch on without
-- this migration would stop every status photo and moment from loading.
--
-- Campus media is written as `<uploader uid>/campus/<uuid>.<ext>`, so the
-- second path segment marks it apart from one-to-one chat files, which live
-- under a chat id. That is what these policies key on:
--
--   * read: any approved account may read the `campus/` prefix. This is
--     broadcast content - a status or a moment is meant for the whole campus -
--     so approved readers are the audience. One-to-one chat files stay
--     unreachable by these policies.
--   * write: an uploader may only write inside their own uid folder, and only
--     under `campus/`.
--   * delete: the uploader may remove their own campus object, which is what
--     deleting a status does.
--
-- Reads are served as short-lived signed URLs by the client, so a copied URL
-- stops working after two minutes.
--
-- Rollback: supabase/rollbacks/20261235_campus_media_private_policies_down.sql

create policy "approved campus media read"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'chat-files'
  and (storage.foldername(name))[2] = 'campus'
  and public.is_approved()
);

create policy "upload own campus media"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'chat-files'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and (storage.foldername(name))[2] = 'campus'
);

create policy "delete own campus media"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'chat-files'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and (storage.foldername(name))[2] = 'campus'
);
