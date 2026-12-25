import React from 'react';
import { CalendarDays } from 'lucide-react';
import type { CalendarEvent } from '../../types';
import { summarizeUpNext } from '../../lib/campusSchedule';
import { haptic } from '../../lib/haptics';

/**
 * The design's compact Today card (`blocks.tsx` → `TodayCard`), the green
 * surface that opens Home's For You under the rings row.
 *
 * 24px radius, brand-glow gradient, an uppercase `TODAY · THU 18 DEC` eyebrow,
 * the course in 22px bold and a 14px fact line. The design's flame chip is not
 * rendered: its number has no source in the data model yet.
 */
export const TodayCard: React.FC<{
  events: CalendarEvent[];
  onOpen: () => void;
  now?: Date;
}> = ({ events, onOpen, now = new Date() }) => {
  const next = summarizeUpNext(events, now);
  if (!next) return null;

  const { event, minutesUntil, isLive } = next;
  const title = event.courseCode ? `${event.courseCode} · ${event.title}` : event.title;
  const when = isLive
    ? 'Happening now'
    : minutesUntil !== null
      ? `Starts in ${minutesUntil} min`
      : next.contextLine;
  const facts = [when, event.venue].filter(Boolean).join(' · ');

  return (
    <button
      type="button"
      onClick={() => {
        haptic('light');
        onOpen();
      }}
      aria-label={`${title}. ${facts}. Open the timetable`}
      className="mx-4 mb-2 block w-[calc(100%-2rem)] overflow-hidden rounded-[24px] p-4 text-left text-white"
      style={{ background: 'var(--color-brand-glow)' }}
    >
      <span className="flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wider text-white/80">
        <CalendarDays className="h-3.5 w-3.5" strokeWidth={2.4} aria-hidden="true" />
        {next.daysAway === 0 ? 'Today · ' : ''}
        {new Date(event.date + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).toUpperCase()}
      </span>
      <span className="mt-2 block text-[22px] font-bold leading-tight tracking-[-0.02em]">{title}</span>
      <span className="mt-0.5 block text-[14px] text-white/85">{facts}</span>
    </button>
  );
};

export default TodayCard;
