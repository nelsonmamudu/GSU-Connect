/**
 * Attendance maths and words, shared by screen 383 (My attendance) and the
 * Today card's streak chip.
 *
 * The numbers themselves come from `my_attendance_overview()`; this module only
 * decides how they read and how they are coloured, so the screen and the chip
 * cannot disagree. The design's rule is a coloured bar: green at or above 75%,
 * amber below it, red once the course is at risk. "At risk" needs a floor of its
 * own — 60% is the point where catching up inside the semester is no longer
 * plausible — so it is a named constant rather than a magic number in a ternary.
 */
export interface AttendanceCourseSummary {
  course_code: string;
  course_title: string;
  total_sessions: number;
  /** Checked in on time. */
  attended: number;
  /** Checked in after the grace window. */
  late: number;
  absent: number;
  /** attended + late: the count that feeds the percentage. */
  present: number;
  percentage: number;
  /** Consecutive most recent sessions attended, walking backwards. */
  current_streak: number;
}

export interface AttendanceClassMark {
  session_id: string;
  session_date: string;
  venue: string;
  status: 'present' | 'late' | 'absent';
  checked_in_at: string | null;
  /** A far-from-room check-in the lecturer has not accepted yet. */
  flagged?: boolean;
}

export interface AttendanceCourse extends AttendanceCourseSummary {
  classes: AttendanceClassMark[];
}

export interface AttendanceOverall extends AttendanceCourseSummary {
  course_code: '';
  course_title: '';
}

export interface AttendanceOverview {
  /**
   * Minutes after the class start at which a check-in stops being present.
   * Zero: the mark is late as soon as the start minute has passed, and the same
   * rule decides the record and this screen (phase1_private.checkin_mark).
   */
  late_after_start_minutes: number;
  overall: Omit<AttendanceOverall, 'course_code' | 'course_title' | 'classes'>;
  courses: AttendanceCourse[];
}

export type AttendanceTone = 'good' | 'watch' | 'at-risk';

/** The design's green line. Below this the bar turns amber. */
export const ATTENDANCE_TARGET = 75;
/** Below this the course is not "catching up", it is at risk. */
export const ATTENDANCE_AT_RISK = 60;

export function attendanceTone(percentage: number): AttendanceTone {
  if (percentage >= ATTENDANCE_TARGET) return 'good';
  if (percentage >= ATTENDANCE_AT_RISK) return 'watch';
  return 'at-risk';
}

/** Text and bar colours per tone. Tokens only: both themes are covered. */
export const ATTENDANCE_TONE_TEXT: Record<AttendanceTone, string> = {
  good: 'text-brand-ink',
  watch: 'text-gold-ink',
  'at-risk': 'text-danger',
};

export const ATTENDANCE_TONE_FILL: Record<AttendanceTone, string> = {
  good: 'bg-brand-fill',
  watch: 'bg-gold',
  'at-risk': 'bg-danger',
};

/**
 * How many more classes in a row would lift the course to the target, counting
 * from the percentage the server returned. 0 when it is already there.
 *
 * (present + n) / (total + n) >= target/100, solved for the smallest whole n.
 */
export function classesNeededForTarget(
  present: number,
  total: number,
  target: number = ATTENDANCE_TARGET,
): number {
  if (total <= 0) return 0;
  if (present / total >= target / 100) return 0;
  const needed = Math.ceil((target * total - 100 * present) / (100 - target));
  return Math.max(0, needed);
}

/** "8 of 9 classes", then the next step or the warning, as the design writes it. */
export function attendanceCaption(summary: {
  present: number;
  total_sessions: number;
  percentage?: number;
}): string {
  const { present, total_sessions: total } = summary;
  const percentage =
    summary.percentage ?? (total > 0 ? Math.round((100 * present) / total) : 0);
  const counted = `${present} of ${total} ${total === 1 ? 'class' : 'classes'}`;
  if (total === 0) return 'No classes counted yet';
  // The design's two kinds of bad news: a course that can still be caught up
  // says how many classes would do it, a course at risk just says so.
  if (attendanceTone(percentage) === 'at-risk') return `${counted} · at risk`;
  const needed = classesNeededForTarget(present, total);
  if (needed > 0) {
    return `${counted} · attend ${needed} more to reach ${ATTENDANCE_TARGET}%`;
  }
  return counted;
}

/** "3 classes in a row" — the Today chip's aria label and the screen's summary. */
export function streakCaption(streak: number): string {
  if (streak <= 0) return 'No streak yet';
  return `${streak} ${streak === 1 ? 'class' : 'classes'} in a row`;
}

export const ATTENDANCE_STATUS_LABEL: Record<AttendanceClassMark['status'], string> = {
  present: 'Present',
  late: 'Late',
  absent: 'Absent',
};

export const ATTENDANCE_STATUS_TONE: Record<AttendanceClassMark['status'], string> = {
  present: 'bg-brand-soft text-brand-ink',
  late: 'bg-gold-soft text-gold-ink',
  absent: 'bg-danger-bg text-danger',
};

/** "Tue 2 Dec" from `2026-12-02`. Falls back to the raw string. */
export function formatClassDate(date: string): string {
  const [y, m, d] = (date || '').split('-').map(Number);
  if (!y || !m || !d) return date || '';
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}
