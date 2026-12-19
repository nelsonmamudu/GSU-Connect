import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

// Cache-hit and denial paths do not instantiate the upstream signer.
const source = (await readFile(new URL('../cloudflare/media-worker/index.js', import.meta.url), 'utf8'))
  .replace("import { AwsClient } from 'aws4fetch';", 'class AwsClient {}');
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
    for (const path of ['/private/a.jpg', '/%70rivate%2fa.jpg', '/ID-CARDS/a.jpg', '/private%2Fdoc']) {
      const result = await worker.fetch(new Request(`https://cdn.example${path}`), env, {});
      assert.equal(result.status, 404, path);
    }
    assert.equal(lookups, 1);
  } finally {
    globalThis.caches = oldCaches;
  }
});
