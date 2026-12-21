// Guards the install landing page and the routing that keeps it the front
// door at "/" on gsuconnect.com.
//
// On Vercel, proxy.js rewrites "/" to /download.html for phones AND desktop:
// signed-out desktop visitors read the landing page (and Google can index
// it), and the buttons "Open web app" / "Sign in" step into the app through
// ?app=web — a desktop-only door, so Android and iPhone UAs with ?app=web
// still get the landing page. Phones keep the #268 rules: Android and iPhone
// get the landing page except the installed app's WebView and the installed
// iPhone Home Screen app (which starts at /?app=pwa; desktop installs pass
// that query too, Android never does). The auth cookies gsu_app=1 and
// gsu_open=1 still reach the app. index.html keeps a tiny inline fallback
// for hosts without the proxy; it never redirects desktop and stays out of
// standalone.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { decide } from '../proxy.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const read = (relative) => readFileSync(path.join(ROOT, relative), 'utf8');

const config = JSON.parse(read('vercel.json'));
const indexHtml = read('index.html');
const page = read('public/download.html');
const landingClient = readdirSync(path.join(ROOT, 'public/landing/build'))
  .filter((file) => file.endsWith('.js'))
  .map((file) => read(`public/landing/build/${file}`))
  .join('\\n');
const versionProps = read('android/version.properties');
const version = versionProps.match(/VERSION_NAME=(\S+)/)?.[1];

const APK_URL =
  'https://github.com/nelsonmamudu/GSU-Connect/releases/latest/download/gsu-connect.apk';

const ANDROID_UA =
  'Mozilla/5.0 (Linux; Android 13; SM-S911B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/112.0.0.0 Mobile Safari/537.36';
const ANDROID_WEBVIEW_UA =
  'Mozilla/5.0 (Linux; Android 13; SM-S911B; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/112.0.0.0 Mobile Safari/537.36';
const IPHONE_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1';
const IPHONE_IN_APP_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 320.0.0.0';
const DESKTOP_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
const MAC_UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15';

/** The first inline <script> in index.html — the fallback redirect. */
function redirectScript() {
  const match = indexHtml.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(match, 'index.html must contain an inline script');
  return match[1];
}

/** Run the fallback against a stubbed location/navigator/document. */
function redirectTarget({
  hostname,
  pathname,
  hash = '',
  search = '',
  userAgent,
  cookie = '',
  standalone,
  displayStandalone = false,
}) {
  const context = {
    location: {
      hostname,
      pathname,
      hash,
      search,
      replace(url) {
        context.__replaced = url;
      },
    },
    navigator: { userAgent, standalone },
    matchMedia: (query) => ({
      matches: displayStandalone && query === '(display-mode: standalone)',
    }),
    document: { cookie },
  };
  vm.createContext(context);
  vm.runInContext(redirectScript(), context);
  return context.__replaced;
}

test('vercel.json keeps only host redirects and registers the root routing proxy', () => {
  assert.equal(config.redirects.length, 2, 'the only redirects must be host-gated');
  for (const redirect of config.redirects) {
    assert.ok(
      (redirect.has || []).some((condition) => condition.type === 'host'),
      'the only redirects must be host-gated'
    );
    assert.notEqual(redirect.source, '/', 'no redirect may target the root path');
  }
  assert.equal(config.proxy?.entrypoint, 'proxy.js');
  assert.deepEqual(config.proxy?.matcher, ['/'], 'the proxy must only match the root path');
});

test('unknown URLs fall through to a real 404 instead of the app shell', () => {
  const rewrites = config.rewrites;
  assert.ok(
    !rewrites.some((rewrite) => rewrite.source === '/((?!api/|assets/).*)'),
    'the SPA catch-all rewrite must be gone so unknown paths return 404'
  );
  assert.ok(page.length > 0);

  for (const source of ['/download', '/terms', '/privacy', '/delete-account']) {
    assert.ok(
      rewrites.some((rewrite) => rewrite.source === source && rewrite.destination === `${source}.html`),
      `${source} must keep its static page rewrite`
    );
  }

  assert.ok(existsSync(path.join(ROOT, 'public/404.html')), 'a static 404 page must exist');
  const notFound = read('public/404.html');
  assert.match(notFound, /This page does not exist/);
  assert.match(notFound, /noindex/);
  assert.ok(!rewrites.some((rewrite) => rewrite.destination === '/404.html'), '404 must not be rewritten as 200');

  const sitemap = read('public/sitemap.xml');
  assert.match(sitemap, /^<\?xml version="1\.0" encoding="UTF-8"\?>/);
  assert.match(sitemap, /<loc>https:\/\/gsuconnect\.com\/<\/loc>/);
  assert.ok(!sitemap.includes('https://gsuconnect.com/download'), 'the landing page is canonical at / only');
  assert.match(read('public/robots.txt'), /Sitemap: https:\/\/gsuconnect\.com\/sitemap\.xml/);
});

test('the fallback redirect script is the first thing in <head> and stays under 400 bytes', () => {
  assert.match(indexHtml, /<head>\s*<script>/, 'the script must sit at the very top of <head>');
  const bytes = Buffer.byteLength(redirectScript(), 'utf8');
  assert.ok(bytes < 400, `the script must stay under 400 bytes (is ${bytes})`);
});

test('root routing proxy: phones and desktops at / get the landing page; the app doors stay open', () => {
  const base = { hostname: 'gsuconnect.com', pathname: '/' };
  const install = { type: 'rewrite', destination: '/download.html' };

  // Phones keep the #268 rules: plain browsers get the landing page, and
  // neither ?web=1 nor the old PWA/web cookies bypass it.
  for (const userAgent of [ANDROID_UA, IPHONE_UA, IPHONE_IN_APP_UA]) {
    assert.deepEqual(decide({ ...base, userAgent }), install, `phone at / must get the landing page: ${userAgent}`);
    for (const cookie of ['gsu_web=1', 'gsu_pwa=1', 'other=1; gsu_pwa=1', 'gsu_web=1; gsu_pwa=1']) {
      assert.deepEqual(
        decide({ ...base, userAgent, cookie }),
        install,
        `${userAgent} with ${cookie} must still get the landing page`
      );
    }
    assert.deepEqual(decide({ ...base, userAgent, search: '?web=1' }), install, `?web=1 on ${userAgent}`);
    // ?app=web is the desktop door only: Android and iPhone never take it.
    assert.deepEqual(decide({ ...base, userAgent, search: '?app=web' }), install, `?app=web must not open for ${userAgent}`);
    // ?app=pwa exempts the installed iPhone app; Android never gets it.
    assert.deepEqual(
      decide({ ...base, userAgent, search: '?app=pwa' }),
      userAgent === ANDROID_UA ? install : { type: 'next' },
      `?app=pwa on ${userAgent}`
    );
  }

  // Desktop (signed out) reads the landing page at "/", and the dead ?web=1
  // does not change that. ?app=web ("Open web app" / "Sign in") and the
  // installed desktop PWA's start URL are its doors into the app.
  for (const userAgent of [DESKTOP_UA, MAC_UA]) {
    assert.deepEqual(
      decide({ ...base, userAgent }),
      install,
      `desktop at / must get the landing page: ${userAgent}`
    );
    assert.deepEqual(decide({ ...base, userAgent, search: '?web=1' }), install);
    assert.deepEqual(decide({ ...base, userAgent, search: '?app=web' }), { type: 'next' }, `?app=web must open for ${userAgent}`);
    assert.deepEqual(decide({ ...base, userAgent, search: '?app=pwa' }), { type: 'next' }, `?app=pwa must open for ${userAgent}`);
  }

  // Installed Android WebView and its local host never get the landing page.
  assert.deepEqual(decide({ ...base, userAgent: ANDROID_WEBVIEW_UA }), { type: 'next' });
  assert.deepEqual(decide({ ...base, hostname: 'localhost', userAgent: ANDROID_UA }), { type: 'next' });

  // Auth cookies keep email links on the app, for every UA.
  for (const cookie of ['gsu_app=1', 'gsu_open=1', 'other=1; gsu_open=1']) {
    for (const userAgent of [ANDROID_UA, IPHONE_UA, DESKTOP_UA]) {
      assert.deepEqual(
        decide({ ...base, userAgent, cookie }),
        { type: 'next' },
        `${userAgent} with ${cookie} must pass through`
      );
    }
  }

  // The installed iPhone Home Screen app starts at /?app=pwa. Android never gets that exemption.
  assert.deepEqual(decide({ ...base, userAgent: IPHONE_UA, search: '?app=pwa' }), { type: 'next' });
  assert.deepEqual(decide({ ...base, userAgent: IPHONE_UA, search: '?app=other' }), install);
  assert.deepEqual(decide({ ...base, userAgent: ANDROID_UA, search: '?app=pwa' }), install);

  // Other paths, www (left to the host redirect), and previews behave.
  assert.deepEqual(decide({ ...base, pathname: '/terms', userAgent: ANDROID_UA }), { type: 'next' });
  assert.deepEqual(
    decide({ ...base, hostname: 'www.gsuconnect.com', userAgent: ANDROID_UA }),
    { type: 'next' }
  );
  assert.deepEqual(
    decide({ ...base, hostname: 'gsu-connect-preview.vercel.app', userAgent: IPHONE_UA }),
    install
  );
  assert.deepEqual(
    decide({ ...base, hostname: 'gsu-connect-preview.vercel.app', userAgent: DESKTOP_UA }),
    install
  );
});

test('fallback redirect: plain Android or iPhone browser on gsuconnect.com only', () => {
  for (const userAgent of [ANDROID_UA, IPHONE_UA, IPHONE_IN_APP_UA]) {
    assert.equal(
      redirectTarget({ hostname: 'gsuconnect.com', pathname: '/', userAgent }),
      '/download',
      `phone must redirect: ${userAgent}`
    );
  }

  // WebView and auth cookies pass through. The old gsu_web and gsu_pwa cookies do not.
  for (const cookie of ['gsu_app=1', 'gsu_open=1', 'x=1; gsu_open=1']) {
    for (const userAgent of [ANDROID_UA, IPHONE_UA]) {
      assert.equal(
        redirectTarget({ hostname: 'gsuconnect.com', pathname: '/', userAgent, cookie }),
        undefined,
        `cookie ${cookie} must not redirect ${userAgent}`
      );
    }
  }
  assert.equal(
    redirectTarget({ hostname: 'gsuconnect.com', pathname: '/', userAgent: ANDROID_WEBVIEW_UA }),
    undefined,
    'the native WebView must not redirect'
  );
  for (const cookie of ['gsu_web=1', 'gsu_pwa=1', 'x=1; gsu_pwa=1']) {
    for (const userAgent of [ANDROID_UA, IPHONE_UA]) {
      assert.equal(
        redirectTarget({ hostname: 'gsuconnect.com', pathname: '/', userAgent, cookie }),
        '/download',
        `old cookie ${cookie} must not bypass the landing page for ${userAgent}`
      );
    }
  }

  // Email links: the token is in the fragment, so these must never redirect.
  for (const hash of [
    '#access_token=abc&refresh_token=def&type=signup',
    '#access_token=abc&refresh_token=def&type=recovery',
    '#recovery-confirm=0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
    '#staff-confirm=0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
  ]) {
    for (const userAgent of [ANDROID_UA, IPHONE_UA]) {
      assert.equal(
        redirectTarget({ hostname: 'gsuconnect.com', pathname: '/', hash, userAgent }),
        undefined,
        `phone with ${hash.split('=')[0]} must not redirect`
      );
    }
  }

  // A query string (Supabase error callbacks) is not a plain root visit either.
  assert.equal(
    redirectTarget({
      hostname: 'gsuconnect.com',
      pathname: '/',
      search: '?error_code=otp_expired&error_description=expired',
      userAgent: ANDROID_UA,
    }),
    undefined,
    'Android with an error_code query must not redirect'
  );

  // The bundled Android app runs on a different host and must never redirect.
  assert.equal(
    redirectTarget({ hostname: 'localhost', pathname: '/', userAgent: ANDROID_UA }),
    undefined,
    'the native shell host must not redirect'
  );

  // Non-root paths and other hosts never redirect.
  assert.equal(
    redirectTarget({ hostname: 'gsuconnect.com', pathname: '/terms', userAgent: ANDROID_UA }),
    undefined
  );
  assert.equal(
    redirectTarget({ hostname: 'www.gsuconnect.com', pathname: '/', userAgent: ANDROID_UA }),
    undefined
  );

  // Desktop never redirects.
  for (const userAgent of [DESKTOP_UA, MAC_UA]) {
    assert.equal(
      redirectTarget({ hostname: 'gsuconnect.com', pathname: '/', userAgent }),
      undefined,
      `must not redirect: ${userAgent}`
    );
  }
});

test('Safari at /?app=pwa goes to /download; the installed app at /?app=pwa stays', () => {
  // Safari (no standalone flags) at the start URL is sent to the install page, with or without cookies.
  for (const userAgent of [IPHONE_UA, IPHONE_IN_APP_UA, ANDROID_UA]) {
    assert.equal(
      redirectTarget({ hostname: 'gsuconnect.com', pathname: '/', search: '?app=pwa', userAgent }),
      '/download',
      `Safari ${userAgent} at /?app=pwa must reach /download`
    );
  }
  assert.equal(
    redirectTarget({ hostname: 'gsuconnect.com', pathname: '/', search: '?app=pwa', userAgent: IPHONE_UA, cookie: 'gsu_web=1' }),
    '/download',
    'the old web cookie must not open /?app=pwa'
  );
  // Other query strings still skip the fallback, and the auth cookies still pass.
  assert.equal(
    redirectTarget({ hostname: 'gsuconnect.com', pathname: '/', search: '?app=other', userAgent: IPHONE_UA }),
    undefined
  );
  assert.equal(
    redirectTarget({ hostname: 'gsuconnect.com', pathname: '/', search: '?app=pwa', userAgent: IPHONE_UA, cookie: 'gsu_open=1' }),
    undefined,
    'gsu_open still passes'
  );
  // The installed iPhone app at the start URL stays in the app, both ways it reports standalone.
  assert.equal(
    redirectTarget({ hostname: 'gsuconnect.com', pathname: '/', search: '?app=pwa', userAgent: IPHONE_UA, standalone: true }),
    undefined,
    'navigator.standalone at /?app=pwa'
  );
  assert.equal(
    redirectTarget({ hostname: 'gsuconnect.com', pathname: '/', search: '?app=pwa', userAgent: IPHONE_UA, displayStandalone: true }),
    undefined,
    'display-mode standalone at /?app=pwa'
  );
});

test('installed iPhone Home Screen app opens the app, not the install page', () => {
  const base = { hostname: 'gsuconnect.com', pathname: '/', userAgent: IPHONE_UA };
  // The start URL carries the one iPhone exemption.
  const manifest = JSON.parse(read('public/site.webmanifest'));
  assert.equal(manifest.start_url, '/?app=pwa');
  assert.deepEqual(decide({ ...base, search: '?app=pwa' }), { type: 'next' });

  // An app added at "/" lands on the install page first; that page bounces standalone iPhones to the start URL.
  const hooks = read('landing/src/lib/hooks.ts');
  const app = read('landing/src/App.tsx');
  assert.match(hooks, /export function isStandalone/);
  assert.match(hooks, /display-mode: standalone/);
  assert.match(hooks, /standalone === true/);
  assert.match(app, /isStandalone\(\) \|\| detectPlatform\(\) !== 'ios'/);
  assert.match(app, /location\.replace\('\/\?app=pwa'\)/);
  assert.doesNotMatch(app, /gsu_pwa/, 'the gsu_pwa cookie is gone');

  // The index.html fallback never redirects a standalone app.
  assert.equal(redirectTarget({ ...base, standalone: true }), undefined, 'navigator.standalone');
  assert.equal(redirectTarget({ ...base, displayStandalone: true }), undefined, 'display-mode standalone');
  assert.equal(redirectTarget({ ...base, search: '?app=pwa', standalone: true }), undefined, 'standalone at the start URL');
  assert.equal(
    redirectTarget({ ...base, search: '?app=pwa', displayStandalone: true }),
    undefined,
    'display-mode standalone at the start URL'
  );
  assert.equal(redirectTarget({ ...base, standalone: false }), '/download', 'Safari still redirects');
  // The Capacitor shell and Android are never sent to the app shell either way.
  assert.equal(
    redirectTarget({ hostname: 'gsuconnect.com', pathname: '/', userAgent: ANDROID_UA, displayStandalone: true }),
    undefined
  );
});

test('iPhone and Android are never offered a web-app link', () => {
  const controls = read('landing/src/components/Controls.tsx');
  const install = read('landing/src/components/Install.tsx');
  const nav = read('landing/src/components/Nav.tsx');
  const bottom = read('landing/src/components/Bottom.tsx');

  const androidBranch = controls.slice(controls.indexOf("platform === 'android'"), controls.indexOf("platform === 'ios'"));
  assert.ok(androidBranch.length > 0);
  assert.doesNotMatch(androidBranch, /webLink\(|webAppUrl/, 'Android must not offer the web app');
  const iosBranch = controls.slice(controls.indexOf("platform === 'ios'"), controls.indexOf("platform === 'desktop'"));
  assert.ok(iosBranch.length > 0);
  assert.doesNotMatch(iosBranch, /webLink\(|webAppUrl/, 'iPhone must not offer the web app');

  const androidPanel = install.slice(install.indexOf('function AndroidPanel'), install.indexOf('/* ---------------- iPhone'));
  const iosPanel = install.slice(install.indexOf('function IosPanel'), install.indexOf('/* ---------------- Desktop'));
  assert.ok(androidPanel.length > 0 && iosPanel.length > 0);
  assert.doesNotMatch(androidPanel, /webAppUrl|markWebChoice|Use web app/i, 'Android install panel must not offer the web app');
  assert.doesNotMatch(iosPanel, /webAppUrl|markWebChoice|Open the web app/i, 'iPhone install panel must not offer the web app');
  assert.match(iosPanel, /Add to Home Screen only works in Safari/);
  assert.match(iosPanel, /WhatsApp or Instagram/);
  assert.match(iosPanel, /Copy link for Safari/);

  // Nav, footer and the desktop install panel show the web-app link only to non-phone devices.
  assert.match(nav, /platform === 'desktop' && !phone && \(/);
  assert.match(bottom, /platform === 'desktop' && !phone && \(/);
  assert.match(install, /!phone && \(\s*<a href=\{SITE\.webAppUrl\}/);
  assert.match(controls, /!phone && <Magnetic>/);
});

test('the landing page points at the stable APK link and shows the install routes', () => {
  assert.ok(version, 'VERSION_NAME must exist in android/version.properties');
  assert.ok(landingClient.includes(APK_URL), 'the page must link to the latest APK asset');
  assert.ok(
    !/releases\/download\/android-v[\d.]+\/gsu-connect\.apk/.test(landingClient),
    'never hardcode a versioned release URL'
  );
  assert.match(landingClient, /Download for Android/);

  // The fallback shown before (or without) the live GitHub release fetch.
  assert.ok(landingClient.includes(`version:"${version}"`), `the fallback version must match ${version}`);
  assert.ok(landingClient.includes('minAndroid:"7.0"'), 'the fallback minimum Android must be stated');
  assert.ok(
    !/about 11 MB/.test(page),
    'the size must come from the release info, not fixed text'
  );

  // The 4-step Android guide.
  assert.match(landingClient, /Allow installs from this browser/);
  assert.match(landingClient, /Open the file and scan if asked/);
  assert.match(landingClient, /Tap Install, then Open/);

  // The Google Play Protect step: an outside-Google-Play scan prompt is expected.
  assert.match(landingClient, /Google Play Protect/);
  assert.match(landingClient, /App scan recommended/);
  assert.match(landingClient, /Scan app/);

  // The unknown-app warning, expected outside Google Play, on first install and updates.
  assert.match(landingClient, /unknown app/);
  assert.match(landingClient, /outside Google Play/);
  assert.match(landingClient, /later updates/);

  // iPhone and desktop routes.
  assert.match(landingClient, /Open gsuconnect\.com in Safari/);
  assert.match(landingClient, /Add to Home Screen/);
  assert.match(landingClient, /Open as Web App/);
  assert.match(landingClient, /Open it in a browser, or take it on your phone\./);
  assert.match(landingClient, /Install app/);
  assert.match(landingClient, /Can I use it on a computer/);
  assert.match(landingClient, /Yes\. Open the web app in your browser/);
  assert.match(page, /Official notices go first/);
  assert.match(page, /Your whole class, one thread/);
  assert.match(landingClient, /What you check every morning/);
  assert.match(page, /Find people on your course/);
  assert.doesNotMatch(landingClient, /Somebody said the lab moved|Campus chats|Messages arrive from everywhere|#problem/);

  // The independence line and the quiet link row stay.
  assert.match(landingClient, /Not affiliated with, endorsed by or operated by Gombe State University/);
  for (const href of [
    'https://gsuconnect.com/privacy',
    'https://gsuconnect.com/terms',
    'https://gsuconnect.com/delete-account',
    'support@gsuconnect.com',
  ]) {
    assert.ok(page.includes(href), `missing footer link: ${href}`);
  }
});

test('the landing page is canonical at / with structured data, a skip link and a mobile jump menu', () => {
  assert.match(page, /<link rel="canonical" href="https:\/\/gsuconnect\.com\/" \/>/);
  assert.ok(!page.includes('rel="canonical" href="https://gsuconnect.com/download"'));
  assert.match(page, /<meta property="og:url" content="https:\/\/gsuconnect\.com\/" \/>/);
  assert.match(page, /"@type":\s*"SoftwareApplication"/);
  assert.match(page, /"@type":\s*"FAQPage"/);
  assert.match(page, /twitter:title/);
  assert.match(page, /Skip to content/);
  assert.ok(page.includes('faq-panel-'), 'FAQ buttons must point at their panel');
  assert.match(read('landing/src/components/Bottom.tsx'), /aria-controls=\{`faq-panel-\$\{i\}`\}/);
  assert.match(read('landing/src/components/Bottom.tsx'), /id=\{`faq-panel-\$\{i\}`\}/);
  assert.match(read('landing/src/components/Nav.tsx'), /href=\{`#\$\{id\}`\}/);
  assert.match(read('landing/src/components/Nav.tsx'), /Open section menu/);
  assert.match(read('landing/src/components/Nav.tsx'), /id="mobile-section-menu"/);
  assert.match(read('landing/src/index.css'), /section\[id\]\s*\{\s*scroll-margin-top:/);
});

test('the web-version link is desktop only and nothing sets the old web cookie', () => {
  assert.ok(!page.includes('gsu_web'), 'the page must not set the gsu_web cookie');
  assert.ok(!page.includes('?web=1'), 'the page must not link ?web=1');
  assert.match(read('landing/src/lib/config.ts'), /webAppUrl: 'https:\/\/gsuconnect\.com\/\?app=web',/);
  assert.ok(
    landingClient.includes('https://gsuconnect.com/?app=web'),
    'the web-app links must open the ?app=web door'
  );
  assert.match(landingClient, /Open the web app/);
});

test('the built landing page is server-rendered, complete without JavaScript, and within the HTML budget', () => {
  const bytes = Buffer.byteLength(page, 'utf8');
  assert.ok(bytes < 400 * 1024, `download.html must be under 400 KB (is ${(bytes / 1024).toFixed(1)} KB)`);
  assert.match(page, /<div id="root">[\s\S]*?<a[^>]*href="#main"/);
  assert.match(page, /<h1[^>]*>[\s\S]*?Stop finding out/);
  assert.match(page, /Official notices go first\./);
  assert.match(page, /Your whole class, one thread\./);
  assert.match(page, /Find people on your course\./);
  assert.match(page, /What people[\s\S]*?ask first\./);
  assert.match(page, /Is this the official Gombe State University app\?/);
  assert.match(page, /GSU Connect is independent and built by students/);
  assert.match(page, /Why is it an APK and not on Google Play\?/);
  assert.match(page, /Google Play yet/);
  const faqQuestions = [
    'Is this the official Gombe State University app?',
    'Why is it an APK and not on Google Play?',
    'Is the APK safe to install?',
    'How do updates work on Android?',
    'Can I use it on a computer?',
    'I have an iPhone. Can I still use it?',
    'Who can join?',
    'Is it really free? Will it eat my data?',
    'How do I delete my account and data?',
    'Who do I write to?',
  ];
  for (const question of faqQuestions) assert.ok(page.includes(question), `static FAQ is missing ${question}`);
  for (const answer of [
    'The university doesn’t run or endorse it.',
    'every release is signed with the same permanent key.',
    'Each release also publishes a SHA-256 checksum',
    'nothing updates silently.',
    'install it from Chrome or Edge like an app.',
    'leave “Open as Web App” on.',
    'New accounts are reviewed before access is granted.',
    'you can save study files to read offline.',
    'email support@gsuconnect.com.',
    'Security issues: security@mail.gsuconnect.com.',
  ]) assert.ok(page.includes(answer), `static FAQ is missing answer text: ${answer}`);
  assert.doesNotMatch(page, /opacity:\s*0|opacity-0/, 'server-rendered content must not start hidden');
  assert.match(page, /href="mailto:[^"]+"/);
  assert.match(page, /<footer[\s\S]*?Privacy policy[\s\S]*?Terms of use/);
  assert.doesNotMatch(page, /<div id="root">\s*<\/div>/, 'the React root must have real SSR markup');
  assert.doesNotMatch(page, /data:image/i, 'raster and vector images must be external assets, not embedded data URLs');
  assert.match(page, /<script[^>]+src="\/landing\/build\//, 'the page hydrates from same-origin assets');

  const pageSource = read('landing/src/components/Bottom.tsx');
  assert.match(pageSource, /const \[closed, setClosed\] = useState<Set<number>>\(\(\) => new Set\(\)\)/);
  assert.match(pageSource, /const on = !closed\.has\(i\)/);
  assert.match(pageSource, /useIsomorphicLayoutEffect\(\(\) => \{\s*setClosed\(new Set\(FAQS\.map\(\(_, i\) => i\)\.slice\(1\)\)\);/);
  const faqSource = pageSource.slice(pageSource.indexOf('export function FAQ'), pageSource.indexOf('/* ---------------- Final CTA */'));
  assert.match(faqSource, /aria-controls=\{`faq-panel-\$\{i\}`\}/);
  assert.match(faqSource, /id=\{`faq-panel-\$\{i\}`\}[\s\S]*?aria-hidden=\{!on\}[\s\S]*?inert=\{!on\}/);
  assert.doesNotMatch(faqSource, /\{on && \(\s*<motion\.div[\s\S]*?id=\{`faq-panel-/);
  // Single-open accordion: tapping a question opens it and closes the rest,
  // tapping the open question closes it (the original zip's behaviour).
  assert.match(
    faqSource,
    /previous\.has\(i\)\s*\? new Set\(everyone\.filter\(\(k\) => k !== i\)\)\s*: new Set\(everyone\)/,
    'the FAQ must open one question at a time'
  );
  assert.doesNotMatch(faqSource, /on \? next\.add\(i\) : next\.delete\(i\)/, 'the multi-open toggle must stay gone');

  const appSource = read('landing/src/App.tsx');
  const hydration = read('landing/src/lib/hydration.ts');
  assert.match(appSource, /useIsomorphicLayoutEffect\(\(\) => \{\s*document\.documentElement\.dataset\.landingHydrated/);
  assert.match(hydration, /controls\.set\(current\.reduce \? current\.to : current\.from\)/);
  assert.match(hydration, /controls\.start\(current\.to\)/);
  assert.match(appSource, /MotionConfig reducedMotion="user"/);

  const hero = read('landing/src/components/Hero.tsx');
  const showcase = read('landing/src/components/Showcase.tsx');
  const install = read('landing/src/components/Install.tsx');
  assert.match(hero, /width >= 1280 \? 1 : width >= 1024 \? 0\.82 : width >= 640 \? 0\.88/);
  assert.match(showcase, /width >= 1024 \? 0\.9/);
  assert.match(showcase, /h-11 w-11 shrink-0 place-items-center/);
  assert.match(showcase, /Previous panel" className="grid h-11 w-11/);
  assert.match(showcase, /Next panel" className="grid h-11 w-11/);
  assert.match(install, /grid min-w-0 items-center gap-10 lg:grid-cols-\[minmax\(0,1fr\)_minmax\(0,1fr\)\]/);
  assert.match(install, /flex min-w-0 w-full justify-center/);
  assert.match(install, /<InstallStepContent>/);

  const screens = read('landing/src/components/AppScreens.tsx');
  assert.match(screens, /Ibrahim · Biochemistry/);
  assert.match(screens, /Anyone with the BCH 301 past questions/);
  assert.match(screens, /\['You', 'Amina', 'Musa'\]/);
  assert.match(screens, /\+3/);
  assert.doesNotMatch(screens, /gx-|gsx-/i, 'mockup screens must not use app-only gx/gsx classes');
  assert.doesNotMatch(screens, /[\u{1F300}-\u{1FAFF}]/u, 'mockup screens must not use emoji');
});

test('root build generates landing assets before Vite copies public and verifies asset URLs', () => {
  assert.ok(existsSync(path.join(ROOT, 'landing/package-lock.json')), 'nested landing lockfile must remain available');
  const scripts = JSON.parse(read('package.json')).scripts;
  assert.match(scripts.build, /^node scripts\/build-landing-assets\.mjs && vite build && node scripts\/write-version\.mjs$/);
  const buildLanding = read('scripts/build-landing-assets.mjs');
  assert.match(buildLanding, /npm', \['ci', '--no-audit', '--no-fund'\]/);
  assert.match(buildLanding, /build:page/);
  const result = execFileSync(process.execPath, [path.join(ROOT, 'scripts/check-landing-assets.mjs')], { cwd: ROOT, encoding: 'utf8' });
  assert.match(result, /all \/landing\/ URLs .* exist in public\//);
});

test('landing photos are separate optimized WebP assets and below-fold photos are lazy', () => {
  const assets = ['community.webp', 'community-480.webp', 'students.webp', 'students-480.webp', 'founder.webp', 'founder-480.webp', 'campus.webp', 'campus-800.webp', 'papers.webp', 'papers-600.webp', 'favicon.svg', 'noise.svg'];
  for (const asset of assets) {
    assert.ok(existsSync(path.join(ROOT, 'public/landing', asset)), `${asset} must be present under public/landing`);
  }
  const bottom = read('landing/src/components/Bottom.tsx');
  const features = read('landing/src/components/Features.tsx');
  for (const name of ['community.webp', 'students.webp', 'founder.webp']) {
    const at = bottom.indexOf(`src="/landing/${name}"`);
    assert.ok(at >= 0, `${name} should be referenced directly`);
    assert.match(bottom.slice(at, at + 500), /loading="lazy"[\s\S]*?decoding="async"/);
    assert.match(bottom.slice(at, at + 500), /srcSet=/);
  }
  assert.match(bottom, /src="\/landing\/campus\.webp"[\s\S]*?loading="lazy"/);
  assert.match(features, /src="\/landing\/papers\.webp"[\s\S]*?loading="lazy"/);
  assert.match(read('landing/src/index.css'), /url\("\/landing\/fonts\//);
});

test('the landing source keeps the placeholder list for later and documents the rebuild', () => {
  const config = read('landing/src/lib/config.ts');
  assert.match(config, /SHOW_PLACEHOLDER_TAGS = false/);
  assert.match(config, /landingUrl: 'https:\/\/gsuconnect\.com\/download'/);
  // The swap list stays in the file even with the tags off.
  for (const n of [1, 2, 3, 5]) {
    assert.ok(config.includes(`n: ${n},`), `placeholder #${n} must stay in the list`);
  }
  // The founder photo is real now, so it is no longer in the swap list.
  assert.doesNotMatch(config, /sample-founder/);

  const readme = read('landing/README.md');
  assert.match(readme, /npm run build:page/);
  assert.match(readme, /public\/download\.html/);

  // With the switch off, the tags and the image-notes panel are compiled out.
  assert.ok(!page.includes('Sample #'), 'the sample tags must be off');
  assert.ok(!page.includes('Image notes'), 'the image-notes panel must be off');

  // Copy rules: no AI filler.
  assert.doesNotMatch(page, /seamlessly|empower|effortless|unlock|elevate|journey/i);
});

test('the desktop landing page offers Open web app, Sign in and a prompt-only Install app', () => {
  const controls = read('landing/src/components/Controls.tsx');
  const nav = read('landing/src/components/Nav.tsx');
  const bottom = read('landing/src/components/Bottom.tsx');
  const install = read('landing/src/components/Install.tsx');

  // Hero CTA pair: primary "Open web app" and secondary "Sign in", both
  // opening the web app through the desktop-only ?app=web door.
  assert.match(controls, /webLink\('Open web app', true\)/);
  assert.match(
    controls,
    /<a href=\{SITE\.webAppUrl\} className=\{ghost\}>\s*<LogIn size=\{19\} \/> Sign in/,
    'Sign in must link straight to the web app'
  );
  assert.match(page, /Open web app/, 'the static HTML must show the primary button');
  assert.ok(page.includes('Sign in'), 'the static HTML must show the Sign in button');

  // "Install app" exists only behind beforeinstallprompt: it renders solely
  // when canInstall is true, calls prompt() (via useInstallPrompt) and hides
  // again once the event is consumed.
  assert.match(controls, /useInstallPrompt\(\)/);
  assert.match(controls, /!phone && canInstall && \(/);
  assert.match(controls, /<button onClick=\{install\} className=\{ghost\}>\s*<MonitorDown size=\{19\} \/> Install app/);
  assert.match(landingClient, /Install app/);

  // The nav and footer "Web app" links and the desktop panel keep pointing at
  // the same door (through SITE.webAppUrl).
  assert.match(nav, /platform === 'desktop' && !phone && \(/);
  assert.match(bottom, /platform === 'desktop' && !phone && \(/);
  assert.match(install, /!phone && \(\s*<a href=\{SITE\.webAppUrl\}/);

  // A signed-in desktop visitor skips the landing page for /?app=web; phones
  // and the installed iPhone app never take that shortcut.
  const app = read('landing/src/App.tsx');
  const session = read('landing/src/lib/session.ts');
  assert.match(app, /location\.replace\('\/\?app=web'\)/);
  assert.match(app, /shouldOpenApp\(\{/);
  assert.match(app, /phone: isPhoneDevice\(\)/);
  assert.match(app, /installedIphone: isStandalone\(\) && detectPlatform\(\) === 'ios'/);
  assert.match(session, /hostname === 'gsuconnect\.com'/);
  assert.match(session, /endsWith\('\.vercel\.app'\)/);
  assert.match(session, /endsWith\('-auth-token'\)/);
  assert.match(session, /access_token/);
});
