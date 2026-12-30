import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash, createHmac } from 'node:crypto';
import {recoveryEmailHandler} from '../supabase/functions/recovery-email/handler';

const sha256 = s => createHash('sha256').update(s).digest('hex');
const hmacSha256 = (secret, message) =>
  createHmac('sha256', secret).update(message).digest('hex');

const VALID = 'valid-captcha-token';

// Craft a pre-signed-shape JWT (the handler inspects claims; signature is irrelevant here).
const jwtWith = payload =>
  `${Buffer.from(JSON.stringify({ alg: 'ES256', typ: 'JWT' })).toString('base64url')}.${Buffer.from(JSON.stringify(payload)).toString('base64url')}.testsig`;
const nowSec = () => Math.floor(Date.now() / 1000);
const verifiedBinding = { rpcImpl: async () => ({ data: true, error: null }) };

function mockCaptcha(t, success) {
  t.mock.method(globalThis, 'fetch', async url => {
    assert.equal(url, 'https://challenges.cloudflare.com/turnstile/v0/siteverify');
    return Response.json({success});
  });
}

function harness(overrides = {}) {
  const calls = [];
  const state = {
    notifyCalls: [],
    deliverCalls: [],
    rpcImpl: overrides.rpcImpl || (async () => ({data: null, error: null})),
  };
  const deps = {
    identify: async jwt => {
    if (jwt === 'valid-a') return 'user-a';
    if (jwt === 'valid-b') return 'user-b';
    try {
      const payload = JSON.parse(Buffer.from(jwt.split('.')[1], 'base64url').toString());
      return payload?.sub === 'user-a' ? 'user-a' : payload?.sub === 'user-b' ? 'user-b' : null;
    } catch { return null; }
  },
    turnstileSecret: () => 'test-secret',
    rpc: async (name, args) => { calls.push({name, args}); return state.rpcImpl(name, args); },
    appUrl: () => 'https://campus.example',
    deliver: async (address, link) => { state.deliverCalls.push({address, link}); return true; },
    notifyChange: async (previous, current) => { state.notifyCalls.push({previous, current}); return true; },
  };
  // p.536's code path is only switched on where a project wires up a code template, so the default
  // deps leave `deliverCode` out — that is the real shape of a project that has not, and the test
  // below depends on the handler noticing rather than quietly mailing a link instead.
  state.codeCalls = [];
  if (overrides.codeDelivery) {
    deps.deliverCode = async (address, code, minutes) => {
      state.codeCalls.push({ address, code, minutes });
      return overrides.codeDelivery !== 'fail';
    };
  }
  const handle = recoveryEmailHandler(deps);
  const post = (input, jwt = 'valid-a', headers = {}) =>
    handle(new Request('https://fn.example', {method: 'POST', headers: {Authorization: `Bearer ${jwt}`, ...headers}, body: JSON.stringify(input)}));
  return {handle, post, calls, state};
}

test('GET never consumes, never mails, never reaches the RPC layer', async () => {
  const {handle, calls} = harness();
  const res = await handle(new Request('https://fn.example/?token=recovery-confirm=' + 'a'.repeat(64)));
  assert.equal(res.status, 405);
  assert.equal(calls.length, 0);
});

test('unauthenticated requests are rejected before Turnstile or RPC', async (t) => {
  mockCaptcha(t, true);
  const {post, calls} = harness();
  assert.equal((await post({action: 'send', email: 'a@example.com', captchaToken: VALID}, 'bogus')).status, 401);
  assert.equal((await post({action: 'confirm', token: 'a'.repeat(64)}, 'bogus')).status, 401);
  assert.equal(calls.length, 0);
  assert.equal(fetch.mock.callCount(), 0);
});

test('missing or bogus Turnstile tokens return the generic 200, charge no quota and call no RPC', async (t) => {
  mockCaptcha(t, false);
  for (const captchaToken of [undefined, 'bogus']) {
    const {post, calls, state} = harness();
    const start = Date.now();
    const res = await post({action: 'send', email: 'a@example.com', captchaToken});
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), {message: 'Check your inbox. The link expires in 60 minutes.'});
    assert.ok(Date.now() - start >= 350, 'timing floor applies');
    assert.equal(calls.length, 0, 'no RPC, no quota charge');
    assert.equal(state.deliverCalls.length, 0, 'nothing sent');
  }
});

test('send validates input and issues a normalized, server-side token', async (t) => {
  mockCaptcha(t, true);
  const {post, calls, state} = harness();
  assert.equal((await post({action: 'send', email: 'not-an-email', captchaToken: VALID})).status, 400);
  assert.equal((await post({action: 'send', email: `${'a'.repeat(260)}@x.com`, captchaToken: VALID})).status, 400);
  assert.equal(calls.length, 0);

  const res = await post({action: 'send', email: '  Mixed.Case@Example.COM ', captchaToken: VALID});
  assert.equal(res.status, 200);
  assert.deepEqual(calls.map(c => c.name), ['has_verified_recovery', 'request_recovery_email']);
  assert.equal(calls[1].name, 'request_recovery_email');
  assert.equal(calls[1].args.mail, 'mixed.case@example.com');
  assert.match(calls[1].args.token_hash, /^[a-f0-9]{64}$/);
  assert.equal(calls[1].args.ip_hash, '');

  assert.equal(state.deliverCalls.length, 1);
  const link = new URL(state.deliverCalls[0].link);
  assert.equal(link.origin, 'https://campus.example');
  const token = /^#recovery-confirm=([0-9a-f]{64})$/.exec(link.hash)?.[1];
  assert.ok(token, 'link carries a 256-bit recovery-confirm token');
  assert.equal(calls[1].args.token_hash, sha256(token), 'only the digest reaches the database');
});

test('the client IP is salted (HMAC, keyed by the Turnstile secret) before it reaches the database; the raw IP never does', async (t) => {
  mockCaptcha(t, true);
  const {post, calls} = harness();
  const res = await post({action: 'send', email: 'a@example.com', captchaToken: VALID}, 'valid-a', {'x-forwarded-for': '203.0.113.9, 10.0.0.1'});
  assert.equal(res.status, 200);
  // Cloudflare appends the real peer address, so the RIGHTMOST entry is the one
  // that counts; the leftmost is caller-controlled and must be ignored.
  // Salted with the existing TURNSTILE_SECRET_KEY ('test-secret' here), domain-separated.
  assert.equal(calls[1].args.ip_hash, hmacSha256('test-secret', 'recovery-ip:10.0.0.1'));
  assert.notEqual(calls[1].args.ip_hash, hmacSha256('test-secret', 'recovery-ip:203.0.113.9'), 'a forged first entry must not win');
  assert.notEqual(calls[1].args.ip_hash, sha256('10.0.0.1'));
  assert.ok(!JSON.stringify(calls[1]).includes('10.0.0.1'));
});

test('the Cloudflare peer header wins over a forged x-forwarded-for', async (t) => {
  mockCaptcha(t, true);
  const {post, calls} = harness();
  const res = await post(
    {action: 'send', email: 'b@example.com', captchaToken: VALID},
    'valid-a',
    {'x-forwarded-for': '198.51.100.7', 'cf-connecting-ip': '203.0.113.9'}
  );
  assert.equal(res.status, 200);
  assert.equal(calls[1].args.ip_hash, hmacSha256('test-secret', 'recovery-ip:203.0.113.9'));
});

test('database cap errors (including per-IP) map to a generic 429', async (t) => {
  mockCaptcha(t, true);
  for (const message of ['Verification mail limit reached', 'Too many verification requests for this address', 'Email request limit reached', 'Too many verification requests from this network']) {
    const {post} = harness({rpcImpl: async (name) => name === 'has_verified_recovery' ? {data: false, error: null} : ({data: null, error: {message}})});
    const res = await post({action: 'send', email: 'user@example.com', captchaToken: VALID});
    assert.equal(res.status, 429, message);
    assert.match(await res.text(), /wait before requesting/i);
  }
});

test('expired, consumed, revoked, cross-account and replayed links share one generic failure', async (t) => {
  mockCaptcha(t, true);
  const {post} = harness({rpcImpl: async () => ({data: null, error: {message: 'Link invalid or expired'}})});
  const res = await post({action: 'confirm', token: 'b'.repeat(64)});
  assert.equal(res.status, 400);
  assert.match(await res.text(), /invalid, expired or already used/i);
});

test('confirm is bound to the calling account — a second account with the same token gets the generic failure', async () => {
  const seen = [];
  const {post} = harness({
    rpcImpl: async (name, args) => {
      seen.push(args.u);
      return args.u === 'user-a'
        ? {data: {previous: null, current: 'a@example.com'}, error: null}
        : {data: null, error: {message: 'Link invalid or expired'}};
    },
  });
  const token = 'c'.repeat(64);
  assert.equal((await post({action: 'confirm', token}, 'valid-b')).status, 400);
  assert.equal((await post({action: 'confirm', token}, 'valid-a')).status, 200);
  assert.deepEqual(seen, ['user-b', 'user-a']);
});

test('a replayed confirm is single-use: second call hits the database as consumed', async () => {
  let confirmed = false;
  const {post} = harness({
    rpcImpl: async (name, args) => {
      if (!confirmed) { confirmed = true; return {data: {previous: null, current: 'a@example.com'}, error: null}; }
      return {data: null, error: {message: 'Link invalid or expired'}};
    },
  });
  const token = 'd'.repeat(64);
  assert.equal((await post({action: 'confirm', token})).status, 200);
  assert.equal((await post({action: 'confirm', token})).status, 400);
});

test('concurrent claim of one address: the loser gets 409, the winner 200', async () => {
  let claimed = false;
  const {post} = harness({
    rpcImpl: async (name, args) => {
      if (!claimed) { claimed = true; return {data: {previous: null, current: 'shared@example.com'}, error: null}; }
      return {data: null, error: {message: 'Address already linked to another account'}};
    },
  });
  assert.equal((await post({action: 'confirm', token: 'e'.repeat(64)}, 'valid-a')).status, 200);
  const loser = await post({action: 'confirm', token: 'f'.repeat(64)}, 'valid-b');
  assert.equal(loser.status, 409);
  assert.match(await loser.text(), /already linked to another account/i);
});

test('confirm notifies the previous inbox only when the binding actually changes', async () => {
  const replaced = harness({rpcImpl: async () => ({data: {previous: 'old@example.com', current: 'new@example.com'}, error: null})});
  assert.equal((await replaced.post({action: 'confirm', token: '1'.repeat(64)})).status, 200);
  assert.deepEqual(replaced.state.notifyCalls, [{previous: 'old@example.com', current: 'new@example.com'}]);

  const fresh = harness({rpcImpl: async () => ({data: {previous: null, current: 'new@example.com'}, error: null})});
  assert.equal((await fresh.post({action: 'confirm', token: '2'.repeat(64)})).status, 200);
  assert.equal(fresh.state.notifyCalls.length, 0);

  const same = harness({rpcImpl: async () => ({data: {previous: 'same@example.com', current: 'same@example.com'}, error: null})});
  assert.equal((await same.post({action: 'confirm', token: '3'.repeat(64)})).status, 200);
  assert.equal(same.state.notifyCalls.length, 0);

  const h = recoveryEmailHandler({
    identify: async () => 'user-a',
    turnstileSecret: () => 'test-secret',
    rpc: async () => ({data: {previous: 'old@example.com', current: 'new@example.com'}, error: null}),
    appUrl: () => 'https://campus.example',
    deliver: async () => true,
    notifyChange: async () => { throw new Error('brevo down'); },
  });
  const res = await h(new Request('https://fn.example', {method: 'POST', headers: {Authorization: 'Bearer whatever'}, body: JSON.stringify({action: 'confirm', token: '4'.repeat(64)})}));
  assert.equal(res.status, 200);
});

test('unsupported actions and oversized bodies are rejected without RPC', async (t) => {
  mockCaptcha(t, true);
  const {post, calls} = harness();
  assert.equal((await post({action: 'delete', captchaToken: VALID})).status, 400);
  assert.equal(calls.length, 0);
  const big = await post({action: 'send', email: 'a@example.com', captchaToken: VALID, pad: 'x'.repeat(5000)});
  assert.equal(big.status, 400);
  assert.equal(calls.length, 0);
});

test('send fails closed when the app URL is not https', async (t) => {
  mockCaptcha(t, true);
  const h = recoveryEmailHandler({
    identify: async () => 'user-a',
    turnstileSecret: () => 'test-secret',
    rpc: async () => ({data: null, error: null}),
    appUrl: () => 'http://localhost:3000',
    deliver: async () => { throw new Error('should not be called'); },
  });
  const res = await h(new Request('https://fn.example', {method: 'POST', headers: {Authorization: 'Bearer x'}, body: JSON.stringify({action: 'send', email: 'a@example.com', captchaToken: VALID})}));
  assert.equal(res.status, 503);
});

test('missing amr with an existing verified binding: 403 reauth_required, nothing sent or counted', async (t) => {
  mockCaptcha(t, true);
  const calls = [];
  const h = recoveryEmailHandler({
    identify: async () => 'user-a',
    turnstileSecret: () => 'test-secret',
    rpc: async (name, args) => { calls.push({ name, args }); return { data: true, error: null }; },
    appUrl: () => 'https://campus.example',
    deliver: async () => { throw new Error('must not deliver'); },
  });
  const res = await h(new Request('https://fn.example', { method: 'POST', headers: { Authorization: `Bearer ${jwtWith({ sub: 'user-a' })}` }, body: JSON.stringify({ action: 'send', email: 'a@example.com', captchaToken: VALID }) }));
  assert.equal(res.status, 403);
  assert.deepEqual(await res.json(), { message: 'Sign in again to change your verified recovery address.', code: 'reauth_required' });
  assert.deepEqual(calls.map(c => c.name), ['has_verified_recovery'], 'request_recovery_email must not run');
});

test('refreshed token with an old amr is refused (amr timestamps do not change on refresh)', async (t) => {
  mockCaptcha(t, true);
  const calls = [];
  const h = recoveryEmailHandler({
    identify: async () => 'user-a',
    turnstileSecret: () => 'test-secret',
    rpc: async (name, args) => { calls.push({ name, args }); return { data: true, error: null }; },
    appUrl: () => 'https://campus.example',
    deliver: async () => { throw new Error('must not deliver'); },
  });
  const staleAmr = [{ method: 'password', timestamp: nowSec() - 3600 }]; // signed in an hour ago, refreshed since
  const res = await h(new Request('https://fn.example', { method: 'POST', headers: { Authorization: `Bearer ${jwtWith({ sub: 'user-a', amr: staleAmr })}` }, body: JSON.stringify({ action: 'send', email: 'a@example.com', captchaToken: VALID }) }));
  assert.equal(res.status, 403);
  assert.deepEqual(await res.json(), { message: 'Sign in again to change your verified recovery address.', code: 'reauth_required' });
  assert.deepEqual(calls.map(c => c.name), ['has_verified_recovery']);
});

test('fresh amr passes the gate and the send proceeds normally', async (t) => {
  mockCaptcha(t, true);
  const calls = [];
  const h = recoveryEmailHandler({
    identify: async () => 'user-a',
    turnstileSecret: () => 'test-secret',
    rpc: async (name, args) => { calls.push({ name, args }); return name === 'has_verified_recovery' ? { data: true, error: null } : { data: null, error: null }; },
    appUrl: () => 'https://campus.example',
    deliver: async () => true,
  });
  const freshAmr = [{ method: 'password', timestamp: nowSec() - 60 }];
  const res = await h(new Request('https://fn.example', { method: 'POST', headers: { Authorization: `Bearer ${jwtWith({ sub: 'user-a', amr: freshAmr })}` }, body: JSON.stringify({ action: 'send', email: 'a@example.com', captchaToken: VALID }) }));
  assert.equal(res.status, 200);
  assert.deepEqual(calls.map(c => c.name), ['has_verified_recovery', 'request_recovery_email']);
});

test('malformed amr fails closed with reauth_required', async (t) => {
  mockCaptcha(t, true);
  for (const amr of [
    [],
    [{ method: 'password' }],
    [{ method: 'password', timestamp: 'soon' }],
    [{ method: '', timestamp: nowSec() }],
    [{ timestamp: nowSec() }],
    ['password'],
  ]) {
    const calls = [];
    const h = recoveryEmailHandler({
      identify: async () => 'user-a',
      turnstileSecret: () => 'test-secret',
      rpc: async (name) => { calls.push(name); return { data: true, error: null }; },
      appUrl: () => 'https://campus.example',
      deliver: async () => { throw new Error('must not deliver'); },
    });
    const res = await h(new Request('https://fn.example', { method: 'POST', headers: { Authorization: `Bearer ${jwtWith({ sub: 'user-a', amr })}` }, body: JSON.stringify({ action: 'send', email: 'a@example.com', captchaToken: VALID }) }));
    assert.equal(res.status, 403, JSON.stringify(amr));
    assert.deepEqual(await res.json(), { message: 'Sign in again to change your verified recovery address.', code: 'reauth_required' });
    assert.deepEqual(calls, ['has_verified_recovery']);
  }
});

test('no verified binding: bootstrap send works even with no amr (gate is for CHANGES)', async (t) => {
  mockCaptcha(t, true);
  const calls = [];
  const h = recoveryEmailHandler({
    identify: async () => 'user-a',
    turnstileSecret: () => 'test-secret',
    rpc: async (name) => { calls.push(name); return { data: false, error: null }; },
    appUrl: () => 'https://campus.example',
    deliver: async () => true,
  });
  const res = await h(new Request('https://fn.example', { method: 'POST', headers: { Authorization: `Bearer ${jwtWith({ sub: 'user-a' })}` }, body: JSON.stringify({ action: 'send', email: 'a@example.com', captchaToken: VALID }) }));
  assert.equal(res.status, 200);
  assert.deepEqual(calls, ['has_verified_recovery', 'request_recovery_email']);
});

test('has_verified_recovery failure fails closed with 503 and no side effects', async (t) => {
  mockCaptcha(t, true);
  const calls = [];
  const h = recoveryEmailHandler({
    identify: async () => 'user-a',
    turnstileSecret: () => 'test-secret',
    rpc: async (name) => { calls.push(name); return { data: null, error: { message: 'db down' } }; },
    appUrl: () => 'https://campus.example',
    deliver: async () => { throw new Error('must not deliver'); },
  });
  const res = await h(new Request('https://fn.example', { method: 'POST', headers: { Authorization: `Bearer ${jwtWith({ sub: 'user-a', amr: [{ method: 'password', timestamp: nowSec() - 60 }] })}` }, body: JSON.stringify({ action: 'send', email: 'a@example.com', captchaToken: VALID }) }));
  assert.equal(res.status, 503);
  assert.deepEqual(calls, ['has_verified_recovery']);
});

test('confirm action is NOT gated on fresh amr', async (t) => {
  const calls = [];
  const staleAmr = [{ method: 'password', timestamp: nowSec() - 7200 }];
  const h = recoveryEmailHandler({
    identify: async () => 'user-a',
    turnstileSecret: () => 'test-secret',
    rpc: async (name) => { calls.push(name); return name === 'has_verified_recovery' ? { data: true, error: null } : { data: { previous: null, current: 'a@example.com' }, error: null }; },
    appUrl: () => 'https://campus.example',
    deliver: async () => { throw new Error('must not deliver'); },
  });
  const res = await h(new Request('https://fn.example', { method: 'POST', headers: { Authorization: `Bearer ${jwtWith({ sub: 'user-a', amr: staleAmr })}` }, body: JSON.stringify({ action: 'confirm', token: 'f'.repeat(64) }) }));
  assert.equal(res.status, 200);
  assert.deepEqual(calls, ['confirm_recovery_email'], 'has_verified_recovery must not run on confirm');
});

/* ------------------------------------------------------------------------- */
/* p.536 — action:'sendCode' / action:'verifyCode'                           */
/*                                                                           */
/* These prove the handler's own behaviour: which gates run, in what order,  */
/* what the body looks like, and that the database only ever sees a digest.  */
/* They cannot prove the mail arrives or that the new RPCs bind an inbox,    */
/* because `20261350_recovery_email_codes.sql` has not been applied anywhere —*/
/* there is no staging project on this branch and production is out of       */
/* bounds. That half is reported as untested, not as working.                */
/* ------------------------------------------------------------------------- */

const freshJwt = () => jwtWith({ sub: 'user-a', amr: [{ method: 'password', timestamp: nowSec() - 60 }] });

test('sendCode: a failing Turnstile token answers exactly like a success and charges nothing', async (t) => {
  mockCaptcha(t, false);
  const { post, calls, state } = harness({ codeDelivery: true });
  const start = Date.now();
  const res = await post({ action: 'sendCode', email: 'a@example.com', captchaToken: 'bogus' });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true, maskedEmail: 'a' + '•'.repeat(3) + '@example.com', minutes: 15 });
  assert.ok(Date.now() - start >= 350, 'timing floor applies');
  assert.equal(calls.length, 0, 'no RPC, no quota charge');
  assert.equal(state.codeCalls.length, 0, 'nothing mailed');
});

test('sendCode: the address is validated, and the database sees a keyed digest of a uniform 6-digit code', async (t) => {
  mockCaptcha(t, true);
  const { post, calls, state } = harness({ codeDelivery: true });
  assert.equal((await post({ action: 'sendCode', email: 'not-an-email', captchaToken: VALID })).status, 400);
  assert.equal((await post({ action: 'sendCode', email: `${'a'.repeat(260)}@x.com`, captchaToken: VALID })).status, 400);
  assert.equal(calls.length, 0);

  const res = await post({ action: 'sendCode', email: '  Mixed.Case@Example.COM ', captchaToken: VALID });
  assert.equal(res.status, 200);
  assert.deepEqual((await res.json()).maskedEmail, 'm' + '•'.repeat(8) + 'e@example.com', 'the frame prints the address masked');
  assert.deepEqual(calls.map(c => c.name), ['has_verified_recovery', 'issue_recovery_email_code']);
  const args = calls[1].args;
  assert.equal(args.mail, 'mixed.case@example.com');
  assert.equal(args.u, 'user-a', 'the account comes from the session, never the body');

  assert.equal(state.codeCalls.length, 1);
  const { code, minutes, address } = state.codeCalls[0];
  assert.match(code, /^\d{6}$/, 'six digits, nothing else');
  assert.equal(minutes, 15, 'the mail body and the countdown agree on the window the frame prints');
  assert.equal(address, 'mixed.case@example.com');
  assert.notEqual(args.code_digest, sha256(code), 'an unkeyed digest of a million codes IS the code');
  assert.equal(args.code_digest, hmacSha256('test-secret', `recovery-code:user-a:${code}`), 'keyed, and bound to the account');
});

test('sendCode: a project with no code template refuses, and does not mail a link instead', async (t) => {
  mockCaptcha(t, true);
  const { post, calls, state } = harness(); // no deliverCode in deps
  const res = await post({ action: 'sendCode', email: 'a@example.com', captchaToken: VALID });
  assert.equal(res.status, 503);
  assert.deepEqual(await res.json(), { ok: false, message: 'Code delivery is not switched on for this project.' });
  assert.equal(calls.length, 0, 'no rate-limit slot spent on a build that cannot deliver');
  assert.equal(state.deliverCalls.length, 0, 'a link was not silently mailed instead');
});

test('sendCode: a delivery failure is reported as one, not as the success the row might suggest', async (t) => {
  mockCaptcha(t, true);
  const { post, state } = harness({ codeDelivery: 'fail' });
  const res = await post({ action: 'sendCode', email: 'a@example.com', captchaToken: VALID });
  assert.equal(res.status, 503);
  assert.equal((await res.json()).ok, false);
  assert.equal(state.codeCalls.length, 1);
});

test('sendCode: replacing a verified inbox needs a fresh sign-in, and says so with the code the app routes on', async (t) => {
  mockCaptcha(t, true);
  const stale = jwtWith({ sub: 'user-a', amr: [{ method: 'password', timestamp: nowSec() - 7200 }] });
  const { post, calls, state } = harness({ codeDelivery: true, ...verifiedBinding });
  const res = await post({ action: 'sendCode', email: 'a@example.com', captchaToken: VALID }, stale);
  assert.equal(res.status, 403);
  const body = await res.json();
  assert.equal(body.code, 'reauth_required');
  assert.equal(body.ok, false);
  assert.deepEqual(calls.map(c => c.name), ['has_verified_recovery'], 'no code issued');
  assert.equal(state.codeCalls.length, 0);
});

test('sendCode: the database answers are passed through with their shape, and nothing is mailed when issuing failed', async (t) => {
  mockCaptcha(t, true);
  for (const [message, status] of [
    ['Too many codes sent. Try again in a little while.', 429],
    ['An approved account is required to set a recovery email', 403],
    ['Enter a valid email address', 400],
    ['boom', 400],
  ]) {
    const { post, state } = harness({
      codeDelivery: true,
      rpcImpl: async (name) => (name === 'has_verified_recovery' ? { data: false, error: null } : { data: null, error: { message } }),
    });
    const res = await post({ action: 'sendCode', email: 'a@example.com', captchaToken: VALID });
    assert.equal(res.status, status, message);
    assert.equal((await res.json()).ok, false);
    assert.equal(state.codeCalls.length, 0, message);
  }
});

test('verifyCode: the address in the body cannot choose what gets bound; only the code digest does', async (t) => {
  const calls = [];
  const h = recoveryEmailHandler({
    identify: () => 'user-a',
    turnstileSecret: () => 'test-secret',
    rpc: async (name, args) => { calls.push({ name, args }); return { data: { previous: null, current: 'a@example.com' }, error: null }; },
    appUrl: () => 'https://campus.example',
    deliver: async () => { throw new Error('must not deliver'); },
    deliverCode: async () => { throw new Error('must not mail'); },
    notifyChange: async () => true,
  });
  const post = (input) => h(new Request('https://fn.example', { method: 'POST', headers: { Authorization: `Bearer ${freshJwt()}` }, body: JSON.stringify(input) }));

  assert.equal((await post({ action: 'verifyCode', email: 'victim@example.com', code: '12345' })).status, 400, 'five digits is not a code');
  assert.equal(calls.length, 0);

  const res = await post({ action: 'verifyCode', email: 'victim@example.com', code: '123456' });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true, message: 'This inbox is now your verified recovery address.' });
  assert.deepEqual(calls.map(c => c.name), ['verify_recovery_email_code']);
  assert.deepEqual(Object.keys(calls[0].args).sort(), ['code_digest', 'u'], 'the submitted email never reaches the RPC');
  assert.equal(calls[0].args.code_digest, hmacSha256('test-secret', 'recovery-code:user-a:123456'));
});

test('verifyCode: expired and wrong are different answers, because the frame draws them differently', async (t) => {
  for (const [message, status, expired] of [
    ['expired', 400, true],
    ['That code is not right. 4 tries left.', 400, false],
    ['Too many tries. Send yourself a new code.', 429, false],
    ['Address already linked to another account', 409, false],
    ['Send a new code first', 400, false],
  ]) {
    const h = recoveryEmailHandler({
      identify: () => 'user-a',
      turnstileSecret: () => 'test-secret',
      rpc: async () => ({ data: null, error: { message } }),
      appUrl: () => 'https://campus.example',
      deliver: async () => true,
      notifyChange: async () => true,
    });
    const res = await h(new Request('https://fn.example', { method: 'POST', headers: { Authorization: `Bearer ${freshJwt()}` }, body: JSON.stringify({ action: 'verifyCode', code: '123456' }) }));
    assert.equal(res.status, status, message);
    const body = await res.json();
    assert.equal(body.ok, false);
    assert.equal(Boolean(body.expired), expired, message);
    assert.ok(typeof body.message === 'string' && body.message.length > 0, 'never a bare status');
  }
});

test('verifyCode: a replaced inbox is told, best-effort, and a failed notice still confirms', async (t) => {
  const notify = [];
  const build = (throws) => recoveryEmailHandler({
    identify: () => 'user-a',
    turnstileSecret: () => 'test-secret',
    rpc: async () => ({ data: { previous: 'old@example.com', current: 'new@example.com' }, error: null }),
    appUrl: () => 'https://campus.example',
    deliver: async () => true,
    notifyChange: async (previous, current) => {
      notify.push({ previous, current });
      if (throws) throw new Error('mailer down');
      return true;
    },
  });
  const req = () => new Request('https://fn.example', { method: 'POST', headers: { Authorization: `Bearer ${freshJwt()}` }, body: JSON.stringify({ action: 'verifyCode', code: '123456' }) });
  assert.equal((await build(false)(req())).status, 200);
  assert.equal((await build(true)(req())).status, 200, 'the notice never gates the confirmation');
  assert.equal(notify.length, 2);
  assert.deepEqual(notify[0], { previous: 'old@example.com', current: 'new@example.com' });
});

test('the code actions are POST-only, and an unknown action still answers 400', async () => {
  const { handle, post } = harness({ codeDelivery: true });
  assert.equal((await handle(new Request('https://fn.example', { method: 'GET' }))).status, 405);
  assert.equal((await post({ action: 'sendCode' })).status, 400, 'no email, no session-free path');
  assert.equal((await post({ action: 'delete' })).status, 400);
});
