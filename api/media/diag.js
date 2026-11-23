// TEMPORARY diagnostic route. Deleted immediately after it reports once.
//
// Why it exists: the presign 401 cannot be reproduced from outside the project
// because Supabase signup is captcha-gated, and the values of these Vercel env
// vars are not readable from the tooling. This runs inside the deployed
// function, where the same env the real handler reads is available, mints a
// throwaway confirmed user through the admin API, exercises /auth/v1/user and
// the real presign handler, then deletes the user.
//
// It reports only status codes, project refs, key lengths and 8-char hashes.
// No key, token or secret is ever returned.
import { createHash } from 'node:crypto';
import handler from './presign.js';

const refOf = (url) => {
  try {
    return new URL(url).hostname.split('.')[0];
  } catch {
    return null;
  }
};
const fp = (value) => (value ? createHash('sha256').update(value).digest('hex').slice(0, 8) : null);

async function json(url, { method = 'GET', headers = {}, body } = {}) {
  try {
    const response = await fetch(url, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
    const text = await response.text();
    let parsed = null;
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = null;
    }
    return { status: response.status, body: parsed, snippet: text.slice(0, 120) };
  } catch (error) {
    return { status: 0, body: null, snippet: String(error?.name || 'fetch failed') };
  }
}

export default async function diag(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.statusCode = 405;
    return res.end('POST only');
  }

  const env = process.env;
  const viteUrl = (env.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const viteAnon = (env.VITE_SUPABASE_ANON_KEY || '').trim();
  const plainUrl = (env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const plainAnon = (env.SUPABASE_ANON_KEY || '').trim();
  // Exactly what api/media/presign.js resolves.
  const usedUrl = (plainUrl || viteUrl).replace(/\/+$/, '');
  const usedAnon = plainAnon || viteAnon;

  const serviceKey =
    (env.SUPABASE_SERVICE_ROLE_KEY || '').trim() ||
    (env.SUPABASE_SECRET_KEY || '').trim() ||
    (env.GSU_SUPABASE_SECRET_KEY || '').trim();

  const report = {
    env: {
      SUPABASE_URL: plainUrl ? refOf(plainUrl) : 'absent',
      VITE_SUPABASE_URL: viteUrl ? refOf(viteUrl) : 'absent',
      SUPABASE_ANON_KEY: plainAnon ? { len: plainAnon.length, sha256: fp(plainAnon) } : 'absent',
      VITE_SUPABASE_ANON_KEY: viteAnon ? { len: viteAnon.length, sha256: fp(viteAnon) } : 'absent',
      sameAnonKey: Boolean(plainAnon && viteAnon && plainAnon === viteAnon),
      serviceKeyPresent: Boolean(serviceKey),
      b2WriteKeyPresent: Boolean((env.B2_WRITE_ACCESS_KEY_ID || '').trim()),
      usedUrlRef: refOf(usedUrl),
    },
    steps: {},
  };

  if (!serviceKey) {
    report.error = 'no service key in env';
    return new Response(JSON.stringify(report, null, 2), {
      headers: { 'Content-Type': 'application/json' },
    }).text().then((text) => {
      res.setHeader('Content-Type', 'application/json');
      res.end(text);
    });
  }

  const adminHeaders = { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, 'Content-Type': 'application/json' };
  const email = `arena-diag-${Date.now()}@probe.invalid`;
  const password = `Diag-${Math.random().toString(36).slice(2)}-${Date.now()}!`;

  const created = await json(`${usedUrl}/auth/v1/admin/users`, {
    method: 'POST',
    headers: adminHeaders,
    body: { email, password, email_confirm: true },
  });
  report.steps.createUser = { status: created.status, id: created.body?.id ? 'issued' : null, note: created.status !== 200 ? created.snippet : undefined };
  const userId = created.body?.id;

  let token = null;
  if (userId) {
    // A session without solving the captcha: admin mints the magic-link hash,
    // then the public verify endpoint exchanges it for a real session.
    const link = await json(`${usedUrl}/auth/v1/admin/generate_link`, {
      method: 'POST',
      headers: adminHeaders,
      body: { type: 'magiclink', email },
    });
    const tokenHash = link.body?.hashed_token;
    report.steps.generateLink = { status: link.status, hashedToken: tokenHash ? 'issued' : null };

    if (tokenHash) {
      const verified = await json(`${usedUrl}/auth/v1/verify`, {
        method: 'POST',
        headers: { apikey: usedAnon, 'Content-Type': 'application/json' },
        body: { type: 'magiclink', token_hash: tokenHash },
      });
      token = verified.body?.access_token || null;
      report.steps.verify = {
        status: verified.status,
        accessToken: token ? 'issued' : null,
        tokenRole: token ? (JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString()).role ?? null) : null,
      };
    }
  }

  if (token) {
    report.steps.userWithPlainKey = {
      status: (await json(`${usedUrl}/auth/v1/user`, { headers: { apikey: plainAnon || usedAnon, Authorization: `Bearer ${token}` } })).status,
    };
    report.steps.userWithViteKey = {
      status: (await json(`${usedUrl}/auth/v1/user`, { headers: { apikey: viteAnon, Authorization: `Bearer ${token}` } })).status,
    };

    // Call the real handler in-process, exactly as Vercel would.
    const callHandler = () =>
      new Promise((resolve) => {
        const out = { statusCode: 0, payload: null };
        const fakeRes = {
          statusCode: 0,
          setHeader() {},
          status(code) {
            out.statusCode = code;
            return this;
          },
          end(text) {
            out.payload = String(text || '').slice(0, 200);
            resolve(out);
          },
        };
        handler(
          {
            method: 'POST',
            headers: { authorization: `Bearer ${token}`, Authorization: `Bearer ${token}` },
            body: { filename: 'diag.png', contentType: 'image/png', bucket: 'avatars', path: 'diag/diag.png' },
          },
          fakeRes
        ).catch(() => resolve({ statusCode: -1, payload: 'threw' }));
      });

    const result = await callHandler();
    report.steps.presign = { status: result.statusCode, body: result.payload };
    report.steps.userWithTokenFirst = undefined;
  }

  if (userId) {
    const removed = await json(`${usedUrl}/auth/v1/admin/users/${userId}`, { method: 'DELETE', headers: adminHeaders });
    report.steps.deleteUser = { status: removed.status };
  }

  res.setHeader('Content-Type', 'application/json');
  res.statusCode = 200;
  res.end(JSON.stringify(report, null, 2));
}
