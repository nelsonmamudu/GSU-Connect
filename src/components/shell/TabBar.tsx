import React, { useEffect, useState } from 'react';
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
}) => {
  const [minimised, setMinimised] = useState(false);
  const activeIndex = PRIMARY_TAB_ITEMS.findIndex((item) => item.id === activeTab);
  // How far the thumb travelled on the last change: drives how much it
  // stretches as it lands (styles/liquid.css, `lg-glide`). Derived during
  // render from the previous index, the supported alternative to an effect.
  const [glide, setGlide] = useState({ index: activeIndex, dist: 1 });
  if (glide.index !== activeIndex) {
    setGlide({ index: activeIndex, dist: Math.max(1, Math.abs(activeIndex - glide.index)) });
  }
  // Collapse to the current tab only when there is a current tab to keep.
  const collapsed = minimised && activeIndex >= 0;

  useEffect(() => {
    if (hidden) {
      setMinimised(false);
      return;
    }
    let lastY = window.scrollY;
    let raf = 0;
    const update = () => {
      raf = 0;
      const y = window.scrollY;
      const delta = y - lastY;
      if (Math.abs(delta) > 6) {
        setMinimised(y > 90 && delta > 0);
        lastY = y;
      } else if (y <= 90 && minimised) {
        setMinimised(false);
        lastY = y;
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [hidden, activeTab, minimised]);

  return (
    <div
      aria-hidden={hidden || undefined}
      // `inert` removes every tab stop while slid off-screen.
      inert={hidden}
      className={`pointer-events-none fixed inset-x-0 bottom-0 z-40 transition-[transform,opacity] duration-[var(--gx-d-page)] [transition-timing-function:var(--gx-ease-out)] min-[1000px]:hidden ${
        hidden ? 'translate-y-[130px] opacity-0' : 'translate-y-0 opacity-100'
      }`}
    >
      <div className="relative mx-auto h-[96px] w-full max-w-[560px]">
        <nav
          aria-label="Primary navigation"
          data-ds="tabbar"
          data-minimised={minimised || undefined}
          data-collapsed={collapsed || undefined}
          onClick={collapsed ? () => { haptic('light'); setMinimised(false); } : undefined}
          className={`glass gx-tabbar pointer-events-auto absolute left-[14px] ${collapsed ? 'right-[calc(100%_-_82px)]' : 'right-[86px]'} rounded-[33px] p-[5px] transition-[height,bottom,right] duration-[var(--gx-d-page)] [transition-timing-function:var(--gx-ease-out)] ${
            minimised
              ? 'bottom-[max(30px,env(safe-area-inset-bottom,0px))] h-[52px]'
              : 'bottom-[max(22px,env(safe-area-inset-bottom,0px))] h-[66px]'
          }`}
        >
          <GlassBend />
          <span
            aria-hidden="true"
            className={`absolute bottom-[5px] left-[5px] top-[5px] w-[calc((100%-10px)/4)] rounded-[28px] bg-tint-bg shadow-[inset_0_0_0_0.5px_var(--glass-edge)] transition-[transform,opacity,width] duration-[var(--lg-d-spring)] [transition-timing-function:var(--lg-spring)] motion-reduce:transition-none ${
              activeIndex < 0 ? 'opacity-0' : 'opacity-100'
            }`}
            style={{
              transform: `translateX(${collapsed ? 0 : Math.max(0, activeIndex) * 100}%)`,
              width: collapsed ? 'calc(100% - 10px)' : undefined,
            }}
          >
            {/* Liquid settle: the highlight stretches once as it lands, then
                relaxes — the same squash the prototype's segmented control
                uses. Keyed on the tab so it replays only on a real change. */}
            <span
              key={activeIndex}
              aria-hidden="true"
              style={{ '--lg-dist': glide.dist } as React.CSSProperties}
              className="gx-glide-pop block h-full w-full rounded-[28px]"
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
                inert={collapsed && !active}
                onClick={() => {
                  // Folded dock: the first tap only unfolds it (nav handler).
                  if (collapsed) return;
                  if (!active) haptic('light');
                  onSelect(item.id);
                }}
                className={`gx-press relative z-10 flex min-h-[46px] min-w-[44px] flex-col items-center justify-center gap-[3px] rounded-[28px] transition-colors ${focusRing} ${
                  active ? 'font-semibold text-brand' : 'font-medium text-ink-2 hover:text-ink'
                }`}
              >
                <span className="relative">
                  <Icon className="h-6 w-6" strokeWidth={active ? 2.1 : 1.8} aria-hidden="true" />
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
                  className={`gx-tab-label text-[11px] leading-none transition-[opacity,max-height] duration-200 ${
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
          className={`gx-press lg-lit pointer-events-auto absolute right-[14px] grid place-items-center rounded-full bg-[linear-gradient(145deg,var(--tint-2),var(--brand-fill)_60%,var(--brand-deep))] text-white shadow-[var(--ds-elevation-brand),inset_0_1.5px_0_rgba(255,255,255,0.5),inset_0_0_0_0.6px_rgba(255,255,255,0.3)] transition-[width,height,bottom] duration-[var(--gx-d-page)] [transition-timing-function:var(--gx-ease-out)] ${focusRing} ${
            minimised
              ? 'bottom-[max(30px,env(safe-area-inset-bottom,0px))] h-[52px] w-[52px]'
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
