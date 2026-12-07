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
import { PUSH_TEARDOWN_PENDING_KEY, PUSH_TOKEN_KEY, setNativePushState } from './pushState';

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
}

function clearToken(): void {
  try {
    window.localStorage.removeItem(PUSH_TOKEN_KEY);
  } catch {
    // Nothing to clear.
  }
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
async function registerAndWait(push: Awaited<ReturnType<typeof plugin>>['push']): Promise<string | null> {
  return new Promise<string | null>((resolve) => {
    let settled = false;
    const handles: Array<{ remove: () => Promise<void> }> = [];

    const finish = (token: string | null) => {
      if (settled) return;
      settled = true;
      globalThis.clearTimeout(timer);
      for (const handle of handles) void handle.remove().catch(() => undefined);
      resolve(token);
    };

    const timer = globalThis.setTimeout(() => finish(null), TOKEN_WAIT_MS);

    void push
      .addListener('registration', (event) => finish(event.value))
      .then((handle) => handles.push(handle))
      .catch(() => finish(null));
    void push
      .addListener('registrationError', () => finish(null))
      .then((handle) => handles.push(handle))
      .catch(() => finish(null));

    void push.register().catch(() => finish(null));
  });
}

/** Permission first, then a token, then the same device row web push writes. */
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
    if (state !== 'granted') return { ok: false, reason: state };

    const token = await registerAndWait(push);
    if (!token) return { ok: false, reason: 'failed' };
    await registerPushDevice(token, 'android');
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
  if ((await nativePermission()) !== 'granted') return;
  try {
    const { push } = await plugin();
    const token = await registerAndWait(push);
    if (!token) return;
    await registerPushDevice(token, 'android');
    saveToken(token);
  } catch {
    // Push is best effort; the in-app centre still works.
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
