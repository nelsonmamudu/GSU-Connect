// Guards the Android download redirect and the /download page.
//
// The redirect is a tiny inline script in index.html, not a vercel.json rule.
// Email links land on "/" with their token in the URL fragment, which a server
// redirect cannot see; the script only sends a plain root visit on
// gsuconnect.com from an Android browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const read = (relative) => readFileSync(path.join(ROOT, relative), 'utf8');

const config = JSON.parse(read('vercel.json'));
const indexHtml = read('index.html');
const page = read('public/download.html');

const APK_URL =
  'https://github.com/nelsonmamudu/GSU-Connect/releases/latest/download/gsu-connect.apk';

const ANDROID_UA =
  'Mozilla/5.0 (Linux; Android 13; SM-S911B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/112.0.0.0 Mobile Safari/537.36';
const IPHONE_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1';
const DESKTOP_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

/** The first inline <script> in index.html — the redirect. */
function redirectScript() {
  const match = indexHtml.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(match, 'index.html must contain an inline script');
  return match[1];
}

/** Run the script against a stubbed location/navigator; return the replace() target. */
function redirectTarget({ hostname, pathname, hash = '', search = '', userAgent }) {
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
  };
  vm.createContext(context);
  vm.runInContext(redirectScript(), context);
  return context.__replaced;
}

test('vercel.json has no user-agent redirect; only the host redirects remain', () => {
  assert.equal(config.redirects.length, 2, 'the /download UA redirect must be gone');
  for (const redirect of config.redirects) {
    assert.ok(
      (redirect.has || []).some((condition) => condition.type === 'host'),
      'the only redirects left must be host-gated'
    );
    assert.notEqual(redirect.source, '/', 'no redirect may target the root path');
  }
  const hosts = config.redirects.map((redirect) => redirect.destination);
  assert.ok(hosts.includes('https://gsuconnect.com/$1'));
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

test('the redirect script is the first thing in <head> and stays under 400 bytes', () => {
  assert.match(indexHtml, /<head>\s*<script>/, 'the script must sit at the very top of <head>');
  const bytes = Buffer.byteLength(redirectScript(), 'utf8');
  assert.ok(bytes < 400, `the script must stay under 400 bytes (is ${bytes})`);
});

test('plain Android Chrome on gsuconnect.com redirects; email links and other hosts do not', () => {
  // The one case that redirects.
  assert.equal(
    redirectTarget({
      hostname: 'gsuconnect.com',
      pathname: '/',
      userAgent: ANDROID_UA,
    }),
    '/download'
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

test('the download page points at the APK and keeps the install and non-affiliation copy', () => {
  assert.ok(page.includes(`href="${APK_URL}"`), 'the button must link to the latest APK asset');
  assert.match(page, /Download GSU Connect for Android/);

  // The 4-step Android guide.
  assert.match(page, /Install it in 4 steps/);
  assert.match(page, /Allow installs from this browser/);
  assert.match(page, /Open the file/);
  assert.match(page, /Tap Install/);

  // The Google Play Protect step: an outside-Google-Play scan prompt is expected.
  assert.match(page, /Google Play Protect/);
  assert.match(page, /If Android shows/);
  assert.match(page, /App scan recommended/);
  assert.match(page, /Scan app/);
  assert.match(page, /continue\s+with/);

  // The unknown-app warning, expected outside Google Play, on first install and updates.
  assert.match(page, /unknown-app warning/);
  assert.match(page, /outside Google Play/);
  assert.match(page, /same screen can appear/);
  assert.match(page, /later updates/);

  // iPhone and desktop routes.
  assert.match(page, /iPhone: use the web app, then Add to Home Screen/);
  assert.match(page, /Desktop: open the web app/);

  // The independence line stays.
  assert.match(page, /independent and not affiliated with Gombe State University/);
});

test('the page reuses the app tokens, Instrument Sans and both themes', () => {
  assert.match(page, /instrument-sans-latin-wght-normal\.woff2/);
  assert.match(page, /--brand:\s*#0a7a4f/i, 'light brand token must match tokens.css');
  assert.match(page, /--brand:\s*#4be0a0/i, 'dark brand token must match tokens.css');
  assert.match(page, /prefers-color-scheme: dark/);
});
