import React, { useCallback, useMemo, useState } from 'react';
import {
  CalendarDays,
  ChevronRight,
  Lock,
  MapPin,
  Megaphone,
  Radio,
  ShieldCheck,
  Users,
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
import { UserAvatar } from '../UserAvatar';
import { haptic } from '../../lib/haptics';
import { formatTime12, localDateKey, sortEventsChronologically } from '../../lib/campusSchedule';

type PulseSegment = 'for-you' | 'my-dept' | 'whispers';

interface PulseViewProps {
  currentUser: AppUser;
  chats: ChatThread[];
  announcements: Announcement[];
  calendarEvents: CalendarEvent[];
  confessions: CampusConfession[];
  /** Approved directory, used for signed-post avatars/roles and dept peers. */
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
 * Signed posts, shoutouts and server-counted polls come from `confessions`
 * (migration 20261244). Official notices and upcoming events are woven into the
 * stream as native cards; on xl screens a sticky right rail holds the full
 * notice board, calendar and department peers so the feed stays readable.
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

  const deptPeers = useMemo(() => {
    const dept = (currentUser.department || '').trim().toLowerCase();
    if (!dept) return [];
    return approvedUsers.filter(
      (u) => u.uid !== currentUser.uid && (u.department || '').trim().toLowerCase() === dept,
    );
  }, [approvedUsers, currentUser.uid, currentUser.department]);

  const approvedNotices = useMemo(
    () =>
      announcements
        .filter((n) => !n.status || n.status === 'approved')
        .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0)),
    [announcements],
  );

  const visibleNotices = useMemo(() => {
    if (segment !== 'my-dept') return approvedNotices.slice(0, 4);
    const mine = approvedNotices.filter(
      (n) =>
        (n.audienceKind === 'department' && n.audienceValue === currentUser.department) ||
        n.targetDepartment === currentUser.department ||
        n.audienceKind === 'school',
    );
    return (mine.length > 0 ? mine : approvedNotices).slice(0, 4);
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
    ).slice(0, 4);
  }, [calendarEvents, segment, currentUser.department]);

  const openNotice = useCallback(
    (id: string | null) => {
      haptic('light');
      onOpenNotice(id);
    },
    [onOpenNotice],
  );

  const openCalendar = useCallback(() => {
    haptic('light');
    onOpenCalendar();
  }, [onOpenCalendar]);

  const inlineNotice = visibleNotices[0] ?? null;
  const inlineEvent = upcomingEvents[0] ?? null;

  const feedSlot = useCallback(
    (afterIndex: number) => {
      if (afterIndex === 0 && inlineNotice) {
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
          <EventCard key={`event-${inlineEvent.id}`} event={inlineEvent} onOpen={openCalendar} />
        );
      }
      return null;
    },
    [inlineNotice, inlineEvent, openNotice, openCalendar],
  );

  return (
    <div className="mx-auto w-full max-w-[680px] space-y-5 xl:grid xl:max-w-none xl:grid-cols-[minmax(0,1fr)_340px] xl:items-start xl:gap-6 xl:space-y-0">
      <div className="min-w-0 space-y-5">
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
          <div className="whisper-room space-y-3 rounded-[28px] bg-[#13171a] p-3 text-[#f3f6f5]">
            <div className="flex items-start gap-3 rounded-[20px] bg-white/[0.07] p-3.5">
              <Lock className="mt-0.5 h-[18px] w-[18px] shrink-0 text-[#7fe9bb]" aria-hidden="true" />
              <p className="text-[14px] leading-snug text-white/80">
                <span className="font-semibold text-white">Anonymous to students.</span> Moderators
                can only see who wrote a post if it is reported. Posts vanish from the feed after 7
                days.
              </p>
            </div>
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
          />
        )}
      </div>

      {/* Desktop right rail: turns Pulse into a true two-column home. */}
      <aside aria-label="Campus briefing" className="hidden xl:sticky xl:top-6 xl:block xl:space-y-5">
        <section className="space-y-2.5">
          <SectionTitle action="Notice board" onAction={() => openNotice(null)}>
            {segment === 'my-dept' ? 'Dept notices' : 'Official notices'}
          </SectionTitle>
          {visibleNotices.length === 0 ? (
            <div className="rounded-[24px] border border-line/70 bg-surface p-5 text-center shadow-card">
              <p className="font-serif text-[19px] italic text-ink">All quiet for now.</p>
              <p className="mt-1 text-[13px] text-ink-2">New scoped notices will appear here.</p>
            </div>
          ) : (
            <div className="divide-y divide-line overflow-hidden rounded-[24px] border border-line/70 bg-surface shadow-card">
              {visibleNotices.map((notice) => (
                <button
                  key={notice.id}
                  type="button"
                  onClick={() => openNotice(notice.id)}
                  className="block min-h-[64px] w-full px-4 py-3 text-left transition-colors hover:bg-sunken/60"
                >
                  <span className="flex items-center justify-between gap-2 text-[12px] font-semibold text-brand-ink">
                    <span className="inline-flex items-center gap-1 truncate">
                      <Megaphone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      {ANNOUNCEMENT_AUDIENCE_LABELS[notice.audienceKind || 'school']}
                    </span>
                    <span className="shrink-0 font-normal text-ink-3">
                      {formatShortTime(notice.createdAt)}
                    </span>
                  </span>
                  <span className="mt-1 line-clamp-2 font-serif text-[16px] font-semibold leading-snug text-ink">
                    {notice.title}
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>

        {upcomingEvents.length > 0 && (
          <section className="space-y-2.5">
            <SectionTitle action="Calendar" onAction={openCalendar}>
              Coming up
            </SectionTitle>
            <div className="divide-y divide-line overflow-hidden rounded-[24px] border border-line/70 bg-surface shadow-card">
              {upcomingEvents.map((event) => (
                <EventRow key={event.id} event={event} onOpen={openCalendar} />
              ))}
            </div>
          </section>
        )}

        {segment === 'whispers' ? (
          <section className="rounded-[24px] border border-line/70 bg-surface p-4 shadow-card">
            <p className="flex items-center gap-2 text-[13px] font-bold text-ink">
              <ShieldCheck className="h-4 w-4 text-brand" aria-hidden="true" />
              Keep Whispers safe
            </p>
            <ul className="mt-2 space-y-1.5 text-[13px] leading-snug text-ink-2">
              <li>No names, phone numbers or personal details.</li>
              <li>Three reports hide a post until a moderator reviews it.</li>
              <li>Serious safety lookups are recorded in an audit log.</li>
            </ul>
          </section>
        ) : (
          <section className="rounded-[24px] border border-line/70 bg-surface p-4 shadow-card">
            <p className="flex items-center gap-2 text-[13px] font-bold text-ink">
              <Users className="h-4 w-4 text-brand" aria-hidden="true" />
              {currentUser.department || 'Your department'}
            </p>
            <p className="mt-1 text-[13px] text-ink-2">
              {deptPeers.length > 0
                ? `${deptPeers.length} ${deptPeers.length === 1 ? 'coursemate' : 'coursemates'} on GSU Connect`
                : 'Find classmates, reps and study partners in Explore.'}
            </p>
            {deptPeers.length > 0 && (
              <div className="mt-3 flex -space-x-2">
                {deptPeers.slice(0, 6).map((peer) => (
                  <UserAvatar
                    key={peer.uid}
                    name={peer.fullName}
                    photoURL={peer.photoURL}
                    avatarId={peer.avatarId}
                    size="sm"
                    roundedClass="rounded-full ring-2 ring-surface"
                    fallbackClassName="bg-brand-soft text-brand-ink"
                  />
                ))}
              </div>
            )}
            <button
              type="button"
              onClick={() => {
                haptic('light');
                onExplore();
              }}
              className="gx-press mt-3 inline-flex min-h-[44px] w-full items-center justify-center gap-1 rounded-full bg-brand-soft text-[13px] font-semibold text-brand-ink"
            >
              Open Explore <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </section>
        )}
      </aside>
    </div>
  );
};

const OfficialCard: React.FC<{ notice: Announcement; onOpen: () => void }> = ({ notice, onOpen }) => (
  <article className="rounded-[28px] bg-brand-soft p-4">
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] font-semibold text-brand-ink">
      <span className="inline-flex items-center gap-1.5">
        <Megaphone className="h-4 w-4" aria-hidden="true" />
        Official · {ANNOUNCEMENT_AUDIENCE_LABELS[notice.audienceKind || 'school']}
      </span>
      <span className="opacity-80">· {formatShortTime(notice.createdAt)}</span>
    </div>
    <h3 className="mt-2 font-serif text-[23px] font-semibold leading-[1.2] tracking-[-0.01em] text-ink">
      {notice.title}
    </h3>
    <p className="mt-1.5 line-clamp-3 text-[15px] leading-snug text-ink-2">{notice.body}</p>
    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
      <span className="min-w-0 truncate text-[13px] font-semibold text-brand-ink">
        {notice.authorName}
        {notice.authorRole ? ` · ${roleLabel(notice.authorRole)}` : ''}
      </span>
      <button
        type="button"
        onClick={onOpen}
        className="gx-press inline-flex min-h-[44px] items-center gap-1 rounded-full bg-brand px-4 text-[14px] font-semibold text-on-brand"
      >
        Read in Campus <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  </article>
);

function eventDateParts(date: string): { month: string; day: number } {
  const [y, m, d] = date.split('-').map(Number);
  const dt = new Date(y || 2026, (m || 1) - 1, d || 1);
  return { month: dt.toLocaleDateString(undefined, { month: 'short' }), day: d || 1 };
}

const EventCard: React.FC<{ event: CalendarEvent; onOpen: () => void }> = ({ event, onOpen }) => {
  const { month, day } = eventDateParts(event.date);
  return (
    <article className="rounded-[28px] border border-line/60 bg-surface p-4 shadow-card">
      <div className="flex items-center justify-between gap-2 text-[13px] font-semibold text-coral-ink">
        <span className="inline-flex items-center gap-1.5">
          <CalendarDays className="h-4 w-4" aria-hidden="true" />
          Coming up{event.department ? ` · ${event.department}` : ' · Campus'}
        </span>
      </div>
      <div className="mt-3 flex gap-3.5 rounded-[22px] bg-sunken p-3">
        <div className="grid h-[68px] w-[60px] shrink-0 place-items-center rounded-2xl bg-surface text-center shadow-[0_1px_0_var(--line)]">
          <div>
            <div className="text-[12px] font-bold uppercase tracking-wider text-coral-ink">{month}</div>
            <div className="font-display text-[28px] font-extrabold leading-none text-ink tabular-nums">{day}</div>
          </div>
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-display text-[18px] font-bold leading-tight tracking-[-0.02em] text-ink">
            {event.courseCode ? `${event.courseCode} · ${event.title}` : event.title}
          </p>
          <p className="mt-1 text-[14px] text-ink-2">
            {formatTime12(event.startTime)}
            {event.endTime ? ` – ${formatTime12(event.endTime)}` : ''}
          </p>
          {event.venue && (
            <p className="mt-0.5 flex items-center gap-1 truncate text-[14px] text-ink-2">
              <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{event.venue}</span>
            </p>
          )}
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between gap-2">
        <span className="text-[13px] text-ink-3">Timetable &amp; campus calendar</span>
        <button
          type="button"
          onClick={onOpen}
          className="gx-press inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-brand px-5 text-[14px] font-semibold text-on-brand"
        >
          Open calendar <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </article>
  );
};

const EventRow: React.FC<{ event: CalendarEvent; onOpen: () => void }> = ({ event, onOpen }) => {
  const { month, day } = eventDateParts(event.date);
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex min-h-[64px] w-full items-center gap-3 px-3 py-2 text-left transition-colors hover:bg-sunken/60"
    >
      <span className="grid h-[48px] w-[44px] shrink-0 place-items-center rounded-[12px] bg-sunken text-center">
        <span>
          <span className="block text-[11px] font-bold uppercase text-coral-ink">{month}</span>
          <span className="block font-display text-[20px] font-extrabold leading-none text-ink tabular-nums">
            {day}
          </span>
        </span>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[14px] font-semibold text-ink">
          {event.courseCode ? `${event.courseCode} · ${event.title}` : event.title}
        </span>
        <span className="mt-0.5 block truncate text-[12px] text-ink-2">
          {formatTime12(event.startTime)}
          {event.venue ? ` · ${event.venue}` : ''}
        </span>
      </span>
    </button>
  );
};
