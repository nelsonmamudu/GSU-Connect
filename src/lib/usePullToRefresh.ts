import { useCallback, useEffect, useRef, useState } from 'react';
import type { TouchEvent as ReactTouchEvent } from 'react';

/**
 * Pull to refresh, the way iOS does it.
 *
 * Every one of the apps this interface is modelled on — Pulse, Chats, Instagram,
 * X, Threads, Telegram — starts its feed with the same gesture. This is the part
 * that makes those apps feel native rather than like a page in a browser tab.
 *
 * Behaviour follows Apple's motion guidance rather than a generic spinner:
 *
 * - **The pull tracks the finger 1:1**, with a rubber band past the threshold so
 *   the surface never runs away. Nothing animates until the finger is down.
 * - **The threshold is a value, not a distance.** Past [TRIGGER_PX] the ring
 *   fills and a selection tick marks the point it will fire, so the gesture is
 *   discoverable without instructions.
 * - **Releasing early springs back with no work done.** Only a release past the
 *   threshold refreshes, which is what stops an accidental nudge reloading the
 *   feed.
 * - **Reduced Motion keeps the state change and drops the travel.** The spinner
 *   still appears and still resolves; the elastic offset is not animated.
 *
 * The gesture only begins when the page is already at the top, so it can never
 * fight a normal scroll, and it never blocks the page beneath it.
 */

/** How far the finger must travel before releasing refreshes. */
export const TRIGGER_PX = 72;
/** Past the trigger the pull compresses, so it cannot be dragged forever. */
export const MAX_PULL_PX = 132;
/** How long the "refreshing" state is held at minimum, so it cannot flash. */
export const MIN_SPIN_MS = 900;

interface UsePullToRefreshOptions {
  /** Do the actual refresh. Resolve when it settles. */
  onRefresh: () => Promise<void> | void;
  /** Set false on screens that should not refresh. */
  enabled?: boolean;
  /**
   * The element whose own scrollTop must be zero for the pull to start. The
   * shell's stage is a scrolling column rather than the document, so this must
   * point at it or the gesture would never arm.
   */
  scrollTargetRef?: React.RefObject<HTMLElement | null>;
}

interface PullToRefreshState {
  /** Live pull distance, 0 when at rest. */
  distance: number;
  /** True between release-past-threshold and the refresh settling. */
  refreshing: boolean;
  /** True once the pull is far enough that releasing will refresh. */
  armed: boolean;
  /** Small horizontal tilt that follows the current touch position. */
  tilt: number;
  /** Attach to the scrolling container's content wrapper. */
  bind: {
    onTouchStart: (event: ReactTouchEvent) => void;
    onTouchMove: (event: ReactTouchEvent) => void;
    onTouchEnd: () => void;
    onTouchCancel: () => void;
  };
}

function prefersReducedMotion(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

/** Resistance curve: full movement up to the trigger, then progressively less. */
export function rubberBand(rawPx: number): number {
  if (rawPx <= 0) return 0;
  if (rawPx <= TRIGGER_PX) return rawPx;
  const overshoot = rawPx - TRIGGER_PX;
  return Math.min(MAX_PULL_PX, TRIGGER_PX + overshoot * 0.45);
}

function isAtTop(target?: HTMLElement | null): boolean {
  const own = target ? target.scrollTop : 0;
  const doc = window.scrollY || document.documentElement.scrollTop || 0;
  return own <= 0 && doc <= 0;
}

export function usePullToRefresh({
  onRefresh,
  enabled = true,
  scrollTargetRef,
}: UsePullToRefreshOptions): PullToRefreshState {
  const [distance, setDistance] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [tilt, setTilt] = useState(0);
  const startYRef = useRef<number | null>(null);
  const startXRef = useRef<number | null>(null);
  const distanceRef = useRef(0);
  const refreshingRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const reset = useCallback(() => {
    startYRef.current = null;
    startXRef.current = null;
    distanceRef.current = 0;
    setDistance(0);
    setTilt(0);
  }, []);

  const onTouchStart = useCallback(
    (event: ReactTouchEvent) => {
      if (!enabled || refreshingRef.current) return;
      // Only at the very top: below it, the gesture belongs to the scroll.
      if (!isAtTop(scrollTargetRef?.current)) return;
      if (event.touches.length !== 1) return;
      startYRef.current = event.touches[0].clientY;
      startXRef.current = event.touches[0].clientX;
    },
    [enabled, scrollTargetRef],
  );

  const onTouchMove = useCallback((event: ReactTouchEvent) => {
    const startY = startYRef.current;
    if (startY === null || event.touches.length !== 1) return;
    const delta = event.touches[0].clientY - startY;
    if (delta <= 0) {
      // Moving up: hand the gesture back to the page immediately.
      if (distanceRef.current !== 0) {
        distanceRef.current = 0;
        setDistance(0);
      }
      startYRef.current = null;
      startXRef.current = null;
      setTilt(0);
      return;
    }
    const next = rubberBand(delta);
    distanceRef.current = next;
    setDistance(next);
    const startX = startXRef.current ?? event.touches[0].clientX;
    setTilt(Math.max(-24, Math.min(24, (event.touches[0].clientX - startX) * 2)));
  }, []);

  const finish = useCallback(async () => {
    const travelled = distanceRef.current;
    startYRef.current = null;
    if (travelled < TRIGGER_PX) {
      reset();
      return;
    }
    refreshingRef.current = true;
    setRefreshing(true);
    distanceRef.current = 0;
    setDistance(0);
    const startedAt = Date.now();
    let succeeded = false;
    try {
      await onRefresh();
      succeeded = true;
    } catch {
      // A failed refresh is reported by the caller; the gesture still settles.
    } finally {
      const remaining = MIN_SPIN_MS - (Date.now() - startedAt);
      if (remaining > 0) await new Promise((resolve) => setTimeout(resolve, remaining));
      if (mountedRef.current) {
        if (succeeded) {
          window.dispatchEvent(new CustomEvent('gsu:toast', {
            detail: { text: "You're up to date", tone: 'success' },
          }));
        }
        refreshingRef.current = false;
        setRefreshing(false);
        reset();
      }
    }
  }, [onRefresh, reset]);

  const onTouchEnd = useCallback(() => {
    if (startYRef.current === null && distanceRef.current === 0) return;
    void finish();
  }, [finish]);

  const onTouchCancel = useCallback(() => {
    if (refreshingRef.current) return;
    reset();
  }, [reset]);

  return {
    distance,
    refreshing,
    armed: distance >= TRIGGER_PX,
    tilt,
    bind: { onTouchStart, onTouchMove, onTouchEnd, onTouchCancel },
  };
}

/**
 * Which surfaces get the gesture. Root tabs only: a chat thread has its own
 * bottom-anchored scroller that a pull would fight, a pushed post keeps its
 * scroll position, and the admin workspace is a different stage.
 */
export function pullToRefreshEnabled(state: {
  adminOpen: boolean;
  inChatThread: boolean;
  postOpen: boolean;
}): boolean {
  return !state.adminOpen && !state.inChatThread && !state.postOpen;
}

/** Kept as a named export so tests and the indicator read the same flag. */
export const pullToRefreshHonoursReducedMotion = prefersReducedMotion;
