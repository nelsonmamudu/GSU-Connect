// Crash capture.
//
// Two sources, one small reporter: an uncaught error and an unhandled promise
// rejection. React render crashes come through the error boundary, which calls
// `reportCrash` directly.
//
// What leaves the phone: an allowlisted error class, coarse route and release.
// Arbitrary exception messages and stacks are never transmitted. What never leaves it: names,
// ids, message text, tokens, or anything the user typed. The endpoint refuses
// large bodies, and the client stops after a handful of reports per session so a
// crash loop cannot become a bandwidth problem on a metered connection.

const ENDPOINT = '/api/crash';
const MAX_PER_SESSION = 8;

// Replaced at build time by vite.config.ts; 'dev' outside a build (tests, SSR).
declare const __RELEASE__: string | undefined;

export const RELEASE: string =
  typeof __RELEASE__ === 'string' && __RELEASE__ ? __RELEASE__ : 'dev';

let sent = 0;

/**
 * `push` is not a crash: it is a push-registration failure the app caught and
 * swallowed. It rides this endpoint because `client_errors` is the one place
 * field reports can be read, and a silent push failure was unreadable for a
 * whole release (see pushDiagnostics.ts). The route accepts any kind string.
 */
export type CrashKind = 'error' | 'rejection' | 'render' | 'push';

const ERROR_NAMES = new Set(['Error', 'TypeError', 'RangeError', 'ReferenceError', 'SyntaxError', 'URIError', 'EvalError']);
const ROUTES = new Set(['/', '/feed', '/chats', '/settings', '/profile']);
function route(): string {
  if (typeof location === 'undefined') return '';
  return ROUTES.has(location.pathname) ? location.pathname : '/';
}
function safeDiagnostic(message: string): string {
  const gate = /^push:gate permission=(default|denied|granted) api=(\?|\d{1,2})$/.exec(message);
  if (gate) return `push:gate permission=${gate[1]} api=${gate[2]}`;
  const token = /^push:token reason=(timeout|registrationError|register) waited=15000ms$/.exec(message);
  if (token) return `push:token reason=${token[1]} waited=15000ms`;
  const rpc = /^push:rpc code=(42501|23514|PGRST301|\?)(?:\s|$)/.exec(message);
  if (rpc) return `push:rpc code=${rpc[1]}`;
  return /^push:(gate|token|rpc|downgrade|plugin|fcm)(?:\s|$)/.exec(message)?.[0].trim() ?? 'push:unknown';
}
function describe(error: unknown): { message: string; stack?: string } {
  // Exception messages and stack frames can contain arbitrary user input,
  // URLs, identifiers and tokens. Do not try to redact free text heuristically.
  const name = error instanceof Error ? error.name : '';
  return { message: ERROR_NAMES.has(name) ? name : 'Unknown error' };
}

function post(
  kind: CrashKind,
  message: string,
  _stack: string | undefined,
  counted: boolean
): boolean {
  if (typeof window === 'undefined' || typeof fetch !== 'function') return false;
  if (counted) {
    if (sent >= MAX_PER_SESSION) return false;
    sent += 1;
  }

  // The native shell serves the bundle from https://localhost, where a relative
  // /api path would hit the WebView itself.
  const origin = (globalThis as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor
    ?.isNativePlatform?.()
    ? 'https://gsuconnect.com'
    : '';

  try {
    void fetch(`${origin}${ENDPOINT}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      // keepalive lets the request finish while the page is being torn down.
      keepalive: true,
      body: JSON.stringify({
        kind,
        message: kind === 'push'
          ? safeDiagnostic(message)
          : (ERROR_NAMES.has(message) ? message : 'Unknown error'),
        stack: undefined,
        route: route(),
        release: /^(?:dev|[a-f0-9]{7,40})$/i.test(RELEASE) ? RELEASE : 'unknown',
      }),
    }).catch(() => undefined);
  } catch {
    // Reporting must never throw.
  }
  return true;
}

export function reportCrash(kind: CrashKind, error: unknown): void {
  const { message, stack } = describe(error);
  post(kind, message, stack, true);
}

/**
 * A caught, swallowed failure that is not a crash — a push registration that
 * declined to happen, for instance.
 *
 * It shares the endpoint, the payload shape and the privacy rules with
 * `reportCrash`, but **not** the per-session crash budget: a session that
 * already logged eight real crashes must not be the reason a push failure goes
 * unreported. The caller owns the rate limiting (pushDiagnostics.ts reports
 * each reason once per launch), so this cannot become a flood.
 *
 * Returns whether the report was handed to `fetch`, so a caller can tell
 * "reported" from "there was nothing to report with".
 */
export function reportDiagnostic(kind: CrashKind, message: string): boolean {
  return post(kind, message, undefined, false);
}

/** Test seam: the crash budget is module state. */
export function resetCrashBudgetForTests(): void {
  sent = 0;
}

let installed = false;

/** Wires the global handlers once, at startup. */
export function installCrashReporting(): void {
  if (installed || typeof window === 'undefined') return;
  installed = true;

  window.addEventListener('error', (event) => {
    // Resource load failures (an <img> 404) carry no Error and are not crashes.
    if (!event.error) return;
    reportCrash('error', event.error);
  });

  window.addEventListener('unhandledrejection', (event) => {
    reportCrash('rejection', event.reason);
  });
}
