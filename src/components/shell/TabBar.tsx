import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Compass,
  EyeOff,
  GraduationCap,
  Home,
  Megaphone,
  MessageCircle,
  PenLine,
  Plus,
  Search,
  Users,
} from 'lucide-react';
import { haptic } from '../../lib/haptics';
import { featureEnabled } from '../../lib/featureFlags';
import type { PrimaryTab } from '../../lib/tabNavigation';
import { focusRing } from '../ui/styles';
import { GlassBend } from '../system/GlassBend';

/**
 * The four destinations, in the design's order: Home · Explore · Chats · Campus,
 * with Create as the middle slot of the same capsule (design kit, TabBar).
 * `pulse` stays the id of the Home tab so that every link, saved session and
 * back-stack entry that already points at it keeps working.
 */
export const PRIMARY_TAB_ITEMS: ReadonlyArray<{
  id: PrimaryTab;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number; fill?: string }>;
  /** The design fills Home and Chats when they are the current tab. */
  fillsWhenActive?: boolean;
}> = [
  { id: 'pulse', label: 'Home', icon: Home, fillsWhenActive: true },
  { id: 'explore', label: 'Explore', icon: Compass },
  { id: 'chats', label: 'Chats', icon: MessageCircle, fillsWhenActive: true },
  { id: 'campus', label: 'Campus', icon: GraduationCap },
];

/** Slot order inside the capsule: two tabs, Create, the other two. */
const SLOT_ORDER: ReadonlyArray<PrimaryTab | 'create'> = ['pulse', 'explore', 'create', 'chats', 'campus'];

export type TabQuickAction =
  | 'post'
  | 'whisper'
  | 'moment'
  | 'search'
  | 'chat'
  | 'group'
  | 'checkin'
  | 'timetable'
  | 'notices'
  | 'partners';

const TAB_QUICK_MENUS: Record<PrimaryTab, Array<{ action: TabQuickAction; label: string; icon: React.ComponentType<{ className?: string }> }>> = {
  pulse: [
    { action: 'post', label: 'New post', icon: PenLine },
    { action: 'whisper', label: 'Whisper', icon: EyeOff },
    { action: 'search', label: 'Search', icon: Search },
  ],
  chats: [
    { action: 'chat', label: 'New chat', icon: MessageCircle },
    { action: 'group', label: 'New group', icon: Users },
  ],
  campus: [
    { action: 'checkin', label: 'Check in', icon: CheckCircle2 },
    { action: 'timetable', label: 'Timetable', icon: GraduationCap },
    { action: 'notices', label: 'Notices', icon: Megaphone },
  ],
  explore: [
    { action: 'partners', label: 'Study partners', icon: Users },
    { action: 'search', label: 'Search campus', icon: Search },
  ],
};

/** Rim bands for the painted bend copy: the smear concentrates at the rounded
 *  edge and fades in from about a third of the bar height, so the middle of
 *  the bar stays calm while the rim reads bent. Static gradients only, so the
 *  layer costs no extra per-frame work beyond the bend it already paints. */
const TAB_BEND_MASK =
  'linear-gradient(to bottom, #000 0 12px, transparent 34px), linear-gradient(to top, #000 0 12px, transparent 34px), linear-gradient(to right, #000 0 12px, transparent 34px), linear-gradient(to left, #000 0 12px, transparent 34px)';

const FAB_QUICK_MENU: Array<{ action: TabQuickAction; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { action: 'post', label: 'Post', icon: PenLine },
  { action: 'whisper', label: 'Whisper', icon: EyeOff },
  { action: 'moment', label: 'Moment', icon: Camera },
  { action: 'chat', label: 'New chat', icon: MessageCircle },
];

interface TabBarProps {
  activeTab: PrimaryTab | null;
  onSelect: (tab: PrimaryTab) => void;
  onCreate: () => void;
  onQuickAction?: (action: TabQuickAction) => void;
  unreadChats: number;
  campusAttention?: boolean;
  /** Immersive screens (chat thread, admin): slides out instead of unmounting. */
  hidden?: boolean;
  /**
   * True only while a ROOT tab pane is showing. The zip minimises on scroll
   * only there (`!APP.stack.length`): a pushed screen keeps the full tab bar.
   */
  minimisable?: boolean;
}

/**
 * Final §4.1 / §3.3 floating Liquid Glass tab capsule + detached green `+`.
 */
export const TabBar: React.FC<TabBarProps> = ({
  activeTab,
  onSelect,
  onCreate,
  onQuickAction,
  unreadChats,
  campusAttention = false,
  hidden = false,
  minimisable = false,
}) => {
  const [minimised, setMinimised] = useState(false);
  const [quickMenu, setQuickMenu] = useState<PrimaryTab | 'fab' | null>(null);
  const navRef = useRef<HTMLElement | null>(null);
  const thumbRef = useRef<HTMLSpanElement | null>(null);
  const dragRef = useRef<{ pointerId: number; x: number; active: boolean } | null>(null);
  const longPressRef = useRef<number | null>(null);
  const suppressClickRef = useRef(false);
  const activeIndex = PRIMARY_TAB_ITEMS.findIndex((item) => item.id === activeTab);
  const glideRef = useRef<HTMLSpanElement | null>(null);
  const previousIndexRef = useRef(activeIndex);

  const clearLongPress = () => {
    if (longPressRef.current !== null) {
      window.clearTimeout(longPressRef.current);
      longPressRef.current = null;
    }
  };

  useEffect(() => () => clearLongPress(), []);
  useEffect(() => {
    if (hidden) setQuickMenu(null);
  }, [hidden]);

  useEffect(() => {
    if (!quickMenu) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setQuickMenu(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [quickMenu]);

  useEffect(() => {
    const previous = previousIndexRef.current;
    previousIndexRef.current = activeIndex;
    if (previous < 0 || activeIndex < 0 || previous === activeIndex) return;
    /*
     * Old shell motion, removed: this effect stretched the pill horizontally by a distance-aware
     * factor over 540 ms on SPRING_DEFAULT. Nothing in docs/motion prints that — a squash of the
     * selection lens is not one of the pack's two press languages, and 540 ms is over the
     * chapter's ceiling. The pattern's own bottom-bar half is: "icon pops 1 → 1.22 → 1 and
     * thickens its stroke", 320 ms (02-pattern-library.md · `tabs`). The stroke thickening the
     * design already draws (2.2 → 2.4) stays as it is; the pop is this class, added for the
     * duration of one animation and taken off again so nothing is left holding a layer. Under
     * either reduced-motion setting the rule resolves to `animation: none` — the twin the pack
     * prints ("no icon pop"), so the plate never sees a half-played pop either.
     */
    const reduce =
      document.documentElement.dataset.reduceMotion === 'true' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;
    const host = navRef.current?.querySelector<HTMLElement>(`[data-tab-icon="${PRIMARY_TAB_ITEMS[activeIndex]?.id}"]`);
    if (!host) return;
    const cls = 'hm-m-pop';
    host.classList.add(cls);
    const off = () => host.classList.remove(cls);
    host.addEventListener('animationend', off, { once: true });
    const timer = window.setTimeout(off, 400);
    return () => {
      window.clearTimeout(timer);
      off();
    };
  }, [activeIndex]);

  useEffect(() => {
    if (hidden || !minimisable) {
      setMinimised(false);
      return;
    }
    let raf = 0;
    let lastElement: EventTarget | null = null;
    let lastY = 0;
    const update = (event: Event) => {
      raf = 0;
      const target = event.target;
      const y =
        target instanceof HTMLElement && target !== document.documentElement && target !== document.body
          ? target.scrollTop
          : window.scrollY;
      if (target !== lastElement) {
        lastElement = target;
        lastY = y;
      }
      const delta = y - lastY;
      if (Math.abs(delta) > 6) {
        setMinimised(y > 90 && delta > 0);
        lastY = y;
      } else if (y <= 90) {
        setMinimised(false);
        lastY = y;
      }
    };
    let pending: Event | null = null;
    const onScroll = (event: Event) => {
      pending = event;
      if (!raf) raf = requestAnimationFrame(() => pending && update(pending));
    };
    document.addEventListener('scroll', onScroll, { passive: true, capture: true });
    return () => {
      document.removeEventListener('scroll', onScroll, true);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [hidden, minimisable]);

  const startTabLongPress = (target: PrimaryTab | 'fab') => {
    if (!onQuickAction) return;
    clearLongPress();
    longPressRef.current = window.setTimeout(() => {
      longPressRef.current = null;
      suppressClickRef.current = true;
      window.setTimeout(() => { suppressClickRef.current = false; }, 350);
      haptic('medium');
      setQuickMenu(target);
    }, 450);
  };

  const startThumbDrag = (event: React.PointerEvent<HTMLElement>) => {
    if (minimised || event.button !== 0) return;
    dragRef.current = { pointerId: event.pointerId, x: event.clientX, active: false };
  };

  const moveThumbDrag = (event: React.PointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    const nav = navRef.current;
    const thumb = thumbRef.current;
    if (!drag || !nav || !thumb || drag.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    if (Math.abs(dx) > 7) clearLongPress();
    if (!drag.active && Math.abs(dx) < 7) return;
    if (!drag.active) {
      drag.active = true;
      nav.dataset.dragging = 'true';
      nav.setPointerCapture(event.pointerId);
      haptic('light');
    }
    event.preventDefault();
    const slot = (nav.clientWidth - 10) / PRIMARY_TAB_ITEMS.length;
    const x = Math.max(0, Math.min(slot * (PRIMARY_TAB_ITEMS.length - 1), activeIndex * slot + dx));
    thumb.style.transition = 'none';
    thumb.style.transform = `translateX(${(x / Math.max(1, slot)) * 100}%) scale(1.08, 1.05)`;
  };

  const endThumbDrag = (event: React.PointerEvent<HTMLElement>) => {
    clearLongPress();
    const drag = dragRef.current;
    const nav = navRef.current;
    const thumb = thumbRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    if (!drag.active || !nav || !thumb) return;
    delete nav.dataset.dragging;
    if (nav.hasPointerCapture(event.pointerId)) nav.releasePointerCapture(event.pointerId);
    const slot = (nav.clientWidth - 10) / PRIMARY_TAB_ITEMS.length;
    const localX = event.clientX - nav.getBoundingClientRect().left - 5;
    const next = Math.max(0, Math.min(PRIMARY_TAB_ITEMS.length - 1, Math.round((localX - slot / 2) / slot)));
    thumb.style.transition = '';
    thumb.style.transform = `translateX(${Math.max(0, activeIndex) * 100}%)`;
    suppressClickRef.current = true;
    window.setTimeout(() => { suppressClickRef.current = false; }, 120);
    if (PRIMARY_TAB_ITEMS[next]?.id !== activeTab) {
      haptic('light');
      onSelect(PRIMARY_TAB_ITEMS[next].id);
    }
  };

  // A quick action for a switched-off feature is not offered (real fix from main #309).
  const quickItems = (quickMenu === 'fab' ? FAB_QUICK_MENU : quickMenu ? TAB_QUICK_MENUS[quickMenu] : null)?.filter((item) => {
    if (item.action === 'moment') return featureEnabled('moments');
    if (item.action === 'post' || item.action === 'whisper') return featureEnabled('confessions');
    if (item.action === 'checkin') return featureEnabled('class_checkin');
    return true;
  }) ?? null;

  return (
    <>
      {quickMenu && quickItems && !hidden && (
        <div className="fixed inset-0 z-[55] min-[1000px]:hidden" onClick={() => setQuickMenu(null)}>
          <div className="mx-auto flex h-full w-full max-w-[560px] items-end justify-end px-3.5 pb-[calc(max(22px,env(safe-area-inset-bottom,0px))+78px)]">
            <div
              role="menu"
              aria-label={quickMenu === 'fab' ? 'Quick create' : `${quickMenu} quick actions`}
              onClick={(e) => e.stopPropagation()}
              className={`gx-menu-pop glass-strong w-[216px] overflow-hidden rounded-[22px] p-1.5 shadow-float ${
                quickMenu === 'fab' ? 'ml-auto' : 'mr-auto'
              }`}
              style={{
                transformOrigin: quickMenu === 'fab' ? '90% 100%' : '20% 100%',
              }}
            >
              {quickItems.map((entry) => {
                const QIcon = entry.icon;
                return (
                  <button
                    key={entry.action}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      haptic('light');
                      setQuickMenu(null);
                      onQuickAction?.(entry.action);
                    }}
                    className={`gx-press flex min-h-[44px] w-full items-center gap-2.5 rounded-[14px] px-3 text-left text-[15px] font-medium text-ink hover:bg-fill ${focusRing}`}
                  >
                    <QIcon className="h-[18px] w-[18px] shrink-0 text-brand" aria-hidden="true" />
                    <span>{entry.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <div
        aria-hidden={hidden || undefined}
        inert={hidden}
        className={`hm-dock gx-dock-motion pointer-events-none fixed inset-x-0 bottom-0 z-40 min-[1000px]:hidden ${
          hidden ? 'translate-y-[130px] opacity-0' : 'translate-y-0 opacity-100'
        }`}
      >
        <div className="relative mx-auto h-[96px] w-full max-w-[560px]">
          <nav
            ref={navRef}
            style={{
              /* Row 84's open bug, now fixed in system.css: the collapsed dock carries
                 two controls — the tab you are on and Create — so it measures both. It
                 used to be the width of the whole bar with one button in it. */
              width: minimised ? '138px' : 'calc(100% - 28px)',
              /* Old shell motion removed: this inline tween ran width 540 ms / height and bottom
                 450 ms on the app's hand-tuned --spring, past the chapter's 480 ms ceiling and on
                 a curve the pack does not print. The rule now lives in homeMotion's dock block,
                 on SP.smooth over --hm-dock (480) with the pack's reduced twin. */
            }}
            onPointerDown={startThumbDrag}
            onPointerMove={moveThumbDrag}
            onPointerUp={endThumbDrag}
            onPointerCancel={endThumbDrag}
            aria-label="Primary navigation"
            data-ds="tabbar"
            data-minimised={minimised || undefined}
            className={`glass gx-tabbar pointer-events-auto absolute left-[14px] right-[14px] grid grid-cols-5 items-center rounded-[33px] p-[5px] ${
              minimised
                ? 'bottom-[max(30px,env(safe-area-inset-bottom,0px))] h-[58px]'
                : 'bottom-[max(22px,env(safe-area-inset-bottom,0px))] h-[66px]'
            }`}
          >
            <GlassBend style={{ opacity: 0.8, WebkitMaskImage: TAB_BEND_MASK, maskImage: TAB_BEND_MASK }} />
            <span
              ref={thumbRef}
              aria-hidden="true"
              /* Old shell motion removed here too: `duration-[540ms]` on `var(--spring)`. The pack's
                 `tabs` pattern slides the ONE shared pill on SP.snappy (421 ms), which is what
                 .hm-dock-thumb now does. */
              className={`hm-dock-thumb absolute bottom-[5px] left-[5px] top-[5px] w-[calc((100%-10px)/5)] rounded-full ${
                activeIndex < 0 ? 'opacity-0' : 'opacity-100'
              }`}
              style={{
                /* Create sits in the third slot, so every tab after it is one
                   slot further along than its index. */
                transform: `translateX(${(activeIndex < 0 ? 0 : activeIndex < 2 ? activeIndex : activeIndex + 1) * 100}%)`,
              }}
            >
              <span
                ref={glideRef}
                aria-hidden="true"
                className="block h-full w-full rounded-full bg-fill"
                style={{
                  // Rim light on the selection lens: a bright line on the top
                  // rim, a soft inner shadow on the opposite edge, the hairline
                  // edge around it, and a gentle lift shadow. Paint only (no
                  // filter), so it rides the thumb's existing spring for free
                  // and still reads as glass on the frosted fallback tier.
                  boxShadow:
                    'inset 0 1px 0 var(--glass-top), inset 0 -1px 1px rgba(0, 0, 0, 0.07), inset 0 0 0 0.5px var(--glass-edge), 0 6px 14px -7px rgba(20, 30, 28, 0.28)',
                }}
              />
            </span>
            {SLOT_ORDER.map((slot) => {
              if (slot === 'create') {
                return (
                  <button
                    key="create"
                    type="button"
                    onPointerDown={() => startTabLongPress('fab')}
                    onPointerUp={clearLongPress}
                    onPointerCancel={clearLongPress}
                    onContextMenu={(e) => {
                      if (!onQuickAction) return;
                      e.preventDefault();
                      haptic('medium');
                      setQuickMenu('fab');
                    }}
                    onClick={(event) => {
                      if (suppressClickRef.current) {
                        event.preventDefault();
                        event.stopPropagation();
                        return;
                      }
                      haptic('light');
                      onCreate();
                    }}
                    aria-label="Create"
                    className={`relative z-10 mx-auto grid h-[50px] w-[54px] place-items-center rounded-full bg-brand-fill text-on-brand shadow-[0_6px_14px_-4px_rgba(0,135,90,0.6)] ${focusRing}`}
                  >
                    <Plus
                      className={minimised ? 'h-[22px] w-[22px]' : 'h-[26px] w-[26px]'}
                      strokeWidth={2.6}
                      aria-hidden="true"
                    />
                  </button>
                );
              }
              const item = PRIMARY_TAB_ITEMS.find((t) => t.id === slot);
              if (!item) return null;
              const Icon = item.icon;
              const active = activeTab === item.id;
              const badge = item.id === 'chats' ? unreadChats : 0;
              const dot = item.id === 'campus' && campusAttention;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-label={item.label}
                  aria-current={active ? 'page' : undefined}
                  onPointerDown={() => startTabLongPress(item.id)}
                  onPointerUp={clearLongPress}
                  onPointerCancel={clearLongPress}
                  onContextMenu={(e) => {
                    if (!onQuickAction) return;
                    e.preventDefault();
                    haptic('medium');
                    setQuickMenu(item.id);
                  }}
                  onClick={(event) => {
                    if (suppressClickRef.current) {
                      event.preventDefault();
                      event.stopPropagation();
                      return;
                    }
                    if (!active) haptic('light');
                    onSelect(item.id);
                  }}
                  /* Row 84's dock bug: the collapsed bar keeps exactly two controls —
                     where you are, and Create — so the inactive tabs hide themselves
                     here instead of by a :not(...) rule that could not tell Create
                     apart from a tab. */
                  className={`hm-dock-tab relative z-10 flex min-h-[46px] min-w-[44px] flex-col items-center justify-center gap-[3px] rounded-[28px] ${minimised && !active ? 'hidden' : ''} ${focusRing} ${
                    active ? 'text-brand' : 'text-ink-2 hover:text-ink'
                  }`}
                >
                  <span className="relative" data-tab-icon={item.id}>
                    <Icon
                      className={minimised ? 'h-[22px] w-[22px]' : 'h-[23px] w-[23px]'}
                      strokeWidth={active ? 2.4 : 2.2}
                      fill={active && item.fillsWhenActive ? 'currentColor' : 'none'}
                      aria-hidden="true"
                    />
                    {badge > 0 && (
                      <span
                        aria-label={`${badge} unread ${badge === 1 ? 'message' : 'messages'}`}
                        className="absolute -right-2.5 -top-1.5 grid h-[17px] min-w-[17px] place-items-center rounded-full bg-[var(--red-badge)] px-1 text-[11px] font-bold leading-none tabular-nums text-white"
                      >
                        {badge > 99 ? '99+' : badge}
                      </span>
                    )}
                    {badge === 0 && dot && (
                      <span
                        aria-label="Unread notices"
                        className="absolute -right-1 -top-0.5 h-2.5 w-2.5 rounded-full bg-[#ff3b30]"
                      />
                    )}
                  </span>
                  <span
                    className={`gx-tab-label text-[10.5px] font-semibold leading-none transition-[opacity,max-height] duration-200 ${
                      minimised ? 'max-h-0 overflow-hidden opacity-0' : 'max-h-4 opacity-100'
                    }`}
                  >
                    {item.label}
                  </span>
                </button>
              );
            })}
          </nav>

        </div>
      </div>
    </>
  );
};
