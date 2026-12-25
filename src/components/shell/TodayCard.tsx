import React from 'react';
import { CalendarDays, Flame } from 'lucide-react';
import type { CalendarEvent } from '../../types';
import { summarizeUpNext } from '../../lib/campusSchedule';
import { streakCaption } from '../../lib/attendance';
import { haptic } from '../../lib/haptics';
import { focusRing } from '../ui/styles';

/**
 * The design's compact Today card (`blocks.tsx` → `TodayCard`), the green
 * surface that opens Home's For You under the rings row.
 *
 * 24px radius, brand-glow gradient, an uppercase `TODAY · THU 18 DEC` eyebrow,
 * the course in 22px bold and a 14px fact line.
 *
 * The flame chip on the right is the student's attendance streak for *this*
 * class: how many of the course's most recent sessions they checked in to. It
 * is hidden at zero — a streak of nothing is not news — and tapping it opens My
 * attendance on that course. It never counts messages or other students'
 * check-ins: the number comes from `my_attendance_overview()`'s per-course
 * `current_streak` for the course on this card.
 */
export const TodayCard: React.FC<{
  events: CalendarEvent[];
  onOpen: () => void;
  /**
   * The student's current attendance streak for a course, from
   * `my_attendance_overview()`. The chip is hidden when it returns 0.
   */
  streakFor?: (courseCode: string) => number;
  /** Opens My attendance for the card's course. */
  onOpenAttendance?: (courseCode: string) => void;
  now?: Date;
}> = ({ events, onOpen, streakFor, onOpenAttendance, now = new Date() }) => {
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
  const streak = event.courseCode ? streakFor?.(event.courseCode) ?? 0 : 0;
  const showStreak = streak > 0 && Boolean(event.courseCode) && Boolean(onOpenAttendance);

  return (
    <div
      className="relative mx-4 mb-2 w-[calc(100%-2rem)] overflow-hidden rounded-[24px] p-4 text-white"
      style={{ background: 'var(--color-brand-glow)' }}
    >
      <button
        type="button"
        onClick={() => {
          haptic('light');
          onOpen();
        }}
        aria-label={`${title}. ${facts}. Open the timetable`}
        className={`block w-full text-left ${focusRing}`}
      >
        {/* Room on the right for the chip, so a two-line course name still gets
            the full width of the card under it. */}
        <span className="flex items-center gap-1.5 pr-16 text-[12px] font-bold uppercase tracking-wider text-white/80">
          <CalendarDays className="h-3.5 w-3.5" strokeWidth={2.4} aria-hidden="true" />
          {next.daysAway === 0 ? 'Today · ' : ''}
          {new Date(event.date + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).toUpperCase()}
        </span>
        <span className="mt-2 block text-[22px] font-bold leading-tight tracking-[-0.02em]">{title}</span>
        <span className="mt-0.5 block text-[14px] text-white/85">{facts}</span>
      </button>

      {showStreak && (
        // The positioning lives on the wrapper: `.hit-44` declares
        // `position: relative` unlayered, which would beat an `absolute`
        // utility on the button itself (the same trap glass.css documents).
        <span className="absolute right-3 top-3">
          <button
            type="button"
            onClick={() => {
              haptic('light');
              onOpenAttendance?.(event.courseCode as string);
            }}
            aria-label={`Attendance streak: ${streakCaption(streak)} in ${event.courseCode}. Open my attendance`}
            className={`hit-44 gx-press inline-flex h-[32px] items-center gap-1 rounded-full bg-white/15 px-3 text-[13px] font-bold text-white ${focusRing}`}
          >
            <Flame className="h-[15px] w-[15px]" strokeWidth={2.4} aria-hidden="true" />
            {streak}
          </button>
        </span>
      )}
    </div>
  );
};

export default TodayCard;
