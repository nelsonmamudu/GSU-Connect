// Offline-first library (Blueprint §15): downloaded past questions open with
// no network and carry a small offline badge.
//
// Files live in IndexedDB, not localStorage: a 5 MB past-question PDF would
// blow localStorage's quota on the first download, whereas IndexedDB stores
// Blobs natively. Metadata (id, title, size, savedAt) is mirrored in memory so
// cards render their badge synchronously; the Blob itself is only read out of
// IndexedDB when the student actually previews or saves the file.
//
// Every record is keyed `${ownerId}:${resourceId}` so two students sharing one
// phone never see each other's saved department files.

import { useCallback, useSyncExternalStore } from 'react';
import type { AcademicResource } from '../types';

const DB_NAME = 'gsu-offline-library';
const DB_VERSION = 1;
const STORE_NAME = 'resources';
const OWNER_INDEX = 'by-owner';

export const OFFLINE_LIBRARY_MAX_BYTES = 60 * 1024 * 1024;
export const OFFLINE_LIBRARY_MAX_FILES = 40;

export interface OfflineResourceMeta {
  id: string;
  ownerId: string;
  title: string;
  courseCode: string;
  category: string;
  department: string;
  faculty: string;
  level: string;
  description: string;
  authorName: string;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  sourceUrl: string;
  savedAt: number;
}

interface OfflineResourceRecord extends OfflineResourceMeta {
  key: string;
  blob: Blob;
}

export interface OfflineLibrarySnapshot {
  ready: boolean;
  entries: Record<string, OfflineResourceMeta>;
  count: number;
  totalBytes: number;
}

const EMPTY_SNAPSHOT: OfflineLibrarySnapshot = {
  ready: false,
  entries: {},
  count: 0,
  totalBytes: 0,
};

/**
 * Pure LRU eviction: oldest `savedAt` goes first until both the file count and
 * byte budget have room for `incomingBytes`. Never evicts `incomingId` itself.
 */
export function selectOfflineEvictions(
  existing: Array<Pick<OfflineResourceMeta, 'id' | 'fileSizeBytes' | 'savedAt'>>,
  incomingId: string,
  incomingBytes: number,
  maxBytes: number = OFFLINE_LIBRARY_MAX_BYTES,
  maxFiles: number = OFFLINE_LIBRARY_MAX_FILES,
): string[] {
  const others = existing
    .filter((entry) => entry.id !== incomingId)
    .sort((a, b) => a.savedAt - b.savedAt);
  let totalBytes = others.reduce((sum, entry) => sum + Math.max(0, entry.fileSizeBytes), 0) + incomingBytes;
  let totalFiles = others.length + 1;
  const evict: string[] = [];
  for (const entry of others) {
    if (totalBytes <= maxBytes && totalFiles <= maxFiles) break;
    evict.push(entry.id);
    totalBytes -= Math.max(0, entry.fileSizeBytes);
    totalFiles -= 1;
  }
  return evict;
}

export function isOfflineLibrarySupported(): boolean {
  return typeof indexedDB !== 'undefined';
}

let dbPromise: Promise<IDBDatabase> | null = null;
// Cancel downloads that began before a session invalidation.
const ownerGeneration = new Map<string, number>();

function openDb(): Promise<IDBDatabase> {
  if (!isOfflineLibrarySupported()) {
    return Promise.reject(new Error('Offline storage is not available in this browser.'));
  }
  if (!dbPromise) {
    dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'key' });
          store.createIndex(OWNER_INDEX, 'ownerId', { unique: false });
        }
      };
      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => {
          db.close();
          dbPromise = null;
        };
        resolve(db);
      };
      request.onerror = () => {
        dbPromise = null;
        reject(request.error ?? new Error('Could not open offline storage.'));
      };
      request.onblocked = () => {
        dbPromise = null;
        reject(new Error('Offline storage is blocked by another open tab.'));
      };
    });
  }
  return dbPromise;
}

function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Offline storage request failed.'));
  });
}

function recordKey(ownerId: string, id: string): string {
  return `${ownerId}:${id}`;
}

function toMeta(record: OfflineResourceRecord): OfflineResourceMeta {
  const { key: _key, blob: _blob, ...meta } = record;
  return meta;
}

/** Friendly message for quota / private-mode failures. */
export function offlineSaveErrorMessage(error: unknown): string {
  const name = error && typeof error === 'object' && 'name' in error ? String(error.name) : '';
  if (name === 'QuotaExceededError') {
    return 'This phone is out of storage space for offline files. Remove a saved file and try again.';
  }
  return error instanceof Error && error.message
    ? error.message
    : 'Could not save this file for offline use.';
}

/* -------------------------------------------------------------- fetch blob */

export async function fetchResourceBlob(sourceUrl: string): Promise<Blob> {
  if (!sourceUrl) throw new Error('This material has no file attached.');
  if (typeof navigator !== 'undefined' && navigator.onLine === false && !/^(data|blob):/i.test(sourceUrl)) {
    throw new Error('You are offline. Connect to the internet to save new files.');
  }
  const response = await fetch(sourceUrl);
  if (!response.ok) {
    throw new Error(`Could not download the file (HTTP ${response.status}). Try again shortly.`);
  }
  const blob = await response.blob();
  if (blob.size === 0) {
    throw new Error('The downloaded file was empty. Ask the uploader to check it.');
  }
  return blob;
}

/* ------------------------------------------------------------ store slices */

interface OwnerSlice {
  snapshot: OfflineLibrarySnapshot;
  loading: Promise<void> | null;
  listeners: Set<() => void>;
}

const slices = new Map<string, OwnerSlice>();

function getSlice(ownerId: string): OwnerSlice {
  let slice = slices.get(ownerId);
  if (!slice) {
    slice = { snapshot: EMPTY_SNAPSHOT, loading: null, listeners: new Set() };
    slices.set(ownerId, slice);
  }
  return slice;
}

function emitSlice(ownerId: string): void {
  const slice = getSlice(ownerId);
  for (const listener of slice.listeners) listener();
}

function metasToSnapshot(metas: OfflineResourceMeta[]): OfflineLibrarySnapshot {
  const entries: Record<string, OfflineResourceMeta> = {};
  let totalBytes = 0;
  for (const meta of metas) {
    entries[meta.id] = meta;
    totalBytes += Math.max(0, meta.fileSizeBytes);
  }
  return { ready: true, entries, count: metas.length, totalBytes };
}

async function readOwnerRecords(ownerId: string): Promise<OfflineResourceRecord[]> {
  const db = await openDb();
  const tx = db.transaction(STORE_NAME, 'readonly');
  const index = tx.objectStore(STORE_NAME).index(OWNER_INDEX);
  // Structured clone passes stored Blobs as backing-file handles, not decoded
  // byte arrays, so reading records to build badges does not load file bytes
  // into the JS heap. Bytes are only read when an object URL / FileReader runs.
  const rows = await requestToPromise(index.getAll(IDBKeyRange.only(ownerId)));
  return (rows ?? []) as OfflineResourceRecord[];
}

async function refreshSlice(ownerId: string): Promise<void> {
  const generation = ownerGeneration.get(ownerId) ?? 0;
  try {
    const records = await readOwnerRecords(ownerId);
    if (generation !== (ownerGeneration.get(ownerId) ?? 0)) return;
    const slice = getSlice(ownerId);
    slice.snapshot = metasToSnapshot(records.map(toMeta));
  } catch {
    const slice = getSlice(ownerId);
    if (!slice.snapshot.ready) {
      slice.snapshot = { ...EMPTY_SNAPSHOT, ready: true };
    }
  }
  emitSlice(ownerId);
}

function ensureLoaded(ownerId: string): void {
  const slice = getSlice(ownerId);
  if (slice.snapshot.ready || slice.loading) return;
  slice.loading = refreshSlice(ownerId).finally(() => {
    slice.loading = null;
  });
}

/* ------------------------------------------------------------ write / read */

/** Download (or reuse a provided Blob) and persist a material for offline use. */
export async function saveResourceOffline(
  ownerId: string,
  item: AcademicResource,
  providedBlob?: Blob,
): Promise<OfflineResourceMeta> {
  if (!ownerId) throw new Error('Sign in to save files offline.');
  const generation = ownerGeneration.get(ownerId) ?? 0;
  const ensureCurrent = () => {
    if (generation !== (ownerGeneration.get(ownerId) ?? 0)) throw new Error('The session changed before the file could be saved.');
  };
  const blob = providedBlob ?? (await fetchResourceBlob(item.fileData));
  if (blob.size > OFFLINE_LIBRARY_MAX_BYTES) {
    throw new Error(
      `This file is larger than the ${Math.round(OFFLINE_LIBRARY_MAX_BYTES / (1024 * 1024))} MB offline limit.`,
    );
  }
  await ensureLoadedPromise(ownerId);
  ensureCurrent();
  const slice = getSlice(ownerId);
  const existing = Object.values(slice.snapshot.entries);
  const evictIds = selectOfflineEvictions(existing, item.id, blob.size);

  const now = Date.now();
  const record: OfflineResourceRecord = {
    key: recordKey(ownerId, item.id),
    id: item.id,
    ownerId,
    title: item.title,
    courseCode: item.courseCode,
    category: item.category,
    department: item.department,
    faculty: item.faculty,
    level: item.level,
    description: item.description || '',
    authorName: item.authorName || 'GSU Member',
    fileName: item.fileName || `${item.courseCode || 'gsu-resource'}.pdf`,
    mimeType: item.mimeType || blob.type || 'application/octet-stream',
    fileSizeBytes: blob.size || item.fileSizeBytes || 0,
    sourceUrl: item.fileData,
    savedAt: now,
    blob: blob.type ? blob : new Blob([blob], { type: item.mimeType || 'application/octet-stream' }),
  };

  const db = await openDb();
  ensureCurrent();
  try {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    for (const evictId of evictIds) {
      store.delete(recordKey(ownerId, evictId));
    }
    store.put(record);
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Could not write offline file.'));
      tx.onabort = () => reject(tx.error ?? new Error('Offline file write was cancelled.'));
    });
  } catch (error) {
    throw new Error(offlineSaveErrorMessage(error));
  }

  await refreshSlice(ownerId);
  return toMeta(record);
}

function ensureLoadedPromise(ownerId: string): Promise<void> {
  ensureLoaded(ownerId);
  return getSlice(ownerId).loading ?? Promise.resolve();
}

export async function getOfflineResourceMeta(
  ownerId: string,
  id: string,
): Promise<OfflineResourceMeta | null> {
  if (!ownerId || !id) return null;
  await ensureLoadedPromise(ownerId);
  return getSlice(ownerId).snapshot.entries[id] ?? null;
}

/** Read the stored Blob only when opening or exporting it. */
export async function getOfflineResourceBlob(
  ownerId: string,
  id: string,
): Promise<Blob | null> {
  if (!ownerId || !id) return null;
  try {
    const db = await openDb();
    const tx = db.transaction(STORE_NAME, 'readonly');
    const record = await requestToPromise(tx.objectStore(STORE_NAME).get(recordKey(ownerId, id)));
    return record ? (record as OfflineResourceRecord).blob : null;
  } catch {
    return null;
  }
}

export async function removeOfflineResource(ownerId: string, id: string): Promise<void> {
  if (!ownerId || !id) return;
  try {
    const db = await openDb();
    const tx = db.transaction(STORE_NAME, 'readwrite');
    await requestToPromise(tx.objectStore(STORE_NAME).delete(recordKey(ownerId, id)));
  } finally {
    await refreshSlice(ownerId);
  }
}

export async function clearOfflineLibrary(ownerId: string): Promise<void> {
  if (!ownerId) return;
  ownerGeneration.set(ownerId, (ownerGeneration.get(ownerId) ?? 0) + 1);
  try {
    const db = await openDb();
    // One read-write transaction both finds and removes the owner's rows; a
    // concurrent write either commits before this cursor or is cancelled by
    // the generation check above. Other owners' saved files are untouched.
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const request = tx.objectStore(STORE_NAME).index(OWNER_INDEX).openCursor(IDBKeyRange.only(ownerId));
    request.onsuccess = () => {
      const cursor = request.result;
      if (cursor) { cursor.delete(); cursor.continue(); }
    };
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Could not clear offline files.'));
      tx.onabort = () => reject(tx.error ?? new Error('Offline cleanup was cancelled.'));
    });
  } finally {
    const slice = getSlice(ownerId);
    slice.snapshot = metasToSnapshot([]);
    emitSlice(ownerId);
  }
}

/* ----------------------------------------------------------------- hook */

export function useOfflineLibrary(ownerId: string | null | undefined): OfflineLibrarySnapshot & {
  save: (item: AcademicResource, blob?: Blob) => Promise<OfflineResourceMeta>;
  remove: (id: string) => Promise<void>;
  clear: () => Promise<void>;
} {
  const uid = ownerId ?? '';
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (!uid) return () => undefined;
      const slice = getSlice(uid);
      slice.listeners.add(onChange);
      ensureLoaded(uid);
      return () => {
        slice.listeners.delete(onChange);
      };
    },
    [uid],
  );
  const getSnapshot = useCallback(
    () => (uid ? getSlice(uid).snapshot : EMPTY_SNAPSHOT),
    [uid],
  );
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, () => EMPTY_SNAPSHOT);

  const save = useCallback(
    (item: AcademicResource, blob?: Blob) => saveResourceOffline(uid, item, blob),
    [uid],
  );
  const remove = useCallback((id: string) => removeOfflineResource(uid, id), [uid]);
  const clear = useCallback(() => clearOfflineLibrary(uid), [uid]);

  return { ...snapshot, save, remove, clear };
}
