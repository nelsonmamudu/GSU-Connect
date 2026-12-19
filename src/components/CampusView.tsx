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
  QrCode,
  Timer,
  Users,
} from 'lucide-react';
import type { Announcement, AppUser, CalendarEvent, ChatThread } from '../types';
import { GlassSheet } from './ui/Glass';
import { IconTile, type IconTileTone } from './ui/IconTile';
import { ListGroup, ListRow } from './ui/ListGroup';
import { SkeletonRows } from './ui/DataState';
import { StateBlock } from './ui/StateBlock';
import { haptic } from '../lib/haptics';
import {
  classifyTodayEvents,
  formatTime12,
  localDateKey,
  sortEventsChronologically,
  toMinutes,
} from '../lib/campusSchedule';
import './campus.css';
import { listActiveFocusParticipants, subscribeToFocusPresence } from '../services/focusPresenceService';

export type CampusToolSection = 'timetable' | 'materials' | 'gpa' | 'partners';

interface CampusViewProps {
  currentUser: AppUser;
  /** Already-loaded calendar events (merged with personal schedule + RSVPs). */
  calendarEvents?: CalendarEvent[];
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  announcements?: Announcement[];
  unreadNotices?: number;
  approvedUsers?: AppUser[];
  chats?: ChatThread[];
  onlineUserIds?: Set<string>;
  resourceCount?: number;
  onOpenNotices: () => void;
  onOpenAcademics: (section?: CampusToolSection) => void;
  onOpenCalendar?: () => void;
  onToggleRsvp?: (eventId: string) => Promise<boolean>;
  onBrowsePeople: () => void;
  onOpenChat?: (chatId: string) => void;
  onOpenFocusRoom?: () => void;
  streakDays?: number;
  hideHeader?: boolean;
}

const checkinsKey = (uid: string) => `gsu_class_checkins_${uid}`;

function readCheckins(uid: string): Record<string, string> {
  try {
    const raw = window.sessionStorage.getItem(checkinsKey(uid));
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' && parsed !== null
      ? (parsed as Record<string, string>)
      : {};
  } catch {
    return {};
  }
}

function isTimetableClass(event: CalendarEvent): boolean {
  return Boolean(event.personal || event.eventType === 'campus_event');
}

function lecturerFromDescription(description?: string): string | null {
  const match = /(?:lecturer|instructor)\s*:\s*([^\n·,;]+)/i.exec(description || '');
  return match?.[1]?.trim() || null;
}

function firstName(user: AppUser): string {
  return user.fullName.trim().split(/\s+/)[0] || 'there';
}

function greetingFor(hour: number): string {
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function weekStarting(date: Date): Date {
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  return monday;
}

function displayDate(date: Date, options: Intl.DateTimeFormatOptions): string {
  return date.toLocaleDateString(undefined, options);
}

function startEnd(event: CalendarEvent): string {
  const start = formatTime12(event.startTime);
  const end = formatTime12(event.endTime);
  return start && end ? `${start} – ${end}` : start || end;
}

function scheduleClassForNow(event: CalendarEvent, now: Date): 'live' | 'upcoming' | 'past' {
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const start = toMinutes(event.startTime) ?? 0;
  const parsedEnd = toMinutes(event.endTime);
  const end = parsedEnd !== null && parsedEnd > start ? parsedEnd : start + 60;
  if (nowMinutes >= end) return 'past';
  if (nowMinutes >= start) return 'live';
  return 'upcoming';
}

function Door({
  icon: Icon,
  tone,
  title,
  subtitle,
  iconClassName = '',
  onClick,
}: {
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' | 'false' }>;
  tone: IconTileTone;
  title: string;
  subtitle?: string;
  iconClassName?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className="door min-h-[116px]"
      onClick={() => {
        haptic('light');
        onClick();
      }}
    >
      <IconTile icon={Icon} tone={tone} size="lg" className={`itile ${iconClassName}`} />
      <span className="door-copy">
        <span className="door-title">{title}</span>
        {subtitle && <span className="door-subtitle">{subtitle}</span>}
      </span>
    </button>
  );
}

const CampusViewBody: React.FC<CampusViewProps> = ({
  currentUser,
  calendarEvents = [],
  loading = false,
  error = null,
  onRetry,
  unreadNotices = 0,
  chats = [],
  onOpenNotices,
  onOpenAcademics,
  onOpenCalendar,
  onOpenChat,
  onOpenFocusRoom,
  streakDays = 0,
  hideHeader = false,
}) => {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [selectedDate, setSelectedDate] = useState(() => localDateKey());
  const [checkinOpen, setCheckinOpen] = useState(false);
  const [checkinStorageFailed, setCheckinStorageFailed] = useState(false);
  const [checkins, setCheckins] = useState<Record<string, string>>(() => readCheckins(currentUser.uid));
  const [focusClassmates, setFocusClassmates] = useState(0);

  useEffect(() => {
    let active = true;
    const refresh = () => {
      void listActiveFocusParticipants().then((people) => {
        if (active) setFocusClassmates(people.filter((person) => person.uid !== currentUser.uid).length);
      }).catch(() => { if (active) setFocusClassmates(0); });
    };
    refresh();
    const unsubscribe = subscribeToFocusPresence(refresh);
    return () => { active = false; unsubscribe(); };
  }, [currentUser.uid]);

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const now = useMemo(() => new Date(nowMs), [nowMs]);
  const todayKey = localDateKey(now);
  const currentWeekStart = useMemo(() => weekStarting(now), [now]);
  const weekDays = useMemo(
    () => Array.from({ length: 7 }, (_, index) => {
      const date = new Date(currentWeekStart);
      date.setDate(date.getDate() + index);
      return { date, key: localDateKey(date) };
    }),
    [currentWeekStart],
  );

  useEffect(() => {
    const keys = new Set(weekDays.map((day) => day.key));
    if (!keys.has(selectedDate)) setSelectedDate(todayKey);
  }, [selectedDate, todayKey, weekDays]);

  const timetableClasses = useMemo(
    () => sortEventsChronologically(calendarEvents.filter(isTimetableClass)),
    [calendarEvents],
  );
  const todaysClasses = useMemo(
    () => timetableClasses.filter((event) => event.date === todayKey),
    [timetableClasses, todayKey],
  );
  const selectedClasses = useMemo(
    () => timetableClasses.filter((event) => event.date === selectedDate),
    [timetableClasses, selectedDate],
  );
  const classDates = useMemo(
    () => new Set(timetableClasses.map((event) => event.date)),
    [timetableClasses],
  );
  const todayRows = useMemo(
    () => classifyTodayEvents(todaysClasses, now),
    [todaysClasses, now],
  );

  const nextClass = useMemo(() => {
    const nowMinutes = now.getHours() * 60 + now.getMinutes();
    const liveToday = todaysClasses.find((event) => scheduleClassForNow(event, now) === 'live');
    if (liveToday) return liveToday;
    const upcomingToday = todaysClasses.find((event) => (toMinutes(event.startTime) ?? -1) > nowMinutes);
    if (upcomingToday) return upcomingToday;
    return timetableClasses.find((event) => event.date > todayKey) ?? null;
  }, [now, todayKey, timetableClasses, todaysClasses]);

  const minutesUntilNextClass = useMemo(() => {
    if (!nextClass || nextClass.date !== todayKey || scheduleClassForNow(nextClass, now) === 'live') return null;
    const start = toMinutes(nextClass.startTime);
    if (start === null) return null;
    const minutes = start - (now.getHours() * 60 + now.getMinutes());
    return minutes >= 0 ? minutes : null;
  }, [nextClass, now, todayKey]);

  const classChat = useMemo(() => {
    const matching = (chat: ChatThread) =>
      chat.type === 'department' &&
      chat.department === currentUser.department &&
      (!chat.level || chat.level === currentUser.level);
    const matchingRooms = chats.filter(matching);
    if (!matchingRooms.length) return null;
    if (nextClass?.courseCode) {
      const code = nextClass.courseCode.replace(/\s+/g, '').toLowerCase();
      const exact = matchingRooms.find((chat) =>
        [chat.radarCourseCode, chat.name]
          .filter(Boolean)
          .some((value) => value!.replace(/\s+/g, '').toLowerCase().includes(code)),
      );
      if (exact) return exact;
    }
    return matchingRooms[0];
  }, [chats, currentUser.department, currentUser.level, nextClass]);

  const checkinKey = nextClass ? `${nextClass.id}:${nextClass.date}` : '';
  const checkedAt = checkinKey ? checkins[checkinKey] : undefined;
  const courseTitle = (event: CalendarEvent) =>
    event.courseCode ? `${event.courseCode} · ${event.title}` : event.title;
  const openCalendar = onOpenCalendar ?? (() => onOpenAcademics('timetable'));
  const greeting = greetingFor(now.getHours());
  const scheduleMessage = loading && calendarEvents.length === 0
    ? 'Loading today’s classes…'
    : error && calendarEvents.length === 0
      ? 'Today’s class count is unavailable'
      : `${todaysClasses.length} ${todaysClasses.length === 1 ? 'class' : 'classes'} today`;

  const doCheckin = () => {
    if (!nextClass || !checkinKey) return;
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
    <div className="campus-root">
      {!hideHeader && (
        <div className="campus-local-header">
          <h1>Campus</h1>
        </div>
      )}

      {loading && calendarEvents.length === 0 && !error && (
        <div className="campus-loading"><SkeletonRows label="Loading campus schedule…" rows={2} variant="rows" /></div>
      )}
      {error && calendarEvents.length === 0 && (
        <div className="campus-error" role="status">
          <StateBlock
            kind="error"
            title="Could not load campus schedule"
            body={error}
            actionLabel={onRetry ? 'Try again' : undefined}
            onAction={onRetry}
          />
        </div>
      )}

      <section className="hero" aria-label="Up next">
        <div className="hero-content">
          <div className="hero-greeting">
            <p className="hero-greeting-line">{greeting}, {firstName(currentUser)}</p>
            <p className="hero-class-count">{scheduleMessage}</p>
          </div>

          <div className="hero-class-panel">
            <div className="hero-status">
              <span className="hero-pulse" aria-hidden="true" />
              <span>
                {nextClass
                  ? scheduleClassForNow(nextClass, now) === 'live'
                    ? 'HAPPENING NOW'
                    : `UP NEXT${minutesUntilNextClass !== null ? ` · IN ${minutesUntilNextClass} MIN` : ''}`
                  : loading && calendarEvents.length === 0
                    ? 'SCHEDULE LOADING'
                    : error && calendarEvents.length === 0
                      ? 'SCHEDULE UNAVAILABLE'
                      : 'NO UPCOMING CLASS'}
              </span>
            </div>
            {nextClass ? (
              <>
                <p className="hero-course-code">{courseTitle(nextClass)}</p>
                <p className="hero-class-meta">
                  {[nextClass.venue || '', lecturerFromDescription(nextClass.description) || '']
                    .filter(Boolean)
                    .concat(startEnd(nextClass) ? [startEnd(nextClass)] : [])
                    .join(' · ')}
                </p>
              </>
            ) : (
              <p className="hero-no-class">Your next class will appear here when it’s on your timetable.</p>
            )}
            <div className="hero-actions">
              {nextClass ? (
                <button
                  type="button"
                  className="hero-action-primary min-h-[44px]"
                  aria-label={`Check in to ${nextClass.courseCode || nextClass.title}`}
                  onClick={() => {
                    haptic('light');
                    setCheckinOpen(true);
                  }}
                >
                  <QrCode aria-hidden="true" />
                  <span className="hero-action-label">Check in</span>
                </button>
              ) : (
                <p className="hero-no-class" data-testid="checkin-no-class">
                  No class to check in right now
                </p>
              )}
              {classChat && onOpenChat && (
                <button
                  type="button"
                  className="hero-action-glass min-h-[44px]"
                  aria-label="Open class chat"
                  onClick={() => {
                    haptic('light');
                    onOpenChat(classChat.id);
                  }}
                >
                  <MessageCircle aria-hidden="true" />
                  <span className="hero-action-label">Class chat</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="campus-section" aria-label="This week">
        <div className="sect">
          <h2>This week</h2>
          <button type="button" onClick={() => { haptic('light'); onOpenAcademics('timetable'); }}>
            See timetable
          </button>
        </div>
        <div className="week" role="group" aria-label="Choose a day this week">
          {weekDays.map(({ date, key }) => {
            const selected = key === selectedDate;
            const hasClasses = classDates.has(key);
            const weekday = displayDate(date, { weekday: 'short' });
            return (
              <button
                type="button"
                key={key}
                className={`week-day min-h-[70px] hit-44${selected ? ' selected' : ''}`}
                aria-pressed={selected}
                aria-label={`${displayDate(date, { weekday: 'long', month: 'long', day: 'numeric' })}${hasClasses ? ', classes scheduled' : ', no classes scheduled'}`}
                onClick={() => {
                  haptic('selection');
                  setSelectedDate(key);
                }}
              >
                <span className="week-letter">{weekday.slice(0, 1)}</span>
                <span className="week-number">{date.getDate()}</span>
                <span className={`week-dot${hasClasses ? ' visible' : ''}`} aria-hidden="true" />
              </button>
            );
          })}
        </div>

        {loading && calendarEvents.length === 0 ? (
          <div className="campus-loading"><SkeletonRows label="Loading classes for this day…" rows={2} variant="rows" /></div>
        ) : error && calendarEvents.length === 0 ? null : selectedClasses.length === 0 ? (
          <div className="empty-day">
            <h3>No classes on {displayDate(new Date(`${selectedDate}T00:00:00`), { weekday: 'long' })}</h3>
            <p>A good day for the library.</p>
          </div>
        ) : (
          <div className="tl" aria-label={`Classes on ${displayDate(new Date(`${selectedDate}T00:00:00`), { weekday: 'long' })}`}>
            {selectedClasses.map((event) => {
              const todayRow = selectedDate === todayKey
                ? todayRows.find((row) => row.event.id === event.id)
                : undefined;
              const isNow = todayRow?.status === 'live' || todayRow?.status === 'next';
              const isDone = todayRow?.status === 'done';
              const lecturer = lecturerFromDescription(event.description);
              return (
                <article key={event.id} className={`ev${isNow ? ' now' : ''}${isDone ? ' done' : ''}`}>
                  <p className="ev-time">{startEnd(event)}</p>
                  <h3 className="ev-title">{courseTitle(event)}</h3>
                  <p className="ev-meta">
                    {[event.venue || '', lecturer || ''].filter(Boolean).join(' · ') || 'Venue or lecturer not listed'}
                  </p>
                  {isNow && <span className="sr-only">Current or next class</span>}
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="campus-section" aria-label="Do more">
        <div className="sect"><h2>Do more</h2></div>
        <div className="grid2">
          <Door icon={Megaphone} tone="green" title="Notice Board" subtitle={unreadNotices > 0 ? `${unreadNotices} new` : undefined} onClick={onOpenNotices} />
          <Door icon={Clock} tone="blue" title="Timetable" subtitle={`Today: ${todaysClasses.length} ${todaysClasses.length === 1 ? 'class' : 'classes'}`} onClick={() => onOpenAcademics('timetable')} />
          <Door icon={BookOpen} tone="purple" title="Library" subtitle="Past questions" onClick={() => onOpenAcademics('materials')} />
          <Door icon={Calculator} tone="orange" title="GPA calculator" subtitle="Plan your CGPA" onClick={() => onOpenAcademics('gpa')} />
          <Door icon={CalendarDays} tone="red" title="Calendar" subtitle="Exams & events" iconClassName="calendar-pink" onClick={openCalendar} />
          <Door icon={Users} tone="teal" title="Study partners" subtitle="Find a buddy" onClick={() => onOpenAcademics('partners')} />
        </div>
      </section>

      {onOpenFocusRoom && (
        <button
          type="button"
          className="focus-door min-h-[80px]"
          onClick={() => {
            haptic('medium');
            onOpenFocusRoom();
          }}
        >
          <span className="focus-icon"><Timer aria-hidden="true" /></span>
          <span className="focus-copy">
            <span className="focus-title">Focus room</span>
            <span className="focus-subtitle">25-minute study sprints.{focusClassmates > 0 ? ` ${focusClassmates} ${focusClassmates === 1 ? 'classmate' : 'classmates'} focusing now` : ''}</span>
          </span>
          <ChevronRight className="focus-chevron" aria-hidden="true" />
        </button>
      )}

      <section className="streak-card" aria-label="Study streak">
        <span className="streak-icon"><Flame aria-hidden="true" /></span>
        <div className="streak-main">
          <div className="streak-heading">
            <h2>{streakDays}-day study streak</h2>
          </div>
          <div
            className="prog"
            role="progressbar"
            aria-label="Progress toward a seven-day study streak"
            aria-valuemin={0}
            aria-valuemax={7}
            aria-valuenow={Math.min(Math.max(streakDays, 0), 7)}
          >
            <span style={{ width: `${Math.min(Math.max(streakDays, 0) / 7 * 100, 100)}%` }} />
          </div>
          <p>Streaks reward studying, never scrolling.</p>
        </div>
      </section>

      <GlassSheet
        open={checkinOpen}
        onClose={() => setCheckinOpen(false)}
        title="Class check-in"
        subtitle={nextClass ? courseTitle(nextClass) : 'No class scheduled'}
      >
        {nextClass && (
          checkedAt ? (
            <StateBlock
              icon={Check}
              title="You're checked in"
              body={`${courseTitle(nextClass)} · ${checkedAt} · ${nextClass.venue || 'Venue TBA'}. ${checkinStorageFailed ? 'Kept in memory only because device storage is unavailable.' : 'Marked on this device for this session only.'} This is not official attendance.`}
              actionLabel="Done"
              onAction={() => setCheckinOpen(false)}
            />
          ) : (
            <div className="checkin-sheet-content">
              <div className="checkin-code">
                <div className="checkin-frame"><QrCode aria-hidden="true" /></div>
                <p>Show this screen to your lecturer or class rep</p>
              </div>
              <ListGroup>
                <ListRow
                  icon={MapPin}
                  tone="green"
                  title={nextClass.venue || 'Venue to be announced'}
                  subtitle={startEnd(nextClass)}
                />
              </ListGroup>
              <button type="button" className="checkin-confirm min-h-[50px]" onClick={doCheckin}>
                <Check aria-hidden="true" />
                Check in{nextClass.courseCode ? ` to ${nextClass.courseCode}` : ''}
              </button>
              <p className="checkin-disclaimer">
                Saved on this device for this session. Official attendance is confirmed by your department.
              </p>
            </div>
          )
        )}
      </GlassSheet>
    </div>
  );
};

export const CampusView: React.FC<CampusViewProps> = (props) => (
  <CampusViewBody key={props.currentUser.uid} {...props} />
);
