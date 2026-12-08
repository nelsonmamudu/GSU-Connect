import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// The 1.0.8 -> 1.0.9 update regression.
//
// 1.0.8 declared no POST_NOTIFICATIONS, so Capacitor's checkPermissions()
// reported GRANTED from the manifest alone and push worked. 1.0.9 declared the
// permission, so the OS began reporting a real `default`, and every phone that
// updated fell out of the granted gate — while still holding the token that
// 1.0.8 had registered. `push-send` then switched that row to enabled = false
// when FCM rejected the token, and the phone was never told.
//
// The visible result: `push:gate permission=default api=34` in the log, an
// android row with enabled = false, a live session, no pre-prompt, no push.
//
// These tests pin the three pieces that made that possible: the stale
// "registered" belief, the missing downgrade report, and the toggle that
// offered a notice instead of a dialog when permission was `default`.

const gateSource = readFileSync(
  new URL('../src/components/PushPrepGate.tsx', import.meta.url),
  'utf8'
);
const nativeSource = readFileSync(new URL('../src/lib/nativePush.ts', import.meta.url), 'utf8');
const settingsSource = readFileSync(
  new URL('../src/components/SettingsView.tsx', import.meta.url),
  'utf8'
);
const promptSource = readFileSync(new URL('../src/lib/pushPrepPrompt.ts', import.meta.url), 'utf8');
const diagSource = readFileSync(new URL('../src/lib/pushDiagnostics.ts', import.meta.url), 'utf8');

// --- the update case --------------------------------------------------------

test('1.0.9 declares POST_NOTIFICATIONS — the change that moved GRANTED to default', () => {
  const manifest = readFileSync(
    new URL('../android/app/src/main/AndroidManifest.xml', import.meta.url),
    'utf8'
  );
  assert.match(manifest, /android\.permission\.POST_NOTIFICATIONS/);
});

test('the gate reasons about an ENABLED device, not a token that merely exists', () => {
  // The old check was `Boolean(localStorage.getItem(PUSH_TOKEN_KEY))`, which
  // stayed true after the server disabled the row.
  assert.match(gateSource, /deviceEnabled: hasEnabledDevice\(\)/);
  assert.doesNotMatch(gateSource, /hasRegisteredToken/);
});

test('a downgrade clears the local enabled belief and reports once', () => {
  // Without this, `hasEnabledDevice()` stays true forever on the broken phone
  // and the prompt is suppressed for the rest of the install's life.
  assert.match(nativeSource, /if \(readDeviceState\(\)\.enabled\)/);
  assert.match(nativeSource, /markDeviceDisabled\(\)/);
  assert.match(nativeSource, /reportPermissionDowngrade\(permission\)/);
});

test('the downgrade row carries the permission state and API level, never a token', () => {
  assert.match(diagSource, /from=granted to=\$\{now\} api=/);
  assert.match(diagSource, /reportPermissionDowngrade\(now: string\)/);
  // It reuses the same once-per-launch guard as the other reasons.
  assert.match(diagSource, /reported\.has\('downgrade'\)/);
});

test('a successful registration marks the device enabled', () => {
  assert.match(nativeSource, /markDeviceEnabled\(\)/);
});

test('clearing the token also marks the device disabled', () => {
  const body = nativeSource.slice(
    nativeSource.indexOf('function clearToken'),
    nativeSource.indexOf('function toPermission')
  );
  assert.match(body, /markDeviceDisabled\(\)/);
});

test('the local device state survives a read/write round-trip and corruption', async () => {
  const store = new Map<string, string>();
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  };
  const {
    EMPTY_DEVICE_STATE,
    hasEnabledDevice,
    markDeviceDisabled,
    markDeviceEnabled,
    readDeviceState,
    writeDeviceState,
  } = await import('../src/lib/pushState');

  assert.deepEqual(readDeviceState(), EMPTY_DEVICE_STATE);
  assert.equal(hasEnabledDevice(), false);

  markDeviceEnabled(1234);
  assert.deepEqual(readDeviceState(), { registeredAt: 1234, enabled: true });
  assert.equal(hasEnabledDevice(), true);

  markDeviceDisabled();
  // registeredAt is kept: we still know it once had a row, which is what
  // distinguishes "downgraded" from "never registered".
  assert.deepEqual(readDeviceState(), { registeredAt: 1234, enabled: false });
  assert.equal(hasEnabledDevice(), false);

  store.set('gsu:push-device', 'not json');
  assert.deepEqual(readDeviceState(), EMPTY_DEVICE_STATE);

  writeDeviceState({ registeredAt: null, enabled: true });
  assert.equal(hasEnabledDevice(), true);
});

test('believing enabled is optimistic, never the other way round', async () => {
  const store = new Map<string, string>();
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  };
  const { hasEnabledDevice, writeDeviceState } = await import('../src/lib/pushState');
  // A row we are unsure about must not suppress the prompt by defaulting true.
  writeDeviceState({ registeredAt: 9, enabled: false });
  assert.equal(hasEnabledDevice(), false);
});

// --- the toggle -------------------------------------------------------------

test('the toggle takes the enable path when permission is default', () => {
  // The `denied` branch returns early; everything else must reach pushEnable().
  const toggle = settingsSource.slice(
    settingsSource.indexOf('const togglePushNotifications'),
    settingsSource.indexOf('const result = await pushEnable()')
  );
  assert.match(toggle, /if \(state === 'denied'\)/);
  assert.match(toggle, /if \(isNativeShell\(\)\)/);
  assert.match(toggle, /nativeSettingsOpener\(\)/);
  // 'default' must NOT return before enablePush: no notice, no early return.
  assert.doesNotMatch(toggle, /state === 'default'[\s\S]{0,200}?return;/);
});

test('the toggle only opens system settings when permanently denied', () => {
  const deniedBlock = settingsSource.slice(
    settingsSource.indexOf("if (state === 'denied')"),
    settingsSource.indexOf('const result = await pushEnable()')
  );
  assert.match(deniedBlock, /nativeSettingsOpener\(\)/);
  // And the browser case stays a notice, because there is no page to open.
  assert.match(deniedBlock, /blocked in your browser settings/);
});

test('enablePush on native requests permission before registering', () => {
  const { enableNativePushSource } = { enableNativePushSource: nativeSource };
  assert.match(enableNativePushSource, /requestPermissions\(\)/);
  assert.match(enableNativePushSource, /if \(state !== 'granted'\)/);
});

// --- the policy still holds -------------------------------------------------

test('the twice / three-day rule is unchanged in the policy', () => {
  assert.match(promptSource, /MAX_DISMISSALS = 2/);
  assert.match(promptSource, /RESHOW_INTERVAL_MS = 3 \* 24 \* 60 \* 60 \* 1000/);
});

test('granted never shows, in either the policy or the gate', () => {
  assert.match(promptSource, /if \(input\.permission === 'granted'\) return \{ show: false/);
});

test('permanently denied still prefers the settings link', () => {
  assert.match(promptSource, /kind: 'settings'/);
});

test.after(() => {
  delete (globalThis as { localStorage?: unknown }).localStorage;
});
