import React, { useCallback, useEffect, useState } from 'react';
import { PushPrepSheet } from './PushPrepSheet';
import {
  currentPushState,
  nativePushConfigured,
  pushEnable,
  nativeSettingsOpener,
  pushConfigured,
  refreshPushState,
} from '../lib/push';
import { isNativeShell } from '../lib/platform';
import { getNativePushState, hasEnabledDevice } from '../lib/pushState';
import { markPushPrepClosed, markPushPrepOpening, markPushPrepSkipping } from '../lib/sheetGate';
import { needsFeedSetup } from '../lib/feedSetup';
import {
  browserStore,
  decidePrompt,
  readPromptState,
  recordDismissal,
  recordSettingsOffered,
  recordTurnOn,
  toPermissionState,
  writePromptState,
  type DenialKind,
  type PromptState,
} from '../lib/pushPrepPrompt';

/** One sheet per launch: a remount must not re-ask. */
let shownThisLaunch = false;

/** Web: configured *and* the browser offers notifications at all. */
function pushConfiguredForGate(): boolean {
  return pushConfigured && currentPushState() !== 'unsupported';
}

/**
 * Replaces the old token-presence check, which only asked whether a token
 * string existed. That is not the same as having a working device: after the
 * 1.0.8 -> 1.0.9 update the token was still in localStorage while the server
 * row had been disabled, so the sheet was suppressed on exactly the phones
 * that needed it. `hasEnabledDevice()` reads the local belief, which a
 * downgrade clears (see nativePush.syncNativePushToken).
 */

/**
 * Decides, once per launch, whether the push pre-prompt should appear.
 *
 * Deliberately not rendered until the app has a signed-in user and has finished
 * its first permission read, so it never flashes for a signed-out visitor.
 */
export const PushPrepGate: React.FC<{ signedIn: boolean }> = ({ signedIn }) => {
  const [decision, setDecision] = useState<'ask' | 'settings' | null>(null);
  const [open, setOpen] = useState(false);
  // Bumped on every foreground so the policy is re-evaluated: the twice/3-days
  // rule is about elapsed time, and a student who returns days later in the same
  // session (an app left open on a charger) should be eligible again.
  const [foreground, setForeground] = useState(0);

  useEffect(() => {
    const onResume = () => setForeground((n) => n + 1);
    window.addEventListener('gsu:app-resumed', onResume);
    return () => window.removeEventListener('gsu:app-resumed', onResume);
  }, []);

  useEffect(() => {
    if (!signedIn || shownThisLaunch) return;
    // The fill-my-feed flow owns the screen until it finishes. This prompt is a
    // Home sheet, and the setup screens already ask for notifications in their
    // own words — one sheet at a time, one state per screen.
    if (needsFeedSetup()) {
      markPushPrepSkipping();
      return;
    }

    let alive = true;
    void (async () => {
      // Ask the plugin/browser where permission actually stands before deciding.
      const permission = toPermissionState(await refreshPushState());
      // The shell does not consult the web Firebase env: native push is configured
// by google-services.json, which the APK either has or does not. Requiring the
// web vars here is what hid this sheet on the real 1.0.9 build.
const pushConfigured = isNativeShell() ? nativePushConfigured() : pushConfiguredForGate();

      // On the web, 'denied' means the browser will not prompt again for this
      // origin — always permanent. Inside the app, `checkPermissions()` cannot
      // tell a first refusal from a settings-level block, so it is treated as
      // permanent only once the student has already answered the sheet (or the
      // plugin had cached a denial from a previous launch): by then, another
      // dialog is the thing least likely to appear.
      const stored = readPromptState(browserStore());
      const denialKind: DenialKind =
        permission === 'denied' &&
        (!isNativeShell() || stored.dismissals > 0 || getNativePushState() === 'denied')
          ? 'permanent'
          : 'dismissible';

      const verdict = decidePrompt({
        permission,
        denialKind,
        deviceEnabled: hasEnabledDevice(),
        pushConfigured,
        signedIn,
        state: stored,
        now: Date.now(),
        shownThisLaunch,
      });

      if (!alive) return;
      if (!verdict.show) {
        // Announce the decision either way, so the install hint does not wait
        // for a sheet that is never coming.
        markPushPrepSkipping();
        return;
      }
      shownThisLaunch = true;
      // Claim the shared sheet slot before the sheet opens, so the install hint
      // yields this launch rather than racing it.
      markPushPrepOpening();
      setDecision(verdict.kind);
      setOpen(true);
    })();

    return () => {
      alive = false;
    };
  }, [signedIn, foreground]);

  // Release the shared sheet slot when the sheet closes, so the install hint
  // can follow it. (The sheet may close by backdrop or escape, not just a button.)
  useEffect(() => {
    if (open) return;
    markPushPrepClosed();
  }, [open]);

  const notNow = useCallback(() => {
    const store = browserStore();
    const next: PromptState = recordDismissal(readPromptState(store), Date.now());
    writePromptState(store, next);
    setOpen(false);
  }, []);

  const turnOn = useCallback(() => {
    const store = browserStore();
    // Recorded before the system dialog: if the student grants, this stops the
    // sheet forever; if they refuse, it is the browser/OS that owns the answer.
    writePromptState(store, recordTurnOn(readPromptState(store)));
    setOpen(false);
    // `pushEnable`, not the device-level call: Turn on is the student saying
    // yes, so the preference has to move with the row. 1.0.9 registered the
    // device here and left `push_enabled = false` behind.
    void pushEnable().catch(() => undefined);
  }, []);

  const openSettings = useCallback(() => {
    const store = browserStore();
    writePromptState(store, recordSettingsOffered(readPromptState(store)));
    setOpen(false);
    void nativeSettingsOpener().catch(() => undefined);
  }, []);

  if (!decision) return null;

  return (
    <PushPrepSheet
      open={open}
      kind={decision}
      onTurnOn={turnOn}
      onNotNow={notNow}
      onOpenSettings={openSettings}
    />
  );
};
