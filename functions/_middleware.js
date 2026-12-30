// Cloudflare Pages middleware: the landing front door that proxy.js is for Vercel.
//
// The decision logic is copied from proxy.js (decide), with the same rules:
// desktop visitors at https://gsuconnect.com/ land on the landing page
// (/download.html); the Android shell, auth-link cookies, ?app=web (desktop), and
// the installed PWA (?app=pwa on iPhone/desktop) pass through to the web app.
// Only routes listed in public/_routes.json reach this middleware ("/" and "/api/*").
const SITE_HOST = 'gsuconnect.com';
const ANDROID_UA = /Android/i;
const IPHONE_UA = /iPhone|iPod/i;
const APP_UA = /;\s*wv\)|Capacitor/i;
const SKIP_COOKIE = /(?:^|;\s*)(?:gsu_app=1|gsu_open=1)(?:;|$)/;

function eligibleHost(hostname) {
  // Same rule as proxy.js on Vercel, plus the pages.dev host so the front door
  // can be tested on gsu-connect.pages.dev before the domain switch.
  return hostname === SITE_HOST || hostname.endsWith('.pages.dev');
}

export function decide({ hostname = '', pathname = '/', search = '', userAgent = '', cookie = '' }) {
  if (!eligibleHost(hostname) || pathname !== '/') return { type: 'next' };
  if (APP_UA.test(userAgent)) return { type: 'next' };
  if (SKIP_COOKIE.test(cookie)) return { type: 'next' };
  const app = new URLSearchParams(search).get('app');
  const isPhone = ANDROID_UA.test(userAgent) || IPHONE_UA.test(userAgent);
  if (app === 'web' && !isPhone) return { type: 'next' };
  if (app === 'pwa' && !ANDROID_UA.test(userAgent)) return { type: 'next' };
  return { type: 'rewrite', destination: '/download.html' };
}

export async function onRequest(context) {
  const { request, env, next } = context;
  const url = new URL(request.url);
  const decision = decide({
    hostname: url.hostname,
    pathname: url.pathname,
    search: url.search,
    userAgent: request.headers.get('user-agent') || '',
    cookie: request.headers.get('cookie') || '',
  });
  if (decision.type === 'rewrite') {
    const target = new URL(decision.destination, url);
    return env.ASSETS.fetch(new Request(target.toString(), { method: 'GET', headers: request.headers }));
  }
  return next();
}
