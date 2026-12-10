import React, { useCallback, useMemo, useState } from 'react';
import {
  ArrowUp,
  CalendarDays,
  Check,
  ChevronRight,
  Megaphone,
  Radio,
} from 'lucide-react';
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
import { GlassSegmented } from '../ui/Glass';
import { countArrivedSince } from '../../lib/feedFreshness';
import { MomentsStrip } from '../MomentsStrip';
import { ConfessionsView } from '../ConfessionsView';
import { haptic } from '../../lib/haptics';
import { formatTime12, localDateKey, sortEventsChronologically } from '../../lib/campusSchedule';
import { shouldReduceMotion } from '../../lib/motionPref';

type PulseSegment = 'for-you' | 'my-dept' | 'whispers';

interface PulseViewProps {
  currentUser: AppUser;
  chats: ChatThread[];
  announcements: Announcement[];
  calendarEvents: CalendarEvent[];
  confessions: CampusConfession[];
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
  onOpenChat: (chatId: string) => void;
  onOpenNotice: (noticeId: string | null) => void;
  onOpenCalendar: () => void;
  onExplore: () => void;
  /** Final §7.3: tapping a signed post pushes Post detail + replies. */
  onOpenPost?: (postId: string) => void;
  /** Keeps the feed's own post list in sync after a like. */
  onPostUpvoteChange?: (postId: string, upvoted: boolean, upvoteCount: number) => void;
  /** Final §7.1: RSVP on an inline campus event toggles Going in Calendar. */
  onToggleRsvp?: (eventId: string) => Promise<boolean>;
  replyCounts?: Record<string, number>;
  onReplyCountsChange?: (patch: Record<string, number>) => void;
}

/**
 * Pulse (Final Blueprint §7.1): Moments rail → For you / My dept / Whispers →
 * composer row → full-bleed feed (pinned Official notice, signed posts, polls,
 * inline event RSVP) in one centred ≤720pt column on every viewport (§4.4).
 */
export const PulseView: React.FC<PulseViewProps> = ({
  currentUser,
  chats,
  announcements,
  calendarEvents,
  confessions,
  approvedUsers = [],
  isFounder,
  hasMoreConfessions,
  loadingMoreConfessions,
  onLoadMoreConfessions,
  composeIntent,
  momentAddNonce,
  onOpenChat,
  onOpenNotice,
  onOpenCalendar,
  onExplore: _onExplore,
  onOpenPost,
  onPostUpvoteChange,
  onToggleRsvp,
  replyCounts,
  onReplyCountsChange,
}) => {
  const [segment, setSegment] = useState<PulseSegment>('for-you');
  const [showScrollTop, setShowScrollTop] = useState(false);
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
    if (segment !== 'my-dept') return approvedNotices;
    const mine = approvedNotices.filter(
      (n) =>
        (n.audienceKind === 'department' && n.audienceValue === currentUser.department) ||
        n.targetDepartment === currentUser.department ||
        n.audienceKind === 'school',
    );
    return mine.length > 0 ? mine : approvedNotices;
  }, [approvedNotices, segment, currentUser.department]);

  /**
   * The next class worth telling someone about, for the card that sits under the
   * Pulse title.
   *
   * The prototype leads the feed with one line from the timetable — the class,
   * and the thing that changed about it — because that is the single most urgent
   * fact on a Monday morning, and it was previously only reachable a tab away.
   * Personal study blocks are excluded: they are self-set, so "the venue
   * changed" can never be true of one.
   */
  const nextUp = useMemo(() => {
    const today = localDateKey();
    const ahead = sortEventsChronologically(
      calendarEvents.filter((event) => !event.personal && event.date >= today),
    );
    return ahead[0] ?? null;
  }, [calendarEvents]);

  const upcomingEvents = useMemo(() => {
    const today = localDateKey();
    return sortEventsChronologically(
      calendarEvents
        .filter((event) => event.date >= today && !event.personal)
        .filter(
          (event) =>
            segment !== 'my-dept' || !event.department || event.department === currentUser.department,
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
    [inlineNotice, inlineEvent, openNotice, onOpenCalendar, onToggleRsvp],
  );

  return (
    <div className="mx-auto w-full max-w-[720px]">
      {nextUp && (
        <button
          type="button"
          onClick={() => {
            haptic('light');
            onOpenCalendar();
          }}
          className="gx-press mb-3 flex w-full items-center gap-3 rounded-[22px] border border-line/70 bg-surface p-3 text-left shadow-resting"
        >
          <span className="grid h-10 w-10 flex-none place-items-center rounded-full bg-brand-soft">
            <CalendarDays className="h-5 w-5 text-brand-ink" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-semibold leading-snug text-ink">
              <span className="line-clamp-1">
                {nextUp.courseCode ? `${nextUp.courseCode} · ` : ''}
                {nextUp.title}
              </span>
            </span>
            <span className="mt-0.5 block truncate text-[13px] leading-snug text-ink-3">
              {nextUp.date === localDateKey()
                ? `Today · ${formatTime12(nextUp.startTime)}`
                : `${new Date(`${nextUp.date}T00:00:00`).toLocaleDateString('en-GB', {
                    weekday: 'short',
                    day: 'numeric',
                    month: 'short',
                  })} · ${formatTime12(nextUp.startTime)}`}
              {nextUp.venue ? ` · ${nextUp.venue}` : ''}
            </span>
          </span>
          <ChevronRight className="h-5 w-5 shrink-0 text-ink-3" aria-hidden="true" />
        </button>
      )}

      {liveRadarChat && liveRadarChat.radarStatus && (
        <button
          type="button"
          onClick={() => {
            haptic('light');
            onOpenChat(liveRadarChat.id);
          }}
          className="gx-press mb-3 flex w-full items-center gap-3 rounded-[22px] border border-coral-line/60 bg-surface p-3 text-left"
        >
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-coral-soft">
            <Radio className="h-5 w-5 text-coral-ink" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-[0.06em] text-coral-ink">
              <span className="relative inline-flex h-2.5 w-2.5">
                <span className="absolute inset-0 animate-ping rounded-full bg-coral-fill opacity-60 motion-reduce:animate-none" />
                <span className="relative h-2.5 w-2.5 rounded-full bg-coral-fill" />
              </span>
              <span className="truncate">
                Live · {liveRadarChat.radarCourseCode || RADAR_STATUS_LABELS[liveRadarChat.radarStatus]}
              </span>
            </span>
            <span className="mt-0.5 line-clamp-2 block text-[15px] font-semibold leading-snug text-ink">
              {[liveRadarChat.radarVenue, liveRadarChat.radarExamTitle, liveRadarChat.radarNote]
                .filter(Boolean)
                .join(' · ') || `${RADAR_STATUS_LABELS[liveRadarChat.radarStatus]} · ${liveRadarChat.name}`}
            </span>
          </span>
          <ChevronRight className="h-5 w-5 shrink-0 text-ink-3" aria-hidden="true" />
        </button>
      )}

      <MomentsStrip
        currentUserId={currentUser.uid}
        currentUser={currentUser}
        addNonce={momentAddNonce}
        hideHeader
      />

      <div className="mb-3 mt-1">
        <GlassSegmented
          label="Pulse sections"
          items={[
            { key: 'for-you', label: 'For you' },
            { key: 'my-dept', label: 'My dept' },
            { key: 'whispers', label: 'Whispers' },
          ]}
          value={segment}
          onChange={(next) => {
            haptic('selection');
            setSegment(next);
          }}
        />
      </div>

      {segment === 'whispers' ? (
        <ConfessionsView
          currentUser={currentUser}
          confessions={confessions}
          isFounder={isFounder}
          hasMore={hasMoreConfessions}
          loadingMore={loadingMoreConfessions}
          onLoadMore={onLoadMoreConfessions}
          composeIntent={composeIntent}
          room="anonymous"
          authorDirectory={approvedUsers}
          hideScopeSwitcher
          onOpenPost={onOpenPost}
          onPostUpvoteChange={onPostUpvoteChange}
          chats={chats}
        />
      ) : (
        <ConfessionsView
          currentUser={currentUser}
          confessions={confessions}
          isFounder={isFounder}
          hasMore={hasMoreConfessions}
          loadingMore={loadingMoreConfessions}
          onLoadMore={onLoadMoreConfessions}
          composeIntent={composeIntent}
          room="named"
          deptOnly={segment === 'my-dept'}
          authorDirectory={approvedUsers}
          hideScopeSwitcher
          feedSlot={feedSlot}
          onOpenPost={onOpenPost}
          onPostUpvoteChange={onPostUpvoteChange}
          chats={chats}
          replyCounts={replyCounts}
          onReplyCountsChange={onReplyCountsChange}
        />
      )}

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
          className="glass gx-press fixed bottom-28 left-1/2 z-20 inline-flex min-h-[44px] -translate-x-1/2 items-center gap-1.5 rounded-full px-4 text-[13px] font-bold text-brand min-[1000px]:bottom-8"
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
    className="rounded-[24px] bg-[linear-gradient(160deg,rgba(10,122,79,0.14),rgba(10,122,79,0.05))] p-4 ring-[0.5px] ring-brand/25"
  >
    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[12px]">
      <span className="inline-flex items-center gap-1.5 font-bold text-brand">
        <Megaphone className="h-4 w-4" aria-hidden="true" />
        Official
      </span>
      <span className="min-w-0 truncate text-ink-2">
        · {ANNOUNCEMENT_AUDIENCE_LABELS[notice.audienceKind || 'school']} · {formatShortTime(notice.createdAt)}
      </span>
      <span className="ml-auto inline-flex items-center rounded-full bg-brand-fill px-2.5 py-0.5 text-[11px] font-semibold text-on-brand">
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
      <h3 className="font-serif text-[22px] font-bold leading-[1.18] text-ink">{notice.title}</h3>
    </button>
    <p className="mt-1 text-[15px] leading-[1.4] text-ink-2">{notice.body}</p>
    <div className="mt-3 flex items-center justify-between gap-2">
      <span className="min-w-0 flex-1 truncate text-[12px] text-ink-2">
        {notice.authorName}
        {notice.authorRole ? ` · ${roleLabel(notice.authorRole)}` : ''}
      </span>
      <button
        type="button"
        onClick={onOpen}
        className="gx-press inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-full bg-brand-fill px-4 text-[14px] font-semibold text-on-brand"
      >
        Read in Campus <ChevronRight className="h-4 w-4" aria-hidden="true" />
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
    const next = !going;
    setGoing(next);
    if (!onToggleRsvp) {
      setNote(next ? 'RSVP confirmed · added to Calendar' : 'RSVP cancelled');
      return;
    }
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
    <article className="rounded-[22px] bg-surface p-3.5 ring-[0.5px] ring-line">
      <div className="flex items-center gap-1.5 text-[12px] font-semibold text-brand">
        <CalendarDays className="h-4 w-4" aria-hidden="true" />
        Campus event
      </div>
      <div className="mt-2 flex items-center gap-3">
        <span className="flex h-[50px] w-[46px] shrink-0 flex-col items-center justify-center rounded-[12px] bg-fill text-[11px] font-bold uppercase leading-[1.1] text-danger">
          {month}
          <b className="text-[21px] font-bold text-ink tabular-nums">{day}</b>
        </span>
        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={onOpenCalendar}
            className="flex min-h-[44px] w-full flex-col justify-center text-left"
          >
            <span className="w-full truncate text-[16px] font-semibold text-ink">
              {event.courseCode ? `${event.courseCode} · ${event.title}` : event.title}
            </span>
            <span className="w-full truncate text-[12px] text-ink-2">
              {[formatTime12(event.startTime), event.venue].filter(Boolean).join(' · ')}
            </span>
          </button>
        </div>
        <button
          type="button"
          disabled={busy}
          aria-pressed={going}
          onClick={() => void toggle()}
          className={`gx-press inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-full px-4 text-[13px] font-bold disabled:opacity-60 ${
            going ? 'bg-fill text-ink' : 'bg-brand-fill text-on-brand'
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
      <div className="mt-1 flex items-center justify-between gap-2">
        <span aria-live="polite" className="truncate text-[12px] text-ink-3">
          {note || (event.department ? `${event.department} · Campus calendar` : 'Campus calendar')}
        </span>
        <button
          type="button"
          onClick={onOpenCalendar}
          className="gx-press inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-full px-2 text-[13px] font-semibold text-brand"
        >
          Open calendar <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </article>
  );
};
