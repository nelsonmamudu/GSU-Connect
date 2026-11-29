// CORS policy for the browser-facing Edge Functions (phase 0, step 8).
//
// The policy replaced a hardcoded `Access-Control-Allow-Origin: *` on all three
// functions, so these tests are mostly about the negative cases: a stranger's
// origin must get nothing, and the app's own origins must keep working.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  corsHeaders,
  parseAllowedOrigins,
  resolveCorsOrigin,
  withCors,
  withCorsPolicy,
} from '../supabase/functions/_shared/cors.ts';
import { isNativeAppRequest } from '../supabase/functions/_shared/native-request.ts';

const APP = 'https://gsuconnect.com';
const APP2 = 'https://gsu-connect.vercel.app';
const ALLOWED = parseAllowedOrigins(`${APP}, ${APP2}`);

test('parsing drops anything that is not a bare https origin', () => {
  // A wildcard or a path in the secret must never become a policy.
  assert.deepEqual(
    parseAllowedOrigins('https://a.example, *, http://b.example, https://c.example/path?x=1,https://u:p@d.example'),
    ['https://a.example']
  );
  // Trailing slashes, duplicates and whitespace collapse to the origin.
  assert.deepEqual(parseAllowedOrigins('https://a.example/, https://a.example ,  '), ['https://a.example']);
  assert.deepEqual(parseAllowedOrigins(undefined), []);
  assert.deepEqual(parseAllowedOrigins(''), []);
});

test('the app origins are allowed', () => {
  assert.equal(resolveCorsOrigin(APP, ALLOWED), APP);
  assert.equal(resolveCorsOrigin(APP2, ALLOWED), APP2);
});

test('a stranger origin gets no allow-origin header at all', () => {
  const evil = 'https://gsuconnect.com.evil.example';
  assert.equal(resolveCorsOrigin(evil, ALLOWED), null);
  assert.equal(resolveCorsOrigin('https://evil.example', ALLOWED), null);
  // The wildcard is not an origin and must never be echoed back.
  assert.equal(resolveCorsOrigin('*', ALLOWED), null);
  assert.equal(resolveCorsOrigin('null', ALLOWED), null);
  assert.equal(resolveCorsOrigin(null, ALLOWED), null);
  assert.equal(resolveCorsOrigin('', ALLOWED), null);
});

test('a lookalike host is not accepted by prefix matching', () => {
  // Guards against a `startsWith` style check being introduced later.
  for (const origin of [
    'https://gsu-connect.vercel.app.evil.example',
    'https://evil-gsu-connect.vercel.app',
    'http://gsu-connect.vercel.app',
  ]) {
    assert.equal(resolveCorsOrigin(origin, ALLOWED), null, origin);
  }
});

test('this project\'s preview deployments still work', () => {
  const preview =
    'https://gsu-connect-git-arena-be498905-gsu-connect-nelsongmamudu-4506.vercel.app';
  assert.equal(resolveCorsOrigin(preview, ALLOWED), preview);
  assert.equal(resolveCorsOrigin('https://gsu-connect-nelsongmamudu-4506.vercel.app', ALLOWED),
    'https://gsu-connect-nelsongmamudu-4506.vercel.app');
  // Another team's Vercel account cannot ride on the pattern.
  assert.equal(
    resolveCorsOrigin('https://gsu-connect-git-main-someone-else.vercel.app', ALLOWED),
    null
  );
});

test('the installed app shell origin is allowed and nothing else new is', () => {
  // Capacitor serves the bundled build from https://localhost, so app calls to
  // the edge functions are cross-origin and need this entry.
  assert.equal(resolveCorsOrigin('https://localhost', ALLOWED), 'https://localhost');
  assert.equal(resolveCorsOrigin('https://localhost.evil.example', ALLOWED), null);
});

test('only the app shell may skip the Turnstile challenge', () => {
  const shell = new Request('https://fn.example', {method: 'POST', headers: {Origin: 'https://localhost'}});
  assert.equal(isNativeAppRequest(shell, 'native'), true);
  // A browser cannot forge Origin, so a web page cannot claim the exemption.
  assert.equal(isNativeAppRequest(new Request('https://fn.example', {method: 'POST', headers: {Origin: APP}}), 'native'), false);
  // Nor can an ordinary client that simply leaves the header out.
  assert.equal(isNativeAppRequest(new Request('https://fn.example', {method: 'POST'}), 'native'), false);
  // The platform field alone never skips it.
  assert.equal(isNativeAppRequest(shell, 'web'), false);
  assert.equal(isNativeAppRequest(shell, undefined), false);
});

test('local development works over loopback only', () => {  assert.equal(resolveCorsOrigin('http://localhost:5173', ALLOWED), 'http://localhost:5173');
  assert.equal(resolveCorsOrigin('http://127.0.0.1:3000', ALLOWED), 'http://127.0.0.1:3000');
  // http to a public host is not local development.
  assert.equal(resolveCorsOrigin('http://gsuconnect.com', ALLOWED), null);
  assert.equal(resolveCorsOrigin('http://localhost.evil.example', ALLOWED), null);
});

test('headers are emitted only for an allowed origin, and always vary', () => {
  const ok = corsHeaders(APP);
  assert.equal(ok['Access-Control-Allow-Origin'], APP);
  assert.equal(ok.Vary, 'Origin');
  assert.match(ok['Access-Control-Allow-Methods'], /POST, OPTIONS/);

  const denied = corsHeaders(null);
  assert.equal(denied['Access-Control-Allow-Origin'], undefined);
  // Caching still has to key on the request origin, or a denial could be
  // cached and served to an allowed origin.
  assert.equal(denied.Vary, 'Origin');
});

test('wrapping a reply strips the old wildcard before applying the policy', async () => {
  // Handlers still set `*` internally; the boundary must overwrite it, not add.
  // A fresh Response each time: a body can only be consumed once.
  const make = () =>
    new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json' },
    });
  const wrapped = withCors(make(), APP);
  assert.equal(wrapped.headers.get('access-control-allow-origin'), APP);
  assert.equal(wrapped.headers.get('vary'), 'Origin');
  assert.equal(wrapped.headers.get('content-type'), 'application/json');
  assert.deepEqual(await wrapped.json(), { ok: true });

  const blocked = withCors(make(), null);
  assert.equal(blocked.headers.get('access-control-allow-origin'), null);
  // The body is still delivered to a non-browser caller; the browser is what
  // refuses to expose it.
  assert.deepEqual(await blocked.json(), { ok: true });
});

test('preflight is answered 204 with the policy applied, and the handler is not run', async () => {
  let called = false;
  const wrapped = withCorsPolicy(
    async () => {
      called = true;
      return new Response('ok');
    },
    { allowedOrigins: () => ALLOWED }
  );

  const allowed = await wrapped(
    new Request('https://fn.example', { method: 'OPTIONS', headers: { Origin: APP } })
  );
  assert.equal(allowed.status, 204);
  assert.equal(allowed.headers.get('access-control-allow-origin'), APP);
  assert.equal(called, false, 'preflight must not touch the handler');

  const denied = await wrapped(
    new Request('https://fn.example', {
      method: 'OPTIONS',
      headers: { Origin: 'https://evil.example' },
    })
  );
  assert.equal(denied.status, 204);
  assert.equal(denied.headers.get('access-control-allow-origin'), null);
});

test('a normal request is answered by the handler with the resolved origin', async () => {
  const wrapped = withCorsPolicy(async () => new Response('ok', { status: 200 }), {
    allowedOrigins: () => ALLOWED,
  });
  const res = await wrapped(
    new Request('https://fn.example', { method: 'POST', headers: { Origin: APP } })
  );
  assert.equal(res.status, 200);
  assert.equal(await res.text(), 'ok');
  assert.equal(res.headers.get('access-control-allow-origin'), APP);
});

test('no function ships a wildcard origin any more', () => {
  for (const name of ['password-reset', 'recovery-email', 'staff-email']) {
    const source = readFileSync(
      new URL(`../supabase/functions/${name}/index.ts`, import.meta.url),
      'utf8'
    );
    assert.match(source, /withCorsPolicy\(/, `${name} must be wrapped`);
    assert.match(source, /parseAllowedOrigins\(/, `${name} must read the allowlist`);
  }
  const shared = readFileSync(
    new URL('../supabase/functions/_shared/cors.ts', import.meta.url),
    'utf8'
  );
  // The one place `*` may appear is the comment explaining why it was removed.
  const code = shared
    .split('\n')
    .filter((line) => !line.trim().startsWith('//'))
    .join('\n');
  assert.doesNotMatch(code, /'\*'/, 'the policy must not emit a wildcard origin');
});

test('deployed function auth flags match config.toml', () => {
  // password-reset must stay callable while signed out; the other two require a
  // token. A drift here either breaks password recovery or opens a function.
  const toml = readFileSync(new URL('../supabase/config.toml', import.meta.url), 'utf8');
  // Section bodies, without the table header itself (which contains a `[`).
  const section = (name: string) => {
    const start = toml.indexOf(`[functions.${name}]`);
    assert.ok(start >= 0, `config.toml must declare [functions.${name}]`);
    const body = toml.slice(start + `[functions.${name}]`.length);
    return body.slice(0, body.indexOf('['));
  };
  assert.match(section('password-reset'), /verify_jwt = false/);
  assert.match(section('recovery-email'), /verify_jwt = true/);
  assert.match(section('staff-email'), /verify_jwt = true/);
});
