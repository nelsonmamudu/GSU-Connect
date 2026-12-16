import React, { useCallback, useEffect, useState } from 'react';
import { Download, Plus, Share } from 'lucide-react';
import { GlassSheet } from './ui/Glass';
import { IconTile } from './ui/IconTile';
import { ListGroup, ListRow } from './ui/ListGroup';
import { focusRing } from './ui/styles';
import { haptic } from '../lib/haptics';
import { isNativeShell } from '../lib/platform';
import {
  type BeforeInstallPromptEvent,
  decideInstallHint,
  installHintStore,
  isIosWebTarget,
  readInstallHintState,
  writeInstallHintState,
} from '../lib/pwaInstall';

/**
 * The install prompt, and the iOS fallback.
 *
 * Mounted for the whole session, so the Android Chrome listener is in place
 * before the browser fires it. On Android it waits for `beforeinstallprompt` and
 * offers an Install button; on iOS, which has no such event, it shows the
 * one-time "Add to Home Screen" screen once a student has signed in. It does
 * nothing in the installed shell, where there is no service worker to install
 * from.
 *
 * The service worker is the installability half; this is the prompt half. See
 * `public/firebase-messaging-sw.js` and `src/lib/pwaInstall.ts`.
 */
export const PwaInstallGate: React.FC<{ signedIn: boolean }> = ({ signedIn }) => {
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [iosHintOpen, setIosHintOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  // Android and desktop Chrome: capture the event so the browser's own
  // mini-infobar never appears, and answer with this app's button. Attached for
  // the whole session, signed in or not — the browser can fire it before a
  // student reaches the sign-in screen.
  useEffect(() => {
    if (isNativeShell() || isIosWebTarget()) return;

    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      setPromptEvent(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => setPromptEvent(null);

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  // The iOS hint, once, after sign-in. iOS fires no install event, so this is
  // the only route there. A sign-out closes it: the banner must not survive
  // into the next student's session on a shared phone.
  useEffect(() => {
    if (!signedIn) {
      setPromptEvent(null);
      setIosHintOpen(false);
      return;
    }
    if (isNativeShell() || !isIosWebTarget()) return;

    const store = installHintStore();
    const decision = decideInstallHint({
      ios: true,
      signedIn: true,
      state: readInstallHintState(store),
    });
    if (decision.show) {
      // Recorded before the screen opens, so a remount cannot show it twice.
      writeInstallHintState(store, { hintShown: true });
      setIosHintOpen(true);
    }
  }, [signedIn]);

  const install = useCallback(async () => {
    if (!promptEvent || busy) return;
    setBusy(true);
    try {
      await promptEvent.prompt();
      await promptEvent.userChoice;
    } catch {
      // Dismissed, or the platform refused the prompt. Nothing to recover.
    } finally {
      setBusy(false);
      setPromptEvent(null);
    }
  }, [promptEvent, busy]);

  const closeHint = useCallback(() => {
    haptic('light');
    setIosHintOpen(false);
  }, []);

  return (
    <>
      <GlassSheet
        open={iosHintOpen}
        onClose={closeHint}
        title="Add GSU Connect to your home screen"
        subtitle="iPhone and iPad have no install button. Two taps and it opens like an app."
        footer={
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={closeHint}
              className={`min-h-[44px] shrink-0 rounded-full bg-brand px-4 text-[13px] font-bold text-on-brand ${focusRing}`}
            >
              Done
            </button>
          </div>
        }
      >
        <div className="flex items-start gap-3 pb-1 pt-0.5">
          <IconTile icon={Share} tone="green" size="lg" />
          <p className="min-w-0 flex-1 text-[14px] leading-snug text-ink-2">
            iOS does not offer an install prompt, so the home screen is the only
            way to get the app-like version. It takes one share.
          </p>
        </div>
        <ListGroup className="mt-3">
          <ListRow
            icon={Share}
            tone="green"
            title="Tap Share"
            subtitle="The box with an arrow, at the bottom of Safari."
          />
          <ListRow
            icon={Plus}
            tone="green"
            title="Tap Add to Home Screen"
            subtitle="Scroll the list if it is not the first row."
          />
        </ListGroup>
      </GlassSheet>

      {promptEvent && (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[60] px-3 pb-[calc(env(safe-area-inset-bottom,0px)+5.75rem)]">
          <div
            role="status"
            aria-live="polite"
            className="pointer-events-auto mx-auto max-w-xl rounded-[28px] border border-line bg-surface px-3.5 py-2.5 text-ink shadow-[0_14px_30px_-14px_rgba(0,0,0,0.5)]"
          >
            <div className="flex items-start gap-3">
              <IconTile icon={Download} tone="green" size="md" />
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold leading-snug">Install GSU Connect</p>
                <p className="text-[12px] leading-snug text-ink-muted">
                  Add it to your home screen and open it like an app.
                </p>
              </div>
            </div>
            <div className="mt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  haptic('light');
                  setPromptEvent(null);
                }}
                className={`min-h-[44px] shrink-0 rounded-full px-3.5 text-[13px] font-semibold text-ink-muted underline ${focusRing}`}
              >
                Later
              </button>
              <button
                type="button"
                onClick={() => {
                  haptic('light');
                  void install();
                }}
                disabled={busy}
                className={`min-h-[44px] shrink-0 rounded-full bg-brand px-3.5 text-[12px] font-bold text-on-brand disabled:opacity-60 ${focusRing}`}
              >
                Install
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
