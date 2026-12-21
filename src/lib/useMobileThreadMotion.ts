import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { usePrefersReducedMotion } from '../components/ui/Glass';
import { cssTimeToMs } from './cssTime';
import { ensureDimOverlay, removeDimOverlay } from './motion';
import { useEdgeSwipeBack, type SwipeHandoff } from './useEdgeSwipeBack';

interface Options {
  /** True while a conversation is open (`Boolean(activeChatId)`). */
  active: boolean;
  listRef: React.RefObject<HTMLDivElement | null>;
  threadRef: React.RefObject<HTMLDivElement | null>;
  onBack: () => void;
}

interface Snapshot {
  node: HTMLElement;
  rect: DOMRect;
  handoff: SwipeHandoff | null;
}

const PUSH_MS = 430;
const FALLBACK_OUT = 'cubic-bezier(0.2, 0.9, 0.25, 1)';

function readPushMotion() {
  const styles = getComputedStyle(document.documentElement);
  const duration = cssTimeToMs(styles.getPropertyValue('--d-push'), PUSH_MS);
  return {
    duration,
    easing: styles.getPropertyValue('--out').trim() || FALLBACK_OUT,
  };
}

/**
 * Final §3.5 / §4.1 mobile Chat thread push, parallax pop and edge-swipe back.
 *
 * `ChatsView` keeps list and thread columns in one grid and switches them with
 * `hidden xl:flex`. Rather than touching its realtime/message effects, this hook
 * snapshots the outgoing thread DOM on the render where `active` flips false
 * (before React mutates the DOM) and animates that static clone over the zip's
 * 430ms page motion while the chat list slides in from -28% underneath.
 */
export function useMobileThreadMotion({ active, listRef, threadRef, onBack }: Options) {
  const reducedMotion = usePrefersReducedMotion();
  const prevActiveRef = useRef(active);
  const listScrollRef = useRef(0);
  const listRectRef = useRef<DOMRect | null>(null);
  const threadRectRef = useRef<DOMRect | null>(null);
  const handoffRef = useRef<SwipeHandoff | null>(null);
  const popSnapshotRef = useRef<Snapshot | null>(null);
  const overlayRef = useRef<HTMLElement | null>(null);
  const onBackRef = useRef(onBack);
  onBackRef.current = onBack;

  const isNarrow = () =>
    typeof window !== 'undefined' && window.matchMedia('(max-width: 999px)').matches;

  const removeOverlay = () => {
    const el = overlayRef.current;
    if (!el) return;
    el.getAnimations().forEach((a) => a.cancel());
    el.remove();
    overlayRef.current = null;
  };

  const restoreList = () => {
    const list = listRef.current;
    if (!list) return;
    list.getAnimations().forEach((a) => a.cancel());
    removeDimOverlay(list);
    list.style.position = '';
    list.style.left = '';
    list.style.top = '';
    list.style.width = '';
    list.style.height = '';
    list.style.zIndex = '';
    list.style.pointerEvents = '';
    list.style.overflow = '';
    list.style.transform = '';
    list.style.boxShadow = '';
    list.style.removeProperty('--list-scroll');
    delete list.dataset.threadFrozen;
    delete list.dataset.swiping;
  };

  const freezeListUnderneath = () => {
    const list = listRef.current;
    if (!list) return;
    const r = listRectRef.current ?? list.getBoundingClientRect();
    listRectRef.current = r;
    list.dataset.threadFrozen = 'true';
    Object.assign(list.style, {
      position: 'fixed',
      left: `${r.left}px`,
      top: `${r.top}px`,
      width: `${r.width}px`,
      height: `${Math.max(r.height, window.innerHeight - r.top)}px`,
      zIndex: '1',
      pointerEvents: 'none',
      overflow: 'hidden',
      background: 'var(--bg)',
    });
    list.style.setProperty('--list-scroll', `${Math.round(listScrollRef.current)}px`);
  };

  // Cache thread geometry without forcing layout during gestures.
  useEffect(() => {
    const el = threadRef.current;
    if (!active || !el || typeof ResizeObserver === 'undefined') return;
    const measure = () => {
      threadRectRef.current = el.getBoundingClientRect();
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [active, threadRef]);

  // Render-phase DOM read only on the open -> closed edge (no layout queries):
  // captures the outgoing conversation before React replaces it with the empty state.
  if (prevActiveRef.current && !active && threadRef.current) {
    popSnapshotRef.current = {
      node: threadRef.current.cloneNode(true) as HTMLElement,
      rect: threadRef.current.getBoundingClientRect(),
      handoff: handoffRef.current,
    };
    handoffRef.current = null;
  }
  if (!prevActiveRef.current && active && listRef.current) {
    listScrollRef.current = window.scrollY;
    listRectRef.current = listRef.current.getBoundingClientRect();
  }
  prevActiveRef.current = active;

  const underRef = useMemo<React.RefObject<HTMLElement | null>>(
    () => ({
      get current() {
        return listRef.current;
      },
    }),
    [listRef]
  );

  useEdgeSwipeBack({
    enabled: active,
    reducedMotion,
    frontRef: threadRef,
    underRef,
    onLock: () => {
      removeOverlay();
      freezeListUnderneath();
    },
    onCancelSettled: () => {
      restoreList();
    },
    onCommit: (handoff) => {
      handoffRef.current = handoff;
      onBackRef.current();
    },
  });

  useLayoutEffect(() => {
    if (!active) return;
    if (!isNarrow()) {
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }
    if (reducedMotion) {
      window.scrollTo({ top: 0, behavior: 'auto' });
      const thread = threadRef.current;
      const anim = thread?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 170, easing: 'ease-out', fill: 'none' });
      return () => anim?.cancel();
    }
    removeOverlay();
    const list = listRef.current;
    const thread = threadRef.current;
    const motion = readPushMotion();
    window.scrollTo({ top: 0, behavior: 'auto' });
    if (!list || !thread) return;
    // Only parallax when arriving from the chat list on this tab.
    if (!listRectRef.current) return;
    freezeListUnderneath();
    const incoming = thread.animate(
      [{ transform: 'translate3d(100%,0,0)' }, { transform: 'translate3d(0,0,0)' }],
      { duration: motion.duration, easing: motion.easing },
    );
    const anim = list.animate(
      [{ transform: 'translate3d(0%, 0, 0)' }, { transform: 'translate3d(-28%, 0, 0)' }],
      { duration: motion.duration, easing: motion.easing }
    );
    const dm = ensureDimOverlay(list);
    const dmAnim = dm?.animate(
      [{ opacity: 0 }, { opacity: 0.16 }],
      { duration: motion.duration, easing: motion.easing },
    );
    // Freeze through the flight, then clear the WAAPI transforms for the live list.
    const timer = window.setTimeout(() => {
      incoming.cancel();
      anim.cancel();
      dmAnim?.cancel();
      restoreList();
      listRectRef.current = null;
    }, motion.duration + 50);
    Promise.allSettled([incoming.finished, anim.finished])
      .then(() => {
        window.clearTimeout(timer);
        incoming.cancel();
        dmAnim?.cancel();
        restoreList();
        listRectRef.current = null;
      });
    return () => {
      window.clearTimeout(timer);
      incoming.cancel();
      anim.cancel();
      dmAnim?.cancel();
      restoreList();
      listRectRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, reducedMotion]);

  useLayoutEffect(() => {
    if (active) return;
    const snap = popSnapshotRef.current;
    popSnapshotRef.current = null;
    const list = listRef.current;
    restoreList();
    if (!snap || !isNarrow()) {
      window.scrollTo({ top: listScrollRef.current, behavior: 'auto' });
      return;
    }
    if (reducedMotion) {
      window.scrollTo({ top: listScrollRef.current, behavior: 'auto' });
      const anim = list?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 170, easing: 'ease-out', fill: 'none' });
      return () => anim?.cancel();
    }
    const { rect, handoff } = snap;
    const clone = snap.node;
    clone.setAttribute('aria-hidden', 'true');
    clone.style.cssText = `position:fixed;left:${rect.left}px;top:${rect.top}px;width:${rect.width}px;height:${rect.height}px;margin:0;z-index:45;overflow:hidden;pointer-events:none;background:var(--bg);`;
    document.body.appendChild(clone);
    overlayRef.current = clone;

    window.scrollTo({ top: listScrollRef.current, behavior: 'auto' });
    const p = handoff?.progress ?? 0;
    const motion = readPushMotion();
    const remainingMs = handoff
      ? Math.min(
          320,
          Math.max(130, Math.round(((1 - p) * rect.width) / Math.max(1.1, handoff.velocity)))
        )
      : motion.duration;

    const a1 = clone.animate(
      [
        { transform: `translate3d(${(p * rect.width).toFixed(2)}px, 0, 0)` },
        { transform: `translate3d(${Math.ceil(rect.width + 8)}px, 0, 0)` },
      ],
      { duration: remainingMs, easing: motion.easing }
    );
    const a2 = list?.animate(
      [
        { transform: `translate3d(${(-28 * (1 - p)).toFixed(3)}%, 0, 0)` },
        { transform: 'translate3d(0%, 0, 0)' },
      ],
      { duration: handoff ? remainingMs + 40 : motion.duration, easing: motion.easing }
    );
    const dm = ensureDimOverlay(list);
    const a3 = dm?.animate(
      [{ opacity: 0.16 * (1 - p) }, { opacity: 0 }],
      { duration: handoff ? remainingMs + 40 : motion.duration, easing: motion.easing },
    );
    let settled = false;
    const settlePop = () => {
      if (settled) return;
      settled = true;
      removeOverlay();
      restoreList();
      listRectRef.current = null;
    };
    const popTimer = window.setTimeout(settlePop, remainingMs + 90);
    Promise.allSettled([a1.finished, ...(a2 ? [a2.finished] : [])]).then(() => {
      window.clearTimeout(popTimer);
      settlePop();
    });
    return () => {
      window.clearTimeout(popTimer);
      a1.cancel();
      a2?.cancel();
      a3?.cancel();
      settlePop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, reducedMotion]);

  useEffect(() => {
    const onResume = () => {
      removeOverlay();
      restoreList();
      listRectRef.current = null;
    };
    window.addEventListener('gsu:app-resumed', onResume);
    return () => {
      window.removeEventListener('gsu:app-resumed', onResume);
      removeOverlay();
      restoreList();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
