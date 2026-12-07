// Guards the Android download redirect and the /download page.
//
// The redirect must reach Android phones only, on "/" only, and must never
// catch iPhones or desktop browsers. The page must point at the direct APK
// release asset, carry the install guide, and keep the non-affiliation line.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const read = (relative) => readFileSync(path.join(ROOT, relative), 'utf8');

const config = JSON.parse(read('vercel.json'));
const page = read('public/download.html');

const APK_URL =
  'https://github.com/nelsonmamudu/GSU-Connect/releases/latest/download/gsu-connect.apk';

const ANDROID_UAS = [
  'Mozilla/5.0 (Linux; Android 13; SM-S911B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/112.0.0.0 Mobile Safari/537.36',
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/24.0 Chrome/117.0.0.0 Mobile Safari/537.36',
  'Mozilla/5.0 (Android 14; Mobile; rv:122.0) Gecko/122.0 Firefox/122.0',
];

const IPHONE_UAS = [
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1',
  'Mozilla/5.0 (iPad; CPU OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1',
];

const DESKTOP_UAS = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15',
];

/** Redirects gated on the request host (the pre-existing www/vercel.app pair). */
function hostGated(redirect) {
  return (redirect.has || []).some((condition) => condition.type === 'host');
}

/** Redirects that fire regardless of host — the ones this change is allowed to add. */
function globalRedirects() {
  return config.redirects.filter((redirect) => !hostGated(redirect));
}

test('only "/" is redirected for Android user agents, and nothing else is redirected', () => {
  const added = globalRedirects();
  assert.equal(added.length, 1, 'this change may add exactly one non-host redirect');

  const [redirect] = added;
  assert.equal(redirect.source, '/', 'the redirect must match the root path only');
  assert.equal(redirect.destination, '/download');
  assert.equal(redirect.permanent, false, 'the target can change, so it must not be a permanent redirect');

  const condition = (redirect.has || []).find((item) => item.type === 'header');
  assert.ok(condition, 'the redirect must be gated on a request header');
  assert.equal(condition.key, 'user-agent');
  assert.equal(typeof condition.value, 'string');
});

test('the Android condition matches phones and rejects iPhone and desktop', () => {
  const [redirect] = globalRedirects();
  const condition = (redirect.has || []).find((item) => item.type === 'header');
  const pattern = new RegExp(condition.value);

  for (const ua of ANDROID_UAS) assert.match(ua, pattern, `Android phone UA must redirect: ${ua}`);
  for (const ua of [...IPHONE_UAS, ...DESKTOP_UAS]) {
    assert.doesNotMatch(ua, pattern, `non-Android UA must not redirect: ${ua}`);
  }
});

test('the other redirect and rewrite paths are untouched', () => {
  // The pre-existing host redirects stay exactly as they were.
  const hosts = config.redirects.filter(hostGated).map((redirect) => redirect.destination);
  assert.ok(hosts.includes('https://gsuconnect.com/$1'));

  // /download is a static page rewrite, registered before the SPA catch-all.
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

test('the download page points at the APK and keeps the install and non-affiliation copy', () => {
  assert.ok(page.includes(`href="${APK_URL}"`), 'the button must link to the latest APK asset');
  assert.match(page, /Download GSU Connect for Android/);

  // The 3-step Android guide.
  assert.match(page, /Allow installs from this browser/);
  assert.match(page, /Open the file/);
  assert.match(page, /Tap Install/);

  // The unknown-app warning, expected outside Google Play.
  assert.match(page, /unknown-app warning/);
  assert.match(page, /outside Google Play/);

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
