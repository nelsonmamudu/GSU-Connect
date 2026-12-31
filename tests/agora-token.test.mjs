// POST /api/agora/token — contract tests with fake Supabase and Agora values.
// The real App Certificate is never read, printed or returned here.
import test from 'node:test';
import assert from 'node:assert/strict';
import handler, { numericUidForUser, parseTokenRequest } from '../api/agora/token.js';

const APP_ID = '0123456789abcdef0123456789abcdef';
const CERT = 'fedcba9876543210fedcba9876543210';
const CALL_ID = '11111111-1111-4111-8111-111111111111';
const LIVE_ID = '22222222-2222-4222-8222-222222222222';
const ALICE = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const BOB = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

function compact(id) {
  return id.replace(/-/g, '');
}

function configure(overrides = {}) {
  const previous = {};
  const values = {
    VITE_SUPABASE_URL: 'https://browser.supabase.test',
    VITE_SUPABASE_ANON_KEY: 'browser-anon',
    AGORA_APP_ID: APP_ID,
    AGORA_APP_CERTIFICATE: CERT,
    ...overrides,
  };
  for (const key of ['VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY', 'SUPABASE_URL', 'SUPABASE_ANON_KEY', 'AGORA_APP_ID', 'AGORA_APP_CERTIFICATE', 'VITE_AGORA_APP_ID']) {
    previous[key] = process.env[key];
    if (key in values) {
      if (values[key] === undefined) delete process.env[key];
      else process.env[key] = values[key];
    } else {
      delete process.env[key];
    }
  }
  return () => {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  };
}

function stubFetch({ userId = ALICE, authFails = false, calls = [], rooms = [], restFails = false } = {}) {
  const callsLog = [];
  const prior = globalThis.fetch;
  globalThis.fetch = async (input, init = {}) => {
    const url = String(input);
    const headers = init.headers || {};
    callsLog.push({
      url,
      method: init.method,
      apikey: headers.apikey,
      authorization: headers.Authorization,
    });
    if (url.includes('/auth/v1/user')) {
      if (authFails) return new Response(JSON.stringify({ msg: 'invalid' }), { status: 401 });
      return new Response(JSON.stringify({ id: userId }), { status: 200 });
    }
    if (url.includes('/rest/v1/calls')) {
      if (restFails) return new Response('{}', { status: 503 });
      return new Response(JSON.stringify(calls), { status: 200 });
    }
    if (url.includes('/rest/v1/live_rooms')) {
      if (restFails) return new Response('{}', { status: 503 });
      return new Response(JSON.stringify(rooms), { status: 200 });
    }
    return new Response('{}', { status: 404 });
  };
  return {
    calls: callsLog,
    restore() {
      globalThis.fetch = prior;
    },
  };
}

function mockRes() {
  return {
    headers: {},
    statusCode: 200,
    body: undefined,
    setHeader(name, value) {
      this.headers[name] = value;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    end(chunk) {
      if (typeof chunk === 'string' && chunk.length > 0) {
        try {
          this.body = JSON.parse(chunk);
        } catch {
          this.body = chunk;
        }
      }
      return this;
    },
  };
}

async function call({ method = 'POST', token = 'user-token', body = {} } = {}) {
  const req = {
    method,
    headers: token ? { authorization: `Bearer ${token}` } : {},
    body,
  };
  const res = mockRes();
  await handler(req, res);
  return res;
}

const callRow = (overrides = {}) => ({
  id: CALL_ID,
  caller_id: ALICE,
  receiver_id: BOB,
  status: 'ringing',
  ...overrides,
});

const roomRow = (overrides = {}) => ({
  id: LIVE_ID,
  host_id: ALICE,
  speakers: [],
  status: 'live',
  ends_at: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
  ...overrides,
});

test('parses only the server channel convention and valid roles', () => {
  assert.deepEqual(parseTokenRequest({ channel: `call_${compact(CALL_ID).toUpperCase()}`, role: 'publisher' }), {
    channel: `call_${compact(CALL_ID)}`,
    kind: 'call',
    resourceId: CALL_ID,
    role: 'publisher',
  });
  assert.equal(parseTokenRequest({ channel: 'my-room', role: 'publisher' }), null);
  assert.equal(parseTokenRequest({ channel: `call_${compact(CALL_ID)}`, role: 'admin' }), null);
  assert.equal(parseTokenRequest({ channel: `live_not-a-uuid`, role: 'subscriber' }), null);
  assert.equal(parseTokenRequest(null), null);
});

test('derives a stable non-zero numeric uid from the user id', () => {
  const first = numericUidForUser(ALICE);
  assert.equal(first, numericUidForUser(ALICE));
  assert.ok(Number.isInteger(first) && first > 0 && first <= 0x7fffffff);
  assert.notEqual(first, numericUidForUser(BOB));
});

test('refuses unauthenticated calls and bad methods', async (t) => {
  const restore = configure();
  t.after(restore);

  const noToken = await call({ token: '' });
  assert.equal(noToken.statusCode, 401);

  const stub = stubFetch({ authFails: true });
  t.after(() => stub.restore());
  const badToken = await call();
  assert.equal(badToken.statusCode, 401);

  const get = await call({ method: 'GET' });
  assert.equal(get.statusCode, 405);
});

test('issues a short-lived token for a call participant and keeps the certificate private', async (t) => {
  const restore = configure();
  t.after(restore);
  const stub = stubFetch({ calls: [callRow()] });
  t.after(() => stub.restore());

  const res = await call({ body: { channel: `call_${compact(CALL_ID)}`, role: 'publisher' } });
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.appId, APP_ID);
  assert.equal(res.body.channel, `call_${compact(CALL_ID)}`);
  assert.equal(res.body.uid, numericUidForUser(ALICE));
  assert.equal(res.body.role, 'publisher');
  assert.equal(res.body.expiresIn, 7200);
  assert.equal(typeof res.body.token, 'string');
  assert.ok(res.body.token.length > 20);
  assert.ok(!JSON.stringify(res.body).includes(CERT), 'the certificate must never leave the server');

  const auth = stub.calls.find((entry) => entry.url.includes('/auth/v1/user'));
  assert.ok(auth, 'session was verified');
  const roomRead = stub.calls.find((entry) => entry.url.includes('/rest/v1/calls'));
  assert.ok(roomRead, 'call row was read with the caller token');
  assert.equal(roomRead.authorization, 'Bearer user-token');
  assert.match(roomRead.url, new RegExp(`id=eq\\.${CALL_ID}`));
});

test('refuses a caller outside the call and calls that already ended', async (t) => {
  const restore = configure();
  t.after(restore);

  const outside = stubFetch({ calls: [callRow({ caller_id: BOB, receiver_id: BOB })], userId: ALICE });
  t.after(() => outside.restore());
  const outsideRes = await call({ body: { channel: `call_${compact(CALL_ID)}`, role: 'publisher' } });
  assert.equal(outsideRes.statusCode, 403);

  const ended = stubFetch({ calls: [callRow({ status: 'rejected' })] });
  t.after(() => ended.restore());
  const endedRes = await call({ body: { channel: `call_${compact(CALL_ID)}`, role: 'publisher' } });
  assert.equal(endedRes.statusCode, 409);
});

test('lets the host and allowed speakers publish in a live room', async (t) => {
  const restore = configure();
  t.after(restore);
  const stub = stubFetch({ rooms: [roomRow({ host_id: ALICE, speakers: [BOB] })] });
  t.after(() => stub.restore());

  const host = await call({ body: { channel: `live_${compact(LIVE_ID)}`, role: 'publisher' } });
  assert.equal(host.statusCode, 200);
  assert.equal(host.body.channel, `live_${compact(LIVE_ID)}`);

  const speakerStub = stubFetch({
    userId: BOB,
    rooms: [roomRow({ host_id: ALICE, speakers: [BOB] })],
  });
  t.after(() => speakerStub.restore());
  const speaker = await call({ body: { channel: `live_${compact(LIVE_ID)}`, role: 'publisher' } });
  assert.equal(speaker.statusCode, 200);
});

test('refuses a listener publisher token but allows a subscriber token', async (t) => {
  const restore = configure();
  t.after(restore);
  const stub = stubFetch({ userId: BOB, rooms: [roomRow({ host_id: ALICE, speakers: [] })] });
  t.after(() => stub.restore());

  const publisher = await call({ body: { channel: `live_${compact(LIVE_ID)}`, role: 'publisher' } });
  assert.equal(publisher.statusCode, 403);

  const subscriber = await call({ body: { channel: `live_${compact(LIVE_ID)}`, role: 'subscriber' } });
  assert.equal(subscriber.statusCode, 200);
  assert.equal(subscriber.body.role, 'subscriber');
});

test('refuses missing or ended live rooms', async (t) => {
  const restore = configure();
  t.after(restore);

  const missing = stubFetch({ rooms: [] });
  t.after(() => missing.restore());
  assert.equal(
    (await call({ body: { channel: `live_${compact(LIVE_ID)}`, role: 'subscriber' } })).statusCode,
    404
  );

  const ended = stubFetch({
    rooms: [roomRow({ status: 'ended', ends_at: new Date(Date.now() - 1000).toISOString() })],
  });
  t.after(() => ended.restore());
  assert.equal(
    (await call({ body: { channel: `live_${compact(LIVE_ID)}`, role: 'subscriber' } })).statusCode,
    409
  );

  const pastDue = stubFetch({
    rooms: [roomRow({ status: 'live', ends_at: new Date(Date.now() - 1000).toISOString() })],
  });
  t.after(() => pastDue.restore());
  assert.equal(
    (await call({ body: { channel: `live_${compact(LIVE_ID)}`, role: 'subscriber' } })).statusCode,
    409
  );
});

test('rejects invalid bodies, missing Agora config and upstream failures', async (t) => {
  const restore = configure();
  t.after(restore);

  const invalid = await call({ body: { channel: 'not-a-channel', role: 'publisher' } });
  assert.equal(invalid.statusCode, 400);

  const unconfiguredRestore = configure({ AGORA_APP_CERTIFICATE: undefined });
  t.after(unconfiguredRestore);
  const unconfigured = await call({ body: { channel: `call_${compact(CALL_ID)}`, role: 'publisher' } });
  assert.equal(unconfigured.statusCode, 503);
  assert.ok(!JSON.stringify(unconfigured.body).includes(CERT));
  unconfiguredRestore();
  configure();

  const restFails = stubFetch({ restFails: true, calls: [callRow()] });
  t.after(() => restFails.restore());
  const failed = await call({ body: { channel: `call_${compact(CALL_ID)}`, role: 'publisher' } });
  assert.equal(failed.statusCode, 503);
});
