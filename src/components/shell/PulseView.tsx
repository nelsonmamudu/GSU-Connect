import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { BellOff, ChevronDown, Clock, SlidersHorizontal, Sparkles, Users } from 'lucide-react';
import {
  DsArrowUp as ArrowUp,
  DsCheck as Check,
  DsChevronRight as ChevronRight,
  DsRadio as Radio,
} from '../system/icons';
import {
  ANNOUNCEMENT_AUDIENCE_LABELS,
  formatShortTime,
  RADAR_STATUS_LABELS,
  roleLabel,
  type Announcement,
  type AppUser,
  type CalendarEvent,
  type ChatThread,
  type ConfessionCategory,
  type CampusConfession,
} from '../../types';
import HomeCampusStream from './HomeCampusStream';
import PostDeal from '../feed/PostDeal';
import { TodayCard } from './TodayCard';
import { UserAvatar } from '../UserAvatar';
import { focusRing } from '../ui/styles';
import { GlassSheet } from '../ui/Glass';
import { feedOrderLabel, useFeedOrder, useFeedOrderLabel } from '../../lib/feedOrder';
import { useFeature } from '../../lib/featureFlags';
import { countArrivedSince } from '../../lib/feedFreshness';
import { MomentsStrip } from '../MomentsStrip';
import { ConfessionsView } from '../ConfessionsView';
import { fetchDeals } from '../../services/supabaseService';
import type { Deal } from '../../types';
import { haptic } from '../../lib/haptics';
import { formatTime12, localDateKey, sortEventsChronologically } from '../../lib/campusSchedule';
import { shouldReduceMotion } from '../../lib/motionPref';
import { useAttendanceOverview } from '../../hooks/useAttendanceOverview';
import { lazyChunk } from '../../lib/lazyChunk';
import { connectedUids, feedSetupEntry, markFeedSetupDone, needsFeedSetup, type FeedSetupStep } from '../../lib/feedSetup';
import { pushSettingsPath, shouldShowPushBanner, snoozePushBanner } from '../../lib/pushBanner';
import { currentPushState } from '../../lib/push';
/* Chapter 04 · Home's motion, from docs/motion. Imported once, used by the tab strip, the pane
 * swap and every pressed control on rows 69–73; the old shell transitions this replaces are
 * listed, screen by screen, in comparison/design-vs-app/home/README.md. */
import { HM_MOTION_CSS, hmFadeThrough, hmPush } from '../../lib/homeMotion';



// Chapter 03 · “Fill my feed” opens in front of Home the first time. Lazy, so
// the seven setup screens and their permission alerts never enter Home's chunk.
const LazyFillMyFeed = lazyChunk(() =>
  import('../setup/FillMyFeed').then((m) => ({ default: m.FillMyFeed })),
);

// Chapter 04, row 089 · the deal page (design p.626). Lazy for the same reason as the setup
// flow, and for one more: the redemption symbol is drawn by the QR encoder, which has no
// business in Home's chunk on the projects that keep `sponsored_posts` dark.
const LazyDealDetailScreen = lazyChunk(() =>
  import('../DealDetailScreen').then((m) => ({ default: m.DealDetailScreen })),
);

/**
 * Home's three tabs, as the design draws them: For You, Connections, Campus.
 * `whispers` is not a tab — Anonymous is its own destination — but the composer
 * can still open the anonymous room, so it stays as an internal segment until
 * the Create sheet routes it there (feed chapter).
 */
type PulseSegment = 'for-you' | 'connections' | 'campus' | 'whispers';

const HOME_TABS: ReadonlyArray<{ key: PulseSegment; label: string }> = [
  { key: 'for-you', label: 'For You' },
  { key: 'connections', label: 'Connections' },
  { key: 'campus', label: 'Campus' },
];

interface PulseViewProps {
  currentUser: AppUser;
  chats: ChatThread[];
  announcements: Announcement[];
  calendarEvents: CalendarEvent[];
  confessions: CampusConfession[];
  confessionsLoading?: boolean;
  confessionsError?: string | null;
  onRetryConfessions?: () => void;
  /** Approved directory, used for signed-post avatars & role pills. */
  approvedUsers?: AppUser[];
  isFounder: boolean;
  hasMoreConfessions: boolean;
  loadingMoreConfessions: boolean;
  onLoadMoreConfessions: () => void;
  composeIntent: {
    id: number;
    category: ConfessionCategory;
    postAs: 'anonymous' | 'named';
    poll?: boolean;
  } | null;
  momentAddNonce: number;
  /** The pull-to-refresh row, rendered inline under the tabs (design p.74). */
  refreshIndicator?: React.ReactNode;
  onOpenChat: (chatId: string) => void;
  onOpenNotice: (noticeId: string | null) => void;
  onOpenCalendar: () => void;
  /** Today's flame chip: My attendance, opened on this card's course. */
  onOpenAttendance?: (courseCode: string) => void;
  /** Home → Campus ends with “All notices”, which opens the board itself. */
  onOpenNoticeBoard?: () => void;
  onExplore: () => void;
  onOpenOwnProfile?: () => void;
  /** Final §7.3: tapping a signed post pushes Post detail + replies. */
  onOpenPost?: (postId: string) => void;
  /** Keeps the feed's own post list in sync after a like. */
  onPostUpvoteChange?: (postId: string, upvoted: boolean, upvoteCount: number) => void;
  /** RSVP on an inline campus event toggles Going in Calendar. */
  onToggleRsvp?: (eventId: string) => Promise<boolean>;
  replyCounts?: Record<string, number>;
  onReplyCountsChange?: (patch: Record<string, number>) => void;
}

/** Pulse feed: stories, audience segments, composer, and the live campus stream. */
export const PulseView: React.FC<PulseViewProps> = ({
  currentUser,
  chats,
  announcements,
  calendarEvents,
  confessions,
  confessionsLoading,
  confessionsError,
  onRetryConfessions,
  approvedUsers = [],
  isFounder,
  hasMoreConfessions,
  loadingMoreConfessions,
  onLoadMoreConfessions,
  composeIntent,
  momentAddNonce,
  refreshIndicator,
  onOpenChat,
  onOpenNotice,
  onOpenCalendar,
  onOpenAttendance,
  onOpenNoticeBoard,
  onExplore: _onExplore,
  onOpenOwnProfile,
  onOpenPost,
  onPostUpvoteChange,
  onToggleRsvp,
  replyCounts,
  onReplyCountsChange,
}) => {
  const [segment, setSegment] = useState<PulseSegment>('for-you');
  /*
   * fade-through (04-home.md, rows 69–72): the pane that leaves fades out over 140 ms, THEN
   * the arriving pane fades in with scale 0.98 → 1 over 220 ms. Both panes exist for the first
   * half, so the outgoing copy is parked here and dropped when the recipe is over; the entering
   * element is handed the id it is arriving AS, so the very first paint of a tab does not run
   * the recipe (the pack: "Never re-run the entrance on scroll back").
   */
  const paneRef = useRef<HTMLDivElement | null>(null);
  const ghostRef = useRef<HTMLDivElement | null>(null);
  const pendingRef = useRef<string | null>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [pill, setPill] = useState<{ left: number; width: number } | null>(null);
  const [ghost, setGhost] = useState<PulseSegment | null>(null);
  const ghostHolder = useRef<HTMLElement | null>(null);
  const stripRef = useRef<HTMLDivElement | null>(null);
  /**
   * The Today card's flame chip is this student's attendance streak for the
   * course on the card. Read once for For You (the only segment that shows the
   * card) and only when someone is signed in, so the other segments and the
   * signed-out shell never pay for it.
   */
  const attendance = useAttendanceOverview({
    enabled: segment === 'for-you' && Boolean(currentUser?.uid),
    userId: currentUser?.uid,
  });
  const streakForCourse = React.useCallback(
    (courseCode: string) => {
      const wanted = (courseCode || '').trim().toUpperCase();
      if (!wanted) return 0;
      const course = attendance.overview?.courses.find(
        (entry) => entry.course_code.trim().toUpperCase() === wanted,
      );
      return course?.current_streak ?? 0;
    },
    [attendance.overview],
  );
  /*
   * Chapter 03 · Fill my feed. Asked once per phone, before the first Home.
   * Skipping counts as done, so it can never become a wall.
   */
  const [setupStart, setSetupStart] = useState<FeedSetupStep | null>(() =>
    needsFeedSetup() ? feedSetupEntry() ?? 'courses' : null
  );
  /** Read from the flow's store; bumped when the flow finishes. */
  const [connectionsVersion, setConnectionsVersion] = useState(0);
  const connections = useMemo(() => {
    void connectionsVersion;
    return connectedUids();
  }, [connectionsVersion]);
  const connectionNames = useMemo(() => {
    if (!connections.length) return [];
    const byUid = new Map(approvedUsers.map((person) => [person.uid, person.fullName]));
    return connections.map((uid) => byUid.get(uid) || '').filter(Boolean);
  }, [connections, approvedUsers]);
  /** Design 67: the “notifications are off” banner lives on Home. */
  const [pushBanner, setPushBanner] = useState(() => shouldShowPushBanner(currentPushState()));
  const [showScrollTop, setShowScrollTop] = useState(false);
  /* The Door Book's added control #1 (P#110 `feed-order`): a sort chip at the right end
     of Home's tab strip, on For You only, opening a sheet that chooses the order.
     Default Top, remembered per device (lib/feedOrder). */
  const [feedOrder, setFeedOrder] = useFeedOrder();
  const [feedOrderOpen, setFeedOrderOpen] = useState(false);
  /** DEC-13: at 320 the chip is icon-only (44 px). A media query, not a Tailwind
   *  variant — the stylesheet is at its cap and this state is already known to the
   *  browser (lib/feedOrder). */
  const feedOrderWide = useFeedOrderLabel();
  /**
   * How many posts arrived while the student was reading further down.
   *
   * A bare "Top of Pulse" arrow is a scroll shortcut; a count is information.
   * X, Threads and Instagram all turn the same pill into "N new posts" the
   * moment a refresh brings in unseen content, and tapping it is how the feed
   * gets back to the newest thing — so the pill does both, and the count is
   * cleared the moment the top comes back into view.
   */
  const [newPostCount, setNewPostCount] = useState(0);
  const newestPostIdRef = React.useRef<string | null>(null);

  React.useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const y = window.scrollY;
        setShowScrollTop(y > 640);
        if (y <= 640) setNewPostCount(0);
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  // Remember the newest post we have already shown. A later arrival at the top
  // of the list is new content, not a re-render of what is already on screen.
  React.useEffect(() => {
    const newest = confessions[0]?.id ?? null;
    if (!newest) return;
    const previous = newestPostIdRef.current;
    newestPostIdRef.current = newest;
    if (!previous || previous === newest) return;
    // Only counts as new if the student is not already looking at the top.
    if (window.scrollY <= 640) return;
    setNewPostCount((count) => count + countArrivedSince(confessions, previous));
  }, [confessions]);

  /*
   * fade-through, run after the arriving pane is painted. The ghost div React rendered is an
   * empty shell — the outgoing markup is moved into it here, the animation plays, and both the
   * node and the pending flag are dropped when it finishes so nothing is left holding a
   * composited layer into the next plate. Measured with Reduce Motion on, the recipe collapses
   * to the pack's 160 ms cross-fade; with `prefers-reduced-motion` the CSS twins apply.
   */
  useEffect(() => {
    if (!ghost || !ghostHolder.current) return;
    const host = ghostRef.current;
    const enter = paneRef.current;
    if (!host) { ghostHolder.current = null; setGhost(null); pendingRef.current = null; return; }
    host.appendChild(ghostHolder.current);
    ghostHolder.current = null;
    const ms = hmFadeThrough(enter, host);
    const done = window.setTimeout(() => {
      setGhost(null);
      pendingRef.current = null;
    }, ms);
    return () => window.clearTimeout(done);
  }, [ghost]);

  /* The pill: one shared element under the strip, moved to the active tab's box. Positioned in
     JS because the labels are left-aligned and unequal in width — the pattern's "ONE shared
     element that slides between tabs" cannot be done with an inset on the cell. */
  useEffect(() => {
    const el = tabRefs.current[segment];
    const strip = stripRef.current;
    if (!el || !strip) return;
    const read = () => {
      const a = el.getBoundingClientRect();
      const b = strip.getBoundingClientRect();
      setPill({ left: a.left - b.left, width: a.width });
    };
    read();
    /* A width change (rotation, the 320 breakpoint) must re-place the pill without a fade. */
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(read) : null;
    ro?.observe(strip);
    return () => ro?.disconnect();
  }, [segment]);

  React.useEffect(() => {
    if (!composeIntent) return;
    setSegment(composeIntent.postAs === 'anonymous' ? 'whispers' : 'for-you');
  }, [composeIntent]);

  const lastMomentNonceRef = React.useRef(0);
  React.useEffect(() => {
    if (!momentAddNonce || momentAddNonce === lastMomentNonceRef.current) return;
    lastMomentNonceRef.current = momentAddNonce;
    setSegment('for-you');
  }, [momentAddNonce]);

  const liveRadarChat = useMemo(() => {
    const live = chats.filter((chat) => chat.type !== 'dm' && chat.radarStatus);
    const rank = (status?: string) =>
      status === 'class_cancelled' ? 0 : status === 'venue_changed' ? 1 : 2;
    live.sort(
      (a, b) =>
        rank(a.radarStatus) - rank(b.radarStatus) ||
        (b.radarUpdatedAt?.toMillis?.() ?? 0) - (a.radarUpdatedAt?.toMillis?.() ?? 0),
    );
    return live[0] ?? null;
  }, [chats]);

  const approvedNotices = useMemo(
    () =>
      announcements
        .filter((n) => !n.status || n.status === 'approved')
        .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0)),
    [announcements],
  );

  const visibleNotices = useMemo(() => {
    if (segment !== 'campus') return approvedNotices;
    const mine = approvedNotices.filter(
      (n) =>
        (n.audienceKind === 'department' && n.audienceValue === currentUser.department) ||
        n.targetDepartment === currentUser.department ||
        n.audienceKind === 'school',
    );
    return mine;
  }, [approvedNotices, segment, currentUser.department]);

  const upcomingEvents = useMemo(() => {
    const today = localDateKey();
    return sortEventsChronologically(
      calendarEvents
        .filter((event) => event.date >= today && !event.personal)
        .filter(
          (event) =>
            segment !== 'campus' || !event.department || event.department === currentUser.department,
        ),
    );
  }, [calendarEvents, segment, currentUser.department]);

  const openNotice = useCallback(
    (id: string | null) => {
      haptic('light');
      onOpenNotice(id);
    },
    [onOpenNotice],
  );

  const inlineNotice = visibleNotices[0] ?? null;
  const inlineEvent = upcomingEvents[0] ?? null;

  /* Row 089 · the deal tile. `sponsored_posts` is dark at launch, so the read is not merely
     hidden by the switch — it is never issued. A project that has not applied 20261349 also
     comes back empty rather than failing, because `fetchDeals` treats a missing table as no
     deals. The tile takes the FIRST live deal: p.89 shows one deal per feed, not a stack, and
     the list is already ordered by the window closing soonest. */
  const sponsoredOn = useFeature('sponsored_posts');
  const confessionsOn = useFeature('confessions');
  // With confessions switched off, the Whispers segment falls back to For you (real fix from main #309).
  useEffect(() => {
    if (!confessionsOn && segment === 'whispers') setSegment('for-you');
  }, [confessionsOn, segment]);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [openDeal, setOpenDeal] = useState<Deal | null>(null);
  /*
   * Row 69's one deeper screen that Home owns: the sponsored card's deal page arrives by `push`
   * (x 100% → 0, 340 ms, EASE.ios) while Home slides to −30% under the recipe's 0.12 scrim, and
   * back is the mirror. The screen is held mounted through its own exit — `dealLeaving` — because
   * the alternative is a detached clone of it in the document, which would put two nodes with the
   * same test ids on the page for half a second and teach the Playwright runners to flake.
   */
  const [dealLeaving, setDealLeaving] = useState(false);
  const closeDeal = useCallback(() => {
    if (dealLeaving) return;
    const leave = document.querySelector<HTMLElement>('[data-testid="deal-detail"]');
    setDealLeaving(true);
    const ms = leave ? hmPush(paneRef.current, leave, 'back') : 0;
    window.setTimeout(() => {
      setOpenDeal(null);
      setDealLeaving(false);
    }, ms + 40);
  }, [dealLeaving]);

  useEffect(() => {
    if (!openDeal || dealLeaving) return;
    const enter = document.querySelector<HTMLElement>('[data-testid="deal-detail"]');
    if (!enter) return;
    hmPush(enter, paneRef.current, 'fwd');
  }, [openDeal, dealLeaving]);



  useEffect(() => {
    if (!sponsoredOn) {
      setDeals([]);
      return undefined;
    }
    let alive = true;
    fetchDeals()
      .then((rows) => { if (alive) setDeals(rows); })
      .catch(() => { if (alive) setDeals([]); });
    return () => { alive = false; };
  }, [sponsoredOn]);

  const inlineDeal = sponsoredOn ? deals[0] ?? null : null;

  const feedSlot = useCallback(
    (afterIndex: number) => {
      if (afterIndex === -1 && inlineNotice) {
        return (
          <OfficialCard
            key={`official-${inlineNotice.id}`}
            notice={inlineNotice}
            onOpen={() => openNotice(inlineNotice.id)}
          />
        );
      }
      if (afterIndex === 3 && inlineDeal) {
        /* Slot 3 is the first index the two existing inserts leave free: -1 is the official
           notice, 1 is the event. The design draws the deal among the posts, not above them. */
        return (
          <PostDeal
            key={`deal-${inlineDeal.id}`}
            deal={inlineDeal}
            onOpen={(deal) => {
              haptic('light');
              setOpenDeal(deal);
            }}
          />
        );
      }
      if (afterIndex === 1 && inlineEvent) {
        return (
          <EventSlot
            key={`event-${inlineEvent.id}`}
            event={inlineEvent}
            onOpenCalendar={() => {
              haptic('light');
              onOpenCalendar();
            }}
            onToggleRsvp={onToggleRsvp}
          />
        );
      }
      return null;
    },
    [inlineNotice, inlineEvent, inlineDeal, openNotice, onOpenCalendar, onToggleRsvp],
  );

  /*
   * Chapter 03 · the one-time setup flow. It is drawn over Home rather than
   * replacing it: the feed underneath keeps loading, so finishing the flow lands
   * on a warm feed. `Skip` anywhere ends it for good, and `?setup=1` reopens it.
   */
  if (setupStart) {
    // Portalled to <body>: PulseView sits inside the tab pane's stacking
    // context, and the flow must cover the tab bar, not sit under it.
    return createPortal(
      <React.Suspense fallback={<div aria-hidden="true" />}>
        <LazyFillMyFeed
          currentUser={currentUser}
          people={approvedUsers}
          startAt={setupStart}
          onEditProfile={onOpenOwnProfile}
          onDone={() => {
            markFeedSetupDone();
            setSetupStart(null);
            setConnectionsVersion((version) => version + 1);
          }}
        />
      </React.Suspense>,
      document.body
    );
  }

  return (
    <div className="hm-root mx-auto w-full max-w-[720px]">
      <style>{HM_MOTION_CSS}</style>
      {liveRadarChat && liveRadarChat.radarStatus && (
        <button
          type="button"
          onClick={() => {
            haptic('light');
            onOpenChat(liveRadarChat.id);
          }}
          className="hm-m-press mb-2.5 flex w-full items-center gap-2.5 rounded-[18px] bg-surface p-2.5 text-left ring-[0.5px] ring-line"
        >
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-fill text-on-brand">
            <Radio className="h-[18px] w-[18px]" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-1.5 text-[14px] font-semibold leading-snug text-ink">
              <span className="relative inline-flex h-2 w-2 shrink-0" aria-hidden="true">
                <span className="absolute inset-0 gx-pulse-dot rounded-full bg-brand-fill opacity-60 motion-reduce:animate-none" />
                <span className="relative h-2 w-2 rounded-full bg-brand-fill" />
              </span>
              <span className="truncate">
                {(() => {
                  // An unknown stored status must never print "undefined".
                  const label = RADAR_STATUS_LABELS[liveRadarChat.radarStatus] ?? 'Class update';
                  return liveRadarChat.radarCourseCode ? `${liveRadarChat.radarCourseCode} · ${label}` : label;
                })()}
              </span>
            </span>
            <span className="mt-0.5 block truncate text-[13px] text-ink-2">
              {[liveRadarChat.radarVenue, liveRadarChat.radarExamTitle, liveRadarChat.radarNote]
                .filter(Boolean)
                .join(' · ') || liveRadarChat.name}
            </span>
          </span>
          <ChevronRight className="h-4 w-4 shrink-0 text-ink-3" aria-hidden="true" />
        </button>
      )}

      {/*
       * Design 67 · the banner, on Home, only while notifications are really
       * off, and at most once a week. Both doors put it away: Open Settings
       * (the phone's own screen) and Maybe later.
       */}
      {pushBanner && segment === 'for-you' && (
        <div className="mb-2.5 rounded-[20px] p-3.5" style={{ background: 'var(--gold-soft)' }}>
          <div className="flex items-center gap-2 text-[15px] font-bold" style={{ color: 'var(--gold-ink)' }}>
            <BellOff className="h-[18px] w-[18px]" aria-hidden="true" /> Notifications are off
          </div>
          <p className="mt-1 text-[13.5px] leading-snug text-ink">
            You miss messages, class changes and replies. Turn them back on in your phone&apos;s settings.
          </p>
          <div className="mt-2.5 flex gap-2">
            <button
              type="button"
              onClick={() => {
                haptic('light');
                snoozePushBanner();
                setPushBanner(false);
                void import('../../lib/push')
                  .then((module) => module.nativeSettingsOpener())
                  .catch(() => undefined);
              }}
              className="hit-44 rounded-full bg-brand-fill px-4 py-1.5 text-[13.5px] font-semibold text-on-brand"
            >
              Open Settings
            </button>
            <button
              type="button"
              onClick={() => {
                haptic('light');
                snoozePushBanner();
                setPushBanner(false);
              }}
              className="hit-44 rounded-full bg-fill px-4 py-1.5 text-[13.5px] font-semibold text-ink"
            >
              Maybe later
            </button>
          </div>
          <p className="mt-2 text-[12px] text-ink-2">{pushSettingsPath()}</p>
        </div>
      )}

      <div
        ref={stripRef}
        role="tablist"
        aria-label="Home sections"
        className="hm-strip sticky top-[calc(48px+env(safe-area-inset-top,0px))] z-20 -mx-4 flex items-center border-b border-line bg-bar px-4"
        style={{ backdropFilter: 'blur(20px) saturate(180%)', WebkitBackdropFilter: 'blur(20px) saturate(180%)' }}
      >
        {/* Control #1 changes the strip itself: the three tabs stop being evenly spaced
            and sit left-aligned 24 px apart, with the rule under the label rather than
            under the cell — the chip needs the right-hand end. */}
        {/* ONE shared element (tabs): it sits under the strip's label row and moves between
            tabs — 3 px tall, rounded, on SP.snappy. React never animates it; the browser
            tweens `transform` and `width` because the element is never re-mounted. At rest the
            plate sees one 3 px brand rule under the chosen label, exactly as before. */}
        <span
          aria-hidden="true"
          className="hm-m-pill pointer-events-none absolute bottom-0 left-0 h-[3px] rounded-full bg-brand"
          style={{
            transform: `translateX(${pill ? Math.round(pill.left) : 0}px)`,
            width: pill ? Math.round(pill.width) : 0,
            opacity: pill ? 1 : 0,
          }}
        />
        <div className="flex min-w-0 items-center gap-6">
          {HOME_TABS.map((tab) => {
            const active = segment === tab.key;
            return (
              <button
                key={tab.key}
                ref={(el) => { tabRefs.current[tab.key] = el; }}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  if (active) return;
                  haptic('selection');
                  /* Re-tapping the tab you are on does not reload anything; the pack's own
                     rule for tabs ("Never reload the content just because the tab was tapped
                     again"). Only a change of segment parks a ghost. */
                  const host = paneRef.current;
                  if (host && host.children.length && !pendingRef.current) {
                    pendingRef.current = segment;
                    const copy = host.cloneNode(true) as HTMLElement;
                    copy.removeAttribute('ref');
                    ghostHolder.current = copy;
                    setGhost(tab.key as PulseSegment);
                  }
                  setSegment(tab.key);
                }}
                /* Old shell motion removed here: `gx-press` (transform .3s var(--spring)) and
                   `transition-colors` on the label. The tab is a chip, not a surface, so it
                   presses at the pack's .92 and its colour fades over 140 ms — the `tabs`
                   pattern's own numbers, carried by .hm-m-tab. */
                className={`hm-m-chip hm-m-tab relative flex h-11 items-end whitespace-nowrap pb-1.5 text-[15px] font-semibold ${focusRing} ${
                  active ? 'text-ink' : 'text-ink-2'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
        {/* For You only (15-door-controls.md #1): a 72x30 pill with a 14 px chevron after
            the word that is already chosen, in a 44 px-tall hit box, its right edge on the
            feed card's edge (the Book measures 22 in on a 390 page with a 20 margin; this
            Home keeps its own 16 px margin, so the alignment — not the number — carries);
            at 320 the word drops and the pill stays 44 px (DEC-13). */}
        {segment === 'for-you' && (
          <button
            type="button"
            onClick={() => {
              haptic('light');
              setFeedOrderOpen(true);
            }}
            aria-haspopup="dialog"
            aria-expanded={feedOrderOpen}
            aria-label={`Feed order: ${feedOrderLabel(feedOrder)}`}
            data-testid="feed-order-chip"
            className={`hm-m-chip hit-44 ml-auto flex shrink-0 items-center ${focusRing}`}
            style={{ height: 44 }}
          >
            <span
              className={`inline-flex items-center justify-center rounded-full bg-fill text-[13px] font-semibold text-ink ${
                feedOrderWide ? 'gap-1 px-3' : 'gap-0 px-0'
              }`}
              style={{ height: 30, width: feedOrderWide ? 72 : 44 }}
            >
              {feedOrderWide && feedOrderLabel(feedOrder)}
              <ChevronDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </span>
          </button>
        )}
        {segment === 'whispers' && (
          <span className="mb-px shrink-0 self-center rounded-full bg-fill px-2.5 py-1 text-[12px] font-semibold text-ink">
            Anonymous
          </span>
        )}
      </div>

      {/* P#110 `feed-order`: the sheet the chip opens. Two real orders — the feed's own
          score, and latest-first — and the Book's third row, which goes to the app's real
          "choose what my feed shows" screen (the one-time Fill my feed picker), because
          `settings-anon-feed`, the screen the Book names, is not built. */}
      <GlassSheet open={feedOrderOpen} onClose={() => setFeedOrderOpen(false)} title="Order posts by" chromeless>
        {/* Measured on the Book's own frame (390): a 28 px centred title, two 84 px rows
            with a 46 px rounded tile, a 20 px label over a 15 px grey line, a hairline
            between them, and the chosen row marked by a green check at the trailing edge.
            "What matters to you first" is not printed: our Top is the feed's own like and
            reply score, and the app does not rank a student by what matters to them. */}
        <div className="t-t1 pb-4 pt-1 text-center text-ink">Order posts by</div>
        <div role="radiogroup" aria-label="Order posts by">
          {([
            { key: 'top', icon: Sparkles, title: 'Top', sub: 'Most liked and discussed', tone: 'bg-brand-fill text-on-brand' },
            { key: 'newest', icon: Clock, title: 'Newest', sub: 'Latest posts first', tone: 'bg-sky-fill text-on-brand' },
          ] as const).map(({ key, icon: Icon, title, sub, tone }, i) => {
            const chosen = feedOrder === key;
            return (
              <button
                key={key}
                type="button"
                role="radio"
                aria-checked={chosen}
                onClick={() => {
                  haptic('light');
                  setFeedOrder(key);
                  setFeedOrderOpen(false);
                }}
                style={{ minHeight: 84 }}
                className={`gx-row t-t3 text-ink ${i === 1 ? 'border-t border-line' : ''}`}
              >
                <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${tone}`}>
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="t-t3 block font-medium">{title}</span>
                  <span className="t-sub block font-normal text-ink-2">{sub}</span>
                </span>
                {chosen && <Check className="h-7 w-7 shrink-0 text-brand" aria-hidden="true" />}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => {
              haptic('light');
              setFeedOrderOpen(false);
              setSetupStart(feedSetupEntry() ?? 'courses');
            }}
            style={{ minHeight: 84 }}
            className="gx-row t-t3 mt-5 text-ink"
          >
            <span
              className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-on-brand"
              style={{ background: 'var(--indigo)' }}
            >
              <SlidersHorizontal className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="t-t3 min-w-0 flex-1 font-medium">Choose what my feed shows</span>
            <ChevronRight className="h-5 w-5 shrink-0 text-ink-2" aria-hidden="true" />
          </button>
        </div>
      </GlassSheet>

      {/* Design p.74: the pull row lives here, in the feed under the tabs, and
          pushes the moments down instead of floating over them. */}
      {refreshIndicator}

      {/* Design 72 draws Campus as a notice board: no moment rail above it. */}
      {segment !== 'whispers' && segment !== 'campus' && (
        <MomentsStrip
          currentUserId={currentUser.uid}
          currentUser={currentUser}
          addNonce={momentAddNonce}
          hideHeader
        />
      )}

      {/*
       * The pane itself. `key` is the segment, so arriving on a tab mounts a fresh node the
       * recipe can animate; the ghost below holds the pane that is leaving, taken out of the
       * document and re-parked here (React owns the live tree, and a WAAPI animation cannot run
       * on a node it has already removed). Both are children of `.hm-pane-host`, which is the
       * strip's containing block for the sliding pill.
       */}
      <div className="hm-pane-host relative">
        {/* The pane that is leaving, parked here for the length of the recipe. React owns this
            element as an empty div and never reconciles what the effect puts inside it; when the
            transition is over the state flips and the whole copy — clone included — is dropped.
            It is absolutely positioned so the arriving pane holds the flow, and it sits under the
            arriving pane, which is what makes the recipe read as one surface dissolving into the
            next rather than two panels crossing. */}
        {ghost && (
          <div aria-hidden="true" ref={ghostRef} className="pointer-events-none absolute inset-x-0 top-0" />
        )}
      <div className="relative z-[1]" ref={paneRef} data-segment={segment}>
      {segment === 'for-you' && (
        <TodayCard
          events={calendarEvents}
          onOpen={() => { haptic('light'); onOpenCalendar(); }}
          streakFor={streakForCourse}
          onOpenAttendance={onOpenAttendance}
        />
      )}

      {segment === 'campus' ? (
        <HomeCampusStream
          announcements={approvedNotices}
          classUpdates={chats}
          loading={confessionsLoading && !approvedNotices.length}
          onOpenNotice={onOpenNotice}
          onOpenChat={onOpenChat}
          onOpenNoticeBoard={() => {
            haptic('light');
            onOpenNoticeBoard?.();
          }}
        />
      ) : segment === 'whispers' ? (
        <ConfessionsView
          currentUser={currentUser}
          confessions={confessions}
          approvedUsers={approvedUsers}
          feedLoading={confessionsLoading}
          feedError={confessionsError}
          onRetryFeed={onRetryConfessions}
          isFounder={isFounder}
          hasMore={hasMoreConfessions}
          loadingMore={loadingMoreConfessions}
          onLoadMore={onLoadMoreConfessions}
          composeIntent={composeIntent}
          room="anonymous"
          hideScopeSwitcher
          onOpenOwnProfile={onOpenOwnProfile}
          onOpenPost={onOpenPost}
          onPostUpvoteChange={onPostUpvoteChange}
          chats={chats}
        />
      ) : (
        segment === 'connections' && connections.length === 0 ? (
          <div className="mx-1 mt-3 rounded-[22px] border border-line bg-card p-6 text-center">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-[18px] bg-brand-soft text-brand">
              <Users className="h-7 w-7" aria-hidden="true" />
            </span>
            <p className="mt-3 text-[17px] font-semibold text-ink">No connections yet</p>
            <p className="mt-1 text-[14px] leading-snug text-ink-2">
              Connections shows what the people you connected with are posting. Pick a few and this tab fills
              itself.
            </p>
            <button
              type="button"
              onClick={() => {
                haptic('light');
                setSetupStart('follow');
              }}
              className="mt-4 h-11 rounded-full bg-brand-fill px-5 text-[15px] font-semibold text-on-brand"
            >
              Connect people
            </button>
          </div>
        ) : (
        <ConfessionsView
          currentUser={currentUser}
          confessions={confessions}
          approvedUsers={approvedUsers}
          feedLoading={confessionsLoading}
          feedError={confessionsError}
          onRetryFeed={onRetryConfessions}
          isFounder={isFounder}
          hasMore={hasMoreConfessions}
          loadingMore={loadingMoreConfessions}
          onLoadMore={onLoadMoreConfessions}
          composeIntent={composeIntent}
          room={segment === 'connections' ? 'named' : 'all'}
          onlyAuthorNames={segment === 'connections' ? connectionNames : undefined}
          onlyAuthorIds={segment === 'connections' ? connections : undefined}
          hideScopeSwitcher
          onOpenOwnProfile={onOpenOwnProfile}
          feedSlot={feedSlot}
          onOpenPost={onOpenPost}
          onPostUpvoteChange={onPostUpvoteChange}
          chats={chats}
          replyCounts={replyCounts}
          onReplyCountsChange={onReplyCountsChange}
        />
        )
      )}

      </div>
      </div>

      {(openDeal || dealLeaving) ? (
        <React.Suspense fallback={null}>
          <LazyDealDetailScreen deal={openDeal!} onBack={closeDeal} />
        </React.Suspense>
      ) : null}

      {showScrollTop && (
        <button
          type="button"
          onClick={() => {
            haptic('light');
            window.scrollTo({ top: 0, behavior: shouldReduceMotion() ? 'auto' : 'smooth' });
          }}
          aria-label={
            newPostCount > 0
              ? `Show ${newPostCount} new ${newPostCount === 1 ? 'post' : 'posts'}`
              : 'Back to top of Pulse'
          }
          className="glass-pill hm-m-chip sticky top-[60px] z-20 mx-auto flex min-h-[44px] w-fit items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold text-brand"
        >
          <ArrowUp className="h-4 w-4" aria-hidden="true" />
          {newPostCount > 0
            ? `${newPostCount} new ${newPostCount === 1 ? 'post' : 'posts'}`
            : 'Top of Pulse'}
        </button>
      )}
    </div>
  );
};

const OfficialCard: React.FC<{ notice: Announcement; onOpen: () => void }> = ({ notice, onOpen }) => (
  <article
    aria-label="Pinned official notice"
    className="rounded-[24px] p-4"
    style={{
      background: 'linear-gradient(160deg, rgba(10, 122, 79, 0.14), rgba(10, 122, 79, 0.06))',
      boxShadow: 'inset 0 0 0 0.5px rgba(10, 122, 79, 0.28)',
    }}
  >
    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[12px]">
      <span className="inline-flex items-center gap-1.5 font-bold text-brand">
        <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
        Official
      </span>
      <span className="min-w-0 truncate text-ink-2">
        · {ANNOUNCEMENT_AUDIENCE_LABELS[notice.audienceKind || 'school']} · {formatShortTime(notice.createdAt)}
      </span>
      <span className="ml-auto inline-flex items-center rounded-full bg-tint-bg px-2.5 py-0.5 text-[11px] font-semibold text-brand">
        Pinned
      </span>
    </div>
    <button
      type="button"
      onClick={onOpen}
      className="mt-2 block min-h-[44px] w-full text-left"
      aria-label={`Read notice: ${notice.title}`}
    >
      {/* type-allow: official-notice-headline */}
      <h3 className="font-serif text-[22px] font-semibold leading-[1.22] [text-wrap:wrap] text-ink">{notice.title}</h3>
    </button>
    <p className="mt-1.5 line-clamp-3 text-[15px] leading-[1.4] text-ink-2">{notice.body}</p>
    <div className="mt-3 flex flex-wrap items-center justify-between gap-x-2 gap-y-2">
      <span className="flex min-w-[5.5rem] flex-1 items-center gap-1.5 text-[12px] text-ink-2">
        <UserAvatar
          name={notice.authorName || 'GSU Connect'}
          size="xs"
          roundedClass="rounded-full"
          className="!h-[22px] !w-[22px]"
          fallbackClassName="bg-brand-fill text-on-brand"
        />
        <span className="truncate">{notice.authorName}</span>
        {notice.authorRole ? (
          <span className="shrink-0">
            · {roleLabel(notice.authorRole)}
          </span>
        ) : null}
      </span>
      <button
        type="button"
        onClick={onOpen}
        className="hit-44 hm-m-chip inline-flex h-9 min-h-9 shrink-0 items-center rounded-full bg-brand-fill px-3.5 text-[14px] font-bold text-on-brand"
      >
        Read in Campus
      </button>
    </div>
  </article>
);

export function eventDateParts(date: string): { month: string; day: number } {
  const [y, m, d] = date.split('-').map(Number);
  const dt = new Date(y || 2026, (m || 1) - 1, d || 1);
  return { month: dt.toLocaleDateString(undefined, { month: 'short' }), day: d || 1 };
}

const EventSlot: React.FC<{
  event: CalendarEvent;
  onOpenCalendar: () => void;
  onToggleRsvp?: (eventId: string) => Promise<boolean>;
}> = ({ event, onOpenCalendar, onToggleRsvp }) => {
  const { month, day } = eventDateParts(event.date);
  const [going, setGoing] = useState(Boolean(event.rsvpGoing));
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  React.useEffect(() => setGoing(Boolean(event.rsvpGoing)), [event.rsvpGoing]);

  const toggle = async () => {
    if (busy) return;
    haptic('light');
    if (!onToggleRsvp) {
      setNote('RSVP is unavailable here. Open Calendar to try again.');
      return;
    }
    const next = !going;
    setGoing(next);
    setBusy(true);
    try {
      const confirmed = await onToggleRsvp(event.id);
      setGoing(confirmed);
      setNote(confirmed ? 'RSVP confirmed · added to Calendar' : 'RSVP cancelled');
    } catch {
      setGoing(!next);
      setNote('Could not update RSVP. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <article className="rounded-[18px] bg-fill-2 p-3 shadow-[inset_0_0_0_0.5px_var(--line)]">
      {/* Calendar event card with the live RSVP action. */}
      <div className="flex items-center gap-3">
        <span className="flex h-[54px] w-[50px] shrink-0 flex-col items-center justify-center rounded-[12px] bg-surface shadow-[inset_0_0_0_0.5px_var(--line)]">
          <span className="text-[11px] font-bold uppercase leading-none text-[#ff3b30]">{month}</span>
          <b className="mt-0.5 text-[22px] font-bold leading-none tabular-nums text-ink">{day}</b>
        </span>
        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={onOpenCalendar}
            aria-label={`Open calendar: ${event.title}`}
            className="flex min-h-[44px] w-full flex-col justify-center text-left"
          >
            <span className="w-full truncate text-[15px] font-semibold text-ink">
              {event.courseCode ? `${event.courseCode} · ${event.title}` : event.title}
            </span>
            <span className="w-full truncate text-[12px] text-ink-2">
              {[formatTime12(event.startTime), event.venue].filter(Boolean).join(' · ')}
            </span>
            {/* Show real calendar context; attendance totals are not available. */}
            <span className="w-full truncate text-[12px] text-ink-2">
              {going ? "You're going · Campus calendar" : event.department ? `${event.department} · Campus calendar` : 'Campus calendar'}
            </span>
          </button>
        </div>
        <button
          type="button"
          disabled={busy}
          aria-pressed={going}
          onClick={() => void toggle()}
          className={`hit-44 hm-m-chip inline-flex h-9 min-h-9 w-[76px] shrink-0 items-center justify-center gap-1 rounded-full px-2 text-[15px] font-bold disabled:opacity-60 ${
            going ? 'bg-tint-bg text-brand' : 'bg-brand-fill text-on-brand'
          }`}
        >
          {going ? (
            <>
              Going <Check className="h-3.5 w-3.5" aria-hidden="true" />
            </>
          ) : (
            'RSVP'
          )}
        </button>
      </div>
      {note && (
        <p aria-live="polite" className="mt-1.5 truncate text-[12px] text-ink-3">
          {note}
        </p>
      )}
    </article>
  );
};
