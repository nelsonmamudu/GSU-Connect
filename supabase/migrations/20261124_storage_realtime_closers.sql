-- Closes the last two Phase 0 audit items that were applied directly to production on
-- 2026-11-24, so staging and any rebuild end up in the same state.
--
-- 1. Every legacy Supabase Storage bucket is private. New uploads never land in them:
--    api/media/presign.js signs PUTs for the avatars, chat-media and resources prefixes
--    into the Backblaze B2 bucket served from media.gsuconnect.com. id-cards and
--    chat-files were already private and are read through short-lived signed URLs.
--
-- 2. chat_members broadcasts the whole row (REPLICA IDENTITY FULL) so a realtime
--    DELETE carries the chat and user ids, not just the primary key. This is what
--    migration 20261210 asked for and production was still on the default ('d').

alter table public.chat_members replica identity full;

update storage.buckets
   set public = false
 where id in ('avatars', 'chat-media', 'resources')
   and public;
