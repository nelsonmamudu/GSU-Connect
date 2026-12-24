import { useEffect, useState } from 'react';
import { isNativeShell } from './platform';

/**
 * Final §7.15 Appearance → Text size (S/M/L/XL) and Display (Reduce transparency,
 * Increase contrast, Reduce motion). Device-persisted and applied to <html> on
 * boot and on change.
 *
 * `gsu_increase_contrast_v1` encoding:
 *   - `'1'` → explicitly ON (`data-increase-contrast="true"`).
 *   - `'0'` → explicitly OFF (`data-increase-contrast="false"`, suppressing OS `prefers-contrast: more`).
 *   - unset (`null`) → inherits OS `(prefers-contrast: more)` on boot and live changes.
 */
export type TextScale = 0.9 | 1 | 1.12 | 1.25;
export type GlassQuality = 'auto' | 'refract' | 'frosted' | 'solid';
export const DEFAULT_GLASS_LEVEL = 55;
export const DEFAULT_GLASS_QUALITY: GlassQuality = 'auto';

const TS_KEY = 'gsu_text_scale_v1';
const GL_KEY = 'gsu_glass_level_v1';
const GQ_KEY = 'gsu_glass_quality_v1';
const RT_KEY = 'gsu_reduce_transparency_v1';
const IC_KEY = 'gsu_increase_contrast_v1';
const RM_KEY = 'gsu_reduce_motion_v1';
const EVENT = 'gsu:display-prefs-changed';
const CONTRAST_QUERY = '(prefers-contrast: more)';

function clampGlassLevel(raw: unknown): number {
  const n = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(n)) return DEFAULT_GLASS_LEVEL;
  return Math.min(100, Math.max(0, Math.round(n)));
}

export function glassLevelValueText(level: number): 'Clearer' | 'Balanced' | 'Frosted' {
  const v = clampGlassLevel(level);
  if (v <= 33) return 'Clearer';
  if (v >= 67) return 'Frosted';
  return 'Balanced';
}

function readFlag(key: string): boolean {
  try {
    return window.localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}

function readStoredChoice(key: string): '1' | '0' | null {
  try {
    const raw = window.localStorage.getItem(key);
    return raw === '1' || raw === '0' ? raw : null;
  } catch {
    return null;
  }
}

function osPrefersMoreContrast(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia(CONTRAST_QUERY).matches;
}

export function readTextScale(): TextScale {
  try {
    const v = Number(window.localStorage.getItem(TS_KEY));
    return v === 0.9 || v === 1.12 || v === 1.25 ? v : 1;
  } catch {
    return 1;
  }
}

export function readGlassLevel(): number {
  try {
    const raw = window.localStorage.getItem(GL_KEY);
    if (raw === null || raw.trim() === '') return DEFAULT_GLASS_LEVEL;
    return clampGlassLevel(raw);
  } catch {
    return DEFAULT_GLASS_LEVEL;
  }
}

export function readGlassQuality(): GlassQuality {
  try {
    const value = window.localStorage.getItem(GQ_KEY);
    return value === 'refract' || value === 'frosted' || value === 'solid' ? value : 'auto';
  } catch {
    return DEFAULT_GLASS_QUALITY;
  }
}

export function readReduceTransparency(): boolean {
  return readFlag(RT_KEY);
}

export function readIncreaseContrast(): boolean {
  const stored = readStoredChoice(IC_KEY);
  if (stored === '1') return true;
  if (stored === '0') return false;
  return osPrefersMoreContrast();
}

export function readReduceMotion(): boolean {
  return readFlag(RM_KEY);
}

export { shouldReduceMotion } from './motionPref';

/* ── Appearance → Accent ──────────────────────────────────────────────────
   Four swatches from the zip (default green), plus a Clear→Tinted slider
   that only leans the soft accent surfaces toward the page background —
   solid fills and text colours stay full-strength so contrast never dips.
   Brand greens (`--brand*`), gold (`--gold*`) and warn colours are separate
   tokens and are never recoloured by this preference. */

export type AccentChoice = 'green' | 'blue' | 'violet' | 'rose' | 'orange';

/** The five swatches the design draws in Appearance → Accent colour. */
export const ACCENT_SWATCHES: ReadonlyArray<{ id: AccentChoice; label: string; hex: string }> = [
  { id: 'green', label: 'Green', hex: '#00875A' },
  { id: 'blue', label: 'Blue', hex: '#007AFF' },
  { id: 'violet', label: 'Violet', hex: '#5856D6' },
  { id: 'rose', label: 'Rose', hex: '#FF2D55' },
  { id: 'orange', label: 'Orange', hex: '#FF9500' },
];

const ACCENT_KEY = 'gsu_accent_v1';
const ACCENT_TINT_KEY = 'gsu_accent_tint_v1';
export const ACCENT_PREFS_EVENT = 'gsu:accent-prefs-changed';

/** Per-swatch ink/soft pair: light (ink on white AA) and dark (ink on dark
    canvas AA); each pair clears 4.5:1 — see tests/palette.test.ts. */
const ACCENT_PALETTES: Record<AccentChoice, { ink: string; soft: string; inkDark: string; softDark: string }> = {
  green: { ink: '#00613F', soft: '#E3F2EC', inkDark: '#2BD68C', softDark: '#12271E' },
  blue: { ink: '#0A56B8', soft: '#E1ECFC', inkDark: '#7FB2FF', softDark: '#101E33' },
  violet: { ink: '#4A3FC0', soft: '#EBE9FC', inkDark: '#A98CFF', softDark: '#1B1633' },
  rose: { ink: '#C81D45', soft: '#FBE6EC', inkDark: '#FF6B8E', softDark: '#2E1620' },
  orange: { ink: '#8A5000', soft: '#FDF0D9', inkDark: '#FFB340', softDark: '#2B1F0C' },
};

function emitAccentPrefs(): void {
  if (typeof window === 'undefined' || typeof window.dispatchEvent !== 'function') return;
  window.dispatchEvent(new Event(ACCENT_PREFS_EVENT));
}

export function readAccent(): AccentChoice {
  if (typeof localStorage === 'undefined') return 'green';
  const stored = localStorage.getItem(ACCENT_KEY);
  return ACCENT_SWATCHES.some((s) => s.id === stored) ? (stored as AccentChoice) : 'green';
}

export function setAccent(next: AccentChoice): void {
  if (typeof localStorage !== 'undefined') localStorage.setItem(ACCENT_KEY, next);
  emitAccentPrefs();
}

/** Slider value 0 (Clear) … 100 (Tinted, the default). */
export function readAccentTint(): number {
  if (typeof localStorage === 'undefined') return 100;
  const stored = Number(localStorage.getItem(ACCENT_TINT_KEY));
  if (Number.isFinite(stored) && stored >= 0 && stored <= 100) return stored;
  return 100;
}

export function setAccentTint(next: number): void {
  const value = Math.min(100, Math.max(0, Math.round(next)));
  if (typeof localStorage !== 'undefined') localStorage.setItem(ACCENT_TINT_KEY, String(value));
  emitAccentPrefs();
}

/** Blend `#rrggbb` toward `bg` by `t` (1 = keep a, 0 = pure bg). The Clear→
    Tinted slider blends here in JS rather than with a CSS `color-mix`, which
    the build's autoprefixer would duplicate behind an `@supports` pair. */
function mixHex(a: string, bg: string, t: number): string {
  if (t >= 1) return a;
  const from = a.match(/^#[0-9a-f]{6}$/i)?.[0];
  const to = bg.match(/^#[0-9a-f]{6}$/i)?.[0];
  if (!from || !to || t <= 0) return t <= 0 && to ? to : a;
  const ch = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  const mixed = [0, 2, 4].map((i) => Math.round(ch(from, i) * t + ch(to, i) * (1 - t)));
  return `#${mixed.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

/** Write the accent pair onto the root as inline vars. The `html.dark` class
    decides ink/soft, so call this whenever the theme flips too. */
export function applyAccentPrefs(): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const accent = readAccent();
  const swatch = ACCENT_SWATCHES.find((s) => s.id === accent) ?? ACCENT_SWATCHES[0];
  const palette = ACCENT_PALETTES[accent];
  // `classList` may be absent in test DOM stubs; treat that as light theme.
  const dark = root.classList?.contains('dark') === true;
  const soft = dark ? palette.softDark : palette.soft;
  const tint = readAccentTint() / 100;
  const pageBg =
    (typeof getComputedStyle === 'function'
      ? getComputedStyle(root).getPropertyValue('--bg').trim()
      : '') || (dark ? '#070a08' : '#f2f4f1');
  // The design brightens the fill in the dark and puts ink on it: white on
  // #2BD68C is 1.8:1. `--on-accent` follows the same rule as `--on-brand`.
  root.style.setProperty('--accent', dark ? palette.inkDark : swatch.hex);
  root.style.setProperty('--accent-ink', dark ? palette.inkDark : palette.ink);
  root.style.setProperty('--accent-soft', mixHex(soft, pageBg, tint));
  root.style.setProperty('--on-accent', dark ? '#04231A' : '#FFFFFF');
}

export function applyDisplayPrefs(): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (isNativeShell()) root.dataset.nativeShell = 'true';
  else delete root.dataset.nativeShell;
  const ts = readTextScale();
  root.style.setProperty('--ts', String(ts));
  root.dataset.textScale = ts === 0.9 ? 's' : ts === 1.12 ? 'l' : ts === 1.25 ? 'xl' : 'm';
  const gl = readGlassLevel();
  root.style.setProperty('--glass-level', String(gl / 100));
  const quality = readGlassQuality();
  root.dataset.glassQuality = quality;
  const reducedTransparency = readReduceTransparency() ||
    (typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-transparency: reduce)').matches);
  const highContrast = readIncreaseContrast();
  const chromium = typeof navigator !== 'undefined' &&
    (/Chrome\//.test(navigator.userAgent) || /Chromium/i.test(navigator.userAgent));
  const glassStyle = typeof document !== 'undefined' ? document.documentElement.style : null;
  const supportsBlur = Boolean(glassStyle && ('backdropFilter' in glassStyle || 'webkitBackdropFilter' in glassStyle));
  // Solid is a USER choice (quality = Solid, Reduce transparency, high
  // contrast) or a hard capability limit (no backdrop-filter). A slow device
  // never forces solid: the zip keeps Auto on frosted glass there and only
  // drops the expensive SVG refraction lens (see glass.css / useGlassBudget).
  const forceSolid = quality === 'solid' || reducedTransparency || highContrast ||
    !supportsBlur;
  const effectiveTier = forceSolid
    ? 'solid'
    : quality === 'frosted'
      ? 'frosted'
      : quality === 'refract'
        ? (chromium ? 'refract' : 'frosted')
        : (chromium ? 'refract' : 'frosted');
  root.dataset.glassTier = effectiveTier;
  // Final §3.2 scales type via `--ts`, not layout rem boxes. Clear any inline
  // root font-size left by an older session so chrome stays fixed-size.
  if (root.style.fontSize) root.style.fontSize = '';
  if (readReduceTransparency()) root.dataset.reduceTransparency = 'true';
  else delete root.dataset.reduceTransparency;
  const icChoice = readStoredChoice(IC_KEY);
  if (icChoice === '1' || (icChoice === null && osPrefersMoreContrast())) {
    root.dataset.increaseContrast = 'true';
  } else if (icChoice === '0') {
    root.dataset.increaseContrast = 'false';
  } else {
    delete root.dataset.increaseContrast;
  }
  if (readReduceMotion()) root.dataset.reduceMotion = 'true';
  else delete root.dataset.reduceMotion;
  // Accent rides along so any prefs write re-derives the ink/soft pair after
  // a theme flip; the Settings accent controls call this directly on change.
  applyAccentPrefs();
}

function writePref(key: string, value: string | null): void {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage errors
  }
  applyDisplayPrefs();
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(EVENT));
  }
}

export function setTextScale(scale: TextScale): void {
  writePref(TS_KEY, scale === 1 ? null : String(scale));
}

export function setGlassLevel(level: number): void {
  const clamped = clampGlassLevel(level);
  writePref(GL_KEY, clamped === DEFAULT_GLASS_LEVEL ? null : String(clamped));
}

export function setGlassQuality(quality: GlassQuality): void {
  writePref(GQ_KEY, quality === DEFAULT_GLASS_QUALITY ? null : quality);
}

export function setReduceTransparency(on: boolean): void {
  writePref(RT_KEY, on ? '1' : null);
}

export function setIncreaseContrast(on: boolean): void {
  writePref(IC_KEY, on ? '1' : '0');
}

export function setReduceMotion(on: boolean): void {
  writePref(RM_KEY, on ? '1' : null);
}

export function useDisplayPrefs() {
  const [state, setState] = useState(() => ({
    textScale: readTextScale(),
    glassLevel: readGlassLevel(),
    glassQuality: readGlassQuality(),
    reduceTransparency: readReduceTransparency(),
    increaseContrast: readIncreaseContrast(),
    reduceMotion: readReduceMotion(),
  }));

  useEffect(() => {
    applyDisplayPrefs();
    const sync = () => {
      applyDisplayPrefs();
      setState({
        textScale: readTextScale(),
        glassLevel: readGlassLevel(),
        glassQuality: readGlassQuality(),
        reduceTransparency: readReduceTransparency(),
        increaseContrast: readIncreaseContrast(),
        reduceMotion: readReduceMotion(),
      });
    };
    const mq = typeof window.matchMedia === 'function' ? window.matchMedia(CONTRAST_QUERY) : null;
    const transparencyMq = typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-transparency: reduce)')
      : null;
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    mq?.addEventListener?.('change', sync);
    transparencyMq?.addEventListener?.('change', sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener('storage', sync);
      mq?.removeEventListener?.('change', sync);
      transparencyMq?.removeEventListener?.('change', sync);
    };
  }, []);

  return state;
}
