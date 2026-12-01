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

export type PushState = 'unsupported' | 'not_configured' | 'default' | 'granted' | 'denied';

export function currentPushState(): PushState {
  if (!pushSupported()) return 'unsupported';
  if (!pushConfigured) return 'not_configured';
  if (Notification.permission === 'granted') return 'granted';
  if (Notification.permission === 'denied') return 'denied';
  return 'default';
}

const TOKEN_KEY = 'gsu:push-token';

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

/** Ask for permission and register the device. Safe to call only from a click. */
export async function enablePush(): Promise<{ ok: boolean; reason?: PushState | 'failed' }> {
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
    window.localStorage.setItem(TOKEN_KEY, token);
    return { ok: true };
  } catch {
    return { ok: false, reason: 'failed' };
  }
}

/** Stop this browser receiving push. The inbox keeps filling up either way. */
export async function disablePush(): Promise<void> {
  const stored = window.localStorage.getItem(TOKEN_KEY);
  if (stored) {
    try {
      await disablePushDevice(stored);
    } catch {
      // A token the server has already pruned is not worth an error.
    }
    window.localStorage.removeItem(TOKEN_KEY);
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
    window.localStorage.setItem(TOKEN_KEY, token);
  } catch {
    // Push is best effort; the in-app centre still works.
  }
}
