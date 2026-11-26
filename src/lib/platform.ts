// Where the app is running, and therefore where its own API lives.
//
// In a browser the app is served from the same origin as `/api/*`, so a relative
// path is correct. Inside the installed Android app (Capacitor) the WebView
// serves the bundled build from `https://localhost`, which has no API routes at
// all — a relative `/api/media/presign` would be sent to the WebView itself and
// 404. Capacitor injects a global `Capacitor` object into that WebView, so this
// check needs no import and stays `false` in Node (tests, scripts).

function capacitorGlobal(): { isNativePlatform?: () => boolean } | undefined {
  return (globalThis as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
}

/** True only inside the installed app, false in any browser or in Node. */
export function isNativeShell(): boolean {
  const bridge = capacitorGlobal();
  return typeof bridge?.isNativePlatform === 'function' ? Boolean(bridge.isNativePlatform()) : false;
}

/** The deployed web app. VITE_APP_ORIGIN overrides it for staging. */
export const WEB_APP_ORIGIN = (
  (import.meta.env?.VITE_APP_ORIGIN as string | undefined) || 'https://gsuconnect.com'
).replace(/\/+$/, '');

/**
 * Absolute on the phone, relative on the web.
 *
 * Same-origin requests in the browser keep working (and keep CORS out of the
 * way); the app always names the real server.
 */
export function apiUrl(path: string): string {
  const clean = path.startsWith('/') ? path : `/${path}`;
  return isNativeShell() ? `${WEB_APP_ORIGIN}${clean}` : clean;
}
