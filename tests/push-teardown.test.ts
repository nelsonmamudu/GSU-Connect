// Push sign-out teardown, client side.
//
// The orchestration and entry points (pushState.ts) have no static Supabase or
// Capacitor imports, so they run here for real: the platform steps are passed
// in through the loader parameter, and localStorage is faked. push.ts,
// nativePush.ts, authService.ts and supabaseService.ts import the Supabase
// client, which throws in Node without env, so their wiring is checked from
// source, the same way tests/native-push.test.ts does.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerPlugin } from '@capacitor/core';
import {
  PUSH_TEARDOWN_PENDING_KEY,
  PUSH_TEARDOWN_TIMEOUT_MS,
  PUSH_TOKEN_KEY,
  isPushTeardownPending,
  pushTeardownRetry,
  retryPendingPushTeardown,
  runPushTeardown,
  startLocalPushTeardown,
  teardownPushForSignOut,
  type PushTeardownSteps,
} from '../src/lib/pushState';

const store = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
    setItem: (k: string, v: string) => void store.set(k, String(v)),
    removeItem: (k: string) => void store.delete(k),
    clear: () => store.clear(),
    key: (i: number) => [...store.keys()][i] ?? null,
    get length() {
      return store.size;
    },
  },
});

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const TOKEN = 'stored-fcm-token-for-test-0000000000';

function recorder() {
  const log: string[] = [];
  const steps: PushTeardownSteps = {
    disableOnServer: async (token) => {
      // The key is already gone by the time the server call runs.
      log.push(`disable:${token === TOKEN ? 'stored' : 'other'}:key=${store.has(PUSH_TOKEN_KEY)}`);
    },
    deleteFirebaseToken: async () => void log.push('deleteToken'),
  };
  return { log, steps };
}

const loader = (steps: PushTeardownSteps, seen: boolean[] = []) => async (withServer: boolean) => {
  seen.push(withServer);
  return steps;
};

const fn = (source: string, name: string) => {
  const start = source.indexOf(name);
  assert.ok(start >= 0, `${name} not found`);
  return source.slice(start, source.indexOf('\n}\n', start) + 2);
};

// 1 ---------------------------------------------------------------------------
test('1. teardown finishes before sign-out: server disable, Firebase delete, key cleared, flag cleared', async () => {
  store.clear();
  store.set(PUSH_TOKEN_KEY, TOKEN);
  const { log, steps } = recorder();
  const signOut = async () => void log.push('auth.signOut');

  // What signOutUser does: await the teardown, then sign out.
  const seen: boolean[] = [];
  const ok = await teardownPushForSignOut(loader(steps, seen));
  await signOut();

  assert.equal(ok, true);
  assert.deepEqual(seen, [true], 'steps built with the server call enabled');
  assert.deepEqual(log, ['disable:stored:key=false', 'deleteToken', 'auth.signOut']);
  assert.equal(store.has(PUSH_TOKEN_KEY), false, 'gsu:push-token cleared');
  assert.equal(isPushTeardownPending(), false, 'nothing left to retry');
});

// 2 ---------------------------------------------------------------------------
test('2a. a hung server call: sign-out proceeds at the deadline and the pending flag is set', async () => {
  store.clear();
  store.set(PUSH_TOKEN_KEY, TOKEN);
  assert.equal(PUSH_TEARDOWN_TIMEOUT_MS, 3000, 'the decided ~3 s budget');
  const steps: PushTeardownSteps = {
    disableOnServer: () => new Promise<void>(() => undefined), // never settles
    deleteFirebaseToken: async () => undefined,
  };
  const started = Date.now();
  const ok = await teardownPushForSignOut(loader(steps), 60);
  const waited = Date.now() - started;
  assert.equal(ok, false);
  assert.ok(waited < 1000, `returned at the deadline, not later (${waited} ms)`);
  assert.equal(store.has(PUSH_TOKEN_KEY), false, 'token key cleared even though the teardown stalled');
  assert.equal(store.get(PUSH_TEARDOWN_PENDING_KEY), '1', 'flag left for the next launch');
});

test('2b. offline: every network step rejects, nothing throws, the flag stays set', async () => {
  store.clear();
  store.set(PUSH_TOKEN_KEY, TOKEN);
  const offline = () => Promise.reject(new TypeError('Failed to fetch'));
  const ok = await teardownPushForSignOut(
    loader({ disableOnServer: offline, deleteFirebaseToken: offline })
  );
  assert.equal(ok, false);
  assert.equal(isPushTeardownPending(), true);
  assert.equal(store.has(PUSH_TOKEN_KEY), false);
});

test('2c. offline web with the push chunk not cached: the load fails, the flag is still set', async () => {
  store.clear();
  store.set(PUSH_TOKEN_KEY, TOKEN);
  const ok = await teardownPushForSignOut(() => Promise.reject(new TypeError('Failed to fetch dynamically imported module')));
  assert.equal(ok, false);
  assert.equal(isPushTeardownPending(), true);
  assert.equal(store.has(PUSH_TOKEN_KEY), false);

  // A chunk load that hangs is cut off by the same deadline.
  store.clear();
  store.set(PUSH_TOKEN_KEY, TOKEN);
  const started = Date.now();
  assert.equal(await teardownPushForSignOut(() => new Promise(() => undefined), 60), false);
  assert.ok(Date.now() - started < 1000);
  assert.equal(isPushTeardownPending(), true);
});

test('2d. a web user who never enabled push: no chunk is loaded at all', async () => {
  store.clear();
  let loaded = false;
  const ok = await teardownPushForSignOut(async () => {
    loaded = true;
    return { deleteFirebaseToken: async () => undefined };
  });
  assert.equal(ok, true);
  assert.equal(loaded, false);
  assert.equal(isPushTeardownPending(), false);
});

// 3 ---------------------------------------------------------------------------
test('3. startup retry: no session call, deletes the FCM token, clears the flag only on success', async () => {
  store.clear();

  // Nothing owed: a no-op that loads nothing.
  let loaded = false;
  assert.equal(
    await retryPendingPushTeardown(async () => {
      loaded = true;
      return { deleteFirebaseToken: async () => undefined };
    }),
    true
  );
  assert.equal(loaded, false);

  store.set(PUSH_TEARDOWN_PENDING_KEY, '1');

  // Still offline at the next launch: flag stays.
  const failing = await retryPendingPushTeardown(
    loader({ deleteFirebaseToken: () => Promise.reject(new Error('offline')) })
  );
  assert.equal(failing, false);
  assert.equal(isPushTeardownPending(), true);

  // Online: the delete succeeds and the flag clears. No server call: built without it.
  const log: string[] = [];
  const seen: boolean[] = [];
  const run = retryPendingPushTeardown(
    loader(
      {
        disableOnServer: async () => void log.push('disable'),
        deleteFirebaseToken: async () => void log.push('deleteToken'),
      },
      seen
    )
  );
  assert.equal(pushTeardownRetry(), run, 'exposed so a token sync can wait for it');
  assert.equal(await run, true);
  assert.deepEqual(seen, [false]);
  assert.deepEqual(log, ['deleteToken']);
  assert.equal(isPushTeardownPending(), false);

  // The SIGNED_OUT handler runs the same local half.
  store.set(PUSH_TOKEN_KEY, TOKEN);
  const local: boolean[] = [];
  startLocalPushTeardown(loader({ deleteFirebaseToken: async () => void log.push('local') }, local));
  await new Promise((r) => setTimeout(r, 10));
  assert.deepEqual(local, [false]);
  assert.equal(log.at(-1), 'local');
  assert.equal(store.has(PUSH_TOKEN_KEY), false);

  const push = read('src/lib/push.ts');
  assert.match(fn(push, 'export async function syncExistingPushToken'), /await pushTeardownRetry\(\);/);
});

test('3b. startup retry while offline: skipped, nothing loaded, flag kept; runs once back online', async () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  const setOnline = (onLine: boolean) =>
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { onLine } });
  try {
    store.clear();
    store.set(PUSH_TEARDOWN_PENDING_KEY, '1');
    const log: string[] = [];
    const steps = loader({ deleteFirebaseToken: async () => void log.push('deleteToken') });

    setOnline(false);
    let loaded = false;
    const offline = await retryPendingPushTeardown(async (withServer) => {
      loaded = true;
      return steps(withServer);
    });
    assert.equal(offline, false);
    assert.equal(loaded, false, 'the push chunk is not even loaded');
    assert.deepEqual(log, []);
    assert.equal(isPushTeardownPending(), true, 'flag left for a later launch');

    setOnline(true);
    assert.equal(await retryPendingPushTeardown(steps), true);
    assert.deepEqual(log, ['deleteToken']);
    assert.equal(isPushTeardownPending(), false);
  } finally {
    if (original) Object.defineProperty(globalThis, 'navigator', original);
    else delete (globalThis as { navigator?: unknown }).navigator;
  }
});

// 4 ---------------------------------------------------------------------------
test('4. Android: mocked Capacitor plugin gets disable, unregister, then the tray cleared', async () => {
  const calls: string[] = [];
  // A real Capacitor proxy with a web implementation, standing in for the device plugin.
  const probe = registerPlugin<{
    unregister: () => Promise<void>;
    removeAllDeliveredNotifications: () => Promise<void>;
  }>('PushTeardownProbe', {
    web: () => ({
      unregister: async () => void calls.push('unregister'),
      removeAllDeliveredNotifications: async () => void calls.push('removeAllDeliveredNotifications'),
    }),
  });
  // Mirrors push.ts's native branch with nativePush's two helpers.
  const steps: PushTeardownSteps = {
    disableOnServer: async () => void calls.push('disable_push_device'),
    deleteFirebaseToken: async () => probe.unregister(),
    clearDelivered: async () => probe.removeAllDeliveredNotifications(),
  };

  store.clear();
  store.set(PUSH_TOKEN_KEY, TOKEN);
  assert.equal(await runPushTeardown(steps, { withServer: true }), true);
  assert.deepEqual(calls, ['disable_push_device', 'unregister', 'removeAllDeliveredNotifications']);
  assert.equal(isPushTeardownPending(), false);

  // A phone that never registered: the tray is still cleared, Firebase is not touched.
  calls.length = 0;
  store.clear();
  assert.equal(await runPushTeardown(steps, { withServer: true }), true);
  assert.deepEqual(calls, ['removeAllDeliveredNotifications']);

  const native = read('src/lib/nativePush.ts');
  assert.match(
    fn(native, 'export async function unregisterNativePush'),
    /const \{ push \} = await plugin\(\);\s*await push\.unregister\(\);/
  );
  assert.match(
    fn(native, 'export async function clearDeliveredNativePush'),
    /const \{ push \} = await plugin\(\);\s*await push\.removeAllDeliveredNotifications\(\);/
  );
  assert.match(native, /window\.localStorage\.removeItem\(PUSH_TEARDOWN_PENDING_KEY\)/);

  const steps_ = fn(read('src/lib/push.ts'), 'export async function pushTeardownSteps');
  assert.match(steps_, /if \(isNativeShell\(\)\)/);
  assert.match(steps_, /deleteFirebaseToken: unregisterNativePush/);
  assert.match(steps_, /clearDelivered: clearDeliveredNativePush/);
  assert.match(steps_, /deleteFirebaseToken: deleteWebPushToken/);
  assert.match(fn(read('src/lib/push.ts'), 'async function deleteWebPushToken'), /api\.deleteToken\(fcm\)/);
});

// 5 ---------------------------------------------------------------------------
test('5. every sign-out path runs the teardown before auth.signOut', () => {
  const auth = read('src/services/authService.ts');
  const signOutUser = fn(auth, 'export async function signOutUser');
  const t = signOutUser.indexOf('await teardownPushForSignOut();');
  assert.ok(t > 0, 'signOutUser awaits the teardown');
  assert.ok(t < signOutUser.indexOf('clearAuthLocalState();'), 'before local auth state is cleared');
  assert.ok(t < signOutUser.indexOf('supabase.auth.signOut('), 'before auth.signOut');

  const change = fn(auth, 'export async function completePasswordChange');
  assert.ok(
    change.indexOf("signOut({ scope: 'others' })") < change.indexOf("await signOutUser('local')"),
    'completePasswordChange revokes others, then goes through signOutUser (and so the teardown)'
  );
  assert.doesNotMatch(change.replace("signOut({ scope: 'others' })", ''), /supabase\.auth\.signOut\(/);

  const handler = fn(auth, 'export function subscribeToAuthState');
  assert.match(handler, /if \(event === 'SIGNED_OUT'\) \{[^}]*startLocalPushTeardown\(\);/);

  const service = read('src/services/supabaseService.ts');
  const deletion = fn(service, 'export async function requestOwnAccountDeletion');
  const d = deletion.indexOf('await teardownPushForSignOut();');
  assert.ok(d > deletion.indexOf("rpc('delete_own_account')"), 'only after the deletion succeeded');
  assert.ok(d >= 0 && d < deletion.indexOf('supabase.auth.signOut('), 'before auth.signOut');

  const main = read('src/main.tsx');
  assert.equal((main.match(/void retryPendingPushTeardown\(\);/g) ?? []).length, 1, 'called once at startup');

  // The auth code imports the light entry points, never push.ts itself.
  for (const [file, source] of [
    ['authService.ts', auth],
    ['supabaseService.ts', service],
    ['main.tsx', main],
  ]) {
    assert.match(source, /from '\.\.?\/lib\/pushState'/, `${file} uses pushState`);
    assert.doesNotMatch(source, /from '\.\.?\/lib\/push'/, `${file} must not pull push.ts into first load`);
  }
});
