import React, { useMemo } from 'react';
import {
  BookOpen,
  Calculator,
  CalendarDays,
  Check,
  ChevronRight,
  Clock,
  Flame,
  GraduationCap,
  Megaphone,
  MessageCircle,
  Plus,
  Radio,
  Timer,
  Users,
} from 'lucide-react';
import type { Announcement, AppUser, CalendarEvent, ChatThread } from '../types';
import { UserAvatar } from './UserAvatar';
import { SectionTitle } from './ui/SectionTitle';
import { haptic } from '../lib/haptics';
import {
  classifyTodayEvents,
  daysUntil,
  eventHue,
  formatTime12,
  localDateKey,
  sortEventsChronologically,
  summarizeUpNext,
  type EventHue,
} from '../lib/campusSchedule';

export type CampusToolSection = 'timetable' | 'materials' | 'gpa' | 'partners';

interface CampusViewProps {
  currentUser: AppUser;
  /** Already-loaded calendar events, used for Up next, Today and Coming up. */
  calendarEvents?: CalendarEvent[];
  /** Approved notices scoped to the signed-in user. */
  announcements?: Announcement[];
  /** Unread notice total from the shell's read floor. */
  unreadNotices?: number;
  /** Approved users, used for the study-buddies row. */
  approvedUsers?: AppUser[];
  /** Chats, used to jump straight into the class room from Up next. */
  chats?: ChatThread[];
  onlineUserIds?: Set<string>;
  resourceCount?: number;
  /** Opens the notice board. */
  onOpenNotices: () => void;
  /** Opens academics on a specific tool (timetable, materials, GPA, partners). */
  onOpenAcademics: (section?: CampusToolSection) => void;
  /** Opens the people directory. */
  onBrowsePeople: () => void;
  /** Opens a chat thread (e.g. the class room for Up next). */
  onOpenChat?: (chatId: string) => void;
  /** Opens the 25:00 Focus Room Pomodoro overlay. */
  onOpenFocusRoom?: () => void;
  /** Derived streak day count. */
  streakDays?: number;
  /** The v2 shell header already renders the Campus title, week line and streak. */
  hideHeader?: boolean;
}

const HUE_CARD: Record<EventHue, string> = {
  coral: 'bg-coral-soft text-coral-ink',
  gold: 'bg-gold-soft text-gold-ink',
  sky: 'bg-sky-soft text-sky-ink',
  brand: 'bg-brand-soft text-brand-ink',
};

function ToolkitTile({
  icon: Icon,
  tone,
  title,
  sub,
  onClick,
}: {
  icon: React.ComponentType<{ className?: string }>;
  tone: string;
  title: string;
  sub: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={() => {
        haptic('light');
        onClick();
      }}
      className="gx-press flex min-h-[148px] flex-col justify-between rounded-[28px] border border-line/70 bg-surface p-4 text-left shadow-card"
    >
      <span className={`grid h-12 w-12 place-items-center rounded-[18px] ${tone}`}>
        <Icon className="h-[22px] w-[22px]" aria-hidden="true" />
      </span>
      <span className="mt-4 block">
        <span className="block font-display text-[19px] font-bold leading-tight tracking-[-0.02em] text-ink">
          {title}
        </span>
        <span className="mt-1 block text-[13px] leading-snug text-ink-2">{sub}</span>
      </span>
    </button>
  );
}

/**
 * Campus (Blueprint §09): Up next Harmattan hero, Today's timeline, the
 * two-column toolkit bento, Coming-up countdown cards and Study buddies —
 * one calm scroll, all wired to real shell destinations.
 */
export const CampusView: React.FC<CampusViewProps> = ({
  currentUser,
  calendarEvents = [],
  announcements = [],
  unreadNotices = 0,
  approvedUsers = [],
  chats = [],
  onlineUserIds,
  resourceCount = 0,
  onOpenNotices,
  onOpenAcademics,
  onBrowsePeople,
  onOpenChat,
  onOpenFocusRoom,
  streakDays = 0,
  hideHeader = false,
}) => {
  const now = useMemo(() => new Date(), []);
  const todayKey = localDateKey(now);

  const upcoming = useMemo(
    () => sortEventsChronologically(calendarEvents.filter((e) => e.date >= todayKey)),
    [calendarEvents, todayKey],
  );

  const upNext = useMemo(() => summarizeUpNext(calendarEvents, now), [calendarEvents, now]);
  const todayRows = useMemo(() => classifyTodayEvents(calendarEvents, now), [calendarEvents, now]);

  const comingUp = useMemo(
    () =>
      upcoming
        .filter((e) => !upNext || e.id !== upNext.event.id)
        .filter((e) => {
          if (e.date > todayKey) return true;
          const [h, m] = (e.startTime || '00:00').split(':').map(Number);
          return h * 60 + (m || 0) > now.getHours() * 60 + now.getMinutes();
        })
        .slice(0, 6),
    [upcoming, upNext, todayKey, now],
  );

  const latestNotice = useMemo(
    () =>
      announcements.filter((n) => !n.status || n.status === 'approved').sort(
        (a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0),
      )[0] ?? null,
    [announcements],
  );

  const classChat = useMemo(
    () =>
      chats.find((c) => c.type === 'department' && c.department === currentUser.department) ??
      chats.find((c) => c.type === 'department') ??
      chats.find((c) => c.type !== 'dm') ??
      null,
    [chats, currentUser.department],
  );

  const studyBuddies = useMemo(() => {
    const peers = approvedUsers.filter((u) => u.uid !== currentUser.uid);
    const ranked = [...peers].sort((a, b) => {
      const score = (u: AppUser) =>
        (u.department && u.department === currentUser.department ? 2 : 0) +
        ((u.studyCourses?.length ?? 0) > 0 || u.studySpot ? 2 : 0) +
        (onlineUserIds?.has(u.uid) ? 1 : 0);
      return score(b) - score(a);
    });
    return ranked.slice(0, 8);
  }, [approvedUsers, currentUser.uid, currentUser.department, onlineUserIds]);

  return (
    <div className="space-y-7 bg-transparent pb-4">
      {!hideHeader && (
        <div className="min-w-0">
          <p className="text-[13px] font-semibold text-ink-3">
            {now.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}
          </p>
          <div className="mt-1 flex items-center justify-between gap-3">
            <h1 className="font-display text-[38px] font-extrabold leading-none tracking-[-0.04em] text-ink">
              Campus
            </h1>
            <span className="glass-dark inline-flex h-11 items-center gap-1.5 rounded-full px-3.5 text-[16px] font-bold tabular-nums">
              <Flame className="h-[18px] w-[18px] fill-[#ff7a45] text-[#ff7a45]" aria-hidden="true" />
              {streakDays}
            </span>
          </div>
        </div>
      )}

      {/* Up next — deep-green Harmattan sun hero (§09) */}
      {upNext ? (
        <section
          aria-label="Up next"
          className="relative overflow-hidden rounded-[34px] bg-[#064d38] p-5 text-white shadow-card"
        >
          <span aria-hidden="true" className="pointer-events-none absolute -bottom-16 -right-12 h-48 w-48 rounded-full bg-gold" />
          <span aria-hidden="true" className="pointer-events-none absolute -bottom-24 -right-20 h-64 w-64 rounded-full border border-gold/40" />
          <span aria-hidden="true" className="pointer-events-none absolute -bottom-32 -right-28 h-80 w-80 rounded-full border border-gold/20" />

          <div className="relative flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-[13px] font-semibold text-white/80">
                <Radio
                  className={`h-3.5 w-3.5 shrink-0 text-[#ff9d92] ${upNext.isLive ? 'animate-pulse motion-reduce:animate-none' : ''}`}
                  aria-hidden="true"
                />
                <span className="truncate">{upNext.contextLine}</span>
              </p>
              <p className="mt-3 font-display text-[60px] font-extrabold leading-[0.9] tracking-[-0.05em] tabular-nums">
                {upNext.headline}
                <span className="ml-2 text-[22px] font-bold tracking-[-0.02em] text-white/80">
                  {upNext.unit}
                </span>
              </p>
            </div>
            {upNext.event.startTime && (
              <span className="shrink-0 rounded-full bg-white/15 px-3 py-1.5 text-[13px] font-semibold tabular-nums ring-1 ring-white/15">
                {formatTime12(upNext.event.startTime)}
              </span>
            )}
          </div>

          <p className="relative mt-4 font-display text-[24px] font-bold leading-tight tracking-[-0.025em]">
            {upNext.event.courseCode
              ? `${upNext.event.courseCode} · ${upNext.event.title}`
              : upNext.event.title}
          </p>
          <p className="relative mt-1 text-[15px] leading-snug text-white/85">
            {[upNext.event.venue || 'Venue to be announced', upNext.event.authorName]
              .filter(Boolean)
              .join(' · ')}
          </p>

          <div className="relative mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                haptic('light');
                onOpenAcademics('timetable');
              }}
              className="gx-press glass-dark inline-flex h-11 items-center gap-2 rounded-full px-4 text-[15px] font-semibold"
            >
              <CalendarDays className="h-[18px] w-[18px]" aria-hidden="true" />
              Timetable
            </button>
            {classChat && onOpenChat && (
              <button
                type="button"
                onClick={() => {
                  haptic('light');
                  onOpenChat(classChat.id);
                }}
                className="gx-press glass-dark inline-flex h-11 items-center gap-2 rounded-full px-4 text-[15px] font-semibold"
              >
                <MessageCircle className="h-[18px] w-[18px]" aria-hidden="true" />
                Class chat
              </button>
            )}
          </div>
        </section>
      ) : (
        <section
          aria-label="Up next"
          className="relative overflow-hidden rounded-[34px] bg-[#064d38] p-5 text-white shadow-card"
        >
          <span aria-hidden="true" className="pointer-events-none absolute -bottom-16 -right-12 h-44 w-44 rounded-full bg-gold" />
          <span aria-hidden="true" className="pointer-events-none absolute -bottom-24 -right-20 h-60 w-60 rounded-full border border-gold/40" />
          <div className="relative max-w-[26ch]">
            <p className="flex items-center gap-1.5 text-[13px] font-semibold text-white/80">
              <Clock className="h-3.5 w-3.5 text-[#ff9d92]" aria-hidden="true" />
              Nothing scheduled ahead
            </p>
            <p className="mt-3 font-serif text-[30px] font-medium italic leading-[1.1]">
              Your week is wide open.
            </p>
            <p className="mt-2 text-[15px] leading-snug text-white/85">
              Add lectures, tests and deadlines so Up next and Focus mode can keep you on track.
            </p>
            <button
              type="button"
              onClick={() => {
                haptic('light');
                onOpenAcademics('timetable');
              }}
              className="gx-press glass-dark mt-5 inline-flex h-11 items-center gap-2 rounded-full px-4 text-[15px] font-semibold"
            >
              <Plus className="h-[18px] w-[18px]" aria-hidden="true" />
              Add to timetable
            </button>
          </div>
        </section>
      )}

      {/* Today timeline */}
      <section aria-label="Today's schedule">
        <SectionTitle action="Timetable" onAction={() => onOpenAcademics('timetable')}>
          Today
        </SectionTitle>
        {todayRows.length === 0 ? (
          <div className="rounded-[28px] border border-line/70 bg-surface p-6 text-center shadow-card">
            <p className="font-serif text-[24px] font-medium italic text-ink">A free day.</p>
            <p className="mx-auto mt-1 max-w-[30ch] text-[14px] leading-relaxed text-ink-2">
              Nothing on today&apos;s timetable. A good day to get ahead on past questions.
            </p>
          </div>
        ) : (
          <div className="rounded-[28px] border border-line/70 bg-surface p-2 shadow-card">
            {todayRows.map(({ event, status }) => {
              const highlight = status === 'live' || status === 'next';
              return (
                <div
                  key={event.id}
                  className={`flex items-stretch gap-3 rounded-[22px] px-3 py-3 ${
                    highlight ? 'bg-brand-soft' : ''
                  }`}
                >
                  <div className="w-[58px] shrink-0 pt-0.5 text-right tabular-nums">
                    <p className={`text-[14px] font-bold ${status === 'done' ? 'text-ink-3' : 'text-ink'}`}>
                      {formatTime12(event.startTime).replace(' ', '\u00a0')}
                    </p>
                    {event.endTime && (
                      <p className="text-[12px] font-medium text-ink-3">
                        {formatTime12(event.endTime).replace(' ', '\u00a0')}
                      </p>
                    )}
                  </div>
                  <span
                    aria-hidden="true"
                    className={`w-1 shrink-0 rounded-full ${
                      status === 'done'
                        ? 'bg-ink/15'
                        : highlight
                          ? 'bg-brand'
                          : 'bg-gold'
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-[16px] font-semibold leading-snug ${
                        status === 'done' ? 'text-ink-3 line-through decoration-ink-3/40' : 'text-ink'
                      }`}
                    >
                      {event.courseCode ? `${event.courseCode} · ${event.title}` : event.title}
                    </p>
                    <p className="truncate text-[14px] text-ink-2">{event.venue || 'Venue TBA'}</p>
                    {status === 'live' && (
                      <span className="mt-1.5 inline-block rounded-full bg-coral-soft px-2 py-0.5 text-[12px] font-bold text-coral-ink">
                        In session now
                      </span>
                    )}
                  </div>
                  {status === 'done' && (
                    <Check className="mt-1 h-5 w-5 shrink-0 text-brand" strokeWidth={3} aria-label="Done" />
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Toolkit bento */}
      <section aria-label="Your toolkit">
        <SectionTitle>Your toolkit</SectionTitle>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => {
              haptic('light');
              onOpenNotices();
            }}
            className="gx-press col-span-2 flex items-center gap-4 rounded-[28px] border border-line/70 bg-surface p-4 text-left shadow-card"
          >
            <span className="relative grid h-14 w-14 shrink-0 place-items-center rounded-[20px] bg-brand-soft text-brand-ink">
              <Megaphone className="h-6 w-6" aria-hidden="true" />
              {unreadNotices > 0 && (
                <span
                  aria-label={`${unreadNotices} unread notices`}
                  className="absolute -right-1.5 -top-1.5 grid h-[22px] min-w-[22px] place-items-center rounded-full bg-coral-fill px-1 text-[12px] font-bold text-white ring-[3px] ring-surface tabular-nums"
                >
                  {unreadNotices > 99 ? '99+' : unreadNotices}
                </span>
              )}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-display text-[19px] font-bold leading-tight tracking-[-0.02em] text-ink">
                Notice board
              </span>
              <span className="mt-0.5 block truncate text-[14px] font-medium text-ink-2">
                {latestNotice?.title || 'Official announcements, all in one place'}
              </span>
              <span className="mt-0.5 block text-[13px] text-ink-3">
                Scoped to your faculty, dept and level
              </span>
            </span>
            <ChevronRight className="h-5 w-5 shrink-0 text-ink-3" aria-hidden="true" />
          </button>

          <ToolkitTile
            onClick={() => onOpenAcademics('materials')}
            icon={BookOpen}
            tone="bg-gold-soft text-gold-ink"
            title="Library"
            sub={`${resourceCount} ${resourceCount === 1 ? 'file' : 'files'} · past questions`}
          />
          <ToolkitTile
            onClick={() => onOpenAcademics('timetable')}
            icon={CalendarDays}
            tone="bg-sky-soft text-sky-ink"
            title="Calendar"
            sub={`${upcoming.length} upcoming · exams & events`}
          />
          <ToolkitTile
            onClick={() => onOpenAcademics('gpa')}
            icon={Calculator}
            tone="bg-pink-soft text-ink"
            title="GPA"
            sub="GSU 5.0 scale · plan CGPA"
          />
          <ToolkitTile
            onClick={() => onOpenAcademics('partners')}
            icon={GraduationCap}
            tone="bg-coral-soft text-coral-ink"
            title="Study buddies"
            sub="Find coursemates to revise with"
          />
          {onOpenFocusRoom && (
            <button
              type="button"
              onClick={() => {
                haptic('medium');
                onOpenFocusRoom();
              }}
              className="gx-press relative col-span-2 flex min-h-[88px] items-center gap-4 overflow-hidden rounded-[28px] bg-[linear-gradient(135deg,var(--brand-deep),#071f17)] p-4 text-left text-white shadow-card"
            >
              <span
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'radial-gradient(60% 120% at 12% 50%, rgba(18,165,108,0.28), transparent 70%)',
                }}
                aria-hidden="true"
              />
              <span className="relative grid h-14 w-14 shrink-0 place-items-center rounded-full border-[3px] border-[var(--tint-2)]/70 bg-[var(--tint-2)]/15 text-[var(--tint-2)]">
                <Timer className="h-6 w-6" aria-hidden="true" />
              </span>
              <span className="relative min-w-0 flex-1">
                <span className="block font-display text-[19px] font-bold leading-tight tracking-[-0.02em]">
                  Focus room
                </span>
                <span className="mt-1 block text-[13px] leading-snug text-white/70">
                  25:00 Pomodoro · finished blocks count toward your streak
                </span>
              </span>
              <span className="relative inline-flex shrink-0 items-center gap-1 min-h-[44px] items-center rounded-full bg-[var(--tint-2)] px-4 text-[13px] font-bold text-white">
                Start
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </button>
          )}
        </div>
      </section>

      {/* Coming up countdown rail */}
      {comingUp.length > 0 && (
        <section aria-label="Coming up">
          <SectionTitle action="Calendar" onAction={() => onOpenAcademics('timetable')}>
            Coming up
          </SectionTitle>
          <div className="no-scrollbar -mx-4 flex gap-2.5 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
            {comingUp.map((event) => {
              const d = daysUntil(event.date, now);
              const tone = HUE_CARD[eventHue(event.eventType)];
              return (
                <button
                  key={event.id}
                  type="button"
                  onClick={() => {
                    haptic('light');
                    onOpenAcademics('timetable');
                  }}
                  className={`gx-press w-[140px] shrink-0 rounded-[26px] p-4 text-left ${tone}`}
                >
                  <p className="font-display text-[38px] font-extrabold leading-none tracking-[-0.04em] tabular-nums">
                    {d === 0 ? 'Today' : d}
                  </p>
                  <p className="mt-1 text-[13px] font-semibold">
                    {d === 0 ? 'today' : d === 1 ? 'day left' : 'days left'}
                  </p>
                  <p className="mt-3 line-clamp-2 text-[15px] font-semibold leading-tight text-ink">
                    {event.courseCode || event.title}
                  </p>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Study buddies rail */}
      <section aria-label="Study buddies">
        <SectionTitle action="Find more" onAction={onBrowsePeople}>
          Study buddies
        </SectionTitle>
        {studyBuddies.length === 0 ? (
          <div className="rounded-[28px] border border-line/70 bg-surface p-5 text-center shadow-card">
            <Users className="mx-auto h-6 w-6 text-ink-3" aria-hidden="true" />
            <p className="mt-2 text-[15px] font-semibold text-ink">Find your coursemates</p>
            <p className="mx-auto mt-1 max-w-[32ch] text-[14px] text-ink-2">
              Browse verified students in your department and level to revise together.
            </p>
            <button
              type="button"
              onClick={onBrowsePeople}
              className="gx-press mt-4 inline-flex min-h-[44px] items-center rounded-full bg-brand px-5 text-[14px] font-bold text-on-brand"
            >
              Explore people
            </button>
          </div>
        ) : (
          <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
            {studyBuddies.map((buddy) => {
              const online = onlineUserIds?.has(buddy.uid);
              return (
                <button
                  key={buddy.uid}
                  type="button"
                  onClick={() => {
                    haptic('light');
                    onBrowsePeople();
                  }}
                  className="gx-press flex w-[84px] shrink-0 flex-col items-center gap-1.5 rounded-[22px] px-1 py-2 text-center hover:bg-surface"
                >
                  <span className="relative">
                    <UserAvatar
                      name={buddy.fullName}
                      photoURL={buddy.photoURL}
                      avatarId={buddy.avatarId}
                      size="chat"
                      roundedClass="rounded-full"
                    />
                    {online && (
                      <span
                        aria-label="Online"
                        className="absolute bottom-0.5 right-0.5 h-3.5 w-3.5 rounded-full bg-brand ring-2 ring-bg"
                      />
                    )}
                  </span>
                  <span className="w-full truncate text-[13px] font-semibold text-ink">
                    {buddy.fullName.trim().split(/\s+/)[0]}
                  </span>
                  <span className="w-full truncate text-[12px] text-ink-3">
                    {buddy.department || buddy.faculty || 'GSU'}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
