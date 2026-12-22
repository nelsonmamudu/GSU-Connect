// Routes the app's public media buckets to Backblaze B2.
//
// Every upload in the app funnels through `supabase.storage.from(bucket)`:
// `upload()` to write a file and `getPublicUrl()` to build the URL stored on the
// row. Public media now lives in B2 behind the media CDN, so this installs a
// thin router once, at client creation, that sends those two calls for
// `avatars`, `chat-media` and `resources` to the CDN-backed uploader while
// every other bucket keeps using Supabase Storage untouched. Avatars are routed
// here too: the B2 bucket shares with every origin, so the direct PUT works from
// both the Capacitor WebView and normal browsers.
//
// `remove()` is deliberately left alone: it still goes to Supabase so objects
// left over from before the migration can be cleaned up as before. Objects that
// already live in B2 simply are not found there, which callers already ignore.
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  buildMediaUrl,
  isMediaBucket,
  mediaObjectKey,
  uploadMediaBlob,
  type MediaBucket,
  type UploadedMedia,
} from './uploadMedia';
import { canMakeVariants, prepareImageVariants, thumbPathFor } from './imageVariants';

/** Below this, a second 480px copy would save nothing worth the extra write. */
const VARIANT_MIN_BYTES = 40 * 1024;

type StorageFileApi = ReturnType<SupabaseClient['storage']['from']>;

interface UploadResult {
  data: { path: string; fullPath: string; id: string } | null;
  error: { message: string } | null;
}

function messageOf(error: unknown): string {
  return error instanceof Error && error.message ? error.message : 'Upload failed.';
}

/**
 * Uploads to a public media bucket. Photos also get a thumbnail and a
 * `media_assets` row, so every public upload has to come through here.
 */
export async function uploadPublicMedia(
  client: SupabaseClient,
  body: Blob,
  options: { bucket: MediaBucket; path: string; contentType?: string }
): Promise<UploadedMedia> {
  const { bucket, path } = options;
  const contentType = options.contentType || body.type;
  const variants = await imageVariantsFor(body, contentType);
  if (!variants) return uploadMediaBlob(body, { bucket, path, contentType });

  const medium = await uploadMediaBlob(variants.medium, { bucket, path, contentType: 'image/jpeg' });
  const thumb = await uploadMediaBlob(variants.thumb, {
    bucket,
    path: thumbPathFor(path),
    contentType: 'image/jpeg',
  });
  recordMediaAsset(client, {
    key: medium.key,
    bucket,
    width: variants.width,
    height: variants.height,
    bytes: variants.medium.size,
    blur: variants.blur,
    thumbKey: thumb.key,
  });
  return medium;
}

function mediaFileApi(
  real: StorageFileApi,
  bucket: MediaBucket,
  client: SupabaseClient
): StorageFileApi {
  const overrides: Record<string, unknown> = {
    upload: async (
      path: string,
      body: unknown,
      options?: { contentType?: string }
    ): Promise<UploadResult> => {
      if (!(body instanceof Blob)) {
        return { data: null, error: { message: 'Only file uploads are supported.' } };
      }
      try {
        const contentType = options?.contentType || body.type;
        const { key: uploadedKey } = await uploadPublicMedia(client, body, { bucket, path, contentType });
        // The server chose the final key; return that path so callers that
        // rebuild the CDN URL with getPublicUrl() use the verified object.
        const relative = uploadedKey.startsWith(`${bucket}/`)
          ? uploadedKey.slice(bucket.length + 1)
          : uploadedKey;
        return {
          data: { path: relative, fullPath: uploadedKey, id: uploadedKey },
          error: null,
        };
      } catch (error) {
        return { data: null, error: { message: messageOf(error) } };
      }
    },
    getPublicUrl: (path: string) => ({
      data: { publicUrl: buildMediaUrl(mediaObjectKey(bucket, path)) },
    }),
  };

  return new Proxy(real, {
    get(target, property) {
      if (typeof property === 'string' && property in overrides) {
        return overrides[property];
      }
      const value = Reflect.get(target, property, target);
      return typeof value === 'function' ? value.bind(target) : value;
    },
  }) as StorageFileApi;
}

const installed = new WeakSet<SupabaseClient>();

/**
 * Variants for an upload, or null to store the bytes as they came.
 *
 * Anything that is not a JPEG/PNG/WebP/AVIF, or is already small, is uploaded
 * untouched: re-encoding a 30 KB avatar costs more than it saves.
 */
async function imageVariantsFor(blob: Blob, contentType: string | undefined) {
  const type = (contentType || blob.type || '').toLowerCase();
  if (blob.size < VARIANT_MIN_BYTES || !canMakeVariants(new Blob([], { type }))) return null;
  try {
    return await prepareImageVariants(new Blob([blob], { type }));
  } catch {
    // A canvas that cannot decode this file must not block the upload.
    return null;
  }
}

/**
 * Records the dimensions, thumbnail key and blur for an uploaded image.
 * Never throws: metadata is an optimisation, and its absence only means the
 * reader falls back to a plain lazy image.
 */
function recordMediaAsset(
  client: SupabaseClient,
  row: {
    key: string;
    bucket: MediaBucket;
    width: number;
    height: number;
    bytes: number;
    blur: string;
    thumbKey: string;
  }
): void {
  void client
    .from('media_assets')
    .insert({
      key: row.key,
      bucket: row.bucket,
      width: row.width,
      height: row.height,
      bytes: row.bytes,
      blur: row.blur || null,
      thumb_key: row.thumbKey,
    })
    .then(
      () => undefined,
      () => undefined
    );
}

/** Public media buckets served from B2 behind the media CDN. */
export function usesB2MediaStorage(bucket: string): bucket is MediaBucket {
  return isMediaBucket(bucket);
}

/**
 * Installs the media router on an existing client. Returns the same client so it
 * can wrap `createClient(...)` inline. Idempotent.
 */
export function installMediaStorage(client: SupabaseClient): SupabaseClient {
  if (installed.has(client)) return client;
  const storage = client.storage;

  const routed = new Proxy(storage, {
    get(target, property) {
      if (property === 'from') {
        return (bucket: string) =>
          usesB2MediaStorage(bucket)
            ? mediaFileApi(target.from(bucket), bucket, client)
            : target.from(bucket);
      }
      const value = Reflect.get(target, property, target);
      return typeof value === 'function' ? value.bind(target) : value;
    },
  }) as typeof storage;

  try {
    Object.defineProperty(client, 'storage', {
      value: routed,
      configurable: true,
      enumerable: true,
    });
  } catch {
    // Older clients may expose `storage` as a non-configurable field.
    (client as unknown as { storage: typeof storage }).storage = routed;
  }
  installed.add(client);

  return client;
}
