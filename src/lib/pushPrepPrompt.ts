/**
 * The one-time push pre-prompt: when to show it, when never to.
 *
 * The problem this solves, seen on a real 1.0.8 phone: after sign-in the app
 * never asked for notification permission. The only path to `enablePush()` was
 * a card buried inside the notification centre (NotificationCentre.tsx:257),
 * which a new student never opens. Registration only ever worked for people who
 * had already granted permission, because `syncExistingPushToken()` returns
 * early on anything but 'granted' (nativePush.ts:167).
 *
 * So this asks once, politely, right after the first successful sign-in, and
 * then gets out of the way. The rules are here, as pure functions, because they
 * are the part worth pinning with tests:
 *
 *   - never when permission is granted, or permanently denied;
 *   - at most two dismissals, at least three days apart;
 *   - never again once "Turn on" has been pressed (the system dialog is then
 *     the only thing that decides);
 *   - never twice in one launch.
 */
import type { PushState } from './pushState';

/** Where a browser or the native plugin says permission stands. */
export type PermissionState = 'granted' | 'denied' | 'default';

/**
 * `denied` means two different things on Android, and they need different UI.
 *
 * On Android 13+ the plugin reports 'denied' both after a dismissal of the
 * runtime dialog (still askable once more) and when the user has switched
 * notifications off in system settings (asking again does nothing). The plugin
 * cannot tell them apart from `checkPermissions()`. `permanently` is therefore
 * passed in by the caller, which knows whether the system prompt was already
 * shown — we treat "denied" on the native shell as permanent, because Android
 * stops showing the dialog after two dismissals and a sheet that promises a
 * dialog that never appears is worse than a settings link.
 */
export type DenialKind = 'dismissible' | 'permanent';

export interface PromptState {
  /** Dismissals recorded so far: 0, 1 or 2. */
  dismissals: number;
  /** Epoch ms of the last dismissal, or null when never dismissed. */
  lastDismissedAt: number | null;
  /** True once "Turn on" has been pressed; the system dialog takes over. */
  turnedOn: boolean;
  /** True once the settings-link sheet has been shown; never shown twice. */
  settingsOffered: boolean;
}

export const EMPTY_PROMPT_STATE: PromptState = {
  dismissals: 0,
  lastDismissedAt: null,
  turnedOn: false,
  settingsOffered: false,
};

/** Two chances. A third unsolicited sheet is nagging. */
export const MAX_DISMISSALS = 2;

/** Three days between them, measured in ms. */
export const RESHOW_INTERVAL_MS = 3 * 24 * 60 * 60 * 1000;

export const PROMPT_STORAGE_KEY = 'gsu:push-preprompt';

export interface PromptInputs {
  /** Permission as the browser or plugin reports it. */
  permission: PermissionState;
  /** For `denied`: whether asking again could still show anything. */
  denialKind: DenialKind;
  /**
   * True when this install has a push token it believes is still ENABLED.
   *
   * Deliberately not "has ever registered": `push-send` flips a row to
   * `enabled = false` when FCM rejects the token, and the phone is never told.
   * A phone that updated 1.0.8 -> 1.0.9 still holds a token in localStorage
   * while its server row is dead, so "ever registered" hid the prompt on
   * exactly the installs that needed it. See readDeviceState() in pushState.ts.
   */
  deviceEnabled: boolean;
  /** True when push is configured at all; nothing to offer otherwise. */
  pushConfigured: boolean;
  /** True after the first successful sign-in. */
  signedIn: boolean;
  state: PromptState;
  now: number;
  /** Set once the sheet has been shown in this launch. */
  shownThisLaunch: boolean;
}

export type PromptDecision =
  | { show: false; reason: string }
  /** Show the "why notifications matter" sheet with Turn on / Not now. */
  | { show: true; kind: 'ask' }
  /** Permission is gone for good: offer the system settings page instead. */
  | { show: true; kind: 'settings' };

/**
 * The whole show/hide policy, in one place.
 *
 * Order matters: the reasons that never show are checked first, so a granted
 * device can never be asked to grant.
 */
export function decidePrompt(input: PromptInputs): PromptDecision {
  if (!input.signedIn) return { show: false, reason: 'signed-out' };
  if (!input.pushConfigured) return { show: false, reason: 'not-configured' };
  if (input.permission === 'granted') return { show: false, reason: 'granted' };
  if (input.deviceEnabled) {
    // An enabled row exists, so this phone is already receiving. Asking would
    // be noise.
    return { show: false, reason: 'registered' };
  }
  if (input.state.turnedOn) return { show: false, reason: 'already-asked' };
  if (input.shownThisLaunch) return { show: false, reason: 'shown-this-launch' };

  if (input.permission === 'denied' && input.denialKind === 'permanent') {
    // Never a dialog we cannot show — but a settings link is the only way back,
    // so offer it once. It is not counted as one of the two "ask" dismissals.
    if (input.state.settingsOffered) return { show: false, reason: 'settings-offered' };
    return { show: true, kind: 'settings' };
  }

  if (input.state.dismissals >= MAX_DISMISSALS) {
    return { show: false, reason: 'dismissed-twice' };
  }
  if (
    input.state.lastDismissedAt !== null &&
    input.now - input.state.lastDismissedAt < RESHOW_INTERVAL_MS
  ) {
    return { show: false, reason: 'too-soon' };
  }
  return { show: true, kind: 'ask' };
}

/** What "Not now" records. It never touches `turnedOn`. */
export function recordDismissal(state: PromptState, now: number): PromptState {
  return {
    ...state,
    dismissals: Math.min(state.dismissals + 1, MAX_DISMISSALS),
    lastDismissedAt: now,
  };
}

/** What "Turn on" records: the system dialog owns the outcome from here. */
export function recordTurnOn(state: PromptState): PromptState {
  return { ...state, turnedOn: true };
}

/** What the settings sheet records, so it is offered once and never again. */
export function recordSettingsOffered(state: PromptState): PromptState {
  return { ...state, settingsOffered: true };
}

export interface PromptStore {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
}

/** Reads the stored state, tolerating a missing, blocked or corrupt entry. */
export function readPromptState(store: PromptStore | null): PromptState {
  if (!store) return EMPTY_PROMPT_STATE;
  try {
    const raw = store.getItem(PROMPT_STORAGE_KEY);
    if (!raw) return EMPTY_PROMPT_STATE;
    const parsed = JSON.parse(raw) as Partial<PromptState>;
    const dismissals =
      typeof parsed.dismissals === 'number' && Number.isFinite(parsed.dismissals)
        ? Math.max(0, Math.min(Math.trunc(parsed.dismissals), MAX_DISMISSALS))
        : 0;
    const lastDismissedAt =
      typeof parsed.lastDismissedAt === 'number' && Number.isFinite(parsed.lastDismissedAt)
        ? parsed.lastDismissedAt
        : null;
    return {
      dismissals,
      lastDismissedAt,
      turnedOn: parsed.turnedOn === true,
      settingsOffered: parsed.settingsOffered === true,
    };
  } catch {
    return EMPTY_PROMPT_STATE;
  }
}

export function writePromptState(store: PromptStore | null, state: PromptState): void {
  if (!store) return;
  try {
    store.setItem(PROMPT_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage full or blocked: the sheet may reappear next launch. Acceptable.
  }
}

/** `localStorage` when reachable, else null. Node and private mode both null. */
export function browserStore(): PromptStore | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

/**
 * Maps the app's broader PushState onto the three values the policy uses.
 *
 * 'unsupported' and 'not_configured' have no permission to speak of; they are
 * filtered out by `pushConfigured` before this matters.
 */
export function toPermissionState(state: PushState): PermissionState {
  if (state === 'granted') return 'granted';
  if (state === 'denied') return 'denied';
  return 'default';
}
