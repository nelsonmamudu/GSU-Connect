/**
 * The little that the web push path and the installed-app path must agree on.
 *
 * Kept apart from both so `push.ts` can stay browser-only and the Capacitor
 * plugin can stay in a chunk that a browser never downloads.
 */
export type PushState = 'unsupported' | 'not_configured' | 'default' | 'granted' | 'denied';

/** One place for the stored token, whichever platform minted it. */
export const PUSH_TOKEN_KEY = 'gsu:push-token';

// Android has no synchronous permission call, so the plugin's last answer is
// cached here and read by `currentPushState()`.
let nativeState: PushState = 'default';

export const getNativePushState = (): PushState => nativeState;

export const setNativePushState = (state: PushState): void => {
  nativeState = state;
};

// Sign-out teardown ------------------------------------------------------------
//
// A signed-out device must stop receiving the previous account's pushes. The
// orchestration lives here, free of Supabase and Capacitor imports, so both
// platforms run the same steps and tests can run them in Node.

/** Set while a teardown has not fully finished; retried at the next launch. */
export const PUSH_TEARDOWN_PENDING_KEY = 'gsu:push-teardown-pending';

/** Sign-out waits this long for push teardown, then carries on regardless. */
export const PUSH_TEARDOWN_TIMEOUT_MS = 3000;

export interface PushTeardownSteps {
  /** Turn this token's row off. Needs the session, so only before sign-out. */
  disableOnServer?: (token: string) => Promise<void>;
  /** Delete this device's FCM token. Needs the network, not a session. */
  deleteFirebaseToken: () => Promise<void>;
  /** Android: remove the previous account's notifications from the tray. */
  clearDelivered?: () => Promise<void>;
}

function storageGet(key: string): string | null {
  try {
    return globalThis.localStorage?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

function storageSet(key: string, value: string | null): void {
  try {
    if (value === null) globalThis.localStorage?.removeItem(key);
    else globalThis.localStorage?.setItem(key, value);
  } catch {
    // Storage unavailable; nothing more can be done here.
  }
}

export const isPushTeardownPending = (): boolean => storageGet(PUSH_TEARDOWN_PENDING_KEY) !== null;

/**
 * Runs the teardown steps. Resolves `true` only when every step it attempted
 * succeeded, and never rejects. The pending flag is set before any work starts
 * and cleared only on full success, so a failure, a timeout or the app being
 * killed half-way all leave it set for the retry at the next launch.
 */
export async function runPushTeardown(
  steps: PushTeardownSteps,
  options: { withServer: boolean }
): Promise<boolean> {
  const stored = storageGet(PUSH_TOKEN_KEY);
  const wasPending = isPushTeardownPending();
  // No token and nothing owed: this device never registered, so there is no
  // FCM token to delete (and no reason to touch Firebase at all).
  const hasFirebaseWork = stored !== null || wasPending;
  if (!hasFirebaseWork && !steps.clearDelivered) return true;

  storageSet(PUSH_TEARDOWN_PENDING_KEY, '1');
  // Cleared first, so even a stalled teardown never leaves the token behind.
  storageSet(PUSH_TOKEN_KEY, null);

  let ok = true;
  const attempt = async (step: () => Promise<void>) => {
    try {
      await step();
    } catch {
      ok = false;
    }
  };
  if (options.withServer && stored && steps.disableOnServer) {
    const disable = steps.disableOnServer;
    await attempt(() => disable(stored));
  }
  if (hasFirebaseWork) await attempt(steps.deleteFirebaseToken);
  if (steps.clearDelivered) await attempt(steps.clearDelivered);
  if (ok) storageSet(PUSH_TEARDOWN_PENDING_KEY, null);
  return ok;
}

// Entry points ----------------------------------------------------------------
//
// The auth code imports these, not push.ts: push.ts (and the Supabase helpers it
// pulls in) stays out of the first-load bundle and is loaded only when there is
// something to tear down. The load happens inside the deadline, so a slow or
// failed chunk can never hold up a sign-out.

/** Builds the steps for this platform; push.ts supplies them. */
export type PushTeardownLoader = (withServer: boolean) => Promise<PushTeardownSteps>;

const loadPushSteps: PushTeardownLoader = async (withServer) =>
  (await import('./push')).pushTeardownSteps(withServer);

/** Only an explicit `false` counts: `onLine === true` does not prove a connection. */
const isOffline = (): boolean =>
  (globalThis as { navigator?: { onLine?: boolean } }).navigator?.onLine === false;

const inNativeShell = (): boolean =>
  Boolean(
    (globalThis as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.()
  );

async function teardownWith(load: PushTeardownLoader, withServer: boolean): Promise<boolean> {
  const owed = storageGet(PUSH_TOKEN_KEY) !== null || isPushTeardownPending();
  // Nothing registered and no tray to clear: no chunk to load, nothing to do.
  if (!owed && !inNativeShell()) return true;
  // Set before the load, so a chunk that never arrives still leaves a retry.
  if (owed) storageSet(PUSH_TEARDOWN_PENDING_KEY, '1');
  let steps: PushTeardownSteps;
  try {
    steps = await load(withServer);
  } catch {
    storageSet(PUSH_TOKEN_KEY, null);
    return false;
  }
  return runPushTeardown(steps, { withServer });
}

function withDeadline(work: Promise<boolean>, timeoutMs: number): Promise<boolean> {
  return new Promise<boolean>((resolve) => {
    const timer = globalThis.setTimeout(() => resolve(false), timeoutMs);
    void work.then(
      (ok) => {
        globalThis.clearTimeout(timer);
        resolve(ok);
      },
      () => {
        globalThis.clearTimeout(timer);
        resolve(false);
      }
    );
  });
}

/**
 * Run before `auth.signOut`, while the session can still turn this device's
 * row off. Resolves within `timeoutMs` (about 3 s) and never throws: sign-out
 * must not wait on, or fail because of, push. At the deadline the steps keep
 * running in the background; anything unfinished leaves the pending flag.
 */
export function teardownPushForSignOut(
  load: PushTeardownLoader = loadPushSteps,
  timeoutMs: number = PUSH_TEARDOWN_TIMEOUT_MS
): Promise<boolean> {
  return withDeadline(teardownWith(load, true), timeoutMs);
}

/**
 * The local half only (no session needed): for a session that already ended
 * elsewhere (revoked, expired, signed out in another tab).
 */
export function startLocalPushTeardown(load: PushTeardownLoader = loadPushSteps): void {
  void teardownWith(load, false).catch(() => false);
}

let pendingRetry: Promise<boolean> | null = null;

/** The startup retry while it runs, so a token sync can wait for it. */
export const pushTeardownRetry = (): Promise<boolean> | null => pendingRetry;

/**
 * Called once at startup. Finishes a teardown an offline or interrupted
 * sign-out left behind: deletes the FCM token so the old row goes dead, and
 * clears the tray on Android. Needs no session; a no-op when nothing is owed.
 */
export function retryPendingPushTeardown(load: PushTeardownLoader = loadPushSteps): Promise<boolean> {
  if (!isPushTeardownPending()) return Promise.resolve(true);
  // Offline: Android's unregister() resolves before FCM is reached, so a retry
  // now could clear the flag without deleting anything. Leave it for a later launch.
  if (isOffline()) return Promise.resolve(false);
  pendingRetry = teardownWith(load, false).catch(() => false);
  return pendingRetry;
}
