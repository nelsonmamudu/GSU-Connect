import { useEffect, useLayoutEffect, useRef, useState } from 'react';

/**
 * Double-tap to like (Instagram / X / Threads on iOS).
 *
 * This listens to raw DOM `pointerdown` / `pointerup` on the gesture surface
 * rather than using React's `onDoubleClick`. That is a deliberate choice with
 * some history behind it:
 *
 * - `onDoubleClick` is only synthesised for mouse input, and once React's event
 *   system was in the path it arrived intermittently. A gesture that works "most
 *   of the time" is worse than no gesture.
 * - `pointerup` is the honest end of a tap, and it fires for touch, pen and
 *   mouse without separate code paths.
 * - The listener is attached natively to the element, so it survives re-renders
 *   and sees every tap.
 *
 * Two constraints shape the rest:
 *
 * 1. **A single tap does nothing.** That is why the photo this is attached to is
 *    not also a link — a link would navigate on tap one and there could be no
 *    tap two.
 * 2. **A press that rests is not a tap.** Long-press opens the post's message
 *    menu; counting the release of that press as the first half of a double tap
 *    would make the next tap fire a like nobody asked for.
 */

/** Two taps are one double tap if they land within this many ms. */
export const DOUBLE_TAP_WINDOW_MS = 320;
/** A finger that rests longer than this was a press, not a tap. */
export const MAX_TAP_MS = 600;
/** Two taps further apart than this are separate taps, not one gesture. */
export const MAX_TAP_DRIFT_PX = 32;
/** How long the confirmation heart stays on screen. */
export const HEART_VISIBLE_MS = 700;

interface UseDoubleTapOptions {
  /** Called with the surface's `data-double-tap-target` attribute. */
  onDoubleTap: (target: string | undefined) => void;
  /**
   * Called with the same attribute when a tap stands alone for the whole
   * double-tap window. This is how a surface keeps both behaviours: a photo can
   * open the viewer on one tap and like on two, because the viewer no longer
   * opens on the first tap of a pair — it waits out the window and opens only if
   * no second tap comes. Without it the first tap navigated away and the second
   * never reached this hook.
   */
  onSingleTap?: (target: string | undefined) => void;
  /** Veto the gesture at the moment it completes. */
  canFire?: (target: string | undefined) => boolean;
}

interface DoubleTapHandlers {
  /** Attach to the element that should receive the gesture. */
  surfaceRef: React.RefObject<HTMLDivElement | null>;
  /**
   * Call from the same element's `onPointerDown`. The surface often mounts a
   * frame after the hook runs, so the listener is attached on first contact
   * instead of at mount time (where the ref is still null).
   */
  onSurfacePointerDown: () => void;
  heartVisible: boolean;
  burstKey: number;
}

export function useDoubleTap({ onDoubleTap, onSingleTap, canFire }: UseDoubleTapOptions): DoubleTapHandlers {
  const surfaceRef = useRef<HTMLDivElement | null>(null);
  const [heartVisible, setHeartVisible] = useState(false);
  const [burstKey, setBurstKey] = useState(0);

  const onDoubleTapRef = useRef(onDoubleTap);
  onDoubleTapRef.current = onDoubleTap;
  const onSingleTapRef = useRef(onSingleTap);
  onSingleTapRef.current = onSingleTap;
  const singleTimerRef = useRef<number | null>(null);
  const canFireRef = useRef(canFire);
  canFireRef.current = canFire;

  const lastTapRef = useRef<{ at: number; x: number; y: number } | null>(null);
  const pressStartRef = useRef<number | null>(null);
  const heartTimerRef = useRef<number | null>(null);
  const attachedRef = useRef<HTMLDivElement | null>(null);
  const handlersRef = useRef<{
    down: (event: PointerEvent) => void;
    up: (event: PointerEvent) => void;
  } | null>(null);

  const detach = () => {
    const node = attachedRef.current;
    const handlers = handlersRef.current;
    if (node && handlers) {
      node.removeEventListener('pointerdown', handlers.down);
      node.removeEventListener('pointerup', handlers.up);
    }
    attachedRef.current = null;
    handlersRef.current = null;
  };

  const ensureAttached = () => {
    const node = surfaceRef.current;
    if (!node || attachedRef.current === node) return;
    detach();

    const targetOf = (el: Element | null): string | undefined =>
      el?.closest('[data-double-tap-target]')?.getAttribute('data-double-tap-target') ?? undefined;

    const clearSingle = () => {
      if (singleTimerRef.current !== null) {
        window.clearTimeout(singleTimerRef.current);
        singleTimerRef.current = null;
      }
    };

    const down = (event: PointerEvent) => {
      pressStartRef.current = event.timeStamp || Date.now();
    };

    const up = (event: PointerEvent) => {
      const now = event.timeStamp || Date.now();
      const pressedFor = pressStartRef.current === null ? 0 : now - pressStartRef.current;
      pressStartRef.current = null;

      // A long press belongs to the post menu. Drop it so it cannot become the
      // first half of a double tap.
      if (pressedFor > MAX_TAP_MS) {
        lastTapRef.current = null;
        clearSingle();
        return;
      }

      const target = targetOf(event.target as Element | null);
      const previous = lastTapRef.current;
      if (
        previous &&
        now - previous.at <= DOUBLE_TAP_WINDOW_MS &&
        Math.hypot(event.clientX - previous.x, event.clientY - previous.y) <= MAX_TAP_DRIFT_PX
      ) {
        // Clear the pair whether or not it is allowed to fire. Leaving the
        // second tap recorded made the *next* tap pair with it, so a tap after
        // a like toggled the like straight back off.
        lastTapRef.current = null;
        clearSingle();
        if (canFireRef.current && !canFireRef.current(target)) return;
        setBurstKey((key) => key + 1);
        setHeartVisible(true);
        onDoubleTapRef.current(target);
        if (heartTimerRef.current !== null) window.clearTimeout(heartTimerRef.current);
        heartTimerRef.current = window.setTimeout(() => {
          setHeartVisible(false);
          heartTimerRef.current = null;
        }, HEART_VISIBLE_MS);
        return;
      }

      lastTapRef.current = { at: now, x: event.clientX, y: event.clientY };
      // One tap stands on its own until the window closes. Anything the surface
      // wants to do on a lone tap (opening a photo) waits for this, so it can
      // never steal the first half of a double tap.
      clearSingle();
      if (onSingleTapRef.current) {
        singleTimerRef.current = window.setTimeout(() => {
          singleTimerRef.current = null;
          lastTapRef.current = null;
          onSingleTapRef.current?.(target);
        }, DOUBLE_TAP_WINDOW_MS);
      }
    };
    node.addEventListener('pointerdown', down);
    node.addEventListener('pointerup', up);
    attachedRef.current = node;
    handlersRef.current = { down, up };
  };

  /**
   * Attach after every commit as well as on first contact.
   *
   * The surface ref is only populated once the feed renders the media, which can
   * be a frame after this hook runs — a mount-time effect alone finds `null` and
   * never retries. A layout effect re-checks cheaply on each commit, and
   * [ensureAttached] is a no-op when the current node is already wired up.
   */
  useLayoutEffect(() => {
    ensureAttached();
  });

  useEffect(() => {
    return () => {
      detach();
      if (heartTimerRef.current !== null) window.clearTimeout(heartTimerRef.current);
      if (singleTimerRef.current !== null) window.clearTimeout(singleTimerRef.current);
    };
  }, []);

  return { surfaceRef, onSurfacePointerDown: ensureAttached, heartVisible, burstKey };
}
