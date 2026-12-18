// Vercel Routing Middleware (root, path "/" only — see vercel.json `proxy`).
//
// Android browsers and iPhone Safari at gsuconnect.com/ get the install page.
// Desktop (Windows, Mac, Linux) and the installed apps keep the web app. The
// installed Android app loads its bundled files from https://localhost
// (capacitor.config.ts has no `server.url`), so its requests never reach
// Vercel; the WebView UA and cookie checks below are the second guard.
//
// An installed iPhone Home Screen app sends the same iPhone Safari UA and
// visits gsuconnect.com. The install page detects standalone mode, sets the
// gsu_pwa=1 cookie and reloads, and the cookie lets it through to the app here.
import { next, rewrite } from '@vercel/functions';

const SITE_HOST = 'gsuconnect.com';
const ANDROID_UA = /Android/i;
const IPHONE_UA = /iPhone|iPod/i;
// Android WebView (the Capacitor shell) carries "; wv)" and sometimes Capacitor.
const APP_UA = /;\s*wv\)|Capacitor/i;
// gsu_web=1: the visitor previously chose "Open the web version".
// gsu_app=1: reserved for a native shell cookie.
// gsu_open=1: short door for email auth links that must reach the app at /.
// gsu_pwa=1: an iPhone Home Screen app confirmed standalone mode on /download.
const SKIP_COOKIE = /(?:^|;\s*)(?:gsu_web=1|gsu_app=1|gsu_open=1|gsu_pwa=1)(?:;|$)/;
const WEB_COOKIE = 'gsu_web=1; Path=/; Max-Age=31536000; SameSite=Lax; Secure';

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
  if (new URLSearchParams(search).get('web') === '1') {
    return { type: 'redirect', location: '/', setCookie: WEB_COOKIE };
  }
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
  if (decision.type === 'redirect') {
    return new Response(null, {
      status: 307,
      headers: {
        Location: new URL(decision.location, url).toString(),
        'Set-Cookie': decision.setCookie,
      },
    });
  }
  return next();
}
