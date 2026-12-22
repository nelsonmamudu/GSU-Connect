// Shared media upload policy for the presign and verify routes.
//
// The browser declares a MIME type and size at presign time, but neither is
// trusted for what is eventually served. Presign only signs a PUT into the
// quarantine prefix; verify reads the stored bytes, checks the real size and
// magic-number type, and only then copies the object into the public namespace
// under a server-chosen key with a type-derived extension.
import { createHmac, timingSafeEqual } from 'node:crypto';

export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MEDIA_TYPES = [
  ...IMAGE_TYPES,
  'audio/mpeg',
  'audio/mp4',
  'audio/aac',
  'audio/ogg',
  'audio/webm',
  'audio/wav',
  'audio/x-m4a',
  'application/pdf',
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'video/ogg',
];
export const DOCUMENT_TYPES = [
  'application/pdf',
  'text/plain',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/zip',
  'application/x-zip-compressed',
];

const MB = 1024 * 1024;

export const BUCKET_LIMITS = {
  avatars: 2 * MB,
  'chat-media': 25 * MB,
  resources: 10 * MB,
};

export const ALLOWED_TYPES = {
  avatars: new Set(IMAGE_TYPES),
  'chat-media': new Set(MEDIA_TYPES),
  resources: new Set([...IMAGE_TYPES, ...DOCUMENT_TYPES]),
};

export const MIME_EXTENSIONS = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'application/pdf': 'pdf',
  'text/plain': 'txt',
  'application/msword': 'doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/vnd.ms-powerpoint': 'ppt',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'pptx',
  'application/vnd.ms-excel': 'xls',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
  'application/zip': 'zip',
  'application/x-zip-compressed': 'zip',
  'audio/mpeg': 'mp3',
  'audio/mp4': 'm4a',
  'audio/x-m4a': 'm4a',
  'audio/aac': 'aac',
  'audio/ogg': 'ogg',
  'audio/webm': 'weba',
  'audio/wav': 'wav',
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/quicktime': 'mov',
  'video/ogg': 'ogv',
};

export function isMediaBucket(bucket) {
  return typeof bucket === 'string' && Object.prototype.hasOwnProperty.call(BUCKET_LIMITS, bucket);
}

export function extensionForType(type) {
  return MIME_EXTENSIONS[type] || null;
}

export function extensionsForBucket(bucket) {
  const allowed = ALLOWED_TYPES[bucket];
  if (!allowed) return [];
  const extensions = [];
  for (const type of allowed) {
    const ext = MIME_EXTENSIONS[type];
    if (ext && !extensions.includes(ext)) extensions.push(ext);
  }
  return extensions;
}

// --- Magic-number detection -------------------------------------------------

function startsWith(bytes, signature) {
  if (bytes.length < signature.length) return false;
  for (let i = 0; i < signature.length; i += 1) {
    if (bytes[i] !== signature[i]) return false;
  }
  return true;
}

function ascii(bytes, start = 0, end = bytes.length) {
  let out = '';
  const limit = Math.min(end, bytes.length);
  for (let i = start; i < limit; i += 1) out += String.fromCharCode(bytes[i]);
  return out;
}

// Office formats share a ZIP or OLE container signature; only the declared type
// tells them apart. Presign limits it to the bucket's list, and every option is
// served as a download.
const ZIP_OFFICE_TYPES = new Set([
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
]);
const OLE_OFFICE_TYPES = new Set([
  'application/msword',
  'application/vnd.ms-powerpoint',
  'application/vnd.ms-excel',
]);

function looksLikeText(bytes, complete) {
  if (bytes.length === 0) return false;
  try {
    // In a partial read the last character may be cut in half; streaming mode
    // holds the incomplete bytes instead of rejecting them.
    new TextDecoder('utf-8', { fatal: true }).decode(bytes, { stream: !complete });
  } catch {
    return false;
  }
  let printable = 0;
  for (const byte of bytes) {
    if (byte === 0) return false;
    if (byte === 9 || byte === 10 || byte === 12 || byte === 13 || byte >= 0x20) printable += 1;
  }
  return printable / bytes.length > 0.95;
}

/**
 * Detects the real media type from the first bytes of an object. `complete`
 * says whether `input` is the whole object; `declaredType` only picks between
 * formats that share a container. Returns null when nothing matches.
 */
export function detectMediaType(input, { declaredType, complete = true } = {}) {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input || []);
  if (bytes.length < 4) return null;

  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return 'image/jpeg';
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'image/png';
  if (startsWith(bytes, [0x25, 0x50, 0x44, 0x46, 0x2d])) return 'application/pdf';
  if (startsWith(bytes, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1])) {
    return OLE_OFFICE_TYPES.has(declaredType) ? declaredType : 'application/msword';
  }
  if (
    startsWith(bytes, [0x50, 0x4b, 0x03, 0x04])
    || startsWith(bytes, [0x50, 0x4b, 0x05, 0x06])
    || startsWith(bytes, [0x50, 0x4b, 0x07, 0x08])
  ) {
    return ZIP_OFFICE_TYPES.has(declaredType) ? declaredType : 'application/zip';
  }

  if (ascii(bytes, 0, 4) === 'RIFF') {
    const form = ascii(bytes, 8, 12);
    if (form === 'WEBP') return 'image/webp';
    if (form === 'WAVE') return 'audio/wav';
  }

  if (ascii(bytes, 0, 4) === 'OggS') {
    const body = ascii(bytes).toLowerCase();
    return /theora|vp8|video/.test(body) ? 'video/ogg' : 'audio/ogg';
  }

  if (startsWith(bytes, [0x1a, 0x45, 0xdf, 0xa3])) {
    const body = ascii(bytes);
    if (/V_VP|V_AV1/.test(body)) return 'video/webm';
    if (/A_OPUS|A_VORBIS/.test(body)) return 'audio/webm';
    return 'video/webm';
  }

  if (ascii(bytes, 4, 8) === 'ftyp') {
    const brand = ascii(bytes, 8, 12);
    const body = ascii(bytes).toLowerCase();
    if (brand === 'qt  ') return 'video/quicktime';
    if (/^M4[ABP] /.test(brand)) return 'audio/mp4';
    if (body.includes('vide')) return 'video/mp4';
    if (body.includes('soun')) return 'audio/mp4';
    return 'video/mp4';
  }

  if (ascii(bytes, 0, 3) === 'ID3') return 'audio/mpeg';
  if (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0) {
    const layer = (bytes[1] >> 1) & 0x03;
    return layer === 0 ? 'audio/aac' : 'audio/mpeg';
  }

  if (looksLikeText(bytes, complete)) return 'text/plain';
  return null;
}

// --- Signed upload tokens ---------------------------------------------------

export const UPLOAD_TOKEN_TTL_SECONDS = 3600;

export function signUploadToken(payload, secret) {
  const body = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = createHmac('sha256', secret).update(body, 'utf8').digest('base64url');
  return `${body}.${signature}`;
}

/**
 * Verifies the token signature and expiry. Returns the payload or null.
 */
export function verifyUploadToken(token, secret, nowSeconds = Math.floor(Date.now() / 1000)) {
  if (typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) return null;
  const [body, signature] = parts;
  const expected = createHmac('sha256', secret).update(body, 'utf8').digest();
  let given;
  try {
    given = Buffer.from(signature, 'base64url');
  } catch {
    return null;
  }
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;

  let payload;
  try {
    payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
  if (!payload || payload.v !== 1) return null;
  if (typeof payload.uid !== 'string' || !payload.uid) return null;
  if (!isMediaBucket(payload.bucket)) return null;
  if (typeof payload.qkey !== 'string' || !payload.qkey.startsWith('quarantine/')) return null;
  if (typeof payload.fkey !== 'string' || !payload.fkey.startsWith(`${payload.bucket}/`)) return null;
  if (typeof payload.exp !== 'number' || !Number.isFinite(payload.exp) || payload.exp < nowSeconds) return null;
  return payload;
}
