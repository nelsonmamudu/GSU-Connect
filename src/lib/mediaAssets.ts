// Reading the metadata of public media: dimensions, thumbnail key, blur.
//
// The app stores a media URL on a row (`https://media.gsuconnect.com/<bucket>/…`)
// and nothing else, so this module turns that URL back into the object key the
// metadata is filed under and resolves it — once per key, in one query for a
// whole screen, cached for the session.
//
// Everything here is best-effort. A missing row (older upload, table not yet
// migrated) simply means "no placeholder, no thumbnail", and the caller renders
// the original image exactly as before.
import { useEffect, useState } from 'react';
import { supabase } from './supabase';
import { buildMediaUrl } from './uploadMedia';

export interface MediaAsset {
  key: string;
  width: number;
  height: number;
  bytes: number;
  blur: string | null;
  thumbKey: string | null;
}

const MEDIA_ORIGIN = buildMediaUrl('probe').replace(/\/probe$/, '');

const cache = new Map<string, MediaAsset | null>();
const pending = new Map<string, Promise<void>>();
const listeners = new Set<() => void>();
let tableMissing = false;

function emit() {
  for (const listener of listeners) listener();
}

/**
 * `https://media.gsuconnect.com/chat-media/u/x.jpg` -> `chat-media/u/x.jpg`.
 * Returns null for anything that does not live on the media CDN (private chat
 * files signed from Supabase Storage, data URIs, in-flight blobs).
 */
export function mediaKeyFromUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  let parsed: URL;
  try {
    parsed = new URL(url, MEDIA_ORIGIN);
  } catch {
    return null;
  }
  if (parsed.origin !== MEDIA_ORIGIN) return null;
  try {
    const key = decodeURIComponent(parsed.pathname.replace(/^\/+/, ''));
    return key || null;
  } catch {
    return parsed.pathname.replace(/^\/+/, '') || null;
  }
}

export function mediaUrlFor(key: string): string {
  return buildMediaUrl(key);
}

/** Called by the uploader once its row is written, so the app never re-fetches it. */
export function rememberMediaAsset(asset: MediaAsset | null): void {
  if (!asset) return;
  cache.set(asset.key, asset);
  emit();
}

async function loadKeys(keys: string[]): Promise<void> {
  if (tableMissing || keys.length === 0) return;
  try {
    const { data, error } = await supabase
      .from('media_assets')
      .select('key,width,height,bytes,blur,thumb_key')
      .in('key', keys);
    if (error) {
      // 42P01 is "relation does not exist": the migration has not run yet.
      if (error.code === '42P01' || /does not exist/i.test(error.message || '')) tableMissing = true;
      for (const key of keys) cache.set(key, null);
      emit();
      return;
    }
    const found = new Map<string, MediaAsset>();
    for (const row of (data ?? []) as Array<{
      key: string;
      width: number;
      height: number;
      bytes: number;
      blur: string | null;
      thumb_key: string | null;
    }>) {
      found.set(row.key, {
        key: row.key,
        width: row.width,
        height: row.height,
        bytes: row.bytes,
        blur: row.blur,
        thumbKey: row.thumb_key,
      });
    }
    for (const key of keys) cache.set(key, found.get(key) ?? null);
    emit();
  } catch {
    tableMissing = true;
    for (const key of keys) cache.set(key, null);
    emit();
  }
}

function ensure(keys: string[]): void {
  const missing = keys.filter((key) => !cache.has(key) && !pending.has(key));
  if (missing.length === 0) return;
  const promise = loadKeys(missing).finally(() => {
    for (const key of missing) pending.delete(key);
  });
  for (const key of missing) pending.set(key, promise);
}

/** Metadata for many images at once (one query per screen, not per photo). */
export function useMediaAssets(
  keys: Array<string | null | undefined>
): Record<string, MediaAsset | null> {
  const wanted = keys.filter((key): key is string => Boolean(key));
  const signature = wanted.join('|');
  const [snapshot, setSnapshot] = useState<Record<string, MediaAsset | null>>({});

  useEffect(() => {
    let active = true;
    const sync = () => {
      if (!active) return;
      const next: Record<string, MediaAsset | null> = {};
      for (const key of signature ? signature.split('|') : []) next[key] = cache.get(key) ?? null;
      setSnapshot(next);
    };
    sync();
    listeners.add(sync);
    ensure(signature ? signature.split('|') : []);
    return () => {
      active = false;
      listeners.delete(sync);
    };
  }, [signature]);

  return snapshot;
}

export function useMediaAsset(key: string | null): MediaAsset | null {
  const assets = useMediaAssets([key]);
  return key ? (assets[key] ?? null) : null;
}
