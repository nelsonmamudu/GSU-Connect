/*
 * Chapter 13 · Class Check-in, opened through `?checkin=<id>` (rows 380–395).
 *
 * Every row is one of the existing Chapter 13 screens — the student code pages,
 * the lecturer start/live/roster/report pages, the projector — mounted with the
 * frame's own fixture. One state per screen, the same components the live app
 * uses in CampusView and CheckinLecturer, so the capture shows the real UI.
 */
import React, { useMemo, useState } from 'react';
import { StudentCheckinPage, type StudentCheckinState } from './checkin/StudentCheckinPages';
import {
  LecturerEndConfirm,
  LecturerLivePage,
  LecturerReportsPage,
  LecturerRosterPage,
  LecturerStartPage,
  LecturerSummaryPage,
  type RosterTab,
} from './checkin/LecturerCheckinPages';
import { CheckinProjector } from './checkin/CheckinProjector';
import type {
  ActiveClassCheckinSession,
  CheckinAbsentRow,
  CheckinBoard,
  CheckinBoardRow,
  CheckinRecordSummary,
} from '../services/classCheckinService';
import type { AttendanceCourse } from '../lib/attendance';
import type { CheckinScreenId } from '../lib/checkinDoor';

const venueSession = (over: Partial<ActiveClassCheckinSession> = {}): ActiveClassCheckinSession => ({
  id: 'sess-csc301',
  course_code: 'CSC 301',
  course_title: 'Operating Systems',
  venue: 'LT2',
  venue_lat: null,
  venue_lng: null,
  radius_m: 150,
  uses_location: true,
  department: 'Computer Science',
  level: '300',
  session_date: '2026-03-05',
  starts_at: '2026-03-05T08:00:00',
  opens_at: '2026-03-05T07:50:00',
  expires_at: '2026-03-05T08:15:00',
  status: 'open',
  seconds_left: 420,
  created_by: 'u-abdullahi',
  creator_name: 'Dr. Abdullahi',
  is_creator: false,
  attendee_count: 24,
  expected_count: 64,
  my_record: null,
  ...over,
});

const record = (over: Partial<CheckinRecordSummary> = {}): CheckinRecordSummary => ({
  status: 'present',
  checked_in_at: '2026-03-05T08:04:00',
  flag: null,
  distance_m: null,
  ...over,
});

const COURSES: AttendanceCourse[] = [
  {
    course_code: 'CSC 301',
    course_title: 'Operating Systems',
    total_sessions: 9,
    attended: 8,
    late: 0,
    absent: 1,
    present: 8,
    percentage: 88,
    current_streak: 4,
    classes: [],
  },
  {
    course_code: 'CSC 205',
    course_title: 'Data Structures',
    total_sessions: 7,
    attended: 5,
    late: 0,
    absent: 2,
    present: 5,
    percentage: 72,
    current_streak: 1,
    classes: [],
  },
  {
    course_code: 'MTH 201',
    course_title: 'Linear Algebra',
    total_sessions: 11,
    attended: 6,
    late: 0,
    absent: 5,
    present: 6,
    percentage: 54,
    current_streak: 0,
    classes: [],
  },
];

const NAMES = [
  'Amina Bello',
  'Ibrahim Musa',
  'Hauwa Yusuf',
  'Sani Garba',
  'Zainab Aliyu',
  'Chidi Okafor',
  'Blessing Eze',
  'Maryam Isa',
  'Yusuf Adamu',
  'Fatima Sule',
  'Musa Danjuma',
  'Aisha Lawal',
];

const idFor = (index: number): string => `GSU/22/CSC/${String(1000 + index).padStart(4, '0')}`;

const clockAt = (minutes: number): string => `2026-03-05T08:${String(minutes).padStart(2, '0')}:00`;

function presentRows(count: number): CheckinBoardRow[] {
  return Array.from({ length: count }, (_, index) => {
    const base: CheckinBoardRow = {
      record_id: `rec-present-${index}`,
      student_id: `stu-${index}`,
      full_name: NAMES[index % NAMES.length],
      id_number: idFor(1100 + index),
      level: '300',
      checked_in_at: clockAt(Math.min(59, index)),
      status: 'present',
      flag: null,
      distance_m: null,
      edited_at: null,
      duplicate_device: false,
    };
    if (index === 3) {
      return { ...base, full_name: 'Sani Garba', id_number: 'GSU/22/CSC/1033', checked_in_at: clockAt(3), flag: 'far_from_room', distance_m: 380 };
    }
    if (index === 4) return { ...base, full_name: 'Zainab Aliyu', checked_in_at: clockAt(4) };
    if (index === 5) return { ...base, full_name: 'Chidi Okafor', checked_in_at: clockAt(5) };
    if (index === 6) return { ...base, full_name: 'Blessing Eze', checked_in_at: clockAt(6) };
    if (index === 7) return { ...base, full_name: 'Maryam Isa', checked_in_at: clockAt(7) };
    return base;
  });
}

function flaggedRows(): CheckinBoardRow[] {
  return [
    {
      record_id: 'rec-flag-1',
      student_id: 'stu-flag-1',
      full_name: 'Zainab Aliyu',
      id_number: 'GSU/22/CSC/1104',
      level: '300',
      checked_in_at: clockAt(4),
      status: 'present',
      flag: 'far_from_room',
      distance_m: 380,
      edited_at: null,
      duplicate_device: false,
    },
    {
      record_id: 'rec-flag-2',
      student_id: 'stu-flag-2',
      full_name: 'Blessing Eze',
      id_number: 'GSU/22/CSC/1106',
      level: '300',
      checked_in_at: clockAt(6),
      status: 'present',
      flag: 'location_off',
      distance_m: null,
      edited_at: null,
      duplicate_device: false,
    },
    {
      record_id: 'rec-flag-3',
      student_id: 'stu-flag-3',
      full_name: 'Chidi Okafor',
      id_number: 'GSU/22/CSC/1105',
      level: '300',
      checked_in_at: clockAt(5),
      status: 'present',
      flag: null,
      distance_m: null,
      edited_at: null,
      duplicate_device: true,
    },
  ];
}

function absentRows(count: number): CheckinAbsentRow[] {
  return Array.from({ length: count }, (_, index) => ({
    student_id: `stu-absent-${index}`,
    full_name: `${NAMES[(index + 5) % NAMES.length]} ${index > 11 ? index + 1 : ''}`.trim(),
    id_number: idFor(1200 + index),
    level: '300',
  }));
}

function boardFixture(input: {
  attendee: number;
  expected: number;
  flagged: number;
  absent: number;
}): CheckinBoard {
  const { attendee, expected, flagged, absent } = input;
  return {
    session: {
      id: 'sess-csc301-live',
      code: 'K7Q2M4',
      code_secret: null,
      code_step: 0,
      code_step_seconds: 20,
      code_window_ends_at: '2026-03-05T08:00:20',
      server_now_ms: Date.now(),
      course_code: 'CSC 301',
      course_title: 'Operating Systems',
      venue: 'LT2',
      department: 'Computer Science',
      level: '300',
      session_date: '2026-03-05',
      starts_at: '2026-03-05T08:00:00',
      opens_at: '2026-03-05T07:50:00',
      expires_at: '2026-03-05T08:15:00',
      status: 'open',
      radius_m: 150,
      venue_lat: null,
      venue_lng: null,
      attendee_count: attendee,
      expected_count: expected,
      opened_for_lecturer: false,
      closed_at: null,
      created_by: 'u-abdullahi',
      creator_name: 'Dr. Abdullahi',
      flagged_count: flagged,
      absent_count: absent,
    },
    present: presentRows(attendee),
    flagged: flaggedRows().slice(0, flagged),
    absent: absentRows(absent),
  };
}

const formatTime = (iso: string): string =>
  new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).toLowerCase();

const flagText = (row: CheckinBoardRow): string | null => {
  if (row.flag === 'far_from_room') return row.distance_m === null ? 'Far from the room' : `${Math.round(row.distance_m)} m away`;
  if (row.flag === 'location_off') return 'Phone offline';
  if (row.duplicate_device) return 'Second device';
  return null;
};

export interface CheckinChapterViewProps {
  screen: CheckinScreenId;
  onNavigate: (screen: CheckinScreenId) => void;
  onClose: () => void;
}

export const CheckinChapterView: React.FC<CheckinChapterViewProps> = ({ screen, onNavigate, onClose }) => {
  const [code, setCode] = useState('K7Q2M4');
  const [asked, setAsked] = useState(false);
  const [minutes, setMinutes] = useState(15);
  const [gpsCheck, setGpsCheck] = useState(true);
  const [rosterTab, setRosterTab] = useState<RosterTab>('present');

  const projectorSkew = useMemo(() => {
    const now = Date.now();
    const windowEnd = (Math.floor(now / 20000) + 1) * 20000;
    // Land just under 12 seconds left so the capture holds "New code in 12s".
    return windowEnd - 11900 - now;
  }, []);

  const rosterBoard = boardFixture({ attendee: 62, expected: 128, flagged: 3, absent: 63 });
  const flaggedBoard = boardFixture({ attendee: 58, expected: 142, flagged: 3, absent: 81 });
  const endBoard = boardFixture({ attendee: 58, expected: 142, flagged: 3, absent: 81 });

  let body: React.ReactNode = null;

  if (screen === 'checkin-student' || screen === 'checkin-wrong') {
    const wrong = screen === 'checkin-wrong';
    body = (
      <StudentCheckinPage
        state={wrong ? 'wrong' : 'entry'}
        session={venueSession()}
        record={null}
        code={wrong ? 'K7Q2X4' : code}
        onChangeCode={(value) => setCode(value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))}
        error={wrong ? 'That code has changed. Look at the board for the new one.' : null}
        submitting={false}
        secondsLeft={12}
        streak={9}
        points={10}
        attendance={COURSES}
        askedLecturer={asked}
        onClose={onClose}
        onDone={() => onNavigate('checkin-success')}
        onWhy={() => onNavigate('checkin-why')}
        onAskLecturer={() => setAsked(true)}
        onOpenAttendance={() => onNavigate('attendance-mine')}
        onScan={() => undefined}
        nextClassLine="Next: CSC 301 at 8:00 in LT3"
        onRetry={() => onNavigate('checkin-student')}
        onRetrySession={() => onNavigate('checkin-student')}
        onOpenTimetable={onClose}
      />
    );
  } else if (screen === 'checkin-states') {
    const variant = new URLSearchParams(window.location.search).get('variant');
    const state: StudentCheckinState =
      variant === 'closed' || variant === 'offline' || variant === 'checked-in' ? variant : 'no-class';
    body = (
      <StudentCheckinPage
        state={state}
        session={venueSession()}
        record={record()}
        code=""
        onChangeCode={() => undefined}
        error={null}
        submitting={false}
        secondsLeft={12}
        streak={9}
        points={10}
        attendance={COURSES}
        askedLecturer={asked}
        onClose={() => onNavigate('checkin-student')}
        onDone={() => onNavigate('checkin-student')}
        onWhy={() => onNavigate('checkin-why')}
        onAskLecturer={() => setAsked(true)}
        onOpenAttendance={() => onNavigate('attendance-mine')}
        onScan={() => undefined}
        nextClassLine="Next: CSC 301 at 8:00 in LT3"
        onRetry={() => onNavigate('checkin-student')}
        onRetrySession={() => onNavigate('checkin-student')}
        onOpenTimetable={onClose}
      />
    );
  } else if (screen === 'checkin-why') {
    body = (
      <StudentCheckinPage
        state="why"
        session={venueSession({ radius_m: 150 })}
        record={record({ flag: 'far_from_room', distance_m: 380 })}
        code=""
        onChangeCode={() => undefined}
        error={null}
        submitting={false}
        secondsLeft={12}
        streak={9}
        points={10}
        attendance={COURSES}
        askedLecturer={asked}
        onClose={() => onNavigate('checkin-gps')}
        onDone={() => onNavigate('checkin-gps')}
        onWhy={() => undefined}
        onAskLecturer={() => setAsked(true)}
        onOpenAttendance={() => onNavigate('attendance-mine')}
        onScan={() => undefined}
        nextClassLine="Next: CSC 301 at 8:00 in LT3"
        onRetry={() => onNavigate('checkin-student')}
        onRetrySession={() => onNavigate('checkin-student')}
        onOpenTimetable={onClose}
      />
    );
  } else if (screen === 'attendance-mine') {
    body = (
      <StudentCheckinPage
        state="attendance"
        session={venueSession()}
        record={null}
        code=""
        onChangeCode={() => undefined}
        error={null}
        submitting={false}
        secondsLeft={12}
        streak={9}
        points={10}
        attendance={COURSES}
        askedLecturer={asked}
        onClose={() => onNavigate('checkin-student')}
        onDone={() => onNavigate('checkin-student')}
        onWhy={() => onNavigate('checkin-why')}
        onAskLecturer={() => setAsked(true)}
        onOpenAttendance={() => onNavigate('attendance-mine')}
        onScan={() => undefined}
        nextClassLine="Next: CSC 301 at 8:00 in LT3"
        onRetry={() => onNavigate('checkin-student')}
        onRetrySession={() => onNavigate('checkin-student')}
        onOpenTimetable={onClose}
      />
    );
  } else if (screen === 'checkin-success') {
    body = (
      <StudentCheckinPage
        state="success"
        session={venueSession()}
        record={record()}
        code=""
        onChangeCode={() => undefined}
        error={null}
        submitting={false}
        secondsLeft={12}
        streak={10}
        points={10}
        attendance={COURSES}
        askedLecturer={asked}
        onClose={onClose}
        onDone={() => onNavigate('checkin-student')}
        onWhy={() => onNavigate('checkin-why')}
        onAskLecturer={() => setAsked(true)}
        onOpenAttendance={() => onNavigate('attendance-mine')}
        onScan={() => undefined}
        nextClassLine="Next: CSC 301 at 8:00 in LT3"
        onRetry={() => onNavigate('checkin-student')}
        onRetrySession={() => onNavigate('checkin-student')}
        onOpenTimetable={onClose}
      />
    );
  } else if (screen === 'checkin-gps') {
    body = (
      <StudentCheckinPage
        state="far"
        session={venueSession()}
        record={record({ flag: 'far_from_room', distance_m: 380 })}
        code=""
        onChangeCode={() => undefined}
        error={null}
        submitting={false}
        secondsLeft={12}
        streak={9}
        points={10}
        attendance={COURSES}
        askedLecturer={asked}
        onClose={onClose}
        onDone={() => onNavigate('checkin-student')}
        onWhy={() => onNavigate('checkin-why')}
        onAskLecturer={() => setAsked(true)}
        onOpenAttendance={() => onNavigate('attendance-mine')}
        onScan={() => undefined}
        nextClassLine="Next: CSC 301 at 8:00 in LT3"
        onRetry={() => onNavigate('checkin-student')}
        onRetrySession={() => onNavigate('checkin-student')}
        onOpenTimetable={onClose}
      />
    );
  } else if (screen === 'lect-class-pick' || screen === 'checkin-lecturer-start') {
    const compact = screen === 'lect-class-pick';
    body = (
      <LecturerStartPage
        courseCode="CSC 301"
        courseLine="Operating Systems · LT2"
        minutes={minutes}
        gpsCheck={gpsCheck}
        radius={150}
        error={null}
        starting={false}
        loading={false}
        hasCourses
        canAssign={false}
        openSessionId={null}
        compact={compact}
        classRight="CSC 301 · LT2"
        onClose={compact ? () => onNavigate('checkin-lecturer-start') : onClose}
        onPickClass={() => undefined}
        onPickOpen={() => undefined}
        onToggleGps={setGpsCheck}
        onStart={() => onNavigate('checkin-lecturer-code')}
        onCourses={() => undefined}
      />
    );
  } else if (screen === 'checkin-lecturer-code') {
    body = (
      <LecturerLivePage
        courseCode="CSC 301"
        code="K7Q2M4"
        secondsLeft={12}
        fraction={0.62}
        attendeeCount={62}
        expectedCount={128}
        error={null}
        onEnd={() => onNavigate('checkin-end-confirm')}
        onProject={() => onNavigate('checkin-projector')}
        onRoster={() => onNavigate('checkin-roster')}
      />
    );
  } else if (screen === 'checkin-end-confirm') {
    body = (
      <>
        <LecturerRosterPage
          board={endBoard}
          tab="present"
          busy={false}
          error={null}
          onTab={() => undefined}
          onBack={() => onNavigate('checkin-lecturer-code')}
          onEnd={() => undefined}
          onAccept={() => undefined}
          onRefuse={() => undefined}
          onAddByHand={() => undefined}
          formatTime={formatTime}
          flagText={flagText}
        />
        <LecturerEndConfirm
          attendeeCount={58}
          expectedCount={142}
          busy={false}
          onKeep={() => onNavigate('checkin-lecturer-code')}
          onEnd={() => onNavigate('checkin-summary')}
        />
      </>
    );
  } else if (screen === 'checkin-roster' || screen === 'roster-flagged') {
    const flagged = screen === 'roster-flagged';
    const board = flagged ? flaggedBoard : rosterBoard;
    body = (
      <LecturerRosterPage
        board={board}
        tab={flagged ? 'flagged' : rosterTab}
        busy={false}
        error={null}
        onTab={(next) => setRosterTab(next)}
        onBack={() => onNavigate(flagged ? 'checkin-roster' : 'checkin-lecturer-code')}
        onEnd={() => onNavigate('checkin-end-confirm')}
        onAccept={() => undefined}
        onRefuse={() => undefined}
        onAddByHand={() => undefined}
        formatTime={formatTime}
        flagText={flagText}
      />
    );
  } else if (screen === 'checkin-projector') {
    body = (
      <CheckinProjector
        courseCode="CSC 301"
        code="K7Q2M4"
        secret={null}
        serverSkewMs={projectorSkew}
        open
        onClose={() => onNavigate('checkin-lecturer-code')}
      />
    );
  } else if (screen === 'attendance-export') {
    body = (
      <LecturerReportsPage
        past={[
          { sessionId: 'rep-1', title: 'Thu 5 Mar', sub: 'CSC 301 · 118 / 142' },
          { sessionId: 'rep-2', title: 'Thu 26 Feb', sub: 'CSC 301 · 131 / 142' },
          { sessionId: 'rep-3', title: 'Tue 24 Feb', sub: 'CSC 205 · nobody checked in yet' },
        ]}
        student={{ name: 'Zainab Aliyu', line: '5 of 8 · 62%' }}
        onClose={onClose}
        onOpenSession={() => onNavigate('checkin-summary')}
        onWarn={() => undefined}
        onShout={() => undefined}
        onDownload={() => undefined}
        downloadLabel="Download class list"
        notice={null}
      />
    );
  } else if (screen === 'checkin-summary') {
    body = (
      <LecturerSummaryPage
        courseCode="CSC 301"
        sessions={8}
        average={86}
        bars={[55, 64, 74, 80, 72, 84, 78, 90]}
        attention={[
          { name: 'Sani Garba', sub: '3 of 8 · 38%', tone: 'red', badge: 'Low' },
          { name: 'Zainab Aliyu', sub: '5 of 8 · 62%', tone: 'gold', badge: 'Watch' },
        ]}
        closing={false}
        onClose={() => onNavigate('attendance-export')}
        onShare={() => undefined}
      />
    );
  }

  return (
    <div className="ck pointer-events-none fixed inset-0 z-0" data-checkin-pane={screen} aria-hidden="true">
      {body}
    </div>
  );
};

export default CheckinChapterView;
