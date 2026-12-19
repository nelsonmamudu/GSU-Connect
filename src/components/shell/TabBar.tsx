import React, { useEffect, useRef, useState } from 'react';
import { Activity, Compass, GraduationCap, MessageCircle, Plus } from 'lucide-react';
import { haptic } from '../../lib/haptics';
import type { PrimaryTab } from '../../lib/tabNavigation';
import { focusRing } from '../ui/styles';
import { GlassBend } from '../system/GlassBend';

export const PRIMARY_TAB_ITEMS: ReadonlyArray<{
  id: PrimaryTab;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}> = [
  { id: 'pulse', label: 'Pulse', icon: Activity },
  { id: 'chats', label: 'Chats', icon: MessageCircle },
  { id: 'campus', label: 'Campus', icon: GraduationCap },
  { id: 'explore', label: 'Explore', icon: Compass },
];

interface TabBarProps {
  activeTab: PrimaryTab | null;
  onSelect: (tab: PrimaryTab) => void;
  onCreate: () => void;
  unreadChats: number;
  campusAttention?: boolean;
  /** Immersive screens (chat thread, admin): slides out instead of unmounting. */
  hidden?: boolean;
  /**
   * True only while a ROOT tab pane is showing. The zip minimises on scroll
   * only there (`!APP.stack.length`): a pushed screen (Settings → Appearance,
   * Notifications, Saved, Timetable, …) keeps the full tab bar, because no tab
   * is truly current and minimising would leave an empty glass pill.
   */
  minimisable?: boolean;
}

/**
 * Final §4.1 / §3.3 floating Liquid Glass tab capsule + detached green `+`.
 * - Active slot = 11% `--tint-bg` pill + `--brand` glyph/label (never black).
 * - Rule 11: Chats tab count & Campus attention dot are RED system badges.
 * - Scrolling down past 90px minimises labels (66→56px bar, 66→52px FAB) while
 *   every real button box stays ≥44pt; scrolling up restores.
 * - Replaced by the 216pt sidebar at ≥1000px (Final §4.4).
 */
export const TabBar: React.FC<TabBarProps> = ({
  activeTab,
  onSelect,
  onCreate,
  unreadChats,
  campusAttention = false,
  hidden = false,
  minimisable = false,
}) => {
  const [minimised, setMinimised] = useState(false);
  const navRef = useRef<HTMLElement | null>(null);
  const thumbRef = useRef<HTMLSpanElement | null>(null);
  const dragRef = useRef<{ pointerId: number; x: number; active: boolean } | null>(null);
  const suppressClickRef = useRef(false);
  const activeIndex = PRIMARY_TAB_ITEMS.findIndex((item) => item.id === activeTab);
  const glideRef = useRef<HTMLSpanElement | null>(null);
  const previousIndexRef = useRef(activeIndex);

  useEffect(() => {
    const previous = previousIndexRef.current;
    previousIndexRef.current = activeIndex;
    if (previous < 0 || activeIndex < 0 || previous === activeIndex) return;
    const glide = glideRef.current;
    if (!glide || typeof glide.animate !== 'function') return;
    const reduce = document.documentElement.dataset.reduceMotion === 'true' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;
    const navWidth = navRef.current?.clientWidth ?? 0;
    const distance = (navWidth / PRIMARY_TAB_ITEMS.length) * Math.abs(activeIndex - previous);
    const stretch = 1 + Math.min(0.7, distance / 170);
    glide.getAnimations().forEach((animation) => animation.cancel());
    const easing = getComputedStyle(document.documentElement).getPropertyValue('--spring').trim() ||
      'cubic-bezier(0.34, 1.45, 0.5, 1)';
    const animation = glide.animate(
      [
        { transform: 'scale(1, 1)' },
        { transform: `scale(${stretch}, .9)`, offset: 0.35 },
        { transform: 'scale(1, 1)' },
      ],
      { duration: 560, easing, fill: 'none' },
    );
    return () => animation.cancel();
  }, [activeIndex]);

  useEffect(() => {
    // Hidden or pushed screens (no root tab pane): the bar never collapses —
    // minimising with no current tab would leave an empty 68px glass pill.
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
      const y = target instanceof HTMLElement && target !== document.documentElement && target !== document.body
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

  return (
    <div
      aria-hidden={hidden || undefined}
      // `inert` removes every tab stop while slid off-screen.
      inert={hidden}
      className={`gx-dock-motion pointer-events-none fixed inset-x-0 bottom-0 z-40 min-[1000px]:hidden ${
        hidden ? 'translate-y-[130px] opacity-0' : 'translate-y-0 opacity-100'
      }`}
    >
      <div className="relative mx-auto h-[96px] w-full max-w-[560px]">
        <nav
          ref={navRef}
          style={{
            width: minimised ? 'min(248px, calc(100vw - 110px))' : 'calc(100% - 100px)',
            transition: 'width 550ms var(--spring), height 450ms var(--spring), bottom 450ms var(--spring)',
          }}
          onPointerDown={startThumbDrag}
          onPointerMove={moveThumbDrag}
          onPointerUp={endThumbDrag}
          onPointerCancel={endThumbDrag}
          aria-label="Primary navigation"
          data-ds="tabbar"
          data-minimised={minimised || undefined}
          className={`glass gx-tabbar pointer-events-auto absolute left-[14px] right-[86px] grid grid-cols-4 rounded-[33px] p-[5px] ${
            minimised
              ? 'bottom-[max(30px,env(safe-area-inset-bottom,0px))] h-[58px]'
              : 'bottom-[max(22px,env(safe-area-inset-bottom,0px))] h-[66px]'
          }`}
        >
          <GlassBend />
          <span
            ref={thumbRef}
            aria-hidden="true"
            className={`absolute bottom-[5px] left-[5px] top-[5px] w-[calc((100%-10px)/4)] rounded-[28px] transition-[transform,width,opacity] duration-[550ms] [transition-timing-function:var(--spring)] motion-reduce:transition-none ${
              activeIndex < 0 ? 'opacity-0' : 'opacity-100'
            }`}
            style={{
              transform: `translateX(${Math.max(0, activeIndex) * 100}%)`,
            }}
          >
            {/* Liquid settle: the highlight stretches once as it lands, then
                relaxes — the same squash the prototype's segmented control
                uses. Keyed on the tab so it replays only on a real change. */}
            <span
              ref={glideRef}
              aria-hidden="true"
              className="block h-full w-full rounded-[28px] bg-tint-bg shadow-[inset_0_0_0_0.5px_var(--glass-edge)]"
            />
          </span>
          {PRIMARY_TAB_ITEMS.map((item) => {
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
                onClick={(event) => {
                  if (suppressClickRef.current) {
                    event.preventDefault();
                    event.stopPropagation();
                    return;
                  }
                  if (!active) haptic('light');
                  onSelect(item.id);
                }}
                className={`gx-press relative z-10 flex min-h-[46px] min-w-[44px] flex-col items-center justify-center gap-[3px] rounded-[28px] transition-colors ${focusRing} ${
                  active ? 'font-semibold text-brand' : 'font-medium text-ink-2 hover:text-ink'
                }`}
              >
                <span className="relative">
                  {/* Zip parity: chrome tab icons at 2.2 stroke (was 1.9). */}
                  <Icon className="h-6 w-6" strokeWidth={2.2} aria-hidden="true" />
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

        <button
          type="button"
          onClick={() => {
            haptic('light');
            onCreate();
          }}
          aria-label="Create"
          className={`glass live gx-create-fab gx-fab-motion gx-press pointer-events-auto absolute right-[14px] grid place-items-center rounded-full text-white shadow-[var(--ds-elevation-brand),inset_0_1.5px_0_rgba(255,255,255,0.5),inset_0_0_0_0.6px_rgba(255,255,255,0.3)] ${focusRing} ${
            minimised
              ? 'bottom-[max(30px,env(safe-area-inset-bottom,0px))] h-[58px] w-[58px]'
              : 'bottom-[max(22px,env(safe-area-inset-bottom,0px))] h-[66px] w-[66px]'
          }`}
        >
          <Plus
            className={minimised ? 'h-6 w-6' : 'h-[30px] w-[30px]'}
            strokeWidth={2.2}
            aria-hidden="true"
          />
        </button>
      </div>
    </div>
  );
};
