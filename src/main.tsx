import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { GlassOptics } from './components/GlassOptics.tsx';
import './index.css';
// The glass design system extends the app's tokens with the shared material,
// radius and motion vocabulary every redesigned screen reads.
import './glass-system.css';
// Liquid Glass must come after the app's styles: its .lg rules and the app's
// utilities share one class of specificity, so document order decides.
import './liquid-glass.css';
// The supplied FX layer must follow the base Liquid Glass stylesheet.
import './liquid-glass-fx.css';
// The locked app wallpaper loads last so its theme variables and fixed canvas
// sit behind every app surface without being overwritten by the UI bundle.
import './gsu-wallpaper.css';
// The "Ink & Glass" theme re-points the role tokens (neutral black/white, green
// as a signal only) and tunes the glass materials. It loads last on purpose.
import './theme-neo.css';
// Liquid Glass everywhere: one material across every surface. Loads after the
// theme so it can unify the glass, pane and well tiers on top of the tokens.
import './liquid-glass-everywhere.css';
// Liquid Glass 26: photographic wallpaper, Apple-grade light/dark glass, gel touch
// and scroll behaviours. Last on purpose.
import './liquid-glass-26.css';
import { installGlass26 } from './lib/glass26';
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

installGlass26();

createRoot(document.getElementById('root')!).render(
  <>
    <GlassOptics />
    <App />
  </>
);
