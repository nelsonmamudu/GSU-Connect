import { createRoot } from 'react-dom/client';
import App from './App.tsx';
// One stylesheet, one material: Solid Soft surfaces, no blur and no wallpaper.
import './index.css';
// Temporary: the type-and-chrome comparison (?look=a|b). Removed once one wins.
import { applyLook } from './lookVariant';

applyLook();
import { handleNativeAuthLink } from './lib/nativeAuthLinks';
import { installCrashReporting } from './lib/crash';
import { NativeUpdateBanner } from './components/NativeUpdateBanner';
import {
  BACK_PRIORITY,
  closeOpenChat,
  dispatchEscape,
  goToHomeTab,
  hasOpenDialog,
  pushBackHandler,
  runBackHandlers,
} from './lib/backButton';

// Back order, from the top: whatever overlay is on screen (registered by the
// screen that opened it), then the open conversation, then any secondary tab
// or view on its way back to Chats. Only a press on Chats with nothing open
// leaves the app.
pushBackHandler(closeOpenChat, BACK_PRIORITY.chat);
pushBackHandler(goToHomeTab, BACK_PRIORITY.home);

// The Capacitor bridge is only useful inside the installed Android app. Import
// it there, after the first paint, so a browser never downloads it at all.
const NATIVE_BRIDGE_TIMEOUT_MS = 2000;

async function wireNativeShell() {
  const bridge = (globalThis as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  if (typeof bridge?.isNativePlatform !== 'function' || !bridge.isNativePlatform()) return;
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
  } catch {
    // A missing plugin must never keep the app from starting.
  }
}

// After a deploy, a phone still holding yesterday's HTML asks for a chunk the new
// build has deleted. Vite fires this event instead of failing silently; reload
// once so the page picks up the current HTML. The guard stops a broken chunk from
// reloading forever, and is cleared once a load actually succeeds.
const CHUNK_RELOAD_KEY = 'gsu:chunk-reload';

window.addEventListener('vite:preloadError', (event) => {
  try {
    if (sessionStorage.getItem(CHUNK_RELOAD_KEY) === '1') return;
    sessionStorage.setItem(CHUNK_RELOAD_KEY, '1');
  } catch {
    return;
  }
  event.preventDefault();
  window.location.reload();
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

// Before the first render, so a crash on the way up is still reported.
installCrashReporting();

// The banner renders nothing outside the installed Android app.
createRoot(document.getElementById('root')!).render(
  <>
    <NativeUpdateBanner />
    <App />
  </>
);

// After the first frame, so the bridge never competes with the entry bundle.
const schedule = (globalThis as { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number })
  .requestIdleCallback;
const wire = () => void wireNativeShell().catch(() => undefined);
if (typeof schedule === 'function') schedule(wire, { timeout: NATIVE_BRIDGE_TIMEOUT_MS });
else window.setTimeout(wire, 200);
