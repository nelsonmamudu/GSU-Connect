// CORS for the browser-facing Edge Functions.
//
// Every one of these functions is called from the app with `supabase.functions
// .invoke`, so the browser always sends an Origin header and the response must
// name that origin or the call is blocked. All three used to answer
// `Access-Control-Allow-Origin: *`, which tells *any* page on the internet that
// it may read the response. For a function that issues password-reset mail, or
// that confirms a recovery address for the calling account, that is the wrong
// default: a page the student happens to be visiting can call the function from
// their browser and read the result.
//
// So the policy is an allowlist, resolved per request:
//   - exact https origins from ALLOWED_APP_ORIGINS (the secret that already
//     exists for validating reset links)
//   - this project's own Vercel deployment hosts, so preview builds work
//   - http://localhost / http://127.0.0.1, so local development works
//
// An unknown origin gets no Access-Control-Allow-Origin at all. The browser then
// blocks the response, which is the correct outcome; the request itself is still
// rejected by the function's own auth checks, so this is a second lock, never
// the only one.
//
// `Vary: Origin` matters here: the response now depends on the request origin,
// and without it an intermediary could serve one origin's headers to another.

import { APP_SHELL_ORIGIN } from './native-request.ts';

/** Normalise one configured value to a bare https origin, or null if unusable. */
function asHttpsOrigin(value: string): string | null {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:') return null;
    if (url.username || url.password) return null;
    if (url.search || url.hash) return null;
    return url.origin;
  } catch {
    return null;
  }
}

/**
 * Parse the comma-separated ALLOWED_APP_ORIGINS secret.
 *
 * Entries must be exact https origins. Trailing slashes and paths are dropped by
 * comparing origins only, and anything that is not a plain https origin
 * (wildcards, http, credentials) is ignored rather than trusted.
 */
export function parseAllowedOrigins(raw: string | undefined): string[] {
  return Array.from(
    new Set(
      (raw ?? '')
        .split(',')
        .map((entry) => asHttpsOrigin(entry.trim()))
        .filter((origin): origin is string => origin !== null)
    )
  );
}

function asHttpOrigin(value: string): string | null {
  try {
    const url = new URL(value);
    if (url.protocol !== 'http:') return null;
    return url.origin;
  } catch {
    return null;
  }
}

/**
 * This project's Vercel hosts: the production alias, plus the per-branch and
 * per-deployment hosts Vercel generates for previews. Scoped to one team so no
 * other Vercel account can claim a matching name.
 */
const DEFAULT_PREVIEW_ORIGIN =
  /^https:\/\/gsu-connect(-[a-z0-9-]+)?-nelsongmamudu-4506\.vercel\.app$/;

// The installed app's own origin. Capacitor serves the bundled build from
// `https://localhost` in the WebView, and a request from that document to these
// functions is cross-origin, so without this entry every app call would be
// blocked by CORS. No website can claim this origin (https://localhost is the
// device itself, not a public host).

/**
 * Resolve the Access-Control-Allow-Origin value for a request, or null.
 *
 * `pattern` overrides the built-in preview host pattern. It is a safety valve
 * for a team rename or a new deployment target, not something to widen casually.
 */
export function resolveCorsOrigin(
  originHeader: string | null,
  allowedOrigins: string[],
  pattern: string | RegExp = DEFAULT_PREVIEW_ORIGIN
): string | null {
  const raw = (originHeader ?? '').trim();
  if (!raw) return null;

  // Exact allowlist first: this is the intended path for the app itself.
  const https = asHttpsOrigin(raw);
  if (https) {
    if (https === APP_SHELL_ORIGIN) return https;
    if (allowedOrigins.includes(https)) return https;
    let preview: RegExp | null = null;
    if (pattern instanceof RegExp) preview = pattern;
    else if (typeof pattern === 'string' && pattern) {
      try {
        preview = new RegExp(pattern);
      } catch {
        preview = null;
      }
    }
    if (preview && preview.test(https)) return https;
    return null;
  }

  // Local development only: a loopback origin cannot be someone else's website.
  const local = asHttpOrigin(raw);
  if (local) {
    try {
      const host = new URL(local).hostname;
      if (host === 'localhost' || host === '127.0.0.1') return local;
    } catch {
      return null;
    }
  }
  return null;
}

const ALLOWED_HEADERS = 'authorization, x-client-info, apikey, content-type';
const ALLOWED_METHODS = 'POST, OPTIONS';

/** CORS headers for a resolved origin. Empty when the origin is not allowed. */
export function corsHeaders(origin: string | null): Record<string, string> {
  if (!origin) return { Vary: 'Origin' };
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Headers': ALLOWED_HEADERS,
    'Access-Control-Allow-Methods': ALLOWED_METHODS,
    // Cache the preflight briefly; the allowlist rarely changes.
    'Access-Control-Max-Age': '600',
    Vary: 'Origin',
  };
}

/**
 * Replace whatever CORS headers a handler produced with the resolved policy.
 *
 * Handlers set their own `Access-Control-Allow-Origin: *` on every reply, and
 * rewriting eighteen call sites invites a missed one, so the policy is applied
 * once at the boundary instead. The body is passed through untouched.
 */
export function withCors(response: Response, origin: string | null): Response {
  const headers = new Headers(response.headers);
  for (const name of [
    'access-control-allow-origin',
    'access-control-allow-headers',
    'access-control-allow-methods',
    'access-control-allow-credentials',
    'access-control-max-age',
  ]) {
    headers.delete(name);
  }
  for (const [name, value] of Object.entries(corsHeaders(origin))) {
    headers.set(name, value);
  }
  // A 204 has no body to stream, and passing the body through keeps large
  // error replies cheap.
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

/**
 * Wrap a handler so CORS is resolved and applied once, including for preflight.
 *
 * Returning 204 for OPTIONS is deliberate: the browser only looks at the
 * headers, and a bodyless reply avoids echoing anything back to an origin that
 * may not be allowed.
 */
export function withCorsPolicy<Args extends unknown[]>(
  handler: (req: Request, ...args: Args) => Promise<Response>,
  options: { allowedOrigins(): string[]; pattern?(): string | RegExp | undefined }
): (req: Request, ...args: Args) => Promise<Response> {
  return async (req: Request, ...args: Args) => {
    const origin = resolveCorsOrigin(
      req.headers.get('origin'),
      options.allowedOrigins(),
      options.pattern?.() ?? DEFAULT_PREVIEW_ORIGIN
    );
    if (req.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }
    const response = await handler(req, ...args);
    return withCors(response, origin);
  };
}
