// Handler-level tests for the password-reset Edge Function.
//
// Re-cut from #4 against the function as it stands on main: the Turnstile gate,
// the single `resolve_password_reset_account` RPC (recovery address included),
// and the app-shell native path. No network: every Supabase and Brevo call is a
// scripted fetch reply, and the deployed entry point is loaded directly so the
// real handler and its helpers are under test.
//
// Run: deno test --node-modules-dir=auto --allow-net --allow-env \
//        supabase/functions/password-reset/index_test.ts

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

const SUPABASE_URL = 'https://supabase.example.invalid';
const APP_ORIGIN = 'https://app.example.invalid';
const FUNCTION_URL = `${SUPABASE_URL}/functions/v1/password-reset`;
const SERVICE_KEY = 'test-service-role';
const OWNER_ID = '00000000-0000-4000-8000-000000000001';
const AUTH_EMAIL = 'login@example.invalid';
const RECOVERY_EMAIL = 'recovery@example.invalid';
const CLIENT_IP = '192.0.2.15';
const APP_SHELL = 'https://localhost';

// Capture Deno.serve's handler while loading the actual deployed entry point.
let handle: (req: Request) => Promise<Response>;
const serve = Deno.serve;
Deno.serve = ((handler: typeof handle) => {
  handle = handler;
}) as typeof serve;
try {
  await import('./index.ts');
} finally {
  Deno.serve = serve;
}

function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

/**
 * A request from the installed app: `platform: 'native'` plus the WebView's own
 * origin. That pair is what skips Turnstile; the web path is tested separately.
 */
function post(identifier: string, overrides: Record<string, unknown> = {}): Request {
  return new Request(FUNCTION_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: APP_SHELL,
      'x-forwarded-for': `198.51.100.9, ${CLIENT_IP}`,
    },
    body: JSON.stringify({ identifier, platform: 'native', ...overrides }),
  });
}

function resolvedRow(recovery: unknown = RECOVERY_EMAIL): unknown[] {
  return [{ auth_email: AUTH_EMAIL, owner_id: OWNER_ID, recovery_email: recovery }];
}

async function exercise(req: Request, replies: (Response | Error)[] = []) {
  const originalFetch = globalThis.fetch;
  const originalEnvGet = Deno.env.get;
  const env = new Map<string, string>([
    ['SUPABASE_URL', SUPABASE_URL],
    ['SUPABASE_SERVICE_ROLE_KEY', SERVICE_KEY],
    ['APP_URL', APP_ORIGIN],
    ['ALLOWED_APP_ORIGINS', APP_ORIGIN],
    ['BREVO_API_KEY', 'test-brevo-key'],
    ['BREVO_SENDER_EMAIL', 'sender@example.invalid'],
  ]);
  Deno.env.get = (name: string) => env.get(name);
  const calls: Request[] = [];
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    calls.push(new Request(input as RequestInfo, init));
    const reply = replies[calls.length - 1];
    if (reply instanceof Error) throw reply;
    if (!reply) throw new Error(`Unexpected fetch #${calls.length}`);
    return reply.clone();
  }) as typeof fetch;
  try {
    const response = await handle(req);
    return { response, calls };
  } finally {
    globalThis.fetch = originalFetch;
    Deno.env.get = originalEnvGet;
  }
}

async function assertGenericSuccess(response: Response, allowedOrigin: string) {
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
  assert.equal(response.headers.get('Access-Control-Allow-Origin'), allowedOrigin);
  assert.deepEqual(await response.json(), { ok: true });
}

Deno.test('answers preflight for the app shell, rejects non-POST, and validates input before any lookup', async () => {
  const preflight = await exercise(
    new Request(FUNCTION_URL, { method: 'OPTIONS', headers: { Origin: APP_SHELL } })
  );
  assert.equal(preflight.response.status, 204);
  assert.equal(preflight.response.headers.get('Access-Control-Allow-Origin'), APP_SHELL);
  assert.equal(preflight.response.headers.get('Access-Control-Allow-Methods'), 'POST, OPTIONS');
  assert.equal(
    preflight.response.headers.get('Access-Control-Allow-Headers'),
    'authorization, x-client-info, apikey, content-type'
  );
  assert.equal(preflight.calls.length, 0);

  const get = await exercise(new Request(FUNCTION_URL, { headers: { Origin: APP_SHELL } }));
  assert.equal(get.response.status, 405);
  assert.equal(get.calls.length, 0);

  for (const body of ['', 'not json', '[]', JSON.stringify({ identifier: '  ' })]) {
    const bad = await exercise(
      new Request(FUNCTION_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: APP_SHELL },
        body,
      })
    );
    assert.ok([400, 413].includes(bad.response.status), `status for ${body || 'empty'}`);
    assert.equal(bad.calls.length, 0);
  }
});

Deno.test('the web path still needs a Turnstile token and fails before touching Supabase', async () => {
  const web = new Request(FUNCTION_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: APP_ORIGIN },
    body: JSON.stringify({ identifier: '18001234' }),
  });
  const { response, calls } = await exercise(web);
  assert.equal(response.status, 403);
  assert.deepEqual(await response.json(), {
    error: 'Security check failed, refresh and try again.',
    code: 'captcha_failed',
  });
  assert.equal(calls.length, 0);
});

Deno.test('answers an origin outside the allowlist without CORS headers', async () => {
  const { response } = await exercise(
    new Request(FUNCTION_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://evil.example' },
      body: JSON.stringify({ identifier: '18001234', platform: 'native' }),
    })
  );
  assert.equal(response.headers.get('Access-Control-Allow-Origin'), null);
  assert.equal(response.headers.get('Vary'), 'Origin');
});

Deno.test('rate-limits, resolves the account, and mails the generated link only to the recovery address', async () => {
  const identifier = 'CLI/2020/001';
  const token = 'test/token?&+';
  const { response, calls } = await exercise(post(identifier), [
    Response.json(true),
    Response.json(resolvedRow()),
    Response.json(true),
    Response.json({ hashed_token: token }),
    new Response(null, { status: 201 }),
  ]);

  await assertGenericSuccess(response, APP_SHELL);
  assert.equal(calls.length, 5);

  const [rate, resolve, ceiling, , mail] = calls;
  assert.ok(rate.url.includes('/rest/v1/rpc/consume_password_reset_rate_limit'));
  const rateBody = await rate.json();
  // One canonical identifier key, lowercased and trimmed like public.norm_hash.
  assert.equal(rateBody.p_identifier_hash, sha256(identifier.toLowerCase()));
  // The rightmost x-forwarded-for entry is the trusted peer, hashed unsalted
  // because neither RATE_LIMIT_PEPPER nor TURNSTILE_SECRET_KEY is set here.
  assert.equal(rateBody.p_ip_hash, sha256(CLIENT_IP));

  assert.ok(resolve.url.includes('/rest/v1/rpc/resolve_password_reset_account'));
  assert.deepEqual(await resolve.json(), { identifier });

  // The per-destination ceiling is charged on the normalised address, before a
  // link is minted, so the cost of a throttled request is one hash and nothing else.
  assert.ok(ceiling.url.includes('/rest/v1/rpc/consume_reset_destination_limit'));
  assert.deepEqual(await ceiling.json(), {
    p_destination_hash: sha256(RECOVERY_EMAIL),
    p_window_seconds: 86400,
    p_max: 5,
  });

  assert.equal(mail.url, 'https://api.brevo.com/v3/smtp/email');
  assert.equal(mail.headers.get('api-key'), 'test-brevo-key');
  const mailBody = await mail.json();
  assert.deepEqual(mailBody.to, [{ email: RECOVERY_EMAIL }]);
  assert.ok(!JSON.stringify(mailBody.to).includes(AUTH_EMAIL));
  assert.ok(mailBody.htmlContent.includes(encodeURIComponent(token)));
  // The app asked for the app path, so the link comes back to the one fixed
  // NATIVE_AUTH_REDIRECT callback and never to a caller-supplied URL.
  assert.ok(
    mailBody.htmlContent.includes(encodeURIComponent('gsuconnect://auth/callback'))
  );
  assert.ok(mailBody.htmlContent.includes('type=recovery'));
});

Deno.test('a durable denial is a 429 and never reaches the account lookup', async () => {
  const { response, calls } = await exercise(post('18009999'), [Response.json(false)]);
  assert.equal(response.status, 429);
  assert.equal(response.headers.get('Retry-After'), '900');
  assert.equal(calls.length, 1);
});

Deno.test('a rate-limit RPC error falls back to the in-memory window instead of failing open or closed', async () => {
  const identifier = '18005555';
  const token = 'fallback-token';
  const { response, calls } = await exercise(post(identifier), [
    new Response('boom', { status: 500 }),
    Response.json(resolvedRow()),
    new Response('boom', { status: 500 }),
    Response.json({ hashed_token: token }),
    new Response(null, { status: 201 }),
  ]);
  await assertGenericSuccess(response, APP_SHELL);
  assert.equal(calls.length, 5);
  assert.ok(calls[1].url.includes('/rest/v1/rpc/resolve_password_reset_account'));
  // A ceiling that cannot be read must not become an outage: delivery proceeds,
  // exactly like the rate-limit fallback above.
  assert.ok(calls[2].url.includes('/rest/v1/rpc/consume_reset_destination_limit'));
});

Deno.test('no match, a missing recovery address, and a generateLink failure all answer exactly the same', async () => {
  const cases: Array<{ replies: (Response | Error)[]; calls: number }> = [
    { replies: [Response.json(true), Response.json([])], calls: 2 },
    { replies: [Response.json(true), Response.json(resolvedRow(null))], calls: 2 },
    {
      replies: [
        Response.json(true),
        Response.json(resolvedRow()),
        Response.json(true),
        new Response(null, { status: 500 }),
      ],
      calls: 4,
    },
  ];
  let index = 0;
  for (const entry of cases) {
    index += 1;
    const { response, calls } = await exercise(post(`1800100${index}`), entry.replies);
    await assertGenericSuccess(response, APP_SHELL);
    assert.equal(calls.length, entry.calls);
    // No email is sent in any of these outcomes.
    assert.ok(calls.every((call) => !call.url.includes('api.brevo.com')));
  }
});

Deno.test('a synthetic login address is never mailed and never reaches the link step', async () => {
  const { response, calls } = await exercise(post('18008888'), [
    Response.json(true),
    Response.json(resolvedRow('18008888@gsuconnect.app')),
  ]);
  await assertGenericSuccess(response, APP_SHELL);
  assert.equal(calls.length, 2);
  assert.ok(!calls.some((call) => call.url.includes('api.brevo.com')));
});

Deno.test('a destination over its ceiling answers like a send and mints no link', async () => {
  const { response, calls } = await exercise(post('18006666'), [
    Response.json(true),
    Response.json(resolvedRow()),
    Response.json(false),
  ]);
  await assertGenericSuccess(response, APP_SHELL);
  assert.equal(calls.length, 3);
  // No generateLink and no Brevo: a refused destination costs nothing.
  assert.ok(!calls.some((call) => call.url.includes('api.brevo.com')));
});

Deno.test('missing Brevo configuration still applies the rate limit and answers generically', async () => {
  const originalFetch = globalThis.fetch;
  const originalEnvGet = Deno.env.get;
  const env = new Map<string, string>([
    ['SUPABASE_URL', SUPABASE_URL],
    ['SUPABASE_SERVICE_ROLE_KEY', SERVICE_KEY],
    ['APP_URL', APP_ORIGIN],
  ]);
  Deno.env.get = (name: string) => env.get(name);
  const calls: Request[] = [];
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    calls.push(new Request(input as RequestInfo, init));
    return Response.json(true);
  }) as typeof fetch;
  try {
    const response = await handle(post('18007777'));
    await assertGenericSuccess(response, APP_SHELL);
    assert.equal(calls.length, 1);
  } finally {
    globalThis.fetch = originalFetch;
    Deno.env.get = originalEnvGet;
  }
});
