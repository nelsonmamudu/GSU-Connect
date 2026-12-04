import React from 'react';
import { ArrowRight, CalendarDays, Clock, MapPin } from 'lucide-react';
import type { CalendarEvent } from '../types';

interface TodayStripProps {
  events: CalendarEvent[];
  /** Opens the Campus hub sheet, which owns the full timetable and calendar. */
  onOpenCampus: () => void;
}

/** Minutes since midnight for a `HH:MM` value, or null when unparseable. */
function minutes(value: string | undefined): number | null {
  if (!value) return null;
  const match = /^(\d{1,2}):(\d{2})/.exec(value.trim());
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  return h * 60 + m;
}

function todayISO(): string {
  const now = new Date();
  // Local date, not UTC: a student in Gombe at 00:30 must see the new day.
  const offset = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

function daysBetween(fromISO: string, toISO: string): number {
  const from = Date.parse(`${fromISO}T00:00:00`);
  const to = Date.parse(`${toISO}T00:00:00`);
  if (Number.isNaN(from) || Number.isNaN(to)) return 0;
  return Math.round((to - from) / 86_400_000);
}

function formatClock(value: string | undefined): string {
  const mins = minutes(value);
  if (mins === null) return '';
  const h = Math.floor(mins / 60) % 24;
  const m = mins % 60;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${suffix}`;
}

/**
 * The Today strip: one gradient card answering "what is happening today, what
 * is due, and what did I miss" before the feed starts.
 *
 * It reads the calendar events the app already loads — no new query — and
 * degrades to a quiet door when there is nothing scheduled, so the Home screen
 * never opens on an empty box.
 */
export const TodayStrip: React.FC<TodayStripProps> = ({ events, onOpenCampus }) => {
  const today = todayISO();
  const nowMinutes = new Date().getHours() * 60 + new Date().getMinutes();

  const todays = events
    .filter((event) => event.date === today)
    .sort((a, b) => (minutes(a.startTime) ?? 0) - (minutes(b.startTime) ?? 0));

  const live = todays.find((event) => {
    const start = minutes(event.startTime);
    const end = minutes(event.endTime);
    if (start === null) return false;
    return nowMinutes >= start && nowMinutes <= (end ?? start + 60);
  });

  const nextClass = live ?? todays.find((event) => (minutes(event.startTime) ?? 0) > nowMinutes) ?? todays[0];

  // The nearest assessed event within the next month, for the countdown pill.
  const countdown = events
    .filter((event) => {
      const delta = daysBetween(today, event.date);
      return delta >= 0 && delta <= 31;
    })
    .sort((a, b) => a.date.localeCompare(b.date))[0];

  const countdownDays = countdown ? daysBetween(today, countdown.date) : null;
  const countdownLabel =
    countdownDays === null
      ? null
      : countdownDays === 0
        ? 'today'
        : countdownDays === 1
          ? 'tomorrow'
          : `${countdownDays} days`;

  return (
    <section
      aria-label="Today at GSU"
      className="relative overflow-hidden rounded-[22px] bg-brand px-4 py-4 text-on-brand shadow-resting"
    >
      {/* Depth without a filter: a single soft highlight, painted. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-10 -top-14 h-40 w-40 rounded-full bg-white/[0.07]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-16 -left-8 h-32 w-32 rounded-full bg-white/[0.05]"
      />

      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.1em] text-white/75">
            <CalendarDays className="h-3 w-3" aria-hidden="true" />
            Today
          </p>

          {nextClass ? (
            <>
              <p className="mt-1.5 flex items-center gap-2 text-[15.5px] font-extrabold leading-snug">
                {live && (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.06em] text-brand">
                    <span className="h-1.5 w-1.5 rounded-full bg-coral" aria-hidden="true" />
                    Now
                  </span>
                )}
                <span className="truncate">{nextClass.title}</span>
              </p>
              <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] font-medium text-white/85">
                {nextClass.startTime && (
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    {formatClock(nextClass.startTime)}
                  </span>
                )}
                {nextClass.venue && (
                  <span className="inline-flex min-w-0 items-center gap-1">
                    <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span className="truncate">{nextClass.venue}</span>
                  </span>
                )}
              </p>
            </>
          ) : (
            <p className="mt-1.5 text-[14.5px] font-bold leading-snug">
              Nothing scheduled today
            </p>
          )}
        </div>

        {countdownLabel && (
          <div className="shrink-0 rounded-[14px] bg-white/12 px-2.5 py-2 text-center ring-1 ring-white/20">
            <p className="text-[9.5px] font-extrabold uppercase tracking-[0.08em] text-white/70">
              {countdown.eventType === 'exam' ? 'Exam' : 'Next'}
            </p>
            <p className="mt-0.5 text-[12.5px] font-extrabold leading-none">
              {countdownDays === 0 ? 'Today' : countdownDays === 1 ? '1 day' : `${countdownDays} days`}
            </p>
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={onOpenCampus}
        className="relative mt-3 flex min-h-[36px] w-full items-center justify-center gap-1.5 rounded-[11px] bg-white/12 text-[12.5px] font-bold ring-1 ring-white/20 transition-colors hover:bg-white/18 cursor-pointer"
      >
        Open Campus
        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </section>
  );
};
