// Direct-to-Backblaze-B2 upload tickets — POST /api/media/presign
//
// Contract:
//   POST /api/media/presign
//   Authorization: Bearer <Supabase access token>
//   body: { purpose: 'avatar' | 'chat' | 'resource' | 'campus' | 'proof',
//           contentType: string, size: number, filename?: string }
//   200: { uploadUrl, fileUrl, key, method, headers, expiresAt }
//
// The bucket stays Private. This handler never uploads bytes: it verifies the
// caller with Supabase Auth, decides the object key itself (never trusting a
// client-supplied path), and returns a short-lived presigned PUT URL. The
// browser then PUTs the file straight to B2, so no file data passes through
// Vercel.
//
// Object keys keep the same top-level prefixes as the Supabase Storage buckets
// they replace (avatars/, chat-files/, chat-media/, resources/) so the read
// side and the existing cleanup job can be pointed at B2 without re-mapping
// rows. Verification proofs are different: they must never be readable through
// the public media host, so they live under private/ and the Cloudflare Worker
// refuses to serve that prefix.
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { createClient } from '@supabase/supabase-js';
import { randomUUID } from 'node:crypto';

/** How long a browser has to start (and finish) the PUT. */
const UPLOAD_URL_TTL_SECONDS = 300;

/**
 * Upload classes. `bucket` is the B2 key prefix, `maxBytes` mirrors the limits
 * the app already enforces client-side (src/types.ts) so the server is the
 * authority rather than the UI.
 */
const PURPOSES = {
  avatar: { bucket: 'avatars', maxBytes: 2 * 1024 * 1024, types: ['image/jpeg', 'image/png', 'image/webp'] },
  chat: {
    bucket: 'chat-files',
    maxBytes: 5 * 1024 * 1024,
    types: [
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/gif',
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'text/plain',
      'audio/webm',
      'audio/ogg',
      'audio/mp4',
      'audio/mpeg',
    ],
  },
  resource: {
    bucket: 'resources',
    maxBytes: 10 * 1024 * 1024,
    types: [
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/gif',
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'text/plain',
    ],
  },
  campus: {
    bucket: 'chat-media',
    maxBytes: 60 * 1024 * 1024,
    types: ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm', 'video/quicktime'],
  },
  // Entry/verification evidence. Private prefix, never served by the Worker.
  proof: {
    bucket: 'private/id-cards',
    maxBytes: 3 * 1024 * 1024,
    types: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
    private: true,
  },
};

const EXTENSIONS = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'application/pdf': 'pdf',
  'application/msword': 'doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/vnd.ms-powerpoint': 'ppt',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'pptx',
  'text/plain': 'txt',
  'audio/webm': 'webm',
  'audio/ogg': 'ogg',
  'audio/mp4': 'm4a',
  'audio/mpeg': 'mp3',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/quicktime': 'mov',
};

/** Profile states allowed to write media, per purpose. */
const ALLOWED_STATUS = {
  default: ['approved'],
  // Pending/rejected applicants must still be able to attach evidence.
  proof: ['pending', 'rejected', 'approved'],
};

function env(name, fallbacks = []) {
  for (const key of [name, ...fallbacks]) {
    const value = process.env[key];
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return '';
}

function stripTrailingSlash(url) {
  return url.replace(/\/+$/, '');
}

function mediaBaseUrl() {
  return stripTrailingSlash(env('B2_PUBLIC_BASE_URL', ['VITE_MEDIA_BASE_URL']));
}

function s3Client() {
  const endpoint = env('B2_ENDPOINT');
  const region = env('B2_REGION', ['AWS_REGION']);
  const accessKeyId = env('B2_KEY_ID');
  const secretAccessKey = env('B2_APPLICATION_KEY');
  if (!endpoint || !region || !accessKeyId || !secretAccessKey) return null;

  return new S3Client({
    endpoint,
    region,
    forcePathStyle: true, // s3.us-west-004.backblazeb2.com/<bucket>/<key>
    credentials: { accessKeyId, secretAccessKey },
    // B2's S3 layer does not implement the SDK's default flexible checksums.
    // Leaving them on adds x-amz-checksum-crc32 to the signed URL, which B2
    // rejects (and which browsers cannot compute for a streamed body).
    requestChecksumCalculation: 'WHEN_REQUIRED',
    responseChecksumValidation: 'WHEN_REQUIRED',
  });
}

function supabaseAuthClient() {
  const url = env('VITE_SUPABASE_URL', ['SUPABASE_URL']);
  const anonKey = env('VITE_SUPABASE_ANON_KEY', ['SUPABASE_ANON_KEY', 'SUPABASE_PUBLISHABLE_KEY']);
  if (!url || !anonKey) return null;
  return createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

/**
 * Reads the caller's profile status. Uses the service key when the deployment
 * already has it (it is required by the proof-cleanup cron); otherwise falls
 * back to a user-scoped client, where RLS returns at most the caller's own row.
 */
async function readAccountStatus(uid, accessToken) {
  const url = env('VITE_SUPABASE_URL', ['SUPABASE_URL']);
  const serviceKey = env('SUPABASE_SERVICE_ROLE_KEY', ['GSU_SUPABASE_SECRET_KEY']);
  const anonKey = env('VITE_SUPABASE_ANON_KEY', ['SUPABASE_ANON_KEY', 'SUPABASE_PUBLISHABLE_KEY']);
  if (!url) return { status: null, error: 'not_configured' };

  const client = serviceKey
    ? createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } })
    : anonKey
      ? createClient(url, anonKey, {
          auth: { persistSession: false, autoRefreshToken: false },
          global: { headers: { Authorization: `Bearer ${accessToken}` } },
        })
      : null;
  if (!client) return { status: null, error: 'not_configured' };

  const { data, error } = await client.from('profiles').select('status').eq('id', uid).maybeSingle();
  if (error) return { status: null, error: 'lookup_failed' };
  return { status: typeof data?.status === 'string' ? data.status : null, error: null };
}

/** Content type may carry parameters (`image/jpeg; charset=...`); keep the base. */
function normalizeContentType(raw) {
  if (typeof raw !== 'string') return '';
  return raw.split(';')[0].trim().toLowerCase();
}

function json(res, status, body) {
  res.status(status).json(body);
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return json(res, 405, { error: 'Method not allowed' });
  }

  // 1. Authentication — a valid, unexpired Supabase access token is required.
  const auth = req.headers.authorization || '';
  const token = /^Bearer\s+(.+)$/i.exec(auth)?.[1]?.trim();
  if (!token) return json(res, 401, { error: 'Sign in to upload files.' });

  const authClient = supabaseAuthClient();
  if (!authClient) return json(res, 500, { error: 'Server not configured' });
  if (!s3Client()) return json(res, 500, { error: 'Server not configured' });

  const { data: userData, error: userError } = await authClient.auth.getUser(token);
  const uid = userData?.user?.id;
  if (userError || !uid) return json(res, 401, { error: 'Your session expired. Sign in again.' });

  // 2. Request shape. The Key is always derived server-side.
  const body = typeof req.body === 'string' ? safeJsonParse(req.body) : (req.body || {});
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return json(res, 400, { error: 'Invalid request body.' });
  }

  const purpose = typeof body.purpose === 'string' ? body.purpose.trim() : '';
  const rule = PURPOSES[purpose];
  if (!rule) return json(res, 400, { error: 'Unsupported upload purpose.' });

  const contentType = normalizeContentType(body.contentType);
  if (!rule.types.includes(contentType)) {
    return json(res, 415, { error: `Files of type ${contentType || 'unknown'} are not allowed here.` });
  }

  const size = Number(body.size);
  if (!Number.isFinite(size) || size < 1) return json(res, 400, { error: 'File is empty.' });
  if (size > rule.maxBytes) {
    return json(res, 413, { error: `File exceeds the ${Math.round(rule.maxBytes / (1024 * 1024))} MB limit.` });
  }

  // 3. Authorization — the account must be in a state that may write this class
  //    of object. An unreadable status is treated as unverified, and unverified
  //    accounts may only upload entry evidence.
  const allowed = ALLOWED_STATUS[purpose] || ALLOWED_STATUS.default;
  const account = await readAccountStatus(uid, token);
  if (!account.status) {
    if (purpose !== 'proof') {
      return json(res, 403, { error: 'We could not verify your account. Try signing in again.' });
    }
  } else if (!allowed.includes(account.status)) {
    return json(res, 403, { error: 'Your account cannot upload files yet.' });
  }

  // 4. Mint the ticket.
  const key = `${rule.bucket}/${uid}/${randomUUID()}.${EXTENSIONS[contentType] || 'bin'}`;
  const bucket = env('B2_BUCKET_NAME');

  const signContentLength = env('B2_SIGN_CONTENT_LENGTH').toLowerCase() === 'true';

  let uploadUrl;
  try {
    uploadUrl = await getSignedUrl(
      s3Client(),
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        ContentType: contentType,
        // Optional hard byte ceiling: B2 rejects a PUT whose Content-Length
        // differs from the signed value. Off by default because a browser that
        // streams a Blob body without sending Content-Length would then fail;
        // turn it on once the client is verified to set the header.
        ...(signContentLength ? { ContentLength: Math.round(size) } : {}),
      }),
      {
        expiresIn: UPLOAD_URL_TTL_SECONDS,
        // Signing content-type makes the declared type binding: B2 answers 403
        // if the browser PUTs a different Content-Type than the one issued.
        signableHeaders: new Set(['content-type']),
      }
    );
  } catch {
    return json(res, 503, { error: 'Could not prepare the upload. Try again.' });
  }

  const base = mediaBaseUrl();
  const fileUrl = rule.private || !base ? null : `${base}/${key.split('/').map(encodeURIComponent).join('/')}`;

  return json(res, 200, {
    uploadUrl,
    fileUrl,
    key,
    method: 'PUT',
    // The browser must send exactly these headers with the body.
    headers: { 'Content-Type': contentType },
    expiresAt: new Date(Date.now() + UPLOAD_URL_TTL_SECONDS * 1000).toISOString(),
  });
}

function safeJsonParse(raw) {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}
