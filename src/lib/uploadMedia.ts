// Uploads public media (avatars, notices, resources, statuses, listings) to
// Backblaze B2 through a presigned PUT, then serves it from the media CDN.
//
// The flow is: ask /api/media/presign for a signed B2 URL, PUT the bytes
// directly to B2, and hand back the https://media.gsuconnect.com/... URL that
// callers store on the owning row. File data never passes through Vercel, and
// the B2 write keys never reach the browser.
//
// Private objects (`chat-files`, `id-cards`) are intentionally not handled here:
// they stay on Supabase Storage, read through short-lived signed URLs.
//
// Signing is per-user, so the presign request carries the current Supabase
// access token. The token provider is registered once in lib/supabase.ts.

import {
  UPLOAD_BAD_RESPONSE,
  UPLOAD_NETWORK_BLOCKED,
  UPLOAD_NOT_CONFIGURED,
  UPLOAD_REJECTED_BY_STORAGE,
  UPLOAD_SESSION_EXPIRED,
  UploadError,
} from './uploadErrors';
import { apiUrl } from './platform';

export type MediaBucket = 'avatars' | 'chat-media' | 'resources';

export interface UploadMediaOptions {
  bucket: MediaBucket;
  path: string;
  contentType?: string;
  signal?: AbortSignal;
}

export interface UploadFileOptions {
  bucket?: MediaBucket;
  path?: string;
  signal?: AbortSignal;
}

export interface UploadedMedia {
  key: string;
  url: string;
}

type AccessTokenProvider = () => Promise<string | null | undefined> | string | null | undefined;

const DEFAULT_PUBLIC_BASE = 'https://media.gsuconnect.com';
const PRESIGN_ENDPOINT = '/api/media/presign';
const DEFAULT_CONTENT_TYPE = 'application/octet-stream';
const MIME_PATTERN = /^[\w.+-]+\/[\w.+-]+$/;

const MEDIA_PUBLIC_BASE = (
  (import.meta.env?.VITE_MEDIA_BASE_URL as string | undefined) || DEFAULT_PUBLIC_BASE
).replace(/\/+$/, '');

let accessTokenProvider: AccessTokenProvider | null = null;

/** Registered by lib/supabase.ts so uploads are attributed to the signed-in user. */
export function configureMediaUploads(provider: AccessTokenProvider): void {
  accessTokenProvider = provider;
}

async function currentAccessToken(): Promise<string | null> {
  if (!accessTokenProvider) return null;
  try {
    return (await accessTokenProvider()) || null;
  } catch {
    return null;
  }
}

export function isMediaBucket(value: string): value is MediaBucket {
  return value === 'avatars' || value === 'chat-media' || value === 'resources';
}

export function mediaObjectKey(bucket: MediaBucket, path: string): string {
  const clean = path.trim().replace(/^\/+/, '');
  if (!clean) throw new Error('A media object path is required.');
  return `${bucket}/${clean}`;
}

export function buildMediaUrl(key: string): string {
  const clean = key.trim().replace(/^\/+/, '');
  return `${MEDIA_PUBLIC_BASE}/${clean.split('/').map(encodeURIComponent).join('/')}`;
}

function sanitizeFileName(rawName: string): string {
  const cleaned = rawName
    .trim()
    .split(/[\\/]/)
    .pop()
    ?.replace(/[^\w.-]+/g, '_')
    .replace(/_{2,}/g, '_')
    .replace(/^[._-]+/, '');
  return (cleaned || 'file').slice(-80) || 'file';
}

function effectiveContentType(contentType?: string): string {
  const clean = (contentType || '').trim();
  return MIME_PATTERN.test(clean) ? clean : DEFAULT_CONTENT_TYPE;
}

async function presignUpload(
  filename: string,
  contentType: string,
  bucket: MediaBucket,
  path: string,
  signal?: AbortSignal
): Promise<{ uploadUrl: string; key: string; publicUrl: string }> {
  const token = await currentAccessToken();
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  // Absolute inside the installed app: its WebView origin is https://localhost,
  // where a relative /api path would point at the bundle itself.
  const response = await fetch(apiUrl(PRESIGN_ENDPOINT), {
    method: 'POST',
    headers,
    body: JSON.stringify({ filename, contentType, bucket, path }),
    signal,
  }).catch((error: unknown) => {
    // fetch() only rejects when the request never produced a response:
    // offline, DNS, or blocked before it left the browser.
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new UploadError(UPLOAD_NETWORK_BLOCKED);
  });

  let payload: { uploadUrl?: unknown; key?: unknown; publicUrl?: unknown; error?: unknown } = {};
  try {
    payload = (await response.json()) as typeof payload;
  } catch {
    // Fall through to the status-based message below.
  }

  if (!response.ok) {
    // The endpoint's own `error` string is intentionally not surfaced: the app
    // shows a fixed, audit-safe message per failure class instead.
    if (response.status === 401 || response.status === 403) {
      throw new UploadError(UPLOAD_SESSION_EXPIRED, response.status);
    }
    if (response.status === 503) {
      throw new UploadError(UPLOAD_NOT_CONFIGURED, 503);
    }
    throw new UploadError(UPLOAD_NOT_CONFIGURED, response.status);
  }
  if (typeof payload.uploadUrl !== 'string' || !payload.uploadUrl) {
    throw new UploadError(UPLOAD_BAD_RESPONSE);
  }

  const key = typeof payload.key === 'string' && payload.key ? payload.key : mediaObjectKey(bucket, path);
  const publicUrl =
    typeof payload.publicUrl === 'string' && payload.publicUrl ? payload.publicUrl : buildMediaUrl(key);
  return { uploadUrl: payload.uploadUrl, key, publicUrl };
}

/**
 * Uploads a blob to B2 under `bucket/path` and resolves with its CDN URL.
 * The content type is part of the signature, so the same value must be sent on
 * the PUT; a different one is rejected by B2 with a 403.
 */
export async function uploadMediaBlob(blob: Blob, options: UploadMediaOptions): Promise<UploadedMedia> {
  if (!blob || blob.size < 1) throw new Error('Selected file is empty.');

  const path = options.path.trim().replace(/^\/+/, '');
  if (!path) throw new Error('A media object path is required.');

  const contentType = effectiveContentType(options.contentType || blob.type);
  const filename = sanitizeFileName(path);
  const { uploadUrl, key, publicUrl } = await presignUpload(
    filename,
    contentType,
    options.bucket,
    path,
    options.signal
  );

  const upload = await fetch(uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': contentType },
    body: blob,
    signal: options.signal,
  }).catch((error: unknown) => {
    // Same distinction as presign, and the one that matters for diagnosis: a
    // CORS-rejected preflight lands here with no status at all, whereas nothing
    // reached storage. A rejected signature or missing bucket permission comes
    // back as a real 403 below.
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new UploadError(UPLOAD_NETWORK_BLOCKED);
  });

  if (!upload.ok) {
    throw new UploadError(UPLOAD_REJECTED_BY_STORAGE);
  }

  return { key, url: publicUrl };
}

/**
 * Uploads a file and returns the public CDN URL to save on the owning row.
 * Without an explicit path, the object gets a random name under `bucket`.
 */
export async function uploadFile(file: File, options: UploadFileOptions = {}): Promise<string> {
  if (!file || file.size < 1) throw new Error('Selected file is empty.');

  const bucket = options.bucket || 'chat-media';
  const path =
    options.path?.trim().replace(/^\/+/, '') ||
    `${crypto.randomUUID()}-${sanitizeFileName(file.name)}`;

  const { url } = await uploadMediaBlob(file, {
    bucket,
    path,
    contentType: file.type,
    signal: options.signal,
  });
  return url;
}
