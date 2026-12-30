// Small localStorage cache for the data the Campus tab shows (calendar events
// and notices). Like the chats cache, it is keyed by account so two students
// on one phone never see each other's saved data. Timestamps are stored as
// millis and revived to AppTimestamp on read.

import { toAppTimestamp, type Announcement, type CalendarEvent } from '../types';

export const CAMPUS_CACHE_PREFIX = 'gsu_cached_campus_';

interface SerializedCampusCache {
  calendarEvents?: Array<Record<string, unknown>>;
  announcements?: Array<Record<string, unknown>>;
}

export interface CampusCache {
  calendarEvents: CalendarEvent[];
  announcements: Announcement[];
}

const cacheKey = (uid: string) => `${CAMPUS_CACHE_PREFIX}${uid}`;

function millis(value: unknown): number | null {
  if (value && typeof value === 'object' && 'toMillis' in value) {
    const fn = (value as { toMillis?: () => number }).toMillis;
    if (typeof fn === 'function') return fn.call(value);
  }
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  if (value instanceof Date && Number.isFinite(value.getTime())) return value.getTime();
  return null;
}

function reviveEvent(raw: Record<string, unknown>): CalendarEvent {
  return {
    ...(raw as unknown as CalendarEvent),
    createdAt: toAppTimestamp(millis(raw.createdAt)),
    updatedAt: toAppTimestamp(millis(raw.updatedAt)),
  };
}

function reviveAnnouncement(raw: Record<string, unknown>): Announcement {
  return {
    ...(raw as unknown as Announcement),
    createdAt: toAppTimestamp(millis(raw.createdAt)),
    expiresAt: toAppTimestamp(millis(raw.expiresAt)),
    reviewedAt: toAppTimestamp(millis(raw.reviewedAt)),
    decidedAt: toAppTimestamp(millis(raw.decidedAt)),
  };
}

export function serializeCampusEvents(events: CalendarEvent[]): Array<Record<string, unknown>> {
  return events.map((event) => ({
    ...event,
    createdAt: millis(event.createdAt),
    updatedAt: millis(event.updatedAt),
  }));
}

export function serializeCampusAnnouncements(
  announcements: Announcement[],
): Array<Record<string, unknown>> {
  return announcements.map((announcement) => ({
    ...announcement,
    createdAt: millis(announcement.createdAt),
    expiresAt: millis(announcement.expiresAt),
    reviewedAt: millis(announcement.reviewedAt),
    decidedAt: millis(announcement.decidedAt),
  }));
}

/** Parse a stored cache blob. Bad JSON or bad rows return empty lists, never throw. */
export function parseCampusCache(raw: string | null): CampusCache {
  if (!raw) return { calendarEvents: [], announcements: [] };
  try {
    const parsed = JSON.parse(raw) as SerializedCampusCache;
    const calendarEvents = Array.isArray(parsed?.calendarEvents)
      ? parsed.calendarEvents.filter(
          (row): row is Record<string, unknown> =>
            Boolean(row) && typeof row === 'object' && typeof row.id === 'string',
        ).map(reviveEvent)
      : [];
    const announcements = Array.isArray(parsed?.announcements)
      ? parsed.announcements.filter(
          (row): row is Record<string, unknown> =>
            Boolean(row) && typeof row === 'object' && typeof row.id === 'string',
        ).map(reviveAnnouncement)
      : [];
    return { calendarEvents, announcements };
  } catch {
    return { calendarEvents: [], announcements: [] };
  }
}

function readRaw(uid: string): SerializedCampusCache {
  try {
    const raw = localStorage.getItem(cacheKey(uid));
    if (!raw) return {};
    const parsed = JSON.parse(raw) as SerializedCampusCache;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeRaw(uid: string, value: SerializedCampusCache): void {
  try {
    localStorage.setItem(cacheKey(uid), JSON.stringify(value));
  } catch {
    // Private mode or quota exceeded: cached Campus data is a nicety.
  }
}

export function readCampusCache(uid: string): CampusCache {
  try {
    return parseCampusCache(localStorage.getItem(cacheKey(uid)));
  } catch {
    return { calendarEvents: [], announcements: [] };
  }
}

export function writeCachedCalendarEvents(uid: string, events: CalendarEvent[]): void {
  if (!uid) return;
  const current = readRaw(uid);
  writeRaw(uid, { ...current, calendarEvents: serializeCampusEvents(events) });
}

export function writeCachedAnnouncements(uid: string, announcements: Announcement[]): void {
  if (!uid) return;
  const current = readRaw(uid);
  writeRaw(uid, { ...current, announcements: serializeCampusAnnouncements(announcements) });
}
