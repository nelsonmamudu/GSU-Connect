// POST /api/media/presign — contract tests.
//
// The handler is exercised against a stubbed Supabase Auth surface, so these
// assertions cover the decisions that matter and never touch B2: who may
// upload, which key is issued, what the client receives, and — the regression
// that caused every production upload to fail with "session expired" — which
// Supabase project the token is validated against.
import test from 'node:test';
import assert from 'node:assert/strict';
import handler from '../api/media/presign.js';

const SERVICE_KEY = 'fixture-service-role';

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

const UPLOAD = { filename: 'me.png', contentType: 'image/png', bucket: 'avatars', path: 'me/me.png' };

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

test('issues a presigned PUT the browser can send straight to B2', async () => {
  configure();
  const stub = stubFetch({ userId: 'abc-123' });
  try {
    const res = await call({ body: UPLOAD });
    assert.equal(res.statusCode, 200);

    const { uploadUrl, method, key, publicUrl, contentType, expiresIn } = res.body;
    assert.equal(method, 'PUT');
    assert.equal(key, 'avatars/abc-123/me/me.png', 'the caller own folder is the first segment');
    assert.equal(contentType, 'image/png');
    assert.equal(expiresIn, 300);

    const url = new URL(uploadUrl);
    assert.equal(url.hostname, 's3.us-west-004.backblazeb2.com', 'upload URL must point at B2');
    assert.equal(url.pathname, '/gsu-connect-media/avatars/abc-123/me/me.png');
    assert.equal(url.searchParams.get('X-Amz-Algorithm'), 'AWS4-HMAC-SHA256');
    assert.equal(url.searchParams.get('X-Amz-SignedHeaders'), 'content-type;host');
    assert.equal(url.searchParams.get('X-Amz-Content-Sha256'), 'UNSIGNED-PAYLOAD');
    assert.match(url.searchParams.get('X-Amz-Signature') || '', /^[0-9a-f]{64}$/);

    assert.equal(publicUrl, 'https://media.gsuconnect.com/avatars/abc-123/me/me.png');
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

test('sanitises the path so it cannot escape the bucket prefix', async () => {
  configure();
  const stub = stubFetch();
  try {
    const res = await call({ body: { ...UPLOAD, path: '../../etc/../secrets/./passwd.png' } });
    assert.equal(res.statusCode, 200);
    assert.ok(res.body.key.startsWith('avatars/'), res.body.key);
    assert.ok(!res.body.key.includes('..'), res.body.key);
    assert.ok(!new URL(res.body.uploadUrl).pathname.includes('..'), 'no traversal in the signed path');
  } finally {
    stub.restore();
  }
});

test('generates a random key when no path is given', async () => {
  configure();
  const stub = stubFetch();
  try {
    const res = await call({ body: { filename: 'me.png', contentType: 'image/png', bucket: 'avatars' } });
    assert.equal(res.statusCode, 200);
    assert.match(res.body.key, /^avatars\/user-1\/[0-9a-f-]{36}-me\.png$/);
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
    assert.equal(res.body.key, 'avatars/user-1/someone-else/avatar.png');
    assert.ok(res.body.key.startsWith('avatars/user-1/'), res.body.key);
  } finally {
    stub.restore();
  }
});

test('refuses every bucket but avatars for an account that is not approved', async () => {
  configure();
  const stub = stubFetch({ approved: false });
  try {
    const chatMedia = await call({ body: { ...UPLOAD, bucket: 'chat-media', path: 'user-1/photo.png' } });
    assert.equal(chatMedia.statusCode, 403);
    const resource = await call({ body: { ...UPLOAD, bucket: 'resources', path: 'user-1/notes.pdf' } });
    assert.equal(resource.statusCode, 403);
    const avatar = await call({ body: UPLOAD });
    assert.equal(avatar.statusCode, 200, 'sign-up still needs the profile photo');
    assert.ok(avatar.body.key.startsWith('avatars/user-1/'));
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

test('rejects a MIME type outside the target bucket allowlist', async () => {
  configure(); const stub = stubFetch();
  try {
    for (const body of [
      {...UPLOAD, contentType:'text/html'},
      {...UPLOAD, contentType:'application/pdf'},
      {...UPLOAD, bucket:'resources', contentType:'application/octet-stream'},
    ]) assert.equal((await call({body})).statusCode,400);
  } finally {stub.restore();}
});
