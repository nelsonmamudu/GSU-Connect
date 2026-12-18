// The install prompt and the service worker that makes the site installable.
//
// The worker is the half that has to stay true: it must handle `fetch` (Chrome
// will not offer "Add to home screen" without it) and it must NOT cache, or a
// new deploy would be hidden behind yesterday's app shell. The prompt is the
// half students see: Android Chrome gets `beforeinstallprompt`, iOS gets a
// one-time screen because it fires no event at all.
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import {
  decideInstallHint,
  EMPTY_INSTALL_HINT_STATE,
  isIosWebTarget,
  readInstallHintState,
  writeInstallHintState,
  type InstallHintStore,
} from '../src/lib/pwaInstall';

const read = (relative: string) => readFileSync(new URL(`../${relative}`, import.meta.url), 'utf8');

function memoryStore(seed?: string): InstallHintStore & { value: () => string | null } {
  let value = seed ?? null;
  return {
    getItem: () => value,
    setItem: (_key, next) => {
      value = next;
    },
    value: () => value,
  };
}

// --- which platform gets which prompt ---------------------------------------

test('an iPhone or iPad is the iOS target', () => {
  assert.equal(isIosWebTarget('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)'), true);
  assert.equal(isIosWebTarget('Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)'), true);
  // An iPad that reports itself as a Mac is still an iPad if it has touch.
  assert.equal(isIosWebTarget('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15)', 'MacIntel', 5), true);
});

test('a real Mac, an Android phone and Node are not the iOS target', () => {
  assert.equal(isIosWebTarget('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15)', 'MacIntel', 0), false);
  assert.equal(
    isIosWebTarget('Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36', 'Linux armv8l', 5),
    false
  );
  // No arguments: reads the ambient navigator, which in Node is not iOS.
  assert.equal(isIosWebTarget(), false);
});

// --- the iOS hint policy ----------------------------------------------------

test('the iOS hint is shown once, after sign-in', () => {
  const first = decideInstallHint({ ios: true, signedIn: true, state: EMPTY_INSTALL_HINT_STATE });
  assert.equal(first.show, true);

  const again = decideInstallHint({
    ios: true,
    signedIn: true,
    state: { hintShown: true },
  });
  assert.equal(again.show, false);
  assert.equal(again.show === false && again.reason, 'already-shown');
});

test('the iOS hint never shows signed out, or off iOS', () => {
  const signedOut = decideInstallHint({ ios: true, signedIn: false, state: EMPTY_INSTALL_HINT_STATE });
  assert.equal(signedOut.show, false);
  assert.equal(signedOut.show === false && signedOut.reason, 'signed-out');

  // Android Chrome uses beforeinstallprompt, not this screen.
  const android = decideInstallHint({ ios: false, signedIn: true, state: EMPTY_INSTALL_HINT_STATE });
  assert.equal(android.show, false);
  assert.equal(android.show === false && android.reason, 'not-ios');
});

// --- the one-time flag ------------------------------------------------------

test('the hint flag round-trips through storage and tolerates corruption', () => {
  const store = memoryStore();
  assert.deepEqual(readInstallHintState(store), EMPTY_INSTALL_HINT_STATE);

  writeInstallHintState(store, { hintShown: true });
  assert.deepEqual(readInstallHintState(store), { hintShown: true });

  // A corrupt entry must not be read as "shown" or thrown on.
  const corrupt = memoryStore('{not json');
  assert.deepEqual(readInstallHintState(corrupt), EMPTY_INSTALL_HINT_STATE);
  const wrongType = memoryStore('{"hintShown":"yes"}');
  assert.deepEqual(readInstallHintState(wrongType), EMPTY_INSTALL_HINT_STATE);

  // No storage (private mode, Node): nothing is read and nothing is written.
  assert.deepEqual(readInstallHintState(null), EMPTY_INSTALL_HINT_STATE);
  writeInstallHintState(null, { hintShown: true });
});

// --- the worker -------------------------------------------------------------

test('the worker handles fetch for installability but never caches', () => {
  const worker = read('public/firebase-messaging-sw.js');

  // Chrome's installability bar: a service worker with a fetch handler.
  assert.match(worker, /addEventListener\(\s*'fetch'/);
  // Navigations go to the network, so a deploy is live on the next load.
  assert.match(worker, /respondWith\(\s*fetch\(\s*event\.request\s*\)\s*\)/);
  // No cache API, no cache reads or writes, no offline shell. The word
  // "cache" may appear in a comment; a real cache would call the Cache API.
  assert.doesNotMatch(worker, /\bcaches\b/);
  assert.doesNotMatch(worker, /\bcache\.(put|match|add|delete|keys|open)\b/);
  assert.doesNotMatch(worker, /respondWith\(\s*caches/);
  assert.doesNotMatch(worker, /new\s+Cache\b/);

  // Push is still the same worker.
  assert.match(worker, /onBackgroundMessage/);
  assert.match(worker, /notificationclick/);
});

test('the worker is registered once at startup, outside the shell', () => {
  const push = read('src/lib/push.ts');
  // A new export, but the registration below is unchanged: the same script URL
  // and scope, so push reuses the startup registration instead of a second one.
  assert.match(push, /export async function registerInstallWorker/);
  assert.match(push, /if \(isNativeShell\(\)[\s\S]*?'serviceWorker' in navigator/);
  assert.match(push, /await serviceWorkerRegistration\(\)/);
  assert.match(push, /navigator\.serviceWorker\.register\(`\/firebase-messaging-sw\.js\?/);
  assert.match(push, /scope:\s*'\/'/);

  // The entry point actually calls it, lazily so push.ts stays out of the
  // first-load bundle.
  const main = read('src/main.tsx');
  assert.match(main, /registerInstallWorker/);
  assert.match(main, /import\('\.\/lib\/push'\)/);
});

// --- the manifest -----------------------------------------------------------

test('the manifest is valid and installable', () => {
  const manifest = JSON.parse(read('public/site.webmanifest')) as {
    id?: string;
    name?: string;
    short_name?: string;
    start_url?: string;
    scope?: string;
    display?: string;
    display_override?: string[];
    icons?: { src?: string; sizes?: string; type?: string }[];
  };

  assert.equal(manifest.id, '/');
  assert.equal(manifest.name, 'GSU Connect');
  assert.equal(manifest.short_name, 'GSU Connect');
  assert.equal(manifest.start_url, '/?app=pwa', 'the installed app must start at the proxy exemption');
  assert.equal(manifest.scope, '/');
  assert.equal(manifest.display, 'standalone');
  assert.ok(Array.isArray(manifest.display_override));
  assert.ok(manifest.display_override.includes('standalone'));
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length > 0);
  // A 512px icon is Chrome's installability bar; the 1024 asset covers it.
  const sizes = manifest.icons.flatMap((icon) => String(icon.sizes || '').split(' '));
  assert.ok(sizes.some((size) => size === '512x512' || size === '1024x1024'));
  assert.ok(manifest.icons.every((icon) => icon.src && icon.type === 'image/png'));
});
