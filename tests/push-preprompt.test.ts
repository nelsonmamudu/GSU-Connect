import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  decidePrompt,
  EMPTY_PROMPT_STATE,
  MAX_DISMISSALS,
  readPromptState,
  recordDismissal,
  recordSettingsOffered,
  recordTurnOn,
  RESHOW_INTERVAL_MS,
  toPermissionState,
  writePromptState,
  type PromptInputs,
  type PromptState,
  type PromptStore,
} from '../src/lib/pushPrepPrompt';

// The one-time push pre-prompt: after sign-in, ask once (twice at most, three
// days apart) and never when the answer is already known. Reported from 1.0.8:
// nothing asked at all, so push only ever worked for students who found the
// Settings toggle.

const T0 = Date.UTC(2026, 11, 7, 9, 0, 0);

/** A prompt whose only oddity is whatever the test passes. */
function inputs(overrides: Partial<PromptInputs> = {}): PromptInputs {
  return {
    permission: 'default',
    denialKind: 'dismissible',
    deviceEnabled: false,
    pushConfigured: true,
    signedIn: true,
    state: EMPTY_PROMPT_STATE,
    now: T0,
    shownThisLaunch: false,
    ...overrides,
  };
}

function memoryStore(seed?: string): PromptStore & { value: () => string | null } {
  let value = seed ?? null;
  return {
    getItem: () => value,
    setItem: (_key, next) => {
      value = next;
    },
    value: () => value,
  };
}

// --- the five required cases -------------------------------------------------

test('granted: never shows, even with no dismissals', () => {
  const decision = decidePrompt(inputs({ permission: 'granted' }));
  assert.equal(decision.show, false);
  assert.equal(decision.show === false && decision.reason, 'granted');
});

test('denied but still dismissible: asks, because Android may still show a dialog', () => {
  const decision = decidePrompt(inputs({ permission: 'denied', denialKind: 'dismissible' }));
  assert.equal(decision.show, true);
  assert.equal(decision.show === true && decision.kind, 'ask');
});

test('permanently denied: offers the settings link instead of a dialog', () => {
  const decision = decidePrompt(inputs({ permission: 'denied', denialKind: 'permanent' }));
  assert.equal(decision.show, true);
  assert.equal(decision.show === true && decision.kind, 'settings');
});

test('dismissed once: hides until three days have passed', () => {
  const once = recordDismissal(EMPTY_PROMPT_STATE, T0);
  assert.equal(once.dismissals, 1);

  const tooSoon = decidePrompt(inputs({ state: once, now: T0 + RESHOW_INTERVAL_MS - 1 }));
  assert.equal(tooSoon.show, false);
  assert.equal(tooSoon.show === false && tooSoon.reason, 'too-soon');

  const dueNow = decidePrompt(inputs({ state: once, now: T0 + RESHOW_INTERVAL_MS }));
  assert.equal(dueNow.show, true);
  assert.equal(dueNow.show === true && dueNow.kind, 'ask');
});

test('dismissed twice: never shows again', () => {
  const twice: PromptState = { ...EMPTY_PROMPT_STATE, dismissals: 2, lastDismissedAt: T0 };
  const decision = decidePrompt(inputs({ state: twice, now: T0 + RESHOW_INTERVAL_MS * 100 }));
  assert.equal(decision.show, false);
  assert.equal(decision.show === false && decision.reason, 'dismissed-twice');
});

// --- the rest of the contract ------------------------------------------------

test('a third dismissal cannot be recorded', () => {
  let state = EMPTY_PROMPT_STATE;
  for (let i = 0; i < 5; i += 1) state = recordDismissal(state, T0 + i);
  assert.equal(state.dismissals, MAX_DISMISSALS);
  assert.equal(state.lastDismissedAt, T0 + 4);
});

test('turned on: the sheet is done, whatever permission says later', () => {
  const state = recordTurnOn(EMPTY_PROMPT_STATE);
  assert.equal(state.turnedOn, true);
  const decision = decidePrompt(inputs({ state }));
  assert.equal(decision.show, false);
  assert.equal(decision.show === false && decision.reason, 'already-asked');
});

test('the settings sheet is offered once, then never again', () => {
  const first = decidePrompt(inputs({ permission: 'denied', denialKind: 'permanent' }));
  assert.equal(first.show === true && first.kind, 'settings');

  const second = decidePrompt(
    inputs({ permission: 'denied', denialKind: 'permanent', state: recordSettingsOffered(EMPTY_PROMPT_STATE) })
  );
  assert.equal(second.show, false);
  assert.equal(second.show === false && second.reason, 'settings-offered');
});

test('the settings sheet does not spend one of the two dismissals', () => {
  const offered = recordSettingsOffered(EMPTY_PROMPT_STATE);
  assert.equal(offered.dismissals, 0);
  // Permission recoverable again: the full two chances are still available.
  const decision = decidePrompt(inputs({ state: offered, now: T0 }));
  assert.equal(decision.show, true);
});

test('an ENABLED device is never asked', () => {
  const decision = decidePrompt(inputs({ deviceEnabled: true }));
  assert.equal(decision.show, false);
  assert.equal(decision.show === false && decision.reason, 'registered');
});

test('a DISABLED device does ask — the exact 1.0.8 -> 1.0.9 case', () => {
  // The phone still holds a token in localStorage (so the old
  // `deviceRegistered` check returned true and suppressed the sheet), but its
  // server row was switched off by push-send when FCM rejected the token, and
  // the update moved permission from an implied GRANTED to a real `default`.
  const decision = decidePrompt(inputs({ permission: 'default', deviceEnabled: false }));
  assert.equal(decision.show, true);
  assert.equal(decision.show === true && decision.kind, 'ask');
});

test('signed out, unconfigured and already-shown-this-launch all stay quiet', () => {
  assert.equal(decidePrompt(inputs({ signedIn: false })).show, false);
  assert.equal(decidePrompt(inputs({ pushConfigured: false })).show, false);
  assert.equal(decidePrompt(inputs({ shownThisLaunch: true })).show, false);
});

test('granted outranks a stale enabled-device belief', () => {
  // Permission is the authority; the local belief can lag behind a revoked grant.
  const decision = decidePrompt(inputs({ permission: 'granted', deviceEnabled: true }));
  assert.equal(decision.show, false);
});

test('a disabled device still obeys the twice / three-day rule', () => {
  const twice: PromptState = { ...EMPTY_PROMPT_STATE, dismissals: 2, lastDismissedAt: T0 };
  const decision = decidePrompt(inputs({ deviceEnabled: false, state: twice }));
  assert.equal(decision.show, false);
  assert.equal(decision.show === false && decision.reason, 'dismissed-twice');
});

test('storage round-trips and survives corruption', () => {
  const store = memoryStore();
  const state: PromptState = { ...EMPTY_PROMPT_STATE, dismissals: 1, lastDismissedAt: T0 };
  writePromptState(store, state);
  assert.deepEqual(readPromptState(store), state);

  assert.deepEqual(readPromptState(memoryStore('not json')), EMPTY_PROMPT_STATE);
  assert.deepEqual(readPromptState(memoryStore('{"dismissals":"7"}')), EMPTY_PROMPT_STATE);
  assert.deepEqual(readPromptState(null), EMPTY_PROMPT_STATE);
});

test('a stored count above the cap is clamped, never trusted', () => {
  const stored = readPromptState(memoryStore(JSON.stringify({ dismissals: 99, lastDismissedAt: T0 })));
  assert.equal(stored.dismissals, MAX_DISMISSALS);
  assert.equal(stored.turnedOn, false);
});

test('a full or blocked store does not throw', () => {
  const throwing: PromptStore = {
    getItem: () => {
      throw new Error('blocked');
    },
    setItem: () => {
      throw new Error('quota');
    },
  };
  assert.deepEqual(readPromptState(throwing), EMPTY_PROMPT_STATE);
  assert.doesNotThrow(() => writePromptState(throwing, EMPTY_PROMPT_STATE));
});

test('PushState maps to the three permission values', () => {
  assert.equal(toPermissionState('granted'), 'granted');
  assert.equal(toPermissionState('denied'), 'denied');
  assert.equal(toPermissionState('default'), 'default');
  // Nothing to ask for on these two, but they must not read as denied.
  assert.equal(toPermissionState('unsupported'), 'default');
  assert.equal(toPermissionState('not_configured'), 'default');
});

// --- the 1.0.8 root cause, pinned -------------------------------------------

test('the app manifest declares POST_NOTIFICATIONS for Android 13+', () => {
  // The Capacitor push plugin's @Permission annotation drives checkPermissions()
  // and requestPermissions() but never merges a <uses-permission> into the app
  // manifest — its own AAR manifest declares none. Without this line, Android
  // denies the request instantly and shows no dialog at all, which is exactly
  // what 1.0.8 did on a phone.
  const manifest = readFileSync(
    new URL('../android/app/src/main/AndroidManifest.xml', import.meta.url),
    'utf8'
  );
  assert.match(manifest, /<uses-permission\s+android:name="android\.permission\.POST_NOTIFICATIONS"\s*\/>/);
});

test('no microphone or camera permission is requested by this change', () => {
  const source = [
    '../src/components/PushPrepGate.tsx',
    '../src/components/PushPrepSheet.tsx',
    '../src/lib/pushPrepPrompt.ts',
  ]
    .map((path) => readFileSync(new URL(path, import.meta.url), 'utf8'))
    .join('\n');
  assert.doesNotMatch(source, /getUserMedia|requestPermissions|RECORD_AUDIO|CAMERA/);
});

// The 1.0.9 build shipped with every VITE_FIREBASE_* value empty, because
// android-apk-release.yml passes only VITE_SUPABASE_*. The gate derived
// `pushConfigured` from those values even on the shell, so the policy hit
// 'not-configured' before it ever looked at the permission — the sheet could
// not appear on any phone, in any permission state. These pin the two sides of
// that flag: the shell is configured regardless of build-time web env, a
// browser still is not.
test('the shell asks on a fresh install even with empty VITE_FIREBASE_* values', () => {
  // push.ts now answers `true` for the shell; decidePrompt must ask.
  const verdict = decidePrompt({
    ...inputs({ deviceEnabled: false }),
    pushConfigured: true,
    permission: 'default',
    denialKind: 'dismissible',
  });
  assert.deepEqual(verdict, { show: true, kind: 'ask' });
});

test('the same inputs on a browser with no Firebase env stay not-configured', () => {
  const verdict = decidePrompt({ ...inputs({ deviceEnabled: false }), pushConfigured: false });
  assert.deepEqual(verdict, { show: false, reason: 'not-configured' });
});

test('a shell must never reach not-configured, because the flag is now the shell itself', () => {
  // Pins the wiring in PushPrepGate: the native branch calls nativePushConfigured(),
  // which is `isNativeShell()`. If that ever reverts to reading the web env, this
  // pair of assertions is what catches it.
  const gate = readFileSync(new URL('../src/components/PushPrepGate.tsx', import.meta.url), 'utf8');
  assert.match(
    gate,
    /isNativeShell\(\)\s*\?\s*nativePushConfigured\(\)\s*:\s*pushConfiguredForGate\(\)/,
    'the gate must not derive shell configuration from the web Firebase env'
  );

  const push = readFileSync(new URL('../src/lib/push.ts', import.meta.url), 'utf8');
  assert.match(push, /export const nativePushConfigured\s*=\s*\(\s*\)\s*:\s*boolean\s*=>\s*isNativeShell\(\)/);
});
