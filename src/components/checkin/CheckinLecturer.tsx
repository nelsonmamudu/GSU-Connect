import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Clock, MapPin, Play, Plus, RefreshCw, Timer, Users } from 'lucide-react';
import { GlassSheet, usePrefersReducedMotion } from '../ui/Glass';
import { ListGroup, ListRow, Toggle } from '../ui/ListGroup';
import { StateBlock } from '../ui/StateBlock';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { UserAvatar } from '../UserAvatar';
import { haptic } from '../../lib/haptics';
import { requestErrorText } from '../../lib/requestError';
import { formatClock12Lower, type AppUser } from '../../types';
import {
  CHECKIN_CODE_STEP_SECONDS,
  checkinCodeFromBytes,
  checkinSecondsLeft,
  checkinStepForTime,
  checkinWindowEndsAtMs,
  deriveCheckinCode,
} from '../../lib/classCheckinHelpers';
import {
  acceptClassCheckinFlag,
  addClassCheckinByHand,
  assignCourseLecturer,
  closeClassCheckinSession,
  fetchClassCheckinBoard,
  fetchMyCourseAssignments,
  isCheckinBackendUnavailableError,
  listCourseLecturers,
  openClassCheckinSession,
  refuseClassCheckinRecord,
  removeCourseLecturer,
  amendClassCheckinRecord,
  type CheckinBoard,
  type CheckinBoardRow,
  type CourseAssignment,
  type CourseLecturerManagement,
} from '../../services/classCheckinService';

/**
 * The lecturer side of Chapter 13.
 *
 * Three screens in one sheet: start attendance (384/390), the live code (391)
 * with its roster (393) and the end confirm (392), plus the admin screen that
 * assigns a course to a lecturer. Every action here is checked again by the
 * server; this file never decides who may do what.
 */

/** "Open for" in minutes, mapped onto the class window the server enforces. */
export function startsAtForOpenMinutes(nowMs: number, minutes: number): string {
  // The window always closes fifteen minutes after the class start, so asking
  // for 20 minutes means the class is treated as starting in five.
  const closesIn = Math.min(30, Math.max(5, Math.round(minutes)));
  return new Date(nowMs + (closesIn - 15) * 60_000).toISOString();
}

export function flagLabel(row: Pick<CheckinBoardRow, 'flag' | 'duplicate_device'>): string | null {
  if (row.flag === 'far_from_room') return 'Far';
  if (row.flag === 'location_off') return 'Location off';
  if (row.duplicate_device) return 'Second device';
  return null;
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

function LiveCodeRing({
  secret,
  serverSkewMs,
  reduceMotion,
}: {
  secret: string | null;
  serverSkewMs: number;
  reduceMotion: boolean;
}) {
  const [nowMs, setNowMs] = useState(() => Date.now() + serverSkewMs);
  const [code, setCode] = useState('');

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now() + serverSkewMs), 500);
    return () => window.clearInterval(timer);
  }, [serverSkewMs]);

  const step = checkinStepForTime(nowMs);
  useEffect(() => {
    let cancelled = false;
    if (!secret) return;
    void deriveCheckinCode(secret, step)
      .then((next) => {
        if (!cancelled) setCode(next);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [secret, step]);

  const secondsLeft = checkinSecondsLeft(nowMs);
  const progress = Math.max(0, Math.min(1, (checkinWindowEndsAtMs(step) - nowMs) / (CHECKIN_CODE_STEP_SECONDS * 1000)));
  const circumference = 2 * Math.PI * 140;

  return (
    <div className="flex flex-col items-center">
      <div className="relative flex h-[280px] w-[280px] items-center justify-center">
        <svg className="absolute inset-0 h-full w-full" viewBox="0 0 300 300" aria-hidden="true">
          <circle cx="150" cy="150" r="140" stroke="var(--fill-2)" strokeWidth="10" fill="none" />
          <circle
            cx="150"
            cy="150"
            r="140"
            stroke="var(--brand-fill)"
            strokeWidth="10"
            fill="none"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - progress)}
            transform="rotate(-90 150 150)"
            style={reduceMotion ? undefined : { transition: 'stroke-dashoffset 480ms linear' }}
          />
        </svg>
        <div className="text-center">
          <div className="text-[44px] font-black tracking-[0.08em] text-ink tabular-nums">{code || '······'}</div>
          <div className="mt-1 text-[15px] text-ink-2">New code in {secondsLeft}s</div>
        </div>
      </div>
    </div>
  );
}

/** 384 / 390: pick a class, say how long, start. */
function StartAttendance({
  currentUser,
  onStarted,
  onOpenCourses,
}: {
  currentUser: AppUser;
  onStarted: (sessionId: string) => void;
  onOpenCourses: () => void;
}) {
  const [assignments, setAssignments] = useState<CourseAssignment[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [courseId, setCourseId] = useState<string | null>(null);
  const [minutes, setMinutes] = useState(15);
  const [gpsCheck, setGpsCheck] = useState(true);
  const [radius, setRadius] = useState(150);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const rows = await fetchMyCourseAssignments();
      setAssignments(rows);
      setError(null);
      setCourseId((current) => current ?? rows.find((row) => !row.open_session_id)?.course_id ?? rows[0]?.course_id ?? null);
    } catch (err) {
      if (isCheckinBackendUnavailableError(err)) {
        setAssignments([]);
      } else {
        setError(requestErrorText(err, 'Could not load your classes.'));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const canAssign = ['dept_admin', 'faculty_admin', 'founder'].includes(currentUser.role);
  const selected = assignments?.find((row) => row.course_id === courseId) ?? null;

  const start = async () => {
    if (!selected || starting) return;
    if (selected.open_session_id) {
      haptic('light');
      onStarted(selected.open_session_id);
      return;
    }
    setStarting(true);
    setError(null);
    try {
      const session = await openClassCheckinSession({
        courseCode: selected.course_code,
        courseTitle: '',
        venue: selected.venue,
        level: selected.level,
        startsAt: startsAtForOpenMinutes(Date.now(), minutes),
        radiusM: gpsCheck ? radius : 150,
        department: selected.department,
      });
      haptic('success');
      onStarted(session.id);
    } catch (err) {
      setError(requestErrorText(err, 'Could not start attendance.'));
    } finally {
      setStarting(false);
    }
  };

  if (loading && !assignments) {
    return <StateBlock icon={Clock} title="Loading your classes…" />;
  }

  if (!assignments || assignments.length === 0) {
    return (
      <StateBlock
        icon={Clock}
        title="No courses assigned to you yet"
        body={
          canAssign
            ? 'Assign a course to a lecturer and it will appear here.'
            : 'An admin assigns each course to its lecturer. Ask yours to add you to this course.'
        }
      >
        {canAssign && (
          <Button onClick={onOpenCourses}>Courses and lecturers</Button>
        )}
        <Button variant="gray" onClick={() => void load()}>
          Refresh
        </Button>
      </StateBlock>
    );
  }

  return (
    <div className="space-y-4">
      {error && (
        <p role="alert" className="rounded-[14px] bg-danger-bg px-3.5 py-2.5 text-[13px] font-medium text-danger">
          {error}
        </p>
      )}

      <div>
        <h3 className="mb-2 px-1 text-[13px] font-semibold text-ink-2">Class</h3>
        <ListGroup>
          {assignments.map((row) => {
            const active = row.course_id === courseId;
            return (
              <ListRow
                key={row.course_id}
                icon={Clock}
                tone="green"
                title={row.course_code}
                subtitle={[row.venue || 'Venue TBA', row.starts_at ? formatClock12Lower(new Date(row.starts_at)) : 'Not on today’s timetable']
                  .filter(Boolean)
                  .join(' · ')}
                value={row.open_session_id ? 'Open' : active ? 'Selected' : ''}
                onClick={() => {
                  haptic('light');
                  setCourseId(row.course_id);
                }}
              />
            );
          })}
        </ListGroup>
      </div>

      <div>
        <h3 className="mb-2 px-1 text-[13px] font-semibold text-ink-2">Open for</h3>
        <div className="flex flex-wrap gap-2">
          {[5, 10, 15, 20, 30].map((mins) => (
            <button
              key={mins}
              type="button"
              aria-pressed={minutes === mins}
              onClick={() => {
                haptic('light');
                setMinutes(mins);
              }}
              className={`min-h-[44px] rounded-full px-4 text-[14px] font-semibold ${
                minutes === mins ? 'bg-brand-fill text-on-brand' : 'bg-fill text-ink'
              }`}
            >
              {mins} min
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="mb-2 px-1 text-[13px] font-semibold text-ink-2">Verification</h3>
        <ListGroup>
          <ListRow
            icon={RefreshCw}
            tone="green"
            title="Rotating code"
            subtitle="Changes every 20 seconds"
            trailing={<Badge tone="brand">On</Badge>}
          />
          <ListRow
            icon={MapPin}
            tone="gold"
            title="GPS check"
            subtitle={`Flag students outside ${radius} m`}
            trailing={<Toggle checked={gpsCheck} onChange={setGpsCheck} label="GPS check" />}
          />
        </ListGroup>
        {gpsCheck && (
          <div className="mt-2 flex items-center gap-2 px-1">
            <span className="text-[13px] font-semibold text-ink-2">Radius</span>
            {[50, 100, 150, 250].map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={radius === value}
                onClick={() => {
                  haptic('light');
                  setRadius(value);
                }}
                className={`min-h-[44px] rounded-full px-3 text-[13px] font-semibold ${
                  radius === value ? 'bg-brand-fill text-on-brand' : 'bg-fill text-ink'
                }`}
              >
                {value} m
              </button>
            ))}
          </div>
        )}
      </div>

      {canAssign && (
        <Button variant="gray" className="w-full" onClick={onOpenCourses}>
          Courses and lecturers
        </Button>
      )}

      <Button className="w-full" loading={starting} onClick={() => void start()}>
        <Play className="h-4 w-4" aria-hidden="true" />
        {selected?.open_session_id ? 'Open live session' : 'Start session'}
      </Button>
    </div>
  );
}

/** 393: the roster behind the live code. */
function RosterView({
  board,
  busy,
  onAccept,
  onRefuse,
  onMark,
  onAdd,
}: {
  board: CheckinBoard;
  busy: boolean;
  onAccept: (recordId: string) => void;
  onRefuse: (recordId: string, reason: string) => void;
  onMark: (recordId: string, status: 'present' | 'late') => void;
  onAdd: (studentId: string) => void;
}) {
  const [tab, setTab] = useState<'present' | 'flagged' | 'absent'>('present');
  const [openRecord, setOpenRecord] = useState<string | null>(null);
  const [reason, setReason] = useState('');

  const counts = {
    present: board.present.length,
    flagged: board.flagged.length,
    absent: board.absent.length,
  };

  const tabs = [
    ['present', `Present ${counts.present}`],
    ['flagged', `Flagged ${counts.flagged}`],
    ['absent', `Absent ${counts.absent}`],
  ] as const;

  return (
    <div className="space-y-3">
      <div role="tablist" aria-label="Roster" className="flex gap-2">
        {tabs.map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => {
              haptic('selection');
              setTab(key);
            }}
            className={`min-h-[44px] flex-1 rounded-full px-2 text-[13px] font-semibold ${
              tab === key ? 'bg-brand-fill text-on-brand' : 'bg-fill text-ink'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'flagged' && (
        <p className="px-1 text-[13px] text-ink-2">
          A flag never removed the check-in. Accept it, or refuse it and the record goes.
        </p>
      )}

      {tab === 'present' && (
        <ListGroup plain>
          {board.present.length === 0 && <p className="px-4 py-3 text-[13px] text-ink-2">Nobody yet.</p>}
          {board.present.map((row) => (
            <ListRow
              key={row.record_id}
              leading={<UserAvatar name={row.full_name} size="md" />}
              title={row.full_name}
              subtitle={[row.id_number, formatClock12Lower(new Date(row.checked_in_at))].filter(Boolean).join(' · ')}
              value={row.status === 'late' ? 'Late' : ''}
              onClick={() => {
                haptic('light');
                setOpenRecord(openRecord === row.record_id ? null : row.record_id);
                setReason('');
              }}
            />
          ))}
        </ListGroup>
      )}

      {tab === 'flagged' && (
        <ListGroup plain>
          {board.flagged.length === 0 && <p className="px-4 py-3 text-[13px] text-ink-2">No flags right now.</p>}
          {board.flagged.map((row) => (
            <div key={row.record_id} className="border-b border-line px-4 py-3 last:border-0">
              <div className="flex items-center gap-3">
                <UserAvatar name={row.full_name} size="md" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[16px] font-semibold text-ink">{row.full_name}</div>
                  <div className="text-[12px] text-ink-2">
                    {[row.id_number, formatClock12Lower(new Date(row.checked_in_at))].filter(Boolean).join(' · ')}
                  </div>
                </div>
                <Badge tone="warn">
                  {flagLabel(row) ?? 'Flagged'}
                  {row.distance_m !== null ? ` · ${Math.round(row.distance_m)} m` : ''}
                </Badge>
              </div>
              <div className="mt-2 flex gap-2">
                <Button variant="gray" className="flex-1" disabled={busy} onClick={() => onAccept(row.record_id)}>
                  Accept
                </Button>
                <Button
                  variant="danger"
                  className="flex-1"
                  disabled={busy}
                  onClick={() => onRefuse(row.record_id, 'Refused at the roster')}
                >
                  Refuse
                </Button>
              </div>
            </div>
          ))}
        </ListGroup>
      )}

      {tab === 'absent' && (
        <ListGroup plain>
          {board.absent.length === 0 && <p className="px-4 py-3 text-[13px] text-ink-2">Everyone is in.</p>}
          {board.absent.map((row) => (
            <div key={row.student_id} className="flex items-center gap-3 border-b border-line px-4 py-2.5 last:border-0">
              <UserAvatar name={row.full_name} size="md" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[16px] font-semibold text-ink">{row.full_name}</div>
                <div className="text-[12px] text-ink-2">{row.id_number || row.level}</div>
              </div>
              <Button variant="gray" disabled={busy} onClick={() => onAdd(row.student_id)}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add
              </Button>
            </div>
          ))}
        </ListGroup>
      )}

      {openRecord && (tab === 'present' || tab === 'flagged') && (
        <div className="rounded-[18px] bg-fill p-4">
          {(() => {
            const row = [...board.present, ...board.flagged].find((item) => item.record_id === openRecord);
            if (!row) return null;
            return (
              <div className="space-y-2">
                <p className="text-[13px] font-semibold text-ink">
                  {row.full_name} · {row.status === 'late' ? 'late' : 'present'}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button variant="gray" disabled={busy} onClick={() => onMark(row.record_id, 'present')}>
                    Mark present
                  </Button>
                  <Button variant="gray" disabled={busy} onClick={() => onMark(row.record_id, 'late')}>
                    Mark late
                  </Button>
                </div>
                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Reason (optional)"
                  aria-label="Reason for removing the record"
                  className="h-[44px] w-full rounded-[14px] bg-surface px-3.5 text-[15px] text-ink placeholder:text-ink-3 focus:outline-none focus:ring-2 focus:ring-focus"
                />
                <Button
                  variant="dangerSolid"
                  className="w-full"
                  disabled={busy}
                  onClick={() => {
                    onRefuse(row.record_id, reason.trim() || 'Removed from the roster');
                    setOpenRecord(null);
                    setReason('');
                  }}
                >
                  Remove record
                </Button>
              </div>
            );
          })()}
        </div>
      )}

      <Button
        variant="gray"
        className="w-full"
        onClick={() => {
          haptic('light');
          setTab('absent');
        }}
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
        Add a student by hand
      </Button>
    </div>
  );
}

/** 391 + 392 + 393 in one live view. */
function LiveSession({
  sessionId,
  onClosed,
}: {
  sessionId: string;
  onClosed: () => void;
}) {
  const reduceMotion = usePrefersReducedMotion();
  const [board, setBoard] = useState<CheckinBoard | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [view, setView] = useState<'code' | 'roster'>('code');
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [skewMs, setSkewMs] = useState(0);
  const timerRef = useRef<number | null>(null);

  const load = useCallback(async () => {
    try {
      const next = await fetchClassCheckinBoard(sessionId);
      setBoard(next);
      setSkewMs(next.session.server_now_ms - Date.now());
      setError(null);
    } catch (err) {
      setError(requestErrorText(err, 'Could not refresh the roster.'));
    }
  }, [sessionId]);

  useEffect(() => {
    void load();
    timerRef.current = window.setInterval(() => void load(), 15_000);
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [load]);

  const run = async (action: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await action();
      await load();
      setError(null);
    } catch (err) {
      setError(requestErrorText(err, 'That did not go through.'));
    } finally {
      setBusy(false);
    }
  };

  if (!board) {
    return error ? (
      <StateBlock kind="error" title="Could not open the session" body={error} actionLabel="Try again" onAction={() => void load()} />
    ) : (
      <StateBlock icon={Timer} title="Opening the live session…" />
    );
  }

  const session = board.session;

  if (confirmEnd) {
    return (
      <div className="space-y-4">
        <StateBlock
          icon={Timer}
          title="End this session?"
          body={`${session.attendee_count} of ${session.expected_count} students have checked in. Late students can ask you to accept them.`}
        />
        <Button variant="gray" className="w-full" onClick={() => setConfirmEnd(false)}>
          Keep open
        </Button>
        <Button
          variant="dangerSolid"
          className="w-full"
          loading={busy}
          onClick={() =>
            void run(async () => {
              await closeClassCheckinSession(session.id, 'Ended by the lecturer');
              onClosed();
            })
          }
        >
          End now
        </Button>
      </div>
    );
  }

  if (view === 'roster') {
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Button variant="gray" onClick={() => setView('code')}>
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            Code
          </Button>
          <h3 className="text-[17px] font-semibold text-ink">Roster · {session.attendee_count}</h3>
          <Button variant="gray" onClick={() => setConfirmEnd(true)}>
            End
          </Button>
        </div>
        {error && (
          <p role="alert" className="rounded-[14px] bg-danger-bg px-3.5 py-2.5 text-[13px] font-medium text-danger">
            {error}
          </p>
        )}
        <RosterView
          board={board}
          busy={busy}
          onAccept={(recordId) => void run(() => acceptClassCheckinFlag(recordId))}
          onRefuse={(recordId, reason) => void run(() => refuseClassCheckinRecord(recordId, reason))}
          onMark={(recordId, status) => void run(() => amendClassCheckinRecord({ recordId, status, reason: 'Marked at the roster' }))}
          onAdd={(studentId) => void run(() => addClassCheckinByHand({ sessionId: session.id, studentId }))}
        />
      </div>
    );
  }

  const progress = session.expected_count > 0 ? Math.min(1, session.attendee_count / session.expected_count) : 0;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Button variant="gray" onClick={() => setConfirmEnd(true)}>
          End
        </Button>
        <h3 className="text-[17px] font-semibold text-ink">
          {session.course_code} · Live
        </h3>
        <span className="inline-flex min-h-[44px] items-center px-2 text-[15px] font-semibold text-brand">
          {session.radius_m} m
        </span>
      </div>

      {error && (
        <p role="alert" className="rounded-[14px] bg-danger-bg px-3.5 py-2.5 text-[13px] font-medium text-danger">
          {error}
        </p>
      )}

      <LiveCodeRing secret={session.code_secret} serverSkewMs={skewMs} reduceMotion={reduceMotion} />

      <button
        type="button"
        onClick={() => {
          haptic('light');
          setView('roster');
        }}
        className="flex min-h-[80px] w-full items-center gap-3 rounded-[22px] bg-fill p-4 text-left"
      >
        <span className="text-[34px] font-bold leading-none text-brand tabular-nums">{session.attendee_count}</span>
        <span className="flex-1">
          <span className="block text-[15px] text-ink">of {session.expected_count} students checked in</span>
          <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-line" aria-hidden="true">
            <span className="block h-full rounded-full bg-brand-fill" style={{ width: `${progress * 100}%` }} />
          </span>
        </span>
        <ChevronRight className="h-[18px] w-[18px] text-ink-3" aria-hidden="true" />
      </button>

      {session.flagged_count > 0 && (
        <Button variant="gray" className="w-full" onClick={() => setView('roster')}>
          {session.flagged_count} flagged for review
        </Button>
      )}
    </div>
  );
}

/** The admin screen: which lecturer teaches which course. */
export function CoursesAndLecturersSheet({
  open,
  onClose,
  currentUser,
}: {
  open: boolean;
  onClose: () => void;
  currentUser: AppUser;
}) {
  const [department, setDepartment] = useState(currentUser.department ?? '');
  const [data, setData] = useState<CourseLecturerManagement | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [level, setLevel] = useState('');
  const [courseCode, setCourseCode] = useState('');
  const [lecturerId, setLecturerId] = useState('');

  const load = useCallback(async () => {
    try {
      const next = await listCourseLecturers(department || null);
      setData(next);
      setLecturerId((current) => current || next.staff[0]?.id || '');
      setError(null);
    } catch (err) {
      setData(null);
      setError(requestErrorText(err, 'Could not load courses.'));
    }
  }, [department]);

  useEffect(() => {
    if (open) void load();
  }, [open, load]);

  const assign = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await assignCourseLecturer({
        department: data?.department ?? department,
        level: level.trim(),
        courseCode: courseCode.trim(),
        lecturerId,
      });
      setCourseCode('');
      await load();
      haptic('success');
    } catch (err) {
      setError(requestErrorText(err, 'Could not assign that course.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <GlassSheet open={open} onClose={onClose} title="Courses and lecturers" size="tall">
      <div className="space-y-4">
        {error && (
          <p role="alert" className="rounded-[14px] bg-danger-bg px-3.5 py-2.5 text-[13px] font-medium text-danger">
            {error}
          </p>
        )}

        {['faculty_admin', 'founder'].includes(currentUser.role) && (
          <input
            type="text"
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            placeholder="Department"
            aria-label="Department"
            className="h-[46px] w-full rounded-[14px] bg-fill px-3.5 text-[15px] text-ink placeholder:text-ink-3 focus:outline-none focus:ring-2 focus:ring-focus"
          />
        )}

        {data && (
          <>
            <p className="px-1 text-[13px] text-ink-2">
              {data.department} · {data.assignments.length} {data.assignments.length === 1 ? 'course' : 'courses'}
            </p>

            <ListGroup plain>
              {data.assignments.length === 0 && (
                <p className="px-4 py-3 text-[13px] text-ink-2">No course has a lecturer yet.</p>
              )}
              {data.assignments.map((row) => (
                <div key={row.id} className="flex items-center gap-3 border-b border-line px-4 py-2.5 last:border-0">
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[16px] font-semibold text-ink">
                      {row.course_code}
                      {row.level ? ` · ${row.level}` : ''}
                    </div>
                    <div className="text-[12px] text-ink-2">{row.lecturer_name}</div>
                  </div>
                  <Button
                    variant="danger"
                    disabled={busy}
                    onClick={() =>
                      void (async () => {
                        setBusy(true);
                        try {
                          await removeCourseLecturer(row.id);
                          await load();
                        } catch (err) {
                          setError(requestErrorText(err, 'Could not remove that assignment.'));
                        } finally {
                          setBusy(false);
                        }
                      })()
                    }
                  >
                    Remove
                  </Button>
                </div>
              ))}
            </ListGroup>

            <div className="space-y-2 rounded-[18px] bg-fill p-4">
              <h3 className="text-[13px] font-semibold text-ink-2">Assign a course</h3>
              <input
                type="text"
                value={courseCode}
                onChange={(e) => setCourseCode(e.target.value.toUpperCase())}
                placeholder="Course code (e.g. CSC 301)"
                aria-label="Course code"
                className="h-[46px] w-full rounded-[14px] bg-surface px-3.5 text-[15px] text-ink placeholder:text-ink-3 focus:outline-none focus:ring-2 focus:ring-focus"
              />
              <input
                type="text"
                inputMode="numeric"
                value={level}
                onChange={(e) => setLevel(e.target.value.replace(/[^0-9]/g, '').slice(0, 3))}
                placeholder="Level (optional, e.g. 300)"
                aria-label="Level"
                className="h-[46px] w-full rounded-[14px] bg-surface px-3.5 text-[15px] text-ink placeholder:text-ink-3 focus:outline-none focus:ring-2 focus:ring-focus"
              />
              <div className="flex flex-wrap gap-2">
                {data.staff.map((person) => (
                  <button
                    key={person.id}
                    type="button"
                    aria-pressed={lecturerId === person.id}
                    onClick={() => {
                      haptic('light');
                      setLecturerId(person.id);
                    }}
                    className={`min-h-[44px] rounded-full px-3.5 text-[13px] font-semibold ${
                      lecturerId === person.id ? 'bg-brand-fill text-on-brand' : 'bg-surface text-ink'
                    }`}
                  >
                    {person.full_name}
                  </button>
                ))}
              </div>
              <Button className="w-full" loading={busy} disabled={!lecturerId || courseCode.trim().length < 2} onClick={() => void assign()}>
                Assign
              </Button>
            </div>
          </>
        )}
      </div>
    </GlassSheet>
  );
}

/** The whole lecturer flow, mounted by Campus. */
export function CheckinLecturerSheet({
  open,
  onClose,
  currentUser,
}: {
  open: boolean;
  onClose: () => void;
  currentUser: AppUser;
}) {
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [coursesOpen, setCoursesOpen] = useState(false);

  useEffect(() => {
    if (!open) setSessionId(null);
  }, [open]);

  return (
    <>
      <GlassSheet
        open={open}
        onClose={() => {
          setSessionId(null);
          onClose();
        }}
        title={sessionId ? 'Live check-in' : 'Start attendance'}
        size="tall"
      >
        {sessionId ? (
          <LiveSession
            sessionId={sessionId}
            onClosed={() => {
              setSessionId(null);
              onClose();
            }}
          />
        ) : (
          <StartAttendance
            currentUser={currentUser}
            onStarted={(id) => setSessionId(id)}
            onOpenCourses={() => setCoursesOpen(true)}
          />
        )}
      </GlassSheet>

      <CoursesAndLecturersSheet open={coursesOpen} onClose={() => setCoursesOpen(false)} currentUser={currentUser} />
    </>
  );
}
