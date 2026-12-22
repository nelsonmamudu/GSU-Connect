// The push-send edge function, exercised without Deno or Firebase.
//
// What matters here is that one bad request cannot fan out: the token check comes
// first, a user with no device is skipped, an unregistered FCM token is disabled
// rather than retried forever, and a group of notifications produces one message per
// device.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  handlePushSend,
  buildFcmPayload,
  signServiceAccountJwt,
  deliverableDevicesRequest,
} from '../supabase/functions/push-send/handler.ts';

const TOKEN = 'test-function-token';

async function serviceAccount() {
  const { subtle } = globalThis.crypto;
  const pair = await subtle.generateKey(
    {
      name: 'RSASSA-PKCS1-v1_5',
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: 'SHA-256',
    },
    true,
    ['sign', 'verify']
  );
  const pkcs8 = new Uint8Array(await subtle.exportKey('pkcs8', pair.privateKey));
  const base64 = Buffer.from(pkcs8).toString('base64').replace(/(.{64})/g, '$1\n');
  return {
    client_email: 'push@gsu-connect.test',
    project_id: 'gsu-connect-test',
    private_key: `-----BEGIN PRIVATE KEY-----\n${base64}\n-----END PRIVATE KEY-----\n`,
  };
}

function request(body, auth = `Bearer ${TOKEN}`) {
  return new Request('https://example.test/push-send', {
    method: 'POST',
    headers: auth ? { authorization: auth, 'content-type': 'application/json' } : {},
    body: JSON.stringify(body),
  });
}

function makeDeps(overrides = {}) {
  const calls = { sent: [], disabled: [], pushed: [], states: [], noDevices: [] };
  const state = new Map();
  const deps = {
    now: () => 1_800_000_000_000,
    serviceAccount: () => account,
    functionToken: () => TOKEN,
    loadNotifications: async (ids) =>
      ids
        .map((id) => notifications.find((n) => n.id === id))
        .filter(Boolean),
    loadDevices: async (userIds) => devices.filter((d) => userIds.includes(d.user_id)),
    disableDevices: async (tokens) => calls.disabled.push(...tokens),
    prepareDevice: async () => {},
    claimDevice: async (id, token) => {
      const key = `${id}:${token}`;
      if (state.get(key) === 'delivered' || state.get(key) === 'permanent_failure') return null;
      state.set(key, 'processing'); return 'lease';
    },
    finishDevice: async (id, token, lease, result) => {
      assert.equal(lease, 'lease'); state.set(`${id}:${token}`, result);
      calls.states.push([id, token, result]); if (result === 'delivered') calls.pushed.push(id); return true;
    },
    markNoDevices: async (id) => calls.noDevices.push(id),
    fetch: async (url, init) => {
      if (String(url).includes('oauth2.googleapis.com')) {
        return new Response(JSON.stringify({ access_token: 'ya29.test' }), { status: 200 });
      }
      const body = JSON.parse(init.body);
      calls.sent.push(body.message);
      if (body.message.token === 'dead-token') {
        return new Response(JSON.stringify({ error: { status: 'UNREGISTERED' } }), { status: 404 });
      }
      return new Response(JSON.stringify({ name: 'projects/x/messages/1' }), { status: 200 });
    },
    ...overrides,
  };
  return { deps, calls };
}

let account;
const notifications = [
  { id: 'n1', user_id: 'u1', kind: 'notice', title: 'Exam timetable', body: 'Out now', link: '?notice=abc' },
  { id: 'n2', user_id: 'u2', kind: 'chat', title: 'Aisha', body: 'hello', link: '?chat=def' },
];
const devices = [
  { token: 'live-token', user_id: 'u1' },
  { token: 'dead-token', user_id: 'u1' },
];

test.before(async () => {
  account = await serviceAccount();
});

test('a request without the shared token is rejected before anything fan out', async () => {
  const { deps, calls } = makeDeps();
  const response = await handlePushSend(request({ notification_ids: ['n1'] }, 'Bearer wrong'), deps);
  assert.equal(response.status, 401);
  assert.equal(calls.sent.length, 0);
});

test('an unconfigured function refuses cleanly instead of throwing', async () => {
  const { deps } = makeDeps({ functionToken: () => null });
  const response = await handlePushSend(request({ notification_ids: ['n1'] }), deps);
  assert.equal(response.status, 503);
});

test('one message per device, and a user without a device is skipped', async () => {
  const { deps, calls } = makeDeps();
  const response = await handlePushSend(request({ notification_ids: ['n1', 'n2'] }), deps);
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.sent, 1, 'u1 has one live device');
  assert.equal(body.failed, 1, 'and one token FCM no longer knows');
  assert.equal(body.skipped, 1, 'u2 has no registered device');
  assert.deepEqual(calls.pushed, ['n1']);
  assert.deepEqual(calls.noDevices, ['n2']);
  assert.ok(calls.states.some(([id, token, result]) => id === 'n1' && token === 'dead-token' && result === 'permanent_failure'));
});

test('an unregistered device token is disabled, not retried forever', async () => {
  const { deps, calls } = makeDeps();
  await handlePushSend(request({ notification_ids: ['n1'] }), deps);
  assert.deepEqual(calls.disabled, ['dead-token']);
});

test('chat push payloads do not expose old message bodies', () => {
  const payload = buildFcmPayload(notifications[1], 'live-token', 'https://gsuconnect.com');
  assert.equal(payload.message.notification.body, 'New message');
  assert.equal(payload.message.data.link, '?chat=def');
  assert.equal(buildFcmPayload(notifications[0], 'live-token', 'https://gsuconnect.com').message.notification.body, 'Out now');
});

test('the payload carries the deep link in both data and webpush', () => {
  const payload = buildFcmPayload(notifications[0], 'live-token', 'https://gsuconnect.com');
  assert.equal(payload.message.data.link, '?notice=abc');
  assert.equal(payload.message.data.kind, 'notice');
  assert.equal(payload.message.webpush.fcm_options.link, 'https://gsuconnect.com/?notice=abc');
});

test('the payload also tells Android to draw its own tray notification', () => {
  const payload = buildFcmPayload(notifications[0], 'live-token', 'https://gsuconnect.com');
  assert.equal(payload.message.android.priority, 'high');
  assert.equal(payload.message.android.notification.sound, 'default');
  assert.equal(payload.message.notification.title, 'Exam timetable');
});

test('nothing to send is a no-op, not an error', async () => {
  const { deps, calls } = makeDeps();
  const response = await handlePushSend(request({ notification_ids: [] }), deps);
  assert.equal(response.status, 200);
  assert.equal(calls.sent.length, 0);
});

test('the signed assertion is a three-part RS256 JWT for the messaging scope', async () => {
  const jwt = await signServiceAccountJwt(account, 1_800_000_000_000);
  const [header, claims, signature] = jwt.split('.');
  assert.equal(JSON.parse(Buffer.from(header, 'base64url').toString()).alg, 'RS256');
  const parsed = JSON.parse(Buffer.from(claims, 'base64url').toString());
  assert.equal(parsed.iss, account.client_email);
  assert.match(parsed.scope, /firebase\.messaging/);
  assert.ok(signature.length > 100);
});

test('devices come from push_deliverable_devices(), never from the table directly', () => {
  const { path, init } = deliverableDevicesRequest(['u1', 'u2']);
  assert.equal(path, 'rpc/push_deliverable_devices');
  assert.equal(init.method, 'POST');
  assert.deepEqual(JSON.parse(init.body), { p_user_ids: ['u1', 'u2'] });

  // index.ts is Deno-only, so its wiring is read from source.
  const index = readFileSync(new URL('../supabase/functions/push-send/index.ts', import.meta.url), 'utf8');
  assert.match(index, /const \{ path, init \} = deliverableDevicesRequest\(userIds\);/);
  assert.doesNotMatch(index, /push_devices\?user_id=/, 'the unfiltered table read is gone');
  // Dead-token retirement is unchanged (backlog), still a PATCH on the table.
  assert.match(index, /push_devices\?token=in\./);
});


test('ambiguous and failed FCM sends remain retryable, and a retry can deliver', async () => {
  let attempts = 0;
  const { deps, calls } = makeDeps({
    loadDevices: async () => [{ user_id: 'u1', token: 'retry-token' }],
    fetch: async (url) => {
      if (String(url).includes('oauth2.googleapis.com')) return new Response(JSON.stringify({ access_token: 'test' }), { status: 200 });
      attempts += 1;
      if (attempts === 1) throw new Error('ambiguous network failure');
      if (attempts === 2) return new Response('unavailable', { status: 503 });
      if (attempts === 3) return new Response('{}', { status: 200 });
      return new Response('{"name":"projects/x/messages/1"}', { status: 200 });
    },
  });
  for (let i = 0; i < 4; i += 1) await handlePushSend(request({notification_ids:['n1']}), deps);
  assert.deepEqual(calls.states.map(s => s[2]), ['retryable_failure','retryable_failure','retryable_failure','delivered']);
  assert.deepEqual(calls.pushed, ['n1']);
  await handlePushSend(request({notification_ids:['n1']}), deps);
  assert.equal(attempts, 4, 'confirmed success is not resent');
});
