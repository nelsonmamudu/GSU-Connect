/**
 * Web push through Firebase Cloud Messaging.
 *
 * Everything here is optional at build time: with no VITE_FIREBASE_* values the app
 * still runs, and the notification centre still works from the database. Push is an
 * extra delivery, never the only one.
 *
 * The Firebase web config is public by design (it identifies the project, it does not
 * authorise anything); the private service-account key lives only in the push-send
 * edge function's secrets.
 */
import { disablePushDevice, registerPushDevice } from '../services/notifications';
import { isNativeShell } from './platform';
import {
  getNativePushState,
  PUSH_TEARDOWN_PENDING_KEY,
  PUSH_TOKEN_KEY,
  pushTeardownRetry,
} from './pushState';
import type { PushState, PushTeardownSteps } from './pushState';

export type { PushState };

const env = import.meta.env ?? {};

export const firebaseConfig = {
  apiKey: (env.VITE_FIREBASE_API_KEY as string | undefined) ?? '',
  authDomain: (env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined) ?? '',
  projectId: (env.VITE_FIREBASE_PROJECT_ID as string | undefined) ?? '',
  storageBucket: (env.VITE_FIREBASE_STORAGE_BUCKET as string | undefined) ?? '',
  messagingSenderId: (env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined) ?? '',
  appId: (env.VITE_FIREBASE_APP_ID as string | undefined) ?? '',
};

export const vapidKey = (env.VITE_FIREBASE_VAPID_KEY as string | undefined) ?? '';

export const pushConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.projectId &&
    firebaseConfig.messagingSenderId &&
    firebaseConfig.appId &&
    vapidKey
);

export const pushSupported = () =>
  typeof window !== 'undefined' &&
  'serviceWorker' in navigator &&
  'PushManager' in window &&
  'Notification' in window;

/** Why native push cannot run here, when it cannot. */
export type NativePushCapability = 'available' | 'plugin_missing' | 'bridge_missing';

/**
 * Native push needs no web config at all.
 *
 * This used to require `VITE_FIREBASE_PROJECT_ID`, `_MESSAGING_SENDER_ID` and
 * `_APP_ID`. They are build-time values for the *web* SDK, and the Android
 * release workflow never passed them, so every APK shipped with all three
 * empty: `nativePushConfigured` was false, `currentPushState()` said
 * `not_configured`, the Settings toggle answered "not set up for this campus",
 * and `PushPrepGate` hid the sheet — on a build whose native push was in fact
 * fully configured.
 *
 * Native push is not configured by these variables. The Capacitor plugin
 * (`@capacitor/push-notifications`) and `android/app/google-services.json` are
 * the whole configuration, and the `google-services` Gradle plugin applies
 * itself only when that file exists — so the honest answer is "this is the
 * shell", and a genuinely missing plugin or FCM registration is detected where
 * it actually happens, in `enableNativePush()`, which reports it instead of
 * silently returning.
 *
 * Kept as a function (rather than a constant read of `isNativeShell()`) so the
 * shell check is evaluated at call time, not at module-init time.
 */
export const nativePushConfigured = (): boolean => isNativeShell();

export function currentPushState(): PushState {
  // In the WebView the browser push APIs are missing but native push is not, so
  // the answer comes from the plugin's last permission check instead.
  if (isNativeShell()) return nativePushConfigured() ? getNativePushState() : 'not_configured';
  if (!pushSupported()) return 'unsupported';
  if (!pushConfigured) return 'not_configured';
  if (Notification.permission === 'granted') return 'granted';
  if (Notification.permission === 'denied') return 'denied';
  return 'default';
}

/**
 * Re-reads permission on the current platform and returns it as a PushState.
 *
 * `currentPushState()` is synchronous and, inside the app, returns whatever the
 * plugin last reported (pushState.ts keeps that cache because Android has no
 * synchronous permission call). A prompt that decides from a stale cache would
 * ask a granted student to grant again, so the gate calls this first.
 */
export async function refreshPushState(): Promise<PushState> {
  if (isNativeShell()) {
    if (!nativePushConfigured()) return 'not_configured';
    // `nativePermission` stores the answer for `currentPushState()` too.
    const { nativePermission } = await import('./nativePush');
    return nativePermission();
  }
  return currentPushState();
}

/**
 * Opens this app's notification settings on the phone.
 *
 * The web has no per-origin notification settings page; `chrome://settings`
 * is not linkable from a page, so this is a no-op in a browser and the sheet's
 * copy is written to work without it.
 */
export async function nativeSettingsOpener(): Promise<void> {
  if (!isNativeShell()) return;
  const { Capacitor, registerPlugin } = await import('@capacitor/core');
  if (!Capacitor.isPluginAvailable('AppUpdater')) return;
  const updater = registerPlugin<{ openNotificationSettings: () => Promise<void> }>('AppUpdater');
  await updater.openNotificationSettings();
}

async function messagingModule() {
  const [{ initializeApp, getApps, getApp }, messaging] = await Promise.all([
    import('firebase/app'),
    import('firebase/messaging'),
  ]);
  const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  return { api: messaging, fcm: messaging.getMessaging(app) };
}

async function serviceWorkerRegistration(): Promise<ServiceWorkerRegistration> {
  // The config travels in the query string so public/firebase-messaging-sw.js can be
  // a plain static file: no build step has to rewrite it.
  const params = new URLSearchParams({
    apiKey: firebaseConfig.apiKey,
    authDomain: firebaseConfig.authDomain,
    projectId: firebaseConfig.projectId,
    storageBucket: firebaseConfig.storageBucket,
    messagingSenderId: firebaseConfig.messagingSenderId,
    appId: firebaseConfig.appId,
  });
  return navigator.serviceWorker.register(`/firebase-messaging-sw.js?${params.toString()}`, {
    scope: '/',
  });
}

/**
 * Is native push actually usable on this install?
 *
 * Two separate faults, deliberately kept apart because they need different
 * fixes: `plugin_missing` means this APK was built without
 * `@capacitor/push-notifications`, `bridge_missing` means the Capacitor bridge
 * itself is absent (a web build masquerading as a shell, or a broken bridge).
 * Neither is something a student can resolve, so neither is surfaced as
 * "not set up for this campus".
 *
 * The check is `Capacitor.isPluginAvailable('PushNotifications')`, not an
 * import: importing the module would throw on a build without it, and a throw
 * here is indistinguishable from a dead bridge.
 */
async function nativePushCapability(): Promise<NativePushCapability> {
  try {
    const bridge = (globalThis as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
    if (typeof bridge?.isNativePlatform !== 'function' || !bridge.isNativePlatform()) {
      return 'bridge_missing';
    }
    const { Capacitor } = await import('@capacitor/core');
    return Capacitor.isPluginAvailable('PushNotifications') ? 'available' : 'plugin_missing';
  } catch {
    return 'plugin_missing';
  }
}

/** Ask for permission and register the device. Safe to call only from a click. */
export async function enablePush(): Promise<{ ok: boolean; reason?: PushState | 'failed' }> {
  if (isNativeShell()) {
    const capability = await nativePushCapability();
    if (capability !== 'available') {
      // Reported, not merely returned: the whole 1.0.9 report exists because a
      // push path could decline and tell nobody. No token travels either way.
      void import('./pushDiagnostics')
        .then((d) => d.reportPluginMissing(capability))
        .catch(() => undefined);
      return { ok: false, reason: 'failed' };
    }
    const { enableNativePush } = await import('./nativePush');
    return enableNativePush();
  }

  const state = currentPushState();
  if (state === 'unsupported' || state === 'not_configured') return { ok: false, reason: state };

  const permission =
    Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
  if (permission !== 'granted') return { ok: false, reason: permission };

  try {
    const registration = await serviceWorkerRegistration();
    const { api, fcm } = await messagingModule();
    const token = await api.getToken(fcm, {
      vapidKey,
      serviceWorkerRegistration: registration,
    });
    if (!token) return { ok: false, reason: 'failed' };
    await registerPushDevice(token, 'web');
    window.localStorage.setItem(PUSH_TOKEN_KEY, token);
    // This token now belongs to the signed-in account, so an older teardown is moot.
    window.localStorage.removeItem(PUSH_TEARDOWN_PENDING_KEY);
    return { ok: true };
  } catch {
    return { ok: false, reason: 'failed' };
  }
}

/** Stop this browser receiving push. The inbox keeps filling up either way. */
export async function disablePush(): Promise<void> {
  if (isNativeShell()) {
    const { disableNativePush } = await import('./nativePush');
    await disableNativePush();
    return;
  }

  const stored = window.localStorage.getItem(PUSH_TOKEN_KEY);
  if (stored) {
    try {
      await disablePushDevice(stored);
    } catch {
      // A token the server has already pruned is not worth an error.
    }
    window.localStorage.removeItem(PUSH_TOKEN_KEY);
  }
  if (!pushConfigured) return;
  try {
    const { api, fcm } = await messagingModule();
    await api.deleteToken(fcm);
  } catch {
    // Nothing to delete, or messaging is unavailable in this browser.
  }
}

/**
 * Quietly refresh the token for someone who already granted permission, so a
 * returning device keeps receiving after FCM rotates its token.
 */
export async function syncExistingPushToken(): Promise<void> {
  // Never register while the startup retry is still deleting the old token.
  await pushTeardownRetry();
  if (isNativeShell()) {
    const { syncNativePushToken } = await import('./nativePush');
    await syncNativePushToken();
    return;
  }

  if (currentPushState() !== 'granted') return;
  try {
    const registration = await serviceWorkerRegistration();
    const { api, fcm } = await messagingModule();
    const token = await api.getToken(fcm, {
      vapidKey,
      serviceWorkerRegistration: registration,
    });
    if (!token) return;
    await registerPushDevice(token, 'web');
    window.localStorage.setItem(PUSH_TOKEN_KEY, token);
    window.localStorage.removeItem(PUSH_TEARDOWN_PENDING_KEY);
  } catch {
    // Push is best effort; the in-app centre still works.
  }
}

// Sign-out teardown -------------------------------------------------------------

/**
 * Delete this browser's FCM token. `deleteToken` revokes it with FCM (needs the
 * network); the push subscription on the app's own service worker is then
 * dropped as well, which works offline, so the browser refuses delivery even
 * before FCM hears about it.
 */
async function deleteWebPushToken(): Promise<void> {
  if (!pushConfigured || !pushSupported()) return;
  const registration = await navigator.serviceWorker.getRegistration('/').catch(() => undefined);
  let failure: unknown = null;
  try {
    const { api, fcm } = await messagingModule();
    await api.deleteToken(fcm);
  } catch (error) {
    failure = error;
  }
  const subscription = await registration?.pushManager.getSubscription().catch(() => null);
  if (subscription) await subscription.unsubscribe().catch(() => undefined);
  if (failure) throw failure;
}

/**
 * The teardown steps for this platform. Loaded lazily by the entry points in
 * pushState.ts (teardownPushForSignOut, startLocalPushTeardown,
 * retryPendingPushTeardown), which own the ordering, deadline and retry flag.
 */
export async function pushTeardownSteps(withServer: boolean): Promise<PushTeardownSteps> {
  const disableOnServer = withServer ? (token: string) => disablePushDevice(token) : undefined;
  if (isNativeShell()) {
    const { clearDeliveredNativePush, unregisterNativePush } = await import('./nativePush');
    return {
      disableOnServer,
      deleteFirebaseToken: unregisterNativePush,
      clearDelivered: clearDeliveredNativePush,
    };
  }
  return { disableOnServer, deleteFirebaseToken: deleteWebPushToken };
}
