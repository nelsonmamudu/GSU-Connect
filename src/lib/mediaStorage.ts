// Routes the app's public media buckets to Backblaze B2.
//
// Every upload in the app funnels through `supabase.storage.from(bucket)`:
// `upload()` to write a file and `getPublicUrl()` to build the URL stored on the
// row. Public media now lives in B2 behind the media CDN, so this installs a
// thin router once, at client creation, that sends those two calls for
// `chat-media` and `resources` to the CDN-backed uploader while every other
// bucket keeps using Supabase Storage untouched. Avatars deliberately stay on
// Supabase: unlike a direct browser-to-B2 PUT, that transport is already proven
// in both the Capacitor WebView and normal browsers.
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
} from './uploadMedia';

type StorageFileApi = ReturnType<SupabaseClient['storage']['from']>;

interface UploadResult {
  data: { path: string; fullPath: string; id: string } | null;
  error: { message: string } | null;
}

function messageOf(error: unknown): string {
  return error instanceof Error && error.message ? error.message : 'Upload failed.';
}

function mediaFileApi(real: StorageFileApi, bucket: MediaBucket): StorageFileApi {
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
        await uploadMediaBlob(body, {
          bucket,
          path,
          contentType: options?.contentType || body.type,
        });
        // Callers rebuild the CDN URL from this path via getPublicUrl().
        return {
          data: { path, fullPath: mediaObjectKey(bucket, path), id: mediaObjectKey(bucket, path) },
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

/** Buckets still backed by B2. Avatars use native-safe Supabase Storage. */
export function usesB2MediaStorage(bucket: string): bucket is MediaBucket {
  return isMediaBucket(bucket) && bucket !== 'avatars';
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
          usesB2MediaStorage(bucket) ? mediaFileApi(target.from(bucket), bucket) : target.from(bucket);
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
