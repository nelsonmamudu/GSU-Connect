// Vercel Routing Middleware (root, path "/" only — see vercel.json `proxy`).
//
// Android browsers at gsuconnect.com/ get the install page. iPhone, Windows,
// Mac, tablets and the installed app keep the web app. The installed app loads
// its bundled files from https://localhost (capacitor.config.ts has no
// `server.url`), so its requests never reach Vercel; the WebView UA and cookie
// checks below are the second guard.
import { next, rewrite } from '@vercel/functions';

const SITE_HOST = 'gsuconnect.com';
const ANDROID_UA = /Android/i;
// Android WebView (the Capacitor shell) carries "; wv)" and sometimes Capacitor.
const APP_UA = /;\s*wv\)|Capacitor/i;
// gsu_web=1: the visitor chose "Open the web version".
// gsu_app=1: reserved for a native shell cookie.
// gsu_open=1: short door for email auth links that must reach the app at /.
const SKIP_COOKIE = /(?:^|;\s*)(?:gsu_web=1|gsu_app=1|gsu_open=1)(?:;|$)/;
const WEB_COOKIE = 'gsu_web=1; Path=/; Max-Age=31536000; SameSite=Lax; Secure';

function eligibleHost(hostname) {
  // Preview deployments (*.vercel.app) can be tested with an Android UA too.
  // www.gsuconnect.com is left to the host redirect in vercel.json.
  return hostname === SITE_HOST || hostname.endsWith('.vercel.app');
}

/**
 * Pure routing decision, so the rule can be tested without Vercel.
 * @param {{ hostname?: string, pathname?: string, search?: string, userAgent?: string, cookie?: string }} req
 */
export function decide({ hostname = '', pathname = '/', search = '', userAgent = '', cookie = '' }) {
  if (!eligibleHost(hostname) || pathname !== '/') return { type: 'next' };
  if (!ANDROID_UA.test(userAgent) || APP_UA.test(userAgent)) return { type: 'next' };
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
