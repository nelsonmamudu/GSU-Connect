// The landing page's signed-in shortcut: a desktop visitor whose localStorage
// holds a Supabase session skips the front door and opens the web app at
// /?app=web. Phones, the installed iPhone app and foreign hosts never take it.
//
// The helper lives in landing/src/lib/session.ts so this test can drive it
// with a fake storage instead of a browser.
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  browserStorage,
  hasSupabaseSession,
  isAppHost,
  shouldOpenApp,
  type StorageLike,
} from '../landing/src/lib/session';

function fakeStorage(entries: Record<string, string>): StorageLike {
  const keys = Object.keys(entries);
  return {
    length: keys.length,
    key: (index: number) => keys[index] ?? null,
    getItem: (key: string) => entries[key] ?? null,
  };
}

const SESSION_KEY = 'sb-abcdefghijklmnopqrst-auth-token';
const session = (extra: Record<string, unknown> = {}) =>
  JSON.stringify({
    access_token: 'jwt-shaped-token',
    refresh_token: 'refresh',
    expires_at: 4102444800,
    ...extra,
  });

const desktop = (storage: StorageLike | null) =>
  shouldOpenApp({ hostname: 'gsuconnect.com', phone: false, installedIphone: false, storage });

test('a signed-in desktop visitor on gsuconnect.com opens the app', () => {
  assert.equal(desktop(fakeStorage({ [SESSION_KEY]: session() })), true);
});

test('previews open the app too; other hosts never do', () => {
  const signedIn = fakeStorage({ [SESSION_KEY]: session() });
  assert.equal(
    shouldOpenApp({ hostname: 'gsu-connect-preview.vercel.app', phone: false, installedIphone: false, storage: signedIn }),
    true
  );
  for (const hostname of ['www.gsuconnect.com', 'example.com', '', 'notgsuconnect.com.vercel.app.evil.test']) {
    assert.equal(
      shouldOpenApp({ hostname, phone: false, installedIphone: false, storage: signedIn }),
      false,
      `${hostname} must not bounce into the app`
    );
  }
});

test('phones and the installed iPhone app always keep the landing page', () => {
  const signedIn = fakeStorage({ [SESSION_KEY]: session() });
  assert.equal(
    shouldOpenApp({ hostname: 'gsuconnect.com', phone: true, installedIphone: false, storage: signedIn }),
    false,
    'a signed-in phone still gets the landing page and its install routes'
  );
  assert.equal(
    shouldOpenApp({ hostname: 'gsuconnect.com', phone: false, installedIphone: true, storage: signedIn }),
    false,
    'the installed iPhone app at /?app=pwa must never be redirected'
  );
});

test('signed out — no session, no redirect', () => {
  assert.equal(desktop(null), false, 'no storage at all');
  assert.equal(desktop(fakeStorage({})), false, 'empty storage');
  assert.equal(desktop(fakeStorage({ gsu_theme: 'dark' })), false, 'unrelated keys only');
  assert.equal(
    desktop(fakeStorage({ 'sb-abcdefghijklmnopqrst-auth-token': JSON.stringify({ refresh_token: 'only' }) })),
    false,
    'a session key without an access token is not a session'
  );
  assert.equal(
    desktop(fakeStorage({ 'sb-abcdefghijklmnopqrst-auth-token': 'not json' })),
    false,
    'corruption is treated as signed out'
  );
  assert.equal(
    desktop(
      fakeStorage({
        'sb-abcdefghijklmnopqrst-auth-token': JSON.stringify({ access_token: '' }),
      })
    ),
    false,
    'an empty access token is not a session'
  );
});

test('only sb-*-auth-token keys count, and one corrupt entry does not hide the next', () => {
  assert.equal(hasSupabaseSession(fakeStorage({ 'other-auth-token': session() })), false, 'must start with sb-');
  assert.equal(hasSupabaseSession(fakeStorage({ 'sb-abcdefghijklmnopqrst': session() })), false, 'must end with -auth-token');
  assert.equal(
    hasSupabaseSession(
      fakeStorage({
        'sb-aaaaaaaaaaaaaaaaaaaa-auth-token': 'not json',
        'sb-bbbbbbbbbbbbbbbbbbbb-auth-token': session(),
      })
    ),
    true,
    'the scan keeps going past a broken value'
  );
  assert.equal(
    hasSupabaseSession({
      length: 1,
      key: () => SESSION_KEY,
      getItem: () => {
        throw new Error('storage blocked');
      },
    }),
    false,
    'blocked storage reads as signed out'
  );
});

test('isAppHost mirrors the proxy host rule', () => {
  assert.equal(isAppHost('gsuconnect.com'), true);
  assert.equal(isAppHost('anything.vercel.app'), true);
  assert.equal(isAppHost('vercel.app'), false, 'the bare suffix alone is not a preview host');
  assert.equal(isAppHost('www.gsuconnect.com'), false, 'www is left to the host redirect');
});

test('browserStorage never throws and always yields a usable storage or null', () => {
  const storage = browserStorage();
  assert.ok(storage === null || typeof storage.getItem === 'function');
});
