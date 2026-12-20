import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

// Cache-hit and denial paths do not instantiate the upstream signer.
const source = (await readFile(new URL('../cloudflare/media-worker/index.js', import.meta.url), 'utf8'))
  .replace("import { AwsClient } from 'aws4fetch';", 'class AwsClient { async sign(url, init) { return { url, method: init.method, headers: init.headers }; } }');
const { default: worker } = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);

const env = { BUCKET_NAME: 'media', ALLOW_LIST_BUCKET: 'false', CACHE_TTL_SECONDS: '60' };

test('cache hits get nosniff and denied keys cannot reach the cache', async () => {
  const oldCaches = globalThis.caches;
  let lookups = 0;
  globalThis.caches = { default: { match: async () => { lookups++; return new Response('cached'); } } };
  try {
    const hit = await worker.fetch(new Request('https://cdn.example/avatars/a.jpg'), env, {});
    assert.equal(hit.status, 200);
    assert.equal(hit.headers.get('x-content-type-options'), 'nosniff');
    for (const path of [
      '/private/a.jpg',
      '/%70rivate%2fa.jpg',
      '/ID-CARDS/a.jpg',
      '/private%2Fdoc',
      '/quarantine/q1',
      '/%71uarantine%2fq1.png',
      '/QUARANTINE/q1.jpg',
    ]) {
      const result = await worker.fetch(new Request(`https://cdn.example${path}`), env, {});
      assert.equal(result.status, 404, path);
    }
    assert.equal(lookups, 1);
  } finally {
    globalThis.caches = oldCaches;
  }
});


test('cache misses and HEAD responses carry nosniff', async () => {
  const oldCaches = globalThis.caches, oldFetch = globalThis.fetch;
  const writes = [];
  globalThis.caches = { default: { match: async () => null, put: async (_key, value) => writes.push(value) } };
  globalThis.fetch = async () => new Response('synthetic', { headers: { 'Content-Type': 'image/jpeg', ETag: 'synthetic' } });
  const config = { ...env, B2_ENDPOINT: 'example.invalid', B2_REGION: 'test', B2_APPLICATION_KEY_ID: 'test', B2_APPLICATION_KEY: 'test' };
  try {
    const miss = await worker.fetch(new Request('https://cdn.example/avatars/test.jpg'), config, { waitUntil: () => {} });
    assert.equal(miss.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(miss.headers.get('content-type'), 'image/jpeg', 'serves the stored object content type');
    assert.equal(miss.headers.get('x-gsu-cache'), 'MISS');
    const head = await worker.fetch(new Request('https://cdn.example/avatars/test.jpg', { method: 'HEAD' }), config, {});
    assert.equal(head.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(head.headers.get('content-type'), 'image/jpeg');
    assert.equal(await head.text(), '');
    assert.equal(head.headers.get('etag'), null);
  } finally { globalThis.caches = oldCaches; globalThis.fetch = oldFetch; }
});
