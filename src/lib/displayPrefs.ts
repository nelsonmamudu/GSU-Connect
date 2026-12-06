import { useEffect, useState } from 'react';
import { isNativeShell } from './platform';

/**
 * Final §7.15 Appearance → Text size (S/M/L/XL) and Display (Reduce transparency,
 * Reduce motion). Device-persisted and applied to <html> on boot and on change.
 */
export type TextScale = 0.9 | 1 | 1.12 | 1.25;

const TS_KEY = 'gsu_text_scale_v1';
const RT_KEY = 'gsu_reduce_transparency_v1';
const RM_KEY = 'gsu_reduce_motion_v1';
const EVENT = 'gsu:display-prefs-changed';

function readFlag(key: string): boolean {
  try {
    return window.localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}

export function readTextScale(): TextScale {
  try {
    const v = Number(window.localStorage.getItem(TS_KEY));
    return v === 0.9 || v === 1.12 || v === 1.25 ? v : 1;
  } catch {
    return 1;
  }
}

export function readReduceTransparency(): boolean {
  return readFlag(RT_KEY);
}

export function readReduceMotion(): boolean {
  return readFlag(RM_KEY);
}

export { shouldReduceMotion } from './motionPref';

export function applyDisplayPrefs(): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (isNativeShell()) root.dataset.nativeShell = 'true';
  else delete root.dataset.nativeShell;
  const ts = readTextScale();
  root.style.setProperty('--ts', String(ts));
  root.dataset.textScale = ts === 0.9 ? 's' : ts === 1.12 ? 'l' : ts === 1.25 ? 'xl' : 'm';
  // Final §3.2 scales type via `--ts`, not layout rem boxes. Clear any inline
  // root font-size left by an older session so chrome stays fixed-size.
  if (root.style.fontSize) root.style.fontSize = '';
  if (readReduceTransparency()) root.dataset.reduceTransparency = 'true';
  else delete root.dataset.reduceTransparency;
  if (readReduceMotion()) root.dataset.reduceMotion = 'true';
  else delete root.dataset.reduceMotion;
}

function writePref(key: string, value: string | null): void {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage errors
  }
  applyDisplayPrefs();
  window.dispatchEvent(new CustomEvent(EVENT));
}

export function setTextScale(scale: TextScale): void {
  writePref(TS_KEY, scale === 1 ? null : String(scale));
}

export function setReduceTransparency(on: boolean): void {
  writePref(RT_KEY, on ? '1' : null);
}

export function setReduceMotion(on: boolean): void {
  writePref(RM_KEY, on ? '1' : null);
}

export function useDisplayPrefs() {
  const [state, setState] = useState(() => ({
    textScale: readTextScale(),
    reduceTransparency: readReduceTransparency(),
    reduceMotion: readReduceMotion(),
  }));

  useEffect(() => {
    applyDisplayPrefs();
    const sync = () =>
      setState({
        textScale: readTextScale(),
        reduceTransparency: readReduceTransparency(),
        reduceMotion: readReduceMotion(),
      });
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return state;
}
