import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Native push must not depend on the web Firebase env.
//
// The 1.0.9 APK shipped with VITE_FIREBASE_PROJECT_ID / _MESSAGING_SENDER_ID /
// _APP_ID empty, because android-apk-release.yml passes only VITE_SUPABASE_*.
// `nativePushConfigured` required all three of those web-SDK values, so on the
// shell:
//
//   currentPushState()  -> 'not_configured'
//   enablePush()        -> { ok: false, reason: 'not_configured' }
//   Settings toggle     -> "Push is not set up for this campus yet."
//   PushPrepGate        -> pushConfigured = false -> decidePrompt -> 'not-configured'
//
// ...so the pre-prompt never appeared and the toggle never reached the dialog,
// on a build whose native push was fully configured by google-services.json.
// Bell-mount syncing did not consult that flag, which is why background
// registration still worked and made the whole thing look like a permission
// bug.
//
// Native push is configured by the Capacitor plugin plus
// android/app/google-services.json. These tests pin that, and the last one
// fails if the web-only values are ever wired back into the native path.

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

/** Comments describe the old bug; strip them so the guards test code only. */
function stripComments(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .filter((line) => !line.trim().startsWith('//'))
    .join('\n');
}

test('nativePushConfigured is the shell, not the web env', () => {
  const code = stripComments(read('src/lib/push.ts'));

  // The declaration itself must not mention any web-only Firebase value.
  const decl = code.match(/export const nativePushConfigured[\s\S]*?;/);
  assert.ok(decl, 'nativePushConfigured is missing');
  assert.match(
    decl[0],
    /isNativeShell\(\)/,
    'nativePushConfigured must be decided by the shell, not by build-time env'
  );
  for (const webOnly of [
    'VITE_FIREBASE_PROJECT_ID',
    'VITE_FIREBASE_MESSAGING_SENDER_ID',
    'VITE_FIREBASE_APP_ID',
    'firebaseConfig',
  ]) {
    assert.doesNotMatch(
      decl[0],
      new RegExp(webOnly),
      `nativePushConfigured must not depend on ${webOnly}: that is web-SDK config, and the android release never passes it`
    );
  }
  assert.match(
    decl[0],
    /=\s*\(\s*\)\s*(:\s*\w+\s*)?=>/,
    'nativePushConfigured must be a function so the shell check runs at call time, not at module init'
  );
});

test('the native branch of currentPushState keys off the shell, and the web branch still needs its own config', () => {
  const code = stripComments(read('src/lib/push.ts'));

  // Native: no web config gate at all.
  assert.match(
    code,
    /if \(isNativeShell\(\)\) return nativePushConfigured\(\) \? getNativePushState\(\) : 'not_configured'/,
    'currentPushState must ask nativePushConfigured(), which is the shell'
  );

  // Web: untouched — unsupported, then the web config, then Notification.permission.
  assert.match(code, /if \(!pushSupported\(\)\) return 'unsupported';/);
  assert.match(code, /if \(!pushConfigured\) return 'not_configured';/);
  assert.match(code, /if \(Notification\.permission === 'granted'\) return 'granted';/);

  // And the web `pushConfigured` must still require the web values.
  const web = code.match(/export const pushConfigured[\s\S]*?;/);
  assert.ok(web, 'pushConfigured is missing');
  for (const needed of [
    'firebaseConfig.apiKey',
    'firebaseConfig.projectId',
    'firebaseConfig.messagingSenderId',
    'firebaseConfig.appId',
    'vapidKey',
  ]) {
    assert.match(web[0], new RegExp(needed.replace('.', '\\.')), `web push must still require ${needed}`);
  }
});

test('refreshPushState no longer short-circuits the shell on a web value', () => {
  const code = stripComments(read('src/lib/push.ts'));
  const fn = code.match(/export async function refreshPushState[\s\S]*?\n}/);
  assert.ok(fn, 'refreshPushState is missing');
  assert.doesNotMatch(
    fn[0],
    /VITE_FIREBASE|firebaseConfig\./,
    'refreshPushState must not read the web Firebase config'
  );
  assert.match(fn[0], /nativePermission\(\)/, 'the shell must ask the plugin, not the web config');
});

test('the device-level enable on the shell never answers not_configured', () => {
  const code = stripComments(read('src/lib/push.ts'));
  // Still the function that talks to the plugin; it is just no longer exported,
  // because going through pushEnable is what keeps the preference in step.
  const fn = code.match(/async function enablePushDevice[\s\S]*?\n}/);
  assert.ok(fn, 'enablePush is missing');
  const nativeBranch = fn[0].slice(0, fn[0].indexOf('const state = currentPushState()'));
  assert.doesNotMatch(
    nativeBranch,
    /not_configured/,
    'a shell must never claim push is unconfigured: the old reason told students to wait for a campus rollout that did not exist'
  );
  // The shell path checks real capability instead, and reports rather than returning silently.
  assert.match(nativeBranch, /nativePushCapability\(\)/);
  assert.match(nativeBranch, /reportPluginMissing/);
});

test('a missing plugin reports one row and answers a distinct reason', () => {
  const push = stripComments(read('src/lib/push.ts'));
  const cap = push.match(/async function nativePushCapability[\s\S]*?\n}/);
  assert.ok(cap, 'nativePushCapability is missing');
  assert.match(cap[0], /isPluginAvailable\('PushNotifications'\)/, 'must ask the bridge, not an import');
  assert.match(cap[0], /'plugin_missing'/);
  assert.match(cap[0], /'bridge_missing'/);

  const diag = stripComments(read('src/lib/pushDiagnostics.ts'));
  assert.match(diag, /export async function reportPluginMissing/);
  assert.match(diag, /reportPushFailure\('plugin'/, 'the plugin failure needs its own reason');

  // No token may travel in these rows either.
  const pluginFn = diag.match(/export async function reportPluginMissing[\s\S]*?\n}/);
  assert.ok(pluginFn);
  assert.doesNotMatch(pluginFn[0], /token/i);
});

test('the pre-prompt gate consults the shell, not the web Firebase env', () => {
  const code = stripComments(read('src/components/PushPrepGate.tsx'));
  assert.match(
    code,
    /isNativeShell\(\) \? nativePushConfigured\(\) : pushConfiguredForGate\(\)/,
    'the gate must treat the shell as configured and keep the web check for browsers'
  );
  assert.doesNotMatch(
    code,
    /VITE_FIREBASE/,
    'the gate must not read build-time Firebase env directly'
  );
});

test('no native-only module imports the web Firebase config', () => {
  // nativePush.ts talks to the plugin and the device row; it must never reach
  // for firebaseConfig. If it ever needs to, that is a design change worth a
  // deliberate test update rather than a silent regression.
  const native = stripComments(read('src/lib/nativePush.ts'));
  assert.doesNotMatch(native, /firebaseConfig|VITE_FIREBASE/, 'nativePush must stay free of web Firebase config');
});

test('decidePrompt, fed the shipped 1.0.9 values, asks instead of hiding', () => {
  // The exact decision the real APK made. Before the fix, pushConfigured was
  // false because it was derived from empty VITE_FIREBASE_* values, and the
  // policy returned 'not-configured' before it ever looked at the permission.
  const source = read('src/lib/pushPrepPrompt.ts');
  assert.match(source, /if \(!input\.pushConfigured\) return \{ show: false, reason: 'not-configured' \};/);

  // With the shell now reporting configured, the same permission reaches the
  // ask branch. (The behavioural test lives in push_preprompt.test.ts; this
  // pins the ordering that made the flag decisive.)
  assert.match(
    source,
    /if \(input\.permission === 'granted'\)[\s\S]*?if \(input\.state\.dismissals >= MAX_DISMISSALS\)/,
    'the configured check must stay ahead of the permission checks, so the guard keeps its meaning'
  );
});

test('the android release workflow is not expected to supply the web Firebase env', () => {
  // Documentation of the decision: native push needs google-services.json, not
  // these vars. If a future change makes the release workflow pass them, this
  // test should be revisited deliberately rather than by accident.
  const wf = read('.github/workflows/android-apk-release.yml');
  const firebaseVars = wf.match(/VITE_FIREBASE_[A-Z_]+/g) ?? [];
  assert.deepEqual(
    firebaseVars,
    [],
    'the release must not be made to pass web-Firebase values: native push reads google-services.json'
  );
  // The APK's native config really is present at build time.
  assert.match(wf, /google-services\.json/, 'the release must write the android google-services.json');
  assert.match(wf, /GOOGLE_SERVICES_JSON/, 'the release must take it from the secret');
});
