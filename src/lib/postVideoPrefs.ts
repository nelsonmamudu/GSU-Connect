/* Row 087 · the video autoplay decision (The Door Book, design p.87).
 *
 * The panel gives one feature four conditions, and they are not interchangeable:
 *
 *   opt-in          a student has to ask for it, in Settings › Data and storage
 *   wifi only       a campus network is the reason the poster exists in the first place
 *   >50% on screen  the frame's own threshold, not "somewhere in the viewport"
 *   never with
 *    Reduce Motion   a moving picture is motion, and a preference set for balance reasons
 *                   must not be overridden by a data setting that was never about motion
 *
 * The last one is why this lives in a function instead of a component. "Autoplay is off by
 * default" is easy to honour by accident; "autoplay is off by default AND Reduce Motion wins
 * even when the student turned it on" is a rule that has to be written down somewhere a
 * reviewer can read it, and every caller must ask the same question rather than re-derive it.
 *
 * Lite Mode is the app's existing data saver (`gsu_lite_mode`). Its own comment says videos
 * do not autoplay when it is on, so this function defers to it rather than restating a second
 * data rule that could disagree with the first.
 */

import { useCallback, useSyncExternalStore } from 'react';
import { isLiteMode, readLiteSetting } from './liteMode';
import { readReduceMotion } from './displayPrefs';

const STORAGE_KEY = 'gsu_video_autoplay';

export type VideoAutoplaySetting = 'on' | 'off';

interface ConnectionLike {
  type?: string;
  effectiveType?: string;
  saveData?: boolean;
}

export function readVideoAutoplaySetting(): VideoAutoplaySetting {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'on' ? 'on' : 'off';
  } catch {
    /* A locked-down WebView cannot keep the preference, so it does not get the behaviour
       that depends on having been asked for it. */
    return 'off';
  }
}

export function writeVideoAutoplaySetting(setting: VideoAutoplaySetting): void {
  try {
    localStorage.setItem(STORAGE_KEY, setting);
  } catch {
    /* The switch simply does not survive the session. */
  }
  for (const listener of listeners) listener();
}

/* Same shape as `useLiteMode` in src/lib/liteMode.ts: the switch on the Settings page and the
   cards in the feed read one store, so turning autoplay on cannot leave the two screens
   disagreeing about what the student asked for. */
const listeners = new Set<() => void>();

function subscribeVideoAutoplay(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useVideoAutoplay(): { setting: VideoAutoplaySetting; setSetting: (next: VideoAutoplaySetting) => void } {
  const setting = useSyncExternalStore(subscribeVideoAutoplay, readVideoAutoplaySetting, () => 'off' as VideoAutoplaySetting);
  const setSetting = useCallback((next: VideoAutoplaySetting) => writeVideoAutoplaySetting(next), []);
  return { setting, setSetting };
}

/** Whether this device is reporting a cellular link. Unknown counts as not-cellular, because
 *  the setting's purpose is to stop a student burning a bundle, and a browser that will not
 *  say is not evidence that they are. */
export function isCellularLink(): boolean {
  const link = (navigator as { connection?: ConnectionLike }).connection;
  if (!link) return false;
  if (link.type === 'cellular') return true;
  const effective = link.effectiveType;
  return effective === 'slow-2g' || effective === '2g' || effective === '3g';
}

export interface VideoAutoplayDecision {
  play: boolean;
  /** Which rule stopped it. Printed in Settings' detail line and asserted by the capture,
   *  because "it did not play" and "it did not play because you asked for no motion" are
   *  different answers to a user who is wondering. */
  reason: 'allowed' | 'opt-out' | 'cellular' | 'reduce-motion' | 'lite-mode';
}

/** The single question the feed asks before a clip starts by itself. */
export function decideVideoAutoplay(
  setting: VideoAutoplaySetting = readVideoAutoplaySetting(),
  opts: { reduceMotion?: boolean; liteMode?: boolean; cellular?: boolean } = {},
): VideoAutoplayDecision {
  /* The app already knows how to answer both of these, and asks itself in three other
     screens. Re-deriving either here is how a rule ends up meaning two things at once. */
  const reduceMotion = opts.reduceMotion ?? readReduceMotion();
  const liteMode = opts.liteMode ?? isLiteMode(readLiteSetting());
  const cellular = opts.cellular ?? isCellularLink();
  if (reduceMotion) return { play: false, reason: 'reduce-motion' };
  if (setting !== 'on') return { play: false, reason: 'opt-out' };
  if (liteMode) return { play: false, reason: 'lite-mode' };
  if (cellular) return { play: false, reason: 'cellular' };
  return { play: true, reason: 'allowed' };
}

/** Convenience for callers that only need the boolean. */
export function videoAutoplayAllowed(opts: Parameters<typeof decideVideoAutoplay>[1] = {}): boolean {
  return decideVideoAutoplay(undefined, opts).play;
}

/** Why it is not playing, for the settings screen's own detail line. */
export function videoAutoplayRefusal(opts: Parameters<typeof decideVideoAutoplay>[1] = {}): VideoAutoplayDecision['reason'] {
  return decideVideoAutoplay(undefined, opts).reason;
}

/** The Settings detail line. A student who switched autoplay on and sees nothing happen
 *  deserves to be told which rule outranked their choice, in the words the rule uses. */
export function videoAutoplayReason(setting: VideoAutoplaySetting = readVideoAutoplaySetting()): string {
  const decision = decideVideoAutoplay(setting);
  switch (decision.reason) {
    case 'allowed':
      return 'Playing quietly when most of a clip is on screen, on this network.';
    case 'reduce-motion':
      return 'Reduce Motion is on, so nothing in the feed moves by itself — that preference outranks this switch.';
    case 'opt-out':
      return 'Off. Every video starts as a poster and waits for a tap.';
    case 'lite-mode':
      return 'Lite Mode is on, so clips wait for a tap and only download when you ask.';
    case 'cellular':
      return 'This phone reports a cellular connection, so clips stay on the poster. On campus Wi-Fi they would play.';
    default:
      return '';
  }
}
