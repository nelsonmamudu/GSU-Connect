import React, { useMemo, useState } from 'react';
import {
  CalendarDays,
  ChevronRight,
  Lock,
  MapPin,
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
import { SectionTitle } from '../ui/SectionTitle';
import { MomentsStrip } from '../MomentsStrip';
import { ConfessionsView } from '../ConfessionsView';
import { haptic } from '../../lib/haptics';
import { formatTime12, localDateKey, sortEventsChronologically } from '../../lib/campusSchedule';

type PulseSegment = 'for-you' | 'my-dept' | 'whispers';

interface PulseViewProps {
  currentUser: AppUser;
  chats: ChatThread[];
  announcements: Announcement[];
  calendarEvents: CalendarEvent[];
  confessions: CampusConfession[];
  /** Approved directory, used to scope signed posts on My dept. */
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
}

/**
 * Pulse (Blueprint §07): Live class radar → 24h Moments rail →
 * For you / My dept / Whispers.
 *
 * Until the Phase-4 `posts` table lands, signed posts, photos and polls ride on
 * ConfessionsView's named room (`postAs === 'named'`), while Whispers gets its
 * own deliberately dark anonymous room (`postAs !== 'named'`). No schema change.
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
  onExplore,
}) => {
  const [segment, setSegment] = useState<PulseSegment>('for-you');

  // Create → Post / Poll opens on For you; Create → Whisper opens in Whispers.
  React.useEffect(() => {
    if (!composeIntent) return;
    setSegment(composeIntent.postAs === 'anonymous' ? 'whispers' : 'for-you');
  }, [composeIntent]);

  const lastMomentNonceRef = React.useRef(momentAddNonce);
  React.useEffect(() => {
    if (momentAddNonce === lastMomentNonceRef.current) return;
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

  const deptAuthorNames = useMemo(() => {
    const names = new Set<string>();
    if (currentUser.department) {
      for (const u of approvedUsers) {
        if (u.department === currentUser.department && u.fullName) {
          names.add(u.fullName.trim().toLowerCase().replace(/\s+/g, ' '));
        }
      }
    }
    names.add(currentUser.fullName.trim().toLowerCase().replace(/\s+/g, ' '));
    return names;
  }, [approvedUsers, currentUser.department, currentUser.fullName]);

  const approvedNotices = useMemo(
    () =>
      announcements
        .filter((n) => !n.status || n.status === 'approved')
        .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0)),
    [announcements],
  );

  const visibleNotices = useMemo(() => {
    if (segment !== 'my-dept') return approvedNotices.slice(0, 2);
    const mine = approvedNotices.filter(
      (n) =>
        (n.audienceKind === 'department' && n.audienceValue === currentUser.department) ||
        n.targetDepartment === currentUser.department,
    );
    return (mine.length > 0 ? mine : approvedNotices).slice(0, 3);
  }, [approvedNotices, segment, currentUser.department]);

  const upcomingEvents = useMemo(() => {
    const today = localDateKey();
    return sortEventsChronologically(
      calendarEvents
        .filter((event) => event.date >= today)
        .filter(
          (event) =>
            segment !== 'my-dept' || !event.department || event.department === currentUser.department,
        ),
    ).slice(0, 2);
  }, [calendarEvents, segment, currentUser.department]);

  return (
    <div className="space-y-5">
      {/* Live class radar: the one place Campus reaches into Pulse (§07). Solid
          paint because it scrolls with the feed. */}
      {liveRadarChat && liveRadarChat.radarStatus && (
        <button
          type="button"
          onClick={() => {
            haptic('light');
            onOpenChat(liveRadarChat.id);
          }}
          className="gx-press flex w-full items-center gap-3 rounded-[26px] border border-coral-line/60 bg-surface p-3 text-left shadow-card"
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

      {segment === 'whispers' ? (
        <div className="whisper-room rounded-[28px] bg-[#13171a] p-3 text-[#f3f6f5]">
          <div className="flex items-start gap-3 rounded-[20px] bg-white/[0.07] p-3.5">
            <Lock className="mt-0.5 h-[18px] w-[18px] shrink-0 text-[#7fe9bb]" aria-hidden="true" />
            <p className="text-[14px] leading-snug text-white/80">
              <span className="font-semibold text-white">Anonymous to students.</span> Moderators can
              only see who wrote a post if it is reported. Posts vanish from the feed after 7 days.
            </p>
          </div>
          <div className="mt-3">
            <ConfessionsView
              currentUser={currentUser}
              confessions={confessions}
              isFounder={isFounder}
              hasMore={hasMoreConfessions}
              loadingMore={loadingMoreConfessions}
              onLoadMore={onLoadMoreConfessions}
              composeIntent={composeIntent}
              room="anonymous"
              hideScopeSwitcher
            />
          </div>
        </div>
      ) : (
        <div className="space-y-7">
          {/* Official notices in Newsreader serif (§07 OfficialCard) */}
          <section aria-label="Official notices">
            <SectionTitle action="Notice board" onAction={() => onOpenNotice(null)}>
              {segment === 'my-dept' ? 'Dept notices' : 'Official notices'}
            </SectionTitle>
            {visibleNotices.length === 0 ? (
              <div className="rounded-[28px] border border-line/70 bg-surface p-6 text-center shadow-card">
                <p className="font-serif text-[22px] font-medium italic text-ink">All quiet for now.</p>
                <p className="mx-auto mt-1.5 max-w-[32ch] text-[14px] leading-relaxed text-ink-2">
                  Nothing from your department yet. Say hi below or find a coursemate in Explore.
                </p>
                <button
                  type="button"
                  onClick={onExplore}
                  className="gx-press mt-4 inline-flex min-h-[44px] items-center justify-center rounded-full bg-brand px-5 text-[14px] font-bold text-on-brand"
                >
                  Open Explore
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {visibleNotices.map((notice) => (
                  <article key={notice.id} className="rounded-[28px] bg-brand-soft p-4">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] font-semibold text-brand-ink">
                      <span className="inline-flex items-center gap-1.5">
                        <Megaphone className="h-4 w-4" aria-hidden="true" />
                        {ANNOUNCEMENT_AUDIENCE_LABELS[notice.audienceKind || 'school']}
                      </span>
                      <span className="text-brand-ink/75">
                        · {formatShortTime(notice.createdAt)}
                      </span>
                    </div>
                    <h3 className="mt-2 font-serif text-[23px] font-semibold leading-[1.2] tracking-[-0.01em] text-ink">
                      {notice.title}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-[15px] leading-snug text-ink-2">
                      {notice.body}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      <span className="truncate text-[13px] font-semibold text-brand-ink">
                        {notice.authorName}
                        {notice.authorRole ? ` · ${roleLabel(notice.authorRole)}` : ''}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          haptic('light');
                          onOpenNotice(notice.id);
                        }}
                        className="gx-press inline-flex min-h-[44px] items-center gap-1 rounded-full bg-brand px-4 text-[14px] font-semibold text-on-brand"
                      >
                        Read in Campus <ChevronRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Coming up events */}
          {upcomingEvents.length > 0 && (
            <section aria-label="Coming up">
              <SectionTitle action="Calendar" onAction={onOpenCalendar}>
                Coming up
              </SectionTitle>
              <div className="divide-y divide-line overflow-hidden rounded-[28px] border border-line/70 bg-surface shadow-card">
                {upcomingEvents.map((event) => {
                  const [y, m, d] = event.date.split('-').map(Number);
                  const dt = new Date(y, (m || 1) - 1, d || 1);
                  return (
                    <button
                      key={event.id}
                      type="button"
                      onClick={() => {
                        haptic('light');
                        onOpenCalendar();
                      }}
                      className="flex min-h-[76px] w-full items-center gap-3.5 p-3 text-left transition-colors hover:bg-sunken/50"
                    >
                      <span className="grid h-[60px] w-[54px] shrink-0 place-items-center rounded-[16px] bg-sunken text-center">
                        <span>
                          <span className="block text-[12px] font-bold uppercase tracking-wider text-coral-ink">
                            {dt.toLocaleDateString(undefined, { month: 'short' })}
                          </span>
                          <span className="block font-display text-[26px] font-extrabold leading-none text-ink tabular-nums">
                            {d}
                          </span>
                        </span>
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-display text-[17px] font-bold leading-tight tracking-[-0.015em] text-ink">
                          {event.courseCode ? `${event.courseCode} · ${event.title}` : event.title}
                        </span>
                        <span className="mt-1 flex items-center gap-1 truncate text-[13px] text-ink-2">
                          <CalendarDays className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          {formatTime12(event.startTime)}
                          {event.venue && (
                            <>
                              <span aria-hidden="true">·</span>
                              <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              <span className="truncate">{event.venue}</span>
                            </>
                          )}
                        </span>
                      </span>
                      <ChevronRight className="h-4 w-4 shrink-0 text-ink-3" aria-hidden="true" />
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Signed campus feed: text, photos & polls */}
          <section aria-label={segment === 'my-dept' ? 'Department posts' : 'Campus posts'}>
            <SectionTitle>
              {segment === 'my-dept' ? `${currentUser.department || 'My dept'} feed` : 'Campus feed'}
            </SectionTitle>
            <ConfessionsView
              currentUser={currentUser}
              confessions={confessions}
              isFounder={isFounder}
              hasMore={hasMoreConfessions}
              loadingMore={loadingMoreConfessions}
              onLoadMore={onLoadMoreConfessions}
              composeIntent={composeIntent}
              room="named"
              deptAuthorNames={segment === 'my-dept' ? deptAuthorNames : null}
              hideScopeSwitcher
            />
          </section>

          <p className="px-6 pb-2 pt-1 text-center font-serif text-[16px] italic text-ink-3">
            You’re all caught up. Go to class.
          </p>
        </div>
      )}
    </div>
  );
};
