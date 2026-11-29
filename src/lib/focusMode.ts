// Class-time Focus Mode.
//
// The timetable already lives in `CalendarEvent` rows (Academics → Timetable),
// so Focus Mode needs no new storage: a session is "in progress" when today's
// entry covers the current wall-clock minute. Campus events are excluded — a
// match or club fair should not silence chat.
import type { CalendarEvent } from '../types';

/** Set by the in-app simulation toggle so a class can be demoed out of hours. */
export const FOCUS_SIMULATION_KEY = 'gsu-focus-mode-sim';

export interface FocusSession {
  title: string;
  courseCode: string;
  venue: string;
  endsAt: Date;
}

function toMinutes(value: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec((value || '').trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return null;
  if (hours > 23 || minutes > 59) return null;
  return hours * 60 + minutes;
}

function localDateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/**
 * The class covering `now`, if any. Returns null when nothing is scheduled —
 * Focus Mode is off by default and never inferred from a guess.
 */
export function findFocusSession(
  events: CalendarEvent[] | undefined,
  now: Date
): FocusSession | null {
  if (!events || events.length === 0) return null;
  const today = localDateKey(now);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  for (const event of events) {
    if (event.date !== today) continue;
    if (event.eventType === 'campus_event') continue;
    const start = toMinutes(event.startTime);
    const end = toMinutes(event.endTime);
    if (start === null || end === null) continue;
    if (end <= start) continue;
    if (nowMinutes < start || nowMinutes >= end) continue;

    const endsAt = new Date(now);
    endsAt.setHours(Math.floor(end / 60), end % 60, 0, 0);
    return {
      title: event.title,
      courseCode: event.courseCode,
      venue: event.venue,
      endsAt,
    };
  }
  return null;
}

/** "11:00" in the reader's locale — the only part of the session worth showing. */
export function formatFocusEnd(endsAt: Date): string {
  return endsAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function readFocusSimulation(): boolean {
  try {
    return window.localStorage.getItem(FOCUS_SIMULATION_KEY) === '1';
  } catch {
    return false;
  }
}

export function writeFocusSimulation(on: boolean): void {
  try {
    if (on) window.localStorage.setItem(FOCUS_SIMULATION_KEY, '1');
    else window.localStorage.removeItem(FOCUS_SIMULATION_KEY);
  } catch {
    // Private mode or a full quota: the session still works without the toggle.
  }
}
