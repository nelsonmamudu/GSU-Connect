-- Let the private bucket take what campus media actually is.
--
-- Moments are videos, and the browser records them as WebM before compressing.
-- `chat-files` was configured for images and documents only, so every moment
-- upload was refused with "mime type video/webm is not supported" - the one path
-- the private-media switch could not be exercised on. Its size limit was also
-- 5 MB, well under a one-minute clip.
--
-- The accepted list is brought into line with `chat-media`, the bucket this
-- replaced, so nothing that worked before now fails. The bucket stays private:
-- reads are still short-lived signed URLs under the campus policies.
--
-- Rollback: supabase/rollbacks/20261240_chat_files_accept_video_down.sql

update storage.buckets
set
  allowed_mime_types = array[
    'image/jpeg', 'image/png', 'image/webp',
    'audio/mpeg', 'audio/mp4', 'audio/aac', 'audio/ogg', 'audio/webm', 'audio/wav', 'audio/x-m4a',
    'video/mp4', 'video/webm', 'video/quicktime', 'video/ogg',
    'application/pdf', 'text/plain',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  ],
  file_size_limit = 26214400
where id = 'chat-files';
