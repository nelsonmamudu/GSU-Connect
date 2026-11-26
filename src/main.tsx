import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { GlassOptics } from './components/GlassOptics.tsx';
import './index.css';
// Liquid Glass must come after the app's styles: its .lg rules and the app's
// utilities share one class of specificity, so document order decides.
import './liquid-glass.css';
import { App as CapacitorApp } from '@capacitor/app';
import { handleNativeAuthLink } from './lib/nativeAuthLinks';
import { dispatchEscape, hasOpenDialog, runBackHandlers } from './lib/backButton';

// Handle Android hardware back button: harmless in browser (no-op if plugin unavailable).
try {
  CapacitorApp.addListener('backButton', ({ canGoBack }) => {
    // The topmost sheet, preview or open chat gets the press first. Only when
    // nothing on screen wants it does the app step back — and only at the top
    // level does it close.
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
} catch {
  // Ignore in non-Capacitor environments (e.g., desktop browser during dev).
}

createRoot(document.getElementById('root')!).render(
  <>
    <GlassOptics />
    <App />
  </>
);
