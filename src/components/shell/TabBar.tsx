import React from 'react';
import { Activity, Compass, GraduationCap, MessageCircle, Plus } from 'lucide-react';
import { haptic } from '../../lib/haptics';
import type { PrimaryTab } from '../../lib/tabNavigation';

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
}

/**
 * Floating Liquid Glass tab capsule with a detached Campus Green `+` action
 * and a spring-driven neutral ink thumb that slides between the four tabs
 * (Blueprint §06 & §12). Profile is deliberately absent: it opens from the
 * top-right avatar. Only one glass surface lives here (`.glass`).
 */
export const TabBar: React.FC<TabBarProps> = ({
  activeTab,
  onSelect,
  onCreate,
  unreadChats,
  campusAttention = false,
}) => {
  const activeIndex = PRIMARY_TAB_ITEMS.findIndex((item) => item.id === activeTab);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex items-center justify-center gap-2.5 px-4 pb-[max(16px,env(safe-area-inset-bottom,0px))] md:hidden">
      <nav
        aria-label="Primary navigation"
        className="glass pointer-events-auto relative grid h-[66px] w-full max-w-[380px] grid-cols-4 rounded-full p-[5px]"
      >
        <span
          aria-hidden="true"
          className={`absolute bottom-[5px] top-[5px] left-[5px] w-[calc((100%-10px)/4)] rounded-full bg-ink/[0.09] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.35)] transition-[transform,opacity] duration-500 [transition-timing-function:cubic-bezier(0.32,1.28,0.5,1)] motion-reduce:transition-none dark:bg-white/[0.10] dark:shadow-none ${
            activeIndex < 0 ? 'opacity-0' : 'opacity-100'
          }`}
          style={{
            transform: `translateX(${Math.max(0, activeIndex) * 100}%)`,
          }}
        />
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
              onClick={() => {
                if (!active) haptic('light');
                onSelect(item.id);
              }}
              className={`gx-press relative z-10 flex min-h-[52px] min-w-[52px] flex-col items-center justify-center gap-0.5 rounded-full transition-colors ${
                active ? 'text-brand' : 'text-ink-2'
              }`}
            >
              <span className="relative">
                <Icon
                  className="h-6 w-6"
                  strokeWidth={active ? 2.6 : 2.1}
                />
                {badge > 0 && (
                  <span
                    aria-label={`${badge} unread messages`}
                    className="absolute -right-2.5 -top-1.5 flex h-[19px] min-w-[19px] items-center justify-center rounded-full bg-coral-fill px-1 text-[12px] font-bold leading-none tabular-nums text-white ring-2 ring-bg"
                  >
                    {badge > 99 ? '99+' : badge}
                  </span>
                )}
                {badge === 0 && dot && (
                  <span
                    aria-label="Unread notices"
                    className="absolute -right-1 -top-0.5 h-2.5 w-2.5 rounded-full bg-coral-fill ring-2 ring-bg"
                  />
                )}
              </span>
              <span
                className={`text-[12px] leading-none ${
                  active ? 'font-bold' : 'font-semibold'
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
        className="gx-press pointer-events-auto grid h-[66px] w-[66px] shrink-0 place-items-center rounded-full bg-brand text-on-brand shadow-[0_12px_28px_-6px_rgba(6,122,82,0.6),inset_0_1.5px_1px_rgba(255,255,255,0.45)]"
      >
        <Plus className="h-8 w-8" strokeWidth={2.6} aria-hidden="true" />
      </button>
    </div>
  );
};
