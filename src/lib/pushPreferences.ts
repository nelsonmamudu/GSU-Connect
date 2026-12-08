/**
 * The push preference, and who is allowed to change it.
 *
 * Two separate facts decide whether this phone receives push, and 1.0.10 let
 * them drift apart:
 *
 *   - **The device row** (`push_devices.enabled`) — is this install registered?
 *     Written by register_push_device() / disable_push_device().
 *   - **The preference** (`notification_preferences.push_enabled`) — does the
 *     student want push at all? Written only by set_notification_preferences().
 *
 * Nothing on the server makes the first depend on the second, so a disable that
 * clears the row leaves the preference alone, and an enable that writes the row
 * leaves the preference alone. The observed result on a real 1.0.10 phone: push
 * switched off in Settings (preference false), then the "Stay in the loop"
 * sheet accepted and Android's dialog granted — the device registered, but the
 * Settings toggle still read OFF until it was flipped by hand.
 *
 * The fix is that every *user-initiated* enable or disable moves both facts
 * together, in `pushEnable` / `pushDisable` in `push.ts`. The automatic re-sync
 * (`syncExistingPushToken`, run after sign-in and on every foreground) is not
 * user-initiated and must never write the preference: a student who turned push
 * off meant it, and a background refresh is not consent.
 *
 * This module is pure so the rules can be pinned in Node without Supabase, the
 * Capacitor plugin, or a browser.
 */

/** Why a re-sync decided to do nothing. */
export type SyncSkipReason = 'preference-off' | 'not-configured';

export type SyncDecision =
  | { run: true }
  /** `off` means the student opted out; `unknown` means we could not ask. */
  | { run: false; reason: SyncSkipReason; preference: 'off' | 'unknown' };

export interface SyncInputs {
  /**
   * `true` / `false` from the preferences row, or `null` when it could not be
   * read (signed out, offline, RPC failed).
   */
  pushEnabled: boolean | null;
  /** Native push is available here at all (shell, or browser with its config). */
  pushConfigured: boolean;
}

/**
 * Should the automatic re-sync register this device?
 *
 * Refuses when the student turned push off. A *null* preference is treated as
 * unknown, not as off: the session-backed fetch can fail on a cold offline
 * start, and refusing then would silently stop push for a student who never
 * touched the toggle. The row-level `enabled` flag already stops delivery
 * server-side, so guessing "on" here costs nothing.
 */
export function decideSync(input: SyncInputs): SyncDecision {
  if (!input.pushConfigured) return { run: false, reason: 'not-configured', preference: 'unknown' };
  if (input.pushEnabled === false) return { run: false, reason: 'preference-off', preference: 'off' };
  // Permission is deliberately not decided here. The native path must re-read
  // it live inside syncNativePushToken — the cached value is stale exactly when
  // it matters, on the resume that follows the student granting in Android
  // Settings — and the web path keeps its own synchronous check.
  return { run: true };
}

/**
 * What the preference must become after a user-initiated enable succeeded.
 *
 * Always `true`: the student just pressed Turn on and granted the dialog, which
 * is a stronger statement of intent than a toggle they set months ago.
 */
export function preferenceAfterEnable(): { pushEnabled: true } {
  return { pushEnabled: true };
}

/** And after a user-initiated disable: always false, on both platforms. */
export function preferenceAfterDisable(): { pushEnabled: false } {
  return { pushEnabled: false };
}

/**
 * Did a user-initiated action change consent?
 *
 * Used to decide whether a preference write is worth a round-trip. Writing the
 * same value back is harmless but pointless, and on a metered connection the
 * request is not free.
 */
export function preferenceNeedsWrite(current: boolean | null, next: boolean): boolean {
  return current !== next;
}
