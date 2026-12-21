import { useEffect, useRef } from 'react';
import { haptic } from './haptics';
import { ensureDimOverlay, removeDimOverlay, setDimOpacity } from './motion';

export interface SwipeHandoff {
  /** 0..1 fraction of the screen width already dragged when the finger lifted. */
  progress: number;
  /** Horizontal velocity in px/ms at lift-off. */
  velocity: number;
}

export interface EdgeSwipeBackOptions {
  enabled: boolean;
  reducedMotion: boolean;
  /** Foreground screen being dragged away to the right. */
  frontRef: React.RefObject<HTMLElement | null>;
  /** Screen revealed underneath (parallax -26% -> 0, brightness .9 -> 1). */
  underRef?: React.RefObject<HTMLElement | null>;
  /** Synchronously start the back navigation; host continues from `handoff`. */
  onCommit: (handoff: SwipeHandoff) => void;
  /** Optional extra check before tracking a left-edge touch. */
  canStart?: (target: EventTarget | null) => boolean;
  /** Fired once a touch locks into a horizontal back drag (reveal under-layer here). */
  onLock?: () => void;
  /** Fired after a cancelled drag finishes springing back (unfreeze under-layer here). */
  onCancelSettled?: () => void;
}

const EDGE_WIDTH_PX = 24;
const COMMIT_PROGRESS = 0.34;
const ARM_HYSTERESIS = 0.3;
const FLICK_VELOCITY = 0.5;

function hasBlockingOverlay(): boolean {
  if (document.body.style.overflow === 'hidden') return true;
  // Static policy sheets in index.html keep aria-modal="true" inside [hidden].
  for (const el of document.querySelectorAll('[aria-modal="true"], [role="alertdialog"]')) {
    if (!el.closest('[hidden], [inert], [aria-hidden="true"]') && el.getClientRects().length > 0) {
      return true;
    }
  }
  return false;
}

/**
 * iOS-style interactive edge-swipe back (Final §3.5).
 *
 * Touch listeners live on `window` only while `enabled` is true and on narrow
 * viewports (<1000px, where screens stack instead of splitting). Movement
 * writes transforms directly to `frontRef` / `underRef` — zero React renders per
 * frame. On release past 34% (or a flick >0.5px/ms), `onCommit()` runs while the
 * DOM still holds the drag offset, and `handoffRef` tells the host where to
 * resume the 360ms pop animation. Cancelling springs both layers back.
 */
export function useEdgeSwipeBack({
  enabled,
  reducedMotion,
  frontRef,
  underRef,
  onCommit,
  canStart,
  onLock,
  onCancelSettled,
}: EdgeSwipeBackOptions) {
  const handoffRef = useRef<SwipeHandoff | null>(null);
  const commitRef = useRef(onCommit);
  commitRef.current = onCommit;
  const canStartRef = useRef(canStart);
  canStartRef.current = canStart;
  const onLockRef = useRef(onLock);
  onLockRef.current = onLock;
  const onCancelRef = useRef(onCancelSettled);
  onCancelRef.current = onCancelSettled;

  useEffect(() => {
    if (!enabled || reducedMotion || typeof window === 'undefined') return;
    if (!window.matchMedia('(max-width: 999px)').matches) return;

    let tracking = false;
    let locked = false;
    let touchId: number | null = null;
    let startX = 0;
    let startY = 0;
    let dx = 0;
    let width = 1;
    let armed = false;
    let samples: Array<{ x: number; t: number }> = [];

    const clearStyles = () => {
      const front = frontRef.current;
      const under = underRef?.current;
      if (front) {
        front.style.transform = '';
        front.style.boxShadow = '';
        delete front.dataset.swiping;
      }
      if (under) {
        under.style.transform = '';
        removeDimOverlay(under);
        delete under.dataset.swiping;
      }
    };

    const paint = (progress: number) => {
      const front = frontRef.current;
      const under = underRef?.current;
      if (front) {
        front.dataset.swiping = 'true';
        front.style.transform = `translate3d(${dx.toFixed(2)}px, 0, 0)`;
        front.style.boxShadow = progress > 0.002 ? '-18px 0 40px rgba(0, 0, 0, 0.16)' : '';
      }
      if (under) {
        under.dataset.swiping = 'true';
        under.style.transform = `translate3d(${(-28 * (1 - progress)).toFixed(3)}%, 0, 0)`;
        setDimOpacity(under, 0.16 * (1 - progress));
      }
    };

    const onTouchStart = (event: TouchEvent) => {
      handoffRef.current = null;
      if (event.touches.length !== 1 || hasBlockingOverlay()) return;
      const touch = event.touches[0];
      if (touch.clientX > EDGE_WIDTH_PX) return;
      const target = event.target;
      if (
        target instanceof Element &&
        target.closest('input, textarea, select, [contenteditable="true"], [data-no-edge-swipe]')
      ) {
        return;
      }
      if (canStartRef.current && !canStartRef.current(target)) return;
      if (!frontRef.current) return;
      frontRef.current.getAnimations().forEach((a) => a.cancel());
      underRef?.current?.getAnimations().forEach((a) => a.cancel());
      clearStyles();
      tracking = true;
      locked = false;
      touchId = touch.identifier;
      startX = touch.clientX;
      startY = touch.clientY;
      dx = 0;
      width = Math.max(1, window.innerWidth);
      armed = false;
      samples = [{ x: touch.clientX, t: performance.now() }];
    };

    const onTouchMove = (event: TouchEvent) => {
      if (!tracking || touchId === null) return;
      const touch = Array.from(event.touches).find((t) => t.identifier === touchId);
      if (!touch) return;
      const rawX = touch.clientX - startX;
      const rawY = touch.clientY - startY;

      if (!locked) {
        if (Math.abs(rawY) > 10 && Math.abs(rawY) > Math.abs(rawX)) {
          tracking = false;
          return;
        }
        if (rawX > 10 && Math.abs(rawX) > Math.abs(rawY) * 1.2) {
          if (hasBlockingOverlay()) {
            tracking = false;
            return;
          }
          locked = true;
          onLockRef.current?.();
          if (!frontRef.current) {
            locked = false;
            tracking = false;
            return;
          }
        } else if (rawX < -8) {
          tracking = false;
          return;
        } else {
          return;
        }
      }

      if (event.cancelable) event.preventDefault();
      // Slight resistance past full width keeps the edge anchored to the thumb.
      dx = rawX <= width ? Math.max(0, rawX) : width + (rawX - width) * 0.18;
      const progress = Math.min(1, dx / width);
      if (progress >= COMMIT_PROGRESS && !armed) {
        armed = true;
        haptic('selection');
      } else if (progress < ARM_HYSTERESIS) {
        armed = false;
      }
      const now = performance.now();
      samples.push({ x: touch.clientX, t: now });
      while (samples.length > 2 && now - samples[0].t > 90) samples.shift();
      paint(progress);
    };

    const finish = (cancelled: boolean) => {
      if (!tracking) return;
      tracking = false;
      touchId = null;
      if (!locked) {
        locked = false;
        return;
      }
      locked = false;
      const front = frontRef.current;
      const under = underRef?.current;
      const progress = Math.min(1, dx / width);
      const now = performance.now();
      const first = samples[0];
      const last = samples[samples.length - 1];
      const velocity =
        last && first && now - last.t <= 90 && last.t > first.t
          ? (last.x - first.x) / (last.t - first.t)
          : 0;

      if (!cancelled && (progress >= COMMIT_PROGRESS || velocity >= FLICK_VELOCITY)) {
        const handoff = { progress, velocity: Math.max(0.1, velocity) };
        handoffRef.current = handoff;
        haptic('light');
        commitRef.current(handoff);
        return;
      }

      handoffRef.current = null;
      const duration = 430;
      const easing = getComputedStyle(document.documentElement).getPropertyValue('--out').trim() || 'cubic-bezier(0.2, 0.9, 0.25, 1)';
      const animations: Animation[] = [];
      if (front) {
        animations.push(
          front.animate(
            [{ transform: `translate3d(${dx}px, 0, 0)` }, { transform: 'translate3d(0px, 0, 0)' }],
            { duration, easing }
          )
        );
      }
      if (under) {
        animations.push(
          under.animate(
            [
              { transform: `translate3d(${-28 * (1 - progress)}%, 0, 0)` },
              { transform: 'translate3d(-28%, 0, 0)' },
            ],
            { duration, easing }
          )
        );
        const dm = ensureDimOverlay(under);
        if (dm) {
          animations.push(
            dm.animate(
              [{ opacity: 0.16 * (1 - progress) }, { opacity: 0.16 }],
              { duration, easing }
            )
          );
        }
      }
      clearStyles();
      if (animations.length === 0) {
        onCancelRef.current?.();
        return;
      }
      Promise.allSettled(animations.map((a) => a.finished)).then(() => {
        clearStyles();
        onCancelRef.current?.();
      });
    };

    const onTouchEnd = () => finish(false);
    const onTouchCancel = () => finish(true);

    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('touchcancel', onTouchCancel, { passive: true });
    return () => {
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('touchcancel', onTouchCancel);
      clearStyles();
    };
  }, [enabled, reducedMotion, frontRef, underRef]);

  return handoffRef;
}
