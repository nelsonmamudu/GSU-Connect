/**
 * Re-syncing the push token when the app comes back to the foreground.
 *
 * Why this exists: `syncExistingPushToken()` ran exactly once, when the bell
 * first mounted (NotificationCentre.tsx:73–75). A student who left the app for
 * Android Settings, switched notifications on, and came back got no re-check at
 * all — the permission had changed, but nothing looked at it again. The row
 * only appeared on the next cold start, if ever.
 *
 * So: on every foreground, re-run the sync. Two rules keep that from becoming a
 * problem of its own.
 *
 *   1. **Signed in only.** A signed-out device must not mint a token, or the
 *       next notification lands in the wrong account's inbox.
 *   2. **Once per 60 s.** Foregrounding is not rare: a student tabbing between
 *      the app and a chat app can produce a resume every few seconds, and each
 *      one would call `checkPermissions()` plus an FCM token round-trip. The
 *      throttle lives here, in a pure function, so the behaviour is pinned by
 *      tests rather than by hope.
 *
 * The throttle is deliberately module state, not storage: it is a
 * "don't hammer the network" guard, and a cold start *should* be allowed to
 * sync immediately.
 */

/** The minimum gap between two foreground syncs. */
export const RESYNC_INTERVAL_MS = 60_000;

export interface ResyncInputs {
  /** A session exists; the sync would write to this account. */
  signedIn: boolean;
  /** Last successful or attempted sync, epoch ms; null when never run. */
  lastSyncAt: number | null;
  now: number;
  /** A sync is already in flight; a second one would race it. */
  inFlight: boolean;
}

export type ResyncDecision = { run: false; reason: string } | { run: true };

/** The whole foreground policy, in one testable place. */
export function decideResync(input: ResyncInputs): ResyncDecision {
  if (!input.signedIn) return { run: false, reason: 'signed-out' };
  if (input.inFlight) return { run: false, reason: 'in-flight' };
  if (input.lastSyncAt !== null && input.now - input.lastSyncAt < RESYNC_INTERVAL_MS) {
    return { run: false, reason: 'throttled' };
  }
  return { run: true };
}

export interface ForegroundSync {
  /** Call when the app returns to the foreground; resolves when the sync ends. */
  onForeground: () => Promise<void>;
  /** True while a sync is running. */
  isInFlight: () => boolean;
  /** Module-level clock, exposed for tests. */
  lastSyncAt: () => number | null;
}

/**
 * Builds the foreground handler.
 *
 * `run` is injected rather than imported so this module stays free of the
 * Capacitor plugin and of Supabase — the real one is `syncExistingPushToken`,
 * and a test can pass a counter.
 *
 * `lastSyncAt` is stamped *before* the work starts, not after: a sync that
 * hangs for 15 s on the token wait would otherwise let a second foreground
 * start another one behind it.
 */
export function createForegroundSync(options: {
  signedIn: () => boolean;
  run: () => Promise<void>;
  now?: () => number;
}): ForegroundSync {
  const now = options.now ?? (() => Date.now());
  let lastSyncAt: number | null = null;
  let inFlight = false;

  const onForeground = async (): Promise<void> => {
    const decision = decideResync({
      signedIn: options.signedIn(),
      lastSyncAt,
      now: now(),
      inFlight,
    });
    if (!decision.run) return;

    lastSyncAt = now();
    inFlight = true;
    try {
      await options.run();
    } catch {
      // The sync itself never throws; if it somehow does, the next foreground
      // is still allowed to try again once the throttle window has passed.
    } finally {
      inFlight = false;
    }
  };

  return {
    onForeground,
    isInFlight: () => inFlight,
    lastSyncAt: () => lastSyncAt,
  };
}
