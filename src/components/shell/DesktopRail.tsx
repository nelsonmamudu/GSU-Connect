import React from 'react';
import { Moon, Plus, Sun } from 'lucide-react';
import { haptic } from '../../lib/haptics';
import type { AppTheme, AppUser } from '../../types';
import { formatCompactLevelLabel } from '../../types';
import { UserAvatar } from '../UserAvatar';
import type { PrimaryTab } from '../../lib/tabNavigation';
import { focusRing } from '../ui/styles';
import { PRIMARY_TAB_ITEMS } from './TabBar';

interface DesktopRailProps {
  activeTab: PrimaryTab | null;
  onSelect: (tab: PrimaryTab) => void;
  onCreate: () => void;
  onOpenProfile: () => void;
  profileActive: boolean;
  currentUser: AppUser;
  isFounder: boolean;
  unreadChats: number;
  campusAttention: boolean;
  theme: AppTheme;
  onToggleTheme: () => void;
}

/**
 * Final §4.4 wide rail (≥1000px ONLY; 768–999px keeps the floating tab capsule).
 * 216px wide, inset 12px, 22px radius; brand wordmark top, 42px tint-selected
 * rows, 188×44 green Create pinned near the bottom. Content column offsets by
 * 240px so the centered 720pt feed clears the rail.
 */
export const DesktopRail: React.FC<DesktopRailProps> = ({
  activeTab,
  onSelect,
  onCreate,
  onOpenProfile,
  profileActive,
  currentUser,
  isFounder: _isFounder,
  unreadChats,
  campusAttention,
  theme,
  onToggleTheme,
}) => {
  return (
    <aside className="glass-rail fixed bottom-3 left-3 top-3 z-30 hidden w-[216px] flex-col rounded-[22px] p-2.5 min-[1000px]:flex">
      <div className="px-3 pb-5 pt-3">
        <span className="block font-display text-[19px] font-bold leading-tight tracking-[-0.02em] text-brand">
          GSU Connect
        </span>
        <span className="mt-0.5 block text-[11px] font-medium leading-tight text-ink-3">
          Gombe State University
        </span>
      </div>

      <nav aria-label="Primary navigation" className="flex flex-col gap-1">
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
              className={`group relative flex min-h-[44px] w-full items-center gap-3 rounded-[12px] px-3.5 py-2 text-left text-[15px] leading-tight transition-colors ${focusRing} ${
                active
                  ? 'bg-tint-bg font-semibold text-brand'
                  : 'font-medium text-ink-2 hover:bg-fill hover:text-ink'
              }`}
              style={
                active
                  ? {
                      // Same rim light as the floating bar's selection lens:
                      // bright top rim, soft opposite shade, hairline edge.
                      boxShadow:
                        'inset 0 1px 0 var(--glass-top), inset 0 -1px 1px rgba(0, 0, 0, 0.06), inset 0 0 0 0.5px var(--glass-edge)',
                    }
                  : undefined
              }
            >
              <Icon
                className={`h-[22px] w-[22px] shrink-0 ${
                  active ? 'text-brand' : 'text-ink-3 group-hover:text-ink-2'
                }`}
                strokeWidth={active ? 2.4 : 2.2}
                aria-hidden="true"
              />
              <span className="line-clamp-2 min-w-0 flex-1 break-words">{item.label}</span>
              {badge > 0 ? (
                <span
                  aria-label={`${badge} unread ${badge === 1 ? 'message' : 'messages'}`}
                  className="flex h-[18px] min-w-[18px] shrink-0 items-center justify-center rounded-full bg-[var(--red-badge)] px-1 text-[11px] font-bold leading-none tabular-nums text-white"
                >
                  {badge > 99 ? '99+' : badge}
                </span>
              ) : (
                dot && (
                  <span
                    aria-label="Unread notices"
                    className="h-2 w-2 shrink-0 rounded-full bg-[#ff3b30]"
                  />
                )
              )}
            </button>
          );
        })}
      </nav>

      <div className="mt-auto space-y-2 pt-4">
        <div className="flex items-center gap-1 rounded-[14px] px-1 py-1">
          <button
            type="button"
            onClick={() => {
              haptic('light');
              onOpenProfile();
            }}
            aria-current={profileActive ? 'page' : undefined}
            title="Open your profile"
            className={`flex min-h-[44px] min-w-0 flex-1 items-center gap-2.5 rounded-[12px] p-1 text-left transition-colors ${focusRing} ${
              profileActive ? 'bg-tint-bg text-brand' : 'hover:bg-fill'
            }`}
          >
            <UserAvatar
              name={currentUser.fullName}
              photoURL={currentUser.photoURL}
              avatarId={currentUser.avatarId}
              size="sm"
              roundedClass="rounded-full"
              fallbackClassName="bg-brand-fill text-on-brand"
            />
            <span className="min-w-0 flex-1">
              <span
                className={`block truncate text-[13px] font-semibold leading-tight ${
                  profileActive ? 'text-brand' : 'text-ink'
                }`}
              >
                {currentUser.fullName}
              </span>
              <span className="mt-0.5 block truncate text-[11px] font-medium leading-tight text-ink-3">
                {formatCompactLevelLabel(currentUser.level, currentUser.is_alumni)}
              </span>
            </span>
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className={`gx-press grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink-2 transition-colors hover:bg-fill ${focusRing}`}
          >
            {theme === 'dark' ? (
              <Sun className="h-[18px] w-[18px] text-gold-ink" aria-hidden="true" />
            ) : (
              <Moon className="h-[18px] w-[18px]" aria-hidden="true" />
            )}
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            haptic('light');
            onCreate();
          }}
          aria-label="Create"
          className={`gx-press flex h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[linear-gradient(145deg,var(--tint-2),var(--brand-fill)_60%,var(--brand-deep))] px-5 text-[15px] font-semibold text-white shadow-[0_8px_20px_-6px_rgba(10,122,79,0.45),inset_0_1px_0_rgba(255,255,255,0.35)] ${focusRing}`}
        >
          <Plus className="h-5 w-5" strokeWidth={2.4} aria-hidden="true" />
          <span>Create</span>
        </button>
      </div>
    </aside>
  );
};
