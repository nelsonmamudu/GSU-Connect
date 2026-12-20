// POST /api/media/presign — contract tests.
//
// The handler is exercised against a stubbed Supabase Auth surface, so these
// assertions cover the decisions that matter and never touch B2: who may
// upload, which quarantine key is issued, bucket size/type limits, what the
// client receives, and — the regression that caused every production upload to
// fail with "session expired" — which Supabase project the token is validated
// against.
import test from 'node:test';
import assert from 'node:assert/strict';
import handler from '../api/media/presign.js';
import { BUCKET_LIMITS } from '../api/_lib/mediaPolicy.js';

function stubFetch({ userId = 'user-1', authFails = false, approved = true, approvalFails = false } = {}) {
  const calls = [];
  const prior = globalThis.fetch;
  globalThis.fetch = async (input, init = {}) => {
    const url = String(input);
    const headers = init.headers || {};
    calls.push({ url, method: init.method, apikey: headers.apikey, authorization: headers.Authorization });
    if (url.includes('/rest/v1/rpc/is_approved')) {
      if (approvalFails) return Response.json({ message: 'unavailable' }, { status: 503 });
      return Response.json(approved);
    }
    if (url.includes('/auth/v1/user')) {
      if (authFails) return Response.json({ message: 'invalid token' }, { status: 401 });
      return Response.json({ id: userId, aud: 'authenticated' });
    }
    throw new Error(`Unexpected request: ${url}`);
  };
  return { calls, restore: () => { globalThis.fetch = prior; } };
}

function mockRes() {
  return {
    statusCode: 0,
    headers: {},
    setHeader(name, value) { this.headers[name] = value; },
    status(code) { this.statusCode = code; return this; },
    end(text) { this.body = text ? JSON.parse(text) : null; return this; },
  };
}

function tokenPayload(token) {
  return JSON.parse(Buffer.from(String(token).split('.')[0], 'base64url').toString('utf8'));
}

// A key is only an anon key if its `ref` claim matches the project in the URL.
function anonKeyFor(ref, role = 'anon') {
  const b64 = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
  return `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ iss: 'supabase', ref, role })}.signature`;
}

const AUTH_VARS = [
  'VITE_SUPABASE_URL',
  'VITE_SUPABASE_ANON_KEY',
  'SUPABASE_URL',
  'SUPABASE_ANON_KEY',
];

function configure(overrides = {}) {
  for (const name of AUTH_VARS) delete process.env[name];
  process.env.VITE_SUPABASE_URL = 'https://browser.supabase.test';
  process.env.VITE_SUPABASE_ANON_KEY = 'browser-anon';
  process.env.B2_WRITE_ACCESS_KEY_ID = 'fixture-key-id';
  process.env.B2_WRITE_SECRET_ACCESS_KEY = 'fixture-application-key';
  process.env.B2_ENDPOINT = 'https://s3.us-west-004.backblazeb2.com';
  process.env.B2_REGION = 'us-west-004';
  process.env.B2_BUCKET_NAME = 'gsu-connect-media';
  process.env.MEDIA_PUBLIC_BASE_URL = 'https://media.gsuconnect.com/';
  for (const [key, value] of Object.entries(overrides)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
}

async function call({ method = 'POST', token = 'valid-token', body } = {}) {
  const res = mockRes();
  const req = { method, headers: token ? { authorization: `Bearer ${token}` } : {}, body };
  await handler(req, res);
  return res;
}

const UPLOAD = {
  filename: 'me.png',
  contentType: 'image/png',
  bucket: 'avatars',
  path: 'me/me.png',
  size: 1024,
};

test('answers the CORS preflight', async () => {
  configure();
  const res = await call({ method: 'OPTIONS' });
  assert.equal(res.statusCode, 204);
  assert.equal(res.headers.Allow, 'POST, OPTIONS');
});

test('rejects non-POST requests', async () => {
  configure();
  const res = await call({ method: 'GET', body: {} });
  assert.equal(res.statusCode, 405);
  assert.equal(res.headers.Allow, 'POST, OPTIONS');
});

test('requires a bearer token', async () => {
  configure();
  const res = await call({ token: '', body: UPLOAD });
  assert.equal(res.statusCode, 401);
});

test('rejects a token Supabase does not accept', async () => {
  configure();
  const stub = stubFetch({ authFails: true });
  try {
    const res = await call({ body: UPLOAD });
    assert.equal(res.statusCode, 401);
  } finally {
    stub.restore();
  }
});

// The production regression: the unprefixed pair is provisioned by the Vercel
// Supabase integration and points at a different project than the browser app,
// so preferring it rejected every real session.
test('validates the token against the project the browser signs users into', async () => {
  configure({
    SUPABASE_URL: 'https://integration.supabase.test',
    SUPABASE_ANON_KEY: 'integration-anon',
  });
  const stub = stubFetch();
  try {
    const res = await call({ body: UPLOAD });
    assert.equal(res.statusCode, 200);
    const auth = stub.calls.find((c) => c.url.includes('/auth/v1/user'));
    assert.equal(auth.url, 'https://browser.supabase.test/auth/v1/user');
    assert.equal(auth.apikey, 'browser-anon');
  } finally {
    stub.restore();
  }
});

test('never pairs one project url with the other project key', async () => {
  configure({
    VITE_SUPABASE_ANON_KEY: undefined,
    SUPABASE_URL: 'https://integration.supabase.test',
    SUPABASE_ANON_KEY: 'integration-anon',
  });
  const stub = stubFetch();
  try {
    await call({ body: UPLOAD });
    const auth = stub.calls.find((c) => c.url.includes('/auth/v1/user'));
    assert.equal(auth.url, 'https://integration.supabase.test/auth/v1/user');
    assert.equal(auth.apikey, 'integration-anon');
  } finally {
    stub.restore();
  }
});

test('falls back to the unprefixed pair when the VITE pair is absent', async () => {
  configure({
    VITE_SUPABASE_URL: undefined,
    VITE_SUPABASE_ANON_KEY: undefined,
    SUPABASE_URL: 'https://integration.supabase.test',
    SUPABASE_ANON_KEY: 'integration-anon',
  });
  const stub = stubFetch();
  try {
    const res = await call({ body: UPLOAD });
    assert.equal(res.statusCode, 200);
  } finally {
    stub.restore();
  }
});

test('reports 503 when no complete Supabase pair is configured', async () => {
  configure({ VITE_SUPABASE_URL: undefined, VITE_SUPABASE_ANON_KEY: undefined });
  const res = await call({ body: UPLOAD });
  assert.equal(res.statusCode, 503);
});

test('issues a presigned PUT into the quarantine prefix with a signed upload token', async () => {
  configure();
  const stub = stubFetch({ userId: 'abc-123' });
  try {
    const res = await call({ body: UPLOAD });
    assert.equal(res.statusCode, 200);

    const { uploadUrl, method, quarantineKey, uploadToken, contentType, expiresIn } = res.body;
    assert.equal(method, 'PUT');
    assert.match(quarantineKey, /^quarantine\/[0-9a-f-]{36}$/);
    assert.equal(contentType, 'image/png');
    assert.equal(expiresIn, 300);
    assert.equal(res.body.publicUrl, undefined, 'the public URL comes from verify, not presign');

    const url = new URL(uploadUrl);
    assert.equal(url.hostname, 's3.us-west-004.backblazeb2.com', 'upload URL must point at B2');
    assert.equal(url.pathname, `/gsu-connect-media/${quarantineKey}`);
    assert.equal(url.searchParams.get('X-Amz-Algorithm'), 'AWS4-HMAC-SHA256');
    assert.equal(url.searchParams.get('X-Amz-SignedHeaders'), 'content-type;host');
    assert.equal(url.searchParams.get('X-Amz-Content-Sha256'), 'UNSIGNED-PAYLOAD');
    assert.match(url.searchParams.get('X-Amz-Signature') || '', /^[0-9a-f]{64}$/);

    const payload = tokenPayload(uploadToken);
    assert.equal(payload.uid, 'abc-123');
    assert.equal(payload.bucket, 'avatars');
    assert.equal(payload.qkey, quarantineKey);
    assert.match(payload.fkey, /^avatars\/abc-123\/[0-9a-f-]{36}$/);
    assert.equal(payload.ctype, 'image/png');
    assert.equal(payload.size, 1024);
  } finally {
    stub.restore();
  }
});

test('signs a different signature for a different content type', async () => {
  configure();
  const stub = stubFetch();
  try {
    const png = await call({ body: UPLOAD });
    const jpeg = await call({ body: { ...UPLOAD, contentType: 'image/jpeg' } });
    const sig = (res) => new URL(res.body.uploadUrl).searchParams.get('X-Amz-Signature');
    assert.notEqual(sig(png), sig(jpeg), 'content type is a signed header');
  } finally {
    stub.restore();
  }
});

test('rejects an unsupported bucket', async () => {
  configure();
  const stub = stubFetch();
  try {
    const res = await call({ body: { ...UPLOAD, bucket: 'id-cards' } });
    assert.equal(res.statusCode, 400);
  } finally {
    stub.restore();
  }
});

test('rejects a missing or oversized filename', async () => {
  configure();
  const stub = stubFetch();
  try {
    assert.equal((await call({ body: { ...UPLOAD, filename: '' } })).statusCode, 400);
    assert.equal((await call({ body: { ...UPLOAD, filename: 'a'.repeat(121) } })).statusCode, 400);
  } finally {
    stub.restore();
  }
});

test('rejects an invalid content type', async () => {
  configure();
  const stub = stubFetch();
  try {
    const res = await call({ body: { ...UPLOAD, contentType: 'not a mime' } });
    assert.equal(res.statusCode, 400);
  } finally {
    stub.restore();
  }
});

test('enforces the max size for each bucket', async () => {
  configure();
  const stub = stubFetch();
  try {
    const cases = [
      { bucket: 'avatars', filename: 'a.png', contentType: 'image/png' },
      { bucket: 'chat-media', filename: 'a.png', contentType: 'image/png' },
      { bucket: 'resources', filename: 'a.pdf', contentType: 'application/pdf' },
    ];
    for (const item of cases) {
      const limit = BUCKET_LIMITS[item.bucket];
      const atLimit = await call({ body: { ...item, size: limit } });
      assert.equal(atLimit.statusCode, 200, `${item.bucket} accepts the limit`);
      const overLimit = await call({ body: { ...item, size: limit + 1 } });
      assert.equal(overLimit.statusCode, 413, `${item.bucket} rejects one byte over`);
    }
    assert.equal((await call({ body: { ...UPLOAD, size: 0 } })).statusCode, 400);
    assert.equal((await call({ body: { ...UPLOAD, size: undefined } })).statusCode, 400);
    assert.equal((await call({ body: { ...UPLOAD, size: 1024.5 } })).statusCode, 400);
  } finally {
    stub.restore();
  }
});

test('rejects a MIME type outside the target bucket allowlist', async () => {
  configure();
  const stub = stubFetch();
  try {
    for (const body of [
      { ...UPLOAD, contentType: 'text/html' },
      { ...UPLOAD, contentType: 'application/pdf' },
      { ...UPLOAD, bucket: 'chat-media', path: 'x/y', contentType: 'text/plain' },
      { ...UPLOAD, bucket: 'resources', contentType: 'application/octet-stream' },
      { ...UPLOAD, bucket: 'resources', contentType: 'video/mp4' },
    ]) {
      assert.equal((await call({ body })).statusCode, 400, JSON.stringify(body));
    }
  } finally {
    stub.restore();
  }
});

test('ignores the client-supplied path and builds keys on the server', async () => {
  configure();
  const stub = stubFetch({ userId: 'user-1' });
  try {
    const res = await call({ body: { ...UPLOAD, path: '../../etc/../secrets/./passwd.png' } });
    assert.equal(res.statusCode, 200);
    const payload = tokenPayload(res.body.uploadToken);
    assert.ok(res.body.quarantineKey.startsWith('quarantine/'));
    assert.ok(!res.body.quarantineKey.includes('..'));
    assert.match(payload.fkey, /^avatars\/user-1\/[0-9a-f-]{36}$/);
    assert.ok(!payload.fkey.includes('secrets'));
    assert.ok(!new URL(res.body.uploadUrl).pathname.includes('..'), 'no traversal in the signed path');
  } finally {
    stub.restore();
  }
});

test('generates a fresh random quarantine key and final key on every request', async () => {
  configure();
  const stub = stubFetch({ userId: 'user-1' });
  try {
    const first = await call({ body: { filename: 'me.png', contentType: 'image/png', bucket: 'avatars', size: 100 } });
    const second = await call({ body: { filename: 'me.png', contentType: 'image/png', bucket: 'avatars', size: 100 } });
    assert.equal(first.statusCode, 200);
    assert.equal(second.statusCode, 200);
    assert.notEqual(first.body.quarantineKey, second.body.quarantineKey);
    assert.notEqual(tokenPayload(first.body.uploadToken).fkey, tokenPayload(second.body.uploadToken).fkey);
  } finally {
    stub.restore();
  }
});

test('cannot sign a URL inside another account folder', async () => {
  configure();
  const stub = stubFetch({ userId: 'user-1' });
  try {
    const res = await call({ body: { ...UPLOAD, path: 'someone-else/avatar.png' } });
    assert.equal(res.statusCode, 200);
    const payload = tokenPayload(res.body.uploadToken);
    assert.ok(payload.fkey.startsWith('avatars/user-1/'), payload.fkey);
  } finally {
    stub.restore();
  }
});

test('refuses every bucket but avatars for an account that is not approved', async () => {
  configure();
  const stub = stubFetch({ approved: false });
  try {
    const chatMedia = await call({ body: { ...UPLOAD, bucket: 'chat-media', path: 'user-1/photo.png', size: 1024 } });
    assert.equal(chatMedia.statusCode, 403);
    const resource = await call({
      ...UPLOAD,
      body: { ...UPLOAD, bucket: 'resources', filename: 'notes.pdf', contentType: 'application/pdf', path: 'user-1/notes.pdf', size: 1024 },
    });
    assert.equal(resource.statusCode, 403);
    const avatar = await call({ body: UPLOAD });
    assert.equal(avatar.statusCode, 200, 'sign-up still needs the profile photo');
    assert.ok(tokenPayload(avatar.body.uploadToken).fkey.startsWith('avatars/user-1/'));
  } finally {
    stub.restore();
  }
});

test('fails closed when the approval check cannot be answered', async () => {
  configure();
  const stub = stubFetch({ approvalFails: true });
  try {
    const res = await call({ body: UPLOAD });
    assert.equal(res.statusCode, 503);
  } finally {
    stub.restore();
  }
});

test('reports 503 when the B2 write keys are missing', async () => {
  configure({ B2_WRITE_ACCESS_KEY_ID: undefined, B2_WRITE_SECRET_ACCESS_KEY: undefined });
  const stub = stubFetch();
  try {
    const res = await call({ body: UPLOAD });
    assert.equal(res.statusCode, 503);
  } finally {
    stub.restore();
  }
});

// The mirror of the production bug, in the other direction: a url from one
// project paired with a key minted for another can never validate a session, so
// it must be reported as a deployment fault rather than "session expired".
test('treats a key from another project as a configuration fault, not an expired session', async () => {
  configure({
    VITE_SUPABASE_URL: 'https://browser.supabase.co',
    VITE_SUPABASE_ANON_KEY: anonKeyFor('someotherproject123'),
    SUPABASE_URL: undefined,
    SUPABASE_ANON_KEY: undefined,
  });
  const stub = stubFetch();
  try {
    const res = await call({ body: UPLOAD });
    assert.equal(res.statusCode, 503, 'a wrong-project key is a server fault');
    assert.equal(
      stub.calls.filter((c) => c.url.includes('/auth/v1/user')).length,
      0,
      'no pointless round trip to a project that cannot accept the key'
    );
  } finally {
    stub.restore();
  }
});

test('accepts a matching project/key pair', async () => {
  configure({
    VITE_SUPABASE_URL: 'https://browser.supabase.co',
    VITE_SUPABASE_ANON_KEY: anonKeyFor('browser'),
  });
  const stub = stubFetch();
  try {
    const res = await call({ body: UPLOAD });
    assert.equal(res.statusCode, 200);
  } finally {
    stub.restore();
  }
});
