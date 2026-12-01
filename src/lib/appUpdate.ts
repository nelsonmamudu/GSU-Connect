// "A new version is ready."
//
// The web build and the installed app both run a bundle that is replaced on the
// server, so a stale copy can sit open for days — the exact state that produced
// the blank screen this project has already been bitten by. This compares the
// release the bundle was built from with the one the server publishes at
// `/version.json` and offers a reload when they differ.
//
// It is deliberately quiet: one cheap request on first paint, then again when
// the app returns to the foreground (not on a timer that burns mobile data), and
// no request at all while offline.
import { useCallback, useEffect, useState } from 'react';
import { RELEASE } from './crash';

const VERSION_URL = '/version.json';
const MIN_CHECK_MS = 5 * 60 * 1000;

let lastChecked = 0;

async function fetchPublishedRelease(): Promise<string | null> {
  try {
    const response = await fetch(`${VERSION_URL}?t=${Date.now()}`, { cache: 'no-store' });
    if (!response.ok) return null;
    const payload = (await response.json()) as { release?: unknown };
    return typeof payload.release === 'string' && payload.release ? payload.release : null;
  } catch {
    return null;
  }
}

export function useAppUpdate(): { updateReady: boolean; reload: () => void; dismiss: () => void } {
  const [updateReady, setUpdateReady] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  const check = useCallback(
    async (force = false) => {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      if (!force && Date.now() - lastChecked < MIN_CHECK_MS) return;
      lastChecked = Date.now();
      const published = await fetchPublishedRelease();
      if (published && published !== RELEASE) setUpdateReady(true);
    },
    []
  );

  useEffect(() => {
    void check();
    const onVisible = () => {
      if (document.visibilityState === 'visible') void check();
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('online', onVisible);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('online', onVisible);
    };
  }, [check]);

  const reload = useCallback(() => {
    window.location.reload();
  }, []);

  return { updateReady: updateReady && !dismissed, reload, dismiss: () => setDismissed(true) };
}
