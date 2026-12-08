/**
 * Push inside the installed Android app.
 *
 * A WebView has no service worker and no `PushManager`, so the browser path in
 * `push.ts` cannot work there. Instead the Capacitor push plugin talks to the
 * same Firebase project, mints an Android device token, and that token registers
 * as `android` in `push_devices` — the sender and the inbox already treat every
 * platform the same.
 *
 * Everything here is imported dynamically, only after the shell is detected, so
 * a browser never downloads the plugin.
 */
import { disablePushDevice, registerPushDevice } from '../services/notifications';
import {
  markDeviceDisabled,
  markDeviceEnabled,
  PUSH_TEARDOWN_PENDING_KEY,
  PUSH_TOKEN_KEY,
  readDeviceState,
  setNativePushState,
} from './pushState';
import type { TokenFailure } from './pushDiagnostics';

/**
 * The reporter is pulled in on the failure path only.
 *
 * `nativePush` is already a lazy chunk, but a *static* import here would drag
 * pushDiagnostics into that chunk's parse cost on every cold start even when
 * registration succeeds — which is the normal case. Loading it after a failure
 * keeps the success path free of it and costs one dynamic import on a path
 * that has already gone wrong.
 */
async function diagnostics() {
  return import('./pushDiagnostics');
}

type NativePermission = 'default' | 'granted' | 'denied';

/** FCM can be slow on a cold, offline device; a stuck prompt is worse than a retry. */
const TOKEN_WAIT_MS = 15_000;

async function plugin() {
  return { push: (await import('@capacitor/push-notifications')).PushNotifications };
}

function readToken(): string | null {
  try {
    return window.localStorage.getItem(PUSH_TOKEN_KEY);
  } catch {
    return null;
  }
}

function saveToken(token: string): void {
  try {
    window.localStorage.setItem(PUSH_TOKEN_KEY, token);
    // This token now belongs to the signed-in account, so an older teardown is moot.
    window.localStorage.removeItem(PUSH_TEARDOWN_PENDING_KEY);
  } catch {
    // Registration still worked; only the local copy is missing.
  }
  // The server accepted the row: this install has a live, enabled device.
  markDeviceEnabled();
}

function clearToken(): void {
  try {
    window.localStorage.removeItem(PUSH_TOKEN_KEY);
  } catch {
    // Nothing to clear.
  }
  markDeviceDisabled();
}

function toPermission(receive: string): NativePermission {
  if (receive === 'granted') return 'granted';
  if (receive === 'denied') return 'denied';
  return 'default';
}

/** Ask the plugin where permission stands, and remember it for the UI. */
export async function nativePermission(): Promise<NativePermission> {
  try {
    const { push } = await plugin();
    const status = await push.checkPermissions();
    const state = toPermission(status.receive);
    setNativePushState(state);
    return state;
  } catch {
    return 'default';
  }
}

/**
 * `register()` answers through an event, not a return value, so the token is
 * awaited here. The listeners are removed either way: a second call must not
 * leave duplicates behind that would fire with a stale token.
 */
interface TokenResult {
  token: string | null;
  /** Set only when `token` is null, and the reason is worth reporting. */
  failure?: TokenFailure;
}

async function registerAndWait(
  push: Awaited<ReturnType<typeof plugin>>['push']
): Promise<TokenResult> {
  return new Promise<TokenResult>((resolve) => {
    let settled = false;
    const handles: Array<{ remove: () => Promise<void> }> = [];

    const finish = (token: string | null, failure?: TokenFailure) => {
      if (settled) return;
      settled = true;
      globalThis.clearTimeout(timer);
      for (const handle of handles) void handle.remove().catch(() => undefined);
      resolve(failure ? { token, failure } : { token });
    };

    const timer = globalThis.setTimeout(() => finish(null, 'timeout'), TOKEN_WAIT_MS);

    void push
      .addListener('registration', (event) => finish(event.value))
      .then((handle) => handles.push(handle))
      // A listener that will not attach means the plugin is not really there.
      .catch(() => finish(null, 'registrationError'));
    void push
      .addListener('registrationError', () => finish(null, 'registrationError'))
      .then((handle) => handles.push(handle))
      .catch(() => finish(null, 'registrationError'));

    void push.register().catch(() => finish(null, 'register'));
  });
}

/**
 * Permission first, then a token, then the same device row web push writes.
 *
 * The plugin itself being unreachable is *not* "not configured" any more: that
 * word is for a browser bundle with no Firebase env, and on the shell it asked
 * a student to fix a build fault. A missing plugin or a dead FCM path now
 * reports its own row and answers `failed`.
 */
export async function enableNativePush(): Promise<{
  ok: boolean;
  reason?: NativePermission | 'failed';
}> {
  try {
    const { push } = await plugin();
    const current = await push.checkPermissions();
    const status = current.receive === 'granted' ? current : await push.requestPermissions();
    const state = toPermission(status.receive);
    setNativePushState(state);
    if (state !== 'granted') {
      // A student who taps "Turn on" and declines is not an error worth a row;
      // the gate in syncNativePushToken reports the standing state instead.
      return { ok: false, reason: state };
    }

    const { token, failure } = await registerAndWait(push);
    if (!token) {
      if (failure) {
        void diagnostics().then((d) => {
          d.reportTokenFailure(failure, TOKEN_WAIT_MS);
          // A wait that ends without a token is FCM or the network, never the
          // permission (that was checked above). Named separately so the two
          // cannot be confused again in a report.
          void d.reportFcmUnavailable(failure);
        });
      }
      return { ok: false, reason: 'failed' };
    }
    try {
      await registerPushDevice(token, 'android');
    } catch (error) {
      void diagnostics().then((d) => d.reportRpcFailure(error));
      return { ok: false, reason: 'failed' };
    }
    saveToken(token);
    return { ok: true };
  } catch {
    return { ok: false, reason: 'failed' };
  }
}

/** Stop this phone receiving push. The inbox keeps filling up either way. */
export async function disableNativePush(): Promise<void> {
  const stored = readToken();
  if (stored) {
    try {
      await disablePushDevice(stored);
    } catch {
      // A token the server has already pruned is not worth an error.
    }
    clearToken();
  }
  try {
    const { push } = await plugin();
    await push.unregister().catch(() => undefined);
  } catch {
    // The plugin is absent or FCM is unavailable; the database row is already off.
  }
}

/**
 * Sign-out teardown, Android half (see `runPushTeardown` in pushState.ts).
 * `unregister()` turns FCM auto-init off and deletes this phone's token; unlike
 * `disableNativePush` it rejects on failure, so the caller can retry later.
 */
export async function unregisterNativePush(): Promise<void> {
  const { push } = await plugin();
  await push.unregister();
}

/** The previous account's notifications must not stay in the tray. */
export async function clearDeliveredNativePush(): Promise<void> {
  const { push } = await plugin();
  await push.removeAllDeliveredNotifications();
}

/**
 * A reinstall mints a new token, and FCM rotates one now and then. Registering
 * again on every launch of an already-granted device keeps push alive without
 * ever showing a prompt.
 */
export async function syncNativePushToken(): Promise<void> {
  // Reported, not just returned: this was the silent gate behind the 1.0.8
  // report, where eight minutes of a granted phone produced no row and no error.
  const permission = await nativePermission();
  if (permission !== 'granted') {
    void diagnostics()
      .then((d) => d.reportGateFailure(permission))
      .catch(() => undefined);
    // A *downgrade* is a different event from "never granted": this install had
    // an enabled row, and now it cannot receive. Report it once per launch with
    // the API level, and stop claiming the row is enabled — that stale belief is
    // what hid the pre-prompt after the 1.0.8 -> 1.0.9 update.
    if (readDeviceState().enabled) {
      markDeviceDisabled();
      void diagnostics()
        .then((d) => d.reportPermissionDowngrade(permission))
        .catch(() => undefined);
    }
    return;
  }
  try {
    const { push } = await plugin();
    const { token, failure } = await registerAndWait(push);
    if (!token) {
      if (failure) void diagnostics().then((d) => d.reportTokenFailure(failure, TOKEN_WAIT_MS));
      return;
    }
    try {
      await registerPushDevice(token, 'android');
    } catch (error) {
      void diagnostics().then((d) => d.reportRpcFailure(error));
      return;
    }
    saveToken(token);
  } catch {
    // The plugin itself is unreachable (absent AAR, no FCM). Report the shape
    // of the failure without the token: a missing plugin must be visible.
    void diagnostics().then((d) => d.reportTokenFailure('register', TOKEN_WAIT_MS));
  }
}

/**
 * A tapped notification arrives as an intent, not a URL. It is handed to the app
 * as an event carrying the same `?chat=` / `?notice=` link the web path uses, so
 * both platforms open the same screen.
 */
export async function installNativePush(): Promise<void> {
  await nativePermission();
  const { push } = await plugin();

  await push.addListener('pushNotificationActionPerformed', (action) => {
    const data = action.notification?.data as Record<string, unknown> | undefined;
    const link = typeof data?.link === 'string' && data.link ? data.link : null;
    window.dispatchEvent(new CustomEvent<string | null>('gsu:push-open', { detail: link }));
  });
}
