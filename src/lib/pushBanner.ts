/**
 * The “Notifications are off” banner on Home (design 67).
 *
 * The design puts it there, not on a screen of its own: after a refusal the
 * phone can never ask again, so the only useful thing left is the exact path
 * back. It is shown only while notifications are actually off, at most once a
 * week on this phone, and any tap that takes the person to Settings or says
 * “Maybe later” puts it away for seven days.
 */

const SNOOZE_KEY = 'gsu:push-banner-snoozed';
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
/** Long enough to be seen, short enough not to nag on every open. */
const MIN_GAP_MS = WEEK_MS;

function storage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

/** Hide the banner for a week. */
export function snoozePushBanner(now = Date.now()): void {
  try {
    storage()?.setItem(SNOOZE_KEY, String(now));
  } catch {
    /* private mode: it simply shows again next open */
  }
}

/** Was the banner dismissed inside the last seven days? */
export function pushBannerSnoozed(now = Date.now()): boolean {
  try {
    const raw = storage()?.getItem(SNOOZE_KEY);
    const at = raw ? Number(raw) : 0;
    return Number.isFinite(at) && at > 0 && now - at < MIN_GAP_MS;
  } catch {
    return false;
  }
}

/** The banner is for a phone that has said no, and not while it is snoozed. */
export function shouldShowPushBanner(permission: string, now = Date.now()): boolean {
  return permission === 'denied' && !pushBannerSnoozed(now);
}

/** The exact path the phone uses, worded per platform. */
export function pushSettingsPath(): string {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  if (/Android/i.test(ua)) return 'Settings › Apps › GSU Connect › Notifications';
  return 'Settings › GSU Connect › Notifications › Allow Notifications';
}
