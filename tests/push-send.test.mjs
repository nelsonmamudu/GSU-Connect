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
  genericPushBody,
  GENERIC_PUSH_BODY,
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


test('a confirmed FCM success finishes only the delivered device', async () => {
  const { deps, calls } = makeDeps({
    loadNotifications: async () => [notifications[0]],
    loadDevices: async () => [{ user_id: 'u1', token: 'live-token' }],
  });
  const response = await handlePushSend(request({ notification_ids: ['n1'] }), deps);
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.sent, 1);
  assert.equal(body.failed, 0);
  assert.deepEqual(calls.states, [['n1', 'live-token', 'delivered']]);
  assert.deepEqual(calls.pushed, ['n1']);
  assert.deepEqual(calls.noDevices, []);
});

test('one failed device retries after its backoff while the other device delivers', async () => {
  const clock = { now: 1_800_000_000_000 };
  const rows = new Map();
  const fcm = { attempts: 0 };
  const { deps, calls } = makeDeps({
    now: () => clock.now,
    loadNotifications: async () => [notifications[0]],
    loadDevices: async () => [
      { user_id: 'u1', token: 'flaky-token' },
      { user_id: 'u1', token: 'live-token' },
    ],
    prepareDevice: async (id, token) => {
      if (!rows.has(`${id}:${token}`)) rows.set(`${id}:${token}`, { state: 'pending', attempts: 0, nextAt: 0 });
    },
    claimDevice: async (id, token) => {
      const row = rows.get(`${id}:${token}`);
      if (!row || ['delivered', 'permanent_failure'].includes(row.state)) return null;
      if (row.state === 'retryable_failure' && row.nextAt > clock.now) return null;
      row.attempts += 1;
      row.state = 'processing';
      return `lease-${row.attempts}`;
    },
    finishDevice: async (id, token, lease, result) => {
      const row = rows.get(`${id}:${token}`);
      assert.equal(lease, `lease-${row.attempts}`);
      row.state = result;
      if (result === 'retryable_failure') row.nextAt = clock.now + 60_000;
      calls.states.push([id, token, result, row.attempts]);
      if (result === 'delivered') calls.pushed.push(id);
      return true;
    },
    fetch: async (url, init) => {
      if (String(url).includes('oauth2.googleapis.com')) {
        return new Response(JSON.stringify({ access_token: 'ya29.test' }), { status: 200 });
      }
      const message = JSON.parse(init.body).message;
      if (message.token === 'flaky-token') {
        fcm.attempts += 1;
        if (fcm.attempts === 1) return new Response('unavailable', { status: 503 });
      }
      return new Response(JSON.stringify({ name: 'projects/x/messages/1' }), { status: 200 });
    },
  });

  await handlePushSend(request({ notification_ids: ['n1'] }), deps);
  const flaky = rows.get('n1:flaky-token');
  assert.equal(flaky.state, 'retryable_failure');
  assert.equal(flaky.attempts, 1);
  assert.equal(flaky.nextAt, clock.now + 60_000, 'first backoff is one minute');
  assert.equal(rows.get('n1:live-token').state, 'delivered');

  await handlePushSend(request({ notification_ids: ['n1'] }), deps);
  assert.equal(flaky.attempts, 1, 'no retry before the backoff');

  clock.now += 60_000;
  await handlePushSend(request({ notification_ids: ['n1'] }), deps);
  assert.equal(flaky.attempts, 2);
  assert.equal(flaky.state, 'delivered');
});

test('a device gives up after five attempts and does not block another device', async () => {
  const clock = { now: 1_800_000_000_000 };
  const backoff = [60_000, 300_000, 1_800_000, 7_200_000];
  const rows = new Map();
  const { deps } = makeDeps({
    now: () => clock.now,
    loadNotifications: async () => [notifications[0]],
    loadDevices: async () => [
      { user_id: 'u1', token: 'flaky-token' },
      { user_id: 'u1', token: 'live-token' },
    ],
    prepareDevice: async (id, token) => {
      if (!rows.has(`${id}:${token}`)) rows.set(`${id}:${token}`, { state: 'pending', attempts: 0, nextAt: 0 });
    },
    claimDevice: async (id, token) => {
      const row = rows.get(`${id}:${token}`);
      if (!row || ['delivered', 'permanent_failure'].includes(row.state)) return null;
      if (row.state === 'retryable_failure' && row.nextAt > clock.now) return null;
      row.attempts += 1;
      row.state = 'processing';
      return `lease-${row.attempts}`;
    },
    finishDevice: async (id, token, lease, result) => {
      const row = rows.get(`${id}:${token}`);
      assert.equal(lease, `lease-${row.attempts}`);
      row.state = result;
      if (result === 'retryable_failure') {
        if (row.attempts >= 5) row.state = 'permanent_failure';
        else row.nextAt = clock.now + backoff[row.attempts - 1];
      }
      return true;
    },
    fetch: async (url, init) => {
      if (String(url).includes('oauth2.googleapis.com')) {
        return new Response(JSON.stringify({ access_token: 'ya29.test' }), { status: 200 });
      }
      const message = JSON.parse(init.body).message;
      if (message.token === 'flaky-token') return new Response('unavailable', { status: 503 });
      return new Response(JSON.stringify({ name: 'projects/x/messages/1' }), { status: 200 });
    },
  });

  await handlePushSend(request({ notification_ids: ['n1'] }), deps);
  const flaky = rows.get('n1:flaky-token');
  assert.equal(rows.get('n1:live-token').state, 'delivered');
  for (let attempt = 1; attempt <= 5; attempt += 1) {
    if (attempt > 1) {
      clock.now += backoff[attempt - 2];
      await handlePushSend(request({ notification_ids: ['n1'] }), deps);
    }
    assert.equal(flaky.attempts, attempt);
    assert.equal(flaky.state, attempt === 5 ? 'permanent_failure' : 'retryable_failure');
    if (attempt < 5) assert.equal(flaky.nextAt, clock.now + backoff[attempt - 1]);
  }
  clock.now += 10 * 60_000;
  await handlePushSend(request({ notification_ids: ['n1'] }), deps);
  assert.equal(flaky.attempts, 5, 'a permanently failed device is not retried');
});

test('a notification for a user with no device is marked done once and never pushed', async () => {
  const none = { id: 'no-device', user_id: 'u-none', kind: 'chat', title: 'Aisha', body: 'hello', link: '?chat=x' };
  let fcmCalls = 0;
  const { deps, calls } = makeDeps({
    loadNotifications: async () => [none],
    loadDevices: async () => [],
    fetch: async (url) => {
      if (String(url).includes('oauth2.googleapis.com')) {
        return new Response(JSON.stringify({ access_token: 'ya29.test' }), { status: 200 });
      }
      fcmCalls += 1;
      return new Response('{}', { status: 200 });
    },
  });
  const response = await handlePushSend(request({ notification_ids: ['no-device'] }), deps);
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.skipped, 1);
  assert.equal(body.sent, 0);
  assert.equal(body.failed, 0);
  assert.deepEqual(calls.noDevices, ['no-device']);
  assert.deepEqual(calls.states, []);
  assert.deepEqual(calls.pushed, []);
  assert.equal(fcmCalls, 0, 'no FCM send for a user with no device');
});

test('old queued rows are sent with a generic body and no content in data', async () => {
  const old = {
    id: 'old-chat',
    user_id: 'u1',
    kind: 'chat',
    title: 'Aisha',
    body: 'private message text that must not reach FCM',
    link: '?chat=abc',
  };
  const { deps, calls } = makeDeps({
    loadNotifications: async () => [old],
    loadDevices: async () => [{ user_id: 'u1', token: 'live-token' }],
  });
  await handlePushSend(request({ notification_ids: ['old-chat'] }), deps);
  assert.equal(calls.sent.length, 1);
  const message = calls.sent[0];
  assert.equal(message.notification.body, 'New message');
  assert.equal(JSON.stringify(message).includes('private message text'), false);
  assert.deepEqual(Object.keys(message.data).sort(), ['kind', 'link', 'notification_id']);
});

test('every notification kind uses a generic body and strips stored text', () => {
  const expected = {
    chat: 'New message',
    notice: 'New notice',
    moderation: 'New moderation update',
    system: 'New notification',
    mention: 'New mention',
    class_reminder: 'Class reminder',
    study_streak: 'Study streak update',
  };
  assert.deepEqual(GENERIC_PUSH_BODY, expected);
  for (const [kind, body] of Object.entries(expected)) {
    const payload = buildFcmPayload(
      { id: 'n', user_id: 'u1', kind, title: 'Title', body: 'old private text', link: '?chat=x' },
      'token',
      'https://gsuconnect.com'
    );
    assert.equal(genericPushBody(kind), body);
    assert.equal(payload.message.notification.body, body);
    assert.equal(JSON.stringify(payload).includes('old private text'), false);
    assert.equal('body' in payload.message.data, false);
  }
});

test('the committed bundle uses the per-device retry worker and generic bodies', () => {
  const bundle = readFileSync(new URL('../supabase/functions/push-send/dist/index.js', import.meta.url), 'utf8');
  for (const rpc of ['prepare_push_device', 'claim_push_device', 'finish_push_device', 'mark_push_no_devices']) {
    assert.match(bundle, new RegExp(rpc));
  }
  assert.match(bundle, /New message/);
  assert.doesNotMatch(bundle, /markPushed/);
  assert.doesNotMatch(bundle, /pushed_at/);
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
