// Shared CORS policy for the Vercel API routes.
//
// Two callers matter here and they are not the same origin:
//   * the website, served from gsuconnect.com (and its www alias / the Vercel
//     alias), which is same-origin and sends no Origin a lot of the time;
//   * the installed Android app, whose WebView serves the bundled build from
//     `https://localhost` (iOS uses `capacitor://localhost`). Every request from
//     the app is cross-origin, so without these headers the browser engine blocks
//     the response before the app can read it.
//
// So the policy is an exact allowlist, never `*`: the deployed web origins, the
// app's own WebView origins, plus any extra https origins in
// ALLOWED_APP_ORIGINS (the same secret the Edge Functions use). Local
// development origins are allowed only on a non-production deployment, so a
// production build cannot be read by a page served from someone's laptop.

const DEFAULT_WEB_ORIGINS = ['https://gsuconnect.com', 'https://www.gsuconnect.com'];

/** The installed app's WebView origins. Not secrets: they cannot be registered by a public site. */
const NATIVE_APP_ORIGINS = ['https://localhost', 'capacitor://localhost'];

function normalise(value) {
  try {
    const url = new URL(String(value).trim());
    // Non-special schemes (capacitor://) report an origin of "null"; rebuild it
    // from the parts so the app's WebView origin can be compared exactly.
    if (url.origin === 'null') return `${url.protocol}//${url.host}`;
    return url.origin;
  } catch {
    return null;
  }
}

function isLoopback(origin) {
  try {
    const url = new URL(origin);
    return url.hostname === 'localhost' || url.hostname === '127.0.0.1';
  } catch {
    return false;
  }
}

/** Every origin this deployment may answer, resolved per request. */
export function allowedOrigins(env = process.env) {
  const allowed = new Set(DEFAULT_WEB_ORIGINS);
  for (const origin of NATIVE_APP_ORIGINS) allowed.add(origin);
  for (const entry of String(env.ALLOWED_APP_ORIGINS || '').split(',')) {
    const origin = normalise(entry);
    if (origin && origin.startsWith('https://')) allowed.add(origin);
  }
  return allowed;
}

/** The caller's origin if this deployment may answer it, otherwise null. */
export function resolveOrigin(req, env = process.env) {
  const raw = String(req?.headers?.origin || '').trim();
  if (!raw) return null;
  const origin = normalise(raw);
  if (!origin) return null;

  const allowed = allowedOrigins(env);
  if (allowed.has(origin)) return origin;

  // Local development only. A production deployment never answers a loopback
  // origin, because that origin is a page on the caller's own machine.
  const production = String(env.VERCEL_ENV || '').trim().toLowerCase() === 'production';
  if (!production && isLoopback(origin)) return origin;

  return null;
}

/**
 * Set the CORS headers for this request.
 *
 * Returns `{ preflight }` so the route can answer an OPTIONS request before any
 * authentication. Handlers keep their own error bodies; only the headers and the
 * preflight short-circuit are shared.
 */
export function applyCors(req, res, { methods = 'POST, OPTIONS' } = {}) {
  const origin = resolveOrigin(req);
  res.setHeader('Vary', 'Origin');
  if (origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Headers', 'authorization, content-type, apikey, x-client-info');
    res.setHeader('Access-Control-Allow-Methods', methods);
    res.setHeader('Access-Control-Max-Age', '600');
  }
  return { origin, preflight: req.method === 'OPTIONS' };
}
