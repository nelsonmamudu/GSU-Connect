import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { decideSync, preferenceAfterDisable, preferenceAfterEnable } from '../src/lib/pushPreferences';

// The 1.0.10 preference drift.
//
// A real phone: push switched off in Settings > Notifications, so
// notification_preferences.push_enabled = false and the push_devices row was
// disabled. Later the "Stay in the loop" sheet was accepted and Android's
// dialog granted — `enableNativePush` registered the device (enabled row) but
// nothing wrote push_enabled, so the Settings toggle kept reading OFF until it
// was flipped by hand.
//
// The rule these tests pin: user-initiated enable/disable moves the row *and*
// the preference together, in one shared function; the automatic re-sync moves
// neither.

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

/** Comments describe the bug and the old call sites; guards inspect code only. */
function stripComments(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .filter((line) => !line.trim().startsWith('//'))
    .join('\n');
}

// --- The precedence rules, as pure functions -------------------------------

test('resume re-sync with pref false does not register', () => {
  const d = decideSync({ pushEnabled: false, pushConfigured: true });
  assert.deepEqual(d, { run: false, reason: 'preference-off', preference: 'off' });
});

test('resume re-sync with pref true does register', () => {
  const d = decideSync({ pushEnabled: true, pushConfigured: true });
  assert.deepEqual(d, { run: true });
});

test('an unreadable preference is unknown, and unknown does not block', () => {
  // A cold offline start can fail the read. Only an explicit false is a choice;
  // treating "could not ask" as "opted out" would silently stop push for a
  // student who never touched the toggle.
  const d = decideSync({ pushEnabled: null, pushConfigured: true });
  assert.deepEqual(d, { run: true });
});

test('permission is not decided here: the native path must re-read it live', () => {
  // The resume that follows a grant in Android Settings is exactly when the
  // cached value is stale. If decideSync gated on it, the sync that exists to
  // notice the grant would never run.
  const code = stripComments(read('src/lib/pushPreferences.ts'));
  const fn = code.match(/export function decideSync[\s\S]*?\n}/);
  assert.ok(fn);
  assert.doesNotMatch(fn[0], /permission/, 'decideSync must not gate on permission');

  const push = stripComments(read('src/lib/push.ts'));
  const sync = push.match(/export async function syncExistingPushToken[\s\S]*?\n}/);
  assert.ok(sync);
  // The web check stays, and stays after the native branch.
  const nativeAt = sync[0].indexOf('syncNativePushToken');
  const permAt = sync[0].indexOf("currentPushState() !== 'granted'");
  assert.ok(nativeAt !== -1 && permAt > nativeAt,
    'the live web permission check must sit after the native branch, not gate it');
});

test('a browser with no Firebase config stays not-configured', () => {
  const d = decideSync({ pushEnabled: true, pushConfigured: false });
  assert.equal(d.run, false);
  assert.equal(d.run === false && d.reason, 'not-configured');
});

test('enable always writes true, disable always writes false', () => {
  assert.deepEqual(preferenceAfterEnable(), { pushEnabled: true });
  assert.deepEqual(preferenceAfterDisable(), { pushEnabled: false });
});

// --- The wiring: one shared function per direction -------------------------

test('pushEnable writes the preference after a successful registration only', () => {
  const code = stripComments(read('src/lib/push.ts'));
  const fn = code.match(/export async function pushEnable[\s\S]*?\n}/);
  assert.ok(fn, 'pushEnable is missing');

  // The write is inside the success branch, not before the attempt.
  const okIndex = fn[0].indexOf('result.ok');
  const writeIndex = fn[0].indexOf('setPushEnabled(true)');
  assert.ok(okIndex !== -1, 'pushEnable must branch on the registration result');
  assert.ok(writeIndex > okIndex, 'the preference write must come after a successful enable');

  // And it caches locally too, so an immediate Settings read agrees.
  assert.match(fn[0], /markPushPreference\(true\)/);
});

test('pushDisable clears the preference even when the device side had nothing to do', () => {
  const code = stripComments(read('src/lib/push.ts'));
  const fn = code.match(/export async function pushDisable[\s\S]*?\n}/);
  assert.ok(fn, 'pushDisable is missing');
  assert.match(fn[0], /try\s*\{[\s\S]*?\}\s*finally\s*\{/, 'the preference write must be in a finally');
  assert.match(fn[0], /setPushEnabled\(false\)/);
  assert.match(fn[0], /markPushPreference\(false\)/);
});

test('the device-level enable/disable are not exported, so no caller can skip the preference', () => {
  const code = stripComments(read('src/lib/push.ts'));
  assert.match(code, /async function enablePushDevice\(/);
  assert.doesNotMatch(code, /export async function enablePushDevice\(/);
  assert.match(code, /async function disablePushDeviceRow\(/);
  assert.doesNotMatch(code, /export async function disablePushDeviceRow\(/);
  // The old public names must be gone, or a stale import would bypass the pair.
  assert.doesNotMatch(code, /export async function enablePush\(/);
  assert.doesNotMatch(code, /export async function disablePush\(/);
});

test('every user-initiated enable goes through pushEnable', () => {
  // The preprompt sheet and Settings are the two user-initiated enable paths.
  const sheet = stripComments(read('src/components/PushPrepGate.tsx'));
  assert.match(sheet, /pushEnable\(\)/, 'the sheet must enable through pushEnable');
  assert.doesNotMatch(sheet, /enablePush\b/, 'the sheet must not reach the device-level call');

  const centre = stripComments(read('src/components/NotificationCentre.tsx'));
  assert.doesNotMatch(centre, /pushEnable\(|enablePush\b|requestPermission\(|Turn on push/, 'the source-aligned inbox must not introduce an extra permission card or request');
  assert.match(centre, /syncExistingPushToken\(\)/, 'already-granted token rotation still syncs without a prompt');

  const settings = stripComments(read('src/components/SettingsView.tsx'));
  assert.match(settings, /pushEnable\(\)/, 'the toggle on-branch must enable through pushEnable');
  assert.match(settings, /pushDisable\(\)/, 'the toggle off-branch must disable through pushDisable');
  assert.doesNotMatch(settings, /enablePush\b/);
  assert.doesNotMatch(settings, /disablePush\b/);
});

test('the Settings toggle no longer writes the preference itself', () => {
  const code = stripComments(read('src/components/SettingsView.tsx'));
  // It may READ prefs freely; what it must not do is duplicate the write that
  // pushEnable / pushDisable now own.
  const toggle = code.match(/const togglePushNotifications[\s\S]*?\n  \};/);
  assert.ok(toggle, 'togglePushNotifications is missing');
  assert.doesNotMatch(
    toggle[0],
    /applyNotificationPrefs\(\s*\{\s*pushEnabled/,
    'the toggle must not write pushEnabled itself: that is the pair that drifted'
  );
});

test('the automatic re-sync consults the preference and never writes it', () => {
  const code = stripComments(read('src/lib/push.ts'));
  const fn = code.match(/export async function syncExistingPushToken[\s\S]*?\n}/);
  assert.ok(fn, 'syncExistingPushToken is missing');
  assert.match(fn[0], /decideSync\(/, 'the sync must go through the pure decision');
  assert.match(fn[0], /readPushPreference\(/);
  assert.match(fn[0], /if \(!decision\.run\) return;/, 'a refusal must stop the sync');
  assert.doesNotMatch(fn[0], /setPushEnabled|markPushPreference/, 'the sync must never write the preference');
});

test('the native sync never writes the preference either', () => {
  const code = stripComments(read('src/lib/nativePush.ts'));
  assert.doesNotMatch(code, /setPushEnabled|markPushPreference/);
});

test('the preference is read from the server first, with the local cache as fallback', () => {
  const code = stripComments(read('src/lib/push.ts'));
  const fn = code.match(/export async function readPushPreference[\s\S]*?\n}/);
  assert.ok(fn, 'readPushPreference is missing');
  assert.match(fn[0], /fetchPushEnabled\(\)/, 'the server is the authority when it answers');
  assert.match(fn[0], /readPushPreferenceCache\(\)/, 'the cache carries the answer offline');
  // A failed server read must not manufacture consent.
  assert.match(fn[0], /if \(fromServer !== null\) return fromServer;/);
});

test('the preference cache distinguishes "never asked" from "said no"', () => {
  const state = stripComments(read('src/lib/pushState.ts'));
  assert.match(state, /export const PUSH_PREFERENCE_KEY = 'gsu:push-preference'/, 'the key must be stable');
  const readBack = state.match(/export function readPushPreferenceCache[\s\S]*?\n}/);
  assert.ok(readBack, 'readPushPreferenceCache is missing');
  assert.match(readBack[0], /return null;/, 'an absent cache must be null, not false');
  assert.match(readBack[0], /raw === 'false'/, 'an explicit false must survive');
});

test('the preference service tolerates a missing session instead of throwing', () => {
  const svc = stripComments(read('src/services/notifications.ts'));
  const fetchFn = svc.match(/export async function fetchPushEnabled[\s\S]*?\n}/);
  assert.ok(fetchFn, 'fetchPushEnabled is missing');
  assert.match(fetchFn[0], /catch\s*\{/, 'a failed read must not throw into a push path');
  assert.match(fetchFn[0], /return null;/, 'a failed read must answer "unknown"');

  const setFn = svc.match(/export async function setPushEnabled[\s\S]*?\n}/);
  assert.ok(setFn, 'setPushEnabled is missing');
  assert.match(setFn[0], /catch\s*\{/);
});

// --- The reported scenario, end to end ------------------------------------

test('the exact 1.0.10 case: manual off, then the sheet, then a registered row', async () => {
  // Reported on a real phone. Reproduced here at the decision level:
  //   1. push switched off in Settings  -> preference false, row disabled
  //   2. sheet accepted, Android dialog granted
  //   3. device registers -> enabled row in push_devices
  //   4. BUG: preference still false, so the toggle read OFF until flipped.
  //
  // After the fix, step 3 also writes pushEnabled = true, so the toggle and the
  // row agree the moment the sheet is accepted.
  const { decideSync } = await import('../src/lib/pushPreferences');

  // Step 1: the student turned it off.
  const afterOff = decideSync({ pushEnabled: false, pushConfigured: true });
  assert.equal(afterOff.run, false, 'a resume must not re-register after a manual off');

  // Step 2-3: the sheet calls pushEnable, which registers and writes the pref.
  const src = stripComments(read('src/lib/push.ts'));
  const enable = src.match(/export async function pushEnable[\s\S]*?\n}/);
  assert.ok(enable);
  assert.match(enable[0], /if \(result\.ok\)/, 'the write is conditional on registration succeeding');
  assert.match(enable[0], /setPushEnabled\(true\)/);

  // Step 4: with the preference now true, the resume sync is allowed again.
  const afterEnable = decideSync({ pushEnabled: true, pushConfigured: true });
  assert.equal(afterEnable.run, true);
});

test('a failed enable leaves the preference alone, so it still reads off', () => {
  const src = stripComments(read('src/lib/push.ts'));
  const enable = src.match(/export async function pushEnable[\s\S]*?\n}/);
  assert.ok(enable);
  // Nothing outside the success branch may touch the preference.
  const beforeGuard = enable[0].slice(0, enable[0].indexOf('if (result.ok)'));
  assert.doesNotMatch(beforeGuard, /setPushEnabled|markPushPreference/,
    'a refused or failed enable must not claim the student said yes');
});

test('the toggle off-branch clears the row and the preference even if the row was already gone', () => {
  const src = stripComments(read('src/lib/push.ts'));
  const disable = src.match(/export async function pushDisable[\s\S]*?\n}/);
  assert.ok(disable);
  // `finally`, not the happy path: a phone with no stored token still has a
  // preference, and leaving it true would keep the UI disagreeing.
  assert.match(disable[0], /finally/);
});
