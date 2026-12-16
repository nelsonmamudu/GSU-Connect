/**
 * Installing the web app.
 *
 * The service worker (`public/firebase-messaging-sw.js`) is what makes the site
 * installable — Chrome requires a worker that handles `fetch` before it offers
 * "Add to home screen". This module is the prompt itself.
 *
 * Android Chrome fires `beforeinstallprompt`. The app captures it and answers
 * with its own button, because the browser's mini-infobar is easy to dismiss
 * and impossible to get back. iOS fires nothing at all — Apple exposes no
 * install event — so there the app shows its own one-time "Add to Home Screen"
 * screen after sign-in.
 *
 * Nothing here caches or blocks. The worker passes navigations straight to the
 * network, so a deploy is live on the next load rather than being served from
 * a stale app shell.
 */

/** The event Android Chrome fires when the site is installable. */
export interface BeforeInstallPromptEvent extends Event {
  readonly platform: string;
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  prompt(): Promise<void>;
}

/**
 * iPhone, iPad or iPod.
 *
 * `beforeinstallprompt` does not exist on iOS, so the hint is the only route
 * there. The `MacIntel` + multi-touch check keeps an iPad that reports itself
 * as a Mac from being treated as one.
 */
export function isIosWebTarget(
  agent: string = typeof navigator === 'undefined' ? '' : navigator.userAgent || '',
  platform: string = typeof navigator === 'undefined' ? '' : navigator.platform || '',
  maxTouchPoints: number = typeof navigator === 'undefined' ? 0 : navigator.maxTouchPoints || 0
): boolean {
  if (/iPad|iPhone|iPod/.test(agent)) return true;
  return platform === 'MacIntel' && maxTouchPoints > 1;
}

export const INSTALL_HINT_STORAGE_KEY = 'gsu:pwa-install-hint';

export interface InstallHintState {
  /** True once the iOS "Add to Home Screen" screen has been shown. */
  hintShown: boolean;
}

export const EMPTY_INSTALL_HINT_STATE: InstallHintState = { hintShown: false };

export interface InstallHintStore {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
}

/** `localStorage` when reachable, else null. Node and private mode both null. */
export function installHintStore(): InstallHintStore | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

/** Reads the stored state, tolerating a missing, blocked or corrupt entry. */
export function readInstallHintState(store: InstallHintStore | null): InstallHintState {
  if (!store) return EMPTY_INSTALL_HINT_STATE;
  try {
    const raw = store.getItem(INSTALL_HINT_STORAGE_KEY);
    if (!raw) return EMPTY_INSTALL_HINT_STATE;
    const parsed = JSON.parse(raw) as Partial<InstallHintState>;
    return { hintShown: parsed.hintShown === true };
  } catch {
    return EMPTY_INSTALL_HINT_STATE;
  }
}

export function writeInstallHintState(store: InstallHintStore | null, state: InstallHintState): void {
  if (!store) return;
  try {
    store.setItem(INSTALL_HINT_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage full or blocked: the screen may reappear next launch. Acceptable.
  }
}

export interface InstallHintInput {
  /** True on an iPhone, iPad or iPod, where there is no install event. */
  ios: boolean;
  /** True after the student has signed in. */
  signedIn: boolean;
  state: InstallHintState;
}

export type InstallHintDecision = { show: false; reason: string } | { show: true };

/**
 * The iOS hint is shown once per install, after sign-in, and never again.
 *
 * A one-time screen rather than a re-appearing card: the instructions are only
 * useful the first time, and iOS gives no signal that would let the app know
 * the student actually added it.
 */
export function decideInstallHint(input: InstallHintInput): InstallHintDecision {
  if (!input.ios) return { show: false, reason: 'not-ios' };
  if (!input.signedIn) return { show: false, reason: 'signed-out' };
  if (input.state.hintShown) return { show: false, reason: 'already-shown' };
  return { show: true };
}
