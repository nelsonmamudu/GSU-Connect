import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  BookOpen,
  QrCode,
  Play,
  Plus,
  RefreshCw,
  Timer,
} from 'lucide-react';
import { GlassSheet, usePrefersReducedMotion } from '../ui/Glass';
import { OverlayPortal } from '../ui/OverlayPortal';
import { ListGroup, ListRow, Toggle } from '../ui/ListGroup';
import { StateBlock } from '../ui/StateBlock';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { UserAvatar } from '../UserAvatar';
import { haptic } from '../../lib/haptics';
import { Btn } from './CheckinKit';
import {
  LecturerEndConfirm,
  LecturerLivePage,
  LecturerRosterPage,
  LecturerStartPage,
  type RosterTab,
} from './LecturerCheckinPages';
import { requestErrorText } from '../../lib/requestError';
import { formatClock12Lower, type AppUser } from '../../types';
import {
  CHECKIN_CODE_STEP_SECONDS,
  checkinSecondsLeft,
  checkinStepForTime,
  checkinWindowEndsAtMs,
  deriveCheckinCode,
} from '../../lib/classCheckinHelpers';
import {
  acceptClassCheckinFlag,
  addClassCheckinByHand,
  amendClassCheckinRecord,
  assignCourseLecturer,
  closeClassCheckinSession,
  fetchClassCheckinBoard,
  fetchMyCourseAssignments,
  isCheckinBackendUnavailableError,
  listCourseLecturers,
  openClassCheckinSession,
  refuseClassCheckinRecord,
  removeCourseLecturer,
  type CheckinBoard,
  type CheckinBoardRow,
  type CourseAssignment,
  type CourseLecturerManagement,
} from '../../services/classCheckinService';
import { AttendanceReportsFlow } from './AttendanceReports';
import { CheckinProjector } from './CheckinProjector';

/**
 * The lecturer side of Chapter 13.
 *
 * Start attendance (384/390), the live code (391) with its roster (393) and the
 * end confirm (392), the projector (394), the reports (386/395) and the admin
 * screen that assigns a course to a lecturer. Every action here is checked again
 * by the server; this file never decides who may do what.
 */

/** "Open for" in minutes, mapped onto the class window the server enforces. */
export function startsAtForOpenMinutes(nowMs: number, minutes: number): string {
  // The window always closes fifteen minutes after the class start, so asking
  // for 20 minutes means the class is treated as starting in five.
  const closesIn = Math.min(30, Math.max(5, Math.round(minutes)));
  return new Date(nowMs + (closesIn - 15) * 60_000).toISOString();
}

export function flagLabel(
  row: Pick<CheckinBoardRow, 'flag' | 'duplicate_device' | 'distance_m'>,
): string | null {
  if (row.flag === 'far_from_room') {
    return row.distance_m === null ? 'Far from the room' : `${Math.round(row.distance_m)} m away`;
  }
  if (row.flag === 'location_off') return 'Phone offline';
  if (row.duplicate_device) return 'Second device';
  return null;
}

/** The design fixes the flag radius at 150 m (the row says so). */
const CHECKIN_RADIUS_M = 150;
const OPEN_FOR_CHOICES = [5, 10, 15, 20, 30];

/** A one-question sheet: the class, how long, or how close. */
function ChoiceSheet<T extends string>({
  open,
  onClose,
  title,
  value,
  options,
  onSelect,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  value: T;
  options: Array<{ value: T; label: string; hint?: string }>;
  onSelect: (next: T) => void;
}) {
  return (
    <GlassSheet open={open} onClose={onClose} title={title}>
      <ListGroup plain className="mt-1">
        {options.map((option) => (
          <ListRow
            key={option.value}
            title={option.label}
            subtitle={option.hint}
            trailing={option.value === value ? <Check className="h-5 w-5 text-brand" aria-hidden="true" /> : undefined}
            onClick={() => {
              haptic('light');
              onSelect(option.value);
              onClose();
            }}
          />
        ))}
      </ListGroup>
    </GlassSheet>
  );
}

function courseSubtitle(row: CourseAssignment): string {
  const time = row.starts_at ? formatClock12Lower(new Date(row.starts_at)) : 'Not on today’s timetable';
  return [row.course_title || row.course_code, row.venue, time].filter(Boolean).join(' · ');
}

/** 391: the ring, the code and the count. */
/** The rotating code, its countdown and its ring, from the lecturer's secret. */
function useLiveCode(secret: string | null, serverSkewMs: number) {
  const [nowMs, setNowMs] = useState(() => Date.now() + serverSkewMs);
  const [code, setCode] = useState('');

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now() + serverSkewMs), 500);
    return () => window.clearInterval(timer);
  }, [serverSkewMs]);

  const step = checkinStepForTime(nowMs);
  useEffect(() => {
    if (!secret) return;
    let cancelled = false;
    void deriveCheckinCode(secret, step)
      .then((next) => {
        if (!cancelled) setCode(next);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [secret, step]);

  const fraction = Math.max(
    0,
    Math.min(1, (checkinWindowEndsAtMs(step) - nowMs) / (CHECKIN_CODE_STEP_SECONDS * 1000)),
  );
  return { code, secondsLeft: checkinSecondsLeft(nowMs), fraction };
}

/** 391 · the live code with its ring, drawn at the design's 300px. */
function LiveCodePage({
  session,
  skewMs,
  attendeeCount,
  expectedCount,
  error,
  onEnd,
  onProject,
  onRoster,
}: {
  session: CheckinBoard['session'];
  skewMs: number;
  attendeeCount: number;
  expectedCount: number;
  error: string | null;
  onEnd: () => void;
  onProject: () => void;
  onRoster: () => void;
}) {
  const { code, secondsLeft, fraction } = useLiveCode(session.code_secret, skewMs);
  return (
    <LecturerLivePage
      courseCode={session.course_code}
      code={code || null}
      secondsLeft={secondsLeft}
      fraction={fraction}
      attendeeCount={attendeeCount}
      expectedCount={expectedCount}
      error={error}
      onEnd={onEnd}
      onProject={onProject}
      onRoster={onRoster}
    />
  );
}

/** 394 · the projector keeps its own clock so it and the phone never drift. */
function LiveProjector({
  courseCode,
  secret,
  skewMs,
  onClose,
}: {
  courseCode: string;
  secret: string | null;
  skewMs: number;
  onClose: () => void;
}) {
  const { code } = useLiveCode(secret, skewMs);
  return <CheckinProjector open onClose={onClose} courseCode={courseCode} code={code} secret={secret} serverSkewMs={skewMs} />;
}

/** The design has no manual-add page: a small search over the absent list. */
function AddByHandSheet({
  board,
  busy,
  onClose,
  onAdd,
}: {
  board: CheckinBoard;
  busy: boolean;
  onClose: () => void;
  onAdd: (studentId: string) => void;
}) {
  const [query, setQuery] = useState('');
  const rows = board.absent.filter((row) =>
    `${row.full_name} ${row.id_number}`.toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <OverlayPortal>
      <div className="fixed inset-0 z-[70] flex items-end bg-black/40" onClick={onClose} role="presentation">
        <div
          className="ck w-full rounded-t-[26px] bg-[var(--ck-bg)] p-4 pb-[calc(24px+env(safe-area-inset-bottom))]"
          onClick={(event) => event.stopPropagation()}
        >
          <div className="flex items-center justify-between">
            <div className="text-[17px] font-semibold">Add a student by hand</div>
            <button type="button" onClick={onClose} className="ck-acc min-h-[44px] px-2 text-[17px]">
              Close
            </button>
          </div>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Name or matric number"
            aria-label="Search students"
            className="ck-fill mt-2 h-[44px] w-full rounded-[14px] px-3.5 text-[15px] outline-none"
          />
          <div className="mt-2 max-h-[46vh] overflow-y-auto">
            {rows.length === 0 && <div className="ck-l2 py-3 text-[14px]">No match in the absent list.</div>}
            {rows.map((row) => (
              <div key={row.student_id} className="ck-sep flex items-center gap-3 border-b py-2.5">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[16px] font-semibold">{row.full_name}</div>
                  <div className="ck-l2 truncate text-[12px]">{row.id_number}</div>
                </div>
                <Btn size="sm" full={false} disabled={busy} onClick={() => onAdd(row.student_id)}>
                  Add
                </Btn>
              </div>
            ))}
          </div>
        </div>
      </div>
    </OverlayPortal>
  );
}

/** 384 / 390: pick a class, say how long, start. One screen, no scrolling. */
function StartAttendance({
  currentUser,
  onStarted,
  onClose,
  onOpenCourses,
}: {
  currentUser: AppUser;
  onStarted: (sessionId: string) => void;
  onClose: () => void;
  onOpenCourses: () => void;
}) {
  const [assignments, setAssignments] = useState<CourseAssignment[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [courseId, setCourseId] = useState<string | null>(null);
  const [minutes, setMinutes] = useState(15);
  const [gpsCheck, setGpsCheck] = useState(true);
  const [picker, setPicker] = useState<'class' | 'open' | null>(null);

  const load = useCallback(async () => {
    try {
      const rows = await fetchMyCourseAssignments();
      setAssignments(rows);
      setError(null);
      setCourseId(
        (current) => current ?? rows.find((row) => !row.open_session_id)?.course_id ?? rows[0]?.course_id ?? null,
      );
    } catch (err) {
      if (isCheckinBackendUnavailableError(err)) setAssignments([]);
      else setError(requestErrorText(err, 'Could not load your classes.'));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  /* 384 draws the page as a chooser, 390 as the class in full. The page stays a
     chooser until the lecturer has picked a class in the sheet. */
  const [classPicked, setClassPicked] = useState(false);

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
        courseTitle: selected.course_title ?? '',
        venue: selected.venue,
        level: selected.level,
        startsAt: startsAtForOpenMinutes(Date.now(), minutes),
        radiusM: gpsCheck ? CHECKIN_RADIUS_M : 150,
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

  if (assignments === null && !error) {
    return <StateBlock icon={Clock} title="Loading your classes…" />;
  }

  if (assignments && assignments.length === 0) {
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
        {canAssign && <Button onClick={onOpenCourses}>Courses and lecturers</Button>}
        <Button variant="gray" onClick={() => void load()}>
          Refresh
        </Button>
      </StateBlock>
    );
  }

  return (
    <>
      <LecturerStartPage
        courseCode={selected?.course_code ?? ''}
        courseLine={selected ? [selected.course_title, selected.venue].filter(Boolean).join(' · ') || courseSubtitle(selected) : 'No class selected'}
        minutes={minutes}
        gpsCheck={gpsCheck}
        radius={CHECKIN_RADIUS_M}
        error={error}
        starting={starting}
        loading={assignments === null}
        hasCourses={(assignments ?? []).length > 0}
        canAssign={canAssign}
        openSessionId={selected?.open_session_id ?? null}
        onClose={onClose}
        compact={!classPicked}
        classRight={
          selected ? [selected.course_code, selected.venue].filter(Boolean).join(' · ') : 'Choose a class'
        }
        onPickClass={() => {
          haptic('light');
          setPicker('class');
        }}
        onPickOpen={() => {
          haptic('light');
          setPicker('open');
        }}
        onToggleGps={setGpsCheck}
        onStart={() => void start()}
        onCourses={onOpenCourses}
      />

      <ChoiceSheet
        open={picker === 'class'}
        onClose={() => setPicker(null)}
        title="Choose the class"
        value={courseId ?? ''}
        options={(assignments ?? []).map((row) => ({
          value: row.course_id,
          label: row.course_code,
          hint: courseSubtitle(row),
        }))}
        onSelect={(next) => {
          setCourseId(next);
          setClassPicked(true);
        }}
      />
      <ChoiceSheet
        open={picker === 'open'}
        onClose={() => setPicker(null)}
        title="Open for"
        value={String(minutes)}
        options={OPEN_FOR_CHOICES.map((value) => ({ value: String(value), label: `${value} min` }))}
        onSelect={(next) => setMinutes(Number(next))}
      />
    </>
  );
}

/** 391 + 392 + 393 + 394 in one live view. */
function LiveSession({ sessionId, onClosed }: { sessionId: string; onClosed: () => void }) {
  const [board, setBoard] = useState<CheckinBoard | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [view, setView] = useState<'code' | 'roster'>('code');
  const [rosterTab, setRosterTab] = useState<RosterTab>('present');
  const [addByHand, setAddByHand] = useState(false);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [projector, setProjector] = useState(false);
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
      <StateBlock
        kind="error"
        title="Could not open the session"
        body={error}
        actionLabel="Try again"
        onAction={() => void load()}
      />
    ) : (
      <StateBlock icon={Timer} title="Opening the live session…" />
    );
  }

  const session = board.session;

  if (view === 'roster') {
    return (
      <>
        <LecturerRosterPage
          board={board}
          tab={rosterTab}
          busy={busy}
          error={error}
          onTab={setRosterTab}
          onBack={() => setView('code')}
          onEnd={() => setConfirmEnd(true)}
          onAccept={(recordId) => void run(() => acceptClassCheckinFlag(recordId))}
          onRefuse={(recordId) => void run(() => refuseClassCheckinRecord(recordId, 'Refused at the roster'))}
          onAddByHand={() => setAddByHand(true)}
          formatTime={(iso) => formatClock12Lower(new Date(iso))}
          flagText={(row) => flagLabel(row)}
        />
        {confirmEnd && (
          <EndSessionDialog
            attendeeCount={session.attendee_count}
            expectedCount={session.expected_count}
            busy={busy}
            onKeep={() => setConfirmEnd(false)}
            onEnd={() =>
              void run(async () => {
                await closeClassCheckinSession(session.id, 'Ended by the lecturer');
                onClosed();
              })
            }
          />
        )}
        {addByHand && (
          <AddByHandSheet
            board={board}
            busy={busy}
            onClose={() => setAddByHand(false)}
            onAdd={(studentId: string) => void run(() => addClassCheckinByHand({ sessionId: session.id, studentId }))}
          />
        )}
      </>
    );
  }

  return (
    <>
      <LiveCodePage
        session={session}
        skewMs={skewMs}
        attendeeCount={session.attendee_count}
        expectedCount={session.expected_count}
        error={error}
        onEnd={() => setConfirmEnd(true)}
        onProject={() => setProjector(true)}
        onRoster={() => {
          haptic('light');
          setView('roster');
        }}
      />

      {projector && (
        <LiveProjector
          courseCode={session.course_code}
          secret={session.code_secret}
          skewMs={skewMs}
          onClose={() => setProjector(false)}
        />
      )}

      {confirmEnd && (
        <EndSessionDialog
          attendeeCount={session.attendee_count}
          expectedCount={session.expected_count}
          busy={busy}
          onKeep={() => setConfirmEnd(false)}
          onEnd={() =>
            void run(async () => {
              await closeClassCheckinSession(session.id, 'Ended by the lecturer');
              onClosed();
            })
          }
        />
      )}
    </>
  );
}

/** 392 · the design's alert over the live code: keep open, or end now. */
function EndSessionDialog({
  attendeeCount,
  expectedCount,
  busy,
  onKeep,
  onEnd,
}: {
  attendeeCount: number;
  expectedCount: number;
  busy: boolean;
  onKeep: () => void;
  onEnd: () => void;
}) {
  return (
    <LecturerEndConfirm
      attendeeCount={attendeeCount}
      expectedCount={expectedCount}
      busy={busy}
      onKeep={onKeep}
      onEnd={onEnd}
    />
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
            onChange={(event) => setDepartment(event.target.value)}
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
                onChange={(event) => setCourseCode(event.target.value.toUpperCase())}
                placeholder="Course code (e.g. CSC 301)"
                aria-label="Course code"
                className="h-[46px] w-full rounded-[14px] bg-surface px-3.5 text-[15px] text-ink placeholder:text-ink-3 focus:outline-none focus:ring-2 focus:ring-focus"
              />
              <input
                type="text"
                inputMode="numeric"
                value={level}
                onChange={(event) => setLevel(event.target.value.replace(/[^0-9]/g, '').slice(0, 3))}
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
              <Button
                className="w-full"
                loading={busy}
                disabled={!lecturerId || courseCode.trim().length < 2}
                onClick={() => void assign()}
              >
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
  initialStep = 'start',
}: {
  open: boolean;
  onClose: () => void;
  currentUser: AppUser;
  /** The design has no Reports link on the start page: the Campus door opens it. */
  initialStep?: 'start' | 'reports';
}) {
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [step, setStep] = useState<'start' | 'reports' | 'courses'>('start');

  useEffect(() => {
    if (!open) {
      setSessionId(null);
      setStep('start');
      return;
    }
    setStep(initialStep);
  }, [open, initialStep]);

  const close = () => {
    setSessionId(null);
    setStep('start');
    onClose();
  };

  return (
    <>
      {/* Every one of these is a full page in the design, so none of them is a
          sheet: the page brings its own nav bar, back control and footer. */}
      {open && !sessionId && step === 'start' && (
        <StartAttendance
          currentUser={currentUser}
          onStarted={(id) => setSessionId(id)}
          onClose={close}
          onOpenCourses={() => setStep('courses')}
        />
      )}

      {open && sessionId && <LiveSession sessionId={sessionId} onClosed={close} />}

      <AttendanceReportsFlow open={open && step === 'reports'} onClose={() => setStep('start')} />

      <CoursesAndLecturersSheet
        open={open && step === 'courses'}
        onClose={() => setStep('start')}
        currentUser={currentUser}
      />
    </>
  );
}
