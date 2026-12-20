// Shared session and request helpers for the media API routes.

export function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

export function readBody(req) {
  const raw = req.body;
  if (!raw) return {};
  if (typeof raw === 'object' && !Buffer.isBuffer(raw)) return raw;
  try {
    return JSON.parse(Buffer.isBuffer(raw) ? raw.toString('utf8') : String(raw));
  } catch {
    return null;
  }
}

/**
 * The project `url` and `anonKey` must always come from the same pair.
 *
 * Two Supabase projects are configured on this deployment: the one the browser
 * app signs users into (`VITE_*`, baked into the bundle) and a second one the
 * Vercel Supabase integration provisions server-side as `SUPABASE_URL` /
 * `SUPABASE_ANON_KEY`. Mixing names across those pairs validated real users'
 * tokens against the wrong project, so every upload came back 401. The `VITE_*`
 * pair wins because that is where the browser's sessions are minted; the
 * unprefixed pair is only a fallback for deployments without the `VITE_` vars.
 */
export function resolveAuthConfig() {
  const pairs = [
    ['VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY'],
    ['SUPABASE_URL', 'SUPABASE_ANON_KEY'],
  ];
  for (const [urlName, keyName] of pairs) {
    const url = (process.env[urlName] || '').trim().replace(/\/+$/, '');
    const anonKey = (process.env[keyName] || '').trim();
    if (url && anonKey) return { supabaseUrl: url, anonKey, names: `${urlName}/${keyName}` };
  }
  return { supabaseUrl: '', anonKey: '', names: null };
}

const projectRefOf = (url) => {
  try {
    return /^([a-z0-9-]+)\.supabase\.co$/.exec(new URL(url).hostname)?.[1] ?? null;
  } catch {
    return null;
  }
};

// Diagnostic only: an unverified claim is not evidence of anything, but a `ref`
// that disagrees with the URL it is paired with means the environment is wrong.
function anonKeyRef(anonKey) {
  const payload = /^[A-Za-z0-9_-]+\.([A-Za-z0-9_-]+)\.[A-Za-z0-9_-]+$/.exec(anonKey)?.[1];
  if (!payload) return null;
  try {
    const claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return typeof claims?.ref === 'string' ? claims.ref : null;
  } catch {
    return null;
  }
}

/**
 * Requires a signed-in user. Without this, the public endpoint would let anyone
 * on the internet write objects into the bucket that the CDN then serves.
 */
export async function verifySession(req) {
  const { supabaseUrl, anonKey, names } = resolveAuthConfig();
  if (!supabaseUrl || !anonKey) return { ok: false, status: 503, error: 'Uploads are not configured' };

  // A key minted for another project can never validate this project's users.
  // Reporting it as an expired session would hide a deployment mistake behind a
  // message that tells the user to do something they cannot do.
  const urlRef = projectRefOf(supabaseUrl);
  const keyRef = anonKeyRef(anonKey);
  if (urlRef && keyRef && urlRef !== keyRef) {
    console.error(JSON.stringify({ stage: 'verify-session', reason: 'config_mismatch', pair: names, project: urlRef }));
    return { ok: false, status: 503, error: 'Uploads are not configured' };
  }

  const header = req.headers?.authorization || req.headers?.Authorization || '';
  const token = /^Bearer\s+(.+)$/i.exec(String(header))?.[1]?.trim();
  if (!token) return { ok: false, status: 401, error: 'Sign in to upload files' };

  try {
    const response = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: { apikey: anonKey, Authorization: `Bearer ${token}` },
    });
    if (!response.ok) {
      // Which project rejected the token, and its code: enough to spot a
      // config pointing at the wrong project without logging the token, the
      // anon key or any upstream message.
      console.error(
        JSON.stringify({
          stage: 'verify-session',
          project: supabaseUrl.replace(/^https?:\/\//, '').split('.')[0],
          status: response.status,
        })
      );
      return { ok: false, status: 401, error: 'Sign in to upload files' };
    }
    const user = await response.json().catch(() => null);
    if (!user || typeof user.id !== 'string') {
      return { ok: false, status: 401, error: 'Sign in to upload files' };
    }
    return { ok: true, userId: user.id, token, auth: { supabaseUrl, anonKey } };
  } catch {
    return { ok: false, status: 503, error: 'Could not verify your session' };
  }
}

/**
 * Whether this account may upload at all.
 *
 * Asked of the database rather than inferred here, because `is_approved()` is
 * the same function every RLS policy relies on: it knows about pending,
 * rejected, suspended and expired-session accounts. The call carries the
 * caller's own token so the database answers for that user, and a failure to
 * answer is treated as "no" — signing without knowing the answer would defeat
 * the check.
 */
export async function verifyApproval(auth, token) {
  try {
    const response = await fetch(`${auth.supabaseUrl}/rest/v1/rpc/is_approved`, {
      method: 'POST',
      headers: {
        apikey: auth.anonKey,
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: '{}',
    });
    if (!response.ok) {
      console.error(JSON.stringify({ stage: 'verify-approval', status: response.status }));
      return { ok: false, status: 503, error: 'Could not verify your account' };
    }
    return { ok: true, approved: (await response.json()) === true };
  } catch {
    return { ok: false, status: 503, error: 'Could not verify your account' };
  }
}
