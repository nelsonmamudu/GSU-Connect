/**
 * Motion primitives for the redesign.
 *
 * CSS owns the routine transitions (see `--ds-*` in styles/system.css). These
 * presets are for the few places that animate with the `motion` library — a
 * sheet, a card that lands, a tab highlight in flight.
 *
 * Rules, from the prototype review and `review-animations`:
 *  - Springs start from the current on-screen value and carry velocity.
 *  - Default is critically damped (`bounce: 0`); bounce only after a flick.
 *  - Animate transform and opacity. Never animate blur on Android.
 *  - Reduced motion means a short cross-fade, not a slide.
 */
import { shouldReduceMotion } from '../../lib/motionPref';

export type SpringPreset = {
  type: 'spring';
  duration: number;
  bounce: number;
};

/** A panel that arrives: no overshoot. */
export const springLand: SpringPreset = { type: 'spring', duration: 0.4, bounce: 0 };

/** A sheet: slightly quicker, still no overshoot. */
export const springSheet: SpringPreset = { type: 'spring', duration: 0.32, bounce: 0 };

/** Only after a real flick: a little bounce is earned. */
export const springMomentum: SpringPreset = { type: 'spring', duration: 0.42, bounce: 0.18 };

/** Informational cross-fade (a toast, a label swap). */
export const fade = { duration: 0.18, ease: [0.22, 1, 0.36, 1] as const };

/**
 * Pick a preset for the current input. `momentum` replaces the landing spring
 * when the gesture carried velocity.
 */
export function motionFor(momentum = false): SpringPreset | { duration: number; ease: readonly number[] } {
  if (shouldReduceMotion()) return { duration: 0.001, ease: [0, 0, 1, 1] as const };
  return momentum ? springMomentum : springLand;
}

/** A stagger delay in ms, capped so a long list never feels slow. */
export function staggerDelay(index: number, step = 40, max = 200): number {
  if (shouldReduceMotion()) return 0;
  return Math.min(index * step, max);
}
