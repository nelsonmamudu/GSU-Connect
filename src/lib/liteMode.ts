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

/** Blueprint §15: ≤2 GB RAM drops Liquid Glass to solid paint immediately. */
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

import { useEffect, useSyncExternalStore } from 'react';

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
 * Keeps `<html data-lite="on">` and `<html data-perf="low">` in sync so the
 * Liquid Glass solid fallbacks in styles/glass.css engage automatically.
 *
 * Low perf latches on for the session when the device reports ≤2 GB RAM, or
 * when ≥8 frames in a 4-second window take longer than 50ms (sustained jank).
 * Latching (rather than toggling back and forth) avoids material flicker.
 */
export function useGlassBudget(): void {
  const { lite } = useLiteMode();

  useEffect(() => {
    const root = document.documentElement;
    if (lite) root.dataset.lite = 'on';
    else delete root.dataset.lite;
    if (deviceHasLowMemory()) root.dataset.perf = 'low';
  }, [lite]);

  useEffect(() => {
    const root = document.documentElement;
    if (root.dataset.perf === 'low') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let raf = 0;
    let last = 0;
    let windowStart = 0;
    let slowFrames = 0;

    const tick = (now: number) => {
      if (last > 0 && !document.hidden) {
        const delta = now - last;
        if (now - windowStart > 4000) {
          windowStart = now;
          slowFrames = 0;
        }
        // Ignore background-tab gaps (>500ms) and single GC pauses.
        if (delta > 50 && delta < 500) slowFrames += 1;
        if (slowFrames >= 8) {
          root.dataset.perf = 'low';
          return;
        }
      } else if (document.hidden) {
        windowStart = now;
        slowFrames = 0;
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
