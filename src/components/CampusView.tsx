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
import {
  DsCalendar as CalendarDaysIcon,
  DsCheck as CheckIcon,
  DsMessage as MessageCircleIcon,
  DsPlus as PlusIcon,
} from './system/icons';
import { SectionTitle } from './ui/SectionTitle';
import { IconTile, type IconTileTone } from './ui/IconTile';
import { ListGroup, ListRow } from './ui/ListGroup';
import { SkeletonRows } from './ui/DataState';
import { GlassSheet } from './ui/Glass';
import { StateBlock } from './ui/StateBlock';
import { BrandCap } from './ui/BrandCap';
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
        <span className="line-clamp-2 block break-words text-[17px] font-semibold leading-tight text-ink">
          {title}
        </span>
        <span className="mt-0.5 line-clamp-2 block text-[13px] leading-[1.3] text-ink-2">{sub}</span>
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

const checkinsKey = (uid: string) => `gsu_class_checkins_${uid}`;

function readCheckins(uid: string): Record<string, string> {
  try {
    const raw = window.sessionStorage.getItem(checkinsKey(uid));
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
const CampusViewBody: React.FC<CampusViewProps> = ({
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
  const [checkinStorageFailed, setCheckinStorageFailed] = useState(false);
  const [checkins, setCheckins] = useState<Record<string, string>>(() => readCheckins(currentUser.uid));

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
          (!c.level || c.level === currentUser.level) &&
          (!upNext?.event.courseCode ||
            !c.radarCourseCode ||
            c.radarCourseCode === upNext.event.courseCode),
      ) ??
      chats.find((c) => c.type === 'department' && c.department === currentUser.department && (!c.level || c.level === currentUser.level)) ??
      null,
    [chats, currentUser.department, currentUser.level, upNext],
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
      window.sessionStorage.setItem(checkinsKey(currentUser.uid), JSON.stringify(next));
      setCheckinStorageFailed(false);
    } catch {
      setCheckinStorageFailed(true);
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
      {(calendarEvents.length > 0 || (!loading && !error)) && <section
        aria-label="Up next"
        className="relative overflow-hidden rounded-[28px] p-5 text-white shadow-[0_18px_36px_rgba(11,61,46,0.3)]"
        style={{ background: 'linear-gradient(150deg, #12694A, var(--brand-deep) 70%)' }}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-[24px] -top-[32px] flex h-[104px] w-[104px] items-center justify-center rounded-full opacity-95"
          style={{
            background: 'radial-gradient(circle at 35% 30%, #FFD766, var(--gold) 55%, #E0A000)',
          }}
        >
          <BrandCap className="h-9 w-9" cap="#0B3D2E" tassel="#0B3D2E" />
        </span>
        {upNext ? (
          <div className="relative z-[1]">
            {/* Prototype hero: small uppercase status, the course code as the
                big line, then class name · room and the lecturer. */}
            <div className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1 pr-[68px]">
              <span className="inline-flex min-h-[28px] max-w-full items-center rounded-full bg-white/15 px-2.5 py-1 text-[12px] font-semibold uppercase leading-snug tracking-[0.06em] text-white ring-1 ring-inset ring-white/25">
                {heroContext(upNext)}
              </span>
              {upNext.event.startTime && (
                <span className="shrink-0 pt-1 text-[16px] font-bold leading-none tabular-nums">
                  {formatTime12(upNext.event.startTime)}
                </span>
              )}
            </div>
            <p data-campus-course className="mt-3 break-words text-[32px] font-bold leading-[1.02] tracking-[-0.025em]">
              {upNext.event.courseCode || upNext.event.title}
            </p>
            <p className="mt-1.5 break-words text-[15px] leading-snug text-white/90">
              {[upNext.event.courseCode ? upNext.event.title : '', upNext.event.venue || 'Venue TBA']
                .filter(Boolean)
                .join(' · ')}
            </p>
            {!upNext.event.personal && upNext.event.authorName && (
              <p className="mt-1 break-words text-[13px] leading-snug text-white/70">
                {upNext.event.authorName}
              </p>
            )}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  haptic('light');
                  onOpenAcademics('timetable');
                }}
                className="gx-press inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-white/15 px-3 text-[14px] font-semibold text-white ring-1 ring-inset ring-white/25"
              >
                <CalendarDaysIcon className="h-4 w-4" aria-hidden="true" />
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
                  className="gx-press inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-white/15 px-3 text-[14px] font-semibold text-white ring-1 ring-inset ring-white/25"
                >
                  <MessageCircleIcon className="h-4 w-4" aria-hidden="true" />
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
                className="gx-press inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-white/15 px-3 text-[14px] font-semibold text-white ring-1 ring-inset ring-white/25"
              >
                {checkedAt ? (
                  <CheckIcon className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <QrCode className="h-4 w-4" aria-hidden="true" />
                )}
                {checkedAt ? 'Checked in' : 'Check in'}
              </button>
            </div>
          </div>
        ) : (
          <div className="relative z-[1] max-w-[30ch] pr-10 xl:max-w-[52ch] xl:pr-0">
            <div className="pr-5 xl:pr-0">
              <span className="inline-flex min-h-[28px] items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[12px] font-semibold text-white ring-1 ring-inset ring-white/25">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                Nothing scheduled ahead
              </span>
            </div>
            <p className="mt-3 break-words text-[32px] font-bold leading-[1.05] tracking-[-0.025em]">
              Your week is wide open.
            </p>
            <p className="mt-1.5 max-w-[26ch] text-[15px] leading-snug text-white/85 xl:max-w-[46ch]">
              Add lectures, tests and deadlines so Up next and Focus mode can keep you on track.
            </p>
            <button
              type="button"
              onClick={() => {
                haptic('light');
                onOpenAcademics('timetable');
              }}
              className="gx-press mt-4 inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-white/15 px-4 text-[15px] font-semibold text-white ring-1 ring-inset ring-white/25"
            >
              <PlusIcon className="h-4 w-4" aria-hidden="true" />
              Add to schedule
            </button>
          </div>
        )}
      </section>}

      {/* The source always offers Today + Timetable, including a genuine free day.
          Do not present a free-day conclusion while schedule loading has failed. */}
      {!loading && !error && <section aria-label="Today's schedule">
        <SectionTitle action="Timetable" onAction={() => onOpenAcademics('timetable')}>Today</SectionTitle>
        {todayRows.length === 0 ? (
          <div className="rounded-[22px] bg-surface px-5 py-6 text-center ring-[0.5px] ring-line">
            {/* type-allow: prototype-campus-empty — original-a R.campus free-day state */}
            <p className="font-serif text-[22px] italic leading-tight text-ink">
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
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="break-words text-[17px] font-semibold leading-snug text-ink">
                          {event.courseCode || event.title}
                          {status === 'live' && <span className="sr-only"> · Happening now</span>}
                        </p>
                      </div>
                      <p className="mt-0.5 break-words text-[13px] leading-snug text-ink-2">
                        {[event.courseCode ? event.title : '', event.venue || 'Venue TBA']
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 text-[13px] tabular-nums ${
                        isNow ? 'font-bold text-brand' : 'text-ink-2'
                      }`}
                    >
                      {event.startTime || ''}
                      {event.endTime ? ` – ${event.endTime}` : ''}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>}

      {/* Your toolkit: 6 vivid-squircle tiles (Final `.tile`) */}
      <section aria-label="Your toolkit">
        <SectionTitle>Your toolkit</SectionTitle>
        <div className="grid grid-cols-2 gap-3">
          <ToolkitTile
            onClick={onOpenNotices}
            icon={Megaphone}
            tone="orange"
            title="Notice board"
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
              body={`${courseTitle(upNext.event)} · ${checkedAt} · ${upNext.event.venue || 'Venue TBA'}. ${checkinStorageFailed ? 'Kept in memory only because device storage is unavailable.' : 'Marked on this device for this session only.'} This is not official attendance.`}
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

// Check-in state must never cross accounts on a shared device.
export const CampusView: React.FC<CampusViewProps> = props => <CampusViewBody key={props.currentUser.uid} {...props} />;
