// Upload failure reporting, exercised against a stubbed fetch.
//
// The regression this guards: before the fix, every failure below surfaced as
// the same generic copy, so a missing B2 CORS rule (presign 200, PUT blocked at
// preflight) was indistinguishable from an expired session.
import test from 'node:test';
import assert from 'node:assert/strict';

import { uploadMediaBlob } from '../src/lib/uploadMedia.ts';
import { friendlyEntryError } from '../src/utils/entryErrors.ts';
import {
  UPLOAD_NETWORK_BLOCKED,
  UPLOAD_NOT_CONFIGURED,
  UPLOAD_REJECTED_BY_STORAGE,
  UPLOAD_SESSION_EXPIRED,
} from '../src/lib/uploadErrors.ts';

const BLOB = new Blob(['avatar-bytes'], { type: 'image/jpeg' });
const PRESIGN_OK = {
  uploadUrl: 'https://s3.us-west-004.backblazeb2.com/gsu-connect-media/avatars/u1/x.jpg?sig=1',
  key: 'avatars/u1/x.jpg',
  publicUrl: 'https://media.gsuconnect.com/avatars/u1/x.jpg',
  method: 'PUT',
  expiresIn: 300,
};

/** Runs the upload with a stubbed fetch, returning the thrown message. */
async function run(presign, put) {
  const prior = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, init = {}) => {
    calls.push({ url: String(url), method: init.method, headers: init.headers });
    const isPresign = String(url).startsWith('/api/media/presign');
    return isPresign ? presign() : put();
  };
  try {
    await uploadMediaBlob(BLOB, { bucket: 'avatars', path: 'u1/x.jpg', contentType: 'image/jpeg' });
    return { ok: true, calls };
  } catch (error) {
    return { ok: false, message: error.message, name: error.name, status: error.presignStatus, calls };
  } finally {
    globalThis.fetch = prior;
  }
}

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

test('happy path: presign then PUT with only the signed content-type header', async () => {
  const result = await run(() => json(PRESIGN_OK), () => new Response(null, { status: 200 }));
  assert.equal(result.ok, true);

  const [presign, put] = result.calls;
  assert.equal(presign.method, 'POST');
  assert.equal(presign.headers['Content-Type'], 'application/json');
  assert.equal(put.method, 'PUT');
  // Exactly one header: content-type is signed, so adding a header (or changing
  // this value) would break the signature. No Authorization, no x-amz-*.
  assert.deepEqual(put.headers, { 'Content-Type': 'image/jpeg' });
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
});

test('a 401 from presign asks the person to sign in again', async () => {
  const result = await run(() => json({ error: 'Sign in to upload files' }, 401), () => new Response(null, { status: 200 }));
  assert.equal(result.message, UPLOAD_SESSION_EXPIRED);
  assert.equal(result.status, 401);
  assert.equal(friendlyEntryError(new Error(result.message), 'fallback'), UPLOAD_SESSION_EXPIRED);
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
