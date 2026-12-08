/**
 * Push failures, reported to `client_errors`.
 *
 * The 1.0.8 report was undiagnosable for one reason: every exit in the push
 * path was a bare `return` or an empty `catch`. A phone could sit for eight
 * minutes with no `push_devices` row and no error anywhere, because the code
 * had decided it was not going to register and told nobody.
 *
 * Three things are reported, each with its own prefix so the cause is readable
 * straight off the row:
 *
 *   push:gate       permission was not granted (state + Android API level)
 *   push:token      the 15 s token wait failed (timeout / registrationError / register)
 *   push:rpc        register_push_device threw (message + SQLSTATE)
 *   push:downgrade  this install had push, and the OS now reports it cannot
 *   push:plugin     the APK has no native push plugin, or no Capacitor bridge
 *   push:fcm        the plugin is present but FCM/registration is unavailable
 *
 * Rules this module keeps:
 *
 *   - **No tokens, ever.** Not the FCM token, not the session token. The FCM
 *     token is a bearer-ish credential for that device's topic, and `client_
 *     errors` is readable by every admin, so it must never travel. Only the
 *     error's `message` and `code` leave the phone.
 *   - **Once per reason per launch.** A resume re-sync that fails every 60
 *     seconds must not turn into 480 rows an hour on a metered connection.
 *     The launch guard is module state, so a cold start reports fresh.
 *   - **Never throws, never blocks.** Reporting is best-effort: a failed report
 *     must not become a failed registration, and the caller never awaits it.
 */
import { reportDiagnostic } from './crash';

/** `kind` written to `client_errors` for all three. */
export const PUSH_DIAGNOSTIC_KIND = 'push';

/** The failure families, one row each per launch. */
export type PushDiagnosticReason = 'gate' | 'token' | 'rpc' | 'downgrade' | 'plugin' | 'fcm';

/** Why the token wait ended without a token. */
export type TokenFailure = 'timeout' | 'registrationError' | 'register';

/**
 * Android API level, or null where it cannot be known.
 *
 * Reported because `POST_NOTIFICATIONS` only exists from API 33: on a 32-or-
 * lower phone a "permission denied" row means something entirely different from
 * the same row on a 33+ phone, and the two cannot be told apart without it.
 *
 * `navigator.userAgent` in the WebView carries `; Android 13;` (the *release*,
 * not the API level), so that is a fallback only. The exact integer comes from
 * the `AppUpdater` plugin, which answers `Build.VERSION.SDK_INT`; it is asked
 * once and cached, and a failure is silently `null` rather than a fake number.
 */
let apiLevelCache: number | null | undefined;

export async function androidApiLevel(): Promise<number | null> {
  if (apiLevelCache !== undefined) return apiLevelCache;
  const bridge = (globalThis as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  if (typeof bridge?.isNativePlatform !== 'function' || !bridge.isNativePlatform()) {
    apiLevelCache = null;
    return null;
  }
  try {
    const { Capacitor, registerPlugin } = await import('@capacitor/core');
    if (!Capacitor.isPluginAvailable('AppUpdater')) {
      apiLevelCache = null;
      return null;
    }
    const updater = registerPlugin<{ apiLevel: () => Promise<{ sdkInt: number }> }>('AppUpdater');
    const result = await updater.apiLevel();
    apiLevelCache = typeof result?.sdkInt === 'number' && result.sdkInt > 0 ? result.sdkInt : null;
  } catch {
    // A missing method (an older APK) or a broken bridge: report without it.
    apiLevelCache = null;
  }
  return apiLevelCache;
}

/** Resets the once-per-launch guard and the API cache. Tests only. */
export function resetPushDiagnosticsForTests(): void {
  reported.clear();
  apiLevelCache = undefined;
}

const reported = new Set<PushDiagnosticReason>();

/** True when this reason has already been reported this launch. */
export const hasReported = (reason: PushDiagnosticReason): boolean => reported.has(reason);

/**
 * Sends one row, at most once per reason per launch.
 *
 * Returns `true` when this call actually reported, so a test can assert the
 * guard rather than reaching into module state.
 */
export function reportPushFailure(reason: PushDiagnosticReason, detail: string): boolean {
  if (reported.has(reason)) return false;
  reported.add(reason);
  // `reportDiagnostic`, not `reportCrash`: the crash reporter stops after eight
  // reports a session, and a push failure must not be silenced by eight
  // unrelated crashes that happened earlier in the same session.
  reportDiagnostic(PUSH_DIAGNOSTIC_KIND, `push:${reason} ${detail}`);
  return true;
}

/**
 * `push:downgrade from=granted to=default api=34` — this install had an enabled
 * device and now cannot receive.
 *
 * Distinct from `push:gate`, which fires on every launch where permission is
 * not granted, including a phone that never granted in the first place. This
 * one only fires on the transition, which is the signal that an update changed
 * what the OS reports. That is precisely what 1.0.9 did on Android: 1.0.8
 * declared no POST_NOTIFICATIONS, so Capacitor reported GRANTED from the
 * manifest alone; 1.0.9 declared it, the runtime permission was genuinely not
 * granted, and every phone that updated fell to `default` — while still
 * holding a token row from before.
 */
export async function reportPermissionDowngrade(now: string): Promise<void> {
  if (reported.has('downgrade')) return;
  const api = await androidApiLevel();
  reportPushFailure('downgrade', `from=granted to=${now} api=${api === null ? '?' : api}`);
}

/**
 * `push:plugin state=plugin_missing api=34` — native push cannot run here.
 *
 * Distinct from `not_configured` on purpose. The web config being absent is a
 * build-time fact about a *browser* bundle; a shell with no push plugin is a
 * broken APK. Reporting them as the same thing is what let the 1.0.9 release
 * pass "not set up for this campus" to a student whose device row the server
 * had already disabled.
 */
export async function reportPluginMissing(state: string): Promise<void> {
  if (reported.has('plugin')) return;
  const api = await androidApiLevel();
  reportPushFailure('plugin', `state=${state} api=${api === null ? '?' : api}`);
}

/** `push:fcm reason=<why> api=?` — the plugin is there, FCM is not delivering. */
export async function reportFcmUnavailable(detail: string): Promise<void> {
  if (reported.has('fcm')) return;
  const api = await androidApiLevel();
  reportPushFailure('fcm', `reason=${detail} api=${api === null ? '?' : api}`);
}

/** `push:gate permission=default api=?` — the permission gate refused. */
export async function reportGateFailure(permission: string): Promise<void> {
  if (reported.has('gate')) return;
  const api = await androidApiLevel();
  reportPushFailure('gate', `permission=${permission} api=${api === null ? '?' : api}`);
}

/** `push:token reason=timeout waited=15000ms` — the token never arrived. */
export function reportTokenFailure(failure: TokenFailure, waitedMs: number): void {
  reportPushFailure('token', `reason=${failure} waited=${waitedMs}ms`);
}

/**
 * `push:rpc code=42501 message=Sign in to enable push`
 *
 * `code` is the PostgREST/Postgres SQLSTATE (`42501` permission denied, `23514`
 * check violation, `PGRST301` expired JWT): the single most useful column for
 * telling "no session" from "table rejected the row". The message is trimmed to
 * 160 characters here, before the endpoint's 300-character cut, so the prefix
 * carrying the reason is never what gets truncated.
 */
export function reportRpcFailure(error: unknown): void {
  const code =
    (error as { code?: unknown } | null)?.code !== undefined
      ? String((error as { code?: unknown }).code)
      : '?';
  // PostgREST rejections are plain objects (`{ message, code, details, hint }`),
  // not Error instances, so a `message` property must be read directly.
  const message =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
        ? error
        : typeof (error as { message?: unknown } | null)?.message === 'string'
          ? String((error as { message: string }).message)
          : '';
  const trimmed = message.replace(/\s+/g, ' ').trim().slice(0, 160);
  // A token can appear in a driver message (a truncated URL, a malformed JWT).
  // Strip anything long and base64/hex-shaped before it leaves the phone.
  const safe = trimmed.replace(/[A-Za-z0-9_-]{40,}/g, '[redacted]');
  reportPushFailure('rpc', `code=${code} message=${safe || '(no message)'}`);
}
