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

type Replies =
  | (Response | Error)[]
  | ((call: Request, index: number) => Response | Error | Promise<Response | Error>);

async function exercise(req: Request, replies: Replies = []) {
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
    const index = calls.length - 1;
    const reply = typeof replies === 'function' ? await replies(calls[index], index) : replies[index];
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
    Response.json(true),
    Response.json({ hashed_token: token }),
    new Response(null, { status: 201 }),
  ]);

  await assertGenericSuccess(response, APP_SHELL);
  assert.equal(calls.length, 6);

  const [rate, resolve, inboxCeiling, callerCeiling, , mail] = calls;
  assert.ok(rate.url.includes('/rest/v1/rpc/consume_password_reset_rate_limit'));
  const rateBody = await rate.json();
  // One canonical identifier key, lowercased and trimmed like public.norm_hash.
  assert.equal(rateBody.p_identifier_hash, sha256(identifier.toLowerCase()));
  // The rightmost x-forwarded-for entry is the trusted peer, hashed unsalted
  // because neither RATE_LIMIT_PEPPER nor TURNSTILE_SECRET_KEY is set here.
  assert.equal(rateBody.p_ip_hash, sha256(CLIENT_IP));

  assert.ok(resolve.url.includes('/rest/v1/rpc/resolve_password_reset_account'));
  assert.deepEqual(await resolve.json(), { identifier });

  // Two destination ceilings are charged before a link is minted, so the cost
  // of a throttled request is two hashes and nothing else: the inbox's shared
  // allowance first, then the caller's own. The shared one goes first because
  // it is the only one a third party can exhaust, and neither consume can be
  // undone, so a refusal there must not spend the caller's private five.
  const ipHash = sha256(CLIENT_IP);
  assert.ok(inboxCeiling.url.includes('/rest/v1/rpc/consume_reset_destination_limit'));
  assert.deepEqual(await inboxCeiling.json(), {
    p_destination_hash: sha256(RECOVERY_EMAIL),
    p_window_seconds: 86400,
    p_max: 20,
  });
  assert.ok(callerCeiling.url.includes('/rest/v1/rpc/consume_reset_destination_limit'));
  assert.deepEqual(await callerCeiling.json(), {
    p_destination_hash: sha256(`password-reset-dest-caller:${ipHash}:${RECOVERY_EMAIL}`),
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
    new Response('boom', { status: 500 }),
    Response.json({ hashed_token: token }),
    new Response(null, { status: 201 }),
  ]);
  await assertGenericSuccess(response, APP_SHELL);
  assert.equal(calls.length, 6);
  assert.ok(calls[1].url.includes('/rest/v1/rpc/resolve_password_reset_account'));
  // A ceiling that cannot be read must not become an outage: delivery proceeds,
  // exactly like the rate-limit fallback above, for either budget.
  assert.ok(calls[2].url.includes('/rest/v1/rpc/consume_reset_destination_limit'));
  assert.ok(calls[3].url.includes('/rest/v1/rpc/consume_reset_destination_limit'));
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
        Response.json(true),
        new Response(null, { status: 500 }),
      ],
      calls: 5,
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

Deno.test('a destination over either ceiling answers like a send and mints no link', async () => {
  const cases: Array<(Response | Error)[]> = [
    // The inbox as a whole is at its shared limit.
    [Response.json(true), Response.json(resolvedRow()), Response.json(false)],
    // Shared allowance intact, but this caller has spent its own five.
    [
      Response.json(true),
      Response.json(resolvedRow()),
      Response.json(true),
      Response.json(false),
    ],
  ];
  for (const replies of cases) {
    const { response, calls } = await exercise(post('18006666'), replies);
    await assertGenericSuccess(response, APP_SHELL);
    assert.equal(calls.length, replies.length);
    // No generateLink and no Brevo: a refused destination costs nothing.
    assert.ok(!calls.some((call) => call.url.includes('api.brevo.com')));
  }
});

/** The two destination hashes a request charges, in charge order. */
async function ceilingHashes(calls: Request[]): Promise<string[]> {
  const hashes: string[] = [];
  for (const call of calls) {
    if (!call.url.includes('consume_reset_destination_limit')) continue;
    const body = (await call.json()) as { p_destination_hash: string };
    hashes.push(body.p_destination_hash);
  }
  return hashes;
}

async function mailTo(recovery: unknown): Promise<string[]> {
  const { response, calls } = await exercise(post('18004444'), [
    Response.json(true),
    Response.json(resolvedRow(recovery)),
    Response.json(true),
    Response.json(true),
    Response.json({ hashed_token: 'alias-token' }),
    new Response(null, { status: 201 }),
  ]);
  await assertGenericSuccess(response, APP_SHELL);
  return ceilingHashes(calls);
}

Deno.test('every spelling of one inbox shares one budget, at any provider', async () => {
  const ipHash = sha256(CLIENT_IP);
  const expected = (canonical: string) => [
    sha256(canonical),
    sha256(`password-reset-dest-caller:${ipHash}:${canonical}`),
  ];

  // Case, dots, a +tag and googlemail.com are one mailbox.
  for (const spelling of ['A.B+promo@GoogleMail.com', 'ab@gmail.com', 'a.b@GMAIL.COM']) {
    assert.deepEqual(await mailTo(spelling), expected('ab@gmail.com'), spelling);
  }

  // A +tag at another provider is one mailbox too. Dots are NOT folded there.
  for (const spelling of ['AB+Trial@Example.invalid', 'ab+other@example.invalid']) {
    assert.deepEqual(await mailTo(spelling), expected('ab@example.invalid'), spelling);
  }
  assert.deepEqual(await mailTo('a.b@Example.invalid'), expected('a.b@example.invalid'));
});

Deno.test('one caller spending its whole budget cannot stop the owner getting a link', async () => {
  const spent = new Map<string, number>();
  const delivered: string[] = [];
  // A faithful stand-in for consume_reset_destination_limit: one row per hash,
  // refused once the caller-supplied max is exceeded.
  const ledger = async (call: Request): Promise<Response> => {
    if (call.url.includes('consume_password_reset_rate_limit')) return Response.json(true);
    if (call.url.includes('resolve_password_reset_account')) return Response.json(resolvedRow());
    if (call.url.includes('consume_reset_destination_limit')) {
      const body = (await call.json()) as { p_destination_hash: string; p_max: number };
      const used = (spent.get(body.p_destination_hash) ?? 0) + 1;
      spent.set(body.p_destination_hash, used);
      return Response.json(used <= body.p_max);
    }
    if (call.url.includes('api.brevo.com')) {
      const body = (await call.json()) as { to: { email: string }[] };
      delivered.push(body.to[0].email);
      return new Response(null, { status: 201 });
    }
    return Response.json({ hashed_token: 'owner-token' });
  };
  const from = (ip: string) =>
    new Request(FUNCTION_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: APP_SHELL,
        'x-forwarded-for': ip,
      },
      body: JSON.stringify({ identifier: 'CLI/2020/001', platform: 'native' }),
    });

  // A third party knows the identifier and holds one IP.
  for (let attempt = 1; attempt <= 6; attempt += 1) {
    const { response } = await exercise(from('203.0.113.7'), ledger);
    await assertGenericSuccess(response, APP_SHELL);
  }
  // Five sends, then a refusal that answers exactly like a send.
  assert.equal(delivered.length, 5);
  const attackerRow = sha256(`password-reset-dest-caller:${sha256('203.0.113.7')}:${RECOVERY_EMAIL}`);
  const ownerRow = sha256(`password-reset-dest-caller:${sha256('198.51.100.4')}:${RECOVERY_EMAIL}`);
  assert.equal(spent.get(attackerRow), 6, "the attacker's own row absorbed the refusal");
  assert.equal(spent.get(ownerRow), undefined, 'the owner has spent nothing yet');

  // The owner's own device still has its full allowance, so recovery works.
  const { response } = await exercise(from('198.51.100.4'), ledger);
  await assertGenericSuccess(response, APP_SHELL);
  assert.equal(delivered.length, 6);
  assert.equal(delivered.at(-1), RECOVERY_EMAIL);
  assert.equal(spent.get(ownerRow), 1);
  assert.equal(spent.get(sha256(RECOVERY_EMAIL)), 7);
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

// The residual of the reorder, stated as a test rather than a paragraph.
//
// Charging the shared bucket first means a refused request no longer spends the
// caller's own five. It does not stop a third party from draining a mailbox's
// shared 20/24h ceiling: once that ceiling is gone, the owner's own attempt is
// refused too, and the mailbox receives no reset mail until the window rolls
// over. Giving the owner a bypass would let one caller send unbounded mail to
// one address, so the ceiling stays. What this test pins down is that the
// failure is a refusal, not a spend of the owner's allowance.
Deno.test('an exhausted shared ceiling refuses the mailbox owner too — the documented residual', async () => {
  const spent = new Map<string, number>([ [sha256(RECOVERY_EMAIL), 20] ]);
  const delivered: string[] = [];
  const ledger = async (call: Request): Promise<Response> => {
    if (call.url.includes('consume_password_reset_rate_limit')) return Response.json(true);
    if (call.url.includes('resolve_password_reset_account')) return Response.json(resolvedRow());
    if (call.url.includes('consume_reset_destination_limit')) {
      const body = (await call.json()) as { p_destination_hash: string; p_max: number };
      const used = (spent.get(body.p_destination_hash) ?? 0) + 1;
      spent.set(body.p_destination_hash, used);
      return Response.json(used <= body.p_max);
    }
    if (call.url.includes('api.brevo.com')) {
      const body = (await call.json()) as { to: { email: string }[] };
      delivered.push(body.to[0].email);
      return new Response(null, { status: 201 });
    }
    return Response.json({ hashed_token: 'owner-token' });
  };
  const from = (ip: string) =>
    new Request(FUNCTION_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: APP_SHELL, 'x-forwarded-for': ip },
      body: JSON.stringify({ identifier: 'CLI/2020/001', platform: 'native' }),
    });

  const { response } = await exercise(from('198.51.100.4'), ledger);
  await assertGenericSuccess(response, APP_SHELL);
  assert.equal(delivered.length, 0, 'the owner gets nothing while the shared ceiling is spent');
  const ownerRow = sha256(`password-reset-dest-caller:${sha256('198.51.100.4')}:${RECOVERY_EMAIL}`);
  assert.equal(spent.get(ownerRow), undefined, "and the refusal does not spend the owner's own five");
  assert.equal(spent.get(sha256(RECOVERY_EMAIL)), 21, 'the refused attempt still costs one shared slot');
});
