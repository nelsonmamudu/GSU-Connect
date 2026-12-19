// Lite Mode: the data-saver the blueprint asks for on mobile data.
//
// The setting is a preference, not a guess, but its default is a guess made from
// what the device says about its connection. Three states:
//
//   auto  - on when the browser reports a slow link (2G/3G), Data Saver, or a
//           device with 2 GB of memory or less; off on anything better
//   on    - always on
//   off   - always off
//
// When it is on, photos wait for a tap, videos do not autoplay, and previews are
// not fetched. Nothing is lost: every photo stays one tap away, and the choice
// survives reloads.

export type LiteModeSetting = 'auto' | 'on' | 'off';

const STORAGE_KEY = 'gsu_lite_mode';

interface NetworkInformationLike {
  saveData?: boolean;
  effectiveType?: string;
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
}

function connection(): NetworkInformationLike | undefined {
  return (navigator as { connection?: NetworkInformationLike } | undefined)?.connection;
}

function deviceMemoryGb(): number | undefined {
  const value = (navigator as { deviceMemory?: number } | undefined)?.deviceMemory;
  return typeof value === 'number' ? value : undefined;
}

/** Blueprint §15: ≤2 GB RAM drops the SVG refraction lens (never the glass). */
export function deviceHasLowMemory(): boolean {
  const memory = deviceMemoryGb();
  return typeof memory === 'number' && memory > 0 && memory <= 2;
}

/** Whether this device and link argue for saving data right now. */
export function deviceSuggestsLite(): boolean {
  const link = connection();
  if (link?.saveData) return true;
  const type = link?.effectiveType;
  if (type === 'slow-2g' || type === '2g' || type === '3g') return true;
  return deviceHasLowMemory();
}

export function readLiteSetting(): LiteModeSetting {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'on' || stored === 'off' || stored === 'auto') return stored;
  } catch {
    // Private mode or a locked-down WebView: fall back to the device guess.
  }
  return 'auto';
}

export function isLiteMode(setting: LiteModeSetting = readLiteSetting()): boolean {
  if (setting === 'on') return true;
  if (setting === 'off') return false;
  return deviceSuggestsLite();
}

const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

export function setLiteSetting(setting: LiteModeSetting): void {
  try {
    localStorage.setItem(STORAGE_KEY, setting);
  } catch {
    // Not being able to remember the choice is not a reason to refuse it now.
  }
  emit();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const link = connection();
  // A phone moving from 3G to Wi-Fi, or turning Data Saver on, changes the
  // answer in `auto` mode without the user touching anything.
  link?.addEventListener?.('change', listener);
  const onOnline = () => listener();
  window.addEventListener('online', onOnline);
  return () => {
    listeners.delete(listener);
    link?.removeEventListener?.('change', listener);
    window.removeEventListener('online', onOnline);
  };
}

/** A stable snapshot: the setting, and whether Lite is actually on right now. */
function snapshot(): string {
  const setting = readLiteSetting();
  return `${setting}|${isLiteMode(setting) ? '1' : '0'}`;
}

function serverSnapshot(): string {
  return 'auto|0';
}

import { useEffect, useRef, useSyncExternalStore } from 'react';
import { shouldReduceMotion } from './motionPref';
import { applyDisplayPrefs } from './displayPrefs';

export function useLiteMode(): {
  lite: boolean;
  setting: LiteModeSetting;
  setSetting: (setting: LiteModeSetting) => void;
} {
  const [setting, flag] = useSyncExternalStore(subscribe, snapshot, serverSnapshot).split('|');
  return {
    lite: flag === '1',
    setting: setting as LiteModeSetting,
    setSetting: setLiteSetting,
  };
}

/**
 * Keeps `<html data-lite="on">` and `<html data-perf="low">` in sync.
 *
 * Low perf NEVER removes glass (the zip keeps translucent frosted glass on
 * weak devices; solid is only ever a user choice). It only marks the session
 * so styles/glass.css drops the expensive SVG refraction lens — the blur on
 * bars, sheets and controls stays — and the tier is re-applied so Auto keeps
 * reporting refract/frosted rather than solid.
 *
 * The flag latches on for the session when the device reports ≤2 GB RAM, or
 * when two consecutive 4-second windows (after a 3s cold-start warmup) each
 * have ≥8 frames longer than 50ms (sustained jank, not bundle-parse boot
 * jank). Latching (rather than toggling back and forth) avoids flicker.
 */
export function useGlassBudget(): void {
  const { lite } = useLiteMode();
  const jankLatched = useRef(false);

  useEffect(() => {
    const root = document.documentElement;
    if (lite) root.dataset.lite = 'on';
    else delete root.dataset.lite;
    const low = deviceHasLowMemory() || jankLatched.current;
    const previous = root.dataset.perf;
    if (low) root.dataset.perf = 'low';
    else delete root.dataset.perf;
    if ((low ? 'low' : undefined) !== previous) applyDisplayPrefs();
  }, [lite]);

  useEffect(() => {
    const root = document.documentElement;
    if (root.dataset.perf === 'low') return;
    if (shouldReduceMotion()) return;

    let raf = 0;
    let last = 0;
    let windowStart = 0;
    let slowFrames = 0;
    let jankyWindows = 0;
    // Cold-start bundle parsing and first data fetch routinely produce a few
    // >50ms frames on mid-range phones; don't permanently strip Liquid Glass
    // for boot jank. Only latch after 3s warmup AND 2 consecutive janky windows.
    const mountedAt = performance.now();

    const tick = (now: number) => {
      if (last > 0 && !document.hidden) {
        const delta = now - last;
        if (now - windowStart > 4000) {
          if (windowStart > 0 && now - mountedAt > 3000) {
            jankyWindows = slowFrames >= 8 ? jankyWindows + 1 : 0;
            if (jankyWindows >= 2) {
              jankLatched.current = true;
              root.dataset.perf = 'low';
              // The tier is recomputed so Auto keeps its refract/frosted
              // answer; only the SVG lens is dropped by the perf flag.
              applyDisplayPrefs();
              return;
            }
          }
          windowStart = now;
          slowFrames = 0;
        }
        // Ignore background-tab gaps (>500ms) and single GC pauses.
        if (now - mountedAt > 3000 && delta > 50 && delta < 500) slowFrames += 1;
      } else if (document.hidden) {
        windowStart = now;
        slowFrames = 0;
        jankyWindows = 0;
      }
      last = now;
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
}

/** One-line description of why Lite is on, for the settings row. */
export function liteModeReason(setting: LiteModeSetting): string {
  if (setting === 'on') return 'On: 480px photos and no video autoplay';
  if (setting === 'off') return 'Off: full-size photos load as you scroll';
  if (deviceSuggestsLite()) return 'On: 2G/3G or Data Saver detected, using 480px photos';
  return 'Off: this connection looks fast';
}
