// Vercel Routing Middleware (root, path "/" only — see vercel.json `proxy`).
//
// Android and iPhone/iPod browsers at gsuconnect.com/ always get the install
// page (/download.html). The only ways in are the installed Android APK and the
// installed iPhone Home Screen app. Desktop (Windows, Mac, Linux) keeps the web
// app. The installed Android app loads its bundled files from https://localhost
// (capacitor.config.ts has no `server.url`), so its requests never reach
// Vercel; the WebView UA check below is the second guard.
//
// The installed iPhone app starts at /?app=pwa (public/site.webmanifest). Its
// iPhone Safari UA cannot be told apart from Safari here, so this query is the
// one exemption for iPhone. Android never gets it. The install page bounces an
// installed iPhone app that was added at "/" to /?app=pwa.
import { next, rewrite } from '@vercel/functions';

const SITE_HOST = 'gsuconnect.com';
const ANDROID_UA = /Android/i;
const IPHONE_UA = /iPhone|iPod/i;
// Android WebView (the Capacitor shell) carries "; wv)" and sometimes Capacitor.
const APP_UA = /;\s*wv\)|Capacitor/i;
// gsu_app=1: reserved for a native shell cookie.
// gsu_open=1: short door for email auth links that must reach the app at /.
const SKIP_COOKIE = /(?:^|;\s*)(?:gsu_app=1|gsu_open=1)(?:;|$)/;

function eligibleHost(hostname) {
  // Preview deployments (*.vercel.app) can be tested with a phone UA too.
  // www.gsuconnect.com is left to the host redirect in vercel.json.
  return hostname === SITE_HOST || hostname.endsWith('.vercel.app');
}

/**
 * Pure routing decision, so the rule can be tested without Vercel.
 * @param {{ hostname?: string, pathname?: string, search?: string, userAgent?: string, cookie?: string }} req
 */
export function decide({ hostname = '', pathname = '/', search = '', userAgent = '', cookie = '' }) {
  if (!eligibleHost(hostname) || pathname !== '/') return { type: 'next' };
  const isPhone = ANDROID_UA.test(userAgent) || IPHONE_UA.test(userAgent);
  if (!isPhone || APP_UA.test(userAgent)) return { type: 'next' };
  if (IPHONE_UA.test(userAgent) && new URLSearchParams(search).get('app') === 'pwa') return { type: 'next' };
  if (SKIP_COOKIE.test(cookie)) return { type: 'next' };
  return { type: 'rewrite', destination: '/download.html' };
}

export default function proxy(request) {
  const url = new URL(request.url);
  const decision = decide({
    hostname: url.hostname,
    pathname: url.pathname,
    search: url.search,
    userAgent: request.headers.get('user-agent') || '',
    cookie: request.headers.get('cookie') || '',
  });

  if (decision.type === 'rewrite') {
    return rewrite(new URL(decision.destination, url));
  }
  return next();
}
