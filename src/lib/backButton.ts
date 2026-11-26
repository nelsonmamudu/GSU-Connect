// Android hardware back button routing.
//
// The app never pushes history entries, so Capacitor's `canGoBack` is false on
// every screen and the old handler closed the app from anywhere — inside a
// chat, with a photo open, mid-draft. Screens now register a handler while
// something is on screen; the newest handler that claims the press wins.
//
// Harmless outside the app (nothing calls runBackHandlers there).

import { useEffect, useRef } from 'react';

/** Returns true when the press was used, false to let the next layer have it. */
export type BackHandler = () => boolean;

const handlers: BackHandler[] = [];

export function pushBackHandler(handler: BackHandler): () => void {
  handlers.push(handler);
  return () => {
    const index = handlers.lastIndexOf(handler);
    if (index !== -1) handlers.splice(index, 1);
  };
}

/**
 * Gives the press to the newest handler. Returns false when nobody wanted it,
 * which is the only case where the app should leave.
 */
export function runBackHandlers(): boolean {
  for (let index = handlers.length - 1; index >= 0; index -= 1) {
    try {
      if (handlers[index]()) return true;
    } catch {
      // A broken handler must never trap the user inside the app.
    }
  }
  return false;
}

/** True when a dialog-like element is on screen. Last-resort check. */
export function hasOpenDialog(): boolean {
  return Boolean(document.querySelector('[role="dialog"], [aria-modal="true"]'));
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
 * Registers a handler while `active`. Returning false (or nothing) means "not
 * mine" and the press falls through to the next layer.
 */
export function useAndroidBack(active: boolean, onBack: () => boolean | void): void {
  const latest = useRef(onBack);
  latest.current = onBack;

  useEffect(() => {
    if (!active) return;
    return pushBackHandler(() => latest.current() !== false);
  }, [active]);
}
