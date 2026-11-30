import { createRoot } from 'react-dom/client';
import App from './App.tsx';
// One stylesheet, one material: Solid Soft surfaces, no blur and no wallpaper.
import './index.css';
import { App as CapacitorApp } from '@capacitor/app';
import { handleNativeAuthLink } from './lib/nativeAuthLinks';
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

// Handle Android hardware back button: harmless in browser (no-op if plugin unavailable).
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
} catch {
  // Ignore in non-Capacitor environments (e.g., desktop browser during dev).
}

createRoot(document.getElementById('root')!).render(<App />);
