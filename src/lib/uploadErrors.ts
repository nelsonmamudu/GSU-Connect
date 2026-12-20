// Upload failures that carry safe, user-facing copy.
//
// `friendlyEntryError` (utils/entryErrors.ts) deliberately drops any message it
// does not recognise and substitutes the caller's fallback. On the media upload
// path that turned every distinct failure — a 401 from presign, a 403 from the
// bucket, a CORS preflight that never reached Backblaze — into the same
// "Failed to upload profile picture." line, which is why a missing B2 CORS rule
// was indistinguishable from an expired session.
//
// These messages state what the person can act on and never echo server detail:
// no keys, no bucket names, no upstream XML. They are added to the allowlist in
// utils/entryErrors.ts so the specific copy survives.

/** The presign call was rejected because the session is missing or expired. */
export const UPLOAD_SESSION_EXPIRED =
  'Your session expired. Sign in again to upload this file.';

/** The presign call reached the server but it could not issue an upload link. */
export const UPLOAD_NOT_CONFIGURED =
  'Media uploads are temporarily disabled until storage is connected';

/**
 * The browser put the file straight to storage and storage refused it. In
 * practice this is a signature or bucket-permission problem, not something the
 * person can retry away, so don't invite a pointless retry loop.
 */
export const UPLOAD_REJECTED_BY_STORAGE =
  'Storage rejected the upload. Please try again, and contact support if it keeps failing.';

/**
 * The request never completed: offline, DNS, blocked by a CORS preflight, or
 * aborted. fetch() rejects rather than returning a status in exactly this case,
 * so it is the one signal that separates "never left the browser" from
 * "storage said no".
 */
export const UPLOAD_NETWORK_BLOCKED =
  'The upload could not reach storage. Check your connection and try again.';

/** The endpoint answered with something that is not a usable upload link. */
export const UPLOAD_BAD_RESPONSE =
  'Uploads are not available right now. Please try again later.';

/** The file is larger than the server-side limit for its bucket. */
export const UPLOAD_TOO_LARGE =
  'This file is larger than the limit for this upload.';

/** The real file bytes do not match a type allowed for this bucket. */
export const UPLOAD_UNSUPPORTED_TYPE =
  'This file type is not allowed here.';

export class UploadError extends Error {
  constructor(
    message: string,
    /** Presign HTTP status, when the failure happened before the PUT. */
    readonly presignStatus?: number
  ) {
    super(message);
    this.name = 'UploadError';
  }
}
