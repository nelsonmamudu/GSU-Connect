// Presigned upload endpoint for public media, backed by Backblaze B2.
//
//   POST /api/media/presign
//   Authorization: Bearer <supabase access token>
//   body: { filename: string, contentType: string, bucket?: string, size: number }
//   200:  { uploadUrl, method: 'PUT', quarantineKey, uploadToken, contentType, expiresIn }
//
// The browser PUTs the bytes straight to B2 under the quarantine prefix with
// the returned URL, so no file data passes through Vercel. Write credentials
// stay server-side. Quarantine objects are never served by the media Worker:
// the browser must call /api/media/verify afterwards, which checks the real
// size and magic-number type, copies the object to a server-chosen public key
// and deletes the quarantine object.
//
// Only the public media buckets are signed here. `chat-files` and `id-cards`
// stay on Supabase Storage: those objects are private, read through short-lived
// signed URLs and RLS, and this B2 bucket is served publicly by the Worker.
//
// Client-supplied paths are ignored: presign builds both the quarantine key and
// the final public key on the server, and binds them to the caller's user id in
// a signed upload token.
//
// Production only. Signing uploads requires the B2 write credentials, which must
// not be usable from a preview build; see ../_lib/deploymentGuard.js. A preview
// deployment answers 503 instead of minting a live write URL.
import { randomUUID } from 'node:crypto';
import {
  blockedOutsideProduction,
  deploymentLabel,
  refuseOutsideProduction,
} from '../_lib/deploymentGuard.js';
import { applyCors } from '../_lib/cors.js';
import {
  ALLOWED_TYPES,
  BUCKET_LIMITS,
  isMediaBucket,
  signUploadToken,
  UPLOAD_TOKEN_TTL_SECONDS,
} from '../_lib/mediaPolicy.js';
import { verifyApproval, verifySession, readBody, sendJson } from '../_lib/session.js';
import { presignPut } from '../_lib/b2.js';

export { presignPut };

const DEFAULT_BUCKET = 'gsu-connect-media';
const DEFAULT_ENDPOINT = 'https://s3.us-west-004.backblazeb2.com';
const DEFAULT_REGION = 'us-west-004';
const DEFAULT_PUBLIC_BASE = 'https://media.gsuconnect.com';

const MAX_NAME_LENGTH = 120;
const MAX_SEGMENT_LENGTH = 80;
const UPLOAD_TTL_SECONDS = 300;
const CONTENT_TYPE_PATTERN = /^[\w.+-]+\/[\w.+-]+$/;

function envValue(name, fallback) {
  const value = (process.env[name] || '').trim();
  return value || fallback;
}

// One path segment: no separators, no traversal, no leading dot.
function sanitizeSegment(value) {
  return String(value || '')
    .trim()
    .replace(/[^\w.-]+/g, '_')
    .replace(/_{2,}/g, '_')
    .replace(/^[._-]+/, '')
    .slice(0, MAX_SEGMENT_LENGTH);
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  // CORS first: the installed app calls this route from its own WebView origin
  // (https://localhost), and a preflight must be answered before authentication.
  const cors = applyCors(req, res, { methods: 'POST, OPTIONS' });
  if (cors.preflight) {
    res.setHeader('Allow', 'POST, OPTIONS');
    return res.status(204).end();
  }
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, OPTIONS');
    return sendJson(res, 405, { error: 'Method not allowed' });
  }

  const session = await verifySession(req);
  if (!session.ok) {
    return sendJson(res, session.status, { error: session.error });
  }

  // Refuse before touching any credential, so a preview cannot sign even if the
  // write keys are still attached to it.
  if (blockedOutsideProduction()) {
    console.error(
      JSON.stringify({ stage: 'presign', reason: 'non_production_deployment', env: deploymentLabel() })
    );
    return refuseOutsideProduction((status, payload) => sendJson(res, status, payload));
  }

  const body = readBody(req);
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return sendJson(res, 400, { error: 'Invalid JSON body' });
  }

  const bucket = typeof body.bucket === 'string' && body.bucket.trim() ? body.bucket.trim() : 'chat-media';
  if (!isMediaBucket(bucket)) {
    return sendJson(res, 400, { error: 'Unsupported media bucket' });
  }

  const filename = typeof body.filename === 'string' ? body.filename.trim() : '';
  if (!filename || filename.length > MAX_NAME_LENGTH) {
    return sendJson(res, 400, { error: 'A filename is required' });
  }

  const size = body.size;
  if (!Number.isInteger(size) || size < 1) {
    return sendJson(res, 400, { error: 'A valid file size is required' });
  }
  if (size > BUCKET_LIMITS[bucket]) {
    return sendJson(res, 413, {
      error: `File exceeds the ${Math.round(BUCKET_LIMITS[bucket] / (1024 * 1024))} MB limit for this bucket`,
    });
  }

  // Signed verbatim: the upload must send exactly this value.
  const contentType = typeof body.contentType === 'string' ? body.contentType.trim() : '';
  if (!CONTENT_TYPE_PATTERN.test(contentType) || !ALLOWED_TYPES[bucket].has(contentType)) {
    return sendJson(res, 400, { error: 'Unsupported contentType for this bucket' });
  }

  const approval = await verifyApproval(session.auth, session.token);
  if (!approval.ok) {
    return sendJson(res, approval.status, { error: approval.error });
  }
  // Not approved: the profile photo in their own folder is the only thing
  // sign-up needs. Verification proofs never come through this route (they use
  // private Supabase Storage), so nothing else is allowed.
  if (!approval.approved && bucket !== 'avatars') {
    return sendJson(res, 403, { error: 'Your account is not approved for uploads yet' });
  }

  const owner = sanitizeSegment(session.userId);
  if (!owner) {
    return sendJson(res, 400, { error: 'Could not derive an object key' });
  }

  const accessKeyId = (process.env.B2_WRITE_ACCESS_KEY_ID || '').trim();
  const secretAccessKey = (process.env.B2_WRITE_SECRET_ACCESS_KEY || '').trim();
  if (!accessKeyId || !secretAccessKey) {
    return sendJson(res, 503, {
      error: 'Media uploads are temporarily disabled until storage is connected',
    });
  }

  const bucketName = envValue('B2_BUCKET_NAME', DEFAULT_BUCKET);
  const quarantineKey = `quarantine/${randomUUID()}`;
  const finalBase = `${bucket}/${owner}/${randomUUID()}`;
  const tokenSecret = (process.env.MEDIA_UPLOAD_TOKEN_SECRET || '').trim() || secretAccessKey;
  const uploadToken = signUploadToken(
    {
      v: 1,
      uid: session.userId,
      bucket,
      qkey: quarantineKey,
      fkey: finalBase,
      ctype: contentType,
      size,
      exp: Math.floor(Date.now() / 1000) + UPLOAD_TOKEN_TTL_SECONDS,
    },
    tokenSecret
  );

  try {
    const uploadUrl = presignPut({
      endpoint: envValue('B2_ENDPOINT', DEFAULT_ENDPOINT),
      region: envValue('B2_REGION', DEFAULT_REGION),
      accessKeyId,
      secretAccessKey,
      bucket: bucketName,
      key: quarantineKey,
      contentType,
      expiresIn: UPLOAD_TTL_SECONDS,
      now: new Date(),
    });

    return sendJson(res, 200, {
      uploadUrl,
      method: 'PUT',
      quarantineKey,
      uploadToken,
      contentType,
      expiresIn: UPLOAD_TTL_SECONDS,
    });
  } catch (error) {
    // Report the failure stage only: no keys, signatures or bucket names.
    console.error(
      JSON.stringify({
        stage: 'presign',
        code: typeof error?.name === 'string' ? error.name : 'unknown',
      })
    );
    return sendJson(res, 502, { error: 'Unable to sign upload' });
  }
}
