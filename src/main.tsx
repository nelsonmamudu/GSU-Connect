import { createRoot } from 'react-dom/client';
import { Suspense } from 'react';
import App from './App.tsx';
import { AppErrorBoundary } from './components/system/AppErrorBoundary';
// Tokens, solid content surfaces, and budgeted Liquid Glass chrome (via index.css).
import './index.css';
import { handleNativeAuthLink } from './lib/nativeAuthLinks';
import { installCrashReporting } from './lib/crash';
import { retryPendingPushTeardown } from './lib/pushState';

import { syncSystemChrome } from './lib/systemChrome';
import { installGlassPointerHighlight } from './lib/glassInteraction';
import {
  BACK_PRIORITY,
  closeOpenChat,
  dispatchEscape,
  goToHomeTab,
  hasOpenDialog,
  pushBackHandler,
  runBackHandlers,
} from './lib/backButton';

// Back order, from the top: whatever overlay/sheet is on screen, then the open
// conversation, then pushed sub-views, then any non-Pulse tab back to Pulse.
// Only a press on Pulse with nothing open leaves the app.
pushBackHandler(closeOpenChat, BACK_PRIORITY.chat);
pushBackHandler(goToHomeTab, BACK_PRIORITY.home);

// The Capacitor bridge is only useful inside the installed Android app. Import
// it there, after the first paint, so a browser never downloads it at all.
const NATIVE_BRIDGE_TIMEOUT_MS = 2000;

/**
 * Android WebView can pause CSS/WAAPI animations while backgrounded and skip
 * the first compositor frame on return — leaving a `backwards`-fill push layer
 * parked at translateX(100%) over a `display: none` stage until the next touch.
 * On resume: land every in-flight animation at its end state, let push hosts
 * clear any frozen under-layer, and nudge one compositor frame immediately.
 */
function recoverAfterResume() {
  try {
    document.getAnimations?.().forEach((animation) => {
      if (animation.playState === 'finished' || animation.playState === 'idle') return;
      try {
        animation.finish();
      } catch {
        animation.cancel();
      }
    });
  } catch {
    // Older engines without document.getAnimations: the hosts' timers still restore.
  }
  window.dispatchEvent(new Event('gsu:app-resumed'));
  // Re-check notification permission and refresh the FCM token. This is the
  // return-from-Settings path: the student switches notifications on in the
  // system screen, comes back, and this is the only thing that notices. Owned
  // by main.ts (not the bell) so it runs whether or not the bell is mounted,
  // and throttled to one sync per 60 s inside `foregroundSync`.
  void foregroundSync?.onForeground();
  const root = document.documentElement;
  root.style.transform = 'translateZ(0)';
  requestAnimationFrame(() => {
    root.style.transform = '';
  });
}

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) recoverAfterResume();
});

/**
 * Set once the native shell is up. Resumes can arrive before this exists (the
 * bridge is imported after the first paint), so it is optional.
 */
let foregroundSync: import('./lib/pushResync').ForegroundSync | null = null;

/** Mirrors the Supabase session so a resume never has to await one. */
let signedInNow = false;

async function wireNativeShell() {
  const bridge = (globalThis as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  if (typeof bridge?.isNativePlatform !== 'function' || !bridge.isNativePlatform()) return;
  syncSystemChrome(document.documentElement.classList.contains('dark'));
  const { App: CapacitorApp } = await import('@capacitor/app');

  // Android hardware back: an open overlay, then an open chat, then history,
  // and only then leaving the app.
  try {
    CapacitorApp.addListener('backButton', ({ canGoBack }) => {
      if (runBackHandlers()) return;
      if (hasOpenDialog()) {
        dispatchEscape();
        return;
      }
      if (canGoBack) {
        window.history.back();
        return;
      }
      void CapacitorApp.exitApp();
    });

    // A gsuconnect:// link in an email reaches the app here instead of Chrome.
    CapacitorApp.addListener('appUrlOpen', ({ url }) => {
      void handleNativeAuthLink(url).catch(() => undefined);
    });

    CapacitorApp.addListener('resume', () => {
      recoverAfterResume();
      syncSystemChrome(document.documentElement.classList.contains('dark'));
    });

    // A link that was tapped while the app was cold-stopped is *not* delivered
    // through 'appUrlOpen': Android hands it over as the launch URL instead. Ask
    // for it once at startup so first-open recovery links are not swallowed.
    void CapacitorApp.getLaunchUrl()
      .then((launch) => (launch?.url ? handleNativeAuthLink(launch.url) : undefined))
      .catch(() => undefined);

    // Push inside the shell. Imported here so a browser never fetches it; a
    // missing plugin or google-services.json must not stop the app starting.
    const { installNativePush } = await import('./lib/nativePush');
    await installNativePush();

    // Foreground re-sync: signed in, at most once per 60 s, on top of the
    // mount-time sync the bell already does. `getSession()` reads the cached
    // session and only hits the network when it has to refresh a token, so this
    // is cheap to ask on every resume.
    const [{ createForegroundSync }, { syncExistingPushToken }, { supabase }] = await Promise.all([
      import('./lib/pushResync'),
      import('./lib/push'),
      import('./lib/supabase'),
    ]);
    foregroundSync = createForegroundSync({
      signedIn: () => signedInNow,
      run: syncExistingPushToken,
    });
    // Mirrored here rather than read on each resume: onAuthStateChange is the
    // only reliable signal, and it also covers a sign-out mid-session. The
    // subscription lives as long as the shell does, so it is never removed.
    supabase.auth.onAuthStateChange((_event, session) => {
      signedInNow = Boolean(session?.user);
    });
    signedInNow = Boolean((await supabase.auth.getSession()).data.session?.user);
  } catch {
    // A missing plugin must never keep the app from starting.
  }
}

// After a deploy, a phone still holding yesterday's HTML asks for a chunk the new
// build has deleted. Vite fires this event instead of failing silently; reload
// once so the page picks up the current HTML. The guard stops a broken chunk from
// reloading forever, and is cleared once a load actually succeeds.
//
// The same event fires when the phone has simply lost its connection. A reload
// then trades the whole app for the browser's offline page, so ask the server
// first. The import still rejects: `lazyChunk` shows its offline screen.
import { loadFeatureFlags } from './lib/featureFlags';
import { CHUNK_RELOAD_KEY } from './lib/lazyChunk';
import { lazyChunk } from './lib/lazyChunk';
import { serverReachable } from './lib/reachability';

window.addEventListener('vite:preloadError', () => {
  void serverReachable().then((reachable) => {
    if (!reachable) return;
    try {
      if (sessionStorage.getItem(CHUNK_RELOAD_KEY) === '1') return;
      sessionStorage.setItem(CHUNK_RELOAD_KEY, '1');
    } catch {
      return;
    }
    window.location.reload();
  });
});

window.addEventListener('load', () => {
  // A successful load means the reload worked; allow the next deploy to do it again.
  window.setTimeout(() => {
    try {
      sessionStorage.removeItem(CHUNK_RELOAD_KEY);
    } catch {
      // Private mode with storage disabled: the guard simply never set itself.
    }
  }, 10_000);
});

// Before the first render, so a crash on the way up is still reported and the
// native shell never flashes the OS Battery-Saver reduced-motion/transparency fallbacks.
if ((globalThis as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.()) {
  document.documentElement.dataset.nativeShell = 'true';
}
installCrashReporting();
installGlassPointerHighlight();

// One read of the server's switch snapshot at boot. Until it lands every screen
// sees the registry default, and a failed read simply leaves those defaults
// standing — the switches must never be the reason the app does not start.
void loadFeatureFlags();

// A sign-out that was offline or interrupted left its push teardown unfinished:
// delete the old FCM token now. Needs no session; a no-op when nothing is owed.
void retryPendingPushTeardown();

// The banner renders nothing outside the installed Android app, so its whole
// update engine (641 lines) is fetched only where it can matter.
const LazyNativeUpdateBanner = lazyChunk(() =>
  import('./components/NativeUpdateBanner').then((m) => ({ default: m.NativeUpdateBanner }))
);

createRoot(document.getElementById('root')!).render(
  // One boundary over the banner and the app: a failed banner chunk must not
  // blank #root (#315).
  <AppErrorBoundary>
    <Suspense fallback={null}>
      <LazyNativeUpdateBanner />
    </Suspense>
    <App />
  </AppErrorBoundary>
);

// After the first frame, so the bridge never competes with the entry bundle.
const schedule = (globalThis as { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number })
  .requestIdleCallback;
const wire = () => {
  void wireNativeShell().catch(() => undefined);
  // The install worker, after the first frame. Dynamic so push.ts and its
  // imports stay out of the first-load bundle; it is a no-op in the shell.
  void import('./lib/push')
    .then((m) => m.registerInstallWorker())
    .catch(() => undefined);
};
if (typeof schedule === 'function') schedule(wire, { timeout: NATIVE_BRIDGE_TIMEOUT_MS });
else window.setTimeout(wire, 200);
