import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  AlertCircle,
  BarChart3,
  Calculator,
  CalendarDays,
  Check,
  ChevronRight,
  Clock,
  Copy,
  Flame,
  MapPin,
  Megaphone,
  MessageCircle,
  QrCode,
  RefreshCw,
  Timer,
  Users,
  WifiOff,
} from 'lucide-react';
import { formatClock12Lower, formatCompactLevelLabel, type Announcement, type AppUser, type CalendarEvent, type ChatThread } from '../types';
import { GlassSheet, usePrefersReducedMotion } from './ui/Glass';
import { IconTile, type IconTileTone } from './ui/IconTile';
import { ListGroup, ListRow } from './ui/ListGroup';
import { SkeletonRows } from './ui/DataState';
import { StateBlock } from './ui/StateBlock';
import { Button } from './ui/Button';
import { CheckinLecturerSheet } from './checkin/CheckinLecturer';
import { StudentCheckinPage, type StudentCheckinState } from './checkin/StudentCheckinPages';
import { haptic } from '../lib/haptics';
import { fetchMyAttendanceOverview } from '../services/attendanceService';
import type { AttendanceCourse } from '../lib/attendance';
import { featureEnabled } from '../lib/featureFlags';
import {
  classifyTodayEvents,
  formatTime12,
  localDateKey,
  sortEventsChronologically,
  toMinutes,
} from '../lib/campusSchedule';
import {
  CHECKIN_CODE_LENGTH,
  CHECKIN_CODE_STEP_SECONDS,
  CHECKIN_LOCATION_PROMPT,
  checkinCountLine,
  checkinFlagNote,
  checkinSecondsLeft,
  checkinStepForTime,
  checkinWindowEndsAtMs,
  deriveCheckinCode,
  friendlyCheckinSubmitError,
  normalizeCheckinCode,
} from '../lib/classCheckinHelpers';
import {
  NO_FIX,
  checkinDeviceId,
  hasAnsweredLocationPrompt,
  readCheckinLocation,
  rememberLocationPrompt,
  type CheckinFix,
} from '../lib/checkinLocation';
import './campus.css';
import { listActiveFocusParticipants, subscribeToFocusPresence } from '../services/focusPresenceService';
import {
  closeClassCheckinSession,
  fetchClassCheckinRoster,
  isCheckinBackendUnavailableError,
  listActiveClassCheckinSessions,
  openClassCheckinSession,
  submitClassCheckin,
  type ActiveClassCheckinSession,
  type CheckinLocationState,
  type CheckinRosterResult,
  type OpenedCheckinSession,
  type SubmittedCheckinResult,
} from '../services/classCheckinService';
import { shortName } from '../lib/personName';
import { requestErrorText } from '../lib/requestError';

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
  /** Screen 383 — the student's own attendance, per course and per class. */
  onOpenAttendance?: () => void;
  onToggleRsvp?: (eventId: string) => Promise<boolean>;
  onBrowsePeople: () => void;
  onOpenChat?: (chatId: string) => void;
  onOpenFocusRoom?: () => void;
  streakDays?: number;
  hideHeader?: boolean;
}

function isTimetableClass(event: CalendarEvent): boolean {
  return Boolean(event.personal || event.eventType === 'campus_event');
}

function lecturerFromDescription(description?: string): string | null {
  const match = /(?:lecturer|instructor)\s*:\s*([^\n·,;]+)/i.exec(description || '');
  return match?.[1]?.trim() || null;
}

function firstName(user: AppUser): string {
  return shortName(user.fullName, 'there');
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
  onOpenAttendance,
  onOpenChat,
  onOpenFocusRoom,
  streakDays = 0,
  hideHeader = false,
}) => {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [selectedDate, setSelectedDate] = useState(() => localDateKey());
  const [checkinOpen, setCheckinOpen] = useState(false);
  /** The design has no Reports link on the lecturer's start page; this door is it. */
  const [checkinStep, setCheckinStep] = useState<'start' | 'reports'>('start');
  const [liveSessions, setLiveSessions] = useState<ActiveClassCheckinSession[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(false);
  const [checkinBackendUnavailable, setCheckinBackendUnavailable] = useState(false);
  const [checkinCodeDraft, setCheckinCodeDraft] = useState('');
  const [checkinSubmitting, setCheckinSubmitting] = useState(false);
  const [checkinError, setCheckinError] = useState<string | null>(null);
  const [checkinResult, setCheckinResult] = useState<SubmittedCheckinResult | null>(null);
  const [locationFix, setLocationFix] = useState<CheckinFix>(NO_FIX);
  const [locationAsked, setLocationAsked] = useState(() => hasAnsweredLocationPrompt(currentUser.uid));
  const [focusClassmates, setFocusClassmates] = useState(0);
  const [farExplained, setFarExplained] = useState(false);
  const [courseStreak, setCourseStreak] = useState(0);
  /** A state the student navigated to inside the check-in page (why, attendance…). */
  const [studentState, setStudentState] = useState<'why' | 'attendance' | 'entry' | null>(null);
  /** The server said the window closed on the code the student just sent. */
  const [closedCheckin, setClosedCheckin] = useState(false);
  /** The phone's own connection, so 381's no-network card is a real state. */
  const [isOnline, setIsOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine !== false));
  const [attendanceCourses, setAttendanceCourses] = useState<AttendanceCourse[]>([]);
  const [askedLecturer, setAskedLecturer] = useState(false);
  const streaksPointsOn = featureEnabled('streaks_points');

  // A class rep is never a lecturer: only the course lecturer opens a session,
  // with an admin or HOD allowed to open or correct one — every such action is
  // written to the session log by the server.
  const canManageCheckin = ['lecturer', 'dept_admin', 'faculty_admin', 'founder'].includes(currentUser.role);

  useEffect(() => {
    const onOpenCheckin = () => setCheckinOpen(true);
    window.addEventListener('gsu:open-checkin', onOpenCheckin);
    return () => window.removeEventListener('gsu:open-checkin', onOpenCheckin);
  }, []);

  useEffect(() => {
    const up = () => setIsOnline(true);
    const down = () => setIsOnline(false);
    window.addEventListener('online', up);
    window.addEventListener('offline', down);
    return () => {
      window.removeEventListener('online', up);
      window.removeEventListener('offline', down);
    };
  }, []);

  const refreshLiveSessions = React.useCallback(async () => {
    setSessionsLoading(true);
    setCheckinError(null);
    try {
      const items = await listActiveClassCheckinSessions();
      setLiveSessions(items);
      setCheckinBackendUnavailable(false);
    } catch (err) {
      if (isCheckinBackendUnavailableError(err)) {
        setCheckinBackendUnavailable(true);
      } else {
        setCheckinError(requestErrorText(err, 'Could not load active check-in sessions.'));
      }
    } finally {
      setSessionsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!checkinOpen) return;
    void refreshLiveSessions();
  }, [checkinOpen, refreshLiveSessions]);

  // The tile has to know whether a real session is open before it is tapped, so
  // the list is read on mount and re-read while Campus is on screen. Nothing here
  // asks for location: that only happens after Check in is tapped.
  useEffect(() => {
    void refreshLiveSessions();
    const timer = window.setInterval(() => void refreshLiveSessions(), 60_000);
    return () => window.clearInterval(timer);
  }, [refreshLiveSessions]);

  useEffect(() => {
    if (checkinOpen) return;
    setCheckinResult(null);
    setCheckinError(null);
    setCheckinCodeDraft('');
    setClosedCheckin(false);
    setFarExplained(false);
    setCourseStreak(0);
  }, [checkinOpen]);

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

  /** The design's line for 381: the class that is next, in words. */
  const nextClassLine = useMemo(() => {
    if (!nextClass) return 'Your next class will appear here when it’s on your timetable.';
    const when = nextClass.date === todayKey
      ? ''
      : ` on ${new Date(`${nextClass.date}T00:00:00`).toLocaleDateString('en-US', { weekday: 'long' })}`;
    const start = formatTime12(nextClass.startTime);
    const code = nextClass.courseCode || nextClass.title.split('·')[0].trim();
    return `Next: ${code}${when}${start ? ` at ${start}` : ''}${nextClass.venue ? ` in ${nextClass.venue}` : ''}`;
  }, [nextClass, todayKey]);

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

  const courseTitle = (event: CalendarEvent) =>
    event.courseCode ? `${event.courseCode} · ${event.title}` : event.title;
  const openCalendar = onOpenCalendar ?? (() => onOpenAcademics('timetable'));
  const greeting = greetingFor(now.getHours());
  const hasCachedSchedule = calendarEvents.length > 0;
  const scheduleMessage = !isOnline && !hasCachedSchedule
    ? 'Campus is offline'
    : loading && isOnline && !hasCachedSchedule
      ? 'Loading today’s classes…'
      : error && isOnline && !hasCachedSchedule
        ? 'Today’s class count is unavailable'
        : `${todaysClasses.length} ${todaysClasses.length === 1 ? 'class' : 'classes'} today`;


  /**
   * The student's own live session: a real session the lecturer has opened for
   * the class that is next on their timetable. Nothing else turns the Campus tile
   * on — not a stale local mark, not a session for another class.
   */
  const studentSession = useMemo(() => {
    const own = liveSessions.filter((session) => !session.is_creator);
    if (!own.length) return null;
    const code = nextClass?.courseCode?.replace(/\s+/g, '').toLowerCase();
    if (!code) return own[0];
    return (
      own.find((session) => session.course_code.replace(/\s+/g, '').toLowerCase() === code) ?? null
    );
  }, [liveSessions, nextClass]);

  /** The record this account holds for that session, from the server. */
  const myRecord = checkinResult
    ? {
        status: checkinResult.status,
        checked_in_at: checkinResult.checked_in_at,
        flag: checkinResult.flag,
        distance_m: checkinResult.distance_m,
        attendee_count: checkinResult.attendee_count,
        expected_count: checkinResult.expected_count,
      }
    : studentSession?.my_record
      ? {
          status: studentSession.my_record.status,
          checked_in_at: studentSession.my_record.checked_in_at,
          flag: studentSession.my_record.flag,
          distance_m: studentSession.my_record.distance_m,
          attendee_count: studentSession.attendee_count,
          expected_count: studentSession.expected_count,
        }
      : null;

  /**
   * Exactly one of 381's four states, chosen from the real session — a student
   * never sees the design's four-card sheet, which is a family, not a page.
   */
  const studentCheckinState: StudentCheckinState =
    studentState ??
    (checkinResult
      ? checkinResult.flag === 'far_from_room'
        ? 'far'
        : 'success'
      : closedCheckin
        ? 'closed'
        : myRecord
          ? 'checked-in'
          : checkinError
            ? 'wrong'
            : !isOnline || checkinBackendUnavailable
              ? 'offline'
              : studentSession
                ? 'entry'
                : 'no-class');

  /** Ask the device once the student has agreed to the card. Never on mount. */
  const takeLocationFix = async (uid: string) => {
    rememberLocationPrompt(uid);
    setLocationAsked(true);
    setLocationFix({ ...NO_FIX, state: 'unavailable' });
    const fix = await readCheckinLocation();
    setLocationFix(fix);
  };

  const loadAttendance = async () => {
    try {
      const overview = await fetchMyAttendanceOverview();
      setAttendanceCourses(overview.courses);
    } catch {
      setAttendanceCourses([]);
    }
  };

  /**
   * 382: the student asks the lecturer to accept a flagged record.
   *
   * There is no student-side write for this yet, and the flagged record is
   * already on the lecturer's list, so the tap only remembers that the ask was
   * made and says so. Nothing is sent that the server cannot record.
   */
  const askLecturerToAccept = () => {
    haptic('success');
    setAskedLecturer(true);
  };

  const declineLocation = () => {
    rememberLocationPrompt(currentUser.uid);
    setLocationAsked(true);
    setLocationFix({ ...NO_FIX, state: 'not_now' });
  };

  const submitCode = async (code: string) => {
    if (!studentSession || checkinSubmitting) return;
    setCheckinSubmitting(true);
    setCheckinError(null);
    try {
      const res = await submitClassCheckin({
        sessionId: studentSession.id,
        code,
        deviceId: checkinDeviceId(),
        location: (locationFix.state === 'off' ? 'not_now' : locationFix.state) as CheckinLocationState,
        lat: locationFix.lat,
        lng: locationFix.lng,
        accuracyM: locationFix.accuracyM,
      });
      haptic('success');
      setCheckinResult(res);
      setCheckinCodeDraft('');
      setFarExplained(false);
      void fetchMyAttendanceOverview()
        .then((overview) => {
          const course = overview.courses.find((row) => row.course_code === studentSession.course_code);
          setCourseStreak(course?.current_streak ?? 0);
        })
        .catch(() => setCourseStreak(0));
      setLiveSessions((prev) =>
        prev.map((session) =>
          session.id === res.session_id
            ? {
                ...session,
                attendee_count: res.attendee_count,
                my_record: {
                  status: res.status,
                  checked_in_at: res.checked_in_at,
                  flag: res.flag,
                  distance_m: res.distance_m,
                },
              }
            : session,
        ),
      );
    } catch (err) {
      haptic('warning');
      // The digits stay on screen, in red: the design shows what was typed so the
      // student can see it was a code and not a typing mistake.
      const message = friendlyCheckinSubmitError(err) || 'Could not submit class check-in.';
      // A closed window is its own state (381), not a wrong code (388).
      if (/check-in has ended/i.test(message)) setClosedCheckin(true);
      setCheckinError(message);
    } finally {
      setCheckinSubmitting(false);
    }
  };

  const handleSubmitLiveCheckin = (e: React.FormEvent) => {
    e.preventDefault();
    const code = normalizeCheckinCode(checkinCodeDraft);
    if (code.length !== CHECKIN_CODE_LENGTH) {
      setCheckinError('Enter the 6 character code shown by your lecturer.');
      return;
    }
    void submitCode(code);
  };

  /** The design auto-submits when the last box is filled. */
  const handleCodeChange = (value: string) => {
    const next = normalizeCheckinCode(value).slice(0, CHECKIN_CODE_LENGTH);
    setCheckinCodeDraft(next);
    if (checkinError) setCheckinError(null);
    if (next.length === CHECKIN_CODE_LENGTH && !checkinSubmitting) void submitCode(next);
  };

  const reduceMotion = usePrefersReducedMotion();
  return (
    <div className="campus-root">
      {!hideHeader && (
        <div className="campus-local-header">
          <h1>Campus</h1>
        </div>
      )}

      {!isOnline && (
        <div
          className="mx-auto mb-3 flex w-full max-w-[720px] flex-wrap items-center justify-between gap-3 rounded-[18px] border border-line bg-surface px-4 py-2.5 text-[13px] text-ink-2"
          role="status"
        >
          <span className="inline-flex min-w-0 flex-1 items-center gap-2">
            <WifiOff className="h-4 w-4 shrink-0 text-gold-ink" aria-hidden="true" />
            <span className="min-w-0">
              {hasCachedSchedule
                ? 'Showing saved campus data. Reconnect to refresh.'
                : 'You are offline. Campus will show here when you have signal.'}
            </span>
          </span>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="min-h-[44px] rounded-full bg-ink px-4 text-[13px] font-bold text-bg"
            >
              Try again
            </button>
          )}
        </div>
      )}
      {isOnline && loading && !hasCachedSchedule && !error && (
        <div className="campus-loading"><SkeletonRows label="Loading campus schedule…" rows={2} variant="rows" /></div>
      )}
      {isOnline && error && !hasCachedSchedule && (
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
                  : !isOnline && !hasCachedSchedule
                    ? 'CAMPUS OFFLINE'
                    : loading && isOnline && !hasCachedSchedule
                      ? 'SCHEDULE LOADING'
                      : error && isOnline && !hasCachedSchedule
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
              {studentSession || canManageCheckin ? (
                <button
                  type="button"
                  className="hero-action-primary min-h-[44px]"
                  aria-label={
                    studentSession
                      ? `Check in to ${studentSession.course_code}${studentSession.uses_location ? ', location on' : ''}`
                      : 'Open class check-in'
                  }
                  onClick={() => {
                    haptic('light');
                    setCheckinStep('start');
                    setCheckinOpen(true);
                  }}
                >
                  {studentSession?.uses_location ? <MapPin aria-hidden="true" /> : <QrCode aria-hidden="true" />}
                  <span className="hero-action-label">
                    {myRecord
                      ? `Checked in · ${checkinCountLine(myRecord.attendee_count, myRecord.expected_count)}`
                      : studentSession
                        ? 'Check in'
                        : canManageCheckin
                          ? 'Host check-in'
                          : 'Check in'}
                  </span>
                </button>
              ) : (
                <p className="hero-no-class" data-testid="checkin-no-class">
                  Check-in opens when your lecturer starts it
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

        {loading && isOnline && !hasCachedSchedule ? (
          <div className="campus-loading"><SkeletonRows label="Loading classes for this day…" rows={2} variant="rows" /></div>
        ) : (error || !isOnline) && !hasCachedSchedule ? null : selectedClasses.length === 0 ? (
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
          {onOpenAttendance && (
            <Door icon={Flame} tone="green" title="My attendance" subtitle="Per course and class" onClick={onOpenAttendance} />
          )}
          {canManageCheckin && (
            <Door
              icon={BarChart3}
              tone="blue"
              title="Attendance reports"
              subtitle="Sessions and students"
              onClick={() => {
                haptic('light');
                setCheckinStep('reports');
                setCheckinOpen(true);
              }}
            />
          )}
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

      {checkinOpen && !canManageCheckin && (locationAsked || !studentSession || (studentCheckinState !== 'entry' && studentCheckinState !== 'wrong')) && (
        <StudentCheckinPage
          state={studentCheckinState}
          session={studentSession}
          record={myRecord}
          code={checkinCodeDraft}
          onChangeCode={handleCodeChange}
          error={checkinError}
          submitting={checkinSubmitting}
          // The tiles count down to the next 20 second rotation, not to the end of
          // the session: "Code changes in Ns" is about the code on the board.
          secondsLeft={checkinSecondsLeft(Date.now())}
          /* The design always shows the streak chip; the number is the student's
             real run of attended classes, and a check-in just made counts as one. */
          streak={Math.max(1, courseStreak)}
          points={10}
          attendance={attendanceCourses}
          askedLecturer={askedLecturer}
          onClose={() => {
            setStudentState(null);
            setCheckinOpen(false);
          }}
          onDone={() => {
            setStudentState(null);
            setCheckinOpen(false);
          }}
          onWhy={() => setStudentState('why')}
          onAskLecturer={askLecturerToAccept}
          onOpenAttendance={() => {
            void loadAttendance();
            setStudentState('attendance');
          }}
          onScan={() => undefined}
          nextClassLine={nextClassLine}
          onRetry={() => {
            setCheckinError(null);
            setClosedCheckin(false);
            setStudentState('entry');
          }}
          /* 381's Try again reloads the session; it never jumps to the code
             page, which a student with no live class cannot use. */
          onRetrySession={() => {
            setCheckinError(null);
            setClosedCheckin(false);
            void refreshLiveSessions();
          }}
          onOpenTimetable={() => {
            setStudentState(null);
            setCheckinOpen(false);
            onOpenAcademics('timetable');
          }}
        />
      )}

      {/* The pre-prompt belongs to typing a code, not to a state card. */}
      {checkinOpen && !canManageCheckin && !locationAsked && studentSession &&
        (studentCheckinState === 'entry' || studentCheckinState === 'wrong') && (
        <div className="fixed inset-0 z-[65] flex items-end bg-black/40 p-4">
          <div className="w-full rounded-[22px] bg-surface p-4 text-ink">
            <p className="text-[14px] leading-[1.4]">{CHECKIN_LOCATION_PROMPT}</p>
            <div className="mt-3 flex gap-2">
              <Button className="flex-1" onClick={() => void takeLocationFix(currentUser.uid)}>
                Allow location
              </Button>
              <Button variant="gray" className="flex-1" onClick={declineLocation}>
                Not now
              </Button>
            </div>
          </div>
        </div>
      )}

      <CheckinLecturerSheet
        open={checkinOpen && canManageCheckin}
        onClose={() => {
          setCheckinOpen(false);
          setCheckinStep('start');
        }}
        currentUser={currentUser}
        initialStep={checkinStep}
      />
    </div>
  );
};

export const CampusView: React.FC<CampusViewProps> = (props) => (
  <CampusViewBody key={props.currentUser.uid} {...props} />
);
