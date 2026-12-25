import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  AlertCircle,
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
} from 'lucide-react';
import { formatClock12Lower, formatCompactLevelLabel, type Announcement, type AppUser, type CalendarEvent, type ChatThread } from '../types';
import { GlassSheet, usePrefersReducedMotion } from './ui/Glass';
import { IconTile, type IconTileTone } from './ui/IconTile';
import { ListGroup, ListRow } from './ui/ListGroup';
import { SkeletonRows } from './ui/DataState';
import { StateBlock } from './ui/StateBlock';
import { Button } from './ui/Button';
import { haptic } from '../lib/haptics';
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
  CHECKIN_CORRECTION_COPY,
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

/**
 * The lecturer side of the rotating check-in code.
 *
 * The creator holds the per-session secret, so this component derives each
 * 20 second code locally with no round trip. The server clock anchor
 * (server_now_ms) keeps the countdown right even when this device clock is
 * wrong. Students never receive the secret. The tick lives here so the
 * 250ms updates re-render only this small subtree, not the whole campus.
 */
function HostRotatingCheckinCode({
  session,
  active,
  reduceMotion,
  rosterLoading,
  onRefreshRoster,
}: {
  session: OpenedCheckinSession;
  active: boolean;
  reduceMotion: boolean;
  rosterLoading: boolean;
  onRefreshRoster: () => void;
}) {
  const [tickMs, setTickMs] = useState(() => Date.now());
  const [derived, setDerived] = useState<{ sessionId: string; step: number; code: string } | null>(null);
  const [codeCopied, setCodeCopied] = useState(false);
  const clockOffsetRef = useRef(0);
  const refreshedForStepRef = useRef<number | null>(null);
  const hostSessionSecret = session.code_secret ?? null;
  const hostSessionServerNowMs = session.server_now_ms ?? null;
  const hostSessionCodeStep = session.code_step ?? null;

  useEffect(() => {
    if (typeof hostSessionServerNowMs === 'number') {
      clockOffsetRef.current = hostSessionServerNowMs - Date.now();
    }
  }, [session.id, hostSessionServerNowMs]);

  useEffect(() => {
    if (!active) return;
    setTickMs(Date.now());
    const timer = window.setInterval(() => setTickMs(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, [active, session.id]);

  const adjustedNowMs = tickMs + clockOffsetRef.current;
  const hostStep = checkinStepForTime(adjustedNowMs);
  const hostSecondsLeft = checkinSecondsLeft(adjustedNowMs);
  const hostCountdownFraction = Math.min(
    1,
    Math.max(0, (checkinWindowEndsAtMs(hostStep) - adjustedNowMs) / (CHECKIN_CODE_STEP_SECONDS * 1000)),
  );
  const hostRingCircumference = 2 * Math.PI * 18;
  const hostDisplayCode =
    derived && derived.sessionId === session.id && derived.step === hostStep ? derived.code : session.code;

  useEffect(() => {
    setCodeCopied(false);
  }, [session.id, hostStep]);

  useEffect(() => {
    if (!hostSessionSecret) {
      setDerived(null);
      return;
    }
    let cancelled = false;
    void deriveCheckinCode(hostSessionSecret, hostStep)
      .then((code) => {
        if (!cancelled) setDerived({ sessionId: session.id, step: hostStep, code });
      })
      .catch(() => {
        if (!cancelled) setDerived(null);
      });
    return () => {
      cancelled = true;
    };
  }, [session.id, hostSessionSecret, hostStep]);

  // Roster viewers who are not the creator get no secret. Their screen shows
  // the server current code, so it refreshes once when the step turns.
  useEffect(() => {
    if (hostSessionSecret || typeof hostSessionCodeStep !== 'number') return;
    if (hostStep === hostSessionCodeStep) return;
    if (refreshedForStepRef.current === hostStep) return;
    refreshedForStepRef.current = hostStep;
    onRefreshRoster();
  }, [hostSessionSecret, hostSessionCodeStep, hostStep, onRefreshRoster]);

  return (
    <div className="rounded-[22px] bg-brand-soft p-4 text-center ring-[0.5px] ring-brand/25">
      <p className="text-[12px] font-semibold text-brand-ink">Share this check-in code in class</p>
      <p className="mt-1 font-mono text-[32px] font-bold tracking-[0.26em] text-brand">
        <span
          key={`${session.id}:${hostStep}`}
          className={reduceMotion ? undefined : 'checkin-code-enter'}
        >
          {hostDisplayCode}
        </span>
      </p>
      <div className="mt-2 flex items-center justify-center gap-2 text-[12px] font-semibold text-ink-2">
        <span className="relative grid h-11 w-11 place-items-center" aria-hidden="true">
          <svg width="44" height="44" viewBox="0 0 44 44" focusable="false">
            <circle cx="22" cy="22" r="18" fill="none" strokeWidth="4" style={{ stroke: 'rgb(0 0 0 / 12%)' }} />
            <circle
              cx="22"
              cy="22"
              r="18"
              fill="none"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={hostRingCircumference}
              strokeDashoffset={hostRingCircumference * (1 - hostCountdownFraction)}
              transform="rotate(-90 22 22)"
              style={
                reduceMotion
                  ? { stroke: 'var(--brand-fill)' }
                  : { stroke: 'var(--brand-fill)', transition: 'stroke-dashoffset 250ms linear' }
              }
            />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center text-[12px] font-bold leading-none">{hostSecondsLeft}</span>
        </span>
        <Timer className="h-3.5 w-3.5" aria-hidden="true" />
        <span>New code in {hostSecondsLeft} seconds</span>
      </div>
      <p className="mt-1 text-[12px] text-ink-2">
        {session.course_code}
        {session.venue ? ` · ${session.venue}` : ''} · expires{' '}
        {formatClock12Lower(new Date(session.expires_at))}
      </p>
      <div className="mt-3 flex justify-center gap-2">
        <Button
          size="sm"
          variant="secondary"
          disabled={!hostDisplayCode}
          onClick={() => {
            void navigator.clipboard.writeText(hostDisplayCode);
            setCodeCopied(true);
            window.setTimeout(() => setCodeCopied(false), 1800);
          }}
        >
          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
          {codeCopied ? 'Copied' : 'Copy code'}
        </Button>
        <Button size="sm" variant="gray" loading={rosterLoading} onClick={() => onRefreshRoster()}>
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Refresh
        </Button>
      </div>
    </div>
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
  const [liveSessions, setLiveSessions] = useState<ActiveClassCheckinSession[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(false);
  const [checkinBackendUnavailable, setCheckinBackendUnavailable] = useState(false);
  const [checkinCodeDraft, setCheckinCodeDraft] = useState('');
  const [checkinSubmitting, setCheckinSubmitting] = useState(false);
  const [checkinError, setCheckinError] = useState<string | null>(null);
  const [checkinResult, setCheckinResult] = useState<SubmittedCheckinResult | null>(null);
  const [locationFix, setLocationFix] = useState<CheckinFix>(NO_FIX);
  const [locationAsked, setLocationAsked] = useState(() => hasAnsweredLocationPrompt(currentUser.uid));
  const [hostCourseCode, setHostCourseCode] = useState('');
  const [hostCourseTitle, setHostCourseTitle] = useState('');
  const [hostVenue, setHostVenue] = useState('');
  const [hostStarting, setHostStarting] = useState(false);
  const [hostRoster, setHostRoster] = useState<CheckinRosterResult | null>(null);
  const [rosterLoading, setRosterLoading] = useState(false);
  const [focusClassmates, setFocusClassmates] = useState(0);

  // A class rep is never a lecturer: only the course lecturer opens a session,
  // with an admin or HOD allowed to open or correct one — every such action is
  // written to the session log by the server.
  const canManageCheckin = ['lecturer', 'dept_admin', 'faculty_admin', 'founder'].includes(currentUser.role);

  useEffect(() => {
    const onOpenCheckin = () => setCheckinOpen(true);
    window.addEventListener('gsu:open-checkin', onOpenCheckin);
    return () => window.removeEventListener('gsu:open-checkin', onOpenCheckin);
  }, []);

  const refreshLiveSessions = React.useCallback(async () => {
    setSessionsLoading(true);
    setCheckinError(null);
    try {
      const items = await listActiveClassCheckinSessions();
      setLiveSessions(items);
      setCheckinBackendUnavailable(false);
      const mySession = items.find((s) => s.is_creator);
      if (mySession) {
        const roster = await fetchClassCheckinRoster(mySession.id);
        setHostRoster(roster);
      } else {
        setHostRoster(null);
      }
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
  const scheduleMessage = loading && calendarEvents.length === 0
    ? 'Loading today’s classes…'
    : error && calendarEvents.length === 0
      ? 'Today’s class count is unavailable'
      : `${todaysClasses.length} ${todaysClasses.length === 1 ? 'class' : 'classes'} today`;

  useEffect(() => {
    if (!checkinOpen || !nextClass) return;
    if (!hostCourseCode) setHostCourseCode(nextClass.courseCode || '');
    if (!hostCourseTitle) setHostCourseTitle(nextClass.title || '');
    if (!hostVenue) setHostVenue(nextClass.venue || '');
  }, [checkinOpen, nextClass, hostCourseCode, hostCourseTitle, hostVenue]);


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

  /** Ask the device once the student has agreed to the card. Never on mount. */
  const takeLocationFix = async (uid: string) => {
    rememberLocationPrompt(uid);
    setLocationAsked(true);
    setLocationFix({ ...NO_FIX, state: 'unavailable' });
    const fix = await readCheckinLocation();
    setLocationFix(fix);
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
      setCheckinError(friendlyCheckinSubmitError(err) || 'Could not submit class check-in.');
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

  const handleStartHostSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (hostStarting || !canManageCheckin) return;
    const code = hostCourseCode.trim();
    if (code.length < 2) {
      setCheckinError('Enter a course code (for example CSC 205).');
      return;
    }
    setHostStarting(true);
    setCheckinError(null);
    try {
      const opened = await openClassCheckinSession({
        courseCode: code,
        courseTitle: hostCourseTitle.trim(),
        venue: hostVenue.trim(),
        level: currentUser.level,
        startsAt: new Date().toISOString(),
        department: canManageCheckin && currentUser.role !== 'lecturer' ? currentUser.department : null,
      });
      haptic('success');
      setHostRoster({ session: opened, attendees: [] });
      await refreshLiveSessions();
    } catch (err) {
      setCheckinError(requestErrorText(err, 'Could not open check-in session.'));
    } finally {
      setHostStarting(false);
    }
  };

  const handleRefreshRoster = async () => {
    if (!hostRoster || rosterLoading) return;
    setRosterLoading(true);
    try {
      const next = await fetchClassCheckinRoster(hostRoster.session.id);
      setHostRoster(next);
    } catch (err) {
      setCheckinError(requestErrorText(err, 'Could not refresh attendance roster.'));
    } finally {
      setRosterLoading(false);
    }
  };

  const handleCloseHostSession = async () => {
    if (!hostRoster) return;
    try {
      await closeClassCheckinSession(hostRoster.session.id);
      haptic('light');
      setHostRoster(null);
      await refreshLiveSessions();
    } catch (err) {
      setCheckinError(requestErrorText(err, 'Could not close check-in session.'));
    }
  };

  const reduceMotion = usePrefersReducedMotion();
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
                    setCheckinOpen(true);
                  }}
                >
                  {studentSession?.uses_location ? <MapPin aria-hidden="true" /> : <QrCode aria-hidden="true" />}
                  <span className="hero-action-label">
                    {myRecord ? 'Checked in' : studentSession ? 'Check in' : canManageCheckin ? 'Host check-in' : 'Check in'}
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
          {onOpenAttendance && (
            <Door icon={Flame} tone="green" title="My attendance" subtitle="Per course and class" onClick={onOpenAttendance} />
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

      <GlassSheet
        open={checkinOpen}
        onClose={() => setCheckinOpen(false)}
        title="Class check-in"
        subtitle={
          studentSession
            ? `${studentSession.course_code}${studentSession.course_title ? ` · ${studentSession.course_title}` : ''}`
            : nextClass
              ? courseTitle(nextClass)
              : `${currentUser.department} attendance`
        }
        size="tall"
      >
        <div className="space-y-4">
          {checkinError && !studentSession && (
            <p role="alert" className="rounded-[14px] bg-danger-bg px-3.5 py-2.5 text-[13px] font-medium text-danger">
              {checkinError}
            </p>
          )}

          {hostRoster ? (
            <div className="space-y-4">
              <HostRotatingCheckinCode
                session={hostRoster.session}
                active={checkinOpen}
                reduceMotion={reduceMotion}
                rosterLoading={rosterLoading}
                onRefreshRoster={() => void handleRefreshRoster()}
              />
              <div>
                <div className="mb-2 flex items-center justify-between px-1">
                  <h3 className="text-[13px] font-semibold text-ink-2">
                    Attendance roster ({hostRoster.attendees.length})
                  </h3>
                </div>
                {hostRoster.attendees.length > 0 ? (
                  <ListGroup plain>
                    {hostRoster.attendees.map((row) => (
                      <ListRow
                        key={row.student_id}
                        title={row.full_name}
                        subtitle={row.id_number || formatCompactLevelLabel(row.level)}
                        value={formatClock12Lower(new Date(row.checked_in_at))}
                      />
                    ))}
                  </ListGroup>
                ) : (
                  <p className="rounded-[18px] bg-fill px-4 py-3 text-[13px] text-ink-2">
                    No students checked in yet.
                  </p>
                )}
              </div>

              <Button variant="dangerSolid" className="w-full" onClick={() => void handleCloseHostSession()}>
                End check-in session
              </Button>
            </div>
          ) : canManageCheckin && !checkinBackendUnavailable ? (
            <form onSubmit={(e) => void handleStartHostSession(e)} className="space-y-3">
              <p className="px-1 text-[13px] text-ink-2">
                Open a live check-in session for {currentUser.department}. The code changes every 20 seconds. Students type the code shown on screen to record attendance.
              </p>
              <div className="space-y-2.5">
                <input
                  type="text"
                  required
                  value={hostCourseCode}
                  onChange={(e) => setHostCourseCode(e.target.value)}
                  placeholder="Course code (e.g. CSC 205)"
                  aria-label="Course code"
                  className="h-[46px] w-full rounded-[14px] bg-fill px-3.5 text-[15px] text-ink placeholder:text-ink-3 focus:outline-none focus:ring-2 focus:ring-focus"
                />
                <input
                  type="text"
                  value={hostCourseTitle}
                  onChange={(e) => setHostCourseTitle(e.target.value)}
                  placeholder="Topic or course title (optional)"
                  aria-label="Course title"
                  className="h-[46px] w-full rounded-[14px] bg-fill px-3.5 text-[15px] text-ink placeholder:text-ink-3 focus:outline-none focus:ring-2 focus:ring-focus"
                />
                <input
                  type="text"
                  value={hostVenue}
                  onChange={(e) => setHostVenue(e.target.value)}
                  placeholder="Venue (e.g. Lecture Hall B)"
                  aria-label="Venue"
                  className="h-[46px] w-full rounded-[14px] bg-fill px-3.5 text-[15px] text-ink placeholder:text-ink-3 focus:outline-none focus:ring-2 focus:ring-focus"
                />
                <p className="px-1 text-[12px] text-ink-2">
                  Opens now and closes fifteen minutes after the class start. The code changes every 20 seconds.
                </p>
              </div>
              <Button type="submit" className="w-full" loading={hostStarting}>
                Start class check-in
              </Button>
            </form>
          ) : studentSession ? (
            myRecord ? (
              <div className="space-y-4">
                {/* The design's outside-the-room screen says what happened in one
                    sentence and never calls the check-in void. */}
                <StateBlock
                  icon={myRecord.flag === 'far_from_room' ? MapPin : Check}
                  title={
                    myRecord.flag === 'far_from_room'
                      ? `You seem far from ${studentSession.venue || 'the room'}`
                      : 'You’re checked in!'
                  }
                  body={
                    myRecord.flag === 'far_from_room'
                      ? 'Your check-in was recorded but flagged for the lecturer to review.'
                      : `${studentSession.course_code} · ${formatClock12Lower(new Date(myRecord.checked_in_at))} · ${studentSession.venue || 'Venue TBA'}`
                  }
                  className="py-6"
                />
                <p className="text-center text-[15px] font-semibold text-ink">
                  Checked in · {checkinCountLine(myRecord.attendee_count, myRecord.expected_count)}
                </p>
                {myRecord.flag === 'far_from_room' ? (
                  <p className="text-center text-[13px] text-ink-2">
                    {studentSession.course_code} · {formatClock12Lower(new Date(myRecord.checked_in_at))} ·{' '}
                    {myRecord.distance_m !== null ? `${Math.round(myRecord.distance_m)} m away` : 'flagged'}
                  </p>
                ) : (
                  checkinFlagNote(myRecord.flag) && (
                    <p className="rounded-[14px] bg-fill px-3.5 py-2.5 text-[13px] text-ink-2">
                      {checkinFlagNote(myRecord.flag)}
                    </p>
                  )
                )}
                <p className="text-center text-[12px] text-ink-2">{CHECKIN_CORRECTION_COPY}</p>
                <Button className="w-full" onClick={() => setCheckinOpen(false)}>
                  Done
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center gap-3 rounded-[22px] bg-brand-soft p-3.5">
                  <span className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-brand text-on-brand">
                    <Timer aria-hidden="true" />
                  </span>
                  <span className="flex-1">
                    <span className="block text-[13px] font-semibold text-brand">Live now</span>
                    <span className="block text-[17px] font-semibold text-ink">
                      {studentSession.course_code}
                      {studentSession.course_title ? ` · ${studentSession.course_title}` : ''}
                    </span>
                  </span>
                </div>

                {!locationAsked && (
                  <div className="rounded-[18px] bg-fill p-4">
                    <p className="text-[14px] leading-[1.4] text-ink">{CHECKIN_LOCATION_PROMPT}</p>
                    <div className="mt-3 flex gap-2">
                      <Button className="flex-1" onClick={() => void takeLocationFix(currentUser.uid)}>
                        Allow location
                      </Button>
                      <Button variant="gray" className="flex-1" onClick={declineLocation}>
                        Not now
                      </Button>
                    </div>
                  </div>
                )}

                <div className="text-center">
                  <h3 className="text-[24px] font-bold tracking-[-0.02em] text-ink">
                    Enter the code on the board
                  </h3>
                  <p className="mt-1 text-[15px] text-ink-2">It changes every 20 seconds</p>
                </div>

                <form onSubmit={handleSubmitLiveCheckin} className="space-y-4">
                  {/* Six boxes, one per character, with a transparent input laid over
                      them: the design's 48×66 cells and a real keyboard, auto-submitting
                      on the last character. */}
                  <div className="relative mx-auto flex w-full max-w-[336px] justify-center gap-2">
                    <label htmlFor="checkin-code-input" className="sr-only">
                      Check-in code
                    </label>
                    <input
                      id="checkin-code-input"
                      type="text"
                      inputMode="text"
                      autoComplete="off"
                      autoCapitalize="characters"
                      spellCheck={false}
                      maxLength={CHECKIN_CODE_LENGTH}
                      value={checkinCodeDraft}
                      onChange={(e) => handleCodeChange(e.target.value)}
                      aria-invalid={checkinError ? true : undefined}
                      style={{ color: 'transparent', caretColor: 'transparent', background: 'transparent', opacity: 0 }}
                      className="absolute inset-0 h-full w-full"
                    />
                    {Array.from({ length: CHECKIN_CODE_LENGTH }).map((_, index) => {
                      const char = checkinCodeDraft[index] ?? '';
                      const active = index === Math.min(checkinCodeDraft.length, CHECKIN_CODE_LENGTH - 1);
                      return (
                        <span
                          key={index}
                          aria-hidden="true"
                          className={`flex h-[66px] max-w-[48px] flex-1 items-center justify-center rounded-[16px] border bg-fill text-[30px] font-bold ${
                            checkinError ? 'border-danger bg-danger-bg text-danger' : active ? 'border-2 border-brand text-ink' : 'text-ink'
                          }`}
                          style={checkinError || active ? undefined : { borderColor: 'transparent' }}
                        >
                          {char}
                        </span>
                      );
                    })}
                  </div>
                  <p className="flex items-center justify-center gap-1.5 text-[14px] font-semibold text-gold-ink">
                    <Timer aria-hidden="true" className="h-4 w-4" />
                    Code changes in {checkinSecondsLeft(nowMs)}s
                  </p>
                  {checkinError && (
                    <p role="alert" className="flex items-start gap-2 px-1 text-[15px] text-danger">
                      <AlertCircle aria-hidden="true" className="mt-0.5 h-[18px] w-[18px] shrink-0" />
                      {checkinError}
                    </p>
                  )}
                  <Button type="submit" className="w-full" loading={checkinSubmitting}>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    Check in
                  </Button>
                  <p className="text-center text-[12px] text-ink-2">{CHECKIN_CORRECTION_COPY}</p>
                </form>
              </div>
            )
          ) : (
            <StateBlock
              icon={MapPin}
              title="Check-in opens when your lecturer starts it"
              body={
                canManageCheckin
                  ? 'Open a session for your class and the code will appear here and on the projector.'
                  : `${nextClass ? `${courseTitle(nextClass)} has no live check-in yet.` : ''} Your lecturer starts check-in at the beginning of class.`
              }
              actionLabel={canManageCheckin ? undefined : 'Refresh'}
              onAction={canManageCheckin ? undefined : () => void refreshLiveSessions()}
            />
          )}
        </div>
      </GlassSheet>
    </div>
  );
};

export const CampusView: React.FC<CampusViewProps> = (props) => (
  <CampusViewBody key={props.currentUser.uid} {...props} />
);
