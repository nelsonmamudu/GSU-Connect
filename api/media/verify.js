// Verifies a quarantined upload and promotes it to the public media namespace.
//
//   POST /api/media/verify
//   Authorization: Bearer <supabase access token>
//   body: { uploadToken: string }
//   200:  { key, publicUrl, contentType, size }
//
// The signed upload token comes from /api/media/presign and binds the
// quarantine key, bucket and server-chosen final key to the uploader's user id.
// Verify checks the real object size with HEAD and reads only the first bytes
// for magic-number type detection, then copies the object to its final key with
// the detected Content-Type and extension, checks the copy the same way, and
// deletes the quarantine object. The copy is what gets served: the quarantine
// object can still be replaced with the presigned PUT URL while this runs.
//
// Retry-safe: if the quarantine object is already gone and a final object
// passes, verify succeeds; after a partial failure it repeats the checks. A
// final object that passes is never overwritten.
import { blockedOutsideProduction, deploymentLabel, refuseOutsideProduction } from '../_lib/deploymentGuard.js';
import { applyCors } from '../_lib/cors.js';
import {
  ALLOWED_TYPES,
  BUCKET_LIMITS,
  detectMediaType,
  extensionForType,
  extensionsForBucket,
  isMediaBucket,
  verifyUploadToken,
} from '../_lib/mediaPolicy.js';
import { readBody, sendJson, verifyApproval, verifySession } from '../_lib/session.js';
import { objectUrl, sha256Hex, signAwsRequest, uriEncode } from '../_lib/b2.js';

const DEFAULT_BUCKET = 'gsu-connect-media';
const DEFAULT_ENDPOINT = 'https://s3.us-west-004.backblazeb2.com';
const DEFAULT_REGION = 'us-west-004';
const DEFAULT_PUBLIC_BASE = 'https://media.gsuconnect.com';
const PREFIX_BYTES = 4096;
const UNSUPPORTED = { status: 415, error: 'Unsupported file type for this bucket' };

function envValue(name, fallback) {
  const value = (process.env[name] || '').trim();
  return value || fallback;
}

function publicUrlFor(publicBase, key) {
  return `${publicBase}/${key.split('/').map(encodeURIComponent).join('/')}`;
}

function resolveB2Config() {
  const accessKeyId = (process.env.B2_WRITE_ACCESS_KEY_ID || '').trim();
  const secretAccessKey = (process.env.B2_WRITE_SECRET_ACCESS_KEY || '').trim();
  if (!accessKeyId || !secretAccessKey) return null;
  return {
    endpoint: envValue('B2_ENDPOINT', DEFAULT_ENDPOINT),
    region: envValue('B2_REGION', DEFAULT_REGION),
    bucket: envValue('B2_BUCKET_NAME', DEFAULT_BUCKET),
    accessKeyId,
    secretAccessKey,
  };
}

async function b2Fetch(config, method, key, { headers = {}, payloadHash = sha256Hex('') } = {}) {
  const signed = signAwsRequest({
    method,
    url: objectUrl(config.endpoint, config.bucket, key),
    headers,
    payloadHash,
    accessKeyId: config.accessKeyId,
    secretAccessKey: config.secretAccessKey,
    region: config.region,
  });
  return fetch(signed.url, { method: signed.method, headers: signed.headers });
}

async function headObject(config, key) {
  const response = await b2Fetch(config, 'HEAD', key);
  if (response.status === 404) return null;
  // B2 answers 403, not 404, for a missing key when the application key lacks
  // listBuckets. A key that is really refused then fails on the read or copy.
  if (response.status === 403) {
    console.error(JSON.stringify({ stage: 'verify-head', status: 403 }));
    return null;
  }
  if (!response.ok) throw new Error(`b2_head_${response.status}`);
  const rawLength = response.headers.get('content-length');
  const length = rawLength === null ? NaN : Number(rawLength);
  const encoding = (response.headers.get('content-encoding') || '').trim().toLowerCase();
  return {
    size: Number.isFinite(length) && length >= 0 ? length : null,
    encoded: encoding !== '' && encoding !== 'identity',
  };
}

async function readPrefix(config, key) {
  const response = await b2Fetch(config, 'GET', key, {
    headers: { Range: `bytes=0-${PREFIX_BYTES - 1}` },
  });
  // Anything but 206 means the range was not applied and the body could be the
  // whole object. B2's S3 API answers 206 to every range request it honours.
  if (response.status !== 206 || !response.body) {
    await response.body?.cancel().catch(() => {});
    throw new Error(`b2_get_${response.status}`);
  }
  // Stop at the cap whatever the response claims to contain.
  const reader = response.body.getReader();
  const chunks = [];
  let received = 0;
  while (received < PREFIX_BYTES) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    received += value.byteLength;
  }
  await reader.cancel().catch(() => {});
  return Buffer.concat(chunks).subarray(0, PREFIX_BYTES);
}

async function copyObject(config, sourceKey, destinationKey, contentType) {
  const response = await b2Fetch(config, 'PUT', destinationKey, {
    headers: {
      'Content-Type': contentType,
      'Cache-Control': 'public, max-age=86400',
      'x-amz-copy-source': `/${config.bucket}/${uriEncode(sourceKey, false)}`,
      'x-amz-metadata-directive': 'REPLACE',
    },
  });
  if (!response.ok) throw new Error(`b2_copy_${response.status}`);
}

async function deleteObject(config, key) {
  const response = await b2Fetch(config, 'DELETE', key);
  if (response.ok || response.status === 404) return;
  throw new Error(`b2_delete_${response.status}`);
}

/** Best-effort delete; the bucket's lifecycle rule catches what is left. */
async function deleteQuietly(config, key) {
  try {
    await deleteObject(config, key);
  } catch (error) {
    console.error(
      JSON.stringify({
        stage: 'verify-cleanup',
        code: error instanceof Error ? error.message : 'unknown',
      })
    );
  }
}

/**
 * Checks one stored object against the bucket's rules. Resolves to null when
 * there is no object, otherwise to { size, type } or { rejection }.
 */
async function inspectObject(config, key, { bucket, ctype }) {
  const head = await headObject(config, key);
  if (!head) return null;
  if (head.size === null) throw new Error('b2_head_missing_length');
  if (head.size < 1) return { rejection: { status: 400, error: 'Uploaded file is empty' } };
  const limit = BUCKET_LIMITS[bucket];
  if (head.size > limit) {
    const error = `File exceeds the ${Math.round(limit / (1024 * 1024))} MB limit for this bucket`;
    return { rejection: { status: 413, error } };
  }
  // With a stored Content-Encoding, fetch (and every browser) decodes the body,
  // so the bytes that pass the type check would not be the bytes stored.
  if (head.encoded) return { rejection: UNSUPPORTED };
  const type = detectMediaType(await readPrefix(config, key), {
    declaredType: ctype,
    complete: head.size <= PREFIX_BYTES,
  });
  if (!type || !ALLOWED_TYPES[bucket].has(type) || !extensionForType(type)) {
    return { rejection: UNSUPPORTED };
  }
  return { size: head.size, type };
}

function candidateExtensions(bucket, declaredType) {
  const list = [];
  const declaredExt = extensionForType(declaredType);
  if (declaredExt) list.push(declaredExt);
  for (const ext of extensionsForBucket(bucket)) {
    if (!list.includes(ext)) list.push(ext);
  }
  return list;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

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

  if (blockedOutsideProduction()) {
    console.error(
      JSON.stringify({ stage: 'verify', reason: 'non_production_deployment', env: deploymentLabel() })
    );
    return refuseOutsideProduction((status, payload) => sendJson(res, status, payload));
  }

  const body = readBody(req);
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return sendJson(res, 400, { error: 'Invalid JSON body' });
  }
  const token = typeof body.uploadToken === 'string' ? body.uploadToken : '';

  const config = resolveB2Config();
  if (!config) {
    return sendJson(res, 503, {
      error: 'Media uploads are temporarily disabled until storage is connected',
    });
  }

  const tokenSecret = (process.env.MEDIA_UPLOAD_TOKEN_SECRET || '').trim() || config.secretAccessKey;
  const payload = verifyUploadToken(token, tokenSecret);
  if (!payload) {
    return sendJson(res, 400, { error: 'Invalid or expired upload token' });
  }

  if (payload.uid !== session.userId) {
    return sendJson(res, 403, { error: 'Not allowed to verify this upload' });
  }
  if (!isMediaBucket(payload.bucket)) {
    return sendJson(res, 400, { error: 'Unsupported media bucket' });
  }
  if (!payload.qkey.startsWith('quarantine/') || payload.qkey.includes('..')) {
    return sendJson(res, 400, { error: 'Invalid upload key' });
  }
  if (!payload.fkey.startsWith(`${payload.bucket}/`) || payload.fkey.includes('..')) {
    return sendJson(res, 400, { error: 'Invalid upload key' });
  }

  const approval = await verifyApproval(session.auth, session.token);
  if (!approval.ok) {
    return sendJson(res, approval.status, { error: approval.error });
  }
  if (!approval.approved) {
    return sendJson(res, 403, { error: 'Your account is not approved for uploads yet' });
  }

  const bucket = payload.bucket;
  const publicBase = envValue('MEDIA_PUBLIC_BASE_URL', DEFAULT_PUBLIC_BASE).replace(/\/+$/, '');
  const sendPromoted = (key, object) => sendJson(res, 200, {
    key,
    publicUrl: publicUrlFor(publicBase, key),
    contentType: object.type,
    size: object.size,
  });
  const reject = ({ status, error }) => sendJson(res, status, { error });

  try {
    const upload = await inspectObject(config, payload.qkey, payload);

    if (upload) {
      if (upload.rejection) {
        await deleteQuietly(config, payload.qkey);
        return reject(upload.rejection);
      }
      const finalKey = `${payload.fkey}.${extensionForType(upload.type)}`;

      // The PUT URL outlives the first verify. Keeping an object that already
      // passes means a published URL cannot be re-pointed at new bytes.
      let promoted = await inspectObject(config, finalKey, payload);
      if (!promoted || promoted.rejection) {
        await copyObject(config, payload.qkey, finalKey, upload.type);
        // The quarantine object may have been replaced since it was checked.
        // Only this route writes the final key, so check what will be served.
        try {
          promoted = await inspectObject(config, finalKey, payload);
          if (!promoted) throw new Error('b2_copy_missing');
        } catch (error) {
          await deleteQuietly(config, finalKey);
          throw error;
        }
        if (promoted.rejection || promoted.type !== upload.type) {
          // Public object first: if this fails, the quarantine object is kept
          // and a retry runs the checks again.
          await deleteObject(config, finalKey);
          await deleteQuietly(config, payload.qkey);
          return reject(promoted.rejection || UNSUPPORTED);
        }
      }

      await deleteObject(config, payload.qkey);
      return sendPromoted(finalKey, promoted);
    }

    // The quarantine object is already gone. If a previous attempt copied the
    // object before failing to answer, report that final object as success.
    for (const extension of candidateExtensions(bucket, payload.ctype)) {
      const finalKey = `${payload.fkey}.${extension}`;
      const existing = await inspectObject(config, finalKey, payload);
      if (existing && !existing.rejection) return sendPromoted(finalKey, existing);
    }

    return sendJson(res, 404, { error: 'Upload not found' });
  } catch (error) {
    console.error(
      JSON.stringify({
        stage: 'verify',
        code: error instanceof Error ? error.message : 'unknown',
      })
    );
    return sendJson(res, 502, { error: 'Unable to verify upload' });
  }
}
