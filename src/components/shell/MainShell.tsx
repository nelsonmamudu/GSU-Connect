/**
 * The app shell: every screen, every state, the session it runs on.
 *
 * Split out of `App.tsx` so the entry bundle carries a boot screen and a
 * boundary instead of the whole application. `App.tsx` renders this behind a
 * lazy boundary; the first-load budget counts what a phone must parse before
 * the first paint, and the shell is ~45 KB of gzipped code that a boot screen
 * does not need. Nothing inside changed in the move: same component, same
 * props (none), same doors, same order of Suspense boundaries.
 */
import { useConversationListState, clearConversationReminder, isConversationHidden } from '../../lib/conversationListState';
import { BootScreen } from '../../components/ui/BootScreen';
import { LaunchFlow } from '../../components/launch/LaunchFlow';
import { ScreenDoor } from '../../components/auth/ScreenDoor';
// The share-link preview is only downloaded by a visitor who followed a
// `?post=` link without an account.
const LazyLoginLookup = lazyChunk(() =>
  import('../../components/auth/LoginLookup').then((m) => ({ default: m.LoginLookup })),
);
import type { CreateAction } from '../../components/CreateSheet';
import type { CallStartRequest } from '../../components/calls/CallsManager';
import { featureEnabled, useFeature } from '../../lib/featureFlags';
import { computeBadges, computePoints, computeStreak as deriveStreak, mergeEngagement } from '../../lib/engagement';
import { lazyChunk } from '../../lib/lazyChunk';
import { pullToRefreshEnabled, usePullToRefresh } from '../../lib/usePullToRefresh';
import { PullToRefreshIndicator } from '../../components/ui/PullToRefreshIndicator';
import { useEngagement, useLeaderboard } from '../../lib/campusEngagement';
// Recovery prompts and the staff vouch inbox are conditional screens: a student
// who is not recovering an email never needs their code.
const LazyStaffVouchInbox = lazyChunk(() =>
  import('../../components/StaffVerification').then((m) => ({ default: m.StaffVouchInbox }))
);
const LazyRecoveryEmailConfirm = lazyChunk(() =>
  import('../../components/RecoveryEmailConfirm').then((m) => ({ default: m.RecoveryEmailConfirm }))
);
const LazyRecoveryEmailPrompt = lazyChunk(() =>
  import('../../components/RecoveryEmailPrompt').then((m) => ({ default: m.RecoveryEmailPrompt }))
);
// The push pre-prompt fires once, at most twice in a device's life, so its
// sheet is not worth entry-bundle bytes.
const LazyPushPrepGate = lazyChunk(() =>
  import('../../components/PushPrepGate').then((m) => ({ default: m.PushPrepGate }))
);
// The install prompt (Android Chrome) and the one-time iOS add-to-home-screen
// hint. Lazy so the sheet and banner stay out of the first-load bundle.
const LazyPwaInstallGate = lazyChunk(() =>
  import('../../components/PwaInstallGate').then((m) => ({ default: m.PwaInstallGate }))
);
import {completePasswordChange, hasAcceptedCurrentPolicy, SESSION_STARTUP_TIMEOUT_MS, signOutUser, subscribeToAuthState} from '../../services/authService';
import { rememberReturningUser } from '../../lib/returningUser';
import { SUPPORT_EMAIL, SUPPORT_MAILTO } from '../../lib/constants';
import { syncSystemChrome } from '../../lib/systemChrome';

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
import { BACK_PRIORITY, useAndroidBack } from '../../lib/backButton';
import {
  HOME_TAB,
  PRIMARY_TABS,
  owningPrimaryTab,
  resolveTabAlias,
  stepShellBack,
  type AppTab,
  type PrimaryTab,
} from '../../lib/tabNavigation';
import type { ThemePreference } from '../../components/SettingsView';
import { useGlassBudget } from '../../lib/liteMode';
import { shouldReduceMotion } from '../../lib/motionPref';
import { hmFadeIn } from '../../lib/homeMotion';
import { applyAccentPrefs } from '../../lib/displayPrefs';
import type { PushedRoutesProps } from '../../components/shell/PushedRoutes';
import { haptic } from '../../lib/haptics';
import { DesktopRail } from '../../components/shell/DesktopRail';
import { readStaffDoor, STAFF_TAB_SCREENS, type StaffScreenId } from '../../lib/staffDoor';
import { readAdmin19Door, ADMIN19_TAB_SCREENS, type Admin19ScreenId } from '../../lib/adminDoor';
import { readState18Door, STATE18_TAB_SCREENS, type State18ScreenId } from '../../lib/stateDoor';
import { readSettings17Door, type Settings17ScreenId } from '../../lib/settingsDoor';
import { readNotifs16Door, NOTIFS16_TAB_SCREENS, type Notifs16ScreenId } from '../../lib/notifsDoor';
import { readProfile15Door, PROFILE15_TAB_SCREENS, type Profile15ScreenId } from '../../lib/profileDoor';
import { readMarket14Door, MARKET14_TAB_SCREENS, type Market14ScreenId } from '../../lib/marketDoor';
import { readAnon06Door, ANON06_TAB_SCREENS, ANON06_TAB_TARGET, type Anon06ScreenId } from '../../lib/anonDoor';
import { TabBar } from '../../components/shell/TabBar';
import { ScreenHeader } from '../../components/shell/ScreenHeader';
import { ToastProvider } from '../../components/system/Toast';
import { useFocusMode } from '../../hooks/useFocusMode';
// Only mounted while a focus session runs; kept out of the first-load bundle.
const LazyFocusModeBar = lazyChunk(() =>
  import('../../components/FocusModeBar').then((m) => ({ default: m.FocusModeBar }))
);
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { OFFLINE_MESSAGE, isConnectionError, requestErrorText } from '../../lib/requestError';
import { useAppUpdate } from '../../lib/appUpdate';
import { deepLinkToQuery, withoutConsumedDeepLink, parseDeepLink, parseNotificationLink } from '../../lib/deepLink';
import { AlertTriangle, CheckCircle2, Flame, Hourglass, Mail, Radio, Search, SlidersHorizontal, SquarePen, WifiOff, X } from 'lucide-react';
import type {
  SupabaseAuthUser,
  WorkspaceDataHandle,
  WorkspacePaginationState,
  WorkspaceErrorScope,
} from '../../services/supabaseService';
import {
  AcademicResource,
  Announcement,
  ANNOUNCEMENTS_READ_KEY,
  AppTheme,
  AppUser,
  CalendarEvent,
  CampusConfession,
  ChatThread,
  ConfessionCategory,
  DEFAULT_ALLOWED_EMAIL_DOMAIN,
  DEFAULT_GSU_DEPARTMENTS,
  DepartmentItem,
  formatCompactLevelLabel,
  isAdminRole,
  isAdminUser,
  isContentModeratorRole,
  MarketplaceListing,
  ModerationReport,
  MyAccountStatus,
  RADAR_STATUS_LABELS,
  type ResourceCategory,
  RideErrandPost,
  slugify,
  StarredMessage,
  VoiceCallSession,
} from '../../types';
import { OfflinePill, SkeletonRows } from '../../components/ui/DataState';
import { bindFunnelFlush } from '../../services/funnel';
import { setGraduationClassYear } from '../../utils/graduationClass';
import { fetchEntryConfig } from '../../services/entryConfig';
import { fetchMyGrantRoles } from '../../services/grants';
import { usePermissions } from '../../config/permissions';

// Lazy shell destinations and the merged Create sheet: only loaded when shown.
const LazyPulseView = lazyChunk(() =>
  import('../../components/shell/PulseView').then((m) => ({ default: m.PulseView })),
  'inline'
);
const LazyExploreView = lazyChunk(() =>
  import('../../components/shell/ExploreView').then((m) => ({ default: m.ExploreView })),
  'inline'
);

const LazyCreateSheet = lazyChunk(() =>
  import('../../components/CreateSheet').then((m) => ({ default: m.CreateSheet })),
  'cover'
);

import type { LiveSignupRole } from '../../components/auth/SignupFlow';

const LazySignupDoor = lazyChunk(() =>
  import('../../components/auth/SignupDoor').then((m) => ({ default: m.SignupDoor }))
);
const LazyAuthScreen = lazyChunk(() =>
  import('../../components/AuthScreen').then((m) => ({ default: m.AuthScreen })),
  'inline'
);
const LazySetPasswordScreen = lazyChunk(() =>
  import('../../components/AuthScreen').then((m) => ({ default: m.SetPasswordScreen })),
  'inline'
);
const LazyPolicyReacceptanceScreen = lazyChunk(() =>
  import('../../components/AuthScreen').then((m) => ({ default: m.PolicyReacceptanceScreen })),
  'inline'
);
const LazyStatusGateScreen = lazyChunk(() =>
  import('../../components/StatusGateScreen').then((m) => ({ default: m.StatusGateScreen })),
  'inline'
);
const LazyChatsView = lazyChunk(() =>
  import('../../components/ChatsView').then((m) => ({ default: m.ChatsView })),
  'inline'
);
// Calls and their Agora SDK stay out of the first-load bundle; the SDK itself is
// a further dynamic import inside the call service.
const LazyCallsManager = lazyChunk(() =>
  import('../../components/calls/CallsManager').then((m) => ({ default: m.CallsManager }))
);
const LazyPushedShellLayer = lazyChunk(() =>
  import('../../components/shell/PushedShellLayer').then((m) => ({ default: m.PushedShellLayer }))
);

const LazyFocusRoomScreen = lazyChunk(() =>
  import('../../components/FocusRoomScreen').then((m) => ({ default: m.FocusRoomScreen })),
  'cover'
);
const LazyCampusView = lazyChunk(() =>
  import('../../components/CampusView').then((m) => ({ default: m.CampusView })),
  'inline'
);
import { isCurrentUserFounder } from '../../services/founder';

const LazyStatesChapterView = lazyChunk(() =>
  import('../../components/StatesChapterView').then((m) => ({ default: m.StatesChapterView })),
  'cover'
);

const LazySettings17ChapterView = lazyChunk(() =>
  import('../../components/Settings17ChapterView').then((m) => ({ default: m.Settings17ChapterView })),
  'cover'
);

const LazyNotifs16ChapterView = lazyChunk(() =>
  import('../../components/Notifs16ChapterView').then((m) => ({ default: m.Notifs16ChapterView })),
  'cover'
);

const LazyProfile15ChapterView = lazyChunk(() =>
  import('../../components/Profile15ChapterView').then((m) => ({ default: m.Profile15ChapterView })),
  'cover'
);

const LazyMarket14ChapterView = lazyChunk(() =>
  import('../../components/Market14ChapterView').then((m) => ({ default: m.Market14ChapterView })),
  'cover'
);

const LazyAnon06ChapterView = lazyChunk(() =>
  import('../../components/Anon06ChapterView').then((m) => ({ default: m.Anon06ChapterView })),
  'cover'
);

const LazyAdminView = lazyChunk(() =>
  import('../../components/AdminView').then((m) => ({ default: m.AdminView })),
  'inline'
);

// Chapter 20 · Lecturer & Office Tools. Lazy so its injected stylesheet and the
// twenty-six screens never enter the eager shell or the shared CSS budget.
const LazyStaffView = lazyChunk(() =>
  import('../../components/StaffView').then((m) => ({ default: m.StaffView })),
  'cover'
);

const LazyAdminChapterView = lazyChunk(() =>
  import('../../components/AdminChapterView').then((m) => ({ default: m.AdminChapterView })),
  'cover'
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

function ShellSkeleton({ label, rows = 4 }: { label: string; rows?: number }) {
  const variant = /Pulse|notices/i.test(label)
    ? 'feed'
    : /Explore|GPA/i.test(label)
      ? 'cards'
      : 'rows';
  return (
    <SkeletonRows
      label={label}
      rows={Math.min(rows, variant === 'feed' ? 3 : 5)}
      variant={variant}
      className="pt-[max(72px,env(safe-area-inset-top))] md:pt-6"
    />
  );
}

export function MainShell() {
  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<SupabaseAuthUser | null>(null);
  const authUserIdRef = useRef<string | undefined>(undefined);
  authUserIdRef.current = authUser?.id;
  const sessionCleanupRef = useRef<Promise<void> | null>(null);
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
  const [policyAccepted, setPolicyAccepted] = useState<boolean | null>(null);
  const [policyCheckedUid, setPolicyCheckedUid] = useState<string | null>(null);
  const [policyCheckError, setPolicyCheckError] = useState<string | null>(null);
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
  // Chapter 20 stack: null when closed; `?staff=<id>` opens one screen directly.
  const [staffScreen, setStaffScreen] = useState<StaffScreenId | null>(() => readStaffDoor());
  const tabBeforeStaffRef = useRef<AppTab | null>(null);
  // Chapter 19 stack: null when closed; `?admin19=<id>` opens one screen directly.
  const [admin19Screen, setAdmin19Screen] = useState<Admin19ScreenId | null>(() => readAdmin19Door());
  const tabBeforeAdmin19Ref = useRef<AppTab | null>(null);
  // Chapter 18 stack: null when closed; `?state18=<id>` opens one system state directly.
  const [state18Screen, setState18Screen] = useState<State18ScreenId | null>(() => readState18Door());
  const tabBeforeState18Ref = useRef<AppTab | null>(null);
  // Chapter 17 stack: null when closed; `?settings17=<id>` opens one Settings & Safety screen directly.
  const [settings17Screen, setSettings17Screen] = useState<Settings17ScreenId | null>(() => readSettings17Door());
  // Chapter 16 stack: null when closed; `?notifs16=<id>` opens one Notifications & Widgets screen directly.
  const [notifs16Screen, setNotifs16Screen] = useState<Notifs16ScreenId | null>(() => readNotifs16Door());
  const tabBeforeNotifs16Ref = useRef<AppTab | null>(null);
  // Chapter 16 stack: null when closed; `?profile15=<id>` opens one Notifications & Widgets screen directly.
  const [profile15Screen, setProfile15Screen] = useState<Profile15ScreenId | null>(() => readProfile15Door());
  const tabBeforeProfile15Ref = useRef<AppTab | null>(null);
  // Chapter 14 stack: null when closed; `?market14=<id>` opens one Marketplace, Ride Share & Events screen directly.
  const [market14Screen, setMarket14Screen] = useState<Market14ScreenId | null>(() => readMarket14Door());
  const tabBeforeMarket14Ref = useRef<AppTab | null>(null);
  // Chapter 06 stack: null when closed; `?anon=<id>` opens one Anonymous screen directly.
  const [anon06Screen, setAnon06Screen] = useState<Anon06ScreenId | null>(() => readAnon06Door());
  const tabBeforeAnon06Ref = useRef<AppTab | null>(null);
  const [activeTab, setActiveTab] = useState<AppTab>(HOME_TAB);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [notificationChatEntry, setNotificationChatEntry] = useState<{uid: string; chatId: string} | null>(null);
  // A notice a notification pointed at: the board scrolls to it and rings it once.
  const [focusedNoticeId, setFocusedNoticeId] = useState<string | null>(null);
  const [externalChatIds, setExternalChatIds] = useState<string[]>([]);
  const activeChatIdRef = useRef<string | null>(null);

  const [chats, setChats] = useState<ChatThread[]>([]);
  const [chatsHydrated, setChatsHydrated] = useState(false);

  const [chatReadsMap, setChatReadsMap] = useState<Record<string, number>>({});
  const [localReadFloorMap, setLocalReadFloorMap] = useState<Record<string, number>>({});
  const [rawUnreadCounts, setRawUnreadCounts] = useState<Record<string, number>>({});

  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [announcementsFromCache, setAnnouncementsFromCache] = useState(false);
  const [announcementFilterPreset, setAnnouncementFilterPreset] = useState<{
    scope: 'all' | 'global' | 'department' | 'level' | 'faculty';
    nonce: number;
  } | null>(null);
  const [resources, setResources] = useState<AcademicResource[]>([]);
  const [, setMarketplaceListings] = useState<MarketplaceListing[]>([]);
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>([]);
  const [personalEvents, setPersonalEvents] = useState<CalendarEvent[]>([]);
  const [rsvpEventIds, setRsvpEventIds] = useState<ReadonlySet<string>>(() => new Set());
  const mergedCalendarEvents = useMemo(
    () => [
      ...calendarEvents.map((ev) =>
        Boolean(ev.rsvpGoing) === rsvpEventIds.has(ev.id)
          ? ev
          : { ...ev, rsvpGoing: rsvpEventIds.has(ev.id) }
      ),
      ...personalEvents,
    ],
    [calendarEvents, personalEvents, rsvpEventIds]
  );
  // Class-time Focus Mode: on while today's timetable covers the current minute.
  const focusMode = useFocusMode(mergedCalendarEvents);
  const [focusRoomOpen, setFocusRoomOpen] = useState(false);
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
  // Declared with the other hooks: the shell returns early while auth resolves, so a
  // hook placed after those returns changes the hook count on the first signed-in
  // render (React #310).
  const [createOpen, setCreateOpen] = useState(false);
  const [profileReturnTab, setProfileReturnTab] = useState<PrimaryTab>(HOME_TAB);
  const [activePostId, setActivePostId] = useState<string | null>(null);
  const [activePerson, setActivePerson] = useState<AppUser | null>(null);
  const [personReturnTab, setPersonReturnTab] = useState<AppTab>('chats');
  const [searchDraft, setSearchDraft] = useState({uid:'',query:''});
  const [noticeReturnTab, setNoticeReturnTab] = useState<'campus' | 'pulse' | 'search' | 'notifications' | 'settings'>('campus');
  const [postReturnTab, setPostReturnTab] = useState<'pulse' | 'search' | 'notifications' | 'profile' | 'settings/saved' | 'person'>('pulse');
  const [savedReturnTab, setSavedReturnTab] = useState<'profile' | 'settings'>('settings');
  const [chatSettingsEntry, setChatSettingsEntry] = useState<{uid: string; chatId: string; page: 'settings/saved' | 'settings/privacy'} | null>(null);
  useEffect(() => { if (activeTab === 'chats') setChatSettingsEntry(null); }, [activeTab]);
  const [pushReturnTab, setPushReturnTab] = useState<'campus' | 'explore'>('campus');
  const [postReplyCounts, setPostReplyCounts] = useState<Record<string, number>>({});
  const [scheduleComposeNonce, setScheduleComposeNonce] = useState(0);
  /**
   * Screen 383 opens either from Campus (no course) or from the Today card's
   * flame chip, which names the course to expand.
   */
  const [attendanceFocusCourse, setAttendanceFocusCourse] = useState<string | null>(null);
  const [gpaAddNonce, setGpaAddNonce] = useState(0);
  const [visitedTabs, setVisitedTabs] = useState<ReadonlySet<PrimaryTab>>(() => new Set());
  const [mutedChatIds, setMutedChatIds] = useState<ReadonlySet<string>>(() => new Set());
  const nonceRef = useRef(0);
  const nextNonce = useCallback(() => {
    nonceRef.current += 1;
    return nonceRef.current;
  }, []);
  const startVoiceCall = useCallback(
    (target: AppUser, options?: { video?: boolean }) => {
      if (!featureEnabled('voice_calls')) return;
      haptic('light');
      setCallRequest({ nonce: nextNonce(), target, video: options?.video === true });
    },
    [nextNonce]
  );
  const [exploreFiltersOpen, setExploreFiltersOpen] = useState(false);
  const [exploreSegment, setExploreSegment] = useState<'people' | 'market' | 'rides' | 'live'>('people');
  const [incomingCalls, setIncomingCalls] = useState<VoiceCallSession[]>([]);
  const [callRequest, setCallRequest] = useState<CallStartRequest | null>(null);
  const voiceCallsOn = useFeature('voice_calls');
  const [exploreFiltersActive, setExploreFiltersActive] = useState(false);
  const handleExploreActiveFilters = useCallback((active: boolean) => setExploreFiltersActive(active), []);
  // Chapter 11: Chat info is a pushed page on phones (Door Book row 326), so ChatsView must own the page state.
  const handleChatInfoPageChange = useCallback(() => {}, []);
  const [chatComposeIntent, setChatComposeIntent] = useState<{
    kind: 'chat' | 'group' | 'radar';
    nonce: number;
  } | null>(null);
  const [noticeComposeNonce, setNoticeComposeNonce] = useState(0);
  const [academicsRequest, setAcademicsRequest] = useState<{
    section: 'timetable' | 'materials' | 'gpa' | 'partners';
    compose: boolean;
    category?: ResourceCategory;
    nonce: number;
  } | null>(null);
  const [momentAddNonce, setMomentAddNonce] = useState(0);
  useGlassBudget();

  useEffect(() => {
    if (!PRIMARY_TABS.includes(activeTab as PrimaryTab)) return;
    const tab = activeTab as PrimaryTab;
    setVisitedTabs((prev) => (prev.has(tab) ? prev : new Set(prev).add(tab)));
  }, [activeTab]);

  // Per-tab scroll memory: switching back to a tab lands where you left it;
  // pushed screens (Notices, Academics, Profile, Admin) always start at the top.
  const scrollPositionsRef = useRef<Partial<Record<AppTab, number>>>({});
  const primaryStageRef = useRef<HTMLDivElement | null>(null);
  const previousTabRef = useRef<AppTab>(activeTab);
  useLayoutEffect(() => {
    const prev = previousTabRef.current;
    if (prev === activeTab) return;
    scrollPositionsRef.current[prev] = window.scrollY;
    previousTabRef.current = activeTab;
    const restore = PRIMARY_TABS.includes(activeTab as PrimaryTab)
      ? scrollPositionsRef.current[activeTab] ?? 0
      : 0;
    window.scrollTo({ top: restore, left: 0, behavior: 'auto' });
  }, [activeTab]);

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
    category: ConfessionCategory;
    postAs: 'anonymous' | 'named';
    poll?: boolean;
  } | null>(null);
  const openGistComposer = useCallback(
    (postAs: 'anonymous' | 'named' = 'named', poll = false) => {
      setGistComposeIntent({
        id: nextNonce(),
        category: postAs === 'anonymous' ? 'Confession' : 'Campus Gist',
        postAs,
        poll,
      });
      setAdminPanelOpen(false);
      setActiveTab('pulse');
    },
    [nextNonce]
  );
  const [approvedUsers, setApprovedUsers] = useState<AppUser[]>([]);
  // DM partners outside the approved-user page (muted, older, or simply not
  // hydrated yet) still need a name in the share rail, so they are fetched
  // once and merged the same way the chat list already does it.
  const [resolvedDmPeers, setResolvedDmPeers] = useState<Record<string, AppUser>>({});
  const [approvedUsersHydrated, setApprovedUsersHydrated] = useState(false);
  const [pendingUsers, setPendingUsers] = useState<AppUser[]>([]);
  const [pendingUsersHydrated, setPendingUsersHydrated] = useState(false);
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
  const [workspaceErrorScope, setWorkspaceErrorScope] = useState<WorkspaceErrorScope | null>(null);
  const [confessionsHydrated, setConfessionsHydrated] = useState(false);
  const [confessionsError, setConfessionsError] = useState<string | null>(null);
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
  const [themePreference, setThemePreference] = useState<ThemePreference>(
    () => readStoredTheme() ?? 'auto'
  );

  const lastSeenWriteRef = useRef<number>(0);
  const workspaceHandleRef = useRef<WorkspaceDataHandle | null>(null);

  const sessionStartMsRef = useRef<number>(Date.now());
  const seenRadarMapRef = useRef<Map<string, string>>(new Map());

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    syncSystemChrome(theme === 'dark');
    // The policy sheets in index.html and the native shell both read the
    // explicit choice, so write it down as well as applying the class.
    root.dataset.theme = theme;
    // The accent ink/soft pair is theme-aware, so re-derive it after the
    // dark class flips (Appearance → Accent writes the same vars inline).
    applyAccentPrefs();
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
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      setThemePreference(next);
      return next;
    });
  };

  const handleSelectTheme = (pref: ThemePreference) => {
    haptic('selection');
    setThemePreference(pref);
    if (pref === 'auto') {
      themeChosenRef.current = false;
      try {
        localStorage.removeItem('gsu_theme');
      } catch {
        // Ignore storage errors
      }
      setTheme(prefersDarkMode() ? 'dark' : 'light');
      return;
    }
    themeChosenRef.current = true;
    setTheme(pref);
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
    const unsub = subscribeToAuthState((event, session, onPurpose) => {
      const user = session?.user ?? null;
      if (event === 'SIGNED_OUT' && !onPurpose && previousUid) setAuthNotice('Please sign in again');
      if (user) rememberReturningUser();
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
    void import('../../services/supabaseService')
      .then((m) => m.getMyAccountStatus())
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
        setAccountStatusCheckedUid(null);
        setCurrentUser(null);
        setGrantRoles([]);
        setIsFounder(false);
        setAccountStatusError(
          requestErrorText(err, 'Your account status could not be loaded.'),
        );
        // Stop showing reviewer data immediately; the cleanup is scoped to the
        // account captured by this check and must not clear a later sign-in.
        const cleanup = import('../../services/supabaseService')
          .then((m) => m.clearReviewerSessionCache(authUser.id));
        sessionCleanupRef.current = cleanup;
        void cleanup.catch((cleanupError) => console.warn('Could not clear offline account data:', cleanupError));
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

  // Policy acceptance gate. Runs after sign-in and on app load for approved,
  // unexpired accounts; the database helper itself never blocks writes.
  useEffect(() => {
    setPolicyAccepted(null);
    setPolicyCheckedUid(null);
    setPolicyCheckError(null);
  }, [authUser?.id]);

  const policyStatusReady =
    Boolean(authUser?.id) &&
    currentUser?.status === 'approved' &&
    isAccountStatusReady &&
    ['active', 'alumni', 'verify_pending'].includes(accountStatus?.status ?? '');
  useEffect(() => {
    if (!policyStatusReady || !authUser?.id) return;
    if (policyCheckedUid === authUser.id || policyCheckError) return;
    let active = true;
    void hasAcceptedCurrentPolicy()
      .then((accepted) => {
        if (!active) return;
        setPolicyAccepted(accepted);
        setPolicyCheckedUid(authUser.id);
      })
      .catch((err) => {
        if (!active) return;
        setPolicyAccepted(null);
        setPolicyCheckError(
          requestErrorText(err, 'Policy acceptance could not be checked.'),
        );
      });
    return () => {
      active = false;
    };
  }, [policyStatusReady, authUser, policyCheckedUid, policyCheckError]);
  const uid = currentUser?.uid;
  const conversationListState = useConversationListState(uid || '');
  useEffect(() => {
    if (uid && activeTab === 'chats' && activeChatId) clearConversationReminder(uid, activeChatId);
  }, [uid, activeTab, activeChatId]);
  const groupRouteContextRef = useRef({ uid, activeTab });
  groupRouteContextRef.current = { uid, activeTab };
  const previousGroupRouteRef = useRef(activeTab);
  useEffect(() => {
    const returning = previousGroupRouteRef.current === 'new-group' && activeTab === 'chats' && !activeChatId;
    previousGroupRouteRef.current = activeTab;
    if (!returning) return;
    // Wait for the shared pop animation to make the retained Chats stage live.
    const timer = window.setTimeout(() => {
      const target = document.querySelector<HTMLElement>('[data-new-group-entry]') ?? document.querySelector<HTMLElement>('[aria-label="New chat"]');
      target?.focus({preventScroll: true});
    }, 450);
    return () => window.clearTimeout(timer);
  }, [activeTab, activeChatId, uid]);
  const actionAccountRef = useRef(uid);
  actionAccountRef.current = uid;
  const userDept = currentUser?.department;
  const userLevel = currentUser?.level;
  const userRole = currentUser?.role;

  // After first paint, warm the chunks for the screens a signed-in student is
  // most likely to open next, so the tap never waits on the network. Idle
  // callback where the browser has one, setTimeout fallback everywhere else.
  useEffect(() => {
    const prefetch = () => {
      void import('../../components/ChatsView');
      void import('../../components/shell/ExploreView');
      // Warm Campus while online so its first open never waits on the network (#310).
      void import('../../components/CampusView');
    };
    const w = window as unknown as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof w.requestIdleCallback === 'function') {
      const id = w.requestIdleCallback(prefetch, { timeout: 2500 });
      return () => w.cancelIdleCallback?.(id);
    }
    const id = window.setTimeout(prefetch, 1500);
    return () => window.clearTimeout(id);
  }, []);

  // Deep links. A push payload, a shared URL and the notification centre all speak
  // the same ?chat= / ?notice= shape, and the jump only happens once the session is
  // trusted, so a signed-out visitor cannot land on a half-loaded screen.
  const openNotifications = useCallback(() => {
    setAdminPanelOpen(false);
    setActiveTab((prev) => {
      const owner = owningPrimaryTab(prev);
      if (owner) setProfileReturnTab(owner);
      return 'notifications';
    });
  }, []);

  const activeTabForLinks = useRef(activeTab);
  activeTabForLinks.current = activeTab;
  const handleDeepLink = useCallback((link: string | null) => {
    const target = parseNotificationLink(link);
    if (!target) return;
    if (target.kind === 'notifications') {
      openNotifications();
      return;
    }
    if (target.kind === 'chat') {
      setNotificationChatEntry(activeTabForLinks.current === 'notifications' && actionAccountRef.current ? {uid: actionAccountRef.current, chatId: target.chatId} : null);
      setAdminPanelOpen(false);
      setActiveTab('chats');
      setActiveChatId(target.chatId);
      return;
    }
    if (target.kind === 'notice') {
      setAdminPanelOpen(false);
      const origin = activeTabForLinks.current;
      setNoticeReturnTab(origin === 'notifications' || origin === 'search' || origin === 'pulse' || origin === 'settings' ? origin : 'campus');
      setNoticeComposeNonce(0);
      setFocusedNoticeId(target.noticeId);
      setActiveTab('announcements');
      return;
    }
    if (target.kind === 'post') {
      setAdminPanelOpen(false);
      setActivePostId(target.postId);
      setPostReturnTab(activeTabForLinks.current === 'notifications' ? 'notifications' : 'pulse');
      setActiveTab('post');
      return;
    }
    if (target.kind === 'user') {
      setAdminPanelOpen(false);
      if (target.userId === actionAccountRef.current) {
        setActiveTab('profile');
      } else {
        const candidate = approvedUsers.find((user) => user.uid === target.userId);
        if (candidate) setActivePerson(candidate);
        else {
          setActivePerson(null);
          void import('../../services/supabaseService').then(({ fetchProfileById }) => fetchProfileById(target.userId))
            .then((user) => { if (user) setActivePerson(user); })
            .catch(() => undefined);
        }
        setPersonReturnTab(activeTabForLinks.current);
        setActiveTab('person');
      }
    }
  }, [openNotifications, approvedUsers]);

  /** Drop consumed ?post= / ?notice= / ?chat= params when Back leaves a deep link. */
  const clearDeepLinkQuery = useCallback(() => {
    const next = withoutConsumedDeepLink(window.location.pathname, window.location.search, window.location.hash);
    if (next !== `${window.location.pathname}${window.location.search}${window.location.hash}`) window.history.replaceState(null, '', next);
  }, []);

  const openPost = useCallback((postId: string, from: 'pulse' | 'search' | 'profile' | 'settings/saved' | 'person' = 'pulse') => {
    haptic('light');
    setAdminPanelOpen(false);
    setActivePostId(postId);
    setPostReturnTab(from);
    setActiveTab('post');
  }, []);

  const openPerson = useCallback((personUid: string) => {
    const candidate = approvedUsers.find((user) => user.uid === personUid);
    if (candidate) setActivePerson(candidate as AppUser);
    else setActivePerson(null);
    setPersonReturnTab(activeTab);
    setActiveTab('person');
    if (!candidate) {
      void import('../../services/supabaseService').then(({ fetchProfileById }) => fetchProfileById(personUid))
        .then((user) => { if (user) setActivePerson(user); })
        .catch(() => undefined);
    }
  }, [approvedUsers, activeTab]);

  const openSearch = useCallback(() => {
    setSearchDraft({uid:actionAccountRef.current ?? '',query:''});
    haptic('light');
    setAdminPanelOpen(false);
    setActiveTab((prev) => {
      const owner = owningPrimaryTab(prev);
      if (owner) setProfileReturnTab(owner);
      return 'search';
    });
  }, []);

  const handleToggleEventRsvp = useCallback(async (eventId: string): Promise<boolean> => {
    const account = actionAccountRef.current;
    const { toggleEventRsvp } = await import('../../services/campusPhase4');
    const going = await toggleEventRsvp(eventId);
    if (actionAccountRef.current !== account) return going;
    setRsvpEventIds((prev) => {
      const next = new Set(prev);
      if (going) next.add(eventId);
      else next.delete(eventId);
      return next;
    });
    return going;
  }, []);

  useEffect(() => {
    if (!isApproved) return;
    // /live is the projector's QR: the class's check-in, straight away.
    if (/^\/live\/?$/i.test(window.location.pathname)) {
      setActiveTab('campus');
      window.dispatchEvent(new Event('gsu:open-checkin'));
      return;
    }
    const target = parseDeepLink(window.location.search, window.location.hash, window.location.pathname);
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
      // Policy sheets (#sheet-terms / #sheet-privacy) are overlays, not shell routes:
      // a fragment navigation must never step the underlying screen back.
      if (
        window.location.hash === '#sheet-terms' ||
        window.location.hash === '#sheet-privacy' ||
        window.location.hash === '#sheet-community-guidelines'
      ) return;
      const target = parseDeepLink(window.location.search, window.location.hash, window.location.pathname);
      if (target) {
        handleDeepLink(deepLinkToQuery(target));
      } else {
        const patch = stepShellBack({
          createOpen:false,drawerOpen:false,adminOpen:false,activeChatId,activeTab,
          profileReturnTab,postReturnTab,pushReturnTab,noticeReturnTab,personReturnTab,savedReturnTab,
        });
        if (patch?.activeChatId !== undefined) setActiveChatId(patch.activeChatId);
        if (patch?.activeTab !== undefined) setActiveTab(patch.activeTab);
      }
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [isApproved, handleDeepLink, activeChatId, activeTab, profileReturnTab, postReturnTab, pushReturnTab, noticeReturnTab, savedReturnTab]);

  // Phase 4 (20261245): merge personal schedule blocks and event RSVPs into the
  // shared calendar so Pulse, Campus Today, Timetable and Focus all stay in sync.
  useEffect(() => {
    if (!isApproved || !uid) {
      setPersonalEvents([]);
      setRsvpEventIds(new Set());
      return;
    }
    let alive = true;
    const refresh = () => {
      void import('../../services/campusPhase4')
        .then(({ fetchPersonalScheduleEvents, fetchMyEventRsvps }) =>
          Promise.all([fetchPersonalScheduleEvents(uid), fetchMyEventRsvps()])
        )
        .then(([entries, rsvps]) => {
          if (!alive) return;
          setPersonalEvents(entries);
          setRsvpEventIds(rsvps);
        })
        .catch(() => undefined);
    };
    refresh();
    const refreshEvents = () => workspaceHandleRef.current?.refreshCalendarEvents();
    window.addEventListener('gsu:personal-schedule-changed', refresh);
    window.addEventListener('gsu:event-rsvps-changed', refresh);
    window.addEventListener('gsu:calendar-events-changed', refreshEvents);
    return () => {
      alive = false;
      window.removeEventListener('gsu:personal-schedule-changed', refresh);
      window.removeEventListener('gsu:event-rsvps-changed', refresh);
      window.removeEventListener('gsu:calendar-events-changed', refreshEvents);
    };
  }, [isApproved, uid]);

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
    let active = true;
    let unsub: (() => void) | undefined;
    void import('../../services/supabaseService').then((m) => {
      if (!active) return;
      unsub = m.subscribeToPublicDirectory(Boolean(isApproved), {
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
    });
    return () => {
      active = false;
      unsub?.();
    };
  }, [isApproved]);

  const authUid = authUser?.id;
  // 2. Real-time listener for current user's profile row
  useEffect(() => {
    if (!authReady || !authUid || accountStatusError) return;
    let active = true;
    let unsub: (() => void) | undefined;
    void import('../../services/supabaseService').then((m) => {
      if (!active) return;
      unsub = m.subscribeToOwnProfile(
      authUid,
      (profile) => {
        // An empty reload (a token-refresh race, or RLS momentarily hiding
        // the row — which is how a suspended profile used to be dropped back
        // to a silent sign-in screen) must never wipe a profile we already
        // hold: the gates own status transitions, not an empty read.
        setCurrentUser((previous) => profile ?? previous);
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
    });
    return () => {
      active = false;
      unsub?.();
    };
  }, [authReady, authUid, profileReloadKey, accountStatusError]);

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
    const accountId = authUser?.id;
    if (!accountId) return;
    // Do not let retry rehydrate a reviewer until the old cache and offline
    // data are actually cleared; retry cleanup if storage was unavailable.
    void (sessionCleanupRef.current ?? Promise.resolve())
      .catch(() => import('../../services/supabaseService').then((m) => m.clearReviewerSessionCache(accountId)))
      .then(() => {
        if (authUserIdRef.current !== accountId) return;
        sessionCleanupRef.current = null;
        setProfileLoadError(null);
        setUserLoading(true);
        setAccountStatusError(null);
        setAccountStatusCheckedUid(null);
        setProfileReloadKey((key) => key + 1);
      })
      .catch(() => {
        if (authUserIdRef.current === accountId) setAccountStatusError('Could not clear offline account data. Try again.');
      });
  };

  const refreshOwnProfile = () => {
    if (!authUser?.id) return;
    void import('../../services/supabaseService')
      .then((m) => m.fetchProfileById(authUser.id))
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

    let active = true;
    let unsubPresence: (() => void) | undefined;
    void import('../../services/supabaseService').then((m) => {
      if (!active) return;
      unsubPresence = m.subscribeToOnlinePresence(uid, setOnlineUserIds);
    });

    const tickInterval = window.setInterval(() => {
      setPresenceNowMs(Date.now());
    }, 30_000);

    const writeLastSeenIfDue = () => {
      const now = Date.now();
      if (now - lastSeenWriteRef.current < 10 * 60_000) return;
      lastSeenWriteRef.current = now;
      void import('../../services/supabaseService').then((m) => m.updateUserLastSeen(uid)).catch(() => undefined);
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
      setWorkspaceError((shown) => (shown === OFFLINE_MESSAGE ? null : shown));
      workspaceHandleRef.current?.retryAll();
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('online', handleReconnect);

    return () => {
      active = false;
      unsubPresence?.();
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
      void import('../../services/supabaseService')
        .then((m) => m.seedDefaultDepartmentsIfEmpty())
        .catch((err) => {
          console.error('Failed auto-seeding departments:', err);
        });
    }
  }, [isApproved, userRole, departmentsLoaded, departmentDirectory.length]);

  useEffect(() => {
    if (isApproved && isAdminRole(userRole) && authConfigLoaded && !authConfigExists) {
      void import('../../services/supabaseService')
        .then((m) => m.seedDefaultAuthConfigIfMissing())
        .catch((err) => {
          console.error('Failed auto-seeding auth config:', err);
        });
    }
  }, [isApproved, userRole, authConfigLoaded, authConfigExists]);

  useEffect(() => {
    if (!isApproved || !currentUser || !uid || !userDept || !userLevel || !userRole) {
      workspaceHandleRef.current = null;
      setChats([]);
      setChatsHydrated(false);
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
      setConfessionsHydrated(false);
      setConfessionsError(null);
      setRadarToast(null);
      seenRadarMapRef.current.clear();
      setStarredMessages([]);
      setJumpToMessage(null);
      setApprovedUsers([]);
      setApprovedUsersHydrated(false);
      setPendingUsers([]);
      setPendingUsersHydrated(false);
      setAllUsers([]);
      setReports([]);
      setPaginationState(DEFAULT_PAGINATION_STATE);
      setLoadingMoreKey(null);
      setWorkspaceError(null);
      return;
    }

    sessionStartMsRef.current = Date.now();
    setChatsHydrated(false);
    setApprovedUsersHydrated(false);
    setPendingUsersHydrated(false);
    setConfessionsHydrated(false);
    setConfessionsError(null);

    // Hydrate local read receipt floor for instant 0ms badge clearing (works offline too)
    try {
      const saved = localStorage.getItem(`gsu_chat_reads_${uid}`);
      setLocalReadFloorMap(saved ? (JSON.parse(saved) as Record<string, number>) : {});
    } catch {
      setLocalReadFloorMap({});
    }

    let active = true;
    let handle: WorkspaceDataHandle | null = null;
    void import('../../services/supabaseService').then((m) => {
      if (!active) return;
      handle = m.subscribeToWorkspaceData(
      currentUser,
      () => activeChatIdRef.current,
      {
        onChats: (items) => {
          setChats(items);
          setChatsHydrated(true);
        },
        onApprovedUsers: (items) => {
          setApprovedUsers(items);
          setApprovedUsersHydrated(true);
        },
        onPendingUsers: (items) => {
          setPendingUsers(items);
          setPendingUsersHydrated(true);
        },
        onAllUsers: setAllUsers,
        onAnnouncements: (items, source) => {
          setAnnouncements(items);
          setAnnouncementsFromCache(source === 'cache');
        },
        onResources: setResources,
        onMarketplace: setMarketplaceListings,
        onCalendarEvents: setCalendarEvents,
        // Student updates became Moments; nothing renders this lane now.
        onStatuses: () => undefined,
        onRideErrands: setRideErrands,
        onConfessions: (items) => {
          setConfessions(items);
          setConfessionsHydrated(true);
          setConfessionsError(null);
        },
        onStarredMessages: setStarredMessages,
        onUnreadCounts: (counts, readFloors) => {
          setRawUnreadCounts(counts);
          setChatReadsMap((prev) => ({ ...prev, ...readFloors }));
        },
        onReports: setReports,
        onPaginationState: setPaginationState,
        onError: (raw, scope) => {
          const message = raw && isConnectionError(raw) ? OFFLINE_MESSAGE : raw;
          if (scope === 'confessions') setConfessionsError(message);
          setWorkspaceError(message);
          setWorkspaceErrorScope(message ? scope ?? null : null);
        },
        onIncomingCalls: (calls) => setIncomingCalls(calls),
      }
      );
      workspaceHandleRef.current = handle;
    });

    return () => {
      active = false;
      if (handle) {
        workspaceHandleRef.current = null;
        handle.unsubscribe();
      }
    };
  }, [isApproved, uid, userDept, userLevel, userRole]);

  // Saved posts and reactions live on the account now. Load them once per
  // sign-in so the device mirror matches the server on this phone too, and
  // move any older device-only data up on the first sign-in.
  useEffect(() => {
    if (!isApproved || !uid) return;
    let alive = true;
    void import('../../services/postEngagementService')
      .then((m) => (alive ? m.loadPostEngagement(uid) : null))
      .catch(() => undefined);
    return () => { alive = false; };
  }, [isApproved, uid]);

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
        requestErrorText(err, 'Unable to load more items. Please check your connection and try again.')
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

    void import('../../services/supabaseService')
      .then((m) => m.markChatAsRead(uid, activeChatId, currentUser?.fullName))
      .catch((err) => {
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

    void import('../../services/supabaseService')
      .then((m) => m.markChatAsRead(uid, ANNOUNCEMENTS_READ_KEY))
      .catch((err) => {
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

  // A saved (cached) list is not yet confirmed: no attention dot until a live read lands.
  const hasUnreadAnnouncements = useMemo(() => {
    if (!isApproved || activeTab === 'announcements' || announcementsFromCache) return false;
    const annReadMs = Math.max(
      chatReadsMap[ANNOUNCEMENTS_READ_KEY] ?? 0,
      localReadFloorMap[ANNOUNCEMENTS_READ_KEY] ?? 0
    );
    return latestOtherAnnouncementMs > annReadMs;
  }, [isApproved, activeTab, latestOtherAnnouncementMs, chatReadsMap, localReadFloorMap, announcementsFromCache]);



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
    const merged = extras.length ? [...extras, ...chatsForList] : chatsForList;
    // A direct chat row is stored without a name, so it falls back to the
    // literal 'GSU Chat'. Anything that renders chats outside the chat list —
    // the share sheet's 'send to' rail, for one — has no user map to resolve
    // the other person, so two different DMs both read 'GSU Chat'. Name them
    // here, once, where the roster is already loaded.
    const byUid = new Map(approvedUsers.map((u) => [u.uid, u]));
    Object.values(resolvedDmPeers).forEach((u) => byUid.set(u.uid, u));
    const myUid = currentUser?.uid;
    return merged.map((chat) => {
      // A direct chat has no meaningful stored name — the chat list resolves
      // the other person from the user map, but anything outside that list
      // (the share sheet's 'send to' rail) only sees `chat.name`. Name the
      // thread after the peer here, the same way the list titles it.
      if (!myUid || chat.type !== 'dm') return chat;
      const peerId = (chat.participantIds || []).find((id) => id !== myUid);
      const peer = peerId ? byUid.get(peerId) : undefined;
      return peer?.fullName ? { ...chat, name: peer.fullName } : chat;
    });
  }, [chats, chatsForList, externalChatIds, approvedUsers, resolvedDmPeers, currentUser?.uid]);

  // Resolve any DM partner the approved-user roster does not cover, so the
  // share rail can name a direct chat instead of showing 'GSU Chat' twice.
  useEffect(() => {
    const myUid = currentUser?.uid;
    if (!myUid) return;
    const known = new Set(approvedUsers.map((u) => u.uid));
    Object.keys(resolvedDmPeers).forEach((id) => known.add(id));
    const missing = new Set<string>();
    chats.forEach((chat) => {
      if (chat.type !== 'dm') return;
      (chat.participantIds || []).forEach((id) => {
        if (id && id !== myUid && !known.has(id)) missing.add(id);
      });
    });
    if (missing.size === 0) return;
    let active = true;
    void import('../../services/supabaseService')
      .then((m) => m.resolveProfilesByIds(Array.from(missing)))
      .then((resolved) => {
        if (active && Object.keys(resolved).length > 0) {
          setResolvedDmPeers((prev) => ({ ...prev, ...resolved }));
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [chats, approvedUsers, resolvedDmPeers, currentUser?.uid]);

  // Muted rooms keep their grey row badge but never inflate the tab badge.
  useEffect(() => {
    if (!isApproved || !uid) {
      setMutedChatIds(new Set());
      return;
    }
    let alive = true;
    let unsubscribe: (() => void) | undefined;
    const load = () => {
      void import('../../services/supabaseService')
        .then((m) => m.fetchMyMutedChatIds(uid))
        .then((ids) => {
          if (alive) setMutedChatIds(new Set(ids));
        })
        .catch(() => undefined);
    };
    load();
    void import('../../services/supabaseService').then((m) => {
      if (!alive) return;
      unsubscribe = m.onSyncSignal(['chat_members'], load);
    });
    return () => {
      alive = false;
      unsubscribe?.();
    };
  }, [isApproved, uid]);

  const unreadCounts = useMemo(() => {
    const next: Record<string, number> = {};
    for (const chat of chatsForList) {
      if (activeTab === 'chats' && activeChatId === chat.id) {
        next[chat.id] = 0;
        continue;
      }
      if (isConversationHidden(conversationListState, chat.id, chat.lastMessageAt?.toMillis() ?? 0)) {
        next[chat.id] = 0;
        continue;
      }
      const readMs = Math.max(chatReadsMap[chat.id] ?? 0, localReadFloorMap[chat.id] ?? 0);
      const lastMsgMs = chat.lastMessageAt?.toMillis() ?? 0;
      const actualUnread = lastMsgMs > readMs ? rawUnreadCounts[chat.id] ?? 0 : 0;
      next[chat.id] = conversationListState.unread.includes(chat.id) ? Math.max(1, actualUnread) : actualUnread;
    }
    return next;
  }, [chatsForList, activeTab, activeChatId, chatReadsMap, localReadFloorMap, rawUnreadCounts, conversationListState]);

  const totalUnreadCount = useMemo(
    () =>
      Object.entries(unreadCounts).reduce(
        (sum, [chatId, n]) => (mutedChatIds.has(chatId) ? sum : sum + n),
        0
      ),
    [unreadCounts, mutedChatIds]
  );

  // The permission matrix is the single source of truth for the verification
  // panel. Class reps reach it too, but only for level-scoped student checks.
  const hasAdminTab =
    permissions.canAccessAdminPanel || permissions.canAccessVerificationQueue || isFounder;
  // Role tools are offered only to accounts that hold a staff role or grant.
  const staffAccess = Boolean(
    currentUser &&
      (['founder', 'faculty_admin', 'dept_admin', 'class_rep', 'lecturer', 'moderator', 'institution_admin', 'admin'].includes(
        String(currentUser.role),
      ) ||
        [...(currentUser.grants ?? []), ...grantRoles].some((g) =>
          ['moderator', 'office_staff', 'org_lead'].includes(g),
        ))
  );
  const canPublishNotice = Boolean(
    permissions.canPostGlobalNotice ||
      permissions.canPostFacultyNotice ||
      permissions.canPostDeptNotice ||
      currentUser?.role === 'class_rep'
  );

  useEffect(() => {
    if (!hasAdminTab && adminPanelOpen) setAdminPanelOpen(false);
  }, [hasAdminTab, adminPanelOpen]);

  // The Book draws the Campus tab bar behind the chapter's three tab screens.
  useEffect(() => {
    if (!staffScreen || !STAFF_TAB_SCREENS.has(staffScreen)) return;
    if (tabBeforeStaffRef.current === null) tabBeforeStaffRef.current = activeTab;
    if (activeTab !== 'campus') setActiveTab('campus');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [staffScreen]);

  // The Book draws the Campus tab bar behind the chapter's tab screens.
  useEffect(() => {
    if (!admin19Screen || !ADMIN19_TAB_SCREENS.has(admin19Screen)) return;
    if (tabBeforeAdmin19Ref.current === null) tabBeforeAdmin19Ref.current = activeTab;
    if (activeTab !== 'campus') setActiveTab('campus');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [admin19Screen]);

  // Chapter 18 tab states sit over the Campus tab bar, as the Book draws them.
  useEffect(() => {
    if (!state18Screen || !STATE18_TAB_SCREENS.has(state18Screen)) return;
    if (tabBeforeState18Ref.current === null) tabBeforeState18Ref.current = activeTab;
    if (activeTab !== 'campus') setActiveTab('campus');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state18Screen]);

  // Chapter 16 tab states sit over the Home tab bar, as the Book draws them.
  useEffect(() => {
    if (!notifs16Screen || !NOTIFS16_TAB_SCREENS.has(notifs16Screen)) return;
    if (tabBeforeNotifs16Ref.current === null) tabBeforeNotifs16Ref.current = activeTab;
    if (activeTab !== HOME_TAB) setActiveTab(HOME_TAB);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notifs16Screen]);
  // Chapter 16 tab states sit over the Home tab bar, as the Book draws them.
  useEffect(() => {
    if (!profile15Screen || !PROFILE15_TAB_SCREENS.has(profile15Screen)) return;
    if (tabBeforeProfile15Ref.current === null) tabBeforeProfile15Ref.current = activeTab;
    if (activeTab !== HOME_TAB) setActiveTab(HOME_TAB);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile15Screen]);
  // Chapter 14 tab states sit over the Explore tab bar, as the Book draws them.
  useEffect(() => {
    if (!market14Screen || !MARKET14_TAB_SCREENS.has(market14Screen)) return;
    if (tabBeforeMarket14Ref.current === null) tabBeforeMarket14Ref.current = activeTab;
    if (activeTab !== 'explore') setActiveTab('explore');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [market14Screen]);
  // Chapter 06 tab rows sit over Explore (or Home, for the media feed).
  useEffect(() => {
    if (!anon06Screen || !ANON06_TAB_SCREENS.has(anon06Screen)) return;
    const target = ANON06_TAB_TARGET[anon06Screen] ?? 'explore';
    if (tabBeforeAnon06Ref.current === null) tabBeforeAnon06Ref.current = activeTab;
    if (activeTab !== target) setActiveTab(target);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anon06Screen]);

  // Android hardware back (Blueprint §12). Sheets and dialogs claim priority 100
  // first; this one handler then walks Create → Admin → open chat → pushed
  // sub-view → Pulse, and only steps aside on Pulse with nothing open.
  const chatSettingsOwned = Boolean(chatSettingsEntry && chatSettingsEntry.uid === uid && chatSettingsEntry.chatId === activeChatId && chatSettingsEntry.page === activeTab);
  const shellBackPatch = stepShellBack({
    createOpen,
    drawerOpen: false,
    adminOpen: Boolean(adminPanelOpen && hasAdminTab),
    activeChatId,
    activeTab,
    profileReturnTab,
    postReturnTab,
    noticeReturnTab,
    pushReturnTab,
    personReturnTab,
    chatSettingsReturn: chatSettingsOwned,
    savedReturnTab,
    chatReturnTab: notificationChatEntry?.uid === uid && notificationChatEntry?.chatId === activeChatId ? 'notifications' : undefined,
  });
  const shellBackRef = useRef(shellBackPatch);
  shellBackRef.current = shellBackPatch;
  useAndroidBack(
    shellBackPatch !== null,
    () => {
      const patch = shellBackRef.current;
      if (!patch) return false;
      haptic('light');
      if (patch.activeTab !== undefined || patch.activeChatId === null) clearDeepLinkQuery();
      if (patch.createOpen !== undefined) setCreateOpen(patch.createOpen);
      if (patch.adminOpen !== undefined) setAdminPanelOpen(patch.adminOpen);
      if (patch.activeChatId !== undefined) setActiveChatId(patch.activeChatId);
      if (patch.activeTab !== undefined) setActiveTab(patch.activeTab);
      return true;
    },
    BACK_PRIORITY.home
  );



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
      const { verifyAlumniAccount } = await import('../../services/supabaseService');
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
        requestErrorText(err, 'Unable to verify your Alumni account right now.')
      );
    } finally {
      setVerifyingAlumni(false);
    }
  };

  /*
   * Full-screen gates render their own h1 on their own schedule, so each of them
   * owns focus on arrival the same way the auth screens do: a stable callback ref
   * fires only when the node mounts, and the heading is announced instead of the
   * user being dropped mid-document after a route swap.
   */
  const focusHeadingOnMount = useCallback((node: HTMLHeadingElement | null) => {
    if (node) node.focus({ preventScroll: true });
  }, []);

  /**
   * Pull to refresh, owned by the whole primary stage rather than one screen:
   * the gap has to open above the header so the title travels down with the
   * feed, which is what the native gesture looks like. Only the root tabs get
   * it; pushed screens keep their own scroll position where it was.
   */
  const stageScrollRef = useRef<HTMLDivElement | null>(null);
  const previousMotionTabRef = useRef<string | null>(null);
  useEffect(() => {
    const previous = previousMotionTabRef.current;
    previousMotionTabRef.current = activeTab;
    if (previous === null || previous === activeTab || !activeTab) return;
    /*
     * Old shell motion, removed: a 260 ms `ease-out` fade with scale(.985) that only ran when
     * neither reduced-motion setting was on. The chapter's recipe is fade-through — 0 → 1 with
     * scale 0.98 → 1 over 220 ms on EASE.standard, and a 160 ms opacity-only twin when motion is
     * reduced (docs/motion/02-pattern-library.md · foundations, 04-screen-motion/04-home.md rows
     * 69–72). Handing it to hmFadeIn keeps the number in one place: the reduced check, the curve
     * and the ceiling now live in lib/homeMotion.ts, and the shell cannot invent a duration.
     * The outgoing 140 ms half has no copy of the previous tab to fade here, which is the
     * departure written up in comparison/design-vs-app/home/README.md.
     */
    hmFadeIn(stageScrollRef.current);
  }, [activeTab]);
  const pullToRefresh = usePullToRefresh({
    // Root tabs only: a pushed screen keeps its own scroll state, and the chat
    // thread has its own bottom-anchored scroller.
    enabled: pullToRefreshEnabled({
      adminOpen: adminPanelOpen,
      inChatThread: activeTab === 'chats' && activeChatId !== null,
      postOpen: Boolean(activePostId),
    }),
    scrollTargetRef: stageScrollRef,
    onRefresh: async () => {
      retryWorkspace();
      // Retry kicks a re-fetch that resolves later; give it a beat so the
      // spinner covers real work instead of blinking on and off.
      await new Promise((resolve) => setTimeout(resolve, 600));
    },
  });

  if (resetLinkExpired) {
    return (
      <div className="app-shell relative min-h-[100dvh] overflow-x-clip bg-transparent">
        <div className="mx-auto flex min-h-[100dvh] w-full max-w-[460px] flex-col bg-transparent px-5 pt-safe sm:px-6">
          <main className="flex flex-1 flex-col items-center justify-center py-8 text-center">
            <span className="grid h-16 w-16 place-items-center rounded-full border border-line bg-surface text-warn shadow-sm">
              <Hourglass className="h-7 w-7" aria-hidden="true" />
            </span>
            <h1 ref={focusHeadingOnMount} tabIndex={-1} className="mt-5 font-display text-[34px] font-extrabold leading-[1.06] tracking-[-0.035em] text-ink outline-none">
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
                className="inline-flex min-h-[44px] items-center justify-center font-semibold text-brand-ink underline underline-offset-2"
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
                className="min-h-[44px] px-2 rounded-full font-semibold text-brand-ink hover:underline cursor-pointer"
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
            <h1 ref={focusHeadingOnMount} tabIndex={-1} className="text-xl font-bold text-ink outline-none">
              Account expired
            </h1>
            <p className="text-sm text-ink-body dark:text-ink-soft leading-relaxed">
              Your Alumni account has expired because it was not verified before the verification deadline.
            </p>
          </div>

            <div className="rounded-2xl bg-sunken border border-line/80 p-4 text-xs text-ink-body dark:text-ink-soft leading-relaxed space-y-2">
            <p>
              If you still need Alumni access or mentor exemption, please contact GSU Connect support:
            </p>
            <a
              href={SUPPORT_MAILTO}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 font-semibold text-brand hover:underline break-all"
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
    (authUser && currentUser && accountStatusCheckedUid !== authUser.id && !accountStatusError)
  ) {
    return (
      <BootScreen />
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
            <h1 ref={focusHeadingOnMount} tabIndex={-1} className="text-xl font-bold text-ink outline-none">
              You&apos;re offline
            </h1>
            <p className="text-sm text-ink-body dark:text-ink-soft leading-relaxed">
              We couldn&apos;t load your GSU Connect profile yet because there&apos;s no internet connection.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={accountStatusError ? retryAccountStatus : refreshOwnProfile}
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

  // Signed in, but a read the app needs before it can trust the session failed —
  // or came back with no profile and no error at all (the row was not visible
  // to this session, e.g. right after an account was suspended). Neither case
  // is a signed-out state: keep the session, explain the problem and let the
  // person retry. A sign-in must NEVER fall through to the plain sign-in form
  // with no feedback.
  const signedInWithoutProfile =
    Boolean(authUser) && !currentUser && !userLoading && isOnline;
  // A failed status read is reported as such even though it also leaves the
  // workspace without a profile to show: the profile copy would blame the wrong
  // read and send people to the wrong retry.
  const loadFailure = accountStatusError
    ? {
        title: "We couldn't confirm your account",
        body: "You are still signed in, but GSU Connect couldn't check your account status. This is usually a connection or server problem, and nothing has changed on your account.",
      }
    : authUser && !currentUser && (profileLoadError || signedInWithoutProfile)
      ? {
          title: "We couldn't load your profile",
          body: profileLoadError
            ? "You are still signed in, but GSU Connect couldn't fetch your details. This is usually a connection or server problem, and your account is safe."
            : "You are signed in, but GSU Connect couldn't see your profile just now. This is usually a connection or server problem, and your account is safe. Try again, or sign out and sign back in.",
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
            <h1 ref={focusHeadingOnMount} tabIndex={-1} className="text-xl font-bold text-ink outline-none">
              {loadFailure.title}
            </h1>
            <p className="text-sm text-ink-body dark:text-ink-soft leading-relaxed">
              {loadFailure.body}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={accountStatusError ? retryAccountStatus : retryProfileLoad}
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


  /* One signed-out sign-in/sign-up screen, drawn for whichever door opened it:
     a link, a share preview, or the launch flow. */
  const authScreen = (mode?: 'signin' | 'signup', role?: LiveSignupRole) => (
    <React.Suspense fallback={<BootScreen />}>
      <LazyAuthScreen
        departments={effectiveDepartments}
        notice={authNotice || undefined}
        startInForgot={offerForgot}
        onSignupSessionState={handleSignupSessionState}
        startIn={mode}
        startAs={role}
      />
    </React.Suspense>
  );

  if (!authUser) {
    /* Chapter 02 · design 15–56: each screen has its own door so it can be
       opened and compared one state at a time. This comes before the welcome —
       /?signup=pending paints the pending screen on the first load, with no
       splash and no welcome carousel on top of it. */
    /* Rows 1-14: the same door idea for the launch flow and the sign-in room,
       which otherwise need a walk through the splash and three slides first. */
    const screenDoor = new URLSearchParams(location.search).get('screen');
    if (screenDoor) {
      return (
        <ScreenDoor
          name={screenDoor}
          renderAuth={authScreen}
          renderLookup={(postId) => (
            <React.Suspense fallback={<BootScreen />}>
              <LazyLoginLookup postId={postId} renderAuth={authScreen} />
            </React.Suspense>
          )}
          postId={new URLSearchParams(location.search).get('post')}
        />
      );
    }
    const signupDoor = new URLSearchParams(location.search).get('signup');
    if (signupDoor) {
      return (
        <React.Suspense fallback={<BootScreen />}>
          <LazySignupDoor
            state={signupDoor}
            departments={effectiveDepartments.map((d) => d.name)}
            faculties={effectiveDepartments.map((d) => d.faculty)}
          />
        </React.Suspense>
      );
    }
    /* A link that has to land somewhere specific — an invite, an expired-link
       notice, a password-changed note — goes straight to the screen it names
       instead of through the welcome. */
    const launchBypass =
      Boolean(authNotice) ||
      Boolean(offerForgot) ||
      new URLSearchParams(location.search).has('invite') ||
      new URLSearchParams(location.search).has('auth');
    if (launchBypass) return authScreen();
    /* A share link (`?post=<id>`) opened by someone without an account gets
       the public preview of that one post and the sign-in door; once they are
       in, the deep-link path above opens the post they came for. */
    const sharedPost = parseDeepLink(location.search, location.hash, location.pathname);
    if (sharedPost?.kind === 'post') {
      return (
        <React.Suspense fallback={<BootScreen />}>
          <LazyLoginLookup postId={sharedPost.postId} renderAuth={authScreen} />
        </React.Suspense>
      );
    }
    /* Chapter 01: splash → three intros → Get started. The sign-in and sign-up
       screens stay the app's own; the launch screens only choose the door. */
    return (
      <React.Suspense fallback={<BootScreen />}>
        <LaunchFlow renderAuth={authScreen} />
      </React.Suspense>
    );
  }

  if (!currentUser) return authScreen();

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
            <h1 ref={focusHeadingOnMount} tabIndex={-1} className="text-xl font-bold text-ink outline-none">Account not available</h1>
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

  if (policyCheckError) {
    return (
      <div className="min-h-screen app-shell flex flex-col items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md glass-hero p-7 sm:p-8 space-y-5 text-center shadow-resting">
          <div className="w-16 h-16 rounded-3xl mx-auto flex items-center justify-center bg-warn-bg dark:bg-warn-bg/60 text-warn">
            <AlertTriangle className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <h1 ref={focusHeadingOnMount} tabIndex={-1} className="text-xl font-bold text-ink outline-none">
              We couldn&apos;t confirm your policy acceptance
            </h1>
            <p className="text-sm text-ink-body dark:text-ink-soft leading-relaxed">
              You are still signed in, but GSU Connect couldn&apos;t check whether you accepted the current Terms and Privacy Policy. Try again, or sign out and sign back in.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={() => {
                setPolicyCheckError(null);
                setPolicyAccepted(null);
                setPolicyCheckedUid(null);
              }}
              className="flex-1 min-h-[46px] rounded-2xl bg-brand hover:bg-brand-strong text-on-brand text-sm font-semibold transition-colors cursor-pointer"
            >
              Try again
            </button>
            <button
              type="button"
              onClick={() => {
                void signOutUser().catch(() => undefined);
                setCurrentUser(null);
              }}
              className="flex-1 min-h-[46px] rounded-2xl border border-line hover:bg-sunken text-ink-soft text-sm font-semibold transition-colors cursor-pointer"
            >
              Sign out
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (policyAccepted !== true) {
    if (policyAccepted === false) {
      return (
        <React.Suspense fallback={<BootScreen />}>
          <LazyPolicyReacceptanceScreen
            userId={authUser.id}
            onAccepted={() => {
              setPolicyAccepted(true);
              setPolicyCheckedUid(authUser.id);
            }}
            onSignOut={() => {
              void signOutUser().catch(() => undefined);
              setCurrentUser(null);
            }}
          />
        </React.Suspense>
      );
    }
    return <BootScreen />;
  }

  const activePrimaryTab = chatSettingsOwned ? 'chats' : owningPrimaryTab(activeTab);
  // Scroll-minimise is a ROOT-tab-pane behaviour only (the zip guards it with
  // `!APP.stack.length`): pushed screens — Settings drill-downs, Notifications,
  // Saved, Timetable, … — keep the full tab bar even while the owning tab
  // stays lit, so the bar can never collapse into an empty glass pill.
  const rootTabPane =
    !chatSettingsOwned && (PRIMARY_TABS as readonly string[]).includes(resolveTabAlias(activeTab));
  const adminOpen = Boolean(adminPanelOpen && hasAdminTab);
  const inChatThread = activeTab === 'chats' && activeChatId !== null;

  /* Any pushed screen, open thread, or admin workspace hides the mobile tab bar
     so the bottom rows are never covered. My attendance (383) is the one pushed
     screen the design keeps the bar on: the course list scrolls under it. */
  const staffTabShown = Boolean(staffScreen && STAFF_TAB_SCREENS.has(staffScreen));
  const admin19TabShown = Boolean(admin19Screen && ADMIN19_TAB_SCREENS.has(admin19Screen));
  const state18TabShown = Boolean(state18Screen && STATE18_TAB_SCREENS.has(state18Screen));
  const notifs16TabShown = Boolean(notifs16Screen && NOTIFS16_TAB_SCREENS.has(notifs16Screen));
  const profile15TabShown = Boolean(profile15Screen && PROFILE15_TAB_SCREENS.has(profile15Screen));
  const market14TabShown = Boolean(market14Screen && MARKET14_TAB_SCREENS.has(market14Screen));
  const anon06TabShown = Boolean(anon06Screen && ANON06_TAB_SCREENS.has(anon06Screen));
  const hideMobileTabBar = staffScreen
    ? !staffTabShown
    : admin19Screen
      ? !admin19TabShown
      : state18Screen
        ? !state18TabShown
        : settings17Screen
          ? true
          : notifs16Screen
            ? !notifs16TabShown
            : profile15Screen
              ? !profile15TabShown
              : market14Screen
                ? !market14TabShown
                : anon06Screen
                  ? !anon06TabShown
                  : inChatThread || adminOpen || (!rootTabPane && activeTab !== 'attendance');

  /*
   * Where the recovery prompt is allowed to appear.
   *
   * It is a nudge, never a blocker, so it stays off every screen that is itself
   * asking the user for something: the signed-out entry, the unverified gate,
   * the offline and first-boot states, an open conversation, and the admin
   * workspace. `currentUser.status` and `accountStatus` remain the source of truth.
   */
  const appShellReady =
    Boolean(currentUser) &&
    currentUser.status === 'approved' &&
    ['active', 'alumni', 'verify_pending'].includes(accountStatus?.status ?? '') &&
    isOnline;
  const recoveryPromptAllowed = appShellReady && !adminOpen && !inChatThread;

  const applyShellPatch = (patch: ReturnType<typeof stepShellBack>) => {
    if (!patch) return false;
    if (patch.createOpen !== undefined) setCreateOpen(patch.createOpen);
    if (patch.adminOpen !== undefined) setAdminPanelOpen(patch.adminOpen);
    if (patch.activeChatId !== undefined) { setActiveChatId(patch.activeChatId); if (patch.activeChatId === null) clearDeepLinkQuery(); }
    if (patch.activeTab !== undefined) {
      setActiveTab(patch.activeTab);
      clearDeepLinkQuery();
    }
    return true;
  };

  const closeStaff = (restoreTab = true) => {
    setStaffScreen(null);
    if (tabBeforeStaffRef.current) {
      if (restoreTab) setActiveTab(tabBeforeStaffRef.current);
      tabBeforeStaffRef.current = null;
    }
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has('staff')) {
        url.searchParams.delete('staff');
        window.history.replaceState({}, '', url.pathname + url.search + url.hash);
      }
    } catch {
      /* ignore */
    }
  };

  const closeAdmin19 = (restoreTab = true) => {
    setAdmin19Screen(null);
    if (tabBeforeAdmin19Ref.current) {
      if (restoreTab) setActiveTab(tabBeforeAdmin19Ref.current);
      tabBeforeAdmin19Ref.current = null;
    }
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has('admin19')) {
        url.searchParams.delete('admin19');
        window.history.replaceState({}, '', url.pathname + url.search + url.hash);
      }
    } catch {
      /* ignore */
    }
  };

  const closeState18 = (restoreTab = true) => {
    setState18Screen(null);
    if (tabBeforeState18Ref.current) {
      if (restoreTab) setActiveTab(tabBeforeState18Ref.current);
      tabBeforeState18Ref.current = null;
    }
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has('state18')) {
        url.searchParams.delete('state18');
        window.history.replaceState({}, '', url.pathname + url.search + url.hash);
      }
    } catch {
      /* ignore */
    }
  };

  const closeSettings17 = () => {
    setSettings17Screen(null);
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has('settings17')) {
        url.searchParams.delete('settings17');
        window.history.replaceState({}, '', url.pathname + url.search + url.hash);
      }
    } catch {
      /* ignore */
    }
  };

  const closeNotifs16 = (restoreTab = true) => {
    setNotifs16Screen(null);
    if (tabBeforeNotifs16Ref.current) {
      if (restoreTab) setActiveTab(tabBeforeNotifs16Ref.current);
      tabBeforeNotifs16Ref.current = null;
    }
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has('notifs16')) {
        url.searchParams.delete('notifs16');
        window.history.replaceState({}, '', url.pathname + url.search + url.hash);
      }
    } catch {
      /* ignore */
    }
  };

  const openProfile15 = (screen: Profile15ScreenId) => {
    if (tabBeforeProfile15Ref.current === null) tabBeforeProfile15Ref.current = activeTab;
    setProfile15Screen(screen);
  };

  const closeProfile15 = (restoreTab = true) => {
    setProfile15Screen(null);
    if (tabBeforeProfile15Ref.current) {
      if (restoreTab) setActiveTab(tabBeforeProfile15Ref.current);
      tabBeforeProfile15Ref.current = null;
    }
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has('profile15')) {
        url.searchParams.delete('profile15');
        window.history.replaceState({}, '', url.pathname + url.search + url.hash);
      }
    } catch {
      /* ignore */
    }
  };

  const closeMarket14 = (restoreTab = true) => {
    setMarket14Screen(null);
    if (tabBeforeMarket14Ref.current) {
      if (restoreTab) setActiveTab(tabBeforeMarket14Ref.current);
      tabBeforeMarket14Ref.current = null;
    }
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has('market14')) {
        url.searchParams.delete('market14');
        window.history.replaceState({}, '', url.pathname + url.search + url.hash);
      }
    } catch {
      /* ignore */
    }
  };

  const closeAnon06 = (restoreTab = true) => {
    setAnon06Screen(null);
    if (tabBeforeAnon06Ref.current) {
      if (restoreTab) setActiveTab(tabBeforeAnon06Ref.current);
      tabBeforeAnon06Ref.current = null;
    }
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has('anon')) {
        url.searchParams.delete('anon');
        window.history.replaceState({}, '', url.pathname + url.search + url.hash);
      }
    } catch {
      /* ignore */
    }
  };

  const handleSelectPrimaryTab = (tab: PrimaryTab) => {
    setChatSettingsEntry(null);
    setNotificationChatEntry(null);
    setAdminPanelOpen(false);
    if (staffScreen) {
      tabBeforeStaffRef.current = null;
      closeStaff(false);
    }
    if (admin19Screen) {
      tabBeforeAdmin19Ref.current = null;
      closeAdmin19(false);
    }
    if (state18Screen) {
      tabBeforeState18Ref.current = null;
      closeState18(false);
    }
    if (settings17Screen) closeSettings17();
    if (notifs16Screen) {
      tabBeforeNotifs16Ref.current = null;
      closeNotifs16(false);
    }
    if (profile15Screen) {
      tabBeforeProfile15Ref.current = null;
      closeProfile15(false);
    }
    if (market14Screen) {
      tabBeforeMarket14Ref.current = null;
      closeMarket14(false);
    }
    if (anon06Screen) {
      tabBeforeAnon06Ref.current = null;
      closeAnon06(false);
    }
    clearDeepLinkQuery();
    if (activeTab === tab) {
      window.scrollTo({ top: 0, behavior: shouldReduceMotion() ? 'auto' : 'smooth' });
      return;
    }
    setActiveTab(tab);
  };

  const openProfile = () => {
    if (staffScreen) closeStaff();
    if (admin19Screen) closeAdmin19();
    if (state18Screen) closeState18();
    if (settings17Screen) closeSettings17();
    if (notifs16Screen) closeNotifs16();
    if (profile15Screen) closeProfile15();
    if (market14Screen) closeMarket14();
    if (anon06Screen) closeAnon06();
    const owner = owningPrimaryTab(activeTab);
    if (owner) setProfileReturnTab(owner);
    setAdminPanelOpen(false);
    setActiveTab('profile');
  };

  const openChat = (chatId: string) => {
    setAdminPanelOpen(false);
    setActiveChatId(chatId);
    setActiveTab('chats');
  };

  const openNoticeBoard = (
    noticeId: string | null = null,
    scope?: 'all' | 'global' | 'department' | 'level' | 'faculty'
  ) => {
    setNoticeReturnTab(activeTab === 'notifications' || activeTab === 'search' || activeTab === 'pulse' || activeTab === 'settings' ? activeTab : 'campus');
    setFocusedNoticeId(noticeId);
    // A board open is read-only: never replay an earlier Create -> Notice nonce.
    setNoticeComposeNonce(0);
    if (scope) setAnnouncementFilterPreset({ scope, nonce: nextNonce() });
    setActiveTab('announcements');
  };

  const openCampusPush = (
    section: 'timetable' | 'calendar' | 'materials' | 'gpa' | 'partners' = 'timetable',
    options: { compose?: boolean; category?: ResourceCategory; from?: 'campus' | 'explore' } = {}
  ) => {
    haptic('light');
    setAdminPanelOpen(false);
    setPushReturnTab(options.from ?? 'campus');
    // Pushes mount fresh (key={activeTab}) with lastComposeNonceRef = 0: always
    // clear one-shot compose intents unless THIS navigation requested compose,
    // so Timetable's + never re-opens the sheet when Calendar mounts next.
    if (section === 'materials') {
      setAcademicsRequest(
        options.compose
          ? {
              section: 'materials',
              compose: true,
              category: options.category,
              nonce: nextNonce(),
            }
          : null,
      );
      setActiveTab('library');
      return;
    }
    setScheduleComposeNonce(
      options.compose && (section === 'timetable' || section === 'calendar') ? nextNonce() : 0,
    );
    setActiveTab(section);
  };

  /** Screen 383 — My attendance. `courseCode` expands that course on open. */
  const openAttendance = (courseCode?: string | null) => {
    haptic('light');
    setAdminPanelOpen(false);
    setAttendanceFocusCourse(courseCode ? courseCode.trim().toUpperCase() : null);
    setPushReturnTab('campus');
    setActiveTab('attendance');
  };

  const openFocusRoom = () => {
    setCreateOpen(false);
    setFocusRoomOpen(true);
  };

  const handleCreatePick = (action: CreateAction) => {
    switch (action) {
      case 'post':
        openGistComposer('named', false);
        break;
      case 'whisper':
        openGistComposer('anonymous', false);
        break;
      case 'poll':
        openGistComposer('named', true);
        break;
      case 'moment':
        setMomentAddNonce(nextNonce());
        setActiveTab('pulse');
        break;
      case 'group':
        setCreateOpen(false);
        setActiveChatId(null);
        setActiveTab('new-group');
        break;
      case 'chat':
        setActiveChatId(null);
        setChatComposeIntent({ kind: action, nonce: nextNonce() });
        setActiveTab('chats');
        break;
      case 'radar':
        setChatComposeIntent({ kind: 'radar', nonce: nextNonce() });
        setActiveTab('chats');
        break;
      case 'ask-class': {
        const target =
          chatsForList.find(
            (c) => c.type === 'department' && Boolean(currentUser.department.trim()) && c.department === currentUser.department && (!c.level || c.level === currentUser.level)
          );
        if (target) openChat(target.id);
        else setActiveTab('explore');
        break;
      }
      case 'upload':
        openCampusPush('materials', { compose: true, category: 'Past Questions' });
        break;
      case 'material':
        openCampusPush('materials', { compose: true, category: 'Lecture Notes' });
        break;
      case 'event':
        openCampusPush('timetable', { compose: true });
        break;
      case 'sell':
        setExploreSegment('market');
        setActiveTab('explore');
        break;
      case 'ride':
        setExploreSegment('rides');
        setActiveTab('explore');
        break;
      case 'notice':
        setFocusedNoticeId(null);
        setNoticeComposeNonce(nextNonce());
        setActiveTab('announcements');
        break;
    }
  };

  const todayLine = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  const adminTitle =
    permissions.canAccessVerificationQueue && !permissions.canAccessAdminPanel
      ? 'Verification panel'
      : isFounder
        ? 'Founder workspace'
        : 'Verification & Admin';

  const streakControl = (
    <button
      type="button"
      onClick={openFocusRoom}
      className="gx-press inline-flex h-11 shrink-0 items-center gap-1 rounded-full px-2.5 text-[15px] font-semibold tabular-nums text-ink transition-colors hover:bg-fill"
      aria-label={`Focus streak: ${engagement.streak.current} ${
        engagement.streak.current === 1 ? 'day' : 'days'
      }. Open Focus room`}
    >
      <Flame className="h-[22px] w-[22px]" strokeWidth={2.4} aria-hidden="true" />
    </button>
  );

  const showPrimary = (tab: PrimaryTab) => visitedTabs.has(tab) || activeTab === tab;
  const viewPadding = 'mx-auto w-full max-w-[720px] px-4 pb-44 min-[1000px]:pb-12';
  /* Campus grows on a wide screen: the hero is the page's one big object, so it
     needs width to read as a card and not as a phone column. Other tabs keep
     the 720px reading measure. */
  const campusViewPadding =
    'mx-auto w-full max-w-[720px] px-4 pb-44 min-[1000px]:pb-12 xl:max-w-[1040px] xl:px-6';
  const stageTab: PrimaryTab | null = adminOpen
    ? null
    : (activePrimaryTab ?? profileReturnTab);


  const retryWorkspace = () => {
    setWorkspaceError(null);
    workspaceHandleRef.current?.retryAll();
  };

  // After a mute change the server-side visibility rule changes, so the
  // loaded Pulse posts are stale until the feed is read again. The mute
  // screens call this once their write has been confirmed.
  const refreshConfessionsAfterMute = () => {
    workspaceHandleRef.current?.retryAll();
  };


  const pushedRoutes: PushedRoutesProps = {
    activeTab: activeTab,
    currentUser: currentUser,
    isFounder: isFounder,
    isOnline: isOnline,
    theme: theme,
    themePreference: themePreference,
    onSelectTheme: handleSelectTheme,
    onToggleTheme: handleToggleTheme,
    pagination: {
      state: paginationState,
      loadingKey: loadingMoreKey,
      onLoadMore: (key) => void handleLoadMore(key),
    },
    departments: effectiveDepartments,
    myAnnouncements: myAnnouncements,
    announcementFilterPreset: announcementFilterPreset,
    focusedNoticeId: focusedNoticeId,
    noticeComposeNonce: noticeComposeNonce,
    calendarEvents: mergedCalendarEvents,
    scheduleComposeNonce: scheduleComposeNonce,
    allChats: chats,
    onToggleRsvp: handleToggleEventRsvp,
    academicsRequest: academicsRequest,
    gpaAddNonce: gpaAddNonce,
    engagementData: {
      streak: engagement.streak,
      points: engagement.points,
      badges: engagement.badges,
    },
    leaderboard: leaderboard,
    chats: chatsForView,
    confessions: confessions,
    approvedUsers: approvedUsers,
    resources: resources,
    starredMessages: starredMessages,
    pendingUsers: pendingUsers,
    approvedUsersLoading: !approvedUsersHydrated && !workspaceError,
    pendingUsersLoading: !pendingUsersHydrated && !workspaceError,
    workspaceError: workspaceError,
    calendarError:
      workspaceErrorScope === null || workspaceErrorScope === 'calendar'
        ? workspaceError
        : null,
    canPublishNotice: canPublishNotice,
    canReview: hasAdminTab,
    onOpenRoleTools: staffAccess
      ? () => {
          setAdminPanelOpen(false);
          if (tabBeforeStaffRef.current === null) tabBeforeStaffRef.current = activeTab;
          setStaffScreen('role-tools');
        }
      : undefined,
    onOpenProfile15: openProfile15,
    canAccessAdmin: permissions.canAccessAdminPanel || isFounder,
    activePostId: activePostId,
    activePerson,
    postReplyCounts: postReplyCounts,
    presenceNowMs: presenceNowMs,
    onlineUserIds: onlineUserIds,
    onProfileUpdated: refreshOwnProfile,
    onMutesChanged: refreshConfessionsAfterMute,
    onNavigate: (tab) => {
      setChatSettingsEntry(null);
      if (tab === 'settings/saved') setSavedReturnTab(activeTab === 'profile' ? 'profile' : 'settings');
      haptic('light');
      setActiveTab(tab);
    },
    onShellBack: () => applyShellPatch(shellBackPatch),
    onOpenPost: (postId) => openPost(postId, activeTab === 'settings/saved' ? 'settings/saved' : activeTab === 'profile' ? 'profile' : activeTab === 'person' ? 'person' : 'pulse'),
    searchQuery: searchDraft.uid === uid ? searchDraft.query : '',
    onSearchQueryChange: (query) => setSearchDraft({uid:uid ?? '',query}),
    onOpenSearchPost: (postId) => openPost(postId, 'search'),
    onReplyCountChange: (postId, count) =>
      setPostReplyCounts((prev) =>
        prev[postId] === count ? prev : { ...prev, [postId]: count }
      ),
    onComposePost: () => openGistComposer('named', false),
    onAddMoment: () => handleCreatePick('moment'),
    onOpenStudyPartners: () => openCampusPush('partners'),
    onOpenLibrary: () => openCampusPush('materials'),
    onOpenNotice: (noticeId) => openNoticeBoard(noticeId),
    onComposeNotice: () => handleCreatePick('notice'),
    onOpenAdminPanel: hasAdminTab ? () => setAdminPanelOpen(true) : undefined,
    onStartDm: openChat,
    onOpenPerson: openPerson,
    onGroupCreated: (chatId) => {
      if (groupRouteContextRef.current.uid !== currentUser.uid || groupRouteContextRef.current.activeTab !== 'new-group') return;
      void import('../../services/supabaseService').then(m => m.refreshChatsNow()).catch(() => undefined);
      openChat(chatId);
    },
    onJumpToMessage: (chatId, messageId) => {
      openChat(chatId);
      setJumpToMessage({ chatId, messageId, nonce: nextNonce() });
    },
    onReviewDecided: (uid) => {
      setPendingUsers((prev) => prev.filter((u) => u.uid !== uid));
      workspaceHandleRef.current?.retryAll();
    },
    onRefreshWorkspace: retryWorkspace,
    onOpenLink: handleDeepLink,
    onOpenProfile: openProfile,
    attendanceFocusCourse,
  };


  return (
    <div
      className="app-shell relative min-h-[100dvh] bg-bg text-ink"
      data-tab={activePrimaryTab ?? (adminOpen ? 'profile' : activeTab)}
      data-shell-screen={activeTab === 'profile' && !adminOpen ? 'profile' : undefined}
    >
      <DesktopRail
        activeTab={adminOpen ? null : activePrimaryTab}
        onSelect={handleSelectPrimaryTab}
        onCreate={() => setCreateOpen(true)}
        onOpenProfile={openProfile}
        profileActive={activeTab === 'profile'}
        currentUser={currentUser}
        isFounder={isFounder}
        unreadChats={totalUnreadCount}
        campusAttention={hasUnreadAnnouncements}
        theme={theme}
        onToggleTheme={handleToggleTheme}
      />

      {/* Main Content Area — no z-index here: a stacking context on this column
          would trap in-tree z-50 dialogs below the z-40 floating tab bar. */}
      <div className="relative flex min-h-[100dvh] flex-1 flex-col bg-transparent min-[1000px]:pl-[240px]">
        {adminOpen ? (
          <ScreenHeader
            title={adminTitle}
            variant="compact"
            wide
            user={currentUser}
            onOpenProfile={openProfile}
            hideAvatar
            onOpenLink={handleDeepLink}
            onBack={() => setAdminPanelOpen(false)}
            backLabel="Back to Profile"
          />
        ) : null}
      {/* Constant data-resting in JSX: PushedShellLayer owns it imperatively so
          App re-renders never clobber an in-flight push/pop/edge-swipe. */}
      {/* While the admin workspace replaces the stage, the flex-1 stage would
          otherwise keep a screen's height of empty space above it. */}
      <div
        ref={primaryStageRef}
        className="gx-primary-stage"
        data-resting="false"
        style={adminOpen || staffScreen || admin19Screen || state18Screen || settings17Screen || notifs16Screen || profile15Screen || market14Screen || anon06Screen ? { display: 'none' } : undefined}
      >
        <div
          ref={stageScrollRef}
          className="gx-stage-scroll relative flex w-full flex-1 flex-col"
          style={{
            transform: pullToRefresh.distance > 0
              ? `translateY(${Math.min(pullToRefresh.distance * 0.35, 56)}px)`
              : 'translateY(0)',
            transition: pullToRefresh.distance > 0 && !pullToRefresh.refreshing
              ? 'none'
              : 'transform 560ms var(--spring)',
          }}
          {...pullToRefresh.bind}
        >
          {stageTab ? (
            <>
              {stageTab === 'pulse' ? (
          <ScreenHeader
            title="GSU Connect"
            variant="brand"
            user={currentUser}
            onOpenProfile={openProfile}
            showBell
            onOpenNotifications={openNotifications}
            onOpenLink={handleDeepLink}
            contextual={
              <button
                type="button"
                onClick={openSearch}
                aria-label="Search people and campus"
                className="gx-press hit-44 grid h-[34px] w-[34px] shrink-0 place-items-center rounded-full bg-fill text-ink transition-colors hover:bg-fill-2"
              >
                <Search className="h-[17px] w-[17px]" strokeWidth={2.2} aria-hidden="true" />
              </button>
            }
          />
        ) : stageTab === 'chats' && !inChatThread ? (
          <ScreenHeader
            title="Chats"
            user={currentUser}
            onOpenProfile={openProfile}
            showBell
            onOpenNotifications={openNotifications}
            onOpenLink={handleDeepLink}
            contextual={
              <button
                type="button"
                onClick={() => {
                  haptic('light');
                  setChatComposeIntent({ kind: 'chat', nonce: nextNonce() });
                }}
                aria-label="New chat"
                className="gx-press grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink transition-colors hover:bg-fill"
              >
                <SquarePen className="h-[22px] w-[22px]" strokeWidth={2.4} aria-hidden="true" />
              </button>
            }
          />
        ) : stageTab === 'campus' ? (
          <ScreenHeader
            title="Campus"
            eyebrow={todayLine}
            subtitle={
              currentUser.department ? (
                <span className="block break-words leading-snug">
                  {currentUser.department}
                  <span className="text-ink-3">
                    {' · '}
                    {formatCompactLevelLabel(currentUser.level, currentUser.is_alumni)}
                  </span>
                </span>
              ) : (
                'Your classes, notices and study tools'
              )
            }
            user={currentUser}
            onOpenProfile={openProfile}
            showBell
            onOpenNotifications={openNotifications}
            onOpenLink={handleDeepLink}
            contextual={streakControl}
          />
        ) : stageTab === 'explore' ? (
          <ScreenHeader
            title="Explore"
            user={currentUser}
            onOpenProfile={openProfile}
            showBell
            onOpenNotifications={openNotifications}
            onOpenLink={handleDeepLink}
            contextual={exploreSegment === 'people' ? (
              <button
                type="button"
                onClick={() => {
                  haptic('light');
                  setExploreFiltersOpen((v) => !v);
                }}
                aria-label="Faculty and role filters"
                aria-expanded={exploreFiltersOpen}
                className={`gx-press relative grid h-11 w-11 shrink-0 place-items-center rounded-full transition-colors hover:bg-fill ${
                  exploreFiltersOpen || exploreFiltersActive ? 'text-brand' : 'text-ink'
                }`}
              >
                <SlidersHorizontal className="h-[22px] w-[22px]" strokeWidth={2.4} aria-hidden="true" />
                {exploreFiltersActive && (
                  <span className="absolute right-[7px] top-[7px] h-2 w-2 rounded-full bg-brand" />
                )}
              </button>
            ) : null}
          />
              ) : null}
            </>
          ) : null}



        {focusMode.active ? (
          <React.Suspense
            fallback={
              <div
                role="status"
                aria-busy="true"
                aria-label="Loading focus mode…"
                className="mx-auto flex h-11 w-full max-w-6xl items-center gap-2 px-4 pt-2 sm:px-6 lg:px-8"
              >
                <div className="h-4 w-28 gx-shimmer rounded-full bg-fill" />
              </div>
            }
          >
            <LazyFocusModeBar
              active
              sessionTitle={focusMode.session?.title ?? null}
              endsAtLabel={focusMode.endsAtLabel}
              simulating={focusMode.simulating}
              canSimulate={isAdminUser(currentUser) || isFounder}
              onToggleSimulation={focusMode.toggleSimulation}
              onOpenFocusRoom={openFocusRoom}
            />
          </React.Suspense>
        ) : null}

        {updateReady && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-center gap-2 border-b border-line bg-brand-soft px-4 py-1.5 text-[13px] font-medium text-brand-ink"
          >
            <span>A new version of GSU Connect is ready.</span>
            <button
              type="button"
              onClick={reloadForUpdate}
              className="min-h-[44px] rounded-full bg-brand px-4 text-[13px] font-bold text-on-brand"
            >
              Reload
            </button>
            <button
              type="button"
              onClick={dismissUpdate}
              className="min-h-[44px] rounded-full px-3 text-[13px] font-semibold text-brand-ink underline"
            >
              Later
            </button>
          </div>
        )}

        {accountStatus?.status === 'verify_pending' && (() => {
          const deadlineMs = accountStatus.verify_deadline
            ? Date.parse(accountStatus.verify_deadline)
            : NaN;
          const hasDeadline = Number.isFinite(deadlineMs);
          const pastDeadline = hasDeadline && deadlineMs <= Date.now();
          const daysRemaining = hasDeadline
            ? Math.max(0, Math.ceil((deadlineMs - Date.now()) / 86_400_000))
            : null;
          return (
            <div
              role="status"
              className="flex flex-col gap-2 border-b border-gold/30 bg-gold-soft px-4 py-2.5 text-[13px] text-gold-ink sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 items-start gap-2 sm:items-center">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 sm:mt-0" aria-hidden="true" />
                <div className="min-w-0 space-y-0.5">
                  <p className="font-semibold leading-snug">
                    {pastDeadline || daysRemaining === null
                      ? 'Your verification deadline has passed. Verify now to keep access.'
                      : `Your Alumni account needs verification. Verify within ${daysRemaining} ${
                          daysRemaining === 1 ? 'day' : 'days'
                        } to keep access.`}
                  </p>
                  {verifyAlumniError && (
                    <p className="text-[12px] font-medium text-coral-ink">{verifyAlumniError}</p>
                  )}
                </div>
              </div>
              <button
                type="button"
                disabled={verifyingAlumni}
                onClick={handleVerifyAlumni}
                className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 self-start rounded-full bg-brand px-4 text-[13px] font-semibold text-on-brand disabled:opacity-60 sm:self-center"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>{verifyingAlumni ? 'Verifying…' : 'Verify my account'}</span>
              </button>
            </div>
          );
        })()}

        {radarToast && (
          <div
            role="status"
            className="flex items-center justify-between gap-3 border-b border-coral/25 bg-coral-soft px-4 py-2 text-[13px] text-ink"
          >
            <div className="flex min-w-0 items-center gap-2">
              <Radio className="h-4 w-4 shrink-0 gx-pulse-dot text-coral-ink" aria-hidden="true" />
              <p className="truncate">
                <span className="font-bold text-coral-ink">
                  {radarToast.chatName} · {radarToast.statusLabel}:
                </span>{' '}
                <span>{radarToast.detail}</span>
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  const targetChatId = radarToast.chatId;
                  setRadarToast(null);
                  openChat(targetChatId);
                }}
                className="min-h-[44px] rounded-full bg-ink px-4 text-[13px] font-bold text-bg"
              >
                Open
              </button>
              <button
                type="button"
                onClick={() => setRadarToast(null)}
                aria-label="Dismiss class radar alert"
                className="grid h-11 w-11 place-items-center rounded-full text-ink-2"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* Offline, the pill already says so; a second notice would push the screen down. */}
        {isOnline && workspaceError && (activeTab !== 'explore' || workspaceErrorScope === null || workspaceErrorScope === 'members' || workspaceErrorScope === 'chats') && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 border-b border-coral/25 bg-coral-soft px-4 py-2 text-[13px] font-medium text-coral-ink"
          >
            <span className="min-w-0 flex-1">{workspaceError}</span>
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setWorkspaceError(null);
                  workspaceHandleRef.current?.retryAll();
                }}
                className="min-h-[44px] rounded-full bg-ink px-4 text-[13px] font-bold text-bg"
              >
                Retry
              </button>
              <button
                type="button"
                onClick={() => setWorkspaceError(null)}
                aria-label="Dismiss workspace error"
                className="grid h-11 w-11 place-items-center rounded-full"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* Recovery nudge: an in-flow banner above the workspace, never an overlay. */}
        {recoveryPromptAllowed && (
          <div className="mx-auto w-full max-w-[720px] px-4 pt-3 sm:px-6 [&:empty]:hidden">
            <React.Suspense fallback={null}>
              <LazyRecoveryEmailPrompt />
            </React.Suspense>
          </div>
        )}

          {/* The dock is hidden inside a conversation, so its clearance goes too.
              The thread is exactly one screen tall: any padding under it makes
              the page itself scroll, and opening a chat then pushes the
              thread header off the top. */}
          <main className={inChatThread ? 'flex w-full flex-1 flex-col bg-transparent' : 'gx-dock-clear flex w-full flex-1 flex-col bg-transparent'}>
          {currentUser.accountType === 'staff' && !inChatThread && (
            <div className={viewPadding}>
              <React.Suspense fallback={<ShellSkeleton label="Loading verification requests…" rows={3} />}>
                <LazyStaffVouchInbox key={currentUser.uid} />
              </React.Suspense>
            </div>
          )}

          {/* Primary tabs stay mounted once visited, so search, filters, open
              conversations and per-tab scroll positions survive tab switches. */}
          {showPrimary('pulse') && (
            <section
              aria-label="Pulse"
              hidden={stageTab !== 'pulse'}
              className={viewPadding}
            >
              <React.Suspense fallback={<ShellSkeleton label="Loading Pulse…" />}>
                <LazyPulseView
                  refreshIndicator={<PullToRefreshIndicator
                    distance={pullToRefresh.distance}
                    armed={pullToRefresh.armed}
                    refreshing={pullToRefresh.refreshing}
                    tilt={pullToRefresh.tilt}
                  />}
                  currentUser={currentUser}
                  // The resolved list, so a direct chat reaches the share
                  // sheet's 'send to' rail with the peer's name rather than
                  // the stored 'GSU Chat' placeholder.
                  chats={chatsForView}
                  announcements={myAnnouncements}
                  calendarEvents={mergedCalendarEvents}
                  confessions={confessions}
                  confessionsLoading={!confessionsHydrated && !confessionsError}
                  confessionsError={confessionsError}
                  onRetryConfessions={retryWorkspace}
                  onPostUpvoteChange={(postId, upvoted, upvoteCount) =>
                    setConfessions((prev) =>
                      prev.map((post) =>
                        post.id === postId ? { ...post, upvotedByMe: upvoted, upvoteCount } : post
                      )
                    )
                  }
                  approvedUsers={approvedUsers}
                  isFounder={isFounder}
                  hasMoreConfessions={paginationState.hasMoreConfessions}
                  loadingMoreConfessions={loadingMoreKey === 'hasMoreConfessions'}
                  onLoadMoreConfessions={() => handleLoadMore('hasMoreConfessions')}
                  composeIntent={gistComposeIntent}
                  momentAddNonce={momentAddNonce}
                  replyCounts={postReplyCounts}
                  onReplyCountsChange={setPostReplyCounts}
                  onOpenChat={openChat}
                  onOpenPost={(postId) => openPost(postId, 'pulse')}
                  onToggleRsvp={handleToggleEventRsvp}
                  onOpenNotice={(noticeId) => openNoticeBoard(noticeId)}
                  onOpenNoticeBoard={() => openNoticeBoard(null)}
                  onOpenCalendar={() => openCampusPush('calendar')}
                  onOpenAttendance={(courseCode) => openAttendance(courseCode)}
                  onExplore={() => handleSelectPrimaryTab('explore')}
                  onOpenOwnProfile={openProfile}
                />
              </React.Suspense>
            </section>
          )}

          {showPrimary('chats') && (
            <section
              aria-label="Chats"
              hidden={stageTab !== 'chats'}
              className={
                activeChatId
                  ? 'w-full flex-1 xl:px-6 xl:py-4'
                  : 'mx-auto w-full max-w-[720px] px-4 pb-44 min-[1000px]:pb-12 xl:max-w-6xl xl:px-6'
              }
            >
              <React.Suspense fallback={<ShellSkeleton label="Loading chats…" rows={8} />}>
                <LazyChatsView
                  currentUser={currentUser}
                  onInfoPageChange={handleChatInfoPageChange}
                  chats={chatsForView}
                  groupsReady={chatsHydrated || Boolean(workspaceError)}
                  error={workspaceError}
                  onRetry={retryWorkspace}
                  unreadCounts={unreadCounts}
                  approvedUsers={approvedUsers}
                  onlineUserIds={onlineUserIds}
                  departments={effectiveDepartments}
                  calendarEvents={mergedCalendarEvents}
                  onOpenSearch={openSearch}
                  onStartVoiceCall={voiceCallsOn ? startVoiceCall : undefined}
                  onOpenChatSettings={(page) => {
                    if (!activeChatId) return;
                    setChatSettingsEntry({uid: currentUser.uid, chatId: activeChatId, page});
                    setActiveTab(page);
                  }}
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
                  chatBackLabel={notificationChatEntry?.uid === currentUser.uid && notificationChatEntry.chatId === activeChatId ? 'Back to notifications' : 'Back to chats'}
                  nowMs={presenceNowMs}
                  onSelectChat={(id) => {
                    if (!id && notificationChatEntry?.uid === currentUser.uid && notificationChatEntry.chatId === activeChatId) setActiveTab('notifications');
                    setNotificationChatEntry(null); setActiveChatId(id); if (!id) clearDeepLinkQuery();
                  }}
                  onBrowsePeople={() =>
                    setChatComposeIntent({ kind: 'chat', nonce: nextNonce() })
                  }
                  onOpenAnnouncements={(scope) => openNoticeBoard(null, scope)}
                  composeIntent={chatComposeIntent}
                  onOpenProfile={openProfile}
                  onOpenPerson={openPerson}
                  onExplore={() => handleSelectPrimaryTab('explore')}
                  hideListHeader={!inChatThread}
                  onOpenCreateGroup={() => { setActiveChatId(null); setActiveTab('new-group'); }}
                  contactsLoading={!approvedUsersHydrated && !workspaceError}
                  isActive={activeTab === 'chats'}
                />
              </React.Suspense>
            </section>
          )}

          {showPrimary('campus') && (
            <section
              aria-label="Campus"
              hidden={stageTab !== 'campus'}
              className={campusViewPadding}
            >
              <React.Suspense fallback={<ShellSkeleton label="Loading Campus…" />}>
                <LazyCampusView
                  currentUser={currentUser}
                  calendarEvents={mergedCalendarEvents}
                  loading={!approvedUsersHydrated && !workspaceError}
                  error={workspaceError}
                  onRetry={retryWorkspace}
                  announcements={myAnnouncements}
                  unreadNotices={
                    noticeCounts.global +
                    noticeCounts.faculty +
                    noticeCounts.department +
                    noticeCounts.level
                  }
                  approvedUsers={approvedUsers}
                  chats={chatsForView}
                  onlineUserIds={onlineUserIds}
                  resourceCount={resources.length}
                  onOpenNotices={() => openNoticeBoard(null)}
                  onOpenAcademics={(section) =>
                    openCampusPush(section === 'materials' ? 'materials' : (section ?? 'timetable'))
                  }
                  onOpenCalendar={() => openCampusPush('calendar')}
                  onOpenAttendance={() => openAttendance()}
                  onToggleRsvp={handleToggleEventRsvp}
                  onBrowsePeople={() => handleSelectPrimaryTab('explore')}
                  onOpenChat={openChat}
                  onOpenFocusRoom={openFocusRoom}
                  streakDays={engagement.streak.current}
                  hideHeader
                />
              </React.Suspense>
            </section>
          )}

          {showPrimary('explore') && (
            <section
              aria-label="Explore"
              hidden={stageTab !== 'explore'}
              className={viewPadding}
            >
              <React.Suspense fallback={<ShellSkeleton label="Loading Explore…" />}>
                <LazyExploreView
                  currentUser={currentUser}
                  approvedUsers={approvedUsers}
                  loading={!approvedUsersHydrated && !workspaceError}
                  error={workspaceError}
                  onRetry={retryWorkspace}
                  chats={chatsForView}
                  nowMs={presenceNowMs}
                  onlineUserIds={onlineUserIds}
                  hasMore={paginationState.hasMoreApprovedUsers}
                  loadingMore={loadingMoreKey === 'hasMoreApprovedUsers'}
                  onLoadMore={() => handleLoadMore('hasMoreApprovedUsers')}
                  onStartDm={openChat}
                  filtersOpen={exploreFiltersOpen}
                  onFiltersOpenChange={setExploreFiltersOpen}
                  onActiveFiltersChange={handleExploreActiveFilters}
                  onOpenSearch={openSearch}
                  onStartVoiceCall={voiceCallsOn ? startVoiceCall : undefined}
                  segment={exploreSegment}
                  onSegmentChange={setExploreSegment}
                  onOpenStudyPartners={() => openCampusPush('partners', { from: 'explore' })}
                />
              </React.Suspense>
            </section>
          )}

          </main>
        </div>
      </div>

      <React.Suspense fallback={<ShellSkeleton label="Loading…" rows={6} />}>
        <LazyPushedShellLayer
          activeTab={activeTab}
          adminOpen={adminOpen || Boolean(staffScreen) || Boolean(admin19Screen) || Boolean(state18Screen) || Boolean(settings17Screen) || Boolean(notifs16Screen) || Boolean(profile15Screen) || Boolean(market14Screen) || Boolean(anon06Screen)}
          routes={pushedRoutes}
          currentUser={currentUser}
          onOpenProfile={openProfile}
          onOpenLink={handleDeepLink}
          onShellBack={() => applyShellPatch(shellBackPatch)}
          onNavigateTab={(tab) => setActiveTab(tab)}
          onAddSchedule={() => setScheduleComposeNonce(nextNonce())}
          onOpenFocusRoom={openFocusRoom}
          onShareMaterials={() =>
            setAcademicsRequest({ section: 'materials', compose: true, nonce: nextNonce() })
          }
          onAddCourse={() => setGpaAddNonce(nextNonce())}
          pendingCount={pendingUsers.length}
          noticeReturnTab={noticeReturnTab}
          postReturnTab={postReturnTab}
          savedReturnTab={savedReturnTab}
          pushReturnTab={pushReturnTab}
          profileReturnTab={profileReturnTab}
          personReturnTab={personReturnTab}
          chatSettingsReturn={chatSettingsOwned}
          stageRef={primaryStageRef}
          getStageScroll={() => {
            const back = shellBackPatch?.activeTab;
            const target =
              back && (PRIMARY_TABS as readonly AppTab[]).includes(back)
                ? (back as PrimaryTab)
                : (stageTab ?? HOME_TAB);
            return scrollPositionsRef.current[target] ?? 0;
          }}
        />
      </React.Suspense>

      {staffScreen && (
        <React.Suspense fallback={<ShellSkeleton label="Loading role tools…" rows={4} />}>
          <LazyStaffView
            screen={staffScreen}
            currentUser={{ ...currentUser, grants: grantRoles }}
            onNavigate={setStaffScreen}
            onClose={closeStaff}
            staffAccess={staffAccess}
            staffRoles={[String(currentUser.role ?? ''), ...(currentUser.grants ?? []), ...grantRoles]}
            onOpenAdminPanel={
              hasAdminTab
                ? () => {
                    closeStaff();
                    setAdminPanelOpen(true);
                  }
                : undefined
            }
            onOpenExternal={() => false}
          />
        </React.Suspense>
      )}

      {admin19Screen && (
        <React.Suspense fallback={<ShellSkeleton label="Loading admin console…" rows={5} />}>
          <LazyAdminChapterView
            screen={admin19Screen}
            currentUser={{ ...currentUser, grants: grantRoles }}
            onNavigate={setAdmin19Screen}
            onClose={closeAdmin19}
            roles={[String(currentUser.role ?? ''), ...(currentUser.grants ?? []), ...grantRoles]}
            onOpenExternal={() => false}
          />
        </React.Suspense>
      )}

      {state18Screen && (
        <React.Suspense fallback={<ShellSkeleton label="Loading system state…" rows={5} />}>
          <LazyStatesChapterView
            screen={state18Screen}
            currentUser={{ ...currentUser, grants: grantRoles }}
            onNavigate={setState18Screen}
            onClose={closeState18}
            roles={[String(currentUser.role ?? ''), ...(currentUser.grants ?? []), ...grantRoles]}
            onOpenExternal={() => false}
          />
        </React.Suspense>
      )}

      {settings17Screen && (
        <React.Suspense fallback={<ShellSkeleton label="Loading settings…" rows={5} />}>
          <LazySettings17ChapterView
            screen={settings17Screen}
            currentUser={{ ...currentUser, grants: grantRoles }}
            onNavigate={setSettings17Screen}
            onClose={closeSettings17}
            roles={[String(currentUser.role ?? ''), ...(currentUser.grants ?? []), ...grantRoles]}
            onOpenExternal={() => false}
          />
        </React.Suspense>
      )}

      {notifs16Screen && (
        <React.Suspense fallback={<ShellSkeleton label="Loading notifications…" rows={5} />}>
          <LazyNotifs16ChapterView
            screen={notifs16Screen}
            currentUser={{ ...currentUser, grants: grantRoles }}
            onNavigate={setNotifs16Screen}
            onClose={closeNotifs16}
            roles={[String(currentUser.role ?? ''), ...(currentUser.grants ?? []), ...grantRoles]}
            onOpenExternal={() => false}
          />
        </React.Suspense>
      )}

      {profile15Screen && (
        <React.Suspense fallback={<ShellSkeleton label="Loading profile…" rows={5} />}>
          <LazyProfile15ChapterView
            screen={profile15Screen}
            currentUser={{ ...currentUser, grants: grantRoles }}
            onNavigate={setProfile15Screen}
            onClose={closeProfile15}
            roles={[String(currentUser.role ?? ''), ...(currentUser.grants ?? []), ...grantRoles]}
            onOpenExternal={() => false}
          />
        </React.Suspense>
      )}

      {market14Screen && (
        <React.Suspense fallback={<ShellSkeleton label="Loading market…" rows={5} />}>
          <LazyMarket14ChapterView
            screen={market14Screen}
            currentUser={{ ...currentUser, grants: grantRoles }}
            onNavigate={setMarket14Screen}
            onClose={closeMarket14}
            roles={[String(currentUser.role ?? ''), ...(currentUser.grants ?? []), ...grantRoles]}
            onOpenExternal={() => false}
          />
        </React.Suspense>
      )}

      {anon06Screen && (
        <React.Suspense fallback={<ShellSkeleton label="Loading anonymous…" rows={5} />}>
          <LazyAnon06ChapterView
            screen={anon06Screen}
            currentUser={{ ...currentUser, grants: grantRoles }}
            confessions={confessions}
            onNavigate={setAnon06Screen}
            onClose={closeAnon06}
            onOpenNotifications={() => { closeAnon06(); openNotifications(); }}
            roles={[String(currentUser.role ?? ''), ...(currentUser.grants ?? []), ...grantRoles]}
          />
        </React.Suspense>
      )}

      {adminOpen && (
        <main className="mx-auto w-full max-w-[88rem] flex-1 px-4 pb-10 pt-2 sm:px-6 lg:px-8">
              <React.Suspense fallback={<ShellSkeleton label="Loading admin workspace…" />}>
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
                    setExternalChatIds((prev) =>
                      prev.includes(chatId) ? prev : [...prev, chatId]
                    );
                    setAdminPanelOpen(false);
                    openChat(chatId);
                  }}
                />
              </React.Suspense>
        </main>
      )}

      </div>

      {/* Design p.84 draws the offline sentence INSIDE the feed, and Home now renders it
          there. The system pill therefore stands down on Home rather than announcing the
          same state twice on one screen — every other tab keeps it, because for those the
          pill is the only offline signal the app has. */}
      {!isOnline && activePrimaryTab !== 'pulse' && <OfflinePill />}

      <TabBar
        activeTab={activePrimaryTab}
        onSelect={handleSelectPrimaryTab}
        onCreate={() => setCreateOpen(true)}
        onQuickAction={(action) => {
          if (action === 'search') {
            openSearch();
          } else if (action === 'checkin') {
            setActiveTab('campus');
            window.dispatchEvent(new Event('gsu:open-checkin'));
          } else if (action === 'timetable') {
            openCampusPush('timetable');
          } else if (action === 'notices') {
            openNoticeBoard(null);
          } else if (action === 'partners') {
            openCampusPush('partners', { from: 'explore' });
          } else {
            handleCreatePick(action);
          }
        }}
        unreadChats={totalUnreadCount}
        campusAttention={hasUnreadAnnouncements}
        hidden={hideMobileTabBar}
        minimisable={rootTabPane && !anon06Screen}
      />

      {createMounted && (
        <React.Suspense
          fallback={
            <div
              role="status"
              aria-busy="true"
              aria-label="Loading create options…"
              aria-hidden="true"
              className="fixed inset-x-0 bottom-0 z-40 rounded-t-3xl border-t border-line bg-surface px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-3"
            >
              <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-fill" />
              <div className="grid grid-cols-2 gap-2.5">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="h-24 gx-shimmer rounded-[22px] bg-fill" />
                ))}
              </div>
            </div>
          }
        >
          <LazyCreateSheet
            open={createOpen}
            onClose={() => setCreateOpen(false)}
            canPublishNotice={canPublishNotice}
            canBroadcastRadar={isContentModeratorRole(currentUser.dbRole || currentUser.role)}
            canEditTimetable={permissions.canEditTimetable}
            onPick={handleCreatePick}
          />
        </React.Suspense>
      )}

      {focusRoomOpen && (
        <React.Suspense
          fallback={
            <div
              role="status"
              aria-label="Loading Focus room…"
              aria-busy="true"
              className="fixed inset-0 z-50 grid place-items-center bg-[#061812] text-white"
            >
              <span className="text-[15px] font-semibold text-white/80">Opening Focus room…</span>
            </div>
          }
        >
          <LazyFocusRoomScreen
            userId={currentUser.uid}
            calendarEvents={mergedCalendarEvents}
            activeCourseCode={focusMode.session?.courseCode ?? null}
            streak={engagement.streak}
            onClose={() => setFocusRoomOpen(false)}
          />
        </React.Suspense>
      )}

      {authUser && (
        <React.Suspense fallback={null}>
          <LazyRecoveryEmailConfirm />
        </React.Suspense>
      )}

      {/* One-time push pre-prompt. Lazy so the sheet's copy and icons stay out
          of the first-load bundle; it renders nothing until it has a verdict. */}
      {currentUser && (
        <React.Suspense
          fallback={
            <div
              role="status"
              aria-busy="true"
              aria-label="Loading notification setup…"
              className="fixed inset-0 z-50 grid place-items-center app-shell"
            >
              <p className="text-sm font-semibold text-ink-body dark:text-ink-soft">Loading…</p>
            </div>
          }
        >
          <LazyPushPrepGate signedIn />
        </React.Suspense>
      )}

      {/* Install prompt and the iOS add-to-home-screen hint. Mounted for every
          session, signed in or not, so the beforeinstallprompt listener is in
          place before the browser fires it; the iOS hint itself waits for
          sign-in inside the gate. Only a browser that can install the app ever
          renders anything. */}
      <React.Suspense fallback={null}>
        <LazyPwaInstallGate signedIn={Boolean(currentUser)} />
      </React.Suspense>

      {currentUser && voiceCallsOn ? (
        <React.Suspense fallback={null}>
          <LazyCallsManager
            currentUser={currentUser}
            incomingCalls={incomingCalls}
            startRequest={callRequest}
            onStartHandled={() => setCallRequest(null)}
          />
        </React.Suspense>
      ) : null}
    </div>
  );
}
