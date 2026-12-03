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

/** Whether this device and link argue for saving data right now. */
export function deviceSuggestsLite(): boolean {
  const link = connection();
  if (link?.saveData) return true;
  const type = link?.effectiveType;
  if (type === 'slow-2g' || type === '2g' || type === '3g') return true;
  const memory = deviceMemoryGb();
  if (typeof memory === 'number' && memory > 0 && memory <= 2) return true;
  return false;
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

import { useSyncExternalStore } from 'react';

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

/** One-line description of why Lite is on, for the settings row. */
export function liteModeReason(setting: LiteModeSetting): string {
  if (setting === 'on') return 'On: photos load when you tap them';
  if (setting === 'off') return 'Off: photos load as you scroll';
  if (deviceSuggestsLite()) return 'On: this connection is slow or metered';
  return 'Off: this connection looks fast';
}
