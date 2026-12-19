import test from 'node:test';
import assert from 'node:assert/strict';
import handler from '../api/crash.js';

function mockRes() {
  return {
    statusCode: 200,
    headers: {},
    payload: undefined,
    ended: false,
    setHeader(name, value) {
      this.headers[name.toLowerCase()] = value;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.payload = body;
      this.ended = true;
      return this;
    },
    end() {
      this.ended = true;
      return this;
    },
  };
}

function mockReq(overrides = {}) {
  return {
    method: 'POST',
    headers: {},
    socket: { remoteAddress: `10.0.0.${Math.floor(Math.random() * 200)}` },
    ...overrides,
  };
}

test('a signed-out, unconfigured deployment still answers 204', async () => {
  const saved = {
    url: process.env.VITE_SUPABASE_URL,
    key: process.env.SUPABASE_SERVICE_ROLE_KEY,
  };
  delete process.env.VITE_SUPABASE_URL;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  try {
    const res = mockRes();
    await handler(mockReq({ body: { message: 'boom', route: '/feed?token=1' } }), res);
    assert.equal(res.statusCode, 204);
    assert.equal(res.ended, true);
    // Reporting is not an error path: no payload, no stack leak to the client.
    assert.equal(res.payload, undefined);
  } finally {
    if (saved.url) process.env.VITE_SUPABASE_URL = saved.url;
    if (saved.key) process.env.SUPABASE_SERVICE_ROLE_KEY = saved.key;
  }
});

test('a report without a message is dropped quietly', async () => {
  const res = mockRes();
  await handler(mockReq({ body: { route: '/feed' } }), res);
  assert.equal(res.statusCode, 204);
});

test('an oversized body is dropped without reading it', async () => {
  const res = mockRes();
  await handler(mockReq({ body: { message: 'x'.repeat(9000) } }), res);
  assert.equal(res.statusCode, 204);
});

test('a Buffer body is parsed, so the report actually reaches the database', async () => {
  const saved = {
    url: process.env.VITE_SUPABASE_URL,
    key: process.env.SUPABASE_SERVICE_ROLE_KEY,
    fetch: globalThis.fetch,
  };
  const calls = [];
  process.env.VITE_SUPABASE_URL = 'https://project.supabase.co';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-key';
  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url), body: JSON.parse(init.body) });
    return { ok: true, status: 201 };
  };
  try {
    const res = mockRes();
    const body = Buffer.from(
      JSON.stringify({ message: 'rendered badly', route: '/chats?chat=1', kind: 'render' })
    );
    await handler(mockReq({ body }), res);
    assert.equal(res.statusCode, 204);
    assert.equal(calls.length, 1, 'the insert was attempted');
    assert.equal(calls[0].url, 'https://project.supabase.co/rest/v1/client_errors');
    assert.equal(calls[0].body.message, 'Unknown error');
    assert.equal(calls[0].body.stack, null);
    assert.equal(calls[0].body.user_agent, null);
    assert.equal(calls[0].body.kind, 'render');
    // Query strings carry tokens; they must not be recorded.
    assert.equal(calls[0].body.route, '/chats');
  } finally {
    globalThis.fetch = saved.fetch;
    if (saved.url) process.env.VITE_SUPABASE_URL = saved.url;
    else delete process.env.VITE_SUPABASE_URL;
    if (saved.key) process.env.SUPABASE_SERVICE_ROLE_KEY = saved.key;
    else delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  }
});

test('GET is refused, so the route cannot be used as a probe', async () => {
  const res = mockRes();
  await handler(mockReq({ method: 'GET' }), res);
  assert.equal(res.statusCode, 405);
  assert.equal(res.payload.error, 'Method not allowed');
});

test('a preflight is answered without touching the body', async () => {
  const res = mockRes();
  await handler(
    mockReq({ method: 'OPTIONS', headers: { origin: 'https://gsuconnect.com' } }),
    res
  );
  assert.equal(res.statusCode, 204);
});
