import { shouldReduceMotion } from './motionPref';

const springCache = new Map<string, string>();
const seenKeys = new Set<string>();
const seenElements = new WeakSet<Element>();

/**
 * Exact 56-point CSS `linear(...)` damped harmonic spring from the prototype
 * motion engine (`40-engine.js`). Matches the prototype's physical bounce
 * without shipping a 43 KB JS spring runtime.
 */
export function spring(_durationMs = 540, bounce = 0.25): string {
  const key = `${bounce.toFixed(3)}`;
  const cached = springCache.get(key);
  if (cached) return cached;

  const steps = 56;
  const zeta = 1 - Math.min(0.95, Math.max(0, bounce) * 1.1);
  const omega = 2 * Math.PI * (bounce > 0.15 ? 1.15 : 0.85);
  const pts: string[] = [];

  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    let y: number;
    if (i === 0) {
      y = 0;
    } else if (i === steps) {
      y = 1;
    } else {
      const wd = omega * Math.sqrt(Math.max(0.001, 1 - zeta * zeta));
      const decay = Math.exp(-zeta * omega * 4 * t);
      y = 1 - decay * (Math.cos(wd * 4 * t) + (zeta / Math.sqrt(1 - zeta * zeta)) * Math.sin(wd * 4 * t));
    }
    pts.push(y.toFixed(4));
  }

  const value = `linear(${pts.join(', ')})`;
  springCache.set(key, value);
  return value;
}

export const SPRING_DEFAULT = spring(540, 0.25);
export const SPRING_SOFT = spring(560, 0.14);
export const SPRING_CARD = spring(700, 0.14);
export const EASE_OUT = 'cubic-bezier(0.2, 0.9, 0.25, 1)';
export const REDUCE_FADE_MS = 170;

export interface AnimateOnceOptions extends KeyframeAnimationOptions {
  /** Optional stable ID (e.g. `msg:${id}`) so animations never replay across remounts/renders. */
  onceKey?: string;
  /** If true, run a 170ms opacity fade when Reduce Motion is enabled. */
  fadeOnReduce?: boolean;
}

/**
 * Runs a WAAPI animation at most once per `onceKey` (or per DOM node when
 * omitted). Under Reduce Motion, skips spring transforms and optionally runs
 * a 170ms opacity fade.
 */
export function animateOnce(
  el: HTMLElement | null | undefined,
  keyframes: Keyframe[] | PropertyIndexedKeyframes,
  options: AnimateOnceOptions = {},
): Animation | null {
  if (!el || typeof el.animate !== 'function') return null;
  const { onceKey, fadeOnReduce = false, ...animOptions } = options;

  if (onceKey) {
    if (seenKeys.has(onceKey)) return null;
    seenKeys.add(onceKey);
    if (seenKeys.size > 4000) {
      const first = seenKeys.values().next().value;
      if (first) seenKeys.delete(first);
    }
  } else {
    if (seenElements.has(el)) return null;
    seenElements.add(el);
  }

  if (shouldReduceMotion()) {
    if (!fadeOnReduce) return null;
    return el.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: REDUCE_FADE_MS,
      easing: 'ease-out',
      fill: 'none',
    });
  }

  return el.animate(keyframes, { fill: 'none', ...animOptions });
}

export function markRealtimeSeen(key: string): boolean {
  if (seenKeys.has(key)) return false;
  seenKeys.add(key);
  if (seenKeys.size > 4000) {
    const first = seenKeys.values().next().value;
    if (first) seenKeys.delete(first);
  }
  return true;
}

/**
 * Prototype `.dm` black dim overlay inside the underlying pushed/stage layer.
 * Animates `opacity: 0 -> 0.16` instead of `filter: brightness()` so scrolling
 * or frozen surfaces never trigger expensive GPU filter re-passes.
 */
export function ensureDimOverlay(container: HTMLElement | null | undefined): HTMLElement | null {
  if (!container) return null;
  let dm = container.querySelector<HTMLElement>(':scope > .dm[data-motion-dim="true"]');
  if (!dm) {
    dm = document.createElement('span');
    dm.className = 'dm';
    dm.dataset.motionDim = 'true';
    dm.setAttribute('aria-hidden', 'true');
    container.appendChild(dm);
  }
  return dm;
}

export function setDimOpacity(container: HTMLElement | null | undefined, opacity: number): void {
  const dm = ensureDimOverlay(container);
  if (dm) dm.style.opacity = opacity.toFixed(4);
}

export function removeDimOverlay(container: HTMLElement | null | undefined): void {
  if (!container) return;
  const dm = container.querySelector<HTMLElement>(':scope > .dm[data-motion-dim="true"]');
  if (!dm) return;
  dm.getAnimations().forEach((a) => a.cancel());
  dm.remove();
}
