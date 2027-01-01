import React, { useEffect, useRef } from 'react';
import {
  AlertCircle,
  ChartPie,
  CalendarDays,
  Check,
  CheckCircle2,
  Flame,
  Lock,
  PinOff,
  ScanQrCode,
  Radio,
  RefreshCw,
  Send,
  Target,
  Timer,
  Trophy,
  WifiOff,
} from 'lucide-react';
import type { ActiveClassCheckinSession, CheckinRecordSummary } from '../../services/classCheckinService';
import type { AttendanceCourse } from '../../lib/attendance';
import { attendanceCaption, attendanceTone } from '../../lib/attendance';
import { CHECKIN_CODE_LENGTH } from '../../lib/classCheckinHelpers';
import { Back, Btn, Foot, Hero, NavBar, Progress, Row, Rows, Screen, Tap } from './CheckinKit';

/**
 * Student check-in: screens 380, 381, 382, 383, 387, 388 and 389.
 *
 * Each is a full-screen page in the final design, so none is drawn in a sheet.
 * The six tiles are the same component on 380 and 388 — the design only changes
 * their paint for the wrong-code state — and 381's four cards are one card
 * family drawn once per state: a student sees the one that is true now, never
 * the four-card sheet (the sheet exists only in the design and in the proof).
 */

export type StudentCheckinState =
  | 'entry'
  | 'wrong'
  | 'success'
  | 'far'
  | 'why'
  | 'attendance'
  /* 381's four states, each its own page: no class open, already checked in,
     the session closed, no network. */
  | 'no-class'
  | 'checked-in'
  | 'closed'
  | 'offline';

export interface StudentCheckinProps {
  state: StudentCheckinState;
  session: ActiveClassCheckinSession | null;
  record: (CheckinRecordSummary & { attendee_count?: number; expected_count?: number }) | null;
  code: string;
  onChangeCode: (value: string) => void;
  error: string | null;
  submitting: boolean;
  /** Seconds until the code on the board rotates. */
  secondsLeft: number;
  streak: number;
  points: number;
  attendance: AttendanceCourse[];
  askedLecturer: boolean;
  onClose: () => void;
  onDone: () => void;
  onWhy: () => void;
  onAskLecturer: () => void;
  onOpenAttendance: () => void;
  onScan: () => void;
  /** The class that is next on the timetable, already in the design's words. */
  nextClassLine: string;
  onRetry: () => void;
  /** Reload the live session — the offline state's Try again, never the code page. */
  onRetrySession: () => void;
  onOpenTimetable: () => void;
}

function courseLine(session: ActiveClassCheckinSession | null): string {
  if (!session) return '';
  return session.course_title ? `${session.course_code} · ${session.course_title}` : session.course_code;
}

const clockLine = (iso: string | null | undefined): string => {
  if (!iso) return '';
  return new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
};

/** Six tiles: filled ones use the fill, the next one is outlined in green. */
const CodeTiles: React.FC<{ value: string; wrong?: boolean }> = ({ value, wrong = false }) => {
  const chars = Array.from({ length: CHECKIN_CODE_LENGTH }, (_, index) => value[index] ?? '');
  const active = Math.min(value.length, CHECKIN_CODE_LENGTH - 1);
  return (
    <div className="mt-8 flex justify-center gap-2.5">
      {chars.map((char, index) => (
        <div
          key={index}
          className={`flex h-[66px] w-[48px] items-center justify-center rounded-[16px] text-[30px] font-bold ${
            wrong
              ? 'ck-red-soft ck-red ck-red-ring'
              : index === active && !char
                ? 'ck-card ck-acc-ring'
                : 'ck-fill'
          }`}
        >
          {char}
        </div>
      ))}
    </div>
  );
};

/**
 * 381's one-card state, drawn to p.124.
 *
 * The design's 16/13 type and 32px pill wrap both lines even on its own page;
 * at 375 the card has to keep each line whole beside the pill, so the type,
 * the icon and the pill sit one step down (15/12.5, a 40px icon, a 28px pill)
 * and the card keeps the design's 22px radius, 16px padding and fill icon.
 */
const StateCard: React.FC<{
  icon: React.ComponentType<{ size?: number; className?: string; strokeWidth?: number }>;
  title: string;
  sub: string;
  action?: { label: string; onClick: () => void };
}> = ({ icon: Icon, title, sub, action }) => (
  <div className="ck-card flex items-center gap-2 rounded-[22px] p-4 shadow-[0_0_0_1px_var(--ck-sep)]">
    <span className="ck-fill ck-l2 flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-[13px]">
      <Icon size={20} strokeWidth={2.2} />
    </span>
    <span className="min-w-0 flex-1">
      <span className="ck-label block text-[15px] font-semibold">{title}</span>
      <span className="ck-l2 block text-[12.5px] leading-snug">{sub}</span>
    </span>
    {action && (
      <Btn size="xs" variant="tint" full={false} onClick={action.onClick}>
        {action.label}
      </Btn>
    )}
  </div>
);

const TONE_COLOR = { good: 'ck-acc', watch: 'ck-gold', 'at-risk': 'ck-red' } as const;
const TONE_BAR = { good: 'ck-acc-bg', watch: 'bg-[var(--ck-gold)]', 'at-risk': 'bg-[var(--ck-red)]' } as const;

export const StudentCheckinPage: React.FC<StudentCheckinProps> = ({
  state,
  session,
  record,
  code,
  onChangeCode,
  error,
  submitting,
  secondsLeft,
  streak,
  points,
  attendance,
  askedLecturer,
  onClose,
  onDone,
  onWhy,
  onAskLecturer,
  onOpenAttendance,
  onScan,
  nextClassLine,
  onRetry,
  onRetrySession,
  onOpenTimetable,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const venue = session?.venue || 'the room';

  /* The design draws the phone's keyboard on 380 and 388. The app focuses the
     field so the real keyboard opens; the drawn keys belong to the device. */
  useEffect(() => {
    if (state !== 'entry' && state !== 'wrong') return undefined;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 140);
    return () => window.clearTimeout(timer);
  }, [state]);

  /* 383 · My attendance — the design keeps the tab bar on this one. */
  if (state === 'attendance') {
    return (
      <Screen tab>
        <NavBar left={<Back onClick={onClose} />} title="My attendance" />
        <div className="mx-4 space-y-2.5">
          {attendance.map((course) => {
            const tone = attendanceTone(course.percentage);
            return (
              <div key={course.course_code} className="ck-card rounded-[22px] p-4 shadow-[0_0_0_1px_var(--ck-sep)]">
                <div className="flex items-center justify-between">
                  <div className="text-[17px] font-semibold">{course.course_code}</div>
                  <div className={`text-[22px] font-bold ${TONE_COLOR[tone]}`}>{course.percentage}%</div>
                </div>
                <Progress value={course.percentage / 100} color={TONE_BAR[tone]} className="mt-2" />
                <div className="ck-l2 mt-1.5 text-[13px]">{attendanceCaption(course)}</div>
              </div>
            );
          })}
          {attendance.length === 0 && (
            <div className="ck-card rounded-[22px] p-4 text-[15px] shadow-[0_0_0_1px_var(--ck-sep)]">
              No attendance yet. Your first class check-in starts it.
            </div>
          )}
        </div>
      </Screen>
    );
  }

  /* 381 · the four states of the same card family, one page each. The design
     draws them together to show the family; a student only ever gets the one
     that is true now, chosen from the real session in CampusView. */
  if (state === 'no-class' || state === 'checked-in' || state === 'closed' || state === 'offline') {
    const checkedInAt = record?.checked_in_at ? clockLine(record.checked_in_at) : '';
    const closedAt = session?.expires_at ? clockLine(session.expires_at) : '';
    return (
      <Screen tab>
        <NavBar left={<Back onClick={onClose} />} title="Check in" />
        <div className="mx-4">
          {state === 'no-class' && (
            <StateCard
              icon={CalendarDays}
              title="No class is open right now"
              sub={nextClassLine}
              action={{ label: 'Timetable', onClick: onOpenTimetable }}
            />
          )}
          {state === 'checked-in' && (
            <StateCard
              icon={CheckCircle2}
              title="You’re already checked in"
              sub={[session?.course_code, checkedInAt, 'counted present'].filter(Boolean).join(' · ')}
            />
          )}
          {state === 'closed' && (
            <StateCard
              icon={Lock}
              title="This session has closed"
              sub={
                closedAt
                  ? `The lecturer ended it at ${closedAt}. Ask them if you were there.`
                  : 'The lecturer ended it. Ask them if you were there.'
              }
            />
          )}
          {state === 'offline' && (
            <StateCard
              icon={WifiOff}
              title="No network"
              /* The design promises the code is queued; the app has no offline
                 queue, so the sentence says what actually happens. */
              sub="Check-in needs a connection. Try again when you’re back online."
              action={{ label: 'Try again', onClick: onRetrySession }}
            />
          )}
        </div>
      </Screen>
    );
  }

  /* 387 · success. */
  if (state === 'success') {
    return (
      <Screen>
        <div className="mt-24">
          <Hero
            icon={Check}
            title="You’re checked in!"
            sub={`${session?.course_code ?? ''}${record?.checked_in_at ? ` · ${clockLine(record.checked_in_at)}` : ''} · ${venue}`}
          />
        </div>
        <div className="mx-5 mt-8 flex flex-wrap justify-center gap-2 min-[360px]:gap-3">
          {streak > 0 && (
            <div className="ck-orange-soft ck-orange flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-2 text-[14px] font-semibold min-[360px]:px-4 min-[360px]:text-[15px]">
              <Flame size={17} fill="currentColor" strokeWidth={0} />
              {streak}-class streak
            </div>
          )}
          <div className="ck-accsoft ck-acc flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-2 text-[14px] font-semibold min-[360px]:px-4 min-[360px]:text-[15px]">
            <Trophy size={17} strokeWidth={2.2} />+{points || 10} pts
          </div>
        </div>
        <Foot>
          <Btn onClick={onDone}>Done</Btn>
        </Foot>
      </Screen>
    );
  }

  /* 389 · flagged, far from the room. */
  if (state === 'far') {
    return (
      <Screen>
        <div className="mt-20">
          <Hero
            icon={PinOff}
            tone="orange"
            title={`You seem far from ${venue}`}
            sub="Your check-in was recorded but flagged for the lecturer to review."
          />
        </div>
        <Foot>
          <Btn onClick={onDone}>Okay</Btn>
          <Btn variant="plain" onClick={onWhy}>
            I’m in class. Why is this?
          </Btn>
        </Foot>
      </Screen>
    );
  }

  /* 382 · why the record was flagged. */
  if (state === 'why') {
    return (
      <Screen>
        <NavBar left={<Back onClick={onDone} />} title="Why was I flagged?" />
        <div className="mx-4 mt-2 rounded-[22px] bg-[color-mix(in_srgb,var(--ck-gold)_12%,transparent)] p-4">
          <div className="flex items-center gap-2 text-[16px] font-bold text-[#8a5a00] dark:text-[var(--ck-gold)]">
            <PinOff size={18} strokeWidth={2.2} /> You’re {record?.distance_m ? Math.round(record.distance_m) : 380} m from {venue}
          </div>
          <div className="mt-1 text-[14px] leading-snug">
            Check-in works within {session?.radius_m ?? 150} m of the room. Your phone’s location may be approximate, or you may be
            outside.
          </div>
        </div>
        <Rows className="mt-3">
          <Row icon={Target} color="var(--ck-blue)" title="Turn on precise location" chev onClick={onWhy} />
          <Row icon={RefreshCw} color="var(--ck-green)" title="Try checking in again" chev onClick={onRetry} />
        </Rows>
        <Foot>
          <Btn icon={Send} onClick={onAskLecturer} loading={askedLecturer}>
            {askedLecturer ? 'Note sent' : 'Ask my lecturer to accept'}
          </Btn>
        </Foot>
      </Screen>
    );
  }

  /* 380 and 388 · the code entry, in its normal and wrong states. */
  const wrong = state === 'wrong';
  return (
    <Screen>
      <NavBar
        left={<Back onClick={onClose} />}
        title="Class check-in"
        right={
          // The wrong-code page (388) has no nav actions in the design.
          wrong ? undefined : (
          <span className="flex items-center gap-4">
            <Tap onClick={onOpenAttendance} label="My attendance">
              <ChartPie size={23} className="ck-acc" strokeWidth={2.2} aria-hidden="true" />
            </Tap>
            <Tap onClick={onScan} label="Scan a QR code">
              <ScanQrCode size={24} className="ck-acc" strokeWidth={2.2} aria-hidden="true" />
            </Tap>
          </span>
          )
        }
      />

      {!wrong && (
      <div className="ck-accsoft mx-4 flex items-center gap-3 rounded-[22px] p-3.5">
        <span className="ck-acc-bg flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] text-white">
          <Radio size={22} strokeWidth={2.2} />
        </span>
        <span className="flex-1">
          <span className="ck-acc block text-[13px] font-semibold">Live now</span>
          <span className="ck-label block text-[17px] font-semibold">{courseLine(session) || 'No class is live'}</span>
        </span>
      </div>
      )}

      <div className="mt-10 text-center">
        <div className="text-[24px] font-bold tracking-[-0.02em]">Enter the code on the board</div>
        {!wrong && <div className="ck-l2 mt-1 text-[15px]">It changes every 20 seconds</div>}
      </div>

      <div className="relative">
        <CodeTiles value={code} wrong={wrong} />
        <input
          ref={inputRef}
          id="checkin-code-input"
          value={code}
          onChange={(event) => onChangeCode(event.target.value)}
          inputMode="text"
          autoCapitalize="characters"
          autoComplete="one-time-code"
          maxLength={CHECKIN_CODE_LENGTH}
          aria-label="Check-in code"
          aria-invalid={wrong ? true : undefined}
          className="absolute inset-0 h-full w-full opacity-0"
        />
      </div>

      {wrong ? (
        <div className="ck-red mx-6 mt-5 flex items-start gap-2 text-[15px]">
          <AlertCircle size={18} className="mt-0.5 shrink-0" strokeWidth={2.2} />
          {error || 'That code has changed. Look at the board for the new one.'}
        </div>
      ) : (
        <div className="mt-5 flex justify-center">
          <div className="ck-orange flex items-center gap-1.5 text-[14px] font-semibold">
            <Timer size={16} strokeWidth={2.4} />
            {submitting ? 'Checking…' : `Code changes in ${secondsLeft}s`}
          </div>
        </div>
      )}

      {/* The wrong page stops at the error line in the design. */}
      {!wrong && (
      /* The design's strip is a legend of the three outcomes, not three doors.
         Tapping one must not fake a state, so it reads as words, as drawn. */
      <div className="ck-sep mx-5 mt-4 flex justify-center gap-2 rounded-[14px] border border-dashed p-2 text-[11px] font-semibold">
        <span className="ck-l2">Outcomes:</span>
        <span className="ck-acc">Success</span>
        <span className="ck-red">Wrong code</span>
        <span className="ck-orange">Outside class</span>
      </div>
      )}
    </Screen>
  );
};
