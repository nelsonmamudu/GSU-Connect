// Crash capture.
//
// Two sources, one small reporter: an uncaught error and an unhandled promise
// rejection. React render crashes come through the error boundary, which calls
// `reportCrash` directly.
//
// What leaves the phone: the message, a trimmed stack, the route without its
// query string, the release, and the user agent. What never leaves it: names,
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

export type CrashKind = 'error' | 'rejection' | 'render';

function route(): string {
  if (typeof location === 'undefined') return '';
  return location.pathname;
}

function describe(error: unknown): { message: string; stack?: string } {
  if (error instanceof Error) {
    return { message: error.message || error.name, stack: error.stack };
  }
  if (typeof error === 'string') return { message: error };
  try {
    return { message: JSON.stringify(error).slice(0, 300) };
  } catch {
    return { message: 'Unprintable error' };
  }
}

export function reportCrash(kind: CrashKind, error: unknown): void {
  if (typeof window === 'undefined' || typeof fetch !== 'function') return;
  if (sent >= MAX_PER_SESSION) return;
  sent += 1;

  const { message, stack } = describe(error);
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
        message,
        stack,
        route: route(),
        release: RELEASE,
        userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
      }),
    }).catch(() => undefined);
  } catch {
    // Reporting must never throw.
  }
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
