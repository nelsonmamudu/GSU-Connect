import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Calculator,
  CalendarDays,
  Check,
  ChevronRight,
  Clock,
  Flame,
  MapPin,
  Megaphone,
  MessageCircle,
  Plus,
  QrCode,
  Users,
  Zap,
} from 'lucide-react';
import type { Announcement, AppUser, CalendarEvent, ChatThread } from '../types';
import { SectionTitle } from './ui/SectionTitle';
import { IconTile, type IconTileTone } from './ui/IconTile';
import { ListGroup, ListRow } from './ui/ListGroup';
import { SkeletonRows } from './ui/DataState';
import { GlassSheet } from './ui/Glass';
import { StateBlock } from './ui/StateBlock';
import { haptic } from '../lib/haptics';
import { pluralise } from '../utils/pluralise';
import {
  classifyTodayEvents,
  formatTime12,
  localDateKey,
  sortEventsChronologically,
  summarizeUpNext,
  toMinutes,
} from '../lib/campusSchedule';

export type CampusToolSection = 'timetable' | 'materials' | 'gpa' | 'partners';

interface CampusViewProps {
  currentUser: AppUser;
  /** Already-loaded calendar events (merged with personal schedule + RSVPs). */
  calendarEvents?: CalendarEvent[];
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  /** Approved notices scoped to the signed-in user. */
  announcements?: Announcement[];
  /** Unread notice total from the shell's read floor. */
  unreadNotices?: number;
  approvedUsers?: AppUser[];
  /** Chats, used to jump straight into the class room from Up next. */
  chats?: ChatThread[];
  onlineUserIds?: Set<string>;
  resourceCount?: number;
  /** Opens the notice board. */
  onOpenNotices: () => void;
  /** Opens Timetable, Library, GPA calculator or Study partners. */
  onOpenAcademics: (section?: CampusToolSection) => void;
  /** Opens the month Calendar push (defaults to Timetable when omitted). */
  onOpenCalendar?: () => void;
  onToggleRsvp?: (eventId: string) => Promise<boolean>;
  /** Opens the people directory. */
  onBrowsePeople: () => void;
  /** Opens a chat thread (e.g. the class room for Up next). */
  onOpenChat?: (chatId: string) => void;
  /** Opens the 25:00 Focus Room Pomodoro overlay. */
  onOpenFocusRoom?: () => void;
  /** Derived streak day count. */
  streakDays?: number;
  /** The v2 shell header already renders the Campus title, date line and flame. */
  hideHeader?: boolean;
}

function ToolkitTile({
  icon,
  tone,
  title,
  sub,
  badge = 0,
  onClick,
}: {
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' | 'false' }>;
  tone: IconTileTone;
  title: string;
  sub: string;
  badge?: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={() => {
        haptic('light');
        onClick();
      }}
      className="gx-press relative flex min-h-[112px] flex-col items-start gap-2.5 rounded-[22px] bg-surface p-3.5 text-left ring-[0.5px] ring-line"
    >
      <IconTile icon={icon} tone={tone} size="md" />
      <span className="block min-w-0 w-full">
        <span className="line-clamp-2 block break-words text-[16px] font-semibold leading-tight text-ink">
          {title}
        </span>
        <span className="mt-0.5 line-clamp-2 block text-[12.5px] leading-[1.3] text-ink-2">{sub}</span>
      </span>
      {badge > 0 && (
        <span
          aria-label={`${badge} unread`}
          className="absolute right-3 top-3 grid h-[20px] min-w-[20px] place-items-center rounded-full bg-[#FF3B30] px-1 text-[11px] font-bold leading-none text-white ring-2 ring-surface tabular-nums"
        >
          {badge > 99 ? '99+' : badge}
        </span>
      )}
    </button>
  );
}

function shortTime(hhmm?: string | null): string {
  return formatTime12(hhmm).replace(':00', '');
}

function heroContext(
  upNext: ReturnType<typeof summarizeUpNext>,
): string {
  if (!upNext) return '';
  if (upNext.isLive) return `Happening now · ${upNext.unit}`;
  if (upNext.minutesUntil !== null) {
    const m = upNext.minutesUntil;
    if (m < 60) return `Up next · in ${m} min`;
    const h = Math.floor(m / 60);
    const rem = m % 60;
    return `Up next · in ${h}h${rem ? ` ${rem}m` : ''}`;
  }
  return upNext.contextLine;
}

function readCheckins(): Record<string, string> {
  try {
    const raw = window.sessionStorage.getItem('gsu_class_checkins_v1');
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, string>) : {};
  } catch {
    return {};
  }
}

/**
 * Final §7.4 Campus root: Up-next hero, Today timeline, 6-tile toolkit,
 * full-width dark Focus room row, and Coming up date-badge group.
 */
export const CampusView: React.FC<CampusViewProps> = ({
  currentUser,
  calendarEvents = [],
  loading = false,
  error = null,
  onRetry,
  announcements = [],
  unreadNotices = 0,
  chats = [],
  resourceCount = 0,
  onOpenNotices,
  onOpenAcademics,
  onOpenCalendar,
  onBrowsePeople: _onBrowsePeople,
  onOpenChat,
  onOpenFocusRoom,
  streakDays = 0,
  hideHeader = false,
}) => {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [checkinOpen, setCheckinOpen] = useState(false);
  const [checkins, setCheckins] = useState<Record<string, string>>(readCheckins);

  useEffect(() => {
    const t = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(t);
  }, []);

  const now = useMemo(() => new Date(nowMs), [nowMs]);
  const todayKey = localDateKey(now);
  const openCalendar = onOpenCalendar ?? (() => onOpenAcademics('timetable'));

  const upcoming = useMemo(
    () => sortEventsChronologically(calendarEvents.filter((e) => e.date >= todayKey)),
    [calendarEvents, todayKey],
  );

  const upNext = useMemo(() => summarizeUpNext(calendarEvents, now), [calendarEvents, now]);
  const todayRows = useMemo(() => classifyTodayEvents(calendarEvents, now), [calendarEvents, now]);

  const weekCount = useMemo(() => {
    const weekEnd = new Date(now);
    weekEnd.setDate(weekEnd.getDate() + 7);
    const endKey = localDateKey(weekEnd);
    return calendarEvents.filter((e) => e.date >= todayKey && e.date < endKey).length;
  }, [calendarEvents, todayKey, now]);

  const nextExamOrDue = useMemo(
    () =>
      upcoming.find(
        (e) => e.eventType === 'exam' || e.eventType === 'deadline',
      ) ?? null,
    [upcoming],
  );

  const comingUp = useMemo(() => {
    const nowMin = now.getHours() * 60 + now.getMinutes();
    return upcoming
      .filter((e) => !upNext || e.id !== upNext.event.id)
      .filter((e) => {
        if (e.date > todayKey) return true;
        const start = toMinutes(e.startTime) ?? 0;
        return start > nowMin;
      })
      .slice(0, 3);
  }, [upcoming, upNext, todayKey, now]);

  const classChat = useMemo(
    () =>
      chats.find(
        (c) =>
          c.type === 'department' &&
          c.department === currentUser.department &&
          (!upNext?.event.courseCode ||
            !c.radarCourseCode ||
            c.radarCourseCode === upNext.event.courseCode),
      ) ??
      chats.find((c) => c.type === 'department' && c.department === currentUser.department) ??
      chats.find((c) => c.type === 'department') ??
      chats.find((c) => c.type !== 'dm') ??
      null,
    [chats, currentUser.department, upNext],
  );

  const checkinKey = upNext ? `${upNext.event.id}:${todayKey}` : '';
  const checkedAt = checkinKey ? checkins[checkinKey] : undefined;
  const courseTitle = (e: CalendarEvent) =>
    e.courseCode ? `${e.courseCode} · ${e.title}` : e.title;

  const doCheckin = () => {
    if (!upNext || !checkinKey) return;
    haptic('medium');
    const stamp = new Date().toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
    const next = { ...checkins, [checkinKey]: stamp };
    setCheckins(next);
    try {
      window.sessionStorage.setItem('gsu_class_checkins_v1', JSON.stringify(next));
    } catch {
      // Session storage can be blocked; keep in-memory state.
    }
  };

  return (
    <div className="space-y-6 bg-transparent pb-4">
      {!hideHeader && (
        <div className="flex items-center justify-between gap-3">
          <h1 className="font-display text-[34px] font-bold leading-none text-ink">Campus</h1>
          <span className="glass-dark inline-flex h-11 items-center gap-1.5 rounded-full px-3.5 text-[16px] font-bold tabular-nums">
            <Flame className="h-[18px] w-[18px] fill-gold text-gold-fill" aria-hidden="true" />
            {streakDays}
          </span>
        </div>
      )}

      {loading && calendarEvents.length === 0 && !error && (
        <SkeletonRows label="Loading campus schedule…" rows={2} variant="rows" />
      )}

      {error && calendarEvents.length === 0 && (
        <div className="rounded-[22px] bg-surface ring-[0.5px] ring-line">
          <StateBlock
            kind="error"
            title="Could not load campus schedule"
            body={error}
            actionLabel={onRetry ? 'Try again' : undefined}
            onAction={onRetry}
          />
        </div>
      )}

      {/* Final §7.4 Up-next hero: the only coloured-shadow card + gold sun disc */}
      <section
        aria-label="Up next"
        className="relative overflow-hidden rounded-[28px] p-5 text-white shadow-[0_18px_36px_rgba(11,61,46,0.3)]"
        style={{ background: 'linear-gradient(150deg, #12694A, var(--brand-deep) 70%)' }}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-[92px] -right-[58px] h-[164px] w-[164px] rounded-full opacity-90"
          style={{
            background: 'radial-gradient(circle at 35% 30%, #FFD766, var(--gold) 55%, #E0A000)',
          }}
        />
        {upNext ? (
          <div className="relative z-[1]">
            <div className="flex items-center justify-between gap-2">
              <span className="glass-dark inline-flex min-h-[28px] items-center gap-1.5 rounded-[12px] px-2.5 text-[12px] font-semibold text-white">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {heroContext(upNext)}
              </span>
              {upNext.event.startTime && (
                <span className="shrink-0 text-[15px] font-bold tabular-nums">
                  {formatTime12(upNext.event.startTime)}
                </span>
              )}
            </div>
            {/* Prototype parity: the hero leads with what the class IS, not a
                countdown. A 46px "1 day" for a lecture that is merely tomorrow
                was the loudest thing on the screen and said less than the
                eyebrow above it; the timing now reads as supporting copy. */}
            <p className="mt-2.5 text-[30px] font-bold leading-tight tracking-[-0.02em]">
              {upNext.event.courseCode || upNext.event.title}
            </p>
            {upNext.event.courseCode &&
              upNext.event.title &&
              upNext.event.title !== upNext.event.courseCode && (
                <p className="mt-1 text-[16px] font-semibold leading-snug text-white/85">
                  {upNext.event.title}
                </p>
              )}
            {!upNext.isLive && upNext.headline !== 'Now' && (
              <p className="mt-1 text-[14px] font-medium tabular-nums text-white/75">
                Starts in {upNext.headline} {upNext.unit}
              </p>
            )}
            <p className="mt-1 truncate text-[15px] leading-snug text-white/80">
              {[
                upNext.event.venue || 'Venue TBA',
                !upNext.event.personal ? upNext.event.authorName : '',
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
            <div className="mt-4 flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  haptic('light');
                  onOpenAcademics('timetable');
                }}
                className="gx-press glass-dark inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-4 text-[15px] font-semibold text-white"
              >
                <CalendarDays className="h-4 w-4" aria-hidden="true" />
                Timetable
              </button>
              {classChat && onOpenChat && (
                <button
                  type="button"
                  onClick={() => {
                    haptic('light');
                    onOpenChat(classChat.id);
                  }}
                  aria-label="Open class chat"
                  className="gx-press glass-dark inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-4 text-[15px] font-semibold text-white"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  Chat
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  haptic('light');
                  setCheckinOpen(true);
                }}
                aria-label={`Check in${upNext.event.courseCode ? ` to ${upNext.event.courseCode}` : ''}`}
                title="Class check-in"
                className="gx-press glass-dark grid h-11 w-11 shrink-0 place-items-center rounded-full text-white"
              >
                {checkedAt ? (
                  <Check className="h-[18px] w-[18px]" aria-hidden="true" />
                ) : (
                  <QrCode className="h-[18px] w-[18px]" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        ) : (
          <div className="relative z-[1] max-w-[30ch]">
            <span className="glass-dark inline-flex min-h-[28px] items-center gap-1.5 rounded-full px-2.5 text-[12px] font-semibold text-white">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              Nothing scheduled ahead
            </span>
            <p className="mt-3 text-[28px] font-medium leading-[1.15]">
              Your week is wide open.
            </p>
            <p className="mt-1.5 max-w-[26ch] text-[15px] leading-snug text-white/85">
              Add lectures, tests and deadlines so Up next and Focus mode can keep you on track.
            </p>
            <button
              type="button"
              onClick={() => {
                haptic('light');
                onOpenAcademics('timetable');
              }}
              className="gx-press glass-dark mt-4 inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-4 text-[15px] font-semibold text-white"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add to schedule
            </button>
          </div>
        )}
      </section>

      {/* Today timeline (Final `.tl`). When nothing is scheduled at all the hero
          already invites adding a class, so the day and week empty cards stay out. */}
      {(todayRows.length > 0 || comingUp.length > 0) && (
      <section aria-label="Today's schedule">
        <SectionTitle>Today</SectionTitle>
        {todayRows.length === 0 ? (
          <div className="rounded-[22px] bg-surface px-5 py-6 text-center ring-[0.5px] ring-line">
            <p className="text-[28px] font-medium leading-tight text-ink">
              A free day.
            </p>
            <p className="mx-auto mt-2 max-w-[32ch] text-[15px] leading-snug text-ink-2">
              Nothing on today&apos;s timetable. A good day to get ahead on past questions.
            </p>
          </div>
        ) : (
          <div className="gx-tl">
            {todayRows.map(({ event, status }) => {
              const isNow = status === 'live' || status === 'next';
              return (
                <div
                  key={event.id}
                  className={`gx-tl-item ${
                    status === 'done' ? 'gx-tl-done' : isNow ? 'gx-tl-now' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="truncate text-[16px] font-semibold leading-snug text-ink">
                          {courseTitle(event)}
                        </p>
                        {status === 'live' && (
                          <span className="rounded-full bg-tint-bg px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-brand">
                            Now
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 truncate text-[13px] leading-snug text-ink-2">
                        {[event.venue || 'Venue TBA', !event.personal ? event.authorName : '']
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 text-[13px] tabular-nums ${
                        isNow ? 'font-bold text-brand' : 'text-ink-2'
                      }`}
                    >
                      {shortTime(event.startTime)}
                      {event.endTime ? `–${shortTime(event.endTime)}` : ''}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
      )}

      {/* Your toolkit: 6 vivid-squircle tiles (Final `.tile`) */}
      <section aria-label="Your toolkit">
        <SectionTitle>Your toolkit</SectionTitle>
        <div className="grid grid-cols-2 gap-3">
          <ToolkitTile
            onClick={onOpenNotices}
            icon={Megaphone}
            tone="orange"
            title="Notices"
            sub={
              unreadNotices > 0
                ? `${unreadNotices} new for your scope`
                : (() => {
                    const count = announcements.filter(
                      (n) => !n.status || n.status === 'approved',
                    ).length;
                    return pluralise(count, 'notice', 'notices', 'No notices yet');
                  })()
            }
            badge={unreadNotices}
          />
          <ToolkitTile
            onClick={openCalendar}
            icon={CalendarDays}
            tone="red"
            title="Calendar"
            sub={
              nextExamOrDue
                ? `${nextExamOrDue.eventType === 'exam' ? 'Exam' : 'Due'} ${new Date(`${nextExamOrDue.date}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`
                : upcoming.length === 0
                  ? 'Nothing upcoming'
                  : `${upcoming.length} upcoming`
            }
          />
          <ToolkitTile
            onClick={() => onOpenAcademics('materials')}
            icon={BookOpen}
            tone="blue"
            title="Library"
            sub={
              resourceCount === 0
                ? 'No materials shared yet'
                : `${pluralise(resourceCount, 'material')} shared`
            }
          />
          <ToolkitTile
            onClick={() => onOpenAcademics('gpa')}
            icon={Calculator}
            tone="purple"
            title="GPA calculator"
            sub="Plan your CGPA"
          />
          <ToolkitTile
            onClick={() => onOpenAcademics('partners')}
            icon={Users}
            tone="green"
            title="Study partners"
            sub="Revise with coursemates"
          />
          <ToolkitTile
            onClick={() => onOpenAcademics('timetable')}
            icon={Clock}
            tone="teal"
            title="Timetable"
            sub={
              weekCount === 0
                ? 'No classes this week'
                : `${pluralise(weekCount, 'class', 'classes')} this week`
            }
          />
        </div>

        {onOpenFocusRoom && (
          <button
            type="button"
            onClick={() => {
              haptic('medium');
              onOpenFocusRoom();
            }}
            className="gx-press mt-3 flex min-h-[72px] w-full items-center gap-3 rounded-[22px] bg-[#0d1512] px-3.5 py-3 text-left text-white"
          >
            <span className="grid h-[38px] w-[38px] shrink-0 place-items-center rounded-[11px] bg-[#34d399]/20 text-[#34d399]">
              <Zap className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[17px] font-semibold leading-tight">Focus room</span>
              <span className="mt-0.5 line-clamp-2 block text-[13px] leading-snug text-white/75">
                25-min Pomodoro · counts toward your streak
              </span>
            </span>
            <ChevronRight className="h-5 w-5 shrink-0 text-white/60" aria-hidden="true" />
          </button>
        )}
      </section>

      {/* Coming up (Final `.ev` 46×50 date block inside a 22px group) */}
      {comingUp.length > 0 && (
      <section aria-label="Coming up">
        <SectionTitle action="See all" onAction={openCalendar}>
          Coming up
        </SectionTitle>
        <ListGroup plain>
            {comingUp.map((event) => {
              const d = new Date(`${event.date}T00:00:00`);
              return (
                <ListRow
                  key={event.id}
                  leading={
                    <span className="flex h-[50px] w-[46px] shrink-0 flex-col items-center justify-center rounded-[12px] bg-fill text-[11px] font-bold uppercase leading-[1.1] text-danger">
                      {d.toLocaleDateString(undefined, { month: 'short' })}
                      <b className="text-[21px] font-bold text-ink tabular-nums">
                        {d.getDate()}
                      </b>
                    </span>
                  }
                  title={event.title}
                  subtitle={`${event.venue || 'Venue TBA'} · ${formatTime12(event.startTime)}`}
                  chevron
                  onClick={openCalendar}
                />
              );
            })}
          </ListGroup>
      </section>
      )}

      {/* Class check-in sheet (Final `SHEETS.checkin`, honest local-only copy) */}
      <GlassSheet
        open={checkinOpen}
        onClose={() => setCheckinOpen(false)}
        title="Class check-in"
        subtitle={upNext ? courseTitle(upNext.event) : 'No class scheduled'}
      >
        {upNext && (
          checkedAt ? (
            <StateBlock
              icon={Check}
              title="You're checked in"
              body={`${courseTitle(upNext.event)} · ${checkedAt} · ${upNext.event.venue || 'Venue TBA'}.`}
              actionLabel="Done"
              onAction={() => setCheckinOpen(false)}
            />
          ) : (
            <div className="space-y-4">
              <div className="relative grid aspect-[1.6] place-items-center overflow-hidden rounded-[26px] bg-[#0b0f0d]">
                <div className="relative aspect-square w-[38%] rounded-[22px] ring-2 ring-white/20">
                  <span className="absolute left-0 top-0 h-7 w-7 rounded-tl-[8px] border-4 border-b-0 border-r-0 border-[#34d399]" />
                  <span className="absolute right-0 top-0 h-7 w-7 rounded-tr-[8px] border-4 border-b-0 border-l-0 border-[#34d399]" />
                  <span className="absolute bottom-0 left-0 h-7 w-7 rounded-bl-[8px] border-4 border-r-0 border-t-0 border-[#34d399]" />
                  <span className="absolute bottom-0 right-0 h-7 w-7 rounded-br-[8px] border-4 border-l-0 border-t-0 border-[#34d399]" />
                  <QrCode className="absolute inset-0 m-auto h-10 w-10 text-white/70" aria-hidden="true" />
                </div>
                <p className="absolute bottom-3 text-[13px] text-white/80">
                  Show this screen to your lecturer or class rep
                </p>
              </div>
              <ListGroup>
                <ListRow
                  icon={MapPin}
                  tone="green"
                  title={upNext.event.venue || 'Venue to be announced'}
                  subtitle={`${formatTime12(upNext.event.startTime)}${
                    upNext.event.endTime ? ` – ${formatTime12(upNext.event.endTime)}` : ''
                  }`}
                />
              </ListGroup>
              <button
                type="button"
                onClick={doCheckin}
                className="gx-press flex min-h-[50px] w-full items-center justify-center gap-2 rounded-full bg-brand-fill text-[16px] font-bold text-on-brand"
              >
                <Check className="h-[18px] w-[18px]" aria-hidden="true" />
                Check in{upNext.event.courseCode ? ` to ${upNext.event.courseCode}` : ''}
              </button>
              <p className="px-2 text-center text-[13px] leading-snug text-ink-2">
                Saved on this device for this session. Official attendance is confirmed by your department.
              </p>
            </div>
          )
        )}
      </GlassSheet>
    </div>
  );
};
