import { topModal } from '../../lib/dialogFocus';
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, MoreHorizontal, Plus, Search, Settings, Upload } from 'lucide-react';
import { formatCompactLevelLabel, type AppUser } from '../../types';
import {
  PRIMARY_TABS,
  owningPrimaryTab,
  stepShellBack,
  type AppTab,
  type PrimaryTab,
  type SettingsSubpage,
} from '../../lib/tabNavigation';
import { cssTimeToMs } from '../../lib/cssTime';
import { haptic } from '../../lib/haptics';
import { ensureDimOverlay, removeDimOverlay, REDUCE_FADE_MS } from '../../lib/motion';
import { useEdgeSwipeBack, type SwipeHandoff } from '../../lib/useEdgeSwipeBack';
import { usePrefersReducedMotion } from '../ui/Glass';
import { ScreenHeader } from './ScreenHeader';
import { PushedRoutes, type PushedRoutesProps } from './PushedRoutes';

const SETTINGS_PAGE_TITLES: Record<SettingsSubpage, string> = {
  appearance: 'Appearance',
  notifications: 'Notifications',
  language: 'Language',
  data: 'Data & storage',
  privacy: 'Privacy & access',
  applock: 'App Lock',
  'applock-why': '',
  security: 'Account security',
  blocked: 'Blocked people',
  muted: 'Muted people',
  saved: 'Saved',
  /* Design p.99's own title, and the back label above it reads "Settings", which is
     where the row that opens this lives. */
  deleted: 'Recently deleted',
  recovery: 'Recovery email',
  help: 'Help & FAQ',
  about: 'About',
  'invite-codes': 'Invite codes',
};

const VIEW_PADDING = 'mx-auto w-full max-w-[720px] px-4 pb-[max(28px,env(safe-area-inset-bottom,0px))] pt-1 min-[1000px]:pb-12';
/**
 * The page/tab step of the one motion ladder in src/index.css. Read once per
 * transition so the pushed page, the layer underneath and the pop all move on
 * the same clock instead of the 420/360ms values this file used to hard-code.
 */
function readMotionLadder() {
  const fallback = {
    pageMs: 430,
    pushEase: 'cubic-bezier(0.2, 0.9, 0.25, 1)',
    popEase: 'cubic-bezier(0.2, 0.9, 0.25, 1)',
  };
  if (typeof window === 'undefined') return fallback;
  const styles = getComputedStyle(document.documentElement);
  const pageMs = cssTimeToMs(styles.getPropertyValue('--d-push'), fallback.pageMs);
  return {
    pageMs,
    pushEase: styles.getPropertyValue('--out').trim() || fallback.pushEase,
    popEase: styles.getPropertyValue('--out').trim() || fallback.popEase,
  };
}

function isPushedTab(tab: AppTab, activePostId: string | null): boolean {
  return (
    !(PRIMARY_TABS as readonly AppTab[]).includes(tab) &&
    tab !== 'whispers' &&
    tab !== 'admin' &&
    !(tab === 'post' && !activePostId)
  );
}

/** True when moving `from -> to` is a back step (pop) rather than a drill-in (push). */
function isBackStep(
  from: AppTab,
  to: AppTab,
  returns: {
    profileReturnTab: PrimaryTab;
    noticeReturnTab?: 'campus' | 'pulse' | 'search' | 'notifications' | 'settings';
    postReturnTab?: 'pulse' | 'search' | 'notifications' | 'profile' | 'settings/saved' | 'person';
    pushReturnTab?: 'campus' | 'explore';
    chatSettingsReturn?: boolean;
    savedReturnTab?: 'profile' | 'settings';
    personReturnTab?: AppTab;
  }
): boolean {
  return (
    stepShellBack({
      createOpen: false,
      drawerOpen: false,
      adminOpen: false,
      activeChatId: null,
      activeTab: from,
      ...returns,
    })?.activeTab === to
  );
}

function clearDragStyles(el: HTMLElement | null | undefined) {
  if (!el) return;
  el.style.transform = '';
  el.style.boxShadow = '';
  removeDimOverlay(el);
  delete el.dataset.swiping;
}

interface Frame {
  tab: AppTab;
  routes: PushedRoutesProps;
}

type Motion =
  | { kind: 'idle-primary' }
  | { kind: 'idle-pushed' }
  | { kind: 'push-stage'; scrollY: number }
  | { kind: 'push-nested'; scrollY: number }
  | { kind: 'pop-stage'; scrollY: number; handoff: SwipeHandoff | null }
  | { kind: 'pop-nested'; scrollY: number; handoff: SwipeHandoff | null };

export interface PushedShellLayerProps {
  activeTab: AppTab;
  adminOpen: boolean;
  routes: PushedRoutesProps;
  currentUser: AppUser;
  onOpenProfile: () => void;
  onOpenLink: (link: string | null) => void;
  onShellBack: () => void;
  onNavigateTab: (tab: AppTab) => void;
  onAddSchedule: () => void;
  onOpenFocusRoom: () => void;
  onShareMaterials: () => void;
  onAddCourse: () => void;
  pendingCount: number;
  noticeReturnTab: 'campus' | 'pulse' | 'search' | 'notifications' | 'settings';
  postReturnTab: 'pulse' | 'search' | 'notifications' | 'profile' | 'settings/saved' | 'person';
  savedReturnTab: 'profile' | 'settings';
  pushReturnTab: 'campus' | 'explore';
  profileReturnTab: PrimaryTab;
  personReturnTab: AppTab;
  chatSettingsReturn?: boolean;
  stageRef: React.RefObject<HTMLDivElement | null>;
  getStageScroll: () => number;
}

/**
 * Final §3.5 / §4.3 pushed navigation host (lazy-loaded; zero entry-chunk cost).
 *
 * Owns every non-primary screen (header + PushedRoutes body) and keeps it alive
 * across pops so the pop can finish before unmounting — `App.tsx`
 * previously unmounted pushed routes on the very frame Back was pressed.
 *
 * - Push and pop use the zip page step (`--d-push`, 430ms): the incoming page
 *   travels from 100% to zero while the previous screen shifts -28% and dims by 16%.
 * - Pop reverses that parallax; edge-back resumes from the finger's release offset.
 * - Interactive left-edge swipe resumes from the exact finger lift-off offset.
 * - Every animation is fill:none WAAPI (or `.gx-push-enter` `backwards`), and
 *   frozen layers return to normal flow on finish, so `position: fixed` sheets
 *   and sticky headers are never trapped in a transformed ancestor at rest.
 */
export function PushedShellLayer({
  activeTab,
  adminOpen,
  routes,
  currentUser,
  onOpenProfile,
  onOpenLink,
  onShellBack,
  onNavigateTab,
  onAddSchedule,
  onOpenFocusRoom,
  onShareMaterials,
  onAddCourse,
  pendingCount,
  postReturnTab,
  savedReturnTab,
  noticeReturnTab,
  pushReturnTab,
  profileReturnTab,
  personReturnTab,
  chatSettingsReturn,
  stageRef,
  getStageScroll,
}: PushedShellLayerProps) {
  const reducedMotion = usePrefersReducedMotion();
  const pushedNow = !adminOpen && isPushedTab(activeTab, routes.activePostId);
  const [displayed, setDisplayed] = useState<Frame | null>(() =>
    pushedNow ? { tab: activeTab, routes } : null
  );
  const [outgoing, setOutgoing] = useState<Frame | null>(null);
  const [underPreview, setUnderPreview] = useState<Frame | null>(null);
  const [motion, setMotion] = useState<Motion>(() => ({
    kind: pushedNow ? 'idle-pushed' : 'idle-primary',
  }));
  /* Hidden while the Chapter 05 comments sheet is open over a post: the
     sheet draws its own header (chevron + 'Post' + title), so the shell's
     top bar must not stack above it (rows 116/117). */
  const [sheetOpen, setSheetOpen] = useState(() => {
    if (typeof window === 'undefined') return false;
    return Boolean(new URLSearchParams(window.location.search).get('ch05'));
  });
  useEffect(() => {
    const onSheet = (e: Event) => {
      setSheetOpen((e as CustomEvent).detail?.open ?? false);
    };
    window.addEventListener('gsu:sheet-open', onSheet as EventListener);
    return () => window.removeEventListener('gsu:sheet-open', onSheet as EventListener);
  }, []);

  const frontRef = useRef<HTMLDivElement | null>(null);
  const outgoingRef = useRef<HTMLDivElement | null>(null);
  const underPreviewRef = useRef<HTMLDivElement | null>(null);
  const handoffRef = useRef<SwipeHandoff | null>(null);
  const getStageScrollRef = useRef(getStageScroll);
  getStageScrollRef.current = getStageScroll;

  const prevRef = useRef<{ tab: AppTab; pushed: boolean; adminOpen: boolean }>({
    tab: activeTab,
    pushed: pushedNow,
    adminOpen,
  });
  const displayedRef = useRef<Frame | null>(displayed);
  displayedRef.current = displayed;

  const returnsRef = useRef({ profileReturnTab, postReturnTab, pushReturnTab, noticeReturnTab, chatSettingsReturn, savedReturnTab, personReturnTab });
  returnsRef.current = { profileReturnTab, postReturnTab, pushReturnTab, noticeReturnTab, chatSettingsReturn, savedReturnTab, personReturnTab };
  const routesRef = useRef(routes);
  routesRef.current = routes;

  const backTargetFor = (tab: AppTab): AppTab | null =>
    stepShellBack({
      createOpen: false,
      drawerOpen: false,
      adminOpen: false,
      activeChatId: null,
      activeTab: tab,
      ...returnsRef.current,
    })?.activeTab ?? null;

  const swipeUnderIsStage =
    Boolean(displayed) &&
    (() => {
      if (!displayed) return false;
      const target = backTargetFor(displayed.tab);
      return !target || !isPushedTab(target, routes.activePostId);
    })();

  const unfreezeStage = () => {
    const stage = stageRef.current;
    if (!stage) return;
    stage.getAnimations().forEach((a) => a.cancel());
    clearDragStyles(stage);
    delete stage.dataset.motion;
    stage.style.removeProperty('--under-scroll');
    stage.dataset.resting = displayedRef.current ? 'true' : 'false';
  };

  const freezeStage = (scrollY: number) => {
    const stage = stageRef.current;
    if (!stage) return;
    stage.dataset.resting = 'false';
    stage.dataset.motion = 'freeze-under';
    stage.style.setProperty('--under-scroll', `${Math.max(0, Math.round(scrollY))}px`);
  };

  const swipeUnderRef = useMemo<React.RefObject<HTMLElement | null>>(
    () => ({
      get current() {
        return swipeUnderIsStage ? stageRef.current : underPreviewRef.current;
      },
    }),
    [stageRef, swipeUnderIsStage]
  );

  useEdgeSwipeBack({
    enabled: Boolean(displayed) && !outgoing && !adminOpen,
    reducedMotion,
    frontRef,
    underRef: swipeUnderRef,
    onLock: () => {
      if (!displayedRef.current) return;
      if (swipeUnderIsStage) {
        freezeStage(getStageScrollRef.current());
        return;
      }
      const target = backTargetFor(displayedRef.current.tab);
      if (target && isPushedTab(target, routesRef.current.activePostId)) {
        setUnderPreview({
          tab: target,
          routes: { ...routesRef.current, activeTab: target },
        });
      }
    },
    onCancelSettled: () => {
      unfreezeStage();
      setUnderPreview(null);
    },
    onCommit: (handoff) => {
      handoffRef.current = handoff;
      clearDragStyles(frontRef.current);
      clearDragStyles(stageRef.current);
      clearDragStyles(underPreviewRef.current);
      onShellBack();
    },
  });

  if (
    prevRef.current.tab !== activeTab ||
    prevRef.current.pushed !== pushedNow ||
    prevRef.current.adminOpen !== adminOpen
  ) {
    const prev = prevRef.current;
    prevRef.current = { tab: activeTab, pushed: pushedNow, adminOpen };
    const scrollY = typeof window !== 'undefined' ? window.scrollY : 0;
    const handoff = handoffRef.current;
    handoffRef.current = null;
    const prevFrame = displayedRef.current;
    setUnderPreview(null);

    if (!prev.pushed && pushedNow) {
      setOutgoing(null);
      setDisplayed({ tab: activeTab, routes });
      setMotion({ kind: 'push-stage', scrollY });
    } else if (prev.pushed && pushedNow) {
      const popping = isBackStep(prev.tab, activeTab, {
        profileReturnTab,
        postReturnTab,
        noticeReturnTab,
        pushReturnTab,
        chatSettingsReturn,
        savedReturnTab,
        personReturnTab,
      });
      setOutgoing(prevFrame);
      setDisplayed({ tab: activeTab, routes });
      setMotion(
        popping ? { kind: 'pop-nested', scrollY, handoff } : { kind: 'push-nested', scrollY }
      );
    } else if (prev.pushed && !pushedNow) {
      setOutgoing(prevFrame);
      setDisplayed(null);
      setMotion({ kind: 'pop-stage', scrollY, handoff });
    } else {
      setOutgoing(null);
      setDisplayed(null);
      setMotion({ kind: 'idle-primary' });
    }
  } else if (pushedNow && displayed) {
    // Live workspace updates while a pushed screen is at rest.
    if (displayed.routes !== routes) setDisplayed({ tab: activeTab, routes });
  }

  // Settings pushes have no screen-level Escape owner. Claim it before a
  // retained Info page, but never dismiss the page beneath a live modal.
  useEffect(() => {
    if (!activeTab.startsWith('settings')) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented || topModal()) return;
      event.preventDefault(); event.stopImmediatePropagation(); onShellBack();
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, [activeTab, onShellBack]);

  // Resume guard: if Android WebView paused mid-flight (or mid edge-swipe), drop
  // every frozen/animating layer immediately so the live screen is painted.
  useEffect(() => {
    const settleOnResume = () => {
      for (const el of [stageRef.current, frontRef.current, outgoingRef.current, underPreviewRef.current]) {
        el?.getAnimations().forEach((a) => a.cancel());
        clearDragStyles(el);
      }
      const stage = stageRef.current;
      if (stage) {
        delete stage.dataset.motion;
        stage.style.removeProperty('--under-scroll');
        stage.dataset.resting = displayedRef.current ? 'true' : 'false';
      }
      handoffRef.current = null;
      setOutgoing(null);
      setUnderPreview(null);
      setMotion(displayedRef.current ? { kind: 'idle-pushed' } : { kind: 'idle-primary' });
    };
    window.addEventListener('gsu:app-resumed', settleOnResume);
    return () => window.removeEventListener('gsu:app-resumed', settleOnResume);
  }, [stageRef]);

  useLayoutEffect(() => {
    const stage = stageRef.current;
    const front = frontRef.current;
    const out = outgoingRef.current;
    const narrow = typeof window !== 'undefined' && window.matchMedia('(max-width: 999px)').matches;
    const animate = !reducedMotion && narrow;
    const { pageMs, pushEase, popEase } = readMotionLadder();
    let cancelled = false;
    const activeAnimations: Animation[] = [];

    if (motion.kind === 'idle-primary') {
      if (stage) {
        stage.getAnimations().forEach((a) => a.cancel());
        clearDragStyles(stage);
        delete stage.dataset.motion;
        stage.style.removeProperty('--under-scroll');
        stage.dataset.resting = 'false';
      }
      return;
    }

    if (motion.kind === 'idle-pushed') {
      if (stage) {
        clearDragStyles(stage);
        delete stage.dataset.motion;
        stage.style.removeProperty('--under-scroll');
        stage.dataset.resting = 'true';
      }
      return;
    }

    if (motion.kind === 'push-stage') {
      setOutgoing(null);
      if (reducedMotion && narrow) {
        if (stage) stage.dataset.resting = 'true';
        const fade = front?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: REDUCE_FADE_MS, easing: 'ease-out', fill: 'none' });
        const settle = () => { if (!cancelled) setMotion({ kind: 'idle-pushed' }); };
        const t = window.setTimeout(settle, REDUCE_FADE_MS + 20);
        fade?.finished.catch(() => undefined).then(settle);
        return () => { cancelled = true; window.clearTimeout(t); fade?.cancel(); };
      }
      if (!animate) {
        if (stage) stage.dataset.resting = 'true';
        return;
      }
      // Keep the frozen stage painted underneath only for the page-step flight.
      freezeStage(motion.scrollY);
      const incoming = front?.animate(
        [{ transform: 'translate3d(100%,0,0)' }, { transform: 'translate3d(0,0,0)' }],
        { duration: pageMs, easing: pushEase },
      );
      if (incoming) activeAnimations.push(incoming);
      const settle = () => {
        if (cancelled) return;
        incoming?.cancel();
        if (stage) {
          stage.getAnimations().forEach((a) => a.cancel());
          clearDragStyles(stage);
          delete stage.dataset.motion;
          stage.style.removeProperty('--under-scroll');
          stage.dataset.resting = 'true';
        }
        // Drop .gx-push-enter from the DOM node so a later background pause can
        // never park the resting screen at its `from { translateX(100%) }` frame.
        setMotion({ kind: 'idle-pushed' });
      };
      // Hard settle even if WebView pauses animations before `finished` resolves.
      const settleTimer = window.setTimeout(settle, pageMs + 50);
      if (stage) {
        stage.dataset.resting = 'false';
        const anim = stage.animate(
          [
            { transform: 'translate3d(0%, 0, 0)' },
            { transform: 'translate3d(-28%, 0, 0)' },
          ],
          { duration: pageMs, easing: pushEase }
        );
        activeAnimations.push(anim);
        const dm = ensureDimOverlay(stage);
        const dmAnim = dm?.animate([{ opacity: 0 }, { opacity: 0.16 }], { duration: pageMs, easing: pushEase });
        if (dmAnim) activeAnimations.push(dmAnim);
        anim.finished.catch(() => undefined).then(settle);
      }
      return () => {
        cancelled = true;
        window.clearTimeout(settleTimer);
        activeAnimations.forEach((animation) => animation.cancel());
      };
    }

    if (motion.kind === 'push-nested') {
      if (stage) stage.dataset.resting = 'true';
      if (reducedMotion && narrow) {
        setOutgoing(null);
        const fade = front?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: REDUCE_FADE_MS, easing: 'ease-out', fill: 'none' });
        const settle = () => { if (!cancelled) setMotion({ kind: 'idle-pushed' }); };
        const t = window.setTimeout(settle, REDUCE_FADE_MS + 20);
        fade?.finished.catch(() => undefined).then(settle);
        return () => { cancelled = true; window.clearTimeout(t); fade?.cancel(); };
      }
      const incoming = animate
        ? front?.animate(
            [{ transform: 'translate3d(100%,0,0)' }, { transform: 'translate3d(0,0,0)' }],
            { duration: pageMs, easing: pushEase },
          )
        : undefined;
      if (incoming) activeAnimations.push(incoming);
      const settle = () => {
        if (cancelled) return;
        incoming?.cancel();
        clearDragStyles(out);
        setOutgoing(null);
        setMotion({ kind: 'idle-pushed' });
      };
      if (out && animate) {
        out.style.setProperty('--frozen-scroll', `${Math.round(motion.scrollY)}px`);
        const settleTimer = window.setTimeout(settle, pageMs + 50);
        const anim = out.animate(
          [
            { transform: 'translate3d(0%, 0, 0)' },
            { transform: 'translate3d(-28%, 0, 0)' },
          ],
          { duration: pageMs, easing: pushEase }
        );
        activeAnimations.push(anim);
        const dm = ensureDimOverlay(out);
        const dmAnim = dm?.animate([{ opacity: 0 }, { opacity: 0.16 }], { duration: pageMs, easing: pushEase });
        if (dmAnim) activeAnimations.push(dmAnim);
        anim.finished.catch(() => undefined).then(settle);
        return () => {
          cancelled = true;
          window.clearTimeout(settleTimer);
          activeAnimations.forEach((animation) => animation.cancel());
          clearDragStyles(out);
        };
      }
      settle();
      return () => {
        cancelled = true;
        activeAnimations.forEach((animation) => animation.cancel());
      };
    }

    if (motion.kind === 'pop-stage' || motion.kind === 'pop-nested') {
      const toStage = motion.kind === 'pop-stage';
      const p = motion.handoff?.progress ?? 0;
      const width = typeof window !== 'undefined' ? window.innerWidth : 390;
      const remainingMs = motion.handoff
        ? Math.min(
            pageMs,
            Math.max(130, Math.round(((1 - p) * width) / Math.max(1.1, motion.handoff.velocity)))
          )
        : pageMs;

      if (stage) {
        stage.getAnimations().forEach((a) => a.cancel());
        clearDragStyles(stage);
        stage.style.removeProperty('--under-scroll');
        if (toStage) {
          delete stage.dataset.motion;
          stage.dataset.resting = 'false';
        } else {
          delete stage.dataset.motion;
          stage.dataset.resting = 'true';
        }
      }
      if (out) out.style.setProperty('--frozen-scroll', `${Math.round(motion.scrollY)}px`);
      clearDragStyles(out);

      const under = toStage ? stage : front;
      if (reducedMotion && narrow) {
        setOutgoing(null);
        setUnderPreview(null);
        const fade = under?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: REDUCE_FADE_MS, easing: 'ease-out', fill: 'none' });
        const settle = () => { if (!cancelled) setMotion({ kind: toStage ? 'idle-primary' : 'idle-pushed' }); };
        const t = window.setTimeout(settle, REDUCE_FADE_MS + 20);
        fade?.finished.catch(() => undefined).then(settle);
        return () => { cancelled = true; window.clearTimeout(t); fade?.cancel(); };
      }

      if (!animate) {
        setOutgoing(null);
        return;
      }

      const animations: Animation[] = [];
      if (out) {
        clearDragStyles(out);
        animations.push(
          out.animate(
            [
              {
                transform: `translate3d(${(p * 100).toFixed(3)}%, 0, 0)`,
                boxShadow: p > 0 ? '-18px 0 40px rgba(0, 0, 0, 0.16)' : 'none',
              },
              {
                transform: 'translate3d(100%, 0, 0)',
                boxShadow: '-18px 0 40px rgba(0, 0, 0, 0.16)',
                offset: 0.85,
              },
              { transform: 'translate3d(100%, 0, 0)', boxShadow: 'none' },
            ],
            { duration: remainingMs, easing: popEase }
          )
        );
      }
      if (under) {
        clearDragStyles(under);
        animations.push(
          under.animate(
            [
              { transform: `translate3d(${(-28 * (1 - p)).toFixed(3)}%, 0, 0)` },
              { transform: 'translate3d(0%, 0, 0)' },
            ],
            {
              duration: motion.handoff ? remainingMs + 40 : pageMs,
              easing: popEase,
            }
          )
        );
        const dm = ensureDimOverlay(under);
        if (dm) {
          animations.push(
            dm.animate(
              [{ opacity: 0.16 * (1 - p) }, { opacity: 0 }],
              {
                duration: motion.handoff ? remainingMs + 40 : pageMs,
                easing: popEase,
              }
            )
          );
        }
      }
      const settlePop = () => {
        if (cancelled) return;
        animations.forEach((a) => a.cancel());
        clearDragStyles(under);
        setOutgoing(null);
        setUnderPreview(null);
        setMotion({ kind: toStage ? 'idle-primary' : 'idle-pushed' });
      };
      const popTimer = window.setTimeout(settlePop, remainingMs + 90);
      Promise.allSettled(animations.map((a) => a.finished)).then(settlePop);
      return () => {
        cancelled = true;
        window.clearTimeout(popTimer);
        animations.forEach((a) => a.cancel());
        clearDragStyles(under);
      };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [motion, reducedMotion]);

  if (!displayed && !outgoing) return null;

  const popping = motion.kind === 'pop-stage' || motion.kind === 'pop-nested';
  const nestedUnder =
    motion.kind === 'pop-nested' ||
    (motion.kind === 'push-nested' && Boolean(outgoing)) ||
    Boolean(underPreview);

  return (
    <main
      aria-label="Detail screen"
      className={`relative flex w-full flex-1 flex-col bg-transparent ${
        nestedUnder ? 'min-h-[100dvh]' : ''
      }`}
      data-push-motion={motion.kind}
    >
      {displayed && (
        <div
          ref={frontRef}
          key={displayed.tab}
          data-push-layer="front"
          className={`${bodyClass(displayed.tab)} ${
            motion.kind === 'push-stage' || motion.kind === 'push-nested' ? 'gx-push-enter' : ''
          }`}
          style={
            nestedUnder
              ? {
                  position: 'absolute',
                  inset: 0,
                  zIndex: popping ? 1 : 2,
                  background: 'var(--bg)',
                }
              : undefined
          }
        >
          <PushedHeader
            tab={displayed.tab}
            hidden={displayed.tab === 'post' && sheetOpen}
            personName={displayed.routes.activePerson?.fullName ?? 'Profile'}
            postTitle={displayed.routes.confessions.find(post => post.id === displayed.routes.activePostId)?.postAs === 'anonymous' ? 'Whisper' : 'Post'}
            currentUser={currentUser}
            onOpenProfile={onOpenProfile}
            onOpenLink={onOpenLink}
            onShellBack={onShellBack}
            onNavigateTab={onNavigateTab}
            onAddSchedule={onAddSchedule}
            onShareMaterials={onShareMaterials}
            onAddCourse={onAddCourse}
            pendingCount={pendingCount}
            noticeReturnTab={noticeReturnTab}
            postReturnTab={postReturnTab}
            savedReturnTab={savedReturnTab}
            pushReturnTab={pushReturnTab}
          />
          <PushedRoutes {...displayed.routes} activeTab={displayed.tab} onAddSchedule={onAddSchedule} onOpenFocusRoom={onOpenFocusRoom} />
        </div>
      )}

      {underPreview && (
        <div
          ref={underPreviewRef}
          data-push-layer="preview"
          inert
          aria-hidden="true"
          className={`gx-frozen-layer gx-nested-under ${bodyClass(underPreview.tab)}`}
        >
          <div className="gx-frozen-scroll">
            <PushedHeader
              frozen
              tab={underPreview.tab}
              personName={underPreview.routes.activePerson?.fullName ?? 'Profile'}
              postTitle={underPreview.routes.confessions.find(post => post.id === underPreview.routes.activePostId)?.postAs === 'anonymous' ? 'Whisper' : 'Post'}
              currentUser={currentUser}
              onOpenProfile={onOpenProfile}
              onOpenLink={onOpenLink}
              onShellBack={() => undefined}
              onNavigateTab={() => undefined}
              onAddSchedule={() => undefined}
              onShareMaterials={() => undefined}
              onAddCourse={() => undefined}
              pendingCount={pendingCount}
              noticeReturnTab={noticeReturnTab}
              postReturnTab={postReturnTab}
              savedReturnTab={savedReturnTab}
              pushReturnTab={pushReturnTab}
            />
            <PushedRoutes {...underPreview.routes} activeTab={underPreview.tab} onAddSchedule={onAddSchedule} onOpenFocusRoom={onOpenFocusRoom} frozen />
          </div>
        </div>
      )}

      {outgoing && (
        <div
          ref={outgoingRef}
          data-push-layer="outgoing"
          inert
          aria-hidden="true"
          className={`gx-frozen-layer ${bodyClass(outgoing.tab)} ${
            popping ? 'gx-pop-front' : 'gx-nested-under'
          }`}
        >
          <div className="gx-frozen-scroll">
            <PushedHeader
              frozen
              tab={outgoing.tab}
              personName={outgoing.routes.activePerson?.fullName ?? 'Profile'}
              postTitle={outgoing.routes.confessions.find(post => post.id === outgoing.routes.activePostId)?.postAs === 'anonymous' ? 'Whisper' : 'Post'}
              currentUser={currentUser}
              onOpenProfile={onOpenProfile}
              onOpenLink={onOpenLink}
              onShellBack={() => undefined}
              onNavigateTab={() => undefined}
              onAddSchedule={() => undefined}
              onShareMaterials={() => undefined}
              onAddCourse={() => undefined}
              pendingCount={pendingCount}
              noticeReturnTab={noticeReturnTab}
              postReturnTab={postReturnTab}
              savedReturnTab={savedReturnTab}
              pushReturnTab={pushReturnTab}
            />
            <PushedRoutes {...outgoing.routes} activeTab={outgoing.tab} onAddSchedule={onAddSchedule} onOpenFocusRoom={onOpenFocusRoom} frozen />
          </div>
        </div>
      )}
    </main>
  );
}

function bodyClass(tab: AppTab): string {
  if (tab === 'search' || tab === 'new-group') return 'flex w-full flex-1 flex-col';
  if (tab === 'notifications') return 'flex w-full flex-1 flex-col';
  // Pushed screens hide the floating primary tab bar; keep side padding so
  // `-mx-4` full-width blocks inside PostScreen never clip off the right edge.
  if (tab === 'post') return 'mx-auto flex w-full max-w-[720px] flex-1 flex-col px-4 pb-8 pt-1';
  return VIEW_PADDING;
}

interface PushedHeaderProps {
  tab: AppTab;
  hidden?: boolean;
  personName: string;
  postTitle: 'Post' | 'Whisper';
  frozen?: boolean;
  currentUser: AppUser;
  onOpenProfile: () => void;
  onOpenLink: (link: string | null) => void;
  onShellBack: () => void;
  onNavigateTab: (tab: AppTab) => void;
  onAddSchedule: () => void;
  onShareMaterials: () => void;
  onAddCourse: () => void;
  pendingCount: number;
  noticeReturnTab: 'campus' | 'pulse' | 'search' | 'notifications' | 'settings';
  postReturnTab: 'pulse' | 'search' | 'notifications' | 'profile' | 'settings/saved' | 'person';
  savedReturnTab: 'profile' | 'settings';
  pushReturnTab: 'campus' | 'explore';
}

function PushedHeader({
  tab,
  hidden = false,
  frozen = false,
  currentUser,
  onOpenProfile,
  onOpenLink,
  onShellBack,
  onNavigateTab,
  onAddSchedule,
  onShareMaterials,
  onAddCourse,
  pendingCount,
  postReturnTab,
  savedReturnTab,
  noticeReturnTab,
  pushReturnTab,
  personName,
  postTitle,
}: PushedHeaderProps) {
  if (tab === 'announcements') {
    return (
      <ScreenHeader
        shellBackAttr={!frozen}
        title="Notice Board"
        user={currentUser}
        onOpenProfile={onOpenProfile}
        onOpenLink={onOpenLink}
        onBack={onShellBack}
        backLabel={`Back to ${noticeReturnTab === 'notifications' ? 'Notifications' : noticeReturnTab === 'search' ? 'Search' : noticeReturnTab === 'pulse' ? 'Pulse' : noticeReturnTab === 'settings' ? 'Settings' : 'Campus'}`}
        actions={<div className="glass ds-header-capsule">
          <button type="button" aria-label="Search notices" onClick={() => { haptic('light'); window.dispatchEvent(new Event('gsu:notice-search')); }} className="grid h-11 w-11 place-items-center rounded-full">
            <Search className="h-[21px] w-[21px]" strokeWidth={2.4} aria-hidden="true" />
          </button>
        </div>}
      />
    );
  }
  if (tab === 'person') {
    return <ScreenHeader shellBackAttr={!frozen} title={personName} variant="compact" user={currentUser} onOpenProfile={onOpenProfile} hideAvatar onOpenLink={onOpenLink} onBack={onShellBack} backLabel="Back to previous screen" actions={<button type="button" onClick={() => window.dispatchEvent(new Event('gsu:person-more'))} aria-label="More profile actions" className="grid h-11 w-11 place-items-center rounded-full text-ink-2"><MoreHorizontal className="h-5 w-5" aria-hidden="true" /></button>} />;
  }
  if (hidden) return null;
  if (tab === 'post') {
    return (
      <ScreenHeader
        shellBackAttr={!frozen}
        title={postTitle}
        variant="compact"
        user={currentUser}
        onOpenProfile={onOpenProfile}
        hideAvatar
        onOpenLink={onOpenLink}
        onBack={onShellBack}
        backLabel={postReturnTab === 'settings/saved' ? 'Back to Saved' : postReturnTab === 'profile' ? 'Back to Profile' : postReturnTab === 'person' ? 'Back to person' : postReturnTab === 'notifications' ? 'Back to Notifications' : postReturnTab === 'search' ? 'Back to Search' : 'Back to Pulse'}
        actions={<div className="glass ds-header-capsule"><button type="button" aria-label="More post actions" onClick={() => window.dispatchEvent(new Event('gsu:post-more'))} className="grid h-11 w-11 place-items-center rounded-full text-ink-2"><MoreHorizontal className="h-5 w-5" aria-hidden="true" /></button></div>}
      />
    );
  }
  if (tab === 'timetable') {
    return (
      <ScreenHeader
        shellBackAttr={!frozen}
        title="Timetable"
        user={currentUser}
        onOpenProfile={onOpenProfile}
        onOpenLink={onOpenLink}
        onBack={onShellBack}
        backLabel="Back to Campus"
        actions={
          <div className="glass ds-header-capsule">
            <button
              type="button"
              onClick={() => {
                haptic('light');
                onAddSchedule();
              }}
              aria-label="Add to schedule"
              className="gx-press grid h-11 w-11 shrink-0 place-items-center rounded-full"
            >
              <Plus className="h-[22px] w-[22px]" aria-hidden="true" />
            </button>
          </div>
        }
      />
    );
  }
  if (tab === 'calendar') {
    return (
      <ScreenHeader
        shellBackAttr={!frozen}
        title="Calendar"
        user={currentUser}
        onOpenProfile={onOpenProfile}
        onOpenLink={onOpenLink}
        onBack={onShellBack}
        backLabel="Back to Campus"
        actions={
          <button
            type="button"
            onClick={() => {
              haptic('light');
              onAddSchedule();
            }}
            aria-label="Add to schedule"
            className="gx-press grid h-11 w-11 shrink-0 place-items-center rounded-full"
          >
            <span className="glass grid h-[42px] w-[42px] place-items-center rounded-full text-ink">
              <Plus className="h-[22px] w-[22px]" aria-hidden="true" />
            </span>
          </button>
        }
      />
    );
  }
  if (tab === 'library' || tab === 'academics') {
    return (
      <ScreenHeader
        shellBackAttr={!frozen}
        title="Library"
        user={currentUser}
        onOpenProfile={onOpenProfile}
        onOpenLink={onOpenLink}
        onBack={onShellBack}
        backLabel="Back to Campus"
        actions={
          <div className="glass ds-header-capsule">
            <button
              type="button"
              onClick={() => {
                haptic('light');
                onShareMaterials();
              }}
              aria-label="Upload material"
              className="gx-press inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-brand-fill px-4 text-[14px] font-bold text-on-brand"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              Upload
            </button>
          </div>
        }
      />
    );
  }
  if (tab === 'gpa') {
    return (
      <ScreenHeader
        shellBackAttr={!frozen}
        title="GPA calculator"
        user={currentUser}
        onOpenProfile={onOpenProfile}
        onOpenLink={onOpenLink}
        onBack={onShellBack}
        backLabel="Back to Campus"
        actions={
          <div className="glass ds-header-capsule">
            <button
              type="button"
              onClick={() => {
                haptic('light');
                onAddCourse();
              }}
              aria-label="Add course"
              className="gx-press grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink"
            >
              <Plus className="h-[22px] w-[22px]" aria-hidden="true" />
            </button>
          </div>
        }
      />
    );
  }
  if (tab === 'partners') {
    return (
      <ScreenHeader
        shellBackAttr={!frozen}
        title="Study partners"
        user={currentUser}
        onOpenProfile={onOpenProfile}
        onOpenLink={onOpenLink}
        onBack={onShellBack}
        backLabel={pushReturnTab === 'explore' ? 'Back to Explore' : 'Back to Campus'}
      />
    );
  }
  if (tab === 'attendance') {
    return (
      <ScreenHeader
        shellBackAttr={!frozen}
        title="My attendance"
        /* Design 383: compact bar only — no Large Title under it, and the bare
           green chevron rather than the shell's glass circle. */
        variant="compact"
        plainBack
        user={currentUser}
        onOpenProfile={onOpenProfile}
        onOpenLink={onOpenLink}
        onBack={onShellBack}
        backLabel="Back to Campus"
      />
    );
  }
  if (tab === 'profile') {
    return (
      <ScreenHeader
        shellBackAttr={!frozen}
        title="Me"
        variant="compact"
        user={currentUser}
        onOpenProfile={onOpenProfile}
        hideAvatar
        onOpenLink={onOpenLink}
        actions={
          <button
            type="button"
            onClick={() => {
              haptic('light');
              onNavigateTab('settings');
            }}
            aria-label="Profile settings"
            className="gx-press grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink transition-colors hover:bg-fill"
          >
            <Settings className="h-[22px] w-[22px]" aria-hidden="true" />
          </button>
        }
        onBack={onShellBack}
        backLabel="Back"
      />
    );
  }
  if (tab === 'settings/saved') {
    return (
      <ScreenHeader shellBackAttr={!frozen} title="Saved" variant="compact" user={currentUser} hideAvatar onOpenProfile={onOpenProfile} onOpenLink={onOpenLink} onBack={onShellBack} backLabel={savedReturnTab === 'profile' ? 'Back to Profile' : 'Back to Settings'} />
    );
  }
  if (tab === 'settings/applock' || tab === 'settings/applock-why') {
    return (
      <nav className="door door-nav" aria-label="Page header">
        <div className="door-nav-inner">
          <button
            type="button"
            className="door-back hit-44"
            data-shell-back={frozen ? undefined : 'true'}
            onClick={onShellBack}
            aria-label={tab === 'settings/applock' ? 'Back to Privacy & access' : 'Back'}
          >
            <ChevronLeft size={24} strokeWidth={2.4} aria-hidden="true" />
            {tab === 'settings/applock' ? <span>Privacy</span> : null}
          </button>
          {tab === 'settings/applock' ? <span className="door-nav-title">App Lock</span> : null}
        </div>
      </nav>
    );
  }
  if (tab === 'settings' || tab.startsWith('settings/') || tab === 'review') {
    return (
      <ScreenHeader
        shellBackAttr={!frozen}
        title={
          tab === 'settings'
            ? 'Settings'
            : tab === 'review'
            ? 'Verification'
            : SETTINGS_PAGE_TITLES[tab.slice('settings/'.length) as SettingsSubpage]
        }
        subtitle={tab === 'review' ? currentUser.role === 'class_rep' ? `Showing ${formatCompactLevelLabel(currentUser.level)} ${currentUser.department} only` : 'All departments' : undefined}
        variant={tab === 'settings' || tab.startsWith('settings/') ? 'large' : 'compact'}
        user={currentUser}
        onOpenProfile={onOpenProfile}
        hideAvatar
        onOpenLink={onOpenLink}
        onBack={onShellBack}
        backLabel={tab === 'settings' ? 'Back' : 'Back to Settings'}
      />
    );
  }
  return null;
}
