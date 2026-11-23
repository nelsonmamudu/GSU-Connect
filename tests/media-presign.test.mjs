// POST /api/media/presign — contract tests.
//
// The handler is exercised against a stubbed Supabase Auth/PostgREST surface, so
// these assertions cover the decisions that matter and never touch B2:
// who may upload, which key is issued, and what the client receives.
import test from 'node:test';
import assert from 'node:assert/strict';
import handler from '../api/media/presign.js';

const SERVICE_KEY = 'fixture-service-role';

function stubFetch({ userId = 'user-1', status = 'approved', authFails = false } = {}) {
  const calls = [];
  const prior = globalThis.fetch;
  globalThis.fetch = async (input, init = {}) => {
    const url = String(input);
    calls.push({ url, method: init.method });
    if (url.includes('/auth/v1/user')) {
      if (authFails) return Response.json({ message: 'invalid token' }, { status: 401 });
      return Response.json({ id: userId, aud: 'authenticated' });
    }
    if (url.includes('/rest/v1/profiles')) {
      return Response.json(status === null ? null : { status });
    }
    throw new Error(`Unexpected request: ${url}`);
  };
  return { calls, restore: () => { globalThis.fetch = prior; } };
}

function mockRes() {
  return {
    headers: {},
    setHeader(name, value) { this.headers[name] = value; },
    status(code) { this.code = code; return this; },
    json(body) { this.body = body; return this; },
  };
}

function configure(overrides = {}) {
  process.env.VITE_SUPABASE_URL = 'https://fixture.supabase.test';
  process.env.VITE_SUPABASE_ANON_KEY = 'fixture-anon';
  process.env.SUPABASE_SERVICE_ROLE_KEY = SERVICE_KEY;
  process.env.B2_ENDPOINT = 'https://s3.us-west-004.backblazeb2.com';
  process.env.B2_REGION = 'us-west-004';
  process.env.B2_KEY_ID = 'fixture-key-id';
  process.env.B2_APPLICATION_KEY = 'fixture-application-key';
  process.env.B2_BUCKET_NAME = 'gsu-connect-media';
  process.env.B2_PUBLIC_BASE_URL = 'https://media.gsuconnect.com/';
  for (const [key, value] of Object.entries(overrides)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
}

function call({ method = 'POST', token = 'valid-token', body } = {}) {
  const res = mockRes();
  const req = { method, headers: token ? { authorization: `Bearer ${token}` } : {}, body };
  return handler(req, res).then(() => res);
}

test('rejects non-POST requests', async () => {
  configure();
  const res = await call({ method: 'GET', body: {} });
  assert.equal(res.code, 405);
  assert.equal(res.headers.Allow, 'POST');
});

test('requires a bearer token', async () => {
  configure();
  const res = await call({ token: '', body: { purpose: 'avatar', contentType: 'image/jpeg', size: 1000 } });
  assert.equal(res.code, 401);
});

test('rejects a token Supabase does not accept', async () => {
  configure();
  const stub = stubFetch({ authFails: true });
  try {
    const res = await call({ body: { purpose: 'avatar', contentType: 'image/jpeg', size: 1000 } });
    assert.equal(res.code, 401);
  } finally {
    stub.restore();
  }
});

test('issues a presigned PUT scoped to the caller and purpose', async () => {
  configure();
  const stub = stubFetch({ userId: 'abc-123', status: 'approved' });
  try {
    const res = await call({
      body: { purpose: 'avatar', contentType: 'image/jpeg; charset=binary', size: 1024, filename: '../../etc/passwd.jpg' },
    });
    assert.equal(res.code, 200);

    const { uploadUrl, fileUrl, key } = res.body;
    assert.match(key, /^avatars\/abc-123\/[0-9a-f-]{36}\.jpg$/);
    assert.equal(
      new URL(uploadUrl).hostname,
      's3.us-west-004.backblazeb2.com',
      'upload URL must point straight at B2'
    );
    assert.ok(new URL(uploadUrl).pathname.endsWith(`/gsu-connect-media/${key}`));
    assert.equal(fileUrl, `https://media.gsuconnect.com/${key}`);
    assert.deepEqual(res.body.headers, { 'Content-Type': 'image/jpeg' });
    assert.equal(res.body.method, 'PUT');
    assert.ok(Date.parse(res.body.expiresAt) > Date.now());
  } finally {
    stub.restore();
  }
});

test('signs content-type so the browser cannot swap the declared type', async () => {
  configure();
  const stub = stubFetch();
  try {
    const res = await call({ body: { purpose: 'chat', contentType: 'application/pdf', size: 2048 } });
    assert.equal(res.code, 200);
    const signed = new URL(res.body.uploadUrl).searchParams.get('X-Amz-SignedHeaders');
    assert.match(signed, /content-type/);
  } finally {
    stub.restore();
  }
});

test('never signs the SDK default CRC32 checksum that B2 rejects', async () => {
  configure();
  const stub = stubFetch();
  try {
    const res = await call({ body: { purpose: 'resource', contentType: 'application/pdf', size: 2048 } });
    const params = new URL(res.body.uploadUrl).searchParams;
    assert.equal(params.get('x-amz-sdk-checksum-algorithm'), null);
    assert.equal(params.get('x-amz-checksum-crc32'), null);
  } finally {
    stub.restore();
  }
});

test('pending applicants may attach evidence but not post media', async () => {
  configure();
  let stub = stubFetch({ status: 'pending' });
  try {
    const proof = await call({ body: { purpose: 'proof', contentType: 'image/png', size: 4096 } });
    assert.equal(proof.code, 200);
    assert.match(proof.body.key, /^private\/id-cards\/user-1\/[0-9a-f-]{36}\.png$/);
    // Proofs must not be addressable through the public media host.
    assert.equal(proof.body.fileUrl, null);

    const avatar = await call({ body: { purpose: 'avatar', contentType: 'image/png', size: 4096 } });
    assert.equal(avatar.code, 403);
  } finally {
    stub.restore();
  }
});

test('a rejected or suspended account cannot upload media', async () => {
  configure();
  const stub = stubFetch({ status: 'suspended' });
  try {
    const res = await call({ body: { purpose: 'campus', contentType: 'video/mp4', size: 4096 } });
    assert.equal(res.code, 403);
  } finally {
    stub.restore();
  }
});

test('an unreadable profile fails closed for media uploads', async () => {
  configure();
  const stub = stubFetch({ status: null });
  try {
    const avatar = await call({ body: { purpose: 'avatar', contentType: 'image/png', size: 4096 } });
    assert.equal(avatar.code, 403);
  } finally {
    stub.restore();
  }
});

test('refuses types and sizes outside the purpose', async () => {
  configure();
  const stub = stubFetch();
  try {
    const badType = await call({ body: { purpose: 'avatar', contentType: 'application/x-msdownload', size: 4096 } });
    assert.equal(badType.code, 415);

    const tooBig = await call({ body: { purpose: 'avatar', contentType: 'image/jpeg', size: 5 * 1024 * 1024 } });
    assert.equal(tooBig.code, 413);

    const badPurpose = await call({ body: { purpose: 'shell', contentType: 'image/jpeg', size: 4096 } });
    assert.equal(badPurpose.code, 400);
  } finally {
    stub.restore();
  }
});

test('treats an unconfigured deployment as a server error, not a 200', async () => {
  configure({ B2_APPLICATION_KEY: undefined });
  const stub = stubFetch();
  try {
    const res = await call({ body: { purpose: 'avatar', contentType: 'image/jpeg', size: 1000 } });
    assert.equal(res.code, 500);
    assert.equal(res.body.error, 'Server not configured');
  } finally {
    stub.restore();
  }
});
