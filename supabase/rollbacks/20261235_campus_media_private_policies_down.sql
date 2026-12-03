-- Rollback: remove the campus media policies from the private bucket.
--
-- Run this only together with turning VITE_PRIVATE_CAMPUS_MEDIA back off.
-- Removing these while the switch is on leaves status photos and moments
-- unreadable and unuploadable, so the switch goes first.

drop policy if exists "approved campus media read" on storage.objects;
drop policy if exists "upload own campus media" on storage.objects;
drop policy if exists "delete own campus media" on storage.objects;
