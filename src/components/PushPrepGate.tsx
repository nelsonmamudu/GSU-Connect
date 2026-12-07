import React, { useCallback, useEffect, useState } from 'react';
import { PushPrepSheet } from './PushPrepSheet';
import {
  currentPushState,
  enablePush,
  nativePushConfigured,
  nativeSettingsOpener,
  pushConfigured,
  refreshPushState,
} from '../lib/push';
import { isNativeShell } from '../lib/platform';
import { getNativePushState, PUSH_TOKEN_KEY } from '../lib/pushState';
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

function hasRegisteredToken(): boolean {
  try {
    return Boolean(globalThis.localStorage?.getItem(PUSH_TOKEN_KEY));
  } catch {
    return false;
  }
}

/**
 * Decides, once per launch, whether the push pre-prompt should appear.
 *
 * Deliberately not rendered until the app has a signed-in user and has finished
 * its first permission read, so it never flashes for a signed-out visitor.
 */
export const PushPrepGate: React.FC<{ signedIn: boolean }> = ({ signedIn }) => {
  const [decision, setDecision] = useState<'ask' | 'settings' | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!signedIn || shownThisLaunch) return;

    let alive = true;
    void (async () => {
      // Ask the plugin/browser where permission actually stands before deciding.
      const permission = toPermissionState(await refreshPushState());
      const pushConfigured = isNativeShell() ? nativePushConfigured : pushConfiguredForGate();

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
        deviceRegistered: hasRegisteredToken(),
        pushConfigured,
        signedIn,
        state: stored,
        now: Date.now(),
        shownThisLaunch,
      });

      if (!alive || !verdict.show) return;
      shownThisLaunch = true;
      setDecision(verdict.kind);
      setOpen(true);
    })();

    return () => {
      alive = false;
    };
  }, [signedIn]);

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
    void enablePush().catch(() => undefined);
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
