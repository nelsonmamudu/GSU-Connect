// Upload failure reporting and the presign → PUT → verify flow, exercised
// against a stubbed fetch.
//
// The regression this guards: before the fix, every failure below surfaced as
// the same generic copy, so a missing B2 CORS rule (presign 200, PUT blocked at
// preflight) was indistinguishable from an expired session. The flow tests also
// pin that uploadMediaBlob waits for verify and returns only the final URL.
import test from 'node:test';
import assert from 'node:assert/strict';

import { uploadMediaBlob } from '../src/lib/uploadMedia.ts';
import { friendlyEntryError } from '../src/utils/entryErrors.ts';
import {
  UPLOAD_NETWORK_BLOCKED,
  UPLOAD_NOT_CONFIGURED,
  UPLOAD_REJECTED_BY_STORAGE,
  UPLOAD_SESSION_EXPIRED,
  UPLOAD_TOO_LARGE,
  UPLOAD_UNSUPPORTED_TYPE,
} from '../src/lib/uploadErrors.ts';

const BLOB = new Blob(['avatar-bytes'], { type: 'image/jpeg' });
const PRESIGN_OK = {
  uploadUrl: 'https://s3.us-west-004.backblazeb2.com/gsu-connect-media/quarantine/q1?sig=1',
  quarantineKey: 'quarantine/q1',
  uploadToken: 'upload-token-1.signature',
  contentType: 'image/jpeg',
  method: 'PUT',
  expiresIn: 300,
};
const VERIFY_OK = {
  key: 'avatars/u1/final.jpg',
  publicUrl: 'https://media.gsuconnect.com/avatars/u1/final.jpg',
  contentType: 'image/jpeg',
  size: 12,
};

/** Runs the upload with a stubbed fetch, returning the thrown message. */
async function run(presign, put, verify = () => json(VERIFY_OK)) {
  const prior = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, init = {}) => {
    const target = String(url);
    calls.push({ url: target, method: init.method, headers: init.headers, body: init.body });
    if (target.startsWith('/api/media/presign')) return presign();
    if (target.startsWith('/api/media/verify')) return verify();
    return put();
  };
  try {
    const result = await uploadMediaBlob(BLOB, {
      bucket: 'avatars',
      path: 'u1/x.jpg',
      contentType: 'image/jpeg',
    });
    return { ok: true, calls, result };
  } catch (error) {
    return { ok: false, message: error.message, name: error.name, status: error.presignStatus, calls };
  } finally {
    globalThis.fetch = prior;
  }
}

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

test('happy path: presign, PUT, then verify returns the final public URL', async () => {
  const result = await run(() => json(PRESIGN_OK), () => new Response(null, { status: 200 }));
  assert.equal(result.ok, true);
  assert.equal(result.result.url, VERIFY_OK.publicUrl);
  assert.equal(result.result.key, VERIFY_OK.key);

  const [presign, put, verify] = result.calls;
  assert.equal(presign.method, 'POST');
  assert.equal(presign.headers['Content-Type'], 'application/json');
  assert.equal(JSON.parse(String(presign.body)).size, BLOB.size);
  assert.equal(put.method, 'PUT');
  // Exactly one header: content-type is signed, so adding a header (or changing
  // this value) would break the signature. No Authorization, no x-amz-*.
  assert.deepEqual(put.headers, { 'Content-Type': 'image/jpeg' });
  assert.equal(verify.method, 'POST');
  assert.equal(verify.headers['Content-Type'], 'application/json');
  assert.equal(JSON.parse(String(verify.body)).uploadToken, PRESIGN_OK.uploadToken);
});

test('a presign response without a public URL does not short-circuit verify', async () => {
  const result = await run(
    () => json({ ...PRESIGN_OK, publicUrl: 'https://media.gsuconnect.com/avatars/u1/stale.jpg' }),
    () => new Response(null, { status: 200 }),
    () => json(VERIFY_OK)
  );
  assert.equal(result.ok, true);
  assert.equal(result.result.url, VERIFY_OK.publicUrl);
  assert.equal(result.calls.length, 3, 'verify still runs for a presign response with stale fields');
});

test('a CORS-blocked PUT is reported as unreachable, not as a storage rejection', async () => {
  // What a browser does when the B2 preflight is refused: fetch rejects with a
  // TypeError and there is no HTTP status to inspect.
  const result = await run(
    () => json(PRESIGN_OK),
    () => {
      throw new TypeError('Failed to fetch');
    }
  );
  assert.equal(result.ok, false);
  assert.equal(result.message, UPLOAD_NETWORK_BLOCKED);
  assert.equal(result.name, 'UploadError');
  // The message must survive the app's allowlist filter.
  assert.equal(friendlyEntryError(new Error(result.message), 'Failed to upload profile picture.'), UPLOAD_NETWORK_BLOCKED);
});

test('a 403 from storage is reported as storage rejecting the upload', async () => {
  const result = await run(
    () => json(PRESIGN_OK),
    () => new Response('<Error><Code>AccessDenied</Code></Error>', { status: 403 })
  );
  assert.equal(result.message, UPLOAD_REJECTED_BY_STORAGE);
  assert.equal(friendlyEntryError(new Error(result.message), 'fallback'), UPLOAD_REJECTED_BY_STORAGE);
  assert.equal(result.calls.length, 2, 'verify must not run after a failed PUT');
});

test('a 401 from presign asks the person to sign in again', async () => {
  const result = await run(() => json({ error: 'Sign in to upload files' }, 401), () => new Response(null, { status: 200 }));
  assert.equal(result.message, UPLOAD_SESSION_EXPIRED);
  assert.equal(result.status, 401);
  assert.equal(friendlyEntryError(new Error(result.message), 'fallback'), UPLOAD_SESSION_EXPIRED);
});

test('verify rejections map to safe size and type messages', async () => {
  const tooLarge = await run(
    () => json(PRESIGN_OK),
    () => new Response(null, { status: 200 }),
    () => json({ error: 'oversize' }, 413)
  );
  assert.equal(tooLarge.message, UPLOAD_TOO_LARGE);
  assert.equal(friendlyEntryError(new Error(tooLarge.message), 'fallback'), UPLOAD_TOO_LARGE);

  const badType = await run(
    () => json(PRESIGN_OK),
    () => new Response(null, { status: 200 }),
    () => json({ error: 'bad type' }, 415)
  );
  assert.equal(badType.message, UPLOAD_UNSUPPORTED_TYPE);
  assert.equal(friendlyEntryError(new Error(badType.message), 'fallback'), UPLOAD_UNSUPPORTED_TYPE);
});

test('an unconfigured endpoint is not reported as an expired session', async () => {
  const result = await run(
    () => json({ error: 'Media storage is not configured' }, 503),
    () => new Response(null, { status: 200 })
  );
  assert.equal(result.message, UPLOAD_NOT_CONFIGURED);
  assert.notEqual(result.message, UPLOAD_SESSION_EXPIRED);
});

test('server error detail is never echoed into user-facing copy', async () => {
  const result = await run(
    () => json({ error: 'B2_WRITE_SECRET_ACCESS_KEY is invalid for bucket gsu-connect-media' }, 500),
    () => new Response(null, { status: 200 })
  );
  assert.equal(result.message, UPLOAD_NOT_CONFIGURED);
  assert.ok(!/B2_|bucket|gsu-connect-media/.test(result.message));
});

test('a presign response without an uploadUrl fails before any PUT', async () => {
  const result = await run(() => json({ key: 'avatars/u1/x.jpg' }), () => new Response(null, { status: 200 }));
  assert.equal(result.ok, false);
  assert.equal(result.calls.length, 1, 'must not attempt the PUT');
});

test('a presign response without an uploadToken fails before any PUT', async () => {
  const { uploadToken, ...withoutToken } = PRESIGN_OK;
  assert.ok(uploadToken);
  const result = await run(() => json(withoutToken), () => new Response(null, { status: 200 }));
  assert.equal(result.ok, false);
  assert.equal(result.calls.length, 1, 'must not attempt the PUT');
});

test('photo uploads keep their thumbnail and media_assets row', async () => {
  const { uploadPublicMedia } = await import('../src/lib/mediaStorage.ts');
  // Just enough canvas for prepareImageVariants.
  class Bitmap { constructor() { this.width = 2000; this.height = 1000; } close() {} }
  const canvas = () => ({
    getContext: () => ({ fillRect() {}, drawImage() {} }),
    toBlob: (done) => done(new Blob(['jpeg'], { type: 'image/jpeg' })),
    toDataURL: () => 'data:image/jpeg;base64,AA==',
  });
  const stubs = {
    createImageBitmap: async () => new Bitmap(),
    ImageBitmap: Bitmap,
    HTMLImageElement: class {},
    document: { createElement: canvas },
  };
  const before = Object.fromEntries(Object.keys(stubs).map((name) => [name, globalThis[name]]));
  Object.assign(globalThis, stubs);
  const priorFetch = globalThis.fetch;
  let uploads = 0;
  globalThis.fetch = async (url) => {
    const target = String(url);
    if (target.startsWith('/api/media/presign')) return json(PRESIGN_OK);
    if (target.startsWith('/api/media/verify')) {
      uploads += 1;
      return json({ ...VERIFY_OK, key: `avatars/u1/${uploads}.jpg`, publicUrl: `https://media.test/${uploads}.jpg` });
    }
    return new Response(null, { status: 200 });
  };
  const rows = [];
  const client = { from: (table) => ({ insert: async (row) => { rows.push({ table, row }); return {}; } }) };
  try {
    const photo = new Blob([new Uint8Array(64 * 1024)], { type: 'image/jpeg' });
    const result = await uploadPublicMedia(client, photo, { bucket: 'avatars', path: 'u1/me.jpg' });
    assert.equal(uploads, 2, 'medium and thumbnail');
    assert.equal(result.url, 'https://media.test/1.jpg');
    assert.equal(rows.length, 1);
    assert.equal(rows[0].table, 'media_assets');
    assert.equal(rows[0].row.key, 'avatars/u1/1.jpg');
    assert.equal(rows[0].row.thumb_key, 'avatars/u1/2.jpg');
    assert.equal(rows[0].row.width, 2000);
  } finally {
    globalThis.fetch = priorFetch;
    Object.assign(globalThis, before);
  }
});

test('the service uploads public media through the variant path', async () => {
  const { readFileSync } = await import('node:fs');
  const service = readFileSync(new URL('../src/services/supabaseService.ts', import.meta.url), 'utf8');
  const helper = service.slice(service.indexOf('async function uploadToStorageBucket'));
  assert.match(helper.slice(0, helper.indexOf('\n}')), /uploadPublicMedia\(supabase/);
});

test('camera recordings are uploaded under their bare media type', async () => {
  const prior = globalThis.fetch;
  let declared, sent;
  globalThis.fetch = async (url, init = {}) => {
    const target = String(url);
    if (target.startsWith('/api/media/presign')) {
      declared = JSON.parse(init.body).contentType;
      return json({ ...PRESIGN_OK, contentType: declared });
    }
    if (target.startsWith('/api/media/verify')) return json(VERIFY_OK);
    sent = init.headers['Content-Type'];
    return new Response(null, { status: 200 });
  };
  try {
    const clip = new Blob(['webm'], { type: 'video/webm;codecs=vp9' });
    await uploadMediaBlob(clip, { bucket: 'chat-media', path: 'u1/clip.webm' });
    assert.equal(declared, 'video/webm');
    assert.equal(sent, 'video/webm');
  } finally {
    globalThis.fetch = prior;
  }
});
