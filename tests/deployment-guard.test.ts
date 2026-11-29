// Deployment guard for the server-side API routes (phase 0, step 9).
//
// The routes hold the B2 write credentials and the Supabase service-role secret.
// Those variables are currently attached to preview and development as well as
// production, so the guard is the code half of the fix: a preview build that
// still receives them must refuse to act on them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  blockedOutsideProduction,
  deploymentEnv,
  deploymentLabel,
  isProductionDeployment,
  refuseOutsideProduction,
} from '../api/_lib/deploymentGuard.js';

test('only a production deployment may run the routes', () => {
  // Absent VERCEL_ENV is off-platform: local dev and the tests. Allowed.
  assert.equal(isProductionDeployment({}), true);
  assert.equal(isProductionDeployment({ VERCEL_ENV: 'production' }), true);
  assert.equal(isProductionDeployment({ VERCEL_ENV: 'PRODUCTION' }), true);
  assert.equal(isProductionDeployment({ VERCEL_ENV: ' production ' }), true);

  // Everything else is refused, including a value someone typed by hand.
  for (const env of ['preview', 'development', 'staging', 'dev', 'qa', 'Preview']) {
    const key = env.trim().toLowerCase() === 'preview' ? 'preview' : env;
    assert.equal(isProductionDeployment({ VERCEL_ENV: key }), key.toLowerCase() === 'production', key);
  }
  assert.equal(blockedOutsideProduction({ VERCEL_ENV: 'preview' }), true);
  assert.equal(blockedOutsideProduction({ VERCEL_ENV: 'development' }), true);
  assert.equal(blockedOutsideProduction({ VERCEL_ENV: 'production' }), false);
  assert.equal(blockedOutsideProduction({}), false);
});

test('the reported environment is never a secret', () => {
  assert.equal(deploymentEnv({}), null);
  assert.equal(deploymentLabel({}), 'local');
  assert.equal(deploymentLabel({ VERCEL_ENV: 'preview' }), 'preview');
  // Nothing else from the environment is echoed.
  assert.equal(deploymentLabel({ VERCEL_ENV: 'preview', B2_WRITE_SECRET_ACCESS_KEY: 'x' }), 'preview');
});

test('the refusal is a 503 with a body that leaks nothing', () => {
  let status = 0;
  let payload: RoutePayload = {};
  refuseOutsideProduction((s: number, p: unknown) => {
    status = s;
    payload = p as RoutePayload;
  });
  assert.equal(status, 503);
  assert.equal(payload.reason, 'non_production_deployment');
  // No bucket, key id, endpoint or project ref.
  const body = JSON.stringify(payload);
  assert.doesNotMatch(body, /b2|backblaze|supabase|bucket|key/i);
});

test('the presign route refuses before it reads any credential', () => {
  const source = readFileSync(new URL('../api/media/presign.js', import.meta.url), 'utf8');
  const guard = source.indexOf('blockedOutsideProduction()');
  const secret = source.indexOf('B2_WRITE_SECRET_ACCESS_KEY');
  assert.ok(guard > 0, 'presign must call the guard');
  assert.ok(secret > 0, 'presign must still read the write secret somewhere');
  assert.ok(guard < secret, 'the guard must run before the credential is read');
  assert.match(source, /refuseOutsideProduction/);
});

test('the cleanup route refuses to delete outside production', () => {
  const source = readFileSync(new URL('../api/proof-cleanup.js', import.meta.url), 'utf8');
  const guard = source.indexOf('blockedOutsideProduction()');
  const remove = source.indexOf("storage.from('id-cards').remove");
  assert.ok(guard > 0, 'cleanup must call the guard');
  assert.ok(guard < remove, 'the guard must run before anything is deleted');
  // And before the secret key is read.
  assert.ok(guard < source.indexOf("keyEnv = 'GSU_SUPABASE_SECRET_KEY'"), 'the guard must precede the key lookup');
});

test('cleanup reads only GSU_SUPABASE_SECRET_KEY, never the integration key', () => {
  const source = readFileSync(new URL('../api/proof-cleanup.js', import.meta.url), 'utf8');
  // The Supabase integration injects SUPABASE_SERVICE_ROLE_KEY into every
  // environment including previews. Honouring it as a fallback would restore a
  // credential path the dashboard cannot switch off, so the name must not appear.
  assert.equal(
    source.includes('process.env.SUPABASE_SERVICE_ROLE_KEY'),
    false,
    'proof-cleanup must not read the integration-injected service-role key'
  );
  assert.match(source, /const keyEnv = 'GSU_SUPABASE_SECRET_KEY';/);
});

test('a preview request to the real presign handler mints nothing', async (t) => {
  // The handler verifies the session against Supabase before anything else, so
  // stub that one response: a signed-in user on a preview build.
  t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ id: 'user-fixture' }, { status: 200 })
  );
  const { default: handler } = await import('../api/media/presign.js');
  await withEnv({ ...FIXTURE_ENV, VERCEL_ENV: 'preview' }, async () => {
    const res = makeRes();
    await handler(
      {
        method: 'POST',
        headers: { authorization: 'Bearer fixture-token' },
        body: { filename: 'a.jpg', contentType: 'image/jpeg', bucket: 'chat-media' },
      },
      res
    );
    assert.equal(res.statusCode, 503);
    assert.equal(body(res).reason, 'non_production_deployment');
    // The whole point: no signed upload URL was produced.
    assert.equal(body(res).uploadUrl, undefined);
  });
});

test('the same request is not refused by the guard in production', async (t) => {
  t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ id: 'user-fixture' }, { status: 200 })
  );
  const { default: handler } = await import('../api/media/presign.js');
  await withEnv({ ...FIXTURE_ENV, VERCEL_ENV: 'production' }, async () => {
    const res = makeRes();
    await handler(
      {
        method: 'POST',
        headers: { authorization: 'Bearer fixture-token' },
        body: { filename: 'a.jpg', contentType: 'image/jpeg', bucket: 'chat-media' },
      },
      res
    );
    // In production the guard steps aside and the route reacts to its own
    // configuration instead - never with the deployment refusal.
    assert.notEqual(body(res).reason, 'non_production_deployment');
  });
});

// The route resolves its auth config from the same variables the app uses; give
// it a project ref and an anon key that agree, so the session check is the only
// thing the guard sits behind. No real keys: the fixture is refused by the guard
// long before any request is made to Supabase.
const FIXTURE_ENV = {
  VITE_SUPABASE_URL: 'https://fixtureproject.supabase.co',
  VITE_SUPABASE_ANON_KEY:
    'eyJhbGciOiJIUzI1NiJ9.eyJyb2xlIjoiYW5vbiIsInJlZiI6ImZpeHR1cmVwcm9qZWN0In0.c2lnbmF0dXJl',
};

function withEnv<T>(overrides: Record<string, string>, run: () => Promise<T>): Promise<T> {
  const saved: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(overrides)) {
    saved[key] = process.env[key];
    process.env[key] = value;
  }
  const restore = () => {
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  };
  return run().finally(restore);
}

type RoutePayload = { error?: string; reason?: string; uploadUrl?: string };

/** The decoded body a route wrote, as an object. */
function body<T = RoutePayload>(res: { payload: unknown }): T {
  return (res.payload ?? {}) as T;
}

function makeRes() {
  return {
    statusCode: 200,
    headers: {} as Record<string, string>,
    payload: null as unknown,
    setHeader(k: string, v: string) {
      this.headers[k.toLowerCase()] = v;
    },
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(payload: unknown) {
      this.payload = payload;
      return this;
    },
    end(body?: string) {
      // The routes' own sendJson writes through end(), not json().
      if (typeof body === 'string') {
        try {
          this.payload = JSON.parse(body);
        } catch {
          this.payload = body;
        }
      }
      return this;
    },
  };
}
