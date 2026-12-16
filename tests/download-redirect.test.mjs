// Guards the Android landing page and the routing that sends Android browsers
// at "/" to it on gsuconnect.com.
//
// On Vercel, proxy.js rewrites "/" to /download.html for an Android browser
// unless it is the installed app's WebView, carries a choice cookie, or asks
// for the web version. index.html keeps a tiny inline fallback for hosts
// without the proxy; it only redirects a plain root visit on gsuconnect.com.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { decide } from '../proxy.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const read = (relative) => readFileSync(path.join(ROOT, relative), 'utf8');

const config = JSON.parse(read('vercel.json'));
const indexHtml = read('index.html');
const page = read('public/download.html');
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
const DESKTOP_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

/** The first inline <script> in index.html — the fallback redirect. */
function redirectScript() {
  const match = indexHtml.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(match, 'index.html must contain an inline script');
  return match[1];
}

/** Run the fallback against a stubbed location/navigator/document. */
function redirectTarget({ hostname, pathname, hash = '', search = '', userAgent, cookie = '' }) {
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
    navigator: { userAgent },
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

test('the /download rewrite is registered before the SPA catch-all', () => {
  const rewrites = config.rewrites;
  const download = rewrites.findIndex(
    (rewrite) => rewrite.source === '/download' && rewrite.destination === '/download.html'
  );
  assert.ok(download > -1, '/download must rewrite to /download.html');
  const catchAll = rewrites.findIndex((rewrite) => rewrite.source === '/((?!api/|assets/).*)');
  assert.ok(catchAll > -1, 'the SPA catch-all rewrite must remain');
  assert.ok(download < catchAll, '/download must be registered before the SPA catch-all');

  for (const source of ['/terms', '/privacy', '/delete-account']) {
    assert.ok(
      rewrites.some((rewrite) => rewrite.source === source && rewrite.destination === `${source}.html`),
      `${source} must keep its static page rewrite`
    );
  }
});

test('the fallback redirect script is the first thing in <head> and stays under 400 bytes', () => {
  assert.match(indexHtml, /<head>\s*<script>/, 'the script must sit at the very top of <head>');
  const bytes = Buffer.byteLength(redirectScript(), 'utf8');
  assert.ok(bytes < 400, `the script must stay under 400 bytes (is ${bytes})`);
});

test('root routing proxy: Android at / gets the landing page, everyone else gets the app', () => {
  const base = { hostname: 'gsuconnect.com', pathname: '/' };

  assert.deepEqual(decide({ ...base, userAgent: ANDROID_UA }), {
    type: 'rewrite',
    destination: '/download.html',
  });

  for (const userAgent of [IPHONE_UA, DESKTOP_UA]) {
    assert.deepEqual(decide({ ...base, userAgent }), { type: 'next' }, `must pass through: ${userAgent}`);
  }

  // Installed app WebView and its local host never get the landing page.
  assert.deepEqual(decide({ ...base, userAgent: ANDROID_WEBVIEW_UA }), { type: 'next' });
  assert.deepEqual(
    decide({ ...base, hostname: 'localhost', userAgent: ANDROID_UA }),
    { type: 'next' }
  );

  // The web-version choice is remembered by a cookie, so the next visit is the app.
  assert.deepEqual(
    decide({ ...base, userAgent: ANDROID_UA, cookie: 'gsu_web=1' }),
    { type: 'next' }
  );
  assert.deepEqual(
    decide({ ...base, userAgent: ANDROID_UA, cookie: 'other=1; gsu_app=1' }),
    { type: 'next' }
  );

  // The landing page's "Open the web version" link sets the cookie and cleans the URL.
  const choice = decide({ ...base, userAgent: ANDROID_UA, search: '?web=1' });
  assert.equal(choice.type, 'redirect');
  assert.equal(choice.location, '/');
  assert.match(choice.setCookie, /^gsu_web=1;/);
  assert.match(choice.setCookie, /Max-Age=31536000/);

  // Other paths, www (left to the host redirect), and previews behave.
  assert.deepEqual(decide({ ...base, pathname: '/terms', userAgent: ANDROID_UA }), { type: 'next' });
  assert.deepEqual(
    decide({ ...base, hostname: 'www.gsuconnect.com', userAgent: ANDROID_UA }),
    { type: 'next' }
  );
  assert.deepEqual(
    decide({ ...base, hostname: 'gsu-connect-preview.vercel.app', userAgent: ANDROID_UA }),
    { type: 'rewrite', destination: '/download.html' }
  );
});

test('fallback redirect: plain Android Chrome on gsuconnect.com only', () => {
  assert.equal(
    redirectTarget({ hostname: 'gsuconnect.com', pathname: '/', userAgent: ANDROID_UA }),
    '/download'
  );

  // WebView, auth cookies and the web-version choice pass through to the app.
  for (const cookie of ['gsu_web=1', 'gsu_app=1', 'gsu_open=1', 'x=1; gsu_web=1']) {
    assert.equal(
      redirectTarget({ hostname: 'gsuconnect.com', pathname: '/', userAgent: ANDROID_UA, cookie }),
      undefined,
      `cookie ${cookie} must not redirect`
    );
  }
  assert.equal(
    redirectTarget({ hostname: 'gsuconnect.com', pathname: '/', userAgent: ANDROID_WEBVIEW_UA }),
    undefined,
    'the native WebView must not redirect'
  );

  // Email links: the token is in the fragment, so these must never redirect.
  for (const hash of [
    '#access_token=abc&refresh_token=def&type=signup',
    '#access_token=abc&refresh_token=def&type=recovery',
    '#recovery-confirm=0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
    '#staff-confirm=0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
  ]) {
    assert.equal(
      redirectTarget({ hostname: 'gsuconnect.com', pathname: '/', hash, userAgent: ANDROID_UA }),
      undefined,
      `Android with ${hash.split('=')[0]} must not redirect`
    );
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

  // iPhone and desktop never redirect.
  for (const userAgent of [IPHONE_UA, DESKTOP_UA]) {
    assert.equal(
      redirectTarget({ hostname: 'gsuconnect.com', pathname: '/', userAgent }),
      undefined,
      `must not redirect: ${userAgent}`
    );
  }
});

test('the landing page points at the stable APK link and shows the install routes', () => {
  assert.ok(version, 'VERSION_NAME must exist in android/version.properties');
  assert.ok(page.includes(APK_URL), 'the page must link to the latest APK asset');
  assert.ok(
    !/releases\/download\/android-v[\d.]+\/gsu-connect\.apk/.test(page),
    'never hardcode a versioned release URL'
  );
  assert.match(page, /Download for Android/);

  // The fallback shown before (or without) the live GitHub release fetch.
  assert.ok(page.includes(`version:"${version}"`), `the fallback version must match ${version}`);
  assert.ok(page.includes('minAndroid:"7.0"'), 'the fallback minimum Android must be stated');
  assert.ok(
    !/about 11 MB/.test(page),
    'the size must come from the release info, not fixed text'
  );

  // The 4-step Android guide.
  assert.match(page, /Allow installs from this browser/);
  assert.match(page, /Open the file and scan if asked/);
  assert.match(page, /Tap Install, then Open/);

  // The Google Play Protect step: an outside-Google-Play scan prompt is expected.
  assert.match(page, /Google Play Protect/);
  assert.match(page, /App scan recommended/);
  assert.match(page, /Scan app/);

  // The unknown-app warning, expected outside Google Play, on first install and updates.
  assert.match(page, /unknown app/);
  assert.match(page, /outside Google Play/);
  assert.match(page, /later updates/);

  // iPhone and desktop routes.
  assert.match(page, /Open gsuconnect\.com in Safari/);
  assert.match(page, /Add to Home Screen/);
  assert.match(page, /Open as Web App/);
  assert.match(page, /Open it in a browser, or take it on your phone\./);
  assert.match(page, /Install as desktop app/);

  // The independence line and the quiet link row stay.
  assert.match(page, /Not affiliated with, endorsed by or operated by Gombe State University/);
  for (const href of [
    'https://gsuconnect.com/privacy',
    'https://gsuconnect.com/terms',
    'https://gsuconnect.com/delete-account',
    'support@gsuconnect.com',
  ]) {
    assert.ok(page.includes(href), `missing footer link: ${href}`);
  }
});

test('the web-version path remembers the choice in a cookie', () => {
  assert.ok(page.includes('gsu_web=1'), 'the page must set the gsu_web cookie');
  assert.ok(
    page.includes('https://gsuconnect.com/?web=1'),
    'the web app link must carry ?web=1'
  );
  assert.match(page, /Open the web app/);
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
