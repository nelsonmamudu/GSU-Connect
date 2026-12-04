import { FeedView } from './components/FeedView';
import type { CreateAction } from './components/CreateSheet';
import { StreakCard } from './components/StreakCard';
import { computeBadges, computePoints, computeStreak as deriveStreak, mergeEngagement } from './lib/engagement';
import { useEngagement, useLeaderboard } from './lib/campusEngagement';
import { LeaderboardCard } from './components/LeaderboardCard';
// Recovery prompts and the staff vouch inbox are conditional screens: a student
// who is not recovering an email never needs their code.
const LazyStaffVouchInbox = React.lazy(() =>
  import('./components/StaffVerification').then((m) => ({ default: m.StaffVouchInbox }))
);
const LazyRecoveryEmailConfirm = React.lazy(() =>
  import('./components/RecoveryEmailConfirm').then((m) => ({ default: m.RecoveryEmailConfirm }))
);
const LazyRecoveryEmailPrompt = React.lazy(() =>
  import('./components/RecoveryEmailPrompt').then((m) => ({ default: m.RecoveryEmailPrompt }))
);
import {completePasswordChange, SESSION_STARTUP_TIMEOUT_MS} from './services/authService';
import { SUPPORT_EMAIL, SUPPORT_MAILTO } from './lib/constants';

const DARK_MODE_QUERY = '(prefers-color-scheme: dark)';

/** The theme the student chose last time, or null if they never did. */
function readStoredTheme(): AppTheme | null {
  try {
    const saved = localStorage.getItem('gsu_theme');
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // Ignore storage access errors
  }
  return null;
}

function prefersDarkMode(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia(DARK_MODE_QUERY).matches
  );
}
import { useAndroidBack } from './lib/backButton';
import { useBodyScrollLock } from './lib/scrollLock';
import { useFocusMode } from './hooks/useFocusMode';
import { FocusModeBar } from './components/FocusModeBar';
import React, { Component, ErrorInfo, ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { NotificationCentre } from './components/NotificationCentre';
import { reportCrash } from './lib/crash';
import { useAppUpdate } from './lib/appUpdate';
import { deepLinkToQuery, parseDeepLink, parseNotificationLink } from './lib/deepLink';
import { AlertTriangle, ArrowUpRight, BookOpen, CalendarDays, CheckCircle2, ChevronLeft, ChevronRight, Compass, Ghost, GraduationCap, Hourglass, House, Mail, Megaphone, Menu, MessageSquare, Moon, Plus, Radio, Search, Shield, ShieldCheck, Sparkles, Sun, User as UserIcon, Users, WifiOff, X } from 'lucide-react';
import {
  fetchProfileById,
  getMyAccountStatus,
  markChatAsRead,
  seedDefaultAuthConfigIfMissing,
  seedDefaultDepartmentsIfEmpty,
  signOutUser,
  subscribeToAuthState,
  subscribeToOnlinePresence,
  subscribeToOwnProfile,
  subscribeToPublicDirectory,
  subscribeToWorkspaceData,
  type SupabaseAuthUser,
  updateUserLastSeen,
  verifyAlumniAccount,
  type WorkspaceDataHandle,
  type WorkspacePaginationState,
} from './services/supabaseService';
import {
  AcademicResource,
  Announcement,
  ANNOUNCEMENTS_READ_KEY,
  AppTheme,
  AppUser,
  CalendarEvent,
  CampusConfession,
  ChatThread,
  DEFAULT_ALLOWED_EMAIL_DOMAIN,
  DEFAULT_GSU_DEPARTMENTS,
  DepartmentItem,
  formatCompactLevelLabel,
  isAdminRole,
  isAdminUser,
  MarketplaceListing,
  ModerationReport,
  MyAccountStatus,
  RADAR_STATUS_LABELS,
  roleLabel,
  RideErrandPost,
  slugify,
  StarredMessage,
} from './types';
import { RoleBadge } from './components/RoleBadge';
import { UserAvatar } from './components/UserAvatar';
import { bindFunnelFlush } from './services/funnel';
import { setGraduationClassYear } from './utils/graduationClass';
import { fetchEntryConfig } from './services/supabaseService';
import { fetchMyGrantRoles } from './services/grants';
import { usePermissions } from './config/permissions';
import { TabGlide } from './components/ui/Glass';

// The create sheet only exists once the composer has been opened; keeping it out
// of the entry chunk saves its code from every cold start that never composes.
const LazyCampusSheet = React.lazy(() =>
  import('./components/CampusSheet').then((m) => ({ default: m.CampusSheet }))
);

const LazyCreateSheet = React.lazy(() =>
  import('./components/CreateSheet').then((m) => ({ default: m.CreateSheet }))
);

const LazyAuthScreen = React.lazy(() =>
  import('./components/AuthScreen').then((m) => ({ default: m.AuthScreen }))
);
const LazySetPasswordScreen = React.lazy(() =>
  import('./components/AuthScreen').then((m) => ({ default: m.SetPasswordScreen }))
);
const LazyStatusGateScreen = React.lazy(() =>
  import('./components/StatusGateScreen').then((m) => ({ default: m.StatusGateScreen }))
);
const LazyChatsView = React.lazy(() =>
  import('./components/ChatsView').then((m) => ({ default: m.ChatsView }))
);
const LazyConfessionsView = React.lazy(() =>
  import('./components/ConfessionsView').then((m) => ({ default: m.ConfessionsView }))
);
const LazyAnnouncementsView = React.lazy(() =>
  import('./components/AnnouncementsView').then((m) => ({ default: m.AnnouncementsView }))
);
const LazyPeopleView = React.lazy(() =>
  import('./components/PeopleView').then((m) => ({ default: m.PeopleView }))
);
const LazyGpaCalculatorScreen = React.lazy(() =>
  import('./components/GpaCalculatorScreen').then((m) => ({ default: m.GpaCalculatorScreen }))
);
// A whole screen that is only reached from Campus: it does not belong on the
// first load.
const LazyAcademicsView = React.lazy(() =>
  import('./components/AcademicsView').then((m) => ({ default: m.AcademicsView }))
);
const LazyCampusView = React.lazy(() =>
  import('./components/CampusView').then((m) => ({ default: m.CampusView }))
);
import { isCurrentUserFounder } from './services/founder';

const LazyRepositoryView = React.lazy(() =>
  import('./components/RepositoryView').then((m) => ({ default: m.RepositoryView }))
);
const LazyCalendarView = React.lazy(() =>
  import('./components/CalendarView').then((m) => ({ default: m.CalendarView }))
);
const LazyProfileView = React.lazy(() =>
  import('./components/ProfileView').then((m) => ({ default: m.ProfileView }))
);
const LazyAdminView = React.lazy(() =>
  import('./components/AdminView').then((m) => ({ default: m.AdminView }))
);

const DEFAULT_PAGINATION_STATE: WorkspacePaginationState = {
  hasMoreApprovedUsers: false,
  hasMorePendingUsers: false,
  hasMoreAllUsers: false,
  hasMoreAnnouncements: false,
  hasMoreCalendarEvents: false,
  hasMoreResources: false,
  hasMoreMarketplace: false,
  hasMoreStatuses: false,
  hasMoreRideErrands: false,
  hasMoreConfessions: false,
  hasMoreReports: false,
};

type AppTab =
  // The four primary destinations. The centre ＋ is an action, not a tab.
  | 'feed'
  | 'chats'
  | 'campus'
  | 'profile'
  // Sections of the Campus hub. They keep their own history entry so back and
  // links behave, but they never appear in the bottom bar.
  | 'announcements'
  | 'academics'
  // The Gist's one door: reached from the feed, never a primary tab.
  | 'gist'
  // Internal overlay, reached from Profile, never a primary tab.
  | 'admin'
  // Backwards-compatible aliases.
  | 'today'
  | 'courses'
  | 'study'
  | 'calendar'
  | 'repository'
  | 'people';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class AppErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('GSU Connect ErrorBoundary:', error, info);
    // A render crash is the one that blanks the app: report it, then let the
    // recovery screen below offer a reload.
    reportCrash('render', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen app-shell flex items-center justify-center p-4">
          <div className="max-w-md w-full glass-hero p-6 text-center space-y-3">
            <h1 className="text-lg font-bold text-ink">Something went wrong</h1>
            <p className="text-xs text-ink-body dark:text-ink-soft break-words">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[44px] px-5 rounded-xl bg-brand text-on-brand text-sm font-semibold cursor-pointer"
            >
              Reload App
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function MainApp() {
  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<SupabaseAuthUser | null>(null);
  // A successful sign-up can emit SIGNED_IN before AuthScreen has rendered its
  // completion card. Hold that one session until “Sign in to continue” (or
  // Back) acknowledges the card; ordinary sign-ins still route immediately.
  const holdSignupSessionRef = useRef(false);
  const deferredSignupUserRef = useRef<SupabaseAuthUser | null>(null);
  const [passwordRecovery, setPasswordRecovery] = useState(false);
  /** Set after a password change so the sign-in screen can say so. */
  const [authNotice, setAuthNotice] = useState('');
  /** True when the URL says the reset link expired or was already used. */
  const [resetLinkExpired, setResetLinkExpired] = useState(false);
  const [offerForgot, setOfferForgot] = useState(false);
  const [currentUser, setCurrentUser] = useState<AppUser | null>(null);
  const [userLoading, setUserLoading] = useState(true);
  /** Set when the profile read failed on the server (not when the row is absent). */
  const [profileLoadError, setProfileLoadError] = useState<string | null>(null);
  /** The lifecycle check failed (server error or timeout). Never treated as "active". */
  const [accountStatusError, setAccountStatusError] = useState<string | null>(null);
  const [profileReloadKey, setProfileReloadKey] = useState(0);
  const [accountStatus, setAccountStatus] = useState<MyAccountStatus | null>(null);
  const [accountStatusCheckedUid, setAccountStatusCheckedUid] = useState<string | null>(null);
  const [accountExpiredGate, setAccountExpiredGate] = useState(false);
  const [verifyingAlumni, setVerifyingAlumni] = useState(false);
  const [verifyAlumniError, setVerifyAlumniError] = useState<string | null>(null);
  // Grant-only roles (moderator, office staff, ...) arrive from role_grants and
  // widen the stored role for this session. They never replace it.
  const [grantRoles, setGrantRoles] = useState<string[]>([]);
  const permissions = usePermissions(
    currentUser ? { ...currentUser, grants: grantRoles } : currentUser
  );

  const [isFounder, setIsFounder] = useState(false);
  const [adminPanelOpen, setAdminPanelOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<AppTab>('chats');
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  // A notice a notification pointed at: the board scrolls to it and rings it once.
  const [focusedNoticeId, setFocusedNoticeId] = useState<string | null>(null);
  const [externalChatIds, setExternalChatIds] = useState<string[]>([]);
  const activeChatIdRef = useRef<string | null>(null);

  const [chats, setChats] = useState<ChatThread[]>([]);

  const [chatReadsMap, setChatReadsMap] = useState<Record<string, number>>({});
  const [localReadFloorMap, setLocalReadFloorMap] = useState<Record<string, number>>({});
  const [rawUnreadCounts, setRawUnreadCounts] = useState<Record<string, number>>({});

  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [announcementFilterPreset, setAnnouncementFilterPreset] = useState<{
    scope: 'all' | 'global' | 'department' | 'level' | 'faculty';
    nonce: number;
  } | null>(null);
  const [resources, setResources] = useState<AcademicResource[]>([]);
  const [, setMarketplaceListings] = useState<MarketplaceListing[]>([]);
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>([]);
  // Class-time Focus Mode: on while today's timetable covers the current minute.
  const focusMode = useFocusMode(calendarEvents);
  const [, setRideErrands] = useState<RideErrandPost[]>([]);
  const [confessions, setConfessions] = useState<CampusConfession[]>([]);
  const [radarToast, setRadarToast] = useState<{
    chatId: string;
    chatName: string;
    statusLabel: string;
    detail: string;
  } | null>(null);
  const [starredMessages, setStarredMessages] = useState<StarredMessage[]>([]);
  const [jumpToMessage, setJumpToMessage] = useState<{
    chatId: string;
    messageId: string;
    nonce: number;
  } | null>(null);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  // Declared with the other hooks: the shell returns early while auth resolves, so a
  // hook placed after those returns changes the hook count on the first signed-in
  // render (React #310).
  const [createOpen, setCreateOpen] = useState(false);
  // Campus is a sheet in Structure B: reached from the Home strip.
  const [campusSheetOpen, setCampusSheetOpen] = useState(false);
  // Stays true after the first open so the sheet can play its exit transition.
  const [createMounted, setCreateMounted] = useState(false);

  useEffect(() => {
    if (createOpen) setCreateMounted(true);
  }, [createOpen]);

  // Entry points that mean "write a Gist" (the Feed's Open Gist, Create → Gist)
  // hand the Gist screen the defaults for its composer: Campus Gist, posted
  // under your own name. Opening the tab any other way keeps the Confession and
  // anonymous defaults.
  const [gistComposeIntent, setGistComposeIntent] = useState<{
    id: number;
    category: 'Campus Gist';
    postAs: 'named';
  } | null>(null);
  const openGistComposer = useCallback(() => {
    setGistComposeIntent((previous) => ({
      id: (previous?.id ?? 0) + 1,
      category: 'Campus Gist',
      postAs: 'named',
    }));
    setActiveTab('gist');
  }, []);
  const [approvedUsers, setApprovedUsers] = useState<AppUser[]>([]);
  const [pendingUsers, setPendingUsers] = useState<AppUser[]>([]);
  const [allUsers, setAllUsers] = useState<AppUser[]>([]);
  const [reports, setReports] = useState<ModerationReport[]>([]);
  const [departmentDirectory, setDepartmentDirectory] = useState<DepartmentItem[]>([]);
  const [departmentsLoaded, setDepartmentsLoaded] = useState(false);
  const [allowedEmailDomain, setAllowedEmailDomain] = useState<string>(
    DEFAULT_ALLOWED_EMAIL_DOMAIN
  );
  const [authConfigLoaded, setAuthConfigLoaded] = useState(false);
  const [authConfigExists, setAuthConfigExists] = useState(false);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  // A newer build is on the server: offer the reload rather than leave an old
  // bundle running until the next cold start.
  const { updateReady, reload: reloadForUpdate, dismiss: dismissUpdate } = useAppUpdate();
  const [presenceNowMs, setPresenceNowMs] = useState<number>(() => Date.now());
  const [onlineUserIds, setOnlineUserIds] = useState<Set<string>>(() => new Set());
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);
  const [paginationState, setPaginationState] =
    useState<WorkspacePaginationState>(DEFAULT_PAGINATION_STATE);
  const [loadingMoreKey, setLoadingMoreKey] =
    useState<keyof WorkspacePaginationState | null>(null);
  // Until the student picks a theme themselves, the app follows the phone (or
  // browser). Only an explicit choice is remembered, so someone who has never
  // touched the toggle stays in step with their device.
  const [theme, setTheme] = useState<AppTheme>(() => {
    const saved = readStoredTheme();
    if (saved) return saved;
    return prefersDarkMode() ? 'dark' : 'light';
  });
  const themeChosenRef = useRef<boolean>(readStoredTheme() !== null);

  const lastSeenWriteRef = useRef<number>(0);
  const workspaceHandleRef = useRef<WorkspaceDataHandle | null>(null);
  const sessionStartMsRef = useRef<number>(Date.now());
  const seenRadarMapRef = useRef<Map<string, string>>(new Map());

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    // The policy sheets in index.html and the native shell both read the
    // explicit choice, so write it down as well as applying the class.
    root.dataset.theme = theme;
    if (!themeChosenRef.current) return;
    try {
      localStorage.setItem('gsu_theme', theme);
    } catch {
      // Ignore storage quota errors
    }
  }, [theme]);

  // While no choice has been made, keep following the device if it changes.
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const media = window.matchMedia(DARK_MODE_QUERY);
    const onChange = (event: MediaQueryListEvent) => {
      if (!themeChosenRef.current) setTheme(event.matches ? 'dark' : 'light');
    };
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  // A stalled initial session read must never leave the splash spinning: after
  // the timeout the app falls back to the signed-out Welcome screen.
  useEffect(() => {
    if (authReady) return;
    const timer = window.setTimeout(() => setAuthReady(true), SESSION_STARTUP_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [authReady]);

  // Flush queued funnel events when the tab is hidden or the page unloads.
  useEffect(() => bindFunnelFlush(), []);

  // Load the graduate class year once for the whole session so reviewers and
  // the status gate see the same configured cohort as the signup screen.
  useEffect(() => {
    // `entry_config` is authenticated-only. While signed out the entry screens
    // keep the bundled class-year default instead of calling it.
    if (!authUser) return;
    let active = true;
    const load = async () => {
      const config = await fetchEntryConfig();
      if (!active || !config) return;
      setGraduationClassYear(config.graduationClassYear);
    };
    void load();
    return () => {
      active = false;
    };
  }, [authUser]);

  const handleToggleTheme = () => {
    // From here on the student's choice wins over the device setting.
    themeChosenRef.current = true;
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    if (!mobileDrawerOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileDrawerOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileDrawerOpen]);

  useEffect(() => {
    activeChatIdRef.current = activeChatId;
  }, [activeChatId]);

  const handleSignupSessionState = (state: 'submitting' | 'complete' | 'idle') => {
    if (state === 'submitting') {
      deferredSignupUserRef.current = null;
      holdSignupSessionRef.current = true;
      return;
    }
    if (state === 'complete') {
      holdSignupSessionRef.current = true;
      return;
    }

    holdSignupSessionRef.current = false;
    const deferredUser = deferredSignupUserRef.current;
    deferredSignupUserRef.current = null;
    if (deferredUser) {
      setAccountExpiredGate(false);
      setAuthReady(true);
      setUserLoading(true);
      setAuthUser(deferredUser);
    }
  };

  // 1. Auth state listener (Supabase Auth)
  useEffect(() => {
    let previousUid: string | undefined;
    const unsub = subscribeToAuthState((event, session) => {
      const user = session?.user ?? null;
      if (user && holdSignupSessionRef.current) {
        deferredSignupUserRef.current = user;
        setAuthReady(true);
        return;
      }
      setAuthUser(user);
      setAuthReady(true);
      if (event === 'PASSWORD_RECOVERY') {
        setPasswordRecovery(true);
      }
      if (event === 'SIGNED_IN') {
        setAccountExpiredGate(false);
      }
      if (!user) {
        setCurrentUser(null);
        setUserLoading(false);
        // Never let the next account inherit the previous one's open conversation.
        setActiveChatId(null);
        setProfileLoadError(null);
        setAccountStatus(null);
        setAccountStatusError(null);
        setAccountStatusCheckedUid(null);
        setVerifyingAlumni(false);
        setVerifyAlumniError(null);
      } else if (user.id !== previousUid) {
        setUserLoading(true);
      }
      previousUid = user?.id;
    });
    return () => unsub();
  }, []);

  // Change 11: a used or expired recovery link arrives with error_code=otp_expired
  // in the query or hash. Show real copy instead of a blank screen, and strip the
  // parameters so a refresh does not replay the error.
  useEffect(() => {
    const query = new URLSearchParams(location.search);
    const hash = new URLSearchParams(location.hash.replace(/^#/, ''));
    const code = query.get('error_code') || hash.get('error_code') || '';
    const description = query.get('error_description') || hash.get('error_description') || '';
    const isExpired =
      code === 'otp_expired' ||
      /expired|already been used|invalid/i.test(description.replace(/\+/g, ' '));
    if (isExpired) {
      setResetLinkExpired(true);
      try {
        history.replaceState(null, '', location.pathname);
      } catch {
        // ignore
      }
    }
  }, []);

  const finishPasswordReset = () => {
    void completePasswordChange()
      .then(({ othersRevoked }) => {
        // Say it plainly when the other-device sign-out did not happen: the
        // person can then end those sessions themselves.
        setAuthNotice(
          othersRevoked
            ? 'Password changed, please sign in.'
            : 'Password changed, please sign in. Other devices may still be signed in—sign out elsewhere if needed.',
        );
      })
      .catch(() => setAuthNotice('Password changed, please sign in.'))
      .finally(() => {
        setPasswordRecovery(false);
        setCurrentUser(null);
        setAuthUser(null);
        setAccountStatus(null);
        setAccountStatusCheckedUid(null);
      });
  };

  // 2b. A password-recovery link opened inside the installed app arrives as this
  // event: nativeAuthLinks has already set the session from gsuconnect://auth,
  // so show the set-password screen instead of leaving the person on sign-in.
  useEffect(() => {
    const onRecoveryLink = () => setPasswordRecovery(true);
    window.addEventListener('gsu:password-recovery', onRecoveryLink);
    return () => window.removeEventListener('gsu:password-recovery', onRecoveryLink);
  }, []);

  // 2a. Account lifecycle check (expired / verify_pending / alumni / active) after sign-in & profile load
  useEffect(() => {
    if (!authReady || !authUser || userLoading || !currentUser) return;
    // A failed or timed-out check stops here: the retry screen owns the next move.
    if (accountStatusError) return;
    if (accountStatusCheckedUid === authUser.id) return;

    let active = true;
    getMyAccountStatus()
      .then((res) => {
        if (!active) return;
        setAccountStatus(res);
        setAccountStatusError(null);
        setAccountStatusCheckedUid(authUser.id);
        if (res.status === 'expired') {
          setAccountExpiredGate(true);
          signOutUser().catch(() => undefined);
        }
      })
      .catch((err) => {
        if (!active) return;
        console.warn('Account status check failed:', err);
        // Fail closed. Assuming 'active' here is how an expired or unverified
        // account could slip past the gate on a bad network: the check is
        // retried by the person instead, and nothing is marked as checked.
        setAccountStatus(null);
        setAccountStatusError(
          err instanceof Error ? err.message : 'Your account status could not be loaded.',
        );
      });

    return () => {
      active = false;
    };
  }, [authReady, authUser, userLoading, currentUser, accountStatusCheckedUid, accountStatusError]);

  const isAccountStatusReady =
    Boolean(authUser?.id) && accountStatusCheckedUid === authUser?.id;
  const isApproved =
    currentUser?.status === 'approved' &&
    isAccountStatusReady &&
    accountStatus?.status !== 'expired';
  const uid = currentUser?.uid;
  const userDept = currentUser?.department;
  const userLevel = currentUser?.level;
  const userRole = currentUser?.role;

  // Deep links. A push payload, a shared URL and the notification centre all speak
  // the same ?chat= / ?notice= shape, and the jump only happens once the session is
  // trusted, so a signed-out visitor cannot land on a half-loaded screen.
  const handleDeepLink = useCallback((link: string | null) => {
    const target = parseNotificationLink(link);
    if (!target) return;
    if (target.kind === 'chat') {
      setAdminPanelOpen(false);
      setActiveTab('chats');
      setActiveChatId(target.chatId);
      return;
    }
    if (target.kind === 'notice') {
      setAdminPanelOpen(false);
      setActiveChatId(null);
      setFocusedNoticeId(target.noticeId);
      setActiveTab('announcements');
    }
  }, []);

  useEffect(() => {
    if (!isApproved) return;
    const target = parseDeepLink(window.location.search, window.location.hash);
    if (target) handleDeepLink(deepLinkToQuery(target));
  }, [isApproved, handleDeepLink]);

  // A notification tapped inside the installed app arrives as an event rather
  // than a URL, and opens exactly the screen its stored link names.
  useEffect(() => {
    const onPushOpen = (event: Event) => {
      handleDeepLink((event as CustomEvent<string | null>).detail ?? null);
    };
    window.addEventListener('gsu:push-open', onPushOpen);
    return () => window.removeEventListener('gsu:push-open', onPushOpen);
  }, [handleDeepLink]);

  // Back and forward move between the screens a link opened.
  useEffect(() => {
    if (!isApproved) return;
    const onPop = () => {
      const target = parseDeepLink(window.location.search, window.location.hash);
      if (target) handleDeepLink(deepLinkToQuery(target));
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [isApproved, handleDeepLink]);

  // The founder is decided server-side by the owner account, never by profile data.
  useEffect(() => {
    let alive = true;
    if (!uid || !isApproved) {
      setIsFounder(false);
      return;
    }
    isCurrentUserFounder()
      .then((value) => {
        if (alive) setIsFounder(value);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [uid, isApproved]);

  // 1b. Live allowed email domain (always readable) & departments directory (approved users only)
  useEffect(() => {
    const unsub = subscribeToPublicDirectory(Boolean(isApproved), {
      onDepartments: (items) => {
        setDepartmentDirectory(items);
        setDepartmentsLoaded(Boolean(isApproved));
      },
      onAllowedDomain: (domain, exists) => {
        setAllowedEmailDomain(domain);
        setAuthConfigLoaded(true);
        setAuthConfigExists(exists);
      },
    });
    return () => unsub();
  }, [isApproved]);

  const authUid = authUser?.id;
  // 2. Real-time listener for current user's profile row
  useEffect(() => {
    if (!authReady || !authUid) return;
    const unsub = subscribeToOwnProfile(
      authUid,
      (profile) => {
        setCurrentUser(profile);
        setUserLoading(false);
        setProfileLoadError(null);
      },
      (message) => {
        // Signed in, but the profile could not be read. Keep the session and
        // offer a retry instead of pretending the user is signed out.
        setUserLoading(false);
        setProfileLoadError(message);
      }
    );
    return () => unsub();
  }, [authReady, authUid, profileReloadKey]);

  // 3. Live capability grants for this account. A failure just means no grants:
  // the stored role still governs, and the Access tab explains what is missing.
  const grantsForUid = currentUser?.uid;
  useEffect(() => {
    let active = true;
    setGrantRoles([]);
    if (!grantsForUid) return;
    fetchMyGrantRoles(grantsForUid)
      .then((roles) => {
        if (active) setGrantRoles(roles);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [grantsForUid]);

  const retryProfileLoad = () => {
    setProfileLoadError(null);
    setUserLoading(true);
    setProfileReloadKey((key) => key + 1);
  };

  const retryAccountStatus = () => {
    setAccountStatusError(null);
    setAccountStatusCheckedUid(null);
  };

  const refreshOwnProfile = () => {
    if (!authUser?.id) return;
    fetchProfileById(authUser.id)
      .then((profile) => {
        if (profile) {
          setCurrentUser(profile);
          setProfileLoadError(null);
        }
      })
      .catch(() => undefined);
  };

  // Real-time online presence via Supabase Realtime Presence + throttled last_seen write when tab hides
  useEffect(() => {
    if (!isApproved || !uid) {
      lastSeenWriteRef.current = 0;
      setOnlineUserIds(new Set());
      return;
    }

    const unsubPresence = subscribeToOnlinePresence(uid, setOnlineUserIds);

    const tickInterval = window.setInterval(() => {
      setPresenceNowMs(Date.now());
    }, 30_000);

    const writeLastSeenIfDue = () => {
      const now = Date.now();
      if (now - lastSeenWriteRef.current < 10 * 60_000) return;
      lastSeenWriteRef.current = now;
      updateUserLastSeen(uid).catch(() => undefined);
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        writeLastSeenIfDue();
      } else if (document.visibilityState === 'visible') {
        setPresenceNowMs(Date.now());
        refreshOwnProfile();
      }
    };

    const handleReconnect = () => {
      refreshOwnProfile();
      workspaceHandleRef.current?.retryAll();
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('online', handleReconnect);

    return () => {
      unsubPresence();
      window.clearInterval(tickInterval);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('online', handleReconnect);
    };
  }, [isApproved, uid]);

  // Auto-seed default GSU departments and auth config when an admin enters and doc is missing
  useEffect(() => {
    if (
      isApproved &&
      isAdminRole(userRole) &&
      departmentsLoaded &&
      departmentDirectory.length === 0
    ) {
      seedDefaultDepartmentsIfEmpty().catch((err) => {
        console.error('Failed auto-seeding departments:', err);
      });
    }
  }, [isApproved, userRole, departmentsLoaded, departmentDirectory.length]);

  useEffect(() => {
    if (isApproved && isAdminRole(userRole) && authConfigLoaded && !authConfigExists) {
      seedDefaultAuthConfigIfMissing().catch((err) => {
        console.error('Failed auto-seeding auth config:', err);
      });
    }
  }, [isApproved, userRole, authConfigLoaded, authConfigExists]);

  useEffect(() => {
    if (!isApproved || !currentUser || !uid || !userDept || !userLevel || !userRole) {
      workspaceHandleRef.current = null;
      setChats([]);
      setChatReadsMap({});
      setLocalReadFloorMap({});
      setRawUnreadCounts({});
      setAnnouncements([]);
      setAnnouncementFilterPreset(null);
      setResources([]);
      setMarketplaceListings([]);
      setCalendarEvents([]);
      setRideErrands([]);
      setConfessions([]);
      setRadarToast(null);
      seenRadarMapRef.current.clear();
      setStarredMessages([]);
      setJumpToMessage(null);
      setApprovedUsers([]);
      setPendingUsers([]);
      setAllUsers([]);
      setReports([]);
      setPaginationState(DEFAULT_PAGINATION_STATE);
      setLoadingMoreKey(null);
      setWorkspaceError(null);
      return;
    }

    sessionStartMsRef.current = Date.now();

    // Hydrate local read receipt floor for instant 0ms badge clearing (works offline too)
    try {
      const saved = localStorage.getItem(`gsu_chat_reads_${uid}`);
      setLocalReadFloorMap(saved ? (JSON.parse(saved) as Record<string, number>) : {});
    } catch {
      setLocalReadFloorMap({});
    }

    const handle = subscribeToWorkspaceData(
      currentUser,
      () => activeChatIdRef.current,
      {
        onChats: setChats,
        onApprovedUsers: setApprovedUsers,
        onPendingUsers: setPendingUsers,
        onAllUsers: setAllUsers,
        onAnnouncements: setAnnouncements,
        onResources: setResources,
        onMarketplace: setMarketplaceListings,
        onCalendarEvents: setCalendarEvents,
        // Student updates became Moments; nothing renders this lane now.
        onStatuses: () => undefined,
        onRideErrands: setRideErrands,
        onConfessions: setConfessions,
        onStarredMessages: setStarredMessages,
        onUnreadCounts: (counts, readFloors) => {
          setRawUnreadCounts(counts);
          setChatReadsMap((prev) => ({ ...prev, ...readFloors }));
        },
        onReports: setReports,
        onPaginationState: setPaginationState,
        onError: setWorkspaceError,
        // Calls are not exposed in this build until the pilot is approved and secured.
        onIncomingCalls: () => {},
      }
    );
    workspaceHandleRef.current = handle;

    return () => {
      workspaceHandleRef.current = null;
      handle.unsubscribe();
    };
  }, [isApproved, uid, userDept, userLevel, userRole]);

  // Refresh broadcast group chats when Chats tab opens and every 60s while visible
  useEffect(() => {
    if (!isApproved || !uid || activeTab !== 'chats') return;
    workspaceHandleRef.current?.refreshBroadcastChats();
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        workspaceHandleRef.current?.refreshBroadcastChats();
      }
    }, 60_000);
    return () => window.clearInterval(interval);
  }, [isApproved, uid, activeTab]);

  const handleLoadMore = async (key: keyof WorkspacePaginationState) => {
    if (!workspaceHandleRef.current || loadingMoreKey) return;
    setLoadingMoreKey(key);
    try {
      await workspaceHandleRef.current.loadMore(key);
      setWorkspaceError(null);
    } catch (err) {
      setWorkspaceError(
        err instanceof Error
          ? `Unable to load more items: ${err.message}`
          : 'Unable to load more items. Please check your connection and try again.'
      );
    } finally {
      setLoadingMoreKey(null);
    }
  };

  const adminAllGroups = useMemo(
    () => chats.filter((c) => c.type !== 'dm'),
    [chats]
  );

  // Real-time in-app alert banner when a Rep / Helper / Lecturer / Admin broadcasts a Live Class Radar update
  useEffect(() => {
    if (!isApproved || !uid) return;
    for (const chat of chats) {
      if (chat.type === 'dm') continue;
      const updatedMs = chat.radarUpdatedAt?.toMillis?.() ?? 0;
      const sig = `${chat.radarStatus || ''}|${chat.radarCourseCode || ''}|${chat.radarVenue || ''}|${chat.radarExamAt || ''}|${updatedMs}`;
      const prevSig = seenRadarMapRef.current.get(chat.id);
      if (prevSig === sig) continue;
      seenRadarMapRef.current.set(chat.id, sig);

      if (!chat.radarStatus || chat.radarUpdatedBy === uid) continue;
      const isLiveUpdate =
        prevSig !== undefined || updatedMs >= sessionStartMsRef.current - 5_000;
      const isViewingSameChat = activeTab === 'chats' && activeChatId === chat.id;
      if (isLiveUpdate && !isViewingSameChat) {
        const statusLabel = RADAR_STATUS_LABELS[chat.radarStatus];
        const parts = [
          chat.radarCourseCode,
          chat.radarVenue,
          chat.radarExamTitle,
          chat.radarNote,
        ].filter(Boolean);
        setRadarToast({
          chatId: chat.id,
          chatName: chat.name,
          statusLabel,
          detail: parts.join(' · ') || 'Tap to view live class update',
        });
      }
    }
  }, [isApproved, uid, chats, activeTab, activeChatId]);

  // Mark currently open chat as read whenever opened or a new message arrives while viewing it
  const activeChatLastMsgMs = useMemo(() => {
    if (!activeChatId) return 0;
    const found = chats.find((c) => c.id === activeChatId);
    return found?.lastMessageAt?.toMillis() ?? 0;
  }, [chats, activeChatId]);

  useEffect(() => {
    if (!isApproved || !uid || activeTab !== 'chats' || !activeChatId) return;

    const currentFloor = Math.max(
      chatReadsMap[activeChatId] ?? 0,
      localReadFloorMap[activeChatId] ?? 0
    );
    const shouldMark =
      currentFloor === 0 || activeChatLastMsgMs === 0 || activeChatLastMsgMs > currentFloor;

    if (!shouldMark) return;

    if (activeChatLastMsgMs > 0) {
      setLocalReadFloorMap((prev) => {
        if ((prev[activeChatId] ?? 0) >= activeChatLastMsgMs) return prev;
        const updated = { ...prev, [activeChatId]: activeChatLastMsgMs };
        try {
          localStorage.setItem(`gsu_chat_reads_${uid}`, JSON.stringify(updated));
        } catch {
          // Ignore storage quota errors
        }
        return updated;
      });
    }

    markChatAsRead(uid, activeChatId, currentUser?.fullName).catch((err) => {
      console.error('Failed marking chat as read:', err);
    });
  }, [
    isApproved,
    uid,
    currentUser?.fullName,
    activeTab,
    activeChatId,
    activeChatLastMsgMs,
    chatReadsMap,
    localReadFloorMap,
  ]);

  // Track unread announcements via chatReads/system_announcements (zero extra listeners)

  const latestOtherAnnouncementMs = useMemo(() => {
    let maxMs = 0;
    for (const a of announcements) {
      if (a.authorId === uid) continue;
      const ms = a.createdAt?.toMillis() ?? 0;
      if (ms > maxMs) maxMs = ms;
    }
    return maxMs;
  }, [announcements, uid]);

  useEffect(() => {
    if (!isApproved || !uid || activeTab !== 'announcements') return;

    const currentFloor = Math.max(
      chatReadsMap[ANNOUNCEMENTS_READ_KEY] ?? 0,
      localReadFloorMap[ANNOUNCEMENTS_READ_KEY] ?? 0
    );
    const shouldMark =
      currentFloor === 0 || latestOtherAnnouncementMs > currentFloor;

    if (!shouldMark) return;

    if (latestOtherAnnouncementMs > 0) {
      setLocalReadFloorMap((prev) => {
        if ((prev[ANNOUNCEMENTS_READ_KEY] ?? 0) >= latestOtherAnnouncementMs) return prev;
        const updated = { ...prev, [ANNOUNCEMENTS_READ_KEY]: latestOtherAnnouncementMs };
        try {
          localStorage.setItem(`gsu_chat_reads_${uid}`, JSON.stringify(updated));
        } catch {
          // Ignore storage quota errors
        }
        return updated;
      });
    }

    markChatAsRead(uid, ANNOUNCEMENTS_READ_KEY).catch((err) => {
      console.error('Failed marking announcements as read:', err);
    });
  }, [
    isApproved,
    uid,
    activeTab,
    latestOtherAnnouncementMs,
    chatReadsMap,
    localReadFloorMap,
  ]);

  const hasUnreadAnnouncements = useMemo(() => {
    if (!isApproved || activeTab === 'announcements') return false;
    const annReadMs = Math.max(
      chatReadsMap[ANNOUNCEMENTS_READ_KEY] ?? 0,
      localReadFloorMap[ANNOUNCEMENTS_READ_KEY] ?? 0
    );
    return latestOtherAnnouncementMs > annReadMs;
  }, [isApproved, activeTab, latestOtherAnnouncementMs, chatReadsMap, localReadFloorMap]);



  // Admins and the founder used to see every group in their chat list because
  // they are not members of those groups. Keep the list to conversations they
  // actually belong to; other groups stay reachable from the admin workspace.
  const chatsForList = useMemo(() => {
    if (!currentUser) return chats;
    const seesEverything = isAdminUser(currentUser) || isFounder;
    if (!seesEverything) return chats;
    // Admins and the founder can read every chat, so the list is trimmed to the
    // ones they actually belong to. Membership has to be checked explicitly:
    // department and cohort chats carry no participantIds, so testing those
    // alone silently dropped the admin's own channels, including the cohorts
    // they had just been provisioned into.
    return chats.filter(
      (chat) =>
        chat.type === 'general' ||
        chat.type === 'dm' ||
        chat.isMember === true ||
        (chat.participantIds || []).includes(currentUser.uid)
    );
  }, [chats, currentUser, isFounder]);

  const chatsForView = useMemo(() => {
    const extras = chats.filter(
      (chat) => externalChatIds.includes(chat.id) && !chatsForList.some((c) => c.id === chat.id)
    );
    return extras.length ? [...extras, ...chatsForList] : chatsForList;
  }, [chats, chatsForList, externalChatIds]);

  const unreadCounts = useMemo(() => {
    const next: Record<string, number> = {};
    for (const chat of chatsForList) {
      if (activeTab === 'chats' && activeChatId === chat.id) {
        next[chat.id] = 0;
        continue;
      }
      const readMs = Math.max(chatReadsMap[chat.id] ?? 0, localReadFloorMap[chat.id] ?? 0);
      const lastMsgMs = chat.lastMessageAt?.toMillis() ?? 0;
      next[chat.id] = lastMsgMs > readMs ? rawUnreadCounts[chat.id] ?? 0 : 0;
    }
    return next;
  }, [chatsForList, activeTab, activeChatId, chatReadsMap, localReadFloorMap, rawUnreadCounts]);

  const totalUnreadCount = useMemo(
    () => Object.values(unreadCounts).reduce((sum, n) => sum + n, 0),
    [unreadCounts]
  );

  // The permission matrix is the single source of truth for the verification
  // panel. Class reps reach it too, but only for level-scoped student checks.
  const hasAdminTab =
    permissions.canAccessAdminPanel || permissions.canAccessVerificationQueue || isFounder;

  const openReportsCount = useMemo(
    () => reports.filter((r) => r.status === 'open').length,
    [reports]
  );

  const adminBadgeCount =
    isAdminUser(currentUser) || isFounder
      ? pendingUsers.length + openReportsCount
      : pendingUsers.length;

  useEffect(() => {
    if (!hasAdminTab && adminPanelOpen) setAdminPanelOpen(false);
  }, [hasAdminTab, adminPanelOpen]);

  // Android hardware back. Handlers run newest first, so this order means the
  // drawer closes before the admin panel, which closes before the open chat;
  // only at the top level does the press reach the app and exit.
  useAndroidBack(activeTab === 'chats' && activeChatId !== null, () => setActiveChatId(null));
  useAndroidBack(Boolean(adminPanelOpen && hasAdminTab), () => setAdminPanelOpen(false));
  useAndroidBack(mobileDrawerOpen, () => setMobileDrawerOpen(false));

  useBodyScrollLock(mobileDrawerOpen);



  const effectiveDepartments: DepartmentItem[] = useMemo(() => {
    if (departmentDirectory.length > 0) return departmentDirectory;
    return DEFAULT_GSU_DEPARTMENTS.map((d) => ({
      id: slugify(d.name),
      name: d.name,
      faculty: d.faculty,
      durationYears: d.durationYears,
    }));
  }, [departmentDirectory]);

  // Every student sees four notice tiers: school, faculty, department and level.
  const myAnnouncements = useMemo(() => {
    if (!currentUser) return announcements;
    const faculty = effectiveDepartments.find((d) => d.name === currentUser.department)?.faculty;
    return announcements.filter((notice) => {
      switch (notice.audienceKind) {
        case 'faculty':
          return Boolean(faculty) && notice.audienceValue === faculty;
        case 'department':
          return notice.audienceValue === currentUser.department;
        case 'level':
          return notice.audienceValue === currentUser.level;
        case 'school':
        default:
          return true;
      }
    });
  }, [announcements, currentUser, effectiveDepartments]);

  // The persisted layer. Signed out, this clears rather than keeping the last
  // person's numbers on screen.
  const storedEngagement = useEngagement(currentUser?.uid ?? null);

  // The weekly cohort board. Re-read whenever the streak moves, because scoring
  // and standings move together.
  const leaderboard = useLeaderboard(
    currentUser?.uid ?? null,
    storedEngagement.snapshot?.streak?.current ?? null,
  );

  /**
   * Engagement, in two layers.
   *
   * The derived layer (lib/engagement.ts) needs no query and is always available,
   * so the card renders something true on the first frame. The persisted layer
   * (lib/campusEngagement.ts) then supersedes the counts with what the database
   * actually awarded. Until it settles — or forever, if the tables are not there —
   * the derived numbers stand on their own.
   */
  const engagement = useMemo(() => {
    if (!currentUser) {
      return {
        streak: { current: 0, longest: 0, activeToday: false, activeDays: [] },
        points: { total: 0, awards: [] },
        badges: [],
      };
    }
    const derivedStreak = deriveStreak(currentUser, announcements, confessions);
    const derived = {
      streak: derivedStreak,
      points: computePoints(currentUser, announcements, confessions),
      badges: computeBadges(currentUser, announcements, confessions, derivedStreak),
    };
    return mergeEngagement(derived, storedEngagement.snapshot);
  }, [currentUser, announcements, confessions, storedEngagement.snapshot]);

  /**
   * Unread notice counts per tier, so the Chats tab can badge each entry point
   * instead of asking people to open the board and re-filter to find out whether
   * anything arrived. Uses the same read floor as the Notices tab badge.
   */
  const noticeCounts = useMemo(() => {
    const floor = Math.max(
      chatReadsMap[ANNOUNCEMENTS_READ_KEY] ?? 0,
      localReadFloorMap[ANNOUNCEMENTS_READ_KEY] ?? 0
    );
    const counts = { global: 0, faculty: 0, department: 0, level: 0 };
    if (!uid) return counts;
    for (const notice of myAnnouncements) {
      if (notice.authorId === uid) continue;
      const ms = notice.createdAt?.toMillis() ?? 0;
      if (ms <= floor) continue;
      const kind = notice.audienceKind || 'school';
      if (kind === 'school') counts.global += 1;
      else if (kind === 'faculty') counts.faculty += 1;
      else if (kind === 'department') counts.department += 1;
      else if (kind === 'level') counts.level += 1;
    }
    return counts;
  }, [myAnnouncements, uid, chatReadsMap, localReadFloorMap]);

  const handleVerifyAlumni = async () => {
    if (verifyingAlumni) return;
    setVerifyingAlumni(true);
    setVerifyAlumniError(null);
    try {
      await verifyAlumniAccount();
      setAccountStatus((prev) =>
        prev
          ? {
              ...prev,
              status: 'alumni',
              alumni_verified_at: new Date().toISOString(),
            }
          : prev
      );
      refreshOwnProfile();
    } catch (err) {
      setVerifyAlumniError(
        err instanceof Error ? err.message : 'Unable to verify your Alumni account right now.'
      );
    } finally {
      setVerifyingAlumni(false);
    }
  };

  if (resetLinkExpired) {
    return (
      <div className="app-shell relative min-h-[100dvh] overflow-x-clip bg-transparent">
        <div className="mx-auto flex min-h-[100dvh] w-full max-w-[460px] flex-col bg-transparent px-5 pt-safe sm:px-6">
          <main className="flex flex-1 flex-col items-center justify-center py-8 text-center">
            <span className="grid h-16 w-16 place-items-center rounded-full border border-line bg-surface text-warn shadow-sm">
              <Hourglass className="h-7 w-7" aria-hidden="true" />
            </span>
            <h1 className="mt-5 font-display text-[34px] font-extrabold leading-[1.06] tracking-[-0.035em] text-ink">
              This link has expired
            </h1>
            <p className="mt-3 max-w-[36ch] text-[14.5px] leading-relaxed text-ink-muted">
              Reset links can only be used once and expire after an hour. Request a new one and it will arrive in the same inbox.
            </p>
          </main>

          <div className="sticky bottom-0 z-20 -mx-5 mt-auto space-y-1 bg-transparent px-5 pb-safe-3 pt-5 sm:-mx-6 sm:px-6">
            <button
              type="button"
              onClick={() => {
                setResetLinkExpired(false);
                setOfferForgot(true);
              }}
              className="lg lg-prim flex min-h-[52px] w-full items-center justify-center rounded-full px-5 text-[15px] font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-focus cursor-pointer"
            >
              Request a new link
            </button>
            <p className="text-center text-[12.5px] text-ink-muted">
              <a
                href={SUPPORT_MAILTO}
                className="inline-flex min-h-[40px] items-center justify-center font-semibold text-brand underline underline-offset-2"
              >
                Contact {SUPPORT_EMAIL}
              </a>
            </p>
            <p className="text-center text-[12.5px] text-ink-muted">
              <button
                type="button"
                onClick={() => {
                  setResetLinkExpired(false);
                  setOfferForgot(false);
                }}
                className="min-h-[40px] font-semibold text-brand hover:underline cursor-pointer"
              >
                Back to sign in
              </button>
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (passwordRecovery) {
    return (
      <React.Suspense
        fallback={
          <div className="min-h-screen app-shell flex items-center justify-center p-6">
            <p className="text-sm font-semibold text-ink-body dark:text-ink-soft">Loading...</p>
          </div>
        }
      >
        <LazySetPasswordScreen onComplete={finishPasswordReset} />
      </React.Suspense>
    );
  }

  if (accountExpiredGate) {
    return (
      <div className="min-h-screen app-shell flex flex-col items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md glass-hero p-7 sm:p-8 space-y-6 text-center shadow-resting">
          <div className="w-16 h-16 rounded-3xl mx-auto flex items-center justify-center bg-danger-bg dark:bg-danger-bg/60 text-danger">
            <AlertTriangle className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            <h1 className="text-xl font-bold text-ink">
              Account expired
            </h1>
            <p className="text-sm text-ink-body dark:text-ink-soft leading-relaxed">
              Your Alumni account has expired because it was not verified before the verification deadline.
            </p>
          </div>

          <div className="rounded-2xl bg-sunken dark:bg-sunken/70 border border-line/80 p-4 text-xs text-ink-body dark:text-ink-soft leading-relaxed space-y-2">
            <p>
              If you still need Alumni access or mentor exemption, please contact GSU Connect support:
            </p>
            <a
              href={SUPPORT_MAILTO}
              className="inline-flex items-center justify-center gap-1.5 font-semibold text-brand hover:underline break-all"
            >
              <Mail className="w-3.5 h-3.5 shrink-0" />
              <span>{SUPPORT_EMAIL}</span>
            </a>
          </div>

          <button
            type="button"
            onClick={() => setAccountExpiredGate(false)}
            className="w-full min-h-[46px] rounded-2xl bg-brand hover:bg-brand-strong text-on-brand text-sm font-semibold transition-colors cursor-pointer"
          >
            Back to Sign In
          </button>
        </div>
      </div>
    );
  }

  if (
    !authReady ||
    (authUser && userLoading) ||
    (authUser && currentUser && accountStatusCheckedUid !== authUser.id)
  ) {
    return (
      <div className="min-h-screen app-shell flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-brand text-on-brand flex items-center justify-center">
            <GraduationCap className="w-6 h-6" />
          </div>
          <p className="text-sm font-semibold text-ink-body dark:text-ink-soft">Loading GSU Connect...</p>
        </div>
      </div>
    );
  }

  if (authUser && !currentUser && !isOnline) {
    return (
      <div className="min-h-screen app-shell flex flex-col items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md glass-hero p-7 sm:p-8 space-y-5 text-center shadow-resting">
          <div className="w-16 h-16 rounded-3xl mx-auto flex items-center justify-center bg-warn-bg dark:bg-warn-bg/60 text-warn">
            <WifiOff className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <h1 className="text-xl font-bold text-ink">
              You&apos;re offline
            </h1>
            <p className="text-sm text-ink-body dark:text-ink-soft leading-relaxed">
              We couldn&apos;t load your GSU Connect profile yet because there&apos;s no internet connection.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={refreshOwnProfile}
              className="flex-1 min-h-[46px] rounded-2xl bg-brand hover:bg-brand-strong text-on-brand text-sm font-semibold transition-colors cursor-pointer"
            >
              Retry
            </button>
            <button
              type="button"
              onClick={() => {
                signOutUser().catch(() => undefined);
              }}
              className="flex-1 min-h-[46px] rounded-2xl border border-line hover:bg-sunken text-ink-soft text-sm font-semibold transition-colors cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Signed in, but a read the app needs before it can trust the session failed.
  // Neither case is a signed-out state: keep the session, explain the problem
  // and let the person retry.
  const loadFailure =
    authUser && !currentUser && profileLoadError
      ? {
          title: "We couldn't load your profile",
          body: "You are still signed in, but GSU Connect couldn't fetch your details. This is usually a connection or server problem, and your account is safe.",
        }
      : authUser && accountStatusError
        ? {
            title: "We couldn't confirm your account",
            body: "You are still signed in, but GSU Connect couldn't check your account status. This is usually a connection or server problem, and nothing has changed on your account.",
          }
        : null;

  if (loadFailure) {
    return (
      <div className="min-h-screen app-shell flex flex-col items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md glass-hero p-7 sm:p-8 space-y-5 text-center shadow-resting">
          <div className="w-16 h-16 rounded-3xl mx-auto flex items-center justify-center bg-warn-bg dark:bg-warn-bg/60 text-warn">
            <AlertTriangle className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <h1 className="text-xl font-bold text-ink">
              {loadFailure.title}
            </h1>
            <p className="text-sm text-ink-body dark:text-ink-soft leading-relaxed">
              {loadFailure.body}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={authUser && !currentUser ? retryProfileLoad : retryAccountStatus}
              className="flex-1 min-h-[46px] rounded-2xl bg-brand hover:bg-brand-strong text-on-brand text-sm font-semibold transition-colors cursor-pointer"
            >
              Try again
            </button>
            <button
              type="button"
              onClick={() => {
                signOutUser().catch(() => undefined);
              }}
              className="flex-1 min-h-[46px] rounded-2xl border border-line hover:bg-sunken text-ink-soft text-sm font-semibold transition-colors cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!authUser || !currentUser) {
    return (
      <React.Suspense
        fallback={
          <div className="min-h-screen app-shell flex items-center justify-center p-6">
            <p className="text-sm font-semibold text-ink-body dark:text-ink-soft">Loading GSU Connect...</p>
          </div>
        }
      >
        <LazyAuthScreen
          departments={effectiveDepartments}
          notice={authNotice || undefined}
          startInForgot={offerForgot}
          onSignupSessionState={handleSignupSessionState}
        />
      </React.Suspense>
    );
  }

  if (currentUser.status !== 'approved') {
    return (
      <>
        <React.Suspense
          fallback={
            <div className="min-h-screen app-shell flex items-center justify-center p-6">
              <p className="text-sm font-semibold text-ink-body dark:text-ink-soft">Loading status...</p>
            </div>
          }
        >
          <LazyStatusGateScreen
            onChecked={setCurrentUser}
            user={currentUser}
            authUser={authUser}
            departments={effectiveDepartments}
          />
        </React.Suspense>
        {authUser && (
          <React.Suspense fallback={null}>
            <LazyRecoveryEmailConfirm />
          </React.Suspense>
        )}
        {/* The status gate already has an inline recovery-email editor; the
            floating verification prompt only appears once the account is approved. */}
      </>
    );
  }

  // Amendment A: an account whose server status we do not recognise never reaches
  // the app shell. pending / rejected already have their own gate above; anything
  // else (suspended, inactive, no_profile, a failed refresh) lands here.
  if (
    currentUser.status === 'approved' &&
    !['active', 'alumni', 'verify_pending'].includes(accountStatus?.status ?? '')
  ) {
    return (
      <div className="min-h-screen app-shell flex flex-col items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md glass-hero p-7 sm:p-8 space-y-5 text-center shadow-resting">
          <div className="w-16 h-16 rounded-3xl mx-auto flex items-center justify-center bg-warn-bg text-warn">
            <AlertTriangle className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <h1 className="text-xl font-bold text-ink">Account not available</h1>
            <p className="text-sm text-ink-body leading-relaxed">
              We&apos;re signed in, but this account is not in a state the app can open. Contact
              support and we will sort it out.
            </p>
          </div>
          <div className="space-y-2">
            <a
              href={SUPPORT_MAILTO}
              className="flex w-full min-h-[46px] items-center justify-center rounded-2xl bg-brand hover:bg-brand-strong text-on-brand text-sm font-semibold transition-colors"
            >
              Contact {SUPPORT_EMAIL}
            </a>
            <button
              type="button"
              onClick={() => {
                void signOutUser().catch(() => undefined);
                setCurrentUser(null);
              }}
              className="w-full min-h-[46px] rounded-2xl border border-line hover:bg-sunken text-ink-soft text-sm font-semibold transition-colors cursor-pointer"
            >
              Sign out
            </button>
          </div>
        </div>
      </div>
    );
  }

  const navItems: {
    id: AppTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
    dot?: boolean;
  }[] = [
    { id: 'feed', label: 'Home', icon: Megaphone, dot: hasUnreadAnnouncements },
    { id: 'chats', label: 'Chats', icon: MessageSquare, badge: totalUnreadCount },
    { id: 'gist', label: 'Gist', icon: Ghost },
    { id: 'campus', label: 'Campus', icon: Compass },
    { id: 'profile', label: 'Me', icon: UserIcon },
  ];

  // Structure B: Home, Chats, Gist, Me around the centre create action, with
  // Campus promoted to a sheet reached from the Home strip. Admin/verification
  // stays an overlay from Me, so it is never a tab.
  const primaryTabs: AppTab[] = ['feed', 'chats', 'gist', 'profile'];
  const mobileCoreTabs = primaryTabs;
  // Column each destination occupies. The create action owns column 2, so the
  // Campus sections (which share the Campus column) glide to slot 3.
  const tabSlots: Partial<Record<AppTab, number>> = {
    feed: 0,
    chats: 1,
    gist: 3,
    // Campus is a tab now (slot 3, where Gist used to sit).
    campus: 3,
    announcements: 0,
    academics: 0,
    profile: 4,
  };
  const activeTabIndex = tabSlots[activeTab] ?? 0;
  // The bar's five columns, in order. The create action sits in the middle.
  const tabBarSlots: (AppTab | 'create')[] = ['feed', 'chats', 'create', 'campus', 'profile'];
  const mobileDrawerSecondaryTabs: AppTab[] = [];
  const drawerHasAttention = hasUnreadAnnouncements;
  const drawerAttentionCount = 0;

  const pageTitles: Record<AppTab, string> = {
    feed: 'Feed',
    chats: 'Chats',
    announcements: 'Campus · Notices',
    campus: 'Campus',
    academics: 'Campus · Academics',
    gist: 'Campus · Gist',
    profile: 'Me',
    admin: 'Verification & Admin',
    today: 'Chats',
    courses: 'Academics',
    study: 'Academics',
    calendar: 'Academics · Timetable',
    repository: 'Academics · Materials',
    people: 'Campus · Directory',
  };
  const pageTitle = adminPanelOpen
    ? permissions.canAccessVerificationQueue && !permissions.canAccessAdminPanel
      ? 'Verification panel'
      : isFounder
        ? 'Founder workspace'
        : 'Verification & Admin Panel'
    : pageTitles[activeTab];

  const hideMobileBottomBar = activeTab === 'chats' && activeChatId !== null;

  /*
   * Where the recovery prompt is allowed to appear.
   *
   * It is a nudge, never a blocker, so it stays off every screen that is itself
   * asking the user for something: the signed-out entry, the unverified gate
   * (those screens already carry their own recovery editor), the offline and
   * first-boot states, and the Founder/Admin workspace. `currentUser.status`
   * and `accountStatus` are already the source of truth for the gate, so this
   * reads them rather than inventing a second notion of "verified".
   */
  const appShellReady =
    Boolean(currentUser) &&
    currentUser.status === 'approved' &&
    ['active', 'alumni', 'verify_pending'].includes(accountStatus?.status ?? '') &&
    isOnline;
  const recoveryPromptAllowed = appShellReady && !(adminPanelOpen && hasAdminTab);

  const handleSelectTab = (tabId: AppTab) => {
    setMobileDrawerOpen(false);
    setAdminPanelOpen(false);
    // Older in-app links fold into the five live destinations.
    const tabAliases: Partial<Record<AppTab, AppTab>> = {
      today: 'chats',
      courses: 'academics',
      study: 'academics',
      calendar: 'academics',
      repository: 'academics',
      people: 'campus',
      admin: 'profile',
      // The old Notice Board tab is now a Campus section.
      announcements: 'announcements',
    };
    const target = tabAliases[tabId] ?? tabId;
    setActiveTab(target);
    if (target !== 'chats') setActiveChatId(null);
  };

  return (
    <div className="min-h-screen app-shell flex flex-col bg-transparent md:flex-row">
      {/* Desktop / Tablet Left Navigation Rail */}
      <aside className="glass-chrome app-rail relative hidden md:flex md:w-64 lg:w-72 md:flex-col md:fixed md:top-0 md:left-0 md:inset-y-0 z-30">
        <div className="flex min-h-0 flex-1 flex-col gap-5 px-3 pb-4 pt-5">
          {/* Brand header */}
          <div className="flex items-center gap-2.5 px-2">
            <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-brand text-on-brand shadow-resting">
              <GraduationCap className="h-[21px] w-[21px]" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block truncate font-display text-[15px] font-extrabold leading-tight tracking-[-0.02em] text-ink">
                GSU Connect
              </span>
              <span className="block truncate text-[11px] font-semibold leading-tight text-ink-muted">
                Gombe State University
              </span>
            </span>
          </div>

          {/* Primary action */}
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="group flex min-h-[46px] w-full items-center gap-2.5 rounded-[14px] bg-accent-subtle pl-4 pr-3 text-left text-ink ring-1 ring-accent-line shadow-resting transition-[background-color,transform] hover:bg-accent-subtle active:scale-[0.985] cursor-pointer"
          >
            <Plus className="h-[18px] w-[18px] shrink-0 text-accent-deep" aria-hidden="true" />
            <span className="flex-1 text-[13.5px] font-bold tracking-[-0.01em]">Create</span>
            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-accent/15 text-accent-deep">
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </button>

          <nav aria-label="Primary navigation" className="flex flex-col gap-0.5">
          {primaryTabs.map((tabId) => {
            const item = navItems.find((navItem) => navItem.id === tabId)!;
              const Icon = item.icon;
              // Campus is a section, not a single tab: its notices, timetable
              // and materials sub-views all belong to that rail entry.
              const isActive =
                activeTab === item.id ||
                (item.id === 'campus' &&
                  ['announcements', 'academics', 'gist'].includes(activeTab));
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => handleSelectTab(item.id)}
                  className={`group relative flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 text-left text-[13.5px] font-semibold transition-colors cursor-pointer ${
                    isActive
                      ? 'text-brand'
                      : 'text-ink-body hover:bg-sunken/80 hover:text-ink'
                  }`}
                >
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="gx-pill-in absolute inset-0 rounded-xl border border-success-line/70 bg-brand-subtle shadow-[inset_0_1px_0_rgba(255,255,255,0.6)] dark:border-success-line/60 dark:bg-brand-subtle/60 dark:shadow-none"
                    />
                  )}
                  {/* Leading accent rail: reads as "you are here" even at a glance. */}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-brand"
                    />
                  )}
                  <span className="relative z-10 flex min-w-0 flex-1 items-center gap-2.5">
                    <Icon
                      className={`h-[18px] w-[18px] shrink-0 transition-colors ${
                        isActive ? 'text-brand' : 'text-ink-muted group-hover:text-ink-soft'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge !== undefined && item.badge > 0 ? (
                    <span className="relative z-10 flex h-[18px] min-w-[18px] shrink-0 items-center justify-center rounded-full bg-brand px-1.5 font-mono text-[10.5px] font-bold tabular-nums text-on-brand">
                      {item.badge > 99 ? '99+' : item.badge}
                    </span>
                  ) : (
                    item.dot && (
                      <span
                        aria-label="Unread updates"
                        className="relative z-10 h-2 w-2 shrink-0 rounded-full bg-brand"
                      />
                    )
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Account card */}
        <div className="rounded-2xl border border-line bg-surface p-2 shadow-resting">
          <button
            type="button"
            onClick={() => handleSelectTab('profile')}
            title="Open profile"
            className={`flex w-full min-w-0 items-center gap-2.5 rounded-xl p-1.5 text-left transition-colors cursor-pointer ${
              activeTab === 'profile' && !adminPanelOpen
                ? 'bg-brand-subtle/70 dark:bg-brand-subtle/40'
                : 'hover:bg-sunken/80'
            }`}
          >
            <UserAvatar
              name={currentUser.fullName}
              photoURL={currentUser.photoURL}
              avatarId={currentUser.avatarId}
              size="md"
              roundedClass="rounded-xl"
              fallbackClassName="bg-brand text-on-brand"
            />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[12.5px] font-bold leading-tight text-ink">
                {currentUser.fullName}
              </span>
              <span className="mt-1 flex items-center gap-1.5">
                <span className="truncate text-[11px] font-medium leading-tight text-ink-muted">
                  {formatCompactLevelLabel(currentUser.level, currentUser.is_alumni)}
                  {currentUser.department ? ` · ${currentUser.department}` : ''}
                </span>
              </span>
            </span>
          </button>
          <div className="mt-1.5 flex items-center justify-between gap-1 border-t border-line/70 px-0.5 pt-1.5">
            <span
              className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] ${
                isFounder || isAdminUser(currentUser)
                  ? 'bg-accent-subtle text-accent-deep'
                  : 'bg-sunken text-ink-muted'
              }`}
            >
              {(isFounder || isAdminUser(currentUser)) && (
                <Shield className="h-2.5 w-2.5" aria-hidden="true" />
              )}
              {roleLabel(currentUser.role)}
            </span>
            <button
              type="button"
              onClick={handleToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-sunken hover:text-ink cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="h-3.5 w-3.5 text-warn" />
              ) : (
                <Moon className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 md:pl-64 lg:pl-72 flex flex-col min-h-screen bg-transparent">
        {/* Compact Sticky Mobile & Page Header */}
        <header
          className={`sticky top-0 z-20 pt-safe ${
            hideMobileBottomBar ? 'hidden lg:flex' : 'flex'
          } ${activeTab === 'profile' || activeTab === 'chats' ? 'max-md:hidden' : ''} ${
            activeTab === 'chats' ? 'px-3 py-2' : 'px-3 pb-1 pt-2 sm:px-6'
          }`}
        >
          {/*
           * Two different headers behind one component:
           *  - below md there is no rail, so this is the app bar: menu, mark,
           *    title, notifications.
           *  - at md and up the rail already carries the brand, so this row is
           *    the workspace bar: what you are looking at on the left, who you
           *    are and what needs you on the right.
           */}
          <div
            className={`gx-appbar flex-1 flex items-center justify-between gap-3 bg-canvas text-ink md:bg-surface ${
              activeTab === 'chats'
                ? 'min-h-14 rounded-[28px] px-3'
                : 'min-h-14 min-w-0 rounded-2xl border border-line px-3 sm:px-4'
            } max-md:min-h-0 max-md:rounded-none max-md:border-0 max-md:px-4 max-md:pt-2 max-md:pb-2`}
          >
          <div className="flex items-center gap-2 min-w-0 md:gap-3">
            {/* On phones the logo tile is the campus menu, so the prototype's
                wordmark header keeps every destination reachable. */}
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open campus menu"
              aria-expanded={mobileDrawerOpen}
              className="md:hidden relative -ml-0.5 grid h-[34px] w-[34px] shrink-0 place-items-center rounded-[10px] bg-brand text-on-brand transition-transform active:scale-95 cursor-pointer"
            >
              <GraduationCap className="h-[21px] w-[21px]" aria-hidden="true" />
              {drawerHasAttention && (
                <span
                  aria-label="New campus updates or moderation items"
                  className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-coral ring-2 ring-canvas"
                />
              )}
            </button>
            <span className="md:hidden whitespace-nowrap font-display text-[22px] font-extrabold leading-none tracking-tight text-ink">
              GSU<span className="text-brand">connect</span>
            </span>
            {/* Desktop: an eyebrow over the title, so the workspace states its own context. */}
            <div className="hidden min-w-0 md:block">
              <p className="text-[10px] font-bold uppercase tracking-[0.09em] text-ink-muted">
                {adminPanelOpen && hasAdminTab ? 'Administration' : 'Workspace'}
              </p>
              <h1 className="truncate text-[15px] font-bold leading-tight tracking-[-0.015em] text-ink">
                {pageTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 sm:gap-2">
            <button
              type="button"
              onClick={() => handleSelectTab('people')}
              aria-label="Search people and campus"
              className="md:hidden grid h-10 w-10 shrink-0 place-items-center rounded-full bg-surface text-ink ring-1 ring-line transition-transform active:scale-95 cursor-pointer"
            >
              <Search className="h-[18px] w-[18px]" aria-hidden="true" />
            </button>
            {/* Desktop identity chip */}
            <button
              type="button"
              onClick={() => handleSelectTab('profile')}
              title="Open your profile"
              className="hidden items-center gap-2 rounded-xl border border-line bg-sunken/60 min-h-[44px] py-1 pl-1 pr-2.5 transition-colors hover:border-line-strong hover:bg-sunken md:flex cursor-pointer"
            >
              <UserAvatar
                name={currentUser.fullName}
                photoURL={currentUser.photoURL}
                avatarId={currentUser.avatarId}
                size="sm"
                roundedClass="rounded-lg"
                fallbackClassName="bg-brand text-on-brand"
              />
              <span className="max-w-[9rem] truncate text-[12px] font-semibold text-ink-soft">
                {currentUser.fullName}
              </span>
            </button>
            <span className="gx-appbar-soft inline-flex">
              <NotificationCentre uid={currentUser.uid} onOpenLink={handleDeepLink} />
            </span>
            <span className="gx-appbar-soft hidden text-[11px] font-mono truncate text-ink-muted sm:inline md:hidden lg:inline">
              {currentUser.idNumber}
            </span>
          </div>
          </div>
        </header>

        <FocusModeBar
          active={focusMode.active}
          sessionTitle={focusMode.session?.title ?? null}
          endsAtLabel={focusMode.endsAtLabel}
          simulating={focusMode.simulating}
          canSimulate={isAdminUser(currentUser) || isFounder}
          onToggleSimulation={focusMode.toggleSimulation}
        />

        {!isOnline && (
          <div
            role="status"
            className="bg-warn-bg dark:bg-warn-bg/60 border-b border-warn-line/80 dark:border-warn/70 text-warn dark:text-warn-line px-4 py-2 text-[12.5px] font-semibold leading-snug flex items-center justify-center gap-2 text-center"
          >
            <WifiOff className="w-4 h-4 text-warn shrink-0" aria-hidden="true" />
            <span>Offline · Showing cached chats. Messages will send when you reconnect.</span>
          </div>
        )}

        {updateReady && (
          <div
            role="status"
            className="bg-brand-subtle dark:bg-brand-subtle/40 border-b border-success-line dark:border-success-line/70 text-brand px-4 py-1.5 text-xs font-medium flex items-center justify-center gap-3"
          >
            <span>A new version of GSU Connect is ready.</span>
            <button
              type="button"
              onClick={reloadForUpdate}
              className="min-h-[28px] rounded-full bg-brand px-3 text-[12px] font-bold text-on-brand"
            >
              Reload
            </button>
            <button
              type="button"
              onClick={dismissUpdate}
              className="text-[12px] font-semibold text-brand/80 underline"
            >
              Later
            </button>
          </div>
        )}

        {accountStatus?.status === 'verify_pending' && (() => {
          const deadlineMs = accountStatus.verify_deadline
            ? Date.parse(accountStatus.verify_deadline)
            : NaN;
          const daysRemaining = Number.isFinite(deadlineMs)
            ? Math.max(0, Math.ceil((deadlineMs - Date.now()) / 86_400_000))
            : 0;
          return (
            <div
              role="status"
              className="bg-warn-bg dark:bg-warn-bg/70 border-b border-warn-line dark:border-warn/80 text-warn dark:text-warn px-4 py-2.5 text-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5"
            >
              <div className="flex items-start sm:items-center gap-2 min-w-0">
                <AlertTriangle className="w-4 h-4 text-warn shrink-0 mt-0.5 sm:mt-0" />
                <div className="space-y-0.5 min-w-0">
                  <p className="font-semibold leading-snug">
                    Your Alumni account needs verification. Verify within {daysRemaining}{' '}
                    {daysRemaining === 1 ? 'day' : 'days'} to keep access.
                  </p>
                  {verifyAlumniError && (
                    <p className="text-[12px] text-danger font-medium">
                      {verifyAlumniError}
                    </p>
                  )}
                </div>
              </div>
              <button
                type="button"
                disabled={verifyingAlumni}
                onClick={handleVerifyAlumni}
                className="min-h-[36px] px-3.5 rounded-xl bg-brand hover:bg-brand-strong disabled:opacity-60 text-on-brand text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer self-start sm:self-center"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{verifyingAlumni ? 'Verifying...' : 'Verify my account'}</span>
              </button>
            </div>
          );
        })()}

        {radarToast && (
          <div
            role="status"
            className="bg-brand text-on-brand px-4 py-2 text-xs flex items-center justify-between gap-3 border-b border-brand"
          >
            <div className="flex items-center gap-2 min-w-0">
              <Radio className="w-4 h-4 shrink-0 animate-pulse" />
              <p className="truncate">
                <span className="font-bold">
                  {radarToast.chatName} · {radarToast.statusLabel}:
                </span>{' '}
                <span className="text-success-line">{radarToast.detail}</span>
              </p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  const targetChatId = radarToast.chatId;
                  setRadarToast(null);
                  setActiveChatId(targetChatId);
                  setActiveTab('chats');
                }}
                className="min-h-[30px] px-2.5 rounded-lg bg-surface text-brand font-bold text-[12px] hover:bg-brand-subtle cursor-pointer"
              >
                View Chat
              </button>
              <button
                type="button"
                onClick={() => setRadarToast(null)}
                aria-label="Dismiss class radar alert"
                className="h-11 w-11 rounded-lg hover:bg-brand flex items-center justify-center cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {workspaceError && (
          <div
            role="alert"
            className="bg-danger-bg dark:bg-danger-bg/60 border-b border-danger-line/80 dark:border-danger/70 text-danger px-4 py-2 text-xs font-medium flex items-center justify-between gap-3"
          >
            <span className="truncate">{workspaceError}</span>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setWorkspaceError(null);
                  workspaceHandleRef.current?.retryAll();
                }}
                className="min-h-[28px] px-2.5 rounded-lg bg-danger hover:bg-danger text-danger-on font-semibold text-[12px] cursor-pointer"
              >
                Retry
              </button>
              <button
                type="button"
                onClick={() => setWorkspaceError(null)}
                aria-label="Dismiss workspace error"
                className="h-11 w-11 rounded-lg hover:bg-danger-line/60 hover:bg-danger/60 flex items-center justify-center cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Recovery nudge: an in-flow banner above the workspace, never an overlay. */}
        {recoveryPromptAllowed && (
          <div className="w-full px-3 pt-3 sm:px-6 sm:pt-4">
            <div className="mx-auto w-full max-w-5xl">
              <React.Suspense fallback={null}>
                <LazyRecoveryEmailPrompt />
              </React.Suspense>
            </div>
          </div>
        )}

        <main
          key={activeTab}
          className={`page-enter mx-auto w-full flex-1 bg-transparent ${
            /* A chat room owns the full column; every other workspace caps at a
               readable measure but still uses the width it is given, so Feed,
               Campus and Me read as a desktop page rather than a phone column. */
            hideMobileBottomBar
              ? 'max-w-none p-0 lg:px-6 lg:py-4 lg:pb-6'
              : /* Feed is full-bleed on a phone: its rows carry their own padding
                   and hairlines, as the prototype's do. */
                activeTab === 'feed'
                ? 'max-w-6xl px-0 py-0 pb-28 sm:px-6 sm:py-4 md:max-w-[88rem] md:px-3 md:pb-8 lg:px-8'
                : 'max-w-6xl px-3 py-4 pb-28 sm:px-6 md:max-w-[88rem] md:pb-8 lg:px-8'
          }`}
        >
          {currentUser.accountType==='staff' && (
            <React.Suspense fallback={null}>
              <LazyStaffVouchInbox key={currentUser.uid} />
            </React.Suspense>
          )}
          {activeTab === 'academics' && (
            <React.Suspense fallback={<div className="p-8 text-sm text-ink-muted">Loading academics…</div>}>
            <LazyAcademicsView
              currentUser={currentUser}
              resourceCount={resources.length}
              upcomingCount={calendarEvents.filter((event) => event.date >= new Date().toISOString().slice(0, 10)).length}
              onProfileUpdated={refreshOwnProfile}
              gpa={(onBack) => (
                <React.Suspense fallback={<div className="p-8 text-sm text-ink-muted">Loading GPA calculator...</div>}>
                  <LazyGpaCalculatorScreen
                    userId={currentUser.uid}
                    userName={currentUser.fullName}
                    onBack={onBack}
                  />
                </React.Suspense>
              )}
              studyPartners={
                <React.Suspense fallback={<div className="p-8 text-sm text-ink-muted">Loading people...</div>}>
                  <LazyPeopleView
                    currentUser={currentUser}
                    approvedUsers={approvedUsers}
                    chats={chatsForView}
                    nowMs={presenceNowMs}
                    onlineUserIds={onlineUserIds}
                    hasMore={paginationState.hasMoreApprovedUsers}
                    loadingMore={loadingMoreKey === 'hasMoreApprovedUsers'}
                    onLoadMore={() => handleLoadMore('hasMoreApprovedUsers')}
                    initialSegment="study"
                    onStartDm={(chatId) => {
                      setActiveChatId(chatId);
                      setActiveTab('chats');
                    }}
                  />
                </React.Suspense>
              }
              repository={
                <React.Suspense fallback={<div className="p-8 text-sm text-ink-muted">Loading past questions...</div>}>
                  <LazyRepositoryView
                    currentUser={currentUser}
                    resources={resources}
                    departments={effectiveDepartments}
                    hasMore={paginationState.hasMoreResources}
                    loadingMore={loadingMoreKey === 'hasMoreResources'}
                    onLoadMore={() => handleLoadMore('hasMoreResources')}
                  />
                </React.Suspense>
              }
              timetable={
                <React.Suspense fallback={<div className="p-8 text-sm text-ink-muted">Loading timetable...</div>}>
                  <LazyCalendarView
                    currentUser={currentUser}
                    events={calendarEvents}
                    departments={effectiveDepartments}
                    hasMore={paginationState.hasMoreCalendarEvents}
                    loadingMore={loadingMoreKey === 'hasMoreCalendarEvents'}
                    onLoadMore={() => handleLoadMore('hasMoreCalendarEvents')}
                  />
                </React.Suspense>
              }
            />
            </React.Suspense>
          )}
          {activeTab === 'feed' && (
            <FeedView
              currentUser={currentUser}
              announcements={myAnnouncements}
              confessions={confessions}
              onOpenNotices={() => setActiveTab('announcements')}
              onOpenGist={() => setActiveTab('gist')}
              onComposeGist={openGistComposer}
              calendarEvents={calendarEvents}
              onOpenCampus={() => setCampusSheetOpen(true)}
            />
          )}
          {activeTab === 'campus' && (
            <React.Suspense fallback={<div className="p-8 text-sm text-ink-muted">Loading campus…</div>}>
              <LazyCampusView
                currentUser={currentUser}
                calendarEvents={calendarEvents}
                approvedUsers={approvedUsers}
                onOpenNotices={() => setActiveTab('announcements')}
                onOpenAcademics={() => setActiveTab('academics')}
                onBrowsePeople={() => setActiveTab('people')}
                streakDays={engagement.streak.current}
              />
            </React.Suspense>
          )}
          {activeTab === 'people' && (
            <React.Suspense fallback={<div className="p-8 text-sm text-ink-muted">Loading people…</div>}>
              <LazyPeopleView
                currentUser={currentUser}
                approvedUsers={approvedUsers}
                chats={chatsForView}
                nowMs={presenceNowMs}
                onlineUserIds={onlineUserIds}
                hasMore={paginationState.hasMoreApprovedUsers}
                loadingMore={loadingMoreKey === 'hasMoreApprovedUsers'}
                onLoadMore={() => handleLoadMore('hasMoreApprovedUsers')}
                initialSegment="study"
                onStartDm={(chatId) => {
                  setActiveChatId(chatId);
                  setActiveTab('chats');
                }}
              />
            </React.Suspense>
          )}
          {activeTab === 'gist' && (
            <React.Suspense fallback={<div className="p-8 text-sm text-ink-muted">Loading Gist...</div>}>
              <LazyConfessionsView
                currentUser={currentUser}
                confessions={confessions}
                isFounder={isFounder}
                hasMore={paginationState.hasMoreConfessions}
                loadingMore={loadingMoreKey === 'hasMoreConfessions'}
                onLoadMore={() => handleLoadMore('hasMoreConfessions')}
                composeIntent={gistComposeIntent}
              />
            </React.Suspense>
          )}
          {activeTab === 'chats' && (
            <React.Suspense
              fallback={
                <div className="glass-hero p-10 text-center text-xs font-medium text-ink-muted">
                  Loading chats...
                </div>
              }
            >
              <LazyChatsView
                currentUser={currentUser}
                chats={chatsForView}
                unreadCounts={unreadCounts}
                approvedUsers={approvedUsers}
                onlineUserIds={onlineUserIds}
                departments={effectiveDepartments}
                calendarEvents={calendarEvents}
                focusMode={{
                  active: focusMode.active,
                  endsAtLabel: focusMode.endsAtLabel,
                }}
                announcements={myAnnouncements}
                noticeCounts={noticeCounts}
                starredMessages={starredMessages}
                jumpToMessage={jumpToMessage}
                onClearJumpToMessage={() => setJumpToMessage(null)}
                activeChatId={activeChatId}
                nowMs={presenceNowMs}
                onSelectChat={setActiveChatId}
                onBrowsePeople={() => setActiveTab('campus')}
                onOpenAnnouncements={(scope) => {
                  setAnnouncementFilterPreset({ scope, nonce: Date.now() });
                  setActiveChatId(null);
                  setActiveTab('announcements');
                }}
              />
            </React.Suspense>
          )}

          {activeTab === 'announcements' && (
            <React.Suspense
              fallback={<div className="p-8 text-[13px] text-ink-muted">Loading notices…</div>}
            >
              <LazyAnnouncementsView
                currentUser={currentUser}
                announcements={myAnnouncements}
                departments={effectiveDepartments}
                initialScopeFilter={announcementFilterPreset?.scope}
                scopeFilterNonce={announcementFilterPreset?.nonce}
                hasMore={paginationState.hasMoreAnnouncements}
                loadingMore={loadingMoreKey === 'hasMoreAnnouncements'}
                onLoadMore={() => handleLoadMore('hasMoreAnnouncements')}
                isFounder={isFounder}
                focusNoticeId={focusedNoticeId}
              />
            </React.Suspense>
          )}

          {activeTab === 'profile' && !(adminPanelOpen && hasAdminTab) && (
            <React.Suspense
              fallback={
                <div className="glass-hero p-10 text-center text-xs font-medium text-ink-muted">
                  Loading profile...
                </div>
              }
            >
              <LazyProfileView
                currentUser={currentUser}
                theme={theme}
                stats={{
                  connections: chatsForView.filter((chat) => chat.type === 'dm').length,
                }}
                onToggleTheme={handleToggleTheme}
                starredMessages={starredMessages}
                onJumpToMessage={(chatId, messageId) => {
                  setActiveChatId(chatId);
                  setActiveTab('chats');
                  setJumpToMessage({ chatId, messageId, nonce: Date.now() });
                }}
                onProfileUpdated={refreshOwnProfile}
                onOpenAdminPanel={hasAdminTab ? () => setAdminPanelOpen(true) : undefined}
                engagement={
                  <div className="space-y-2.5">
                    <StreakCard
                      streak={engagement.streak}
                      points={engagement.points}
                      badges={engagement.badges}
                    />
                    <LeaderboardCard state={leaderboard} />
                  </div>
                }
              />
            </React.Suspense>
          )}

          {adminPanelOpen && hasAdminTab && (
            <div className="space-y-3">
              {/* Workspace bar: the way out is explicit and always in the same place. */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface px-2 py-1.5 shadow-resting">
                <button
                  type="button"
                  onClick={() => setAdminPanelOpen(false)}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-2.5 text-[12px] font-bold text-ink-soft transition-colors hover:bg-sunken hover:text-ink cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  Back to Profile
                </button>
                <span className="inline-flex items-center gap-1.5 rounded-md bg-brand-subtle px-2 py-1 text-[9.5px] font-extrabold uppercase tracking-[0.08em] text-brand">
                  <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                  {isFounder ? 'Founder workspace' : 'Admin workspace'}
                </span>
              </div>
              <React.Suspense
              fallback={
                <div className="glass-hero p-10 text-center text-xs font-medium text-ink-muted">
                  Loading admin panel...
                </div>
              }
            >
              <LazyAdminView
                currentUser={{ ...currentUser, grants: grantRoles }}
                onGrantsChanged={() => {
                  if (grantsForUid) {
                    fetchMyGrantRoles(grantsForUid)
                      .then(setGrantRoles)
                      .catch(() => undefined);
                  }
                }}
                isFounder={isFounder}
                pendingUsers={pendingUsers}
                allUsers={allUsers}
                approvedUsers={approvedUsers}
                allGroups={adminAllGroups}
                reports={reports}
                departments={effectiveDepartments}
                isDepartmentDirectorySeeded={departmentDirectory.length > 0}
                allowedEmailDomain={allowedEmailDomain}
                hasMorePendingUsers={paginationState.hasMorePendingUsers}
                hasMoreAllUsers={paginationState.hasMoreAllUsers}
                hasMoreReports={paginationState.hasMoreReports}
                loadingMore={
                  loadingMoreKey === 'hasMorePendingUsers' ||
                  loadingMoreKey === 'hasMoreAllUsers' ||
                  loadingMoreKey === 'hasMoreReports'
                }
                onLoadMore={(k) => handleLoadMore(k)}
                onOpenGroup={(chatId) => {
                  setExternalChatIds((prev) => (prev.includes(chatId) ? prev : [...prev, chatId]));
                  setActiveChatId(chatId);
                  setActiveTab('chats');
                }}
              />
              </React.Suspense>
            </div>
          )}
        </main>
      </div>

      {/* Floating glass tab capsule — 5 slots, sliding highlight that stretches */}
      {!hideMobileBottomBar && (
        <nav
          aria-label="Primary navigation"
          className="gx-tabbar md:hidden"
        >
          <TabGlide index={activeTabIndex} />
          {tabBarSlots.map((slot) => {
            if (slot === 'create') {
              return (
                <button
                  key="create"
                  type="button"
                  aria-label="Create"
                  onClick={() => setCreateOpen(true)}
                  data-slot="create"
                  className="gx-tab relative min-w-0"
                >
                  <span className="grid h-12 w-14 place-items-center rounded-[18px] bg-accent text-on-accent shadow-[0_6px_16px_-4px_rgba(255,210,63,0.7)]">
                    <Plus className="h-[26px] w-[26px] stroke-[3]" aria-hidden="true" />
                  </span>
                  <span className="text-[11px] font-bold leading-none text-ink">Create</span>
                </button>
              );
            }
            const item = navItems.find((n) => n.id === slot)!;
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-label={item.label}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => handleSelectTab(item.id)}
                className={`gx-tab relative min-w-0 ${
                  isActive ? 'text-brand' : 'text-ink-muted'
                }`}
              >
                <span className="relative inline-flex">
                  <Icon
                    className={`w-[23px] h-[23px] ${isActive ? 'stroke-[2.6]' : 'stroke-[2]'}`}
                  />
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-coral text-white text-[11px] font-bold flex items-center justify-center tabular-nums ring-2 ring-surface">
                      {item.badge > 99 ? '99+' : item.badge}
                    </span>
                  )}
                  {item.dot && (
                    <span
                      aria-label="Unread updates"
                      className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-warn ring-2 ring-white/70 dark:ring-black/40"
                    />
                  )}
                </span>
                <span
                  className={`text-[12px] leading-none whitespace-nowrap transition-opacity ${
                    isActive ? 'font-bold opacity-100' : 'font-semibold opacity-80'
                  }`}
                >
                  {item.label === 'Notice Board' ? 'Notices' : item.label}
                </span>
              </button>
            );
          })}
        </nav>
      )}

      <React.Suspense fallback={null}>
        <LazyCampusSheet
          open={campusSheetOpen}
          onClose={() => setCampusSheetOpen(false)}
          onOpenNotices={() => setActiveTab('announcements')}
          onOpenAcademics={() => setActiveTab('academics')}
        />
      </React.Suspense>

      {createMounted && (
        <React.Suspense fallback={null}>
          <LazyCreateSheet
            open={createOpen}
            onClose={() => setCreateOpen(false)}
            canPublishNotice={Boolean(
              permissions.canPostGlobalNotice ||
                permissions.canPostFacultyNotice ||
                permissions.canPostDeptNotice ||
                currentUser.role === 'class_rep'
            )}
            onPick={(action: CreateAction) => {
              if (action === 'notice') setActiveTab('announcements');
              else if (action === 'chat' || action === 'group') setActiveTab('chats');
              else if (action === 'gist') openGistComposer();
              else setActiveTab('campus');
            }}
          />
        </React.Suspense>
      )}

      {/* Mobile Sliding Hamburger Navigation Drawer (Statuses, Announcements, Admin & Quick Tools) */}
      {mobileDrawerOpen && !hideMobileBottomBar && (
        <div
          onClick={() => setMobileDrawerOpen(false)}
          className="md:hidden scrim-soft flex justify-start"
          role="dialog"
          aria-modal="true"
          aria-label="Campus navigation menu"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="glass-sheet drawer-in w-[82vw] max-w-[320px] h-full rounded-none border-y-0 border-l-0 border-r border-line/60 flex flex-col justify-between"
          >
            <div className="flex-1 overflow-y-auto p-4 pt-safe space-y-5">
              {/* Drawer Top Brand & Close */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-brand text-on-brand flex items-center justify-center shrink-0">
                    <GraduationCap className="w-5 h-5" />
                  </div>
                  <span className="font-display font-bold text-base text-ink">
                    GSU Connect
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  aria-label="Close navigation menu"
                  className="min-w-[44px] min-h-[44px] -mr-2 rounded-xl flex items-center justify-center text-ink-muted hover:bg-sunken cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Signed-In Profile Summary */}
              <div className="rounded-2xl bg-sunken dark:bg-sunken/70 border border-line/70 dark:border-line p-3.5 flex items-center gap-3">
                <UserAvatar
                  name={currentUser.fullName}
                  photoURL={currentUser.photoURL}
                  avatarId={currentUser.avatarId}
                  size="md"
                  roundedClass="rounded-xl"
                  fallbackClassName="bg-brand text-on-brand"
                />
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <p className="text-xs font-bold text-ink truncate">
                      {currentUser.fullName}
                    </p>
                    <RoleBadge role={currentUser.role} founder={isFounder} />
                  </div>
                  <p className="text-[12px] text-ink-muted flex min-w-0 items-baseline gap-x-1">
                    <span className="truncate">{currentUser.department}</span>
                    <span aria-hidden="true">·</span>
                    <span className="shrink-0">
                      {formatCompactLevelLabel(currentUser.level, currentUser.is_alumni)}
                    </span>
                  </p>
                  <p className="text-[12px] font-mono text-ink-muted truncate">
                    {currentUser.idNumber}
                  </p>
                </div>
              </div>

              {/* Secondary & Governance Section: Statuses, Announcements, Admin */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between px-2">
                  <p className="text-[12px] font-bold uppercase tracking-wider text-ink-muted">
                    More campus tools
                  </p>
                  {drawerAttentionCount > 0 && (
                    <span className="text-[12px] font-mono font-bold text-brand">
                      {drawerAttentionCount} new
                    </span>
                  )}
                </div>
                <div className="space-y-1">
                  {mobileDrawerSecondaryTabs.map((tabId) => {
                    const item = navItems.find((n) => n.id === tabId);
                    if (!item) return null;
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectTab(item.id)}
                        className={`w-full min-h-[48px] px-3.5 rounded-2xl flex items-center justify-between text-sm font-semibold transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-brand-subtle dark:bg-brand-subtle/70 text-brand'
                            : 'text-ink-soft hover:bg-sunken'
                        }`}
                      >
                        <span className="flex items-center gap-3">
                          <Icon
                            className={`w-5 h-5 ${
                              isActive
                                ? 'text-brand'
                                : 'text-ink-muted'
                            }`}
                          />
                          <span>{item.label}</span>
                        </span>
                        <span className="flex items-center gap-2">
                          {item.badge !== undefined && item.badge > 0 ? (
                            <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-brand text-on-brand text-[12px] font-mono tabular-nums font-bold flex items-center justify-center">
                              {item.badge > 99 ? '99+' : item.badge}
                            </span>
                          ) : (
                            item.dot && (
                              <span
                                aria-label="Unread updates"
                                className="w-2.5 h-2.5 rounded-full bg-brand shrink-0"
                              />
                            )
                          )}
                          <ChevronRight className="w-4 h-4 text-slate-300 dark:text-slate-600" />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Core Campus Sections Quick Jump */}
              <div className="space-y-1.5 pt-2 border-t border-line">
                <p className="px-2 text-[12px] font-bold uppercase tracking-wider text-ink-muted">
                  Campus Hub
                </p>
                <div className="space-y-1">
                  {mobileCoreTabs.map((tabId) => {
                    const item = navItems.find((n) => n.id === tabId);
                    if (!item) return null;
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectTab(item.id)}
                        className={`w-full min-h-[44px] px-3.5 rounded-2xl flex items-center justify-between text-sm font-semibold transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-brand-subtle dark:bg-brand-subtle/70 text-brand'
                            : 'text-ink-soft hover:bg-sunken'
                        }`}
                      >
                        <span className="flex items-center gap-3">
                          <Icon
                            className={`w-5 h-5 ${
                              isActive
                                ? 'text-brand'
                                : 'text-ink-muted'
                            }`}
                          />
                          <span>{item.label}</span>
                        </span>
                        {item.badge !== undefined && item.badge > 0 && (
                          <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-brand text-on-brand text-[12px] font-mono tabular-nums font-bold flex items-center justify-center">
                            {item.badge > 99 ? '99+' : item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Drawer Footer: Theme Toggle */}
            <div className="p-4 border-t border-line">
              <button
                type="button"
                onClick={handleToggleTheme}
                className="w-full min-h-[44px] px-3.5 rounded-2xl border border-line flex items-center justify-between text-xs font-semibold text-ink-soft hover:bg-sunken transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  {theme === 'dark' ? (
                    <Sun className="w-4 h-4 text-warn" />
                  ) : (
                    <Moon className="w-4 h-4 text-ink-muted" />
                  )}
                  <span>{theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}</span>
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {authUser && (
        <React.Suspense fallback={null}>
          <LazyRecoveryEmailConfirm />
        </React.Suspense>
      )}

    </div>
  );
}

export default function App() {
  return (
    <AppErrorBoundary>
      <MainApp />
    </AppErrorBoundary>
  );
}
