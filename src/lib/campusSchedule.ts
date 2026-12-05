import type { CalendarEvent, CalendarEventType } from '../types';

/**
 * Pure schedule helpers for Campus & Pulse (Blueprint §09).
 * All date bucketing uses the device's local calendar day (NOT UTC
 * `toISOString()`, which lags WAT by an hour after midnight).
 */

export type EventHue = 'coral' | 'sky' | 'gold' | 'brand';

export const EVENT_TYPE_LABELS: Record<CalendarEventType, string> = {
  exam: 'Exam',
  seminar: 'Seminar',
  deadline: 'Deadline',
  campus_event: 'Campus',
};

export function eventHue(type?: CalendarEventType | string): EventHue {
  switch (type) {
    case 'exam':
      return 'coral';
    case 'seminar':
      return 'sky';
    case 'deadline':
      return 'gold';
    default:
      return 'brand';
  }
}

export function localDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function toMinutes(hhmm?: string | null): number | null {
  const match = /^(\d{1,2}):(\d{2})/.exec((hhmm || '').trim());
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (!Number.isFinite(h) || !Number.isFinite(m) || h > 23 || m > 59) return null;
  return h * 60 + m;
}

/** "09:00" → "9:00 AM"; "14:30" → "2:30 PM". Falls back to the raw string. */
export function formatTime12(hhmm?: string | null): string {
  const mins = toMinutes(hhmm);
  if (mins === null) return hhmm || '';
  const h24 = Math.floor(mins / 60);
  const m = String(mins % 60).padStart(2, '0');
  const suffix = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 || 12;
  return `${h12}:${m} ${suffix}`;
}

export function daysUntil(dateStr: string, now: Date = new Date()): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return Number.NaN;
  const target = new Date(y, m - 1, d);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target.getTime() - today.getTime()) / 86_400_000);
}

export function sortEventsChronologically(events: CalendarEvent[]): CalendarEvent[] {
  return [...events].sort((a, b) =>
    `${a.date}T${a.startTime || '00:00'}`.localeCompare(`${b.date}T${b.startTime || '00:00'}`),
  );
}

export type TodayRowStatus = 'done' | 'live' | 'next' | 'later';

export interface TodayRow {
  event: CalendarEvent;
  status: TodayRowStatus;
}

/**
 * Splits today's events into done / live / next / later relative to `now`.
 * An event with no parseable end time counts as done once start + 60m passes.
 */
export function classifyTodayEvents(
  events: CalendarEvent[],
  now: Date = new Date(),
): TodayRow[] {
  const today = localDateKey(now);
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const rows = sortEventsChronologically(events.filter((e) => e.date === today)).map(
    (event): TodayRow => {
      const start = toMinutes(event.startTime) ?? 0;
      const parsedEnd = toMinutes(event.endTime);
      const end = parsedEnd !== null && parsedEnd > start ? parsedEnd : start + 60;
      if (nowMin >= end) return { event, status: 'done' };
      if (nowMin >= start) return { event, status: 'live' };
      return { event, status: 'later' };
    },
  );
  const firstUpcoming = rows.findIndex((r) => r.status === 'later');
  if (firstUpcoming >= 0 && !rows.some((r) => r.status === 'live')) {
    rows[firstUpcoming] = { ...rows[firstUpcoming], status: 'next' };
  }
  return rows;
}

export interface UpNextSummary {
  event: CalendarEvent;
  /** null when the event is on a future date */
  minutesUntil: number | null;
  daysAway: number;
  isLive: boolean;
  headline: string;
  unit: string;
  contextLine: string;
}

/**
 * Picks the session happening right now, otherwise the next upcoming event
 * today, otherwise the soonest future event.
 */
export function summarizeUpNext(
  events: CalendarEvent[],
  now: Date = new Date(),
): UpNextSummary | null {
  const today = localDateKey(now);
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const sorted = sortEventsChronologically(events.filter((e) => e.date >= today));

  const live = sorted.find((e) => {
    if (e.date !== today) return false;
    const start = toMinutes(e.startTime) ?? 0;
    const parsedEnd = toMinutes(e.endTime);
    const end = parsedEnd !== null && parsedEnd > start ? parsedEnd : start + 60;
    return nowMin >= start && nowMin < end;
  });

  const nextToday = sorted.find((e) => {
    if (e.date !== today) return false;
    return (toMinutes(e.startTime) ?? 0) > nowMin;
  });

  const future = sorted.find((e) => e.date > today);
  const event = live ?? nextToday ?? future;
  if (!event) return null;

  const daysAway = daysUntil(event.date, now);
  const start = toMinutes(event.startTime) ?? 0;
  const contextLine =
    daysAway === 0
      ? live
        ? 'Happening now'
        : 'Up next · today'
      : daysAway === 1
        ? 'Up next · tomorrow'
        : `Up next · ${new Date(
            Number(event.date.slice(0, 4)),
            Number(event.date.slice(5, 7)) - 1,
            Number(event.date.slice(8, 10)),
          ).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}`;

  if (live) {
    const parsedEnd = toMinutes(event.endTime);
    const end = parsedEnd !== null && parsedEnd > start ? parsedEnd : start + 60;
    const left = Math.max(1, end - nowMin);
    return {
      event,
      minutesUntil: 0,
      daysAway: 0,
      isLive: true,
      headline: 'Now',
      unit: `${left} min left`,
      contextLine,
    };
  }

  if (daysAway === 0) {
    const diff = Math.max(1, start - nowMin);
    if (diff < 60) {
      return {
        event,
        minutesUntil: diff,
        daysAway: 0,
        isLive: false,
        headline: String(diff),
        unit: 'min',
        contextLine,
      };
    }
    const hours = Math.floor(diff / 60);
    const rem = diff % 60;
    return {
      event,
      minutesUntil: diff,
      daysAway: 0,
      isLive: false,
      headline: String(hours),
      unit: rem > 0 ? `hr ${rem}m` : 'hr',
      contextLine,
    };
  }

  return {
    event,
    minutesUntil: null,
    daysAway,
    isLive: false,
    headline: String(daysAway),
    unit: daysAway === 1 ? 'day' : 'days',
    contextLine,
  };
}
