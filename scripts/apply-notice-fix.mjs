// Applies the notice-attachment fix (private bucket + signed reads) to a clean
// checkout of main. Exists because the commit made in the coding session could
// not be pushed from there: the environment had no git credentials, and the
// files it touches are too large to write through the file API. The change is
// described as exact replacements so it can be reviewed as a diff, and every
// replacement must match exactly once or the run fails.
import { readFileSync, writeFileSync } from 'node:fs';

function replaceOnce(file, find, replacement) {
  const source = readFileSync(file, 'utf8');
  const parts = source.split(find);
  if (parts.length !== 2) {
    throw new Error(
      `${file}: expected exactly one match for ${JSON.stringify(find.slice(0, 60))}, found ${parts.length - 1}`
    );
  }
  writeFileSync(file, parts[0] + replacement + parts[1]);
}

const service = 'src/services/supabaseService.ts';
const view = 'src/components/AnnouncementsView.tsx';

// 1. signPrivateObject may sign notice attachments.
replaceOnce(
  service,
  "  bucket: 'chat-files' | 'id-cards', storagePath: string",
  "  bucket: 'chat-files' | 'id-cards' | 'notice-attachments', storagePath: string"
);

// 2. A display helper for notice attachments, next to the campus-media one.
replaceOnce(
  service,
  'export async function campusMediaUrlForDisplay(',
  `/**
 * Notice attachments are private. A row may hold an object path (new rows) or
 * a legacy public URL (rows written before the bucket was closed), and both
 * resolve to a short-lived signed link. A link on another host, such as the B2
 * media domain, is returned unchanged.
 */
export async function noticeAttachmentUrlForDisplay(
  stored: string | null | undefined
): Promise<string> {
  const value = (stored || '').trim();
  if (!value) return '';
  if (value.startsWith('data:')) return value;
  const objectPath = /^https?:\\/\\//i.test(value)
    ? extractPublicUrlObjectPath(value, 'notice-attachments')
    : value;
  if (!objectPath) return value;
  try {
    return await signPrivateObject('notice-attachments', objectPath);
  } catch (err) {
    console.warn(
      'Notice attachment signing failed:',
      err instanceof Error ? err.message : err
    );
    return '';
  }
}

export async function campusMediaUrlForDisplay(`
);

// 3. The row stores the object path, because the bucket is private.
replaceOnce(
  service,
  `  await uploadToStorageBucket('notice-attachments', path, file, file.type || undefined);
  return {
    url: getPublicStorageUrl('notice-attachments', path),`,
  `  await uploadToStorageBucket('notice-attachments', path, file, file.type || undefined);
  // The bucket is private, so the row stores the object path. Readers get a
  // short-lived signed link from noticeAttachmentUrlForDisplay().
  return {
    url: path,`
);

// 4. The view imports the notice helper.
replaceOnce(
  view,
  '  reviewAnnouncement,\n  uploadNoticeAttachment,',
  '  reviewAnnouncement,\n  noticeAttachmentUrlForDisplay,\n  uploadNoticeAttachment,'
);

// 5. The list signs notice attachments with it, not campus media.
replaceOnce(
  view,
  '[a.id, await campusMediaUrlForDisplay(a.mediaUrl)]',
  '[a.id, await noticeAttachmentUrlForDisplay(a.mediaUrl)]'
);

// 6. The composer preview needs its own signed link.
replaceOnce(
  view,
  "  const [attachment, setAttachment] = useState<{ url: string; type: 'image' | 'pdf' } | null>(null);\n",
  "  const [attachment, setAttachment] = useState<{ url: string; type: 'image' | 'pdf' } | null>(null);\n" +
    '  // The stored value is an object path in a private bucket; the preview needs\n' +
    '  // a signed link of its own.\n' +
    '  const [attachmentPreview, setAttachmentPreview] = useState<string | null>(null);\n'
);

replaceOnce(
  view,
  '      setAttachment(uploaded);\n',
  '      setAttachment(uploaded);\n' +
    '      setAttachmentPreview(await noticeAttachmentUrlForDisplay(uploaded.url));\n'
);

replaceOnce(
  view,
  '                        src={attachment.url}',
  "                        src={attachmentPreview || ''}"
);

replaceOnce(
  view,
  '                        setAttachment(null);\n',
  '                        setAttachment(null);\n' +
    '                        setAttachmentPreview(null);\n'
);

// 7. The bucket itself becomes private.
writeFileSync(
  'supabase/migrations/20261216_notice_attachments_private.sql',
  `-- Notice attachments become private, like every other Supabase Storage bucket.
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
`
);

console.log('Applied the notice-attachment fix.');
