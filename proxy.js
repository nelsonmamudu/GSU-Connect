// Vercel Routing Middleware (root, path "/" only — see vercel.json `proxy`).
//
// The landing page (/download.html) is the front door for everyone at
// gsuconnect.com/: desktop visitors (Windows, Mac, Linux) see it signed out so
// it explains the project and search engines can index it, and phones see it
// for the install routes. From the landing page, "Open web app" and "Sign in"
// open the web app at /?app=web — that query is the desktop door, so Android
// and iPhone UAs carrying ?app=web still get the landing page.
//
// The only ways past the front door without clicking:
//   * the Android WebView UA (the Capacitor shell — its requests normally
//     never reach Vercel: the APK loads bundled files from https://localhost,
//     capacitor.config.ts has no `server.url`, and this check is the guard);
//   * the cookies gsu_app=1 (native shell) and gsu_open=1 (email auth links
//     that must reach the app at /);
//   * ?app=pwa, the installed PWA start URL (public/site.webmanifest): iPhone
//     Home Screen and desktop installs pass, Android never does (its installed
//     app runs from localhost, and the install page bounces an iPhone app
//     that was added at "/" to /?app=pwa).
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
  // The installed Android app and its native shell never see the landing page.
  if (APP_UA.test(userAgent)) return { type: 'next' };
  // Auth doors: email links and the native shell cookie open the app for any UA.
  if (SKIP_COOKIE.test(cookie)) return { type: 'next' };
  const app = new URLSearchParams(search).get('app');
  // ?app=web is the landing page's door into the web app — desktop only.
  const isPhone = ANDROID_UA.test(userAgent) || IPHONE_UA.test(userAgent);
  if (app === 'web' && !isPhone) return { type: 'next' };
  // ?app=pwa is the installed PWA start URL: iPhone and desktop installs pass,
  // Android never.
  if (app === 'pwa' && !ANDROID_UA.test(userAgent)) return { type: 'next' };
  // Everyone else at "/" — desktop included — lands on the landing page.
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
