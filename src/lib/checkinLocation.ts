import type { CheckinLocationState } from '../services/classCheckinService';

/**
 * Location at check-in, and nothing else.
 *
 * The rule is that location is a flag, never a gate. So this module only ever
 * runs when the student taps Check in on a real open session and has said yes to
 * the pre-prompt; it asks once, waits a bounded time, and always resolves. A
 * denial, a device with no GPS, or an answer that never comes is reported as
 * `denied`, `unavailable` or `off`, and the check-in still goes through.
 *
 * Nothing here runs on first open, on Campus, or in the background.
 */

export interface CheckinFix {
  state: CheckinLocationState;
  lat: number | null;
  lng: number | null;
  accuracyM: number | null;
}

export const NO_FIX: CheckinFix = { state: 'off', lat: null, lng: null, accuracyM: null };

const ASKED_KEY = (uid: string) => `gsu_checkin_location_asked_${uid}`;
const DEVICE_KEY = 'gsu_checkin_device';

type StorageLike = Pick<Storage, 'getItem' | 'setItem'> | null | undefined;

function storage(kind: 'local'): StorageLike {
  try {
    return kind === 'local' ? window.localStorage : null;
  } catch {
    return null;
  }
}

/**
 * Has this account already answered the pre-prompt on this device?
 *
 * The pre-prompt is a card the app owns, shown once per account per device so it
 * can explain itself before the system dialog appears. After that the system's
 * own permission state decides, and the card never returns.
 */
export function hasAnsweredLocationPrompt(uid: string, store: StorageLike = storage('local')): boolean {
  try {
    return store?.getItem(ASKED_KEY(uid)) === '1';
  } catch {
    return false;
  }
}

export function rememberLocationPrompt(uid: string, store: StorageLike = storage('local')): void {
  try {
    store?.setItem(ASKED_KEY(uid), '1');
  } catch {
    /* storage is optional: without it the card shows again, and nothing breaks */
  }
}

/**
 * A stable id for this device, kept locally.
 *
 * One record per student per session is the database's rule; this is the second
 * half of it, so the server can log when the same account checks in from a
 * different device — never to refuse, only to record.
 */
export function checkinDeviceId(store: StorageLike = storage('local')): string {
  const fresh = () =>
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `dev-${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
  try {
    const existing = store?.getItem(DEVICE_KEY);
    if (existing) return existing;
    const created = fresh();
    store?.setItem(DEVICE_KEY, created);
    return created;
  } catch {
    return fresh();
  }
}

export interface GeolocationLike {
  getCurrentPosition: (
    success: (position: { coords: { latitude: number; longitude: number; accuracy: number } }) => void,
    failure: (error: { code?: number }) => void,
    options?: { enableHighAccuracy?: boolean; timeout?: number; maximumAge?: number },
  ) => void;
}

/** Map a browser position error onto the states the server records. */
export function locationStateForError(error: { code?: number } | null | undefined): CheckinLocationState {
  // 1 = PERMISSION_DENIED, 2 = POSITION_UNAVAILABLE, 3 = TIMEOUT.
  if (error?.code === 1) return 'denied';
  if (error?.code === 2 || error?.code === 3) return 'unavailable';
  return 'unavailable';
}

/**
 * One position, or a state that says why there is not one.
 *
 * Never rejects: every path resolves to a CheckinFix, because a check-in must
 * never fail for want of a fix.
 */
export function readCheckinLocation(
  geolocation: GeolocationLike | null | undefined = typeof navigator !== 'undefined'
    ? (navigator.geolocation as GeolocationLike | undefined)
    : null,
  timeoutMs = 8000,
): Promise<CheckinFix> {
  if (!geolocation || typeof geolocation.getCurrentPosition !== 'function') {
    return Promise.resolve({ ...NO_FIX, state: 'unavailable' });
  }
  return new Promise<CheckinFix>((resolve) => {
    let settled = false;
    const settle = (fix: CheckinFix) => {
      if (settled) return;
      settled = true;
      resolve(fix);
    };
    const timer = setTimeout(() => settle({ ...NO_FIX, state: 'unavailable' }), timeoutMs);
    geolocation.getCurrentPosition(
      (position) => {
        clearTimeout(timer);
        settle({
          state: 'granted',
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracyM: Number.isFinite(position.coords.accuracy) ? position.coords.accuracy : null,
        });
      },
      (error) => {
        clearTimeout(timer);
        settle({ ...NO_FIX, state: locationStateForError(error) });
      },
      { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 30000 },
    );
  });
}
