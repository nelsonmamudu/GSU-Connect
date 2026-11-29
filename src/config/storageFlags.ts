/**
 * Storage hardening switches (build spec phase 0, step 7).
 *
 * These are all OFF by default. Each one changes how the app addresses stored
 * media, so it must be flipped in staging and checked before production, and the
 * flip is reversible without a deploy:
 *
 *   VITE_PRIVATE_CAMPUS_MEDIA=1
 *     Status photos and moment videos are uploaded to the private `chat-files`
 *     bucket instead of the public `chat-media` bucket, and are rendered through
 *     short-lived signed URLs. Notice attachments use their own Supabase bucket.
 *
 *     Why: `chat-media` is a public bucket. Every object in it is readable by
 *     anyone with the URL, with no session and no expiry, and nothing ever
 *     deletes the ones whose status or moment has expired. As things stand the
 *     app's own retention rules (24-hour statuses, 24-hour moments) do not
 *     reach the bytes. Moving these objects behind signing makes a leaked URL
 *     expire in two minutes and makes retention enforceable.
 *
 *     Requires (verified in staging first):
 *       - `chat-files` already accepts every MIME type these uploads use
 *         (images, video, audio, pdf, office documents) and is private;
 *       - read access: `chat-files` policies key on the chat id in the first
 *         path segment, so objects written under a uid folder are readable by
 *         their owner only. Broadcast content needs a read policy for approved
 *         accounts before this flag can be switched on.
 *
 *     Leave OFF until that policy exists, or status photos and moments stop
 *     rendering for everyone but their author.
 *
 * The flag is read once at module load; switching it requires a new build.
 */

function envFlag(raw: string | undefined): boolean {
  const value = (raw || '').trim().toLowerCase();
  return value === '1' || value === 'true' || value === 'yes';
}

/** Route campus broadcast media to the private bucket and sign the reads. */
export const PRIVATE_CAMPUS_MEDIA = envFlag(
  import.meta.env?.VITE_PRIVATE_CAMPUS_MEDIA as string | undefined
);
