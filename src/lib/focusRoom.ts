// Focus Room (Blueprint §08 / prototype `Focus`): a 25-minute Pomodoro.
//
// Two rules keep it honest on a real phone:
//   1. Remaining time is anchored to a wall-clock `endsAt` timestamp, not a
//      `setInterval` counter. Android throttles background-tab timers to once a
//      minute, so a decrementing counter loses time the moment the screen locks.
//   2. Finishing records `record_campus_activity(..., p_counted_by: 'focus')`
//      against the real streak tables, and only claims the streak moved when it
//      actually did (today may already be counted from an earlier visit).

import type { StreakState } from './engagement';

export const FOCUS_TOTAL_SECONDS = 25 * 60;
export const FOCUS_RING_RADIUS = 112;
export const SELF_STUDY_LABEL = 'Self study';

/**
 * Focus modes, each with the duration the prototype gives it. A mode is not
 * decoration: picking one changes how long you commit to, which is the whole
 * point of choosing between 'a quick session' and 'deep work'.
 */
export const FOCUS_MODES = [
  { id: 'self', label: 'Self study', minutes: 25 },
  { id: 'deep', label: 'Deep work', minutes: 50 },
  { id: 'exam', label: 'Exam prep', minutes: 45 },
] as const;

export type FocusMode = (typeof FOCUS_MODES)[number];
export type FocusModeId = FocusMode['id'];

export const DEFAULT_FOCUS_MODE: FocusMode = FOCUS_MODES[0];

export function focusModeById(id: FocusModeId): FocusMode {
  return FOCUS_MODES.find((m) => m.id === id) ?? DEFAULT_FOCUS_MODE;
}

const SESSIONS_STORAGE_KEY = 'gsu_focus_sessions_v1';

export interface FocusSessionRecord {
  course: string;
  /** Epoch ms when the session finished. */
  completedAt: number;
  /** Minutes actually committed to. Older records have no value and were 25. */
  minutes?: number;
}

/**
 * Minutes for a finished session. Rows written before focus modes existed never
 * stored a duration and were always Pomodoro-length, so 25 is the right default.
 * Without this, a 50-minute Deep work session would be reported as 25 minutes.
 */
export function focusSessionMinutes(entry: {
  minutes?: number | null;
} | null | undefined): number {
  const value = entry?.minutes;
  return typeof value === 'number' && Number.isFinite(value) && value > 0
    ? Math.round(value)
    : FOCUS_TOTAL_SECONDS / 60;
}

/** Total committed minutes for a day's sessions. */
export function focusSessionsTotalMinutes(
  entries: Array<{ minutes?: number | null }>,
): number {
  return entries.reduce((sum, entry) => sum + focusSessionMinutes(entry), 0);
}

/** Local calendar day `YYYY-MM-DD` — never UTC-shifted. */
export function focusDayKey(now: Date = new Date()): string {
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

/** Whole seconds left before `endsAtMs`, clamped to [0, totalSeconds]. */
export function remainingFocusSeconds(
  endsAtMs: number | null,
  nowMs: number,
  totalSeconds: number = FOCUS_TOTAL_SECONDS,
): number {
  if (endsAtMs === null) return totalSeconds;
  return Math.min(totalSeconds, Math.max(0, Math.ceil((endsAtMs - nowMs) / 1000)));
}

/** `1500` -> `"25:00"`, `65` -> `"01:05"`. */
export function formatFocusClock(secondsLeft: number): string {
  const safe = Math.max(0, Math.floor(secondsLeft));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

/** SVG stroke-dashoffset: full circumference at 25:00, 0 at 00:00. */
export function focusRingOffset(
  secondsLeft: number,
  totalSeconds: number = FOCUS_TOTAL_SECONDS,
  radius: number = FOCUS_RING_RADIUS,
): number {
  const circumference = 2 * Math.PI * radius;
  if (totalSeconds <= 0) return 0;
  const ratio = Math.min(1, Math.max(0, secondsLeft / totalSeconds));
  return circumference * ratio;
}

function readAllSessions(): Record<string, FocusSessionRecord[]> {
  try {
    const raw = window.localStorage.getItem(SESSIONS_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return parsed as Record<string, FocusSessionRecord[]>;
  } catch {
    return {};
  }
}

/** Completed sessions on this device for `uid` on `now`'s local day. */
export function readFocusSessionsToday(
  uid: string | null | undefined,
  now: Date = new Date(),
): FocusSessionRecord[] {
  if (!uid) return [];
  const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const dayEnd = dayStart + 86_400_000;
  return (readAllSessions()[uid] ?? []).filter(
    (entry) =>
      entry &&
      typeof entry.completedAt === 'number' &&
      entry.completedAt >= dayStart &&
      entry.completedAt < dayEnd,
  );
}

/** Remember a finished 25-minute block on this device; keeps the last 14 days. */
export function appendFocusSession(
  uid: string,
  course: string,
  completedAt: number = Date.now(),
  minutes: number = FOCUS_TOTAL_SECONDS / 60,
): FocusSessionRecord[] {
  const all = readAllSessions();
  const cutoff = completedAt - 14 * 86_400_000;
  const kept: Record<string, FocusSessionRecord[]> = {};
  for (const [owner, entries] of Object.entries(all)) {
    if (!Array.isArray(entries)) continue;
    const recent = entries.filter((entry) => entry?.completedAt >= cutoff);
    if (recent.length > 0) kept[owner] = recent;
  }
  const record: FocusSessionRecord = {
    course: course.trim() || SELF_STUDY_LABEL,
    completedAt,
    minutes: Math.round(minutes),
  };
  const mine = [...(kept[uid] ?? []), record];
  kept[uid] = mine;
  try {
    window.localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(kept));
  } catch {
    // Private mode or full quota: the in-memory state in the screen still counts.
  }
  const completedDate = new Date(completedAt);
  return readFocusSessionsToday(uid, completedDate);
}

/** Distinct real course codes from the student's timetable, active class first. */
export function focusCourseOptions(
  events: Array<{ courseCode?: string | null; title?: string | null; eventType?: string | null }>,
  activeCourseCode?: string | null,
): string[] {
  const seen = new Set<string>();
  const options: string[] = [];
  const push = (value: string | null | undefined) => {
    const code = (value || '').trim().toUpperCase();
    if (!code || code === 'GSU' || seen.has(code)) return;
    seen.add(code);
    options.push(code);
  };
  push(activeCourseCode);
  for (const event of events) {
    if (event.eventType === 'campus_event') continue;
    push(event.courseCode);
  }
  return options;
}

/**
 * Exact copy for the completion banner. The database counts one streak day per
 * calendar day, so a student who already visited today did not "extend" it.
 */
export function describeFocusCompletion(args: {
  before: StreakState;
  after: StreakState;
  synced: boolean;
  /** Length of the block that just finished. Modes are 25 / 45 / 50 minutes. */
  minutes?: number;
}): string {
  const { before, after, synced } = args;
  const minutes = focusSessionMinutes({ minutes: args.minutes });
  if (!synced) {
    return `Session done — ${minutes} minutes saved on this device. Reconnect to count it on your campus streak.`;
  }
  if (after.current > before.current) {
    return `Session done. Streak extended to ${after.current} ${after.current === 1 ? 'day' : 'days'}.`;
  }
  if (before.activeToday || after.activeToday) {
    return `Session done — ${minutes} minutes logged. Today's streak day is counted.`;
  }
  return `Session done — ${minutes} minutes logged.`;
}
