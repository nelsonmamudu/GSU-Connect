/*
 * The lecturer side of class check-in, drawn the way the design draws it.
 *
 * Screens 384, 385, 386, 390, 391, 392, 393, 394 and 395 of the design are full
 * pages, not sheets: they keep the design's own pixels (a 48px nav bar, 22px
 * cards, 52px buttons) and their own words. The data and the server calls stay
 * in CheckinLecturer.tsx — this file is only the drawing.
 */
import React from 'react';
import {
  AlertCircle,
  BookOpen,
  CalendarCheck,
  ChevronRight,
  Clock,
  Download,
  FileSpreadsheet,
  MapPin,
  Play,
  RefreshCw,
  Share,
  UserPlus,
} from 'lucide-react';
import { AlertBox, Back, Btn, Card, Foot, Group, Lbl, NavBar, Progress, Row, Rows, Screen, Seg, Tap, Toggle } from './CheckinKit';
import type { CheckinBoard, CheckinBoardRow } from '../../services/classCheckinService';

/** The design's initials disc: a flat coloured circle, no photo dependency. */
const DISC = ['#007aff', '#ff9500', '#5856d6', '#34c759', '#ff3b30', '#5ac8fa'] as const;

export const CkAvatar: React.FC<{ name: string; size: number }> = ({ name, size }) => {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
  const colour = DISC[name.length % DISC.length];
  return (
    <span
      aria-hidden="true"
      className="flex shrink-0 items-center justify-center rounded-full font-semibold text-white"
      style={{ width: size, height: size, background: colour, fontSize: Math.round(size * 0.4) }}
    >
      {initials}
    </span>
  );
};

/* ------------------------------------------------------------ 390 · start */

export const LecturerStartPage: React.FC<{
  courseCode: string;
  courseLine: string;
  minutes: number;
  gpsCheck: boolean;
  radius: number;
  error: string | null;
  starting: boolean;
  loading: boolean;
  hasCourses: boolean;
  canAssign: boolean;
  openSessionId: string | null;
  onClose: () => void;
  onPickClass: () => void;
  onPickOpen: () => void;
  /** The design draws this page twice: as a chooser (384) and as a class in
   *  full (390). Chooser until the lecturer has actually picked a class. */
  compact?: boolean;
  /** Right-hand value of the chooser's Class row, e.g. "CSC 301 · LT2". */
  classRight?: string;
  onToggleGps: (next: boolean) => void;
  onStart: () => void;
  onCourses: () => void;
}> = ({
  courseCode,
  courseLine,
  minutes,
  gpsCheck,
  radius,
  error,
  starting,
  loading,
  hasCourses,
  canAssign,
  openSessionId,
  onClose,
  onPickClass,
  onPickOpen,
  onToggleGps,
  onStart,
  onCourses,
  compact = false,
  classRight = '',
}) => (
  <Screen tab={!compact}>
    <NavBar left={<Back onClick={onClose} />} title="Start attendance" />
    {loading ? (
      <div className="ck-l2 mt-10 text-center text-[15px]">Loading your classes…</div>
    ) : !hasCourses ? (
      <div className="mt-10 px-8 text-center">
        <div className="text-[17px] font-semibold">No courses assigned to you yet</div>
        <div className="ck-l2 mt-1 text-[14px] leading-snug">
          {canAssign
            ? 'Assign a course to a lecturer and it will appear here.'
            : 'An admin assigns each course to its lecturer. Ask yours to add you to this course.'}
        </div>
        {canAssign && (
          <Btn className="mt-4" size="md" variant="tint" onClick={onCourses}>
            Courses and lecturers
          </Btn>
        )}
      </div>
    ) : (
      <>
        {error && (
          <div className="ck-red ck-red-15 mx-4 mt-3 flex items-start gap-2 rounded-[14px] p-3 text-[13px]">
            <AlertCircle size={16} className="mt-0.5 shrink-0" strokeWidth={2.2} />
            {error}
          </div>
        )}
        {compact ? (
          <>
            {/* Design p.125 (384): no group headings, the class on one line. */}
            <Card className="mt-2">
              <Row
                icon={BookOpen}
                color="var(--ck-blue)"
                title="Class"
                right={courseCode ? classRight || courseCode : 'Choose a class'}
                chev
                onClick={onPickClass}
              />
              <Row icon={Clock} color="var(--ck-orange)" title="Open for" right={`${minutes} min`} chev onClick={onPickOpen} />
            </Card>
            <Card className="mt-3">
              <Row
                icon={RefreshCw}
                color="var(--ck-green)"
                title="Rotating code"
                sub="Changes every 20 s"
                trailing={<Toggle on label="Rotating code, always on" />}
              />
              <Row
                icon={MapPin}
                color="var(--ck-red)"
                title="GPS check"
                sub={`Flag students ${radius} m away`}
                trailing={<Toggle on={gpsCheck} onChange={onToggleGps} label="GPS check" />}
              />
            </Card>
          </>
        ) : (
          <>
            <Group header="Class">
              <Row
                icon={BookOpen}
                color="var(--ck-blue)"
                title={courseCode || 'Choose a class'}
                sub={courseLine}
                chev
                onClick={onPickClass}
              />
              <Row icon={Clock} color="var(--ck-orange)" title="Open for" right={`${minutes} min`} chev onClick={onPickOpen} />
            </Group>
            <Group header="Verification">
              <Row
                icon={RefreshCw}
                color="var(--ck-green)"
                title="Rotating code"
                sub="Changes every 20 seconds"
                trailing={<Toggle on label="Rotating code, always on" />}
              />
              <Row
                icon={MapPin}
                color="var(--ck-red)"
                title="GPS check"
                sub={`Flag students outside ${radius} m`}
                trailing={<Toggle on={gpsCheck} onChange={onToggleGps} label="GPS check" />}
              />
            </Group>
          </>
        )}
        <Foot tab={!compact}>
          <Btn icon={compact ? undefined : Play} loading={starting} onClick={onStart}>
            {openSessionId ? 'Open live session' : 'Start session'}
          </Btn>
        </Foot>
      </>
    )}
  </Screen>
);

/* ------------------------------------------------- 391 · the live code */

export const LecturerLivePage: React.FC<{
  courseCode: string;
  code: string | null;
  secondsLeft: number;
  fraction: number;
  attendeeCount: number;
  expectedCount: number;
  error: string | null;
  onEnd: () => void;
  onProject: () => void;
  onRoster: () => void;
}> = ({ courseCode, code, secondsLeft, fraction, attendeeCount, expectedCount, error, onEnd, onProject, onRoster }) => {
  const R = 140;
  const circumference = 2 * Math.PI * R;
  return (
    <Screen tab>
      <NavBar
        left={<Back label="End" onClick={onEnd} />}
        title={`${courseCode} · Live`}
        right={<Tap onClick={onProject} label="Project"><span className="ck-acc text-[17px] font-semibold">Project</span></Tap>}
      />
      {error && (
        <div className="ck-red ck-red-15 mx-4 mt-2 flex items-start gap-2 rounded-[14px] p-3 text-[13px]">
          <AlertCircle size={16} className="mt-0.5 shrink-0" strokeWidth={2.2} />
          {error}
        </div>
      )}
      <div className="mt-4 flex flex-col items-center">
        <div className="relative flex h-[300px] w-[300px] items-center justify-center">
          <svg className="absolute inset-0" viewBox="0 0 300 300" aria-hidden="true">
            <circle cx="150" cy="150" r={R} stroke="var(--ck-fill2)" strokeWidth="10" fill="none" />
            <circle
              cx="150"
              cy="150"
              r={R}
              stroke="var(--ck-acc)"
              strokeWidth="10"
              fill="none"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={circumference * (1 - Math.max(0, Math.min(1, fraction)))}
              transform="rotate(-90 150 150)"
            />
          </svg>
          <div className="text-center">
            <div className="text-[58px] font-black leading-none tracking-[0.1em]">{code ?? '——————'}</div>
            <div className="ck-l2 mt-1 text-[15px]">New code in {secondsLeft}s</div>
          </div>
        </div>
      </div>
      <Tap
        onClick={onRoster}
        className="ck-fill mx-4 mt-3 flex w-[calc(100%-2rem)] items-center gap-3 rounded-[22px] px-4 py-[18px]"
        label="Open the roster"
      >
        <span className="ck-acc text-[40px] font-bold leading-[1.15] tabular-nums">{attendeeCount}</span>
        <span className="flex-1 text-[15px]">
          of {expectedCount} students checked in
          <Progress value={expectedCount > 0 ? attendeeCount / expectedCount : 0} className="mt-2" />
        </span>
        <ChevronRight size={18} className="ck-l3" strokeWidth={2.6} aria-hidden="true" />
      </Tap>
    </Screen>
  );
};

/* ------------------------------------------- 393 and 385 · the roster */

export type RosterTab = 'present' | 'flagged' | 'absent';

export const LecturerRosterPage: React.FC<{
  board: CheckinBoard;
  tab: RosterTab;
  busy: boolean;
  error: string | null;
  onTab: (tab: RosterTab) => void;
  onBack: () => void;
  onEnd: () => void;
  onAccept: (recordId: string) => void;
  onRefuse: (recordId: string) => void;
  onAddByHand: () => void;
  formatTime: (iso: string) => string;
  flagText: (row: CheckinBoardRow) => string | null;
}> = ({ board, tab, busy, error, onTab, onBack, onEnd, onAccept, onRefuse, onAddByHand, formatTime, flagText }) => {
  const counts = { present: board.present.length, flagged: board.flagged.length, absent: board.absent.length };
  const index = tab === 'present' ? 0 : tab === 'flagged' ? 1 : 2;
  /* The design draws this page twice: p.129 (393) is the present list, titled
     "Roster · 62" with End; p.128 (385) is the flagged list, titled
     "CSC 301 · live" with no End. */
  const flaggedView = tab !== 'present';
  return (
    /* p.128 (385) is a page without the tab bar; p.129 (393) keeps it. */
    <Screen tab={!flaggedView}>
      <NavBar
        left={<Back onClick={onBack} />}
        title={flaggedView ? `${board.session.course_code} · live` : `Roster · ${board.session.attendee_count}`}
        right={
          flaggedView ? undefined : (
            <Tap onClick={onEnd} label="End">
              <span className="ck-acc text-[16px] font-semibold">End</span>
            </Tap>
          )
        }
      />
      <div className="px-4">
        <Seg
          items={[`Present ${counts.present}`, `Flagged ${counts.flagged}`, `Absent ${counts.absent}`]}
          active={index}
          onChange={(next) => onTab(next === 0 ? 'present' : next === 1 ? 'flagged' : 'absent')}
        />
      </div>
      {error && (
        <div className="ck-red ck-red-15 mx-4 mt-2 flex items-start gap-2 rounded-[14px] p-3 text-[13px]">
          <AlertCircle size={16} className="mt-0.5 shrink-0" strokeWidth={2.2} />
          {error}
        </div>
      )}

      {tab === 'present' && (
        <div className="mt-2 px-4">
          {board.present.length === 0 && <div className="ck-l2 py-4 text-[14px]">Nobody yet.</div>}
          {board.present.map((row) => (
            <div key={row.record_id} className="ck-sep flex items-center gap-3 border-b py-2.5">
              <CkAvatar name={row.full_name} size={40} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[16px] font-semibold">{row.full_name}</div>
                <div className="ck-l2 truncate text-[12px]">{row.id_number}</div>
              </div>
              {row.status === 'late' && <span className="ck-gold-ink ck-gold-15 rounded-full px-2 py-0.5 text-[12px] font-semibold">Late</span>}
              {(row.flag === 'far_from_room' || row.flag === 'location_off') && (
                <span className="ck-gold-ink ck-gold-15 rounded-full px-2 py-0.5 text-[12px] font-semibold">GPS</span>
              )}
              <span className="ck-l2 text-[13px]">{formatTime(row.checked_in_at)}</span>
            </div>
          ))}
        </div>
      )}

      {tab === 'flagged' && (
        <>
          {board.flagged.length === 0 && <div className="ck-l2 mt-3 px-4 text-[14px]">No flags right now.</div>}
          {board.flagged.map((row) => (
            <div key={row.record_id} className="ck-card mx-4 mt-2.5 flex items-center gap-1.5 rounded-[20px] p-3 min-[360px]:gap-2">
              <CkAvatar name={row.full_name} size={38} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[14px] font-semibold min-[360px]:text-[16px]">{row.full_name}</div>
                <div className="ck-orange truncate text-[12px] min-[360px]:text-[13px]">{flagText(row) ?? 'Flagged'}</div>
              </div>
              <Btn size="sm" full={false} disabled={busy} onClick={() => onAccept(row.record_id)}>
                Accept
              </Btn>
              <Btn size="sm" full={false} variant="gray" disabled={busy} onClick={() => onRefuse(row.record_id)}>
                Refuse
              </Btn>
            </div>
          ))}
          <div className="px-4 pt-4">
            <Btn variant="tint" icon={UserPlus} onClick={onAddByHand}>
              Add a student by hand
            </Btn>
          </div>
        </>
      )}

      {tab === 'absent' && (
        <>
          <div className="mt-2 px-4">
            {board.absent.length === 0 && <div className="ck-l2 py-4 text-[14px]">Everyone is in.</div>}
            {board.absent.map((row) => (
              <div key={row.student_id} className="ck-sep flex items-center gap-3 border-b py-2.5">
                <CkAvatar name={row.full_name} size={40} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[16px] font-semibold">{row.full_name}</div>
                  <div className="ck-l2 truncate text-[12px]">{row.id_number}</div>
                </div>
                <span className="ck-orange text-[13px]">Absent</span>
              </div>
            ))}
          </div>
          <div className="px-4 pt-4">
            <Btn variant="tint" icon={UserPlus} onClick={onAddByHand}>
              Add a student by hand
            </Btn>
          </div>
        </>
      )}
    </Screen>
  );
};

/* ---------------------------------------------- 392 · end the session? */

export const LecturerEndConfirm: React.FC<{
  attendeeCount: number;
  expectedCount: number;
  busy: boolean;
  onKeep: () => void;
  onEnd: () => void;
}> = ({ attendeeCount, expectedCount, busy, onKeep, onEnd }) => (
  <AlertBox
    title="End this session?"
    message={`${attendeeCount} of ${expectedCount} students have checked in. Late students can ask you to accept them.`}
    actions={[
      { label: 'Keep open', onClick: onKeep },
      { label: 'End now', onClick: busy ? () => undefined : onEnd, danger: true },
    ]}
  />
);

/* ------------------------------------------ 386 · attendance reports */

export interface PastSessionRow {
  sessionId: string;
  title: string;
  sub: string;
}

export const LecturerReportsPage: React.FC<{
  past: PastSessionRow[];
  student: { name: string; line: string } | null;
  onClose: () => void;
  onOpenSession: (sessionId: string) => void;
  onWarn: () => void;
  onShout: () => void;
  onDownload: () => void;
  downloadLabel: string;
  notice: string | null;
}> = ({ past, student, onClose, onOpenSession, onWarn, onShout, onDownload, downloadLabel, notice }) => (
  <Screen>
    <NavBar
      left={<Back onClick={onClose} />}
      title="Attendance reports"
      right={<Tap onClick={onDownload} label="Download class list"><Download size={22} className="ck-acc" strokeWidth={2.2} aria-hidden="true" /></Tap>}
    />
    <Lbl>Past sessions</Lbl>
    <Rows>
      {past.length === 0 && <div className="ck-l2 px-4 py-3 text-[14px]">No sessions yet.</div>}
      {past.map((row) => (
        <Row key={row.sessionId} icon={CalendarCheck} color="var(--ck-blue)" title={row.title} sub={row.sub} chev onClick={() => onOpenSession(row.sessionId)} />
      ))}
    </Rows>
    <Lbl>One student</Lbl>
    {student ? (
      <div className="ck-card mx-4 rounded-[22px] p-4">
        <div className="flex items-center gap-3">
          <CkAvatar name={student.name} size={46} />
          <div className="flex-1">
            <div className="text-[16px] font-semibold">{student.name}</div>
            <div className="ck-l2 text-[13px]">{student.line}</div>
          </div>
        </div>
        <div className="mt-3 flex gap-2">
          <Btn size="sm" variant="tint" full={false} onClick={onWarn}>
            Send a warning
          </Btn>
          <Btn size="sm" variant="gray" full={false} onClick={onShout}>
            Send a shout-out
          </Btn>
        </div>
        {notice && <div className="ck-l2 mt-2 text-[13px]">{notice}</div>}
      </div>
    ) : (
      <div className="ck-l2 mx-4 text-[14px]">Open a session to see its students.</div>
    )}
    <Foot>
      <Btn variant="gray" icon={FileSpreadsheet} onClick={onDownload} loading={downloadLabel === 'Preparing CSV…'}>
        {downloadLabel}
      </Btn>
    </Foot>
  </Screen>
);

/* --------------------------------------------- 395 · attendance summary */

export interface SummaryAttentionRow {
  name: string;
  sub: string;
  tone: 'red' | 'gold';
  badge: string;
}

export const LecturerSummaryPage: React.FC<{
  courseCode: string;
  sessions: number;
  average: number;
  bars: number[];
  attention: SummaryAttentionRow[];
  closing: boolean;
  onClose: () => void;
  onShare: () => void;
}> = ({ courseCode, sessions, average, bars, attention, closing, onClose, onShare }) => (
  <Screen tab>
    <NavBar
      left={<Back onClick={onClose} />}
      title="Attendance report"
      right={<Tap onClick={onShare} label="Share the report"><Share size={22} className="ck-acc" strokeWidth={2.2} aria-hidden="true" /></Tap>}
    />
    <div className="ck-fill mx-4 rounded-[24px] p-4">
      <div className="ck-l2 text-[13px] font-semibold">
        {courseCode} · {sessions} {sessions === 1 ? 'session' : 'sessions'}
      </div>
      <div className="mt-1 flex items-end gap-1 text-[42px] font-bold leading-none">
        {average}
        <span className="ck-l2 pb-1 text-[20px]">% avg</span>
      </div>
      <div className="mt-4 flex h-[90px] items-end gap-2">
        {bars.map((height, index) => (
          <div
            key={index}
            className="ck-acc-bg flex-1 rounded-t-[8px]"
            style={{ height: `${height}%`, opacity: 0.4 + index * 0.08 }}
          />
        ))}
      </div>
    </div>
    {closing && <div className="ck-l2 mt-3 text-center text-[13px]">Closing the session…</div>}
    <Group header="Needs attention">
      {attention.length === 0 && <div className="ck-l2 px-4 py-3 text-[14px]">Everyone is above 75%.</div>}
      {attention.map((row) => (
        <Row
          key={row.name}
          leading={<CkAvatar name={row.name} size={36} />}
          title={row.name}
          sub={row.sub}
          right={
            <span
              className={`rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ${
                row.tone === 'red' ? 'ck-red ck-red-15' : 'ck-gold ck-gold-15'
              }`}
            >
              {row.badge}
            </span>
          }
        />
      ))}
    </Group>
    <div className="h-[120px]" />
  </Screen>
);
