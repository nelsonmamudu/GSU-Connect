import React from 'react';

/**
 * Shared reload guard for failed lazy chunks.
 *
 * After a deploy, a phone still holding yesterday's HTML asks Vite for a chunk
 * the new build deleted. `vite:preloadError` (see main.tsx) fires instead of
 * failing silently. Exactly one reload is spent per stale page so the fresh HTML
 * can be picked up — never a reload loop.
 *
 * Two failure paths share this flag so they can never reload twice:
 *   - main.tsx's `vite:preloadError` listener (Vite's dependency preloads), and
 *   - the `lazyChunk` wrapper below around every React.lazy import.
 *
 * First failure: spend the guard, reload once, and keep the loading screen up
 * (the Suspense fallback) by never settling the import — nothing is thrown.
 * Second failure: the reload did not help, so the error is surfaced to
 * AppErrorBoundary instead of looping.
 */
export const CHUNK_RELOAD_KEY = 'gsu:chunk-reload';

interface GuardStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface ChunkRecoveryEnv {
  /** sessionStorage-like store for the shared guard; null when storage is unusable. */
  storage: GuardStorage | null;
  /** Performs the one guarded reload. */
  reload: () => void;
  /** Value of the guard flag when this page started. */
  guardAtStartup: string | null;
  /** When false, never reload: an offline reload lands on a blank browser page. */
  isOnline?: () => boolean;
}

export type ChunkFailureAction = 'wait' | 'reload' | 'throw';

/**
 * The first/second-failure policy as data:
 *
 *   - `wait`: a reload is already on its way (this wrapper or main.tsx spent
 *     the guard after this page loaded) — hold the loading screen.
 *   - `reload`: first failure — spend the guard and reload once.
 *   - `throw`: second failure (the guard was already spent when this page
 *     started, so the reload did not fix it) or storage is unusable, which
 *     makes an unguarded reload a loop risk — surface the error instead.
 */
export function chunkFailureAction(state: {
  guardNow: string | null | 'unavailable';
  guardAtStartup: string | null;
  reloadSpent: boolean;
}): ChunkFailureAction {
  if (state.reloadSpent) return 'wait';
  if (state.guardNow === 'unavailable') return 'throw';
  if (state.guardNow === '1') return state.guardAtStartup === '1' ? 'throw' : 'wait';
  return 'reload';
}

function readGuard(storage: GuardStorage | null): string | null | 'unavailable' {
  if (!storage) return 'unavailable';
  try {
    return storage.getItem(CHUNK_RELOAD_KEY);
  } catch {
    return 'unavailable';
  }
}

/** Builds the failure handler for one page: at most one reload per page load. */
export function createChunkRecoverer(
  env: ChunkRecoveryEnv,
): (error: unknown) => Promise<never> {
  let reloadSpent = false;
  return (error: unknown) => {
    // Reloading while offline replaces the app shell with the browser's
    // connection error page (a blank screen in the installed app). Surface the
    // error instead so the app can keep its state and offer a retry.
    if (env.isOnline?.() === false) return Promise.reject(error);
    const action = chunkFailureAction({
      guardNow: readGuard(env.storage),
      guardAtStartup: env.guardAtStartup,
      reloadSpent,
    });
    if (action === 'throw') return Promise.reject(error);
    if (action === 'reload') {
      reloadSpent = true;
      try {
        env.storage?.setItem(CHUNK_RELOAD_KEY, '1');
      } catch {
        // Storage broke mid-flight: without the guard a reload could loop
        // forever, so surface the error instead.
        return Promise.reject(error);
      }
      try {
        env.reload();
      } catch {
        // Even if the navigation call fails, stay on the loading screen below.
      }
    }
    // Keep the loading screen (the Suspense fallback) up until the reload
    // replaces the page: this promise deliberately never settles.
    return new Promise<never>(() => {});
  };
}

/**
 * Runs one lazy import with recovery. An import cancelled by
 * `vite:preloadError` + `preventDefault()` resolves to `undefined` instead of
 * rejecting; an undefined module or missing default export is treated as a
 * chunk failure, never passed on to React.
 */
export async function chunkLoad<T>(
  load: () => Promise<{ default: T }>,
  recover: (error: unknown) => Promise<never>,
): Promise<{ default: T }> {
  try {
    const mod = await load();
    if (!mod || mod.default === undefined) {
      throw new Error('GSU Connect: a lazy chunk resolved without a component.');
    }
    return mod;
  } catch (error) {
    return recover(error);
  }
}

function browserStorage(): GuardStorage | null {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

function guardAtStartup(): string | null {
  try {
    return window.sessionStorage.getItem(CHUNK_RELOAD_KEY);
  } catch {
    return null;
  }
}

const recoverChunk = createChunkRecoverer({
  storage: browserStorage(),
  reload: () => window.location.reload(),
  guardAtStartup: guardAtStartup(),
  isOnline: () => (typeof navigator === 'undefined' ? true : navigator.onLine),
});

interface RetryableChunk {
  /** Re-requests the import if this chunk is in the failed state. */
  retryFailed: () => boolean;
}

const retryables = new Set<RetryableChunk>();

/**
 * Re-requests every lazy import that failed on this page. The error boundary's
 * Retry button and browser Back both call this, so a chunk that is reachable
 * again mounts in place without a full page reload.
 */
export function retryFailedChunks(): boolean {
  let retried = false;
  for (const entry of retryables) {
    if (entry.retryFailed()) retried = true;
  }
  return retried;
}

/**
 * Drop-in replacement for `React.lazy(() => import(...))` that recovers from
 * deleted/failed chunks instead of crashing (F02), and can retry a failed
 * import in place. React.lazy caches a rejected import forever, so a Retry
 * button needs this wrapper to re-request the chunk.
 */
export function lazyChunk<T extends React.ComponentType<any>>(
  load: () => Promise<{ default: T }>,
): React.LazyExoticComponent<T> {
  let status: 'idle' | 'pending' | 'ready' | 'failed' = 'idle';
  let pending: Promise<void> | null = null;
  let Component: T | null = null;
  let failure: unknown = null;

  const start = (retry: boolean) => {
    if (status === 'pending') return;
    status = 'pending';
    let request: Promise<{ default: T }>;
    try {
      // A retry is an explicit user action (or a Back navigation): try the
      // network again directly instead of spending the reload guard a second
      // time. The guarded policy stays for the first automatic attempt.
      request = retry ? load() : chunkLoad(load, recoverChunk);
    } catch (error) {
      failure = error;
      status = 'failed';
      return;
    }
    pending = request.then(
      (mod) => {
        if (!mod || mod.default === undefined) {
          failure = new Error('GSU Connect: a lazy chunk resolved without a component.');
          status = 'failed';
          return;
        }
        Component = mod.default;
        status = 'ready';
      },
      (error) => {
        failure = error;
        status = 'failed';
      },
    );
  };

  retryables.add({
    retryFailed: () => {
      if (status !== 'failed') return false;
      start(true);
      return true;
    },
  });

  const Lazy = (props: Record<string, unknown>) => {
    if (status === 'idle') start(false);
    if (status === 'ready' && Component) return React.createElement(Component, props);
    if (status === 'failed') throw failure;
    throw pending ?? new Promise<void>(() => {});
  };

  return Lazy as unknown as React.LazyExoticComponent<T>;
}
