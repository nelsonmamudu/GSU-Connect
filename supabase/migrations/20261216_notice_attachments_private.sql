-- Notice attachments become private, like every other Supabase Storage bucket.
--
-- 20261124_storage_realtime_closers.sql claimed every legacy bucket was private
-- but only named avatars, chat-media and resources. notice-attachments was left
-- public because the app built a public URL for it. That read path is now
-- signed: uploadNoticeAttachment() stores the object path and
-- noticeAttachmentUrlForDisplay() returns a short-lived link.
--
-- Rows written before this change still hold a public URL. The display helper
-- extracts the object path from it, so those keep working after the bucket
-- stops serving public reads. The policies from
-- 20261126171037_notice_scope_and_storage_fixes.sql already gate reads to
-- approved accounts and uploads to the owner's folder, which is what signing
-- needs.

update storage.buckets
   set public = false
 where id = 'notice-attachments'
   and public;
