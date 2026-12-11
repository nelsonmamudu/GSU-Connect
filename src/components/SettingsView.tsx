import React, { useEffect, useState } from 'react';
import {
  Bell,
  BellOff,
  BookOpen,
  Camera,
  ChevronRight,
  Globe,
  HelpCircle,
  Info,
  LogOut,
  Moon,
  Palette,
  Shield,
  Star,
  Sun,
  User,
  Users,
} from 'lucide-react';
import { UserAvatar } from './UserAvatar';
import { Button } from './ui/Button';
import { GlassSheet } from './ui/Glass';
import { SectionTitle } from './ui/SectionTitle';
import { ListGroup, ListRow } from './ui/ListGroup';
import { IconTile, type IconTileTone } from './ui/IconTile';
import { StateBlock } from './ui/StateBlock';
import { haptic } from '../lib/haptics';
import { avatarGradientClass } from '../lib/avatarGradient';
import { formatCompactLevelLabel } from '../types';
import type { AppUser, AppTheme } from '../types';

interface SettingsViewProps {
  currentUser: AppUser;
  theme?: AppTheme;
  onToggleTheme?: () => void;
  onOpenProfile?: () => void;
  onOpenAdminPanel?: () => void;
  onOpenStarred?: () => void;
  onSignOut?: () => void;
  onOpenPrivacy?: () => void;
  onOpenHelp?: () => void;
  onOpenAbout?: () => void;
  onOpenNotifications?: () => void;
  notificationsEnabled?: boolean;
  onToggleNotifications?: () => void;
  onOpenLanguage?: () => void;
  language?: string;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  currentUser,
  theme = 'light',
  onToggleTheme,
  onOpenProfile,
  onOpenAdminPanel,
  onOpenStarred,
  onSignOut,
  onOpenPrivacy,
  onOpenHelp,
  onOpenAbout,
  onOpenNotifications,
  notificationsEnabled = true,
  onToggleNotifications,
  onOpenLanguage,
  language = 'English',
}) => {
  const [aboutOpen, setAboutOpen] = useState(false);
  const isDark = theme === 'dark';

  return (
    <div data-shell-screen="settings" className="mx-auto w-full max-w-[720px] space-y-5 pb-6">
      {/* Header */}
      <section className="flex items-center justify-between">
        <div>
          <p className="text-[12px] font-medium uppercase tracking-[0.12em] text-ink-2">Settings</p>
          <h1 className="font-display text-[26px] font-bold leading-tight text-ink">Preferences</h1>
        </div>
      </section>

      {/* Account card */}
      <button
        type="button"
        onClick={() => { haptic('light'); onOpenProfile?.(); }}
        className="block w-full rounded-[22px] bg-surface p-4 text-left ring-[0.5px] ring-line hover:bg-sunken/40"
      >
        <div className="flex items-center gap-3">
          <UserAvatar name={currentUser.fullName} photoURL={currentUser.photoURL} avatarId={currentUser.avatarId} size="md" className="!h-[48px] !w-[48px]" fallbackClassName={avatarGradientClass(currentUser.uid || currentUser.fullName)} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[16px] font-bold text-ink">{currentUser.fullName}</p>
            <p className="truncate text-[13px] text-ink-2">
              {currentUser.department} · {formatCompactLevelLabel(currentUser.level, currentUser.is_alumni)}
            </p>
          </div>
          <ChevronRight className="h-4 w-4 shrink-0 text-ink-3" />
        </div>
      </button>

      {/* Appearance */}
      <section aria-label="Appearance" className="space-y-2.5">
        <h2 className="px-1 text-[13px] font-semibold uppercase tracking-[0.06em] text-ink-2">Appearance</h2>
        <ListGroup>
          <ListRow
            icon={isDark ? Moon : Sun}
            tone="purple"
            title="Theme"
            subtitle={isDark ? 'Dark mode' : 'Light mode'}
            value={isDark ? 'Dark' : 'Light'}
            chevron
            onClick={() => { haptic('light'); onToggleTheme?.(); }}
          />
          <ListRow
            icon={Palette}
            tone="gold"
            title="Accent colour"
            subtitle="GSU green (default)"
            value="Green"
            chevron
            onClick={() => { haptic('light'); }}
          />
        </ListGroup>
      </section>

      {/* Notifications */}
      <section aria-label="Notifications" className="space-y-2.5">
        <h2 className="px-1 text-[13px] font-semibold uppercase tracking-[0.06em] text-ink-2">Notifications</h2>
        <ListGroup>
          <ListRow
            icon={notificationsEnabled ? Bell : BellOff}
            tone="orange"
            title="Push notifications"
            subtitle={notificationsEnabled ? 'All notifications on' : 'Notifications muted'}
            value={notificationsEnabled ? 'On' : 'Off'}
            onClick={() => { haptic('light'); onToggleNotifications?.(); }}
          />
          <ListRow
            icon={Bell}
            tone="orange"
            title="Notification preferences"
            subtitle="Choose what you get notified about"
            chevron
            onClick={() => { haptic('light'); onOpenNotifications?.(); }}
          />
        </ListGroup>
      </section>

      {/* Starred messages */}
      {onOpenStarred && (
        <section aria-label="Starred" className="space-y-2.5">
          <h2 className="px-1 text-[13px] font-semibold uppercase tracking-[0.06em] text-ink-2">Saved</h2>
          <ListGroup>
            <ListRow
              icon={Star}
              tone="gold"
              title="Starred messages"
              subtitle="Messages you've saved across chats"
              chevron
              onClick={() => { haptic('light'); onOpenStarred(); }}
            />
          </ListGroup>
        </section>
      )}

      {/* Language & region */}
      <section aria-label="Language" className="space-y-2.5">
        <h2 className="px-1 text-[13px] font-semibold uppercase tracking-[0.06em] text-ink-2">Language & region</h2>
        <ListGroup>
          <ListRow
            icon={Globe}
            tone="blue"
            title="Language"
            value={language}
            chevron
            onClick={() => { haptic('light'); onOpenLanguage?.(); }}
          />
        </ListGroup>
      </section>

      {/* Privacy & safety */}
      <section aria-label="Privacy" className="space-y-2.5">
        <h2 className="px-1 text-[13px] font-semibold uppercase tracking-[0.06em] text-ink-2">Privacy & safety</h2>
        <ListGroup>
          <ListRow
            icon={Shield}
            tone="green"
            title="Privacy & data"
            subtitle="How your data is used"
            chevron
            onClick={() => { haptic('light'); onOpenPrivacy?.(); }}
          />
          <ListRow
            icon={User}
            tone="teal"
            title="Account"
            subtitle="Manage your account details"
            chevron
            onClick={() => { haptic('light'); onOpenProfile?.(); }}
          />
        </ListGroup>
      </section>

      {/* Help & about */}
      <section aria-label="Help" className="space-y-2.5">
        <h2 className="px-1 text-[13px] font-semibold uppercase tracking-[0.06em] text-ink-2">Help & about</h2>
        <ListGroup>
          <ListRow icon={HelpCircle} tone="blue" title="Help & support" subtitle="FAQs and contact" chevron onClick={() => { haptic('light'); onOpenHelp?.(); }} />
          <ListRow icon={Info} tone="gray" title="About GSU Connect" subtitle="Version, credits" chevron onClick={() => { haptic('light'); setAboutOpen(true); }} />
        </ListGroup>
      </section>

      {/* Admin (conditional) */}
      {onOpenAdminPanel && (
        <section aria-label="Admin" className="space-y-2.5">
          <h2 className="px-1 text-[13px] font-semibold uppercase tracking-[0.06em] text-ink-2">Admin</h2>
          <ListGroup>
            <ListRow icon={Users} tone="coral" title="Admin panel" subtitle="Moderation & management" chevron onClick={() => { haptic('light'); onOpenAdminPanel(); }} />
          </ListGroup>
        </section>
      )}

      {/* Sign out */}
      <section aria-label="Sign out" className="pt-2">
        <Button variant="danger" className="w-full" onClick={() => { haptic('medium'); onSignOut?.(); }}>
          <LogOut className="h-4 w-4" aria-hidden="true" />
          Sign out
        </Button>
      </section>

      <GlassSheet open={aboutOpen} onClose={() => setAboutOpen(false)} title="About GSU Connect" subtitle="Campus social app for GSU students.">
        <div className="space-y-2 text-[14px] text-ink-2">
          <p>Version 1.0.0</p>
          <p>Built for students, by students.</p>
          <p className="text-[12px] text-ink-3">© 2026 GSU Connect</p>
        </div>
      </GlassSheet>
    </div>
  );
};
