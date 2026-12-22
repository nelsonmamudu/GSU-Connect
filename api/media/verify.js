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
// the detected Content-Type and extension, and deletes the quarantine object.
//
// Retry-safe: if the final object already exists and the quarantine object is
// already gone, verify succeeds; if the quarantine object still exists after a
// partial failure, verify repeats the copy and cleanup.
import { blockedOutsideProduction, deploymentLabel, refuseOutsideProduction } from '../_lib/deploymentGuard.js';
import { applyCors } from '../_lib/cors.js';
import {
  ALLOWED_TYPES,
  BUCKET_LIMITS,
  EXTENSION_MIMES,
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
  if (!response.ok) throw new Error(`b2_head_${response.status}`);
  const rawLength = response.headers.get('content-length');
  const length = rawLength === null ? NaN : Number(rawLength);
  return { size: Number.isFinite(length) && length >= 0 ? length : null };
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

async function cleanUpQuarantine(config, key) {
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
  const limit = BUCKET_LIMITS[bucket];
  const publicBase = envValue('MEDIA_PUBLIC_BASE_URL', DEFAULT_PUBLIC_BASE).replace(/\/+$/, '');

  try {
    const quarantine = await headObject(config, payload.qkey);

    if (quarantine) {
      if (quarantine.size === null) {
        throw new Error('b2_head_missing_length');
      }
      if (quarantine.size < 1) {
        await cleanUpQuarantine(config, payload.qkey);
        return sendJson(res, 400, { error: 'Uploaded file is empty' });
      }
      if (quarantine.size > limit) {
        await cleanUpQuarantine(config, payload.qkey);
        return sendJson(res, 413, {
          error: `File exceeds the ${Math.round(limit / (1024 * 1024))} MB limit for this bucket`,
        });
      }

      const prefix = await readPrefix(config, payload.qkey);
      const detectedType = detectMediaType(prefix);
      if (!detectedType || !ALLOWED_TYPES[bucket].has(detectedType)) {
        await cleanUpQuarantine(config, payload.qkey);
        return sendJson(res, 415, { error: 'Unsupported file type for this bucket' });
      }

      const extension = extensionForType(detectedType);
      if (!extension) {
        await cleanUpQuarantine(config, payload.qkey);
        return sendJson(res, 415, { error: 'Unsupported file type for this bucket' });
      }
      const finalKey = `${payload.fkey}.${extension}`;

      await copyObject(config, payload.qkey, finalKey, detectedType);
      await deleteObject(config, payload.qkey);

      return sendJson(res, 200, {
        key: finalKey,
        publicUrl: publicUrlFor(publicBase, finalKey),
        contentType: detectedType,
        size: quarantine.size,
      });
    }

    // The quarantine object is already gone. If a previous attempt copied the
    // object before failing to answer, report that final object as success.
    for (const extension of candidateExtensions(bucket, payload.ctype)) {
      const finalKey = `${payload.fkey}.${extension}`;
      const existing = await headObject(config, finalKey);
      if (existing && existing.size !== null && existing.size >= 1) {
        const detectedType = EXTENSION_MIMES[extension] || payload.ctype;
        if (ALLOWED_TYPES[bucket].has(detectedType)) {
          return sendJson(res, 200, {
            key: finalKey,
            publicUrl: publicUrlFor(publicBase, finalKey),
            contentType: detectedType,
            size: existing.size,
          });
        }
      }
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
