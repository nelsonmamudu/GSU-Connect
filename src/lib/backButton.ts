// Android hardware back button routing.
//
// The app never pushes history entries, so Capacitor's `canGoBack` is false on
// every screen and a naive handler closes the app from anywhere — inside a
// chat, with a photo open, mid-draft. Screens register a handler while
// something is on screen and the press walks them in priority order:
//
//   1. modals, bottom sheets, image lightboxes and the side drawer,
//   2. the open conversation returns to the chat list,
//   3. any secondary tab or view returns to the Chats tab,
//   4. and only then does the app itself leave.
//
// Harmless outside the app (nothing calls runBackHandlers there).

import { useEffect, useRef } from 'react';

/** Returns true when the press was used, false to let the next layer have it. */
export type BackHandler = () => boolean;

/**
 * Higher runs first. Ties are broken by registration order (newest first), so
 * a screen opened later still gets the press before the screen underneath it.
 */
export const BACK_PRIORITY = {
  /** Modals, bottom sheets, image lightboxes, side drawers. */
  overlay: 100,
  /** Close the open conversation and return to the chat list. */
  chat: 80,
  /** Any secondary tab/view returns to the default home tab. */
  home: 10,
} as const;

export type AuthBackMode = 'welcome' | 'login' | 'signup' | 'forgot';

/** Pure transition used by AuthScreen and its hardware-back regression tests. */
export function authBackDestination(
  mode: AuthBackMode,
  signupStep: number
): { mode: AuthBackMode; signupStep: number } {
  if (mode === 'forgot') return { mode: 'login', signupStep: 1 };
  if (mode === 'signup' && signupStep > 1) {
    return { mode: 'signup', signupStep: signupStep - 1 };
  }
  // Step 1 is the first thing Create account shows, so Back belongs to the
  // screen that opened it, not to sign in.
  if (mode === 'signup') return { mode: 'welcome', signupStep: 1 };
  if (mode === 'login') return { mode: 'welcome', signupStep: 1 };
  return { mode: 'welcome', signupStep: 1 };
}

export type StatusGateBackAction =
  | 'close-recovery'
  | 'close-details'
  | 'close-proof-picker'
  | 'wait'
  | 'sign-out';

/** Pure priority decision for the pending/status-gate screen. */
export function statusGateBackAction(state: {
  editingRecovery: boolean;
  editingDetails: boolean;
  choosingReplacement: boolean;
  busy: boolean;
}): StatusGateBackAction {
  if (state.editingRecovery) return 'close-recovery';
  if (state.editingDetails) return 'close-details';
  if (state.choosingReplacement) return 'close-proof-picker';
  if (state.busy) return 'wait';
  return 'sign-out';
}

type Registration = { handler: BackHandler; priority: number; seq: number };

const handlers: Registration[] = [];
let nextSeq = 0;

export function pushBackHandler(
  handler: BackHandler,
  priority: number = BACK_PRIORITY.overlay
): () => void {
  nextSeq += 1;
  const entry: Registration = { handler, priority, seq: nextSeq };
  handlers.push(entry);
  return () => {
    const index = handlers.indexOf(entry);
    if (index !== -1) handlers.splice(index, 1);
  };
}

/** Close the non-React Liquid Glass policy sheet before any app-owned layer. */
export function closeOpenLiquidGlassSheet(): boolean {
  if (typeof document === 'undefined') return false;
  const sheet = document.querySelector<HTMLElement>('.lg-scrim:not([hidden])');
  if (!sheet) return false;

  // Use the sheet's own close routine so delayed inert cleanup, focus return,
  // and its exit transition stay paired with the open routine in LGFX.
  const fx = (globalThis as typeof globalThis & {
    LGFX?: { close?: (scrim: HTMLElement) => void };
  }).LGFX;
  if (typeof fx?.close !== 'function') return false;
  fx.close(sheet);
  return true;
}

/**
 * Gives the press to the highest-priority handler that wants it. Returns false
 * only when nobody did, which is the one case where the app should leave.
 */
export function runBackHandlers(): boolean {
  // The visible policy sheet is the absolute top layer. Once it closes, this
  // press must not also navigate the chat, tab, browser history, or app shell.
  if (closeOpenLiquidGlassSheet()) return true;

  const ordered = [...handlers].sort(
    (a, b) => b.priority - a.priority || b.seq - a.seq
  );
  for (const entry of ordered) {
    try {
      if (entry.handler()) return true;
    } catch {
      // A broken handler must never trap the user inside the app.
    }
  }
  return false;
}

/** True when a dialog-like element is on screen. Last-resort check. */
export function hasOpenDialog(): boolean {
  return Array.from(document.querySelectorAll('[role="dialog"], [aria-modal="true"]')).some(
    (dialog) => !dialog.closest('[hidden]')
  );
}

/**
 * Many panels already close on Escape. Rather than teach every one of them
 * about Android, the back press can borrow that key.
 */
export function dispatchEscape(): void {
  document.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true })
  );
}

/**
 * Presses a control the app already renders, so the same state update a tap
 * would run happens. The navigation below lives in React state owned by App;
 * pressing its own controls keeps that state the single source of truth.
 */
function press(selector: string): boolean {
  const control = document.querySelector<HTMLElement>(selector);
  if (!control) return false;
  control.click();
  return true;
}

const HOME_DESTINATION = 'Chats';
const NAV_DESTINATION = 'nav[aria-label="Primary navigation"] button';
const ACTIVE_DESTINATION = 'nav[aria-label="Primary navigation"] button[aria-current="page"]';

function destinationLabel(control: Element): string {
  return (control.getAttribute('aria-label') ?? control.textContent ?? '').trim();
}

/**
 * Step 2: leave the conversation on screen through its own "Back to chats"
 * control. A chat that the screen's handler already closed leaves nothing to
 * press, so this quietly reports "not mine".
 */
export function closeOpenChat(): boolean {
  return press('[aria-label="Back to chats"]');
}

/**
 * Step 3: a secondary tab or view returns to the home tab. The app marks the
 * destination it is showing with aria-current="page"; pressing the Chats
 * destination runs the app's own tab switch (which also drops an open chat or
 * admin panel). Already home means "not mine".
 */
export function goToHomeTab(): boolean {
  const active = document.querySelector<HTMLElement>(ACTIVE_DESTINATION);
  if (!active) return false;
  if (destinationLabel(active).startsWith(HOME_DESTINATION)) return false;

  const destinations = Array.from(
    document.querySelectorAll<HTMLElement>(NAV_DESTINATION)
  );
  const home = destinations.find((control) =>
    destinationLabel(control).startsWith(HOME_DESTINATION)
  );
  if (!home) return false;
  home.click();
  return true;
}

/**
 * Registers a handler while `active`. Returning false (or nothing) means "not
 * mine" and the press falls through to the next layer.
 */
export function useAndroidBack(
  active: boolean,
  onBack: () => boolean | void,
  priority: number = BACK_PRIORITY.overlay
): void {
  const latest = useRef(onBack);
  latest.current = onBack;

  useEffect(() => {
    if (!active) return;
    return pushBackHandler(() => latest.current() !== false, priority);
  }, [active, priority]);
}
