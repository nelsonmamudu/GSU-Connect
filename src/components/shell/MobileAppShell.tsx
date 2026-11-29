"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Wifi, BatteryCharging, Signal } from "lucide-react";
import {
  INITIAL_CAMPUS_EVENTS,
  INITIAL_CAMPUS_SPACES,
  INITIAL_COURSES,
  INITIAL_FEED_POSTS,
  INITIAL_INBOX_ITEMS,
  INITIAL_OFFICIAL_NOTICES,
  INITIAL_STUDENT_PROFILE,
} from "@/data/mockGsuData";
import {
  CampusEvent,
  CampusSpace,
  CourseHubItem,
  FeedPost,
  InboxItem,
  NavTabId,
  OfficialNotice,
  PublishRole,
  ScopeFilter,
} from "@/types/gsu";
import {
  acknowledgeNotice,
  fetchFeed,
  publishNotice,
  submitReport,
} from "@/lib/api-client";
import { DesktopPreviewToolbar } from "./DesktopPreviewToolbar";
import { TopAppBar } from "./TopAppBar";
import { BottomNav } from "./BottomNav";
import { HomeView } from "@/components/home/HomeView";
import { ReportPostModal } from "@/components/home/ReportPostModal";
import { AcademicsView } from "@/components/academics/AcademicsView";
import { CampusView } from "@/components/campus/CampusView";
import { InboxView } from "@/components/inbox/InboxView";
import { MeView } from "@/components/me/MeView";
import { NoticeComposerModal } from "@/components/me/NoticeComposerModal";

interface MobileAppShellProps {
  initialTab?: NavTabId;
}

export function MobileAppShell({ initialTab = "home" }: MobileAppShellProps) {
  const [activeTab, setActiveTab] = useState<NavTabId>(initialTab);
  const [phoneFrame, setPhoneFrame] = useState<boolean>(true);
  const [focusMode, setFocusMode] = useState<boolean>(false);

  // Interactive Phase 1 Mock States
  const [notices, setNotices] = useState<OfficialNotice[]>(
    INITIAL_OFFICIAL_NOTICES
  );
  const [posts, setPosts] = useState<FeedPost[]>(INITIAL_FEED_POSTS);
  const [courses, setCourses] = useState<CourseHubItem[]>(INITIAL_COURSES);
  const [spaces, setSpaces] = useState<CampusSpace[]>(INITIAL_CAMPUS_SPACES);
  const [events, setEvents] = useState<CampusEvent[]>(INITIAL_CAMPUS_EVENTS);
  const [inboxItems, setInboxItems] =
    useState<InboxItem[]>(INITIAL_INBOX_ITEMS);

  const [selectedPublishRole, setSelectedPublishRole] = useState<PublishRole>(
    INITIAL_STUDENT_PROFILE.selectedPublishRole
  );
  const [composerOpen, setComposerOpen] = useState<boolean>(false);
  const [reportingPost, setReportingPost] = useState<FeedPost | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Live feed wiring. "preview" means the shell keeps its seeded Phase 1 data
  // because the viewer is unauthenticated (or the database has no rows yet).
  const [feedSource, setFeedSource] = useState<"preview" | "live">("preview");

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 2800);
  };

  /**
   * Pulls the server feed. Real data is adopted when the caller is signed in or
   * when the registry already holds published content; otherwise the shell keeps
   * its Phase 1 preview data so the pilot remains demo-able before launch.
   */
  const loadFeed = useCallback(async (scope: ScopeFilter) => {
    const result = await fetchFeed(scope);

    if (!result.ok || !result.data) {
      return;
    }

    const feed = result.data;
    const hasServerContent =
      feed.notices.length > 0 || feed.posts.length > 0;

    if (!feed.authenticated && !hasServerContent) {
      return;
    }

    setNotices(feed.notices);
    setPosts(feed.posts);
    setFeedSource("live");
  }, []);

  useEffect(() => {
    void loadFeed("All");
  }, [loadFeed]);

  // Handlers: Official Notice Acknowledge
  const handleToggleAcknowledge = (noticeId: string) => {
    setNotices((prev) =>
      prev.map((n) => {
        if (n.id !== noticeId) return n;
        const nextAck = !n.acknowledgedByMe;
        return {
          ...n,
          acknowledgedByMe: nextAck,
          acknowledgedCount: nextAck
            ? n.acknowledgedCount + 1
            : Math.max(0, n.acknowledgedCount - 1),
        };
      })
    );

    if (feedSource === "preview") {
      return;
    }

    void acknowledgeNotice(noticeId).then((result) => {
      if (!result.ok || !result.data) {
        if (result.error?.code === "UNAUTHENTICATED") {
          showToast("Preview mode — acknowledgement kept locally");
        } else if (result.error) {
          showToast(result.error.message);
        }
        return;
      }

      const { acknowledged, acknowledgedCount, totalTargetStudents } =
        result.data;

      setNotices((prev) =>
        prev.map((n) =>
          n.id === noticeId
            ? {
                ...n,
                acknowledgedByMe: acknowledged,
                acknowledgedCount,
                totalTargetStudents,
              }
            : n
        )
      );
    });
  };

  // Handlers: Feed Reactions & Comments
  const handleToggleReaction = (
    postId: string,
    type: "kudos" | "helpful"
  ) => {
    setPosts((prev) =>
      prev.map((post) => {
        if (post.id !== postId) return post;
        if (type === "kudos") {
          const next = !post.kudosByMe;
          return {
            ...post,
            kudosByMe: next,
            kudosCount: next ? post.kudosCount + 1 : post.kudosCount - 1,
          };
        } else {
          const next = !post.helpfulByMe;
          return {
            ...post,
            helpfulByMe: next,
            helpfulCount: next ? post.helpfulCount + 1 : post.helpfulCount - 1,
          };
        }
      })
    );
  };

  const handleAddComment = (postId: string, commentText: string) => {
    setPosts((prev) =>
      prev.map((post) => {
        if (post.id !== postId) return post;
        return {
          ...post,
          commentsCount: post.commentsCount + 1,
          comments: [
            ...post.comments,
            {
              id: `c-${Date.now()}`,
              authorName: INITIAL_STUDENT_PROFILE.fullName,
              authorRole: "Course Rep",
              level: "300L",
              content: commentText,
              timestamp: "Just now",
            },
          ],
        };
      })
    );
  };

  const handleSubmitReport = (
    postId: string,
    reason: string,
    details?: string
  ) => {
    if (feedSource === "preview") {
      showToast(`Report logged locally (${reason.slice(0, 26)}...)`);
      return;
    }

    void submitReport({
      targetType: "post",
      targetId: postId,
      reason,
      details: details?.trim() ? details.trim() : null,
    }).then((result) => {
      if (result.ok && result.data) {
        showToast(`Report ${result.data.receiptCode} sent to moderation`);
        return;
      }
      showToast(
        result.error?.code === "UNAUTHENTICATED"
          ? "Preview mode — report not submitted"
          : (result.error?.message ?? "Report could not be submitted")
      );
    });
  };

  // Handlers: Academics Hub
  const handleToggleTask = (courseCode: string, taskId: string) => {
    setCourses((prev) =>
      prev.map((c) => {
        if (c.code !== courseCode) return c;
        return {
          ...c,
          tasks: c.tasks.map((t) =>
            t.id === taskId ? { ...t, completed: !t.completed } : t
          ),
        };
      })
    );
  };

  const handleToggleDownloadMaterial = (
    courseCode: string,
    materialId: string
  ) => {
    setCourses((prev) =>
      prev.map((c) => {
        if (c.code !== courseCode) return c;
        return {
          ...c,
          materials: c.materials.map((m) =>
            m.id === materialId ? { ...m, downloaded: !m.downloaded } : m
          ),
        };
      })
    );
    showToast("Offline study pack updated");
  };

  const handleAskQuestion = (courseCode: string, questionText: string) => {
    setCourses((prev) =>
      prev.map((c) => {
        if (c.code !== courseCode) return c;
        return {
          ...c,
          qa: [
            {
              id: `q-${Date.now()}`,
              question: questionText,
              askedBy: "Ibrahim Musa Danjuma (300L)",
              timestamp: "Just now",
              upvotes: 1,
              resolved: false,
            },
            ...c.qa,
          ],
        };
      })
    );
    showToast(`Question posted to ${courseCode} Q&A`);
  };

  // Handlers: Campus Spaces & Events
  const handleToggleJoinSpace = (spaceId: string) => {
    setSpaces((prev) =>
      prev.map((s) =>
        s.id === spaceId
          ? {
              ...s,
              joined: !s.joined,
              membersCount: !s.joined
                ? s.membersCount + 1
                : s.membersCount - 1,
            }
          : s
      )
    );
  };

  const handleToggleEventRsvp = (eventId: string) => {
    setEvents((prev) =>
      prev.map((e) =>
        e.id === eventId
          ? {
              ...e,
              going: !e.going,
              rsvpCount: !e.going ? e.rsvpCount + 1 : e.rsvpCount - 1,
            }
          : e
      )
    );
  };

  // Handlers: Inbox
  const handleToggleInboxRead = (itemId: string) => {
    setInboxItems((prev) =>
      prev.map((item) =>
        item.id === itemId ? { ...item, unread: !item.unread } : item
      )
    );
  };

  const handleMarkAllInboxRead = () => {
    setInboxItems((prev) => prev.map((item) => ({ ...item, unread: false })));
    showToast("All inbox notifications marked read");
  };

  // Handler: Scoped Notice Composer Publish
  const handlePublishNotice = (newNotice: OfficialNotice) => {
    setNotices((prev) => [newNotice, ...prev]);
    setInboxItems((prev) => [
      {
        id: `inb-${Date.now()}`,
        category: "Official",
        sender: `${newNotice.role} · ${newNotice.authorName}`,
        senderRole: newNotice.role,
        subject: newNotice.title,
        preview: newNotice.body,
        timestamp: "Just now",
        unread: true,
        urgent: newNotice.priority === "Urgent",
      },
      ...prev,
    ]);
    setActiveTab("home");

    if (feedSource === "preview") {
      showToast(`Official ${newNotice.role} notice pinned locally (preview)`);
      return;
    }

    void publishNotice({
      role: newNotice.role,
      title: newNotice.title,
      body: newNotice.body,
      venue: newNotice.venue ?? null,
      priority: newNotice.priority,
      scopeTags: newNotice.scopeTags,
      requireAck: true,
    }).then((result) => {
      if (result.ok && result.data) {
        const created = result.data.notice;
        setNotices((prev) =>
          prev.map((n) => (n.id === newNotice.id ? created : n))
        );
        showToast(`Official notice pinned · ${created.referenceCode}`);
        return;
      }

      showToast(
        result.error?.code === "UNAUTHENTICATED"
          ? "Preview mode — notice saved locally, sign in to broadcast"
          : (result.error?.message ?? "Notice could not be published")
      );
    });
  };

  const unreadInboxCount = inboxItems.filter((i) => i.unread).length;
  const unacknowledgedCount = notices.filter((n) => !n.acknowledgedByMe).length;

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-950/[0.04] via-slate-100 to-emerald-950/[0.07] md:py-6 md:px-4">
      {/* Desktop Preview Mode & Simulation Controls */}
      <DesktopPreviewToolbar
        phoneFrame={phoneFrame}
        onTogglePhoneFrame={() => setPhoneFrame((v) => !v)}
        focusMode={focusMode}
        onToggleFocusMode={() => setFocusMode((v) => !v)}
        onOpenComposer={() => setComposerOpen(true)}
        selectedPublishRole={selectedPublishRole}
      />

      {/* Centered Mobile Viewport Container (390px-430px primary mobile experience) */}
      <div
        className={`mx-auto w-full transition-all duration-300 ${
          phoneFrame
            ? "max-w-[422px] md:rounded-[44px] md:border-[10px] md:border-slate-900 md:shadow-phone md:overflow-hidden"
            : "max-w-[430px] md:rounded-3xl md:border md:border-slate-200/90 md:shadow-xl md:overflow-hidden"
        } bg-slate-50`}
      >
        {/* Optional Simulated Mobile Status Bar when Phone Bezel is active on Desktop */}
        {phoneFrame && (
          <div className="hidden md:flex items-center justify-between bg-slate-900 px-6 py-2 text-[11px] font-semibold text-white">
            <span>10:18</span>
            <div className="h-3.5 w-24 rounded-full bg-black/80 ring-1 ring-white/10" />
            <div className="flex items-center gap-1.5 text-slate-200">
              <Signal className="h-3 w-3" />
              <Wifi className="h-3 w-3" />
              <BatteryCharging className="h-3.5 w-3.5 text-emerald-400" />
            </div>
          </div>
        )}

        {/* Inner Mobile Viewport Flex Shell */}
        <div
          className={`relative flex flex-col bg-slate-50 ${
            phoneFrame
              ? "min-h-screen md:min-h-[780px] md:max-h-[844px]"
              : "min-h-screen md:min-h-[820px]"
          }`}
        >
          {/* Sticky Top App Bar + Focus Mode Toggle */}
          <TopAppBar
            focusMode={focusMode}
            onToggleFocusMode={() => setFocusMode((v) => !v)}
            phoneFrame={phoneFrame}
            unreadOfficialCount={unacknowledgedCount}
          />

          {/* Toast Feedback Pill */}
          {toastMessage && (
            <div className="pointer-events-none sticky top-16 z-40 mx-auto mt-2 w-fit max-w-[90%] rounded-full bg-slate-900/95 px-3.5 py-1.5 text-[11px] font-semibold text-white shadow-lg">
              {toastMessage}
            </div>
          )}

          {/* Scrollable Active Tab Content */}
          <main className="flex-1 overflow-y-auto">
            {activeTab === "home" && (
              <HomeView
                notices={notices}
                posts={posts}
                focusMode={focusMode}
                selectedPublishRole={selectedPublishRole}
                onToggleAcknowledge={handleToggleAcknowledge}
                onToggleReaction={handleToggleReaction}
                onAddComment={handleAddComment}
                onOpenReport={(post) => setReportingPost(post)}
                onOpenComposer={() => setComposerOpen(true)}
                onScopeChange={(scope) => {
                  void loadFeed(scope);
                }}
              />
            )}

            {activeTab === "academics" && (
              <AcademicsView
                courses={courses}
                onToggleTask={handleToggleTask}
                onToggleDownloadMaterial={handleToggleDownloadMaterial}
                onAskQuestion={handleAskQuestion}
              />
            )}

            {activeTab === "campus" && (
              <CampusView
                spaces={spaces}
                events={events}
                focusMode={focusMode}
                onToggleJoinSpace={handleToggleJoinSpace}
                onToggleEventRsvp={handleToggleEventRsvp}
                onDisableFocusMode={() => setFocusMode(false)}
              />
            )}

            {activeTab === "inbox" && (
              <InboxView
                items={inboxItems}
                focusMode={focusMode}
                onToggleRead={handleToggleInboxRead}
                onMarkAllRead={handleMarkAllInboxRead}
              />
            )}

            {activeTab === "me" && (
              <MeView
                profile={INITIAL_STUDENT_PROFILE}
                focusMode={focusMode}
                onToggleFocusMode={() => setFocusMode((v) => !v)}
                phoneFrame={phoneFrame}
                onTogglePhoneFrame={() => setPhoneFrame((v) => !v)}
                selectedPublishRole={selectedPublishRole}
                onChangePublishRole={setSelectedPublishRole}
                onOpenComposer={() => setComposerOpen(true)}
              />
            )}
          </main>

          {/* Sticky 5-Tab Bottom Navigation */}
          <BottomNav
            activeTab={activeTab}
            onSelectTab={setActiveTab}
            unreadInboxCount={unreadInboxCount}
            unacknowledgedCount={unacknowledgedCount}
            focusMode={focusMode}
          />
        </div>
      </div>

      {/* Report Post Modal */}
      <ReportPostModal
        post={reportingPost}
        onClose={() => setReportingPost(null)}
        onSubmitReport={handleSubmitReport}
      />

      {/* Scoped Notice Composer Modal / Drawer */}
      <NoticeComposerModal
        isOpen={composerOpen}
        onClose={() => setComposerOpen(false)}
        defaultRole={selectedPublishRole}
        onPublishNotice={handlePublishNotice}
      />
    </div>
  );
}
