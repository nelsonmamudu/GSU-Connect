import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Flame } from 'lucide-react';
import type { AppUser } from '../types';
import { SkeletonRows } from './ui/DataState';
import { StateBlock } from './ui/StateBlock';
import { useAttendanceOverview } from '../hooks/useAttendanceOverview';
import { focusRing } from './ui/styles';
import {
  ATTENDANCE_STATUS_LABEL,
  ATTENDANCE_STATUS_TONE,
  ATTENDANCE_TARGET,
  ATTENDANCE_TONE_FILL,
  ATTENDANCE_TONE_TEXT,
  attendanceCaption,
  attendanceTone,
  formatClassDate,
  streakCaption,
  type AttendanceCourse,
} from '../lib/attendance';

/**
 * Screen 383 — My attendance (`n05_campus.tsx` → `attendance-mine`).
 *
 * Every course the student has sat, with the percentage in the design's own
 * colour: green at 75% and above, amber below it, red once the course is at
 * risk. Tapping a course opens its classes, each marked present, late or
 * absent — the design's "tap a course to see each class date".
 *
 * The Today card's flame chip pushes straight to one course, so `focusCourse`
 * opens that card on mount and scrolls it under the header.
 */
export const AttendanceScreen: React.FC<{
  currentUser: AppUser;
  /** Course code the chip opened, e.g. "CSC 301". Expands and scrolls to it. */
  focusCourse?: string | null;
}> = ({ currentUser, focusCourse }) => {
  const { overview, loading, error, backendUnavailable, refresh } = useAttendanceOverview({
    userId: currentUser.uid,
  });
  const [openCourse, setOpenCourse] = useState<string | null>(focusCourse ?? null);
  const cardRefs = useRef<Record<string, HTMLLIElement | null>>({});

  const wanted = (focusCourse ?? '').trim().toUpperCase();

  useEffect(() => {
    if (!wanted) return;
    setOpenCourse(wanted);
  }, [wanted]);

  useEffect(() => {
    if (!wanted || !overview) return;
    const node = cardRefs.current[wanted];
    if (!node) return;
    // Let the expanded card lay out before scrolling it into place.
    const frame = window.requestAnimationFrame(() => {
      node.scrollIntoView({ block: 'center', behavior: 'smooth' });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [wanted, overview]);

  const courses = overview?.courses ?? [];
  const overall = overview?.overall;
  const grace = overview?.late_grace_minutes ?? 10;

  const confused = useMemo(() => {
    if (!wanted || courses.length === 0) return false;
    return !courses.some((course) => course.course_code.toUpperCase() === wanted);
  }, [courses, wanted]);

  return (
    <div className="mx-auto w-full max-w-[720px] px-4 pb-32 pt-2 xl:max-w-3xl">
      <h2 className="sr-only">My attendance</h2>

      {loading && !overview && <SkeletonRows label="Loading your attendance…" rows={3} variant="cards" />}

      {!loading && backendUnavailable && (
        <StateBlock
          kind="empty"
          title="Attendance is not switched on yet"
          body="Class check-in arrives with the next campus update. Once lecturers open sessions, every class you attend shows up here."
        />
      )}

      {!loading && error && !backendUnavailable && (
        <StateBlock
          kind="error"
          title="Could not load your attendance"
          body={error}
          actionLabel="Try again"
          onAction={refresh}
        />
      )}

      {!loading && !error && !backendUnavailable && overview && courses.length === 0 && (
        <StateBlock
          kind="empty"
          title="No classes counted yet"
          body="When a lecturer or class rep opens check-in for a class you are in, your attendance starts here."
        />
      )}

      {overview && courses.length > 0 && overall && (
        <>
          <section
            aria-label="Attendance summary"
            className="rounded-[24px] bg-surface p-4 shadow-[0_0_0_1px_var(--line)]"
          >
            <p className="text-[12px] font-bold uppercase tracking-[0.08em] text-ink-3">
              This semester
            </p>
            <div className="mt-1 flex items-end justify-between gap-3">
              <p
                className={`text-[32px] font-bold leading-none tracking-[-0.02em] ${
                  ATTENDANCE_TONE_TEXT[attendanceTone(overall.percentage)]
                }`}
              >
                {overall.percentage}%
              </p>
              <p className="pb-1 text-right text-[13px] leading-snug text-ink-2">
                {overall.present} of {overall.total_sessions}{' '}
                {overall.total_sessions === 1 ? 'class' : 'classes'}
                {overall.current_streak > 0 && (
                  <span className="mt-0.5 flex items-center justify-end gap-1 font-semibold text-brand-ink">
                    <Flame className="h-[14px] w-[14px]" strokeWidth={2.4} aria-hidden="true" />
                    {streakCaption(overall.current_streak)}
                  </span>
                )}
              </p>
            </div>
            <div
              className="mt-3 h-1.5 overflow-hidden rounded-full bg-fill"
              role="img"
              aria-label={`${overall.percentage} per cent, target ${ATTENDANCE_TARGET} per cent`}
            >
              <div
                className={`h-full rounded-full ${ATTENDANCE_TONE_FILL[attendanceTone(overall.percentage)]}`}
                style={{ width: `${Math.max(0, Math.min(100, overall.percentage))}%` }}
              />
            </div>
            {overall.late > 0 && (
              <p className="mt-2 text-[12px] text-ink-3">
                {overall.late} {overall.late === 1 ? 'class was' : 'classes were'} late (more than{' '}
                {grace} min after the session opened).
              </p>
            )}
          </section>

          {confused && (
            <p className="mt-3 rounded-[16px] bg-fill px-3.5 py-2.5 text-[13px] text-ink-2" role="status">
              No attendance for {focusCourse} yet — it is not one of your counted classes.
            </p>
          )}

          <ul className="mt-3 space-y-2.5">
            {courses.map((course) => (
              <CourseCard
                key={course.course_code}
                course={course}
                open={
                  (openCourse ?? '').toUpperCase() === course.course_code.toUpperCase() ||
                  (!!wanted && wanted === course.course_code.toUpperCase())
                }
                onToggle={() =>
                  setOpenCourse((current) =>
                    (current ?? '').toUpperCase() === course.course_code.toUpperCase()
                      ? null
                      : course.course_code,
                  )
                }
                registerRef={(node) => {
                  cardRefs.current[course.course_code.toUpperCase()] = node;
                }}
              />
            ))}
          </ul>

          <p className="mt-4 px-1 text-[12px] leading-relaxed text-ink-3">
            A session counts once it has ended, or as soon as you check in to it. Late means you
            checked in more than {grace} minutes after the session opened. Below {ATTENDANCE_TARGET}%
            a course shows amber, and red once it is at risk. Something wrong? Ask the lecturer who
            opened the session.
          </p>
        </>
      )}
    </div>
  );
};

const CourseCard: React.FC<{
  course: AttendanceCourse;
  open: boolean;
  onToggle: () => void;
  registerRef: (node: HTMLLIElement | null) => void;
}> = ({ course, open, onToggle, registerRef }) => {
  const tone = attendanceTone(course.percentage);
  const percentage = Math.max(0, Math.min(100, course.percentage));
  return (
    <li ref={registerRef}>
      <div className="overflow-hidden rounded-[22px] bg-surface shadow-[0_0_0_1px_var(--line)]">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          aria-label={`${course.course_code}, ${course.percentage} per cent. ${attendanceCaption(course)}. ${
            open ? 'Hide' : 'Show'
          } classes`}
          className={`block w-full px-4 py-3.5 text-left ${focusRing}`}
        >
          <div className="flex items-baseline justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-[17px] font-semibold text-ink">{course.course_code}</p>
              {course.course_title && (
                <p className="mt-0.5 truncate text-[13px] text-ink-2">{course.course_title}</p>
              )}
            </div>
            <span className={`shrink-0 text-[22px] font-bold tracking-[-0.02em] ${ATTENDANCE_TONE_TEXT[tone]}`}>
              {course.percentage}%
            </span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-fill">
            <div
              className={`h-full rounded-full ${ATTENDANCE_TONE_FILL[tone]}`}
              style={{ width: `${percentage}%` }}
            />
          </div>
          <div className="mt-1.5 flex items-center justify-between gap-3 text-[13px] text-ink-2">
            <span className="min-w-0 truncate">{attendanceCaption(course)}</span>
            <span className="flex shrink-0 items-center gap-2">
              {course.current_streak > 0 && (
                <span className="inline-flex items-center gap-1 font-semibold text-brand-ink">
                  <Flame className="h-[14px] w-[14px]" strokeWidth={2.4} aria-hidden="true" />
                  {course.current_streak}
                </span>
              )}
              <ChevronDown
                className={`h-4 w-4 text-ink-3 transition-transform ${open ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </span>
          </div>
        </button>

        {open && (
          <div className="border-t border-line px-4 pb-3 pt-1">
            <p className="pt-2 text-[12px] font-semibold text-ink-3">
              {course.total_sessions} {course.total_sessions === 1 ? 'class' : 'classes'} ·{' '}
              {course.attended} on time
              {course.late > 0 ? `, ${course.late} late` : ''}
              {course.absent > 0 ? `, ${course.absent} missed` : ''}
            </p>
            <ul className="mt-1 divide-y divide-line">
              {course.classes.map((mark) => (
                <li key={mark.session_id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-[15px] font-medium text-ink">
                      {formatClassDate(mark.session_date)}
                    </p>
                    {mark.venue && <p className="truncate text-[12px] text-ink-3">{mark.venue}</p>}
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-[12px] font-semibold ${
                      ATTENDANCE_STATUS_TONE[mark.status]
                    }`}
                  >
                    {ATTENDANCE_STATUS_LABEL[mark.status]}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </li>
  );
};

export default AttendanceScreen;
