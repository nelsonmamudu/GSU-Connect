// Presigned upload endpoint for public media, backed by Backblaze B2.
//
//   POST /api/media/presign
//   Authorization: Bearer <supabase access token>
//   body: { filename: string, contentType: string, bucket?: string, path?: string }
//   200:  { uploadUrl, method: 'PUT', key, publicUrl, contentType, expiresIn }
//
// The browser PUTs the bytes straight to B2 with the returned URL, so no file
// data passes through Vercel. Write credentials stay server-side; the bucket is
// read publicly through the media Worker at MEDIA_PUBLIC_BASE_URL.
//
// Only the public media buckets are signed here. `chat-files` and `id-cards`
// stay on Supabase Storage: those objects are private, read through short-lived
// signed URLs and RLS, and this B2 bucket is served publicly by the Worker.
//
// Two rules decide what a caller may sign:
//   * Ownership. The first path segment of the object key is always the
//     caller's own user id. A path that names somebody else's folder is moved
//     under the caller's folder, so no account can overwrite another account's
//     avatar, chat media or resource file.
//   * Approval. `is_approved()` is asked of the database with the caller's own
//     token (the same check every RLS policy uses). A pending, rejected,
//     suspended or expired account may only write to its own `avatars/` folder,
//     which is all sign-up needs; every other bucket is refused.
//
// Production only. Signing uploads requires the B2 write credentials, which must
// not be usable from a preview build; see ../_lib/deploymentGuard.js. A preview
// deployment answers 503 instead of minting a live write URL.
//
// Signing is done with node:crypto instead of @aws-sdk/s3-request-presigner so
// the deployed function stays dependency-free. The signature format matches the
// SDK output for the same inputs (same algorithm, signed headers and payload
// hash), which the test suite compares byte for byte.
import { createHash, createHmac, randomUUID } from 'node:crypto';
import {
  blockedOutsideProduction,
  deploymentLabel,
  refuseOutsideProduction,
} from '../_lib/deploymentGuard.js';
import { applyCors } from '../_lib/cors.js';

const ALGORITHM = 'AWS4-HMAC-SHA256';
const UNSIGNED_PAYLOAD = 'UNSIGNED-PAYLOAD';
const SERVICE = 's3';

const DEFAULT_BUCKET = 'gsu-connect-media';
const DEFAULT_ENDPOINT = 'https://s3.us-west-004.backblazeb2.com';
const DEFAULT_REGION = 'us-west-004';
const DEFAULT_PUBLIC_BASE = 'https://media.gsuconnect.com';

const MEDIA_BUCKETS = new Set(['avatars', 'chat-media', 'resources']);
// The signed Content-Type is constrained here; direct-to-B2 PUTs still need an
// enforcing ingestion layer for byte size and content signature validation.
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MEDIA_TYPES = [...IMAGE_TYPES, 'audio/mpeg', 'audio/mp4', 'audio/aac', 'audio/ogg', 'audio/webm', 'audio/wav', 'audio/x-m4a', 'application/pdf', 'video/mp4', 'video/webm', 'video/quicktime', 'video/ogg'];
const DOCUMENT_TYPES = ['application/pdf', 'text/plain', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation', 'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/zip', 'application/x-zip-compressed'];
const ALLOWED_TYPES = { avatars: new Set(IMAGE_TYPES), 'chat-media': new Set(MEDIA_TYPES), resources: new Set([...IMAGE_TYPES, ...DOCUMENT_TYPES]) };
const MAX_NAME_LENGTH = 120;
const MAX_PATH_LENGTH = 300;
const MAX_SEGMENTS = 6;
const MAX_SEGMENT_LENGTH = 80;
const UPLOAD_TTL_SECONDS = 300;
const CONTENT_TYPE_PATTERN = /^[\w.+-]+\/[\w.+-]+$/;

function envValue(name, fallback) {
  const value = (process.env[name] || '').trim();
  return value || fallback;
}

function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

function readBody(req) {
  const raw = req.body;
  if (!raw) return {};
  if (typeof raw === 'object' && !Buffer.isBuffer(raw)) return raw;
  try {
    return JSON.parse(Buffer.isBuffer(raw) ? raw.toString('utf8') : String(raw));
  } catch {
    return null;
  }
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

/**
 * Builds the object key, with the caller's user id as the first segment.
 *
 * A caller-supplied path is sanitised segment by segment and then forced under
 * the caller's own folder: if the first segment is not their user id it is
 * pushed in front. That keeps a path like `someone-else/avatar.jpg` from ever
 * signing a URL that could replace another account's file, without breaking a
 * path that has no folder of its own.
 */
function resolveKey(bucket, path, filename, userId) {
  const owner = sanitizeSegment(userId);
  if (!owner) return null;

  let segments;
  if (typeof path === 'string' && path.trim()) {
    segments = path
      .split('/')
      .map(sanitizeSegment)
      .filter(Boolean);
    if (segments.length === 0) return null;
  } else {
    const safeName = sanitizeSegment(filename);
    if (!safeName) return null;
    segments = [`${randomUUID()}-${safeName}`];
  }

  if (segments[0] !== owner) segments.unshift(owner);
  return `${bucket}/${segments.slice(0, MAX_SEGMENTS).join('/')}`;
}

/**
 * The project `url` and `anonKey` must always come from the same pair.
 *
 * Two Supabase projects are configured on this deployment: the one the browser
 * app signs users into (`VITE_*`, baked into the bundle) and a second one the
 * Vercel Supabase integration provisions server-side as `SUPABASE_URL` /
 * `SUPABASE_ANON_KEY`. Mixing names across those pairs validated real users'
 * tokens against the wrong project, so every upload came back 401. The `VITE_*`
 * pair wins because that is where the browser's sessions are minted; the
 * unprefixed pair is only a fallback for deployments without the `VITE_` vars.
 */
function resolveAuthConfig() {
  const pairs = [
    ['VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY'],
    ['SUPABASE_URL', 'SUPABASE_ANON_KEY'],
  ];
  for (const [urlName, keyName] of pairs) {
    const url = (process.env[urlName] || '').trim().replace(/\/+$/, '');
    const anonKey = (process.env[keyName] || '').trim();
    if (url && anonKey) return { supabaseUrl: url, anonKey, names: `${urlName}/${keyName}` };
  }
  return { supabaseUrl: '', anonKey: '', names: null };
}

const projectRefOf = (url) => {
  try {
    return /^([a-z0-9-]+)\.supabase\.co$/.exec(new URL(url).hostname)?.[1] ?? null;
  } catch {
    return null;
  }
};

// Diagnostic only: an unverified claim is not evidence of anything, but a `ref`
// that disagrees with the URL it is paired with means the environment is wrong.
function anonKeyRef(anonKey) {
  const payload = /^[A-Za-z0-9_-]+\.([A-Za-z0-9_-]+)\.[A-Za-z0-9_-]+$/.exec(anonKey)?.[1];
  if (!payload) return null;
  try {
    const claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return typeof claims?.ref === 'string' ? claims.ref : null;
  } catch {
    return null;
  }
}

/**
 * Requires a signed-in user. Without this, the public endpoint would let anyone
 * on the internet write objects into the bucket that the CDN then serves.
 */
async function verifySession(req) {
  const { supabaseUrl, anonKey, names } = resolveAuthConfig();
  if (!supabaseUrl || !anonKey) return { ok: false, status: 503, error: 'Uploads are not configured' };

  // A key minted for another project can never validate this project's users.
  // Reporting it as an expired session would hide a deployment mistake behind a
  // message that tells the user to do something they cannot do.
  const urlRef = projectRefOf(supabaseUrl);
  const keyRef = anonKeyRef(anonKey);
  if (urlRef && keyRef && urlRef !== keyRef) {
    console.error(JSON.stringify({ stage: 'verify-session', reason: 'config_mismatch', pair: names, project: urlRef }));
    return { ok: false, status: 503, error: 'Uploads are not configured' };
  }

  const header = req.headers?.authorization || req.headers?.Authorization || '';
  const token = /^Bearer\s+(.+)$/i.exec(String(header))?.[1]?.trim();
  if (!token) return { ok: false, status: 401, error: 'Sign in to upload files' };

  try {
    const response = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: { apikey: anonKey, Authorization: `Bearer ${token}` },
    });
    if (!response.ok) {
      // Which project rejected the token, and its code: enough to spot a
      // config pointing at the wrong project without logging the token, the
      // anon key or any upstream message.
      console.error(
        JSON.stringify({
          stage: 'verify-session',
          project: supabaseUrl.replace(/^https?:\/\//, '').split('.')[0],
          status: response.status,
        })
      );
      return { ok: false, status: 401, error: 'Sign in to upload files' };
    }
    const user = await response.json().catch(() => null);
    if (!user || typeof user.id !== 'string') {
      return { ok: false, status: 401, error: 'Sign in to upload files' };
    }
    return { ok: true, userId: user.id, token, auth: { supabaseUrl, anonKey } };
  } catch {
    return { ok: false, status: 503, error: 'Could not verify your session' };
  }
}

/**
 * Whether this account may upload at all.
 *
 * Asked of the database rather than inferred here, because `is_approved()` is
 * the same function every RLS policy relies on: it knows about pending,
 * rejected, suspended and expired-session accounts. The call carries the
 * caller's own token so the database answers for that user, and a failure to
 * answer is treated as "no" — signing without knowing the answer would defeat
 * the check.
 */
async function verifyApproval(auth, token) {
  try {
    const response = await fetch(`${auth.supabaseUrl}/rest/v1/rpc/is_approved`, {
      method: 'POST',
      headers: {
        apikey: auth.anonKey,
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: '{}',
    });
    if (!response.ok) {
      console.error(JSON.stringify({ stage: 'verify-approval', status: response.status }));
      return { ok: false, status: 503, error: 'Could not verify your account' };
    }
    return { ok: true, approved: (await response.json()) === true };
  } catch {
    return { ok: false, status: 503, error: 'Could not verify your account' };
  }
}

// --- AWS Signature v4 presigning -------------------------------------------

function hmac(key, value) {
  return createHmac('sha256', key).update(value, 'utf8').digest();
}

function sha256Hex(value) {
  return createHash('sha256').update(value, 'utf8').digest('hex');
}

// RFC 3986: everything except unreserved characters is percent-encoded.
function uriEncode(value, encodeSlash = true) {
  let out = '';
  for (const char of String(value)) {
    if (/[A-Za-z0-9\-._~]/.test(char)) out += char;
    else if (char === '/' && !encodeSlash) out += '/';
    else out += [...Buffer.from(char, 'utf8')]
      .map((byte) => `%${byte.toString(16).toUpperCase().padStart(2, '0')}`)
      .join('');
  }
  return out;
}

function amzDate(now) {
  return now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

/**
 * Builds a presigned PUT URL. The content type is a signed header, so B2 stores
 * the type that was signed and the upload must send exactly that value.
 */
export function presignPut({ endpoint, region, accessKeyId, secretAccessKey, bucket, key, contentType, expiresIn, now }) {
  const url = new URL(endpoint);
  const host = url.host;
  const canonicalUri = `/${uriEncode(`${bucket}/${key}`, false)}`;
  const date = amzDate(now);
  const dateStamp = date.slice(0, 8);
  const credentialScope = `${dateStamp}/${region}/${SERVICE}/aws4_request`;
  const signedHeaders = 'content-type;host';

  const query = [
    ['X-Amz-Algorithm', ALGORITHM],
    ['X-Amz-Content-Sha256', UNSIGNED_PAYLOAD],
    ['X-Amz-Credential', `${accessKeyId}/${credentialScope}`],
    ['X-Amz-Date', date],
    ['X-Amz-Expires', String(expiresIn)],
    ['X-Amz-SignedHeaders', signedHeaders],
    // Matches the AWS SDK's presigner; ignored by S3/B2 but part of the signature.
    ['x-id', 'PutObject'],
  ]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([name, value]) => `${uriEncode(name)}=${uriEncode(value)}`)
    .join('&');

  const canonicalRequest = [
    'PUT',
    canonicalUri,
    query,
    `content-type:${contentType}\nhost:${host}\n`,
    signedHeaders,
    UNSIGNED_PAYLOAD,
  ].join('\n');

  const stringToSign = [
    ALGORITHM,
    date,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join('\n');

  const signingKey = [dateStamp, region, SERVICE, 'aws4_request'].reduce(
    (key, value) => hmac(key, value),
    Buffer.from(`AWS4${secretAccessKey}`, 'utf8')
  );

  const signature = createHmac('sha256', signingKey).update(stringToSign, 'utf8').digest('hex');

  return `${url.protocol}//${host}${canonicalUri}?${query}&X-Amz-Signature=${signature}`;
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
    // The route's sendJson takes (res, status, payload); the guard does not
    // know about res, so adapt it here.
    return refuseOutsideProduction((status, payload) => sendJson(res, status, payload));
  }

  const body = readBody(req);
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return sendJson(res, 400, { error: 'Invalid JSON body' });
  }

  const bucket = typeof body.bucket === 'string' && body.bucket.trim() ? body.bucket.trim() : 'chat-media';
  if (!MEDIA_BUCKETS.has(bucket)) {
    return sendJson(res, 400, { error: 'Unsupported media bucket' });
  }

  const filename = typeof body.filename === 'string' ? body.filename.trim() : '';
  if (!filename || filename.length > MAX_NAME_LENGTH) {
    return sendJson(res, 400, { error: 'A filename is required' });
  }
  if (typeof body.path === 'string' && body.path.length > MAX_PATH_LENGTH) {
    return sendJson(res, 400, { error: 'Path is too long' });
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

  const key = resolveKey(bucket, body.path, filename, session.userId);
  if (!key) {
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
  const publicBase = envValue('MEDIA_PUBLIC_BASE_URL', DEFAULT_PUBLIC_BASE).replace(/\/+$/, '');

  try {
    const uploadUrl = presignPut({
      endpoint: envValue('B2_ENDPOINT', DEFAULT_ENDPOINT),
      region: envValue('B2_REGION', DEFAULT_REGION),
      accessKeyId,
      secretAccessKey,
      bucket: bucketName,
      key,
      contentType,
      expiresIn: UPLOAD_TTL_SECONDS,
      now: new Date(),
    });

    return sendJson(res, 200, {
      uploadUrl,
      method: 'PUT',
      key,
      publicUrl: `${publicBase}/${key.split('/').map(encodeURIComponent).join('/')}`,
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
