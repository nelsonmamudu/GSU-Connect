-- Phase 1 baseline: storage buckets in production.
-- Source: storage.buckets (configuration columns only). No storage.objects row
-- was read, so no file name or owner appears here.
--
-- Two buckets are private: chat-files and id-cards. id-cards holds applicant
-- proof documents and its objects are deleted on approval (see
-- clear_id_card_on_approval and the proof_cleanup queue).
--
-- The MIME allowlists matter for security, not just convenience: the
-- phase1_private.evidence() function re-reads storage.objects metadata and
-- rejects id card uploads whose mimetype is outside this image/PDF set, and it
-- checks the byte size against the 3145728 limit below.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('avatars', 'avatars', true, 2097152,
   array['image/jpeg', 'image/png', 'image/webp']),

  ('chat-files', 'chat-files', false, 5242880,
   array['image/jpeg', 'image/png', 'image/webp', 'application/pdf', 'text/plain',
         'application/msword',
         'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
         'application/vnd.ms-powerpoint',
         'application/vnd.openxmlformats-officedocument.presentationml.presentation',
         'application/vnd.ms-excel',
         'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']),

  ('chat-media', 'chat-media', true, 26214400,
   array['image/jpeg', 'image/png', 'image/webp', 'audio/mpeg', 'audio/mp4',
         'audio/aac', 'audio/ogg', 'audio/webm', 'audio/wav', 'audio/x-m4a',
         'application/pdf', 'video/mp4', 'video/webm', 'video/quicktime',
         'video/ogg']),

  ('id-cards', 'id-cards', false, 3145728,
   array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']),

  ('resources', 'resources', true, 10485760,
   array['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'text/plain',
         'application/msword',
         'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
         'application/vnd.ms-powerpoint',
         'application/vnd.openxmlformats-officedocument.presentationml.presentation',
         'application/vnd.ms-excel',
         'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
         'application/zip', 'application/x-zip-compressed', 'application/octet-stream'])
on conflict (id) do nothing;

-- Bucket sizes: avatars 2 MiB, chat-files 5 MiB, chat-media 25 MiB,
-- id-cards 3 MiB, resources 10 MiB.
