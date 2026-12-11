// Sign-out ordering (the follow-up to the Strix finding on #178): the server
// can only revoke a session while the sb-*-auth-token still exists, so
// signOutUser() must call supabase.auth.signOut() BEFORE clearAuthLocalState(),
// and the local cleanup must run even when that call fails. These tests prove
// the order at runtime: the token key is observed live at signOut call time.
//
// authService.ts imports the Supabase client, which needs Vite env and throws
// in Node, so its two module-level dependencies are swapped for test doubles
// via node:module registerHooks. No new dependencies, no special flags:
//
//   npx tsx --test tests/sign-out-order.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as nodeModule from 'node:module';

const TOKEN_KEY = 'sb-test-auth-token';

// --- browser storage: clearAuthLocalState() works against these -------------
const local = new Map<string, string>();
const sessionStore = new Map<string, string>();
function fakeStorage(map: Map<string, string>) {
  return {
    getItem: (k: string) => (map.has(k) ? map.get(k)! : null),
    setItem: (k: string, v: string) => void map.set(k, String(v)),
    removeItem: (k: string) => void map.delete(k),
    clear: () => map.clear(),
    key: (i: number) => [...map.keys()][i] ?? null,
    get length() {
      return map.size;
    },
  };
}
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: fakeStorage(local) });
Object.defineProperty(globalThis, 'sessionStorage', {
  configurable: true,
  value: fakeStorage(sessionStore),
});

// --- test doubles ----------------------------------------------------------
const order: string[] = [];
type SignOutImpl = (options: { scope: string }) => Promise<{ error: { message: string } | null }>;
let signOutImpl: SignOutImpl = async () => ({ error: null });

const supabaseDouble = {
  auth: {
    signOut: (options: { scope: string }) => {
      // The live check that proves the order: is the auth token still there
      // at the moment the server call is made?
      order.push(`signOut:${options.scope}:token=${local.has(TOKEN_KEY)}`);
      return signOutImpl(options);
    },
  },
};

const testGlobals = globalThis as Record<string, unknown>;
testGlobals.__gsuSignOutOrderTest = { supabase: supabaseDouble, order };

// Swap ../lib/supabase and ../lib/pushState for doubles before authService is
// imported for real.
const supabaseStub = 'data:text/javascript,export const supabase = globalThis.__gsuSignOutOrderTest.supabase;';
const pushStateStub =
  'data:text/javascript,export async function teardownPushForSignOut(){globalThis.__gsuSignOutOrderTest.order.push("teardown");return true;} export function startLocalPushTeardown(){}';
const { registerHooks } = nodeModule as unknown as {
  registerHooks: (hooks: {
    resolve: (
      specifier: string,
      context: unknown,
      next: (specifier: string, context: unknown) => unknown,
    ) => unknown;
  }) => void;
};
assert.equal(typeof registerHooks, 'function', 'needs Node with module.registerHooks (v22.15+)');
registerHooks({
  resolve(specifier, context, next) {
    if (specifier.endsWith('lib/supabase')) return { url: supabaseStub, shortCircuit: true };
    if (specifier.endsWith('lib/pushState')) return { url: pushStateStub, shortCircuit: true };
    return next(specifier, context);
  },
});

const auth = await import('../src/services/authService');

function resetState() {
  local.clear();
  sessionStore.clear();
  order.length = 0;
  signOutImpl = async () => ({ error: null });
  local.set(TOKEN_KEY, 'stored-session-token');
  local.set('gsu_throttle_login', '1'); // only clearAuthLocalState() drops this
}

test('signOutUser signs out on the server before clearing local keys, teardown first', async () => {
  resetState();
  await auth.signOutUser('global');
  assert.deepEqual(
    order,
    ['teardown', 'signOut:global:token=true'],
    'teardown first, then the server call — with the auth token still present',
  );
  assert.equal(local.has(TOKEN_KEY), false, 'local session key cleared afterwards');
  assert.equal(local.has('gsu_throttle_login'), false, 'clearAuthLocalState() ran');
});

test('local state is cleared even when signOut rejects, and the error still surfaces', async () => {
  resetState();
  signOutImpl = async () => {
    throw new Error('network down');
  };
  await assert.rejects(() => auth.signOutUser('global'), /network down/);
  assert.equal(order[1], 'signOut:global:token=true', 'the token existed at signOut call time');
  assert.equal(local.has(TOKEN_KEY), false, 'local keys cleared despite the rejection');
  assert.equal(local.has('gsu_throttle_login'), false, 'clearAuthLocalState() ran despite the rejection');
});

test('the thrown error behavior is kept when the server returns an error', async () => {
  resetState();
  signOutImpl = async () => ({ error: { message: 'session revoked' } });
  await assert.rejects(() => auth.signOutUser('global'), /session revoked/);
  assert.equal(order[1], 'signOut:global:token=true');
  assert.equal(local.has(TOKEN_KEY), false, 'local keys cleared despite the thrown error');
});

test('completePasswordChange goes through the same signOutUser and still works', async () => {
  resetState();
  // It uses the same function: the wiring check below pins that call.
  const source = readFileSync(new URL('../src/services/authService.ts', import.meta.url), 'utf8');
  assert.match(source, /await signOutUser\('local'\);/, 'completePasswordChange delegates to signOutUser');

  const result = await auth.completePasswordChange();
  assert.deepEqual(result, { othersRevoked: true });
  assert.deepEqual(
    order,
    // 'others' first (needs the token), then teardown, then the local sign-out
    // — both server calls see a live token, and the keys go afterwards.
    ['signOut:others:token=true', 'teardown', 'signOut:local:token=true'],
  );
  assert.equal(local.has(TOKEN_KEY), false, 'local keys cleared');
});

test('completePasswordChange still signs this device out when revoking others fails', async () => {
  resetState();
  signOutImpl = async (options) =>
    options.scope === 'others' ? { error: { message: 'denied' } } : { error: null };
  const result = await auth.completePasswordChange();
  assert.deepEqual(result, { othersRevoked: false });
  assert.deepEqual(order, ['signOut:others:token=true', 'teardown', 'signOut:local:token=true']);
  assert.equal(local.has(TOKEN_KEY), false, 'local keys cleared');
});


test('sign-out removes account check-ins and legacy shared check-ins without clearing appearance',async()=>{
  resetState();
  sessionStore.set('gsu_class_checkins_u-me','{"class-1:2026-12-10":"09:41"}');
  sessionStore.set('gsu_class_checkins_v1','legacy account data');
  sessionStore.set('gsu_chat_draft:c1','private draft');
  sessionStore.set('gsu_group_draft:u-me','private group');
  sessionStore.set('display-preference','keep');
  local.set('gsu_theme','dark');
  await auth.signOutUser('local');
  assert.deepEqual([...sessionStore.keys()],['display-preference']);
  assert.equal(local.get('gsu_theme'),'dark');
});
