import React from 'react';
import type {
  AcademicResource,
  Announcement,
  AppTheme,
  AppUser,
  CalendarEvent,
  CampusConfession,
  ChatThread,
  DepartmentItem,
  ResourceCategory,
  StarredMessage,
} from '../../types';
import type { WorkspacePaginationState } from '../../services/supabaseService';
import type { AppTab } from '../../lib/tabNavigation';
import type { Badge, PointsBreakdown, StreakState } from '../../lib/engagement';
import type { BoardState } from '../../lib/campusEngagement';
import { lazyChunk } from '../../lib/lazyChunk';
import { SkeletonRows } from '../ui/DataState';
import { ProfileView } from '../ProfileView';
import { SettingsView, type SettingsViewProps, type ThemePreference } from '../SettingsView';
import { ReviewView } from '../ReviewView';
import { PersonProfileScreen } from '../PersonProfileScreen';

const LazyAnnouncementsView = lazyChunk(() =>
  import('../AnnouncementsView').then((m) => ({ default: m.AnnouncementsView })),
  'inline'
);
const LazyCalendarView = lazyChunk(() =>
  import('../CalendarView').then((m) => ({ default: m.CalendarView })),
  'inline'
);
const LazyRepositoryView = lazyChunk(() =>
  import('../RepositoryView').then((m) => ({ default: m.RepositoryView })),
  'inline'
);
const LazyGpaCalculatorScreen = lazyChunk(() =>
  import('../GpaCalculatorScreen').then((m) => ({ default: m.GpaCalculatorScreen })),
  'inline'
);
const LazyPeopleView = lazyChunk(() =>
  import('../PeopleView').then((m) => ({ default: m.PeopleView })),
  'inline'
);
const LazyPostScreen = lazyChunk(() =>
  import('../PostScreen').then((m) => ({ default: m.PostScreen })),
  'inline'
);
const LazyCreateGroup = lazyChunk(() =>
  import('../CreateGroupModal').then((m) => ({ default: m.CreateGroupModal })),
  'inline'
);
const LazySearchScreen = lazyChunk(() =>
  import('../SearchScreen').then((m) => ({ default: m.SearchScreen })),
  'inline'
);
const LazyNotificationsScreen = lazyChunk(() =>
  import('../NotificationCentre').then((m) => ({ default: m.NotificationsScreen })),
  'inline'
);
const LazyAttendanceScreen = lazyChunk(() =>
  import('../AttendanceScreen').then((m) => ({ default: m.AttendanceScreen })),
  'inline'
);

function Fallback({ label }: { label: string }) {
  return (
    <SkeletonRows
      label={label}
      rows={4}
      variant={/notices/i.test(label) ? 'feed' : /GPA/i.test(label) ? 'cards' : 'rows'}
      className="pt-[max(72px,env(safe-area-inset-top))] md:pt-6"
    />
  );
}

export interface PushedRoutesProps {
  activeTab: AppTab;
  currentUser: AppUser;
  isFounder: boolean;
  isOnline: boolean;
  theme: AppTheme;
  themePreference: ThemePreference;
  onSelectTheme: (pref: ThemePreference) => void;
  onToggleTheme: () => void;
  pagination: {
    state: WorkspacePaginationState;
    loadingKey: keyof WorkspacePaginationState | null;
    onLoadMore: (key: keyof WorkspacePaginationState) => void;
  };
  departments: DepartmentItem[];
  myAnnouncements: Announcement[];
  announcementFilterPreset: {
    scope: 'all' | 'global' | 'department' | 'level' | 'faculty';
    nonce: number;
  } | null;
  focusedNoticeId: string | null;
  noticeComposeNonce: number;
  calendarEvents: CalendarEvent[];
  scheduleComposeNonce: number;
  allChats: ChatThread[];
  onToggleRsvp: (eventId: string) => Promise<boolean>;
  academicsRequest: {
    section: 'timetable' | 'materials' | 'gpa' | 'partners';
    compose: boolean;
    category?: ResourceCategory;
    nonce: number;
  } | null;
  gpaAddNonce: number;
  engagementData: { streak: StreakState; points: PointsBreakdown; badges: Badge[] };
  leaderboard: BoardState | null;
  chats: ChatThread[];
  confessions: CampusConfession[];
  approvedUsers: AppUser[];
  resources: AcademicResource[];
  starredMessages: StarredMessage[];
  pendingUsers: AppUser[];
  approvedUsersLoading?: boolean;
  pendingUsersLoading?: boolean;
  workspaceError?: string | null;
  calendarError?: string | null;
  canPublishNotice: boolean;
  canReview: boolean;
  canAccessAdmin: boolean;
  activePostId: string | null;
  activePerson: AppUser | null;
  postReplyCounts: Record<string, number>;
  presenceNowMs: number;
  onlineUserIds: Set<string>;
  onProfileUpdated: () => void;
  /** Re-read the feed after a mute change so hidden posts leave at once. */
  onMutesChanged?: () => void;
  onNavigate: (tab: AppTab) => void;
  onAddSchedule?: () => void;
  onOpenFocusRoom?: () => void;
  onShellBack: () => void;
  onOpenPost: (postId: string) => void;
  searchQuery: string;
  onSearchQueryChange: (query: string) => void;
  onOpenSearchPost: (postId: string) => void;
  onReplyCountChange: (postId: string, count: number) => void;
  onComposePost: () => void;
  onAddMoment: () => void;
  onOpenStudyPartners: () => void;
  onOpenLibrary: () => void;
  onOpenNotice: (noticeId: string | null) => void;
  onComposeNotice: () => void;
  onOpenAdminPanel?: () => void;
  /** Opens Chapter 20 role tools for accounts that hold a staff role. */
  onOpenRoleTools?: () => void;
  /** Opens one Chapter 15 Plus screen from Settings or Profile. */
  onOpenProfile15?: (screen: 'plus-sheet' | 'plus-manage') => void;
  onStartDm: (chatId: string) => void;
  onOpenPerson: (uid: string) => void;
  onGroupCreated: (chatId: string) => void;
  frozen?: boolean;
  onJumpToMessage: (chatId: string, messageId: string) => void;
  onReviewDecided: (uid: string) => void;
  onRefreshWorkspace: () => void;
  onOpenLink: (link: string | null) => void;
  onOpenProfile: () => void;
  /** Course the Today card's flame chip opened My attendance for. */
  attendanceFocusCourse?: string | null;
}

/**
 * Every pushed shell screen (Notices, Schedule, Library, GPA, Study partners,
 * Post, Search, Notifications, Profile, Settings & drill-downs, Verification
 * queue). Keeping their JSX out of App.tsx holds the eager shell well under the
 * 200 KiB first-load JavaScript ceiling.
 */
export const PushedRoutes: React.FC<PushedRoutesProps> = (p) => {
  const {
    activeTab,
    currentUser,
    pagination,
    chats,
    confessions,
    approvedUsers,
    resources,
    pendingUsers,
  } = p;
  const more = (key: keyof WorkspacePaginationState) => ({
    hasMore: pagination.state[key],
    loadingMore: pagination.loadingKey === key,
    onLoadMore: () => pagination.onLoadMore(key),
  });

  if (activeTab === 'new-group') return (
    <React.Suspense fallback={<Fallback label="Loading New group…" />}>
      <LazyCreateGroup currentUser={currentUser} departments={p.departments} approvedUsers={approvedUsers} presentation="page" frozen={p.frozen} membersLoading={p.approvedUsersLoading} membersError={p.workspaceError} onRetryMembers={p.onRefreshWorkspace} onClose={p.onShellBack} onCreated={p.onGroupCreated} />
    </React.Suspense>
  );

  if (activeTab === 'announcements') {
    return (
      <React.Suspense fallback={<Fallback label="Loading notices…" />}>
        <LazyAnnouncementsView
          currentUser={currentUser}
          announcements={p.myAnnouncements}
          departments={p.departments}
          initialScopeFilter={p.announcementFilterPreset?.scope}
          scopeFilterNonce={p.announcementFilterPreset?.nonce}
          {...more('hasMoreAnnouncements')}
          isFounder={p.isFounder}
          focusNoticeId={p.focusedNoticeId}
          composeNonce={p.noticeComposeNonce}
          onNavigateTab={(tab) => p.onNavigate(tab)}
          onAddSchedule={p.onAddSchedule}
          onOpenChat={p.onStartDm}
          chats={p.allChats}
        />
      </React.Suspense>
    );
  }

  if (activeTab === 'timetable' || activeTab === 'calendar') {
    return (
      <React.Suspense fallback={<Fallback label="Loading schedule…" />}>
        <LazyCalendarView
          key={activeTab}
          mode={activeTab === 'calendar' ? 'calendar' : 'timetable'}
          currentUser={currentUser}
          events={p.calendarEvents}
          error={p.calendarError ?? null}
          onRetry={p.onRefreshWorkspace}
          departments={p.departments}
          {...more('hasMoreCalendarEvents')}
          composeNonce={p.scheduleComposeNonce}
          chats={p.allChats}
          onOpenChat={p.onStartDm}
          onOpenFocusRoom={p.onOpenFocusRoom}
          onToggleRsvp={p.onToggleRsvp}
        />
      </React.Suspense>
    );
  }

  if (activeTab === 'library' || activeTab === 'academics') {
    return (
      <React.Suspense fallback={<Fallback label="Loading library…" />}>
        <LazyRepositoryView
          currentUser={currentUser}
          resources={resources}
          departments={p.departments}
          {...more('hasMoreResources')}
          isOnline={p.isOnline}
          composeNonce={
            p.academicsRequest?.section === 'materials' && p.academicsRequest.compose
              ? p.academicsRequest.nonce
              : 0
          }
          initialCategory={
            p.academicsRequest?.section === 'materials' ? p.academicsRequest.category : undefined
          }
        />
      </React.Suspense>
    );
  }

  if (activeTab === 'gpa') {
    return (
      <React.Suspense fallback={<Fallback label="Loading GPA calculator…" />}>
        <LazyGpaCalculatorScreen
          userId={currentUser.uid}
          userName={currentUser.fullName}
          onBack={() => p.onNavigate('campus')}
          addCourseNonce={p.gpaAddNonce}
          courseCodes={p.calendarEvents.map((e) => e.courseCode || '').filter(Boolean)}
          hideBackButton
        />
      </React.Suspense>
    );
  }

  if (activeTab === 'partners') {
    return (
      <React.Suspense fallback={<Fallback label="Loading study partners…" />}>
        <LazyPeopleView
          currentUser={currentUser}
          approvedUsers={approvedUsers}
          loading={p.approvedUsersLoading}
          error={p.workspaceError}
          onRetry={p.onRefreshWorkspace}
          chats={chats}
          nowMs={p.presenceNowMs}
          onlineUserIds={p.onlineUserIds}
          {...more('hasMoreApprovedUsers')}
          initialSegment="study"
          variant="partners"
          onStartDm={p.onStartDm}
        />
      </React.Suspense>
    );
  }

  if (activeTab === 'attendance') {
    return (
      <React.Suspense fallback={<Fallback label="Loading attendance…" />}>
        <LazyAttendanceScreen
          currentUser={currentUser}
          focusCourse={p.attendanceFocusCourse ?? null}
        />
      </React.Suspense>
    );
  }

  if (activeTab === 'person' && !p.activePerson) {
    return <Fallback label="Loading member profile…" />;
  }

  if (activeTab === 'person' && p.activePerson) {
    return (
      <PersonProfileScreen
        key={p.activePerson.uid}
        currentUser={currentUser}
        person={p.activePerson}
        posts={confessions}
        nowMs={p.presenceNowMs}
        onOpenPost={p.onOpenPost}
        onOpenChat={p.onStartDm}
        onMutesChanged={p.onMutesChanged}
      />
    );
  }

  if (activeTab === 'post' && p.activePostId) {
    return (
      <React.Suspense fallback={<Fallback label="Loading post…" />}>
        <LazyPostScreen
          currentUser={currentUser}
          postId={p.activePostId}
          initialPost={confessions.find((c) => c.id === p.activePostId) ?? null}
          replyCount={p.postReplyCounts[p.activePostId]}
          onReplyCountChange={p.onReplyCountChange}
          chats={chats}
        />
      </React.Suspense>
    );
  }

  if (activeTab === 'search') {
    return (
      <React.Suspense fallback={<Fallback label="Loading search…" />}>
        <LazySearchScreen
          initialQuery={p.searchQuery}
          onQueryChange={p.onSearchQueryChange}
          currentUser={currentUser}
          approvedUsers={approvedUsers}
          announcements={p.myAnnouncements}
          confessions={confessions}
          resources={resources}
          chats={chats}
          nowMs={p.presenceNowMs}
          onlineUserIds={p.onlineUserIds}
          onBack={p.onShellBack}
          onOpenNotice={(noticeId) => p.onOpenNotice(noticeId)}
          onOpenPost={p.onOpenSearchPost}
          onOpenLibrary={p.onOpenLibrary}
          onStartDm={p.onStartDm}
          onOpenChat={p.onStartDm}
          onOpenPerson={p.onOpenPerson}
        />
      </React.Suspense>
    );
  }

  if (activeTab === 'notifications') {
    return (
      <React.Suspense fallback={<Fallback label="Loading notifications…" />}>
        <LazyNotificationsScreen
          user={currentUser}
          onOpenLink={p.onOpenLink}
          onBack={p.onShellBack}
          onOpenProfile={p.onOpenProfile}
        />
      </React.Suspense>
    );
  }

  if (activeTab === 'profile') {
    return (
      <ProfileView
        currentUser={currentUser}
        theme={p.theme}
        stats={{ connections: chats.filter((chat) => chat.type === 'dm').length }}
        onToggleTheme={p.onToggleTheme}
        onProfileUpdated={p.onProfileUpdated}
        confessions={confessions}
        chats={chats}
        onOpenPost={p.onOpenPost}
        onAddMoment={p.onAddMoment}
        onOpenStudyPartners={p.onOpenStudyPartners}
        engagementData={p.engagementData}
        filesSharedCount={
          resources.filter((r) => r.authorId === currentUser.uid && r.approvalStatus === 'approved')
            .length
        }
        filesDownloadedCount={
          resources.filter((r) => r.authorId === currentUser.uid && r.approvalStatus === 'approved')
            .reduce((total, resource) => total + (resource.downloadCount || 0), 0)
        }
        onOpenLibrary={p.onOpenLibrary}
        onOpenSettings={() => p.onNavigate('settings')}
        onOpenPlus={p.onOpenProfile15 ? () => { p.onOpenProfile15?.('plus-sheet'); } : undefined}
        onOpenSaved={() => p.onNavigate('settings/saved')}
        onOpenReview={p.canReview ? () => p.onNavigate('review') : undefined}
        onOpenAdminPanel={p.onOpenAdminPanel}
        onOpenRoleTools={p.onOpenRoleTools}
        canReview={p.canReview}
        canAccessAdmin={p.canAccessAdmin}
        reviewCount={pendingUsers.length}
      />
    );
  }

  if (activeTab === 'review') {
    return (
      <ReviewView
        currentUser={currentUser}
        pendingUsers={pendingUsers}
        loading={p.pendingUsersLoading}
        error={p.workspaceError}
        onDecided={p.onReviewDecided}
        onRefresh={p.onRefreshWorkspace}
        {...more('hasMorePendingUsers')}
        onOpenAdminWorkspace={p.onOpenAdminPanel}
      />
    );
  }

  if (activeTab === 'settings' || activeTab.startsWith('settings/')) {
    const page =
      activeTab === 'settings'
        ? 'root'
        : (activeTab.slice('settings/'.length) as SettingsViewProps['page']);
    return (
      <SettingsView
        page={page}
        currentUser={currentUser}
        theme={p.theme}
        themePreference={p.themePreference}
        onSelectTheme={p.onSelectTheme}
        onToggleTheme={p.onToggleTheme}
        onNavigate={p.onNavigate}
        onOpenNotices={() => p.onOpenNotice(null)}
        onComposeNotice={p.onComposeNotice}
        onOpenReview={p.canReview ? () => p.onNavigate('review') : undefined}
        onOpenAdminPanel={p.onOpenAdminPanel}
        onOpenRoleTools={p.onOpenRoleTools}
        onOpenPlus={p.onOpenProfile15 ? () => { p.onOpenProfile15?.('plus-sheet'); } : undefined}
        reviewCount={pendingUsers.length}
        canReview={p.canReview}
        canAccessAdmin={p.canAccessAdmin}
        canPublishNotice={p.canPublishNotice}
        starredMessages={p.starredMessages}
        onJumpToMessage={p.onJumpToMessage}
        confessions={confessions}
        onOpenPost={p.onOpenPost}
        approvedUsers={approvedUsers}
        onProfileUpdated={p.onProfileUpdated}
        onMutesChanged={p.onMutesChanged}
        onOpenStudyPartners={p.onOpenStudyPartners}
      />
    );
  }

  return null;
};
