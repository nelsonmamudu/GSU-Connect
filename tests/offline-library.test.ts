import test from 'node:test';
import assert from 'node:assert/strict';
import {
  fetchResourceBlob,
  isOfflineLibrarySupported,
  OFFLINE_LIBRARY_MAX_BYTES,
  OFFLINE_LIBRARY_MAX_FILES,
  offlineSaveErrorMessage,
  selectOfflineEvictions,
} from '../src/lib/offlineLibrary';

const MB = 1024 * 1024;

test('LRU eviction removes oldest saves until the byte budget fits', () => {
  const existing = [
    { id: 'oldest', fileSizeBytes: 20 * MB, savedAt: 100 },
    { id: 'middle', fileSizeBytes: 20 * MB, savedAt: 200 },
    { id: 'newest', fileSizeBytes: 15 * MB, savedAt: 300 },
  ];
  // 55 MB existing + 10 MB incoming = 65 MB > 60 MB: evict only `oldest`.
  assert.deepEqual(selectOfflineEvictions(existing, 'incoming', 10 * MB), ['oldest']);
  // 55 MB existing + 40 MB incoming = 95 MB: evict oldest then middle (40+15=55 <= 60).
  assert.deepEqual(selectOfflineEvictions(existing, 'incoming', 40 * MB), ['oldest', 'middle']);
});

test('re-saving an already offline file replaces it instead of counting it twice', () => {
  const existing = [
    { id: 'a', fileSizeBytes: 30 * MB, savedAt: 100 },
    { id: 'b', fileSizeBytes: 25 * MB, savedAt: 200 },
  ];
  // Replacing `a` (30 MB) with a fresh 30 MB copy leaves 55 MB: nothing evicted.
  assert.deepEqual(selectOfflineEvictions(existing, 'a', 30 * MB), []);
});

test('file-count cap is enforced alongside the byte cap', () => {
  const existing = Array.from({ length: OFFLINE_LIBRARY_MAX_FILES }, (_, index) => ({
    id: `f${index}`,
    fileSizeBytes: 1024,
    savedAt: index,
  }));
  const evicted = selectOfflineEvictions(existing, 'new-file', 1024);
  assert.deepEqual(evicted, ['f0']);
});

test('an oversized single file evicts everything else and is rejected by its own size guard', () => {
  assert.ok(OFFLINE_LIBRARY_MAX_BYTES === 60 * MB);
  const existing = [
    { id: 'a', fileSizeBytes: 10 * MB, savedAt: 1 },
    { id: 'b', fileSizeBytes: 10 * MB, savedAt: 2 },
  ];
  assert.deepEqual(selectOfflineEvictions(existing, 'huge', 61 * MB), ['a', 'b']);
});

test('quota errors explain phone storage instead of leaking DOMException text', () => {
  const quota = new DOMException('quota', 'QuotaExceededError');
  assert.match(offlineSaveErrorMessage(quota), /out of storage space/i);
  assert.equal(offlineSaveErrorMessage(new Error('Network down')), 'Network down');
});

test('offline fetch refuses network URLs while offline and rejects empty sources', async () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: { onLine: false },
  });
  try {
    await assert.rejects(
      () => fetchResourceBlob('https://media.gsuconnect.com/resources/u/pq.pdf'),
      /You are offline/,
    );
  } finally {
    if (original) Object.defineProperty(globalThis, 'navigator', original);
    else delete (globalThis as { navigator?: unknown }).navigator;
  }
  await assert.rejects(() => fetchResourceBlob(''), /no file attached/i);
  assert.equal(isOfflineLibrarySupported(), false);
});

test('data: URLs decode into Blobs without network', async () => {
  const blob = await fetchResourceBlob('data:text/plain;base64,' + Buffer.from('hello GSU').toString('base64'));
  assert.equal(await blob.text(), 'hello GSU');
  await assert.rejects(() => fetchResourceBlob('data:text/plain;base64,'), /empty/i);
});
