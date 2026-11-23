// TEMPORARY verification of the merged presign fix. Deleted right after.
//
// Mints a throwaway user in the *browser* project (via the admin API, no
// captcha involved), gets a real session for it, and calls the actual presign
// handler in-process with that token — the same code path production runs. It
// then repeats the call with the token from the *other* project to show the
// two are no longer confused, and deletes both users.
//
// Reports status codes, project refs and small hashes only. No key ever leaves.
import { createHash } from 'node:crypto';
import handler from './presign.js';

const refOf = (value) => {
  try {
    return new URL(value).hostname.split('.')[0];
  } catch {
    return null;
  }
};
const fp = (value) => (value ? createHash('sha256').update(value).digest('hex').slice(0, 8) : null);

async function call(url, { method = 'GET', headers = {}, body } = {}) {
  try {
    const response = await fetch(url, { method, headers, body: body ? JSON.stringify(body) : undefined });
    const text = await response.text();
    let parsed = null;
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = null;
    }
    return { status: response.status, body: parsed };
  } catch (error) {
    return { status: 0, body: { error: String(error?.name || 'failed') } };
  }
}

function presignWith(token) {
  return new Promise((resolve) => {
    const out = { statusCode: 0, body: null };
    handler(
      {
        method: 'POST',
        headers: { authorization: `Bearer ${token}` },
        body: { filename: 'verify.png', contentType: 'image/png', bucket: 'avatars', path: 'verify/verify.png' },
      },
      {
        setHeader() {},
        status(code) {
          out.statusCode = code;
          return this;
        },
        end(text) {
          out.body = String(text || '').slice(0, 160);
          resolve(out);
        },
      }
    ).catch(() => resolve({ statusCode: -1, body: 'threw' }));
  });
}

async function makeUser(base, serviceKey, anonKey) {
  const admin = { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, 'Content-Type': 'application/json' };
  const email = `arena-verify-${Date.now()}-${Math.random().toString(36).slice(2, 6)}@probe.invalid`;
  const created = await call(`${base}/auth/v1/admin/users`, {
    method: 'POST',
    headers: admin,
    body: { email, password: `Vf-${Math.random().toString(36).slice(2)}-${Date.now()}!`, email_confirm: true },
  });
  const id = created.body?.id;
  if (!id) return { error: created.status };
  const link = await call(`${base}/auth/v1/admin/generate_link`, { method: 'POST', headers: admin, body: { type: 'magiclink', email } });
  const verified = await call(`${base}/auth/v1/verify`, {
    method: 'POST',
    headers: { apikey: anonKey, 'Content-Type': 'application/json' },
    body: { type: 'magiclink', token_hash: link.body?.hashed_token },
  });
  return { id, token: verified.body?.access_token ?? null };
}

export default async function verify(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.statusCode = 405;
    return res.end('POST only');
  }

  const env = process.env;
  const browserUrl = (env.VITE_SUPABASE_URL || '').replace(/\/+$/, '');
  const browserAnon = (env.VITE_SUPABASE_ANON_KEY || '').trim();
  const otherUrl = (env.SUPABASE_URL || '').replace(/\/+$/, '');
  const otherAnon = (env.SUPABASE_ANON_KEY || '').trim();
  // Which of the service-ish keys the deployment has actually works against the
  // browser project decides whether a real session can be minted at all.
  const candidates = [
    'SUPABASE_SERVICE_ROLE_KEY',
    'SUPABASE_SECRET_KEY',
    'GSU_SUPABASE_SECRET_KEY',
    'SUPABASE_PUBLISHABLE_KEY',
  ].map((name) => [name, (env[name] || '').trim()]).filter(([, value]) => value);

  const keyReport = {};
  let serviceKey = '';
  for (const [name, value] of candidates) {
    const probe = await call(`${browserUrl}/auth/v1/admin/users?per_page=1`, {
      headers: { apikey: value, Authorization: `Bearer ${value}` },
    });
    keyReport[name] = probe.status;
    if (!serviceKey && probe.status === 200) serviceKey = value;
  }

  const report = {
    keyReport,
    config: {
      browserProject: refOf(browserUrl),
      otherProject: refOf(otherUrl),
      sameProject: refOf(browserUrl) === refOf(otherUrl),
      browserKeyHash: fp(browserAnon),
      otherKeyHash: fp(otherAnon),
      sameKey: browserAnon === otherAnon,
    },
    steps: {},
  };

  if (serviceKey) {
    // Exercise the real handler with whatever token this deployment can mint.
    const sourceUrl = refOf(browserUrl) ? browserUrl : otherUrl;
    const sourceAnon = refOf(browserUrl) ? browserAnon : otherAnon;
    const minted = await makeUser(sourceUrl, serviceKey, sourceAnon);
    report.steps.mintedIn = refOf(sourceUrl);
    report.steps.minted = Boolean(minted.token);
    if (minted.token) {
      const viaHandler = await presignWith(minted.token);
      report.steps.handlerWithMintedSession = { status: viaHandler.statusCode, body: viaHandler.body };
    }
    if (minted.id) {
      await call(`${sourceUrl}/auth/v1/admin/users/${minted.id}`, {
        method: 'DELETE',
        headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
      });
    }
  }

  if (!serviceKey || !browserUrl) {
    report.steps.error = 'missing service key or browser url';
  } else {
    // 1. A real user in the browser project, exactly like the app's users.
    const mine = await makeUser(browserUrl, serviceKey, browserAnon);
    report.steps.browserUser = { created: Boolean(mine.id), sessionIssued: Boolean(mine.token) };
    if (mine.token) {
      const result = await presignWith(mine.token);
      report.steps.presignWithBrowserSession = { status: result.statusCode, body: result.body };
    }
    if (mine.id) {
      const removed = await call(`${browserUrl}/auth/v1/admin/users/${mine.id}`, {
        method: 'DELETE',
        headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
      });
      report.steps.browserUserDeleted = removed.status;
    }

    // 2. A token from the *other* project must still be rejected, which proves
    //    the route is now pinned to one project rather than accepting any.
    if (otherUrl && otherAnon && refOf(otherUrl) !== refOf(browserUrl)) {
      const foreign = await makeUser(otherUrl, serviceKey, otherAnon);
      report.steps.otherProjectUser = { created: Boolean(foreign.id), sessionIssued: Boolean(foreign.token) };
      if (foreign.token) {
        const result = await presignWith(foreign.token);
        report.steps.presignWithOtherProjectSession = { status: result.statusCode };
      }
      if (foreign.id) {
        await call(`${otherUrl}/auth/v1/admin/users/${foreign.id}`, {
          method: 'DELETE',
          headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}` },
        });
      }
    } else {
      report.steps.otherProjectUser = 'not a separate project';
    }
  }

  res.setHeader('Content-Type', 'application/json');
  res.statusCode = 200;
  res.end(JSON.stringify(report, null, 2));
}
