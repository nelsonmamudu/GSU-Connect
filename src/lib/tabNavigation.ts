/**
 * GSU Connect 2.0 shell navigation (Blueprint §04, §12).
 *
 * Four primary tabs — Pulse · Chats · Campus · Explore — around a detached
 * Create action. Profile is pushed from the top-right avatar, never a tab.
 *
 * `stepShellBack` is the single pure reducer for Android hardware back and
 * in-app Back controls once floating sheets/dialogs have had their turn:
 *
 *   1. shell overlays (create sheet, navigation drawer, admin workspace)
 *   2. open conversation → chat list
 *   3. pushed sub-view → its owning tab root (Whispers → Pulse,
 *      Notices / Academics → Campus, Profile → the tab you came from)
 *   4. non-home primary tab → Pulse
 *   5. on Pulse with nothing open → null (let the OS leave the app)
 */

export type PrimaryTab = 'pulse' | 'chats' | 'campus' | 'explore';

/** Final §7.15 Settings drill-downs are pushes, never sheets. */
export type SettingsSubpage =
  | 'appearance'
  | 'notifications'
  | 'language'
  | 'data'
  | 'privacy'
  | 'security'
  | 'blocked'
  | 'muted'
  | 'saved'
  /* Design p.99. Reached from Settings, because that is where the design puts the
     back label, and it is the only screen that lists a soft-deleted post. */
  | 'deleted'
  | 'help'
  | 'applock'
  | 'applock-why'
  | 'about'
  | 'invite-codes'
  /* Door Book p.536. Settings → Account → Recovery email, confirmed with a 6-digit code.
     Reachable only when `VITE_RECOVERY_CODE` is set (staging); production keeps the link flow
     that lives inside `settings/security` today. */
  | 'recovery';

export type AppTab =
  | PrimaryTab
  | 'profile'
  | 'settings'
  | `settings/${SettingsSubpage}`
  | 'person'
  | 'review'
  | 'notifications'
  | 'post'
  | 'search'
  | 'new-group'
  | 'announcements'
  | 'academics'
  | 'timetable'
  | 'calendar'
  | 'library'
  | 'gpa'
  | 'partners'
  | 'attendance'
  | 'whispers'
  | 'admin'
  // Backwards-compatible aliases from older links and saved sessions.
  | 'feed'
  | 'gist'
  | 'people'
  | 'today'
  | 'courses'
  | 'study'
  | 'repository';

export const PRIMARY_TABS: readonly PrimaryTab[] = ['pulse', 'chats', 'campus', 'explore'] as const;
export const HOME_TAB: PrimaryTab = 'pulse';

const TAB_ALIASES: Partial<Record<AppTab, AppTab>> = {
  feed: 'pulse',
  gist: 'whispers',
  people: 'explore',
  today: 'campus',
  courses: 'timetable',
  study: 'partners',
  repository: 'academics',
  admin: 'profile',
};

export function resolveTabAlias(tab: AppTab): AppTab {
  return TAB_ALIASES[tab] ?? tab;
}

/** Which bottom-bar slot (0..3) owns this screen; null when none is highlighted. */
export function owningPrimaryTab(tab: AppTab): PrimaryTab | null {
  switch (resolveTabAlias(tab)) {
    case 'pulse':
    case 'whispers':
    case 'post':
      return 'pulse';
    case 'chats':
    case 'new-group':
      return 'chats';
    case 'campus':
    case 'announcements':
    case 'academics':
    case 'timetable':
    case 'calendar':
    case 'library':
    case 'gpa':
    case 'partners':
    case 'attendance':
      return 'campus';
    case 'explore':
      return 'explore';
    default:
      // Profile and the admin workspace sit above the tabs; no tab stays lit.
      return null;
  }
}

/** Root screen of a primary tab (drops any sub-view of that tab). */
export function tabRoot(tab: AppTab): AppTab {
  return owningPrimaryTab(tab) ?? 'pulse';
}

export interface ShellNavSnapshot {
  createOpen: boolean;
  drawerOpen: boolean;
  adminOpen: boolean;
  activeChatId: string | null;
  activeTab: AppTab;
  /** Tab to return to when Profile was opened from the avatar. */
  profileReturnTab: PrimaryTab;
  /** Screen a pushed Post was opened from; preserve the pushed stack as well as primary tabs. */
  noticeReturnTab?: 'campus' | 'pulse' | 'search' | 'notifications' | 'settings';
  postReturnTab?: 'pulse' | 'search' | 'notifications' | 'profile' | 'settings/saved' | 'person';
  /** Tab a Campus push was opened from (Campus toolkit, or Explore → Edit courses). */
  pushReturnTab?: 'campus' | 'explore';
  /** Explicit Info → Saved/privacy push, retaining the conversation beneath it. */
  chatSettingsReturn?: boolean;
  savedReturnTab?: 'profile' | 'settings';
  /** A chat opened from the inbox returns there before the Chats root. */
  chatReturnTab?: 'notifications';
  /** Public member profile push returns to the surface that opened it. */
  personReturnTab?: AppTab;
}

export interface ShellNavPatch {
  createOpen?: boolean;
  drawerOpen?: boolean;
  adminOpen?: boolean;
  activeChatId?: string | null;
  activeTab?: AppTab;
}

/** Returns the next shell patch, or null when nothing claimed the back press. */
export function stepShellBack(state: ShellNavSnapshot): ShellNavPatch | null {
  if (state.drawerOpen) return { drawerOpen: false };
  if (state.createOpen) return { createOpen: false };
  if (state.adminOpen) return { adminOpen: false };
  if (state.activeTab === 'chats' && state.activeChatId) return state.chatReturnTab === 'notifications'
    ? { activeChatId: null, activeTab: 'notifications' } : { activeChatId: null };

  const tab = resolveTabAlias(state.activeTab);
  if (tab === 'settings/saved') return { activeTab: state.chatSettingsReturn ? 'chats' : state.savedReturnTab ?? 'settings' };
  if (tab.startsWith('settings/')) return { activeTab: state.chatSettingsReturn ? 'chats' : 'settings' };
  switch (tab) {
    case 'new-group':
      return { activeTab: 'chats' };
    case 'settings':
      return { activeTab: 'profile' };
    case 'review':
      return { activeTab: 'settings' };
    case 'partners':
      return { activeTab: state.pushReturnTab === 'explore' ? 'explore' : 'campus' };
    case 'attendance':
      return { activeTab: 'campus' };
    case 'announcements':
      return { activeTab: state.noticeReturnTab ?? 'campus' };
    case 'academics':
    case 'timetable':
    case 'calendar':
    case 'library':
    case 'gpa':
      return { activeTab: 'campus' };
    case 'whispers':
      return { activeTab: 'pulse' };
    case 'post':
      return { activeTab: state.postReturnTab ?? 'pulse' };
    case 'profile':
    case 'notifications':
    case 'search':
      return { activeTab: state.profileReturnTab };
    case 'person':
      return { activeTab: state.personReturnTab ?? state.profileReturnTab };
    case 'pulse':
      return null;
    default:
      // Keep any open conversation intact so returning to Chats restores it.
      return { activeTab: HOME_TAB };
  }
}
