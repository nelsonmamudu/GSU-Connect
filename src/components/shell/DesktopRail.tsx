import React from 'react';
import { GraduationCap, Moon, Plus, Shield, Sun } from 'lucide-react';
import { haptic } from '../../lib/haptics';
import type { AppTheme, AppUser } from '../../types';
import { formatCompactLevelLabel, isAdminUser, roleLabel } from '../../types';
import { UserAvatar } from '../UserAvatar';
import type { PrimaryTab } from '../../lib/tabNavigation';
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
 * Desktop/tablet counterpart to the mobile capsule: same four destinations in
 * the same order, same Create action, account card opening Profile. Solid paint
 * (nothing scrolls behind a fixed rail), so mobile keeps the glass budget.
 */
export const DesktopRail: React.FC<DesktopRailProps> = ({
  activeTab,
  onSelect,
  onCreate,
  onOpenProfile,
  profileActive,
  currentUser,
  isFounder,
  unreadChats,
  campusAttention,
  theme,
  onToggleTheme,
}) => {
  return (
    <aside className="glass-rail fixed bottom-3 left-3 top-3 z-30 hidden w-60 flex-col justify-between rounded-[28px] px-3.5 pb-3.5 pt-5 md:flex lg:w-[17rem]">
      <div className="flex min-h-0 flex-1 flex-col gap-6">
        <div className="flex items-center gap-3 px-2">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[16px] bg-brand text-on-brand">
            <GraduationCap className="h-6 w-6" aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="block truncate font-display text-[18px] font-extrabold leading-tight tracking-[-0.03em] text-ink">
              GSU Connect
            </span>
            <span className="block truncate text-[12px] font-medium leading-tight text-ink-3">
              Gombe State University
            </span>
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            haptic('light');
            onCreate();
          }}
          className="gx-press flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-brand px-5 text-[15px] font-bold text-on-brand shadow-[0_8px_20px_-8px_rgba(6,122,82,0.5)]"
        >
          <Plus className="h-5 w-5" strokeWidth={2.6} aria-hidden="true" />
          <span>Create</span>
        </button>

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
                className={`group relative flex min-h-[48px] w-full items-center gap-3 rounded-full px-4 text-left text-[15px] transition-colors ${
                  active
                    ? 'bg-ink font-bold text-bg shadow-[0_4px_14px_rgba(20,24,27,0.16)] dark:bg-white/[0.11] dark:text-ink dark:shadow-none dark:ring-1 dark:ring-white/15'
                    : 'font-semibold text-ink-2 hover:bg-sunken hover:text-ink'
                }`}
              >
                <Icon
                  className={`h-5 w-5 shrink-0 ${active ? 'text-bg dark:text-brand' : 'text-ink-3 group-hover:text-ink-2'}`}
                  strokeWidth={active ? 2.5 : 2}
                />
                <span className="min-w-0 flex-1 truncate">{item.label}</span>
                {badge > 0 ? (
                  <span className="flex h-[22px] min-w-[22px] shrink-0 items-center justify-center rounded-full bg-coral-fill px-1.5 text-[12px] font-bold leading-none tabular-nums text-white">
                    {badge > 99 ? '99+' : badge}
                  </span>
                ) : (
                  dot && (
                    <span
                      aria-label="Unread notices"
                      className="h-2.5 w-2.5 shrink-0 rounded-full bg-coral-fill"
                    />
                  )
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="rounded-[22px] border border-line bg-surface/85 p-2">
        <button
          type="button"
          onClick={onOpenProfile}
          aria-current={profileActive ? 'page' : undefined}
          title="Open your profile"
          className={`flex min-h-[56px] w-full min-w-0 items-center gap-3 rounded-[22px] p-2 text-left transition-colors ${
            profileActive ? 'bg-sunken ring-1 ring-ink/20' : 'hover:bg-sunken'
          }`}
        >
          <UserAvatar
            name={currentUser.fullName}
            photoURL={currentUser.photoURL}
            avatarId={currentUser.avatarId}
            size="md"
            roundedClass="rounded-full"
            fallbackClassName="bg-brand text-on-brand"
          />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[14px] font-bold leading-tight text-ink">
              {currentUser.fullName}
            </span>
            <span className="mt-0.5 block truncate text-[12px] font-medium leading-tight text-ink-3">
              {formatCompactLevelLabel(currentUser.level, currentUser.is_alumni)}
              {currentUser.department ? ` · ${currentUser.department}` : ''}
            </span>
          </span>
        </button>
        <div className="mt-1 flex items-center justify-between gap-2 border-t border-line px-1 pt-1.5">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-semibold ${
              isFounder || isAdminUser(currentUser)
                ? 'bg-gold-soft text-gold-ink'
                : 'bg-sunken text-ink-2'
            }`}
          >
            {(isFounder || isAdminUser(currentUser)) && (
              <Shield className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {roleLabel(currentUser.role)}
          </span>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="gx-press grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink-2 hover:bg-sunken"
          >
            {theme === 'dark' ? (
              <Sun className="h-5 w-5 text-gold-ink" aria-hidden="true" />
            ) : (
              <Moon className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </aside>
  );
};
