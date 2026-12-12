import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Calculator,
  CheckCircle2,
  Copy,
  RotateCcw,
  Target,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import {
  GpaCourseEntry,
  GSU_GRADE_POINTS,
  GsuGradeLetter,
} from '../types';
import {
  EMPTY_GPA_STATE,
  isGpaStateEmpty,
  normalizeGpaState,
  type StoredGpaState,
} from '../utils/gpaState';
import { fetchMyGpaState, saveMyGpaState } from '../services/supabaseService';
import { Button } from './ui/Button';
import { IconTile } from './ui/IconTile';
import { GlassSheet } from './ui/Glass';
import { SectionTitle } from './ui/SectionTitle';

interface GpaCalculatorScreenProps {
  userId: string;
  userName: string;
  onBack?: () => void;
  /** Header `+` button increments this to append a course row. */
  addCourseNonce?: number;
  /** Final §7.8: the shell's Back to Campus button owns navigation. */
  hideBackButton?: boolean;
  /**
   * Course codes from the student's timetable. The prototype's calculator opens
   * with their registered courses already listed, so the first thing on screen
   * is a GPA to read rather than a form to fill. Codes only — units and grades
   * are the student's to enter, and we never guess them.
   */
  courseCodes?: string[];
}

function getGsuStanding(gpa: number): { label: string; toneClass: string } {
  if (gpa >= 4.5) {
    return {
      label: 'First class',
      toneClass: 'bg-brand-subtle text-brand dark:bg-brand-subtle/80',
    };
  }
  if (gpa >= 3.5) {
    return {
      label: 'Second class upper',
      toneClass: 'bg-success-line text-success dark:bg-success-bg/80',
    };
  }
  if (gpa >= 2.4) {
    return {
      label: 'Second class lower',
      toneClass: 'bg-warn-line text-warn dark:bg-warn-bg/80',
    };
  }
  if (gpa >= 1.5) {
    return {
      label: 'Third class',
      toneClass: 'bg-orange-100 text-orange-800 dark:bg-orange-950/80 dark:text-orange-300',
    };
  }
  if (gpa >= 1.0) {
    return {
      label: 'Pass',
      toneClass: 'bg-sunken text-ink-soft',
    };
  }
  return {
    label: 'Below Pass',
    toneClass: 'bg-danger-bg text-danger dark:bg-danger-bg/80',
  };
}

function describeGradeMixHint(requiredGpa: number): string {
  if (requiredGpa <= 0) return 'Keep passing your remaining courses';
  if (requiredGpa >= 4.8) return "Aim for straight A's across your courses";
  if (requiredGpa >= 4.35) return "Mostly A's with only 1–2 B's";
  if (requiredGpa >= 3.85) return "Strong mix of A's and B's";
  if (requiredGpa >= 3.2) return "Solid B's with a few A's";
  if (requiredGpa >= 2.5) return "Consistent B's and C's";
  return 'Maintain at least C grades and above';
}

const GpaCalculatorBody: React.FC<GpaCalculatorScreenProps> = ({
  userId,
  userName,
  onBack,
  addCourseNonce = 0,
  hideBackButton = false,
  courseCodes,
}) => {
  const [copiedGpa, setCopiedGpa] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<'reset' | 'roll' | null>(null);
  const [retrySave, setRetrySave] = useState(0);
  const saveVersion = useRef(0);
  const live = useRef(true);
  useEffect(() => { live.current = true; return () => { live.current = false; }; }, []);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const gpaStorageKey = `gsu_gpa_calc_${userId}`;
  const [gpaState, setGpaState] = useState<StoredGpaState>(() => {
    try {
      const raw = localStorage.getItem(gpaStorageKey);
      if (raw) return normalizeGpaState(JSON.parse(raw));
    } catch {
      // Ignore storage access errors
    }
    return EMPTY_GPA_STATE;
  });
  const initialGpaStateRef = useRef(gpaState);
  const gpaHydratedRef = useRef(false);
  const [gpaSync, setGpaSync] = useState<'loading' | 'saving' | 'account' | 'device' | 'error'>('loading');

  const addCourse = () =>
    setGpaState((prev) => ({
      ...prev,
      courses: [
        ...prev.courses,
        {
          id: `c_${Date.now()}_${prev.courses.length + 1}`,
          code: '',
          units: 3,
          grade: 'A',
        },
      ],
    }));

  // Prototype §7.8 opens with the student's registered courses already listed.
  // Seed them once, only when there is nothing stored yet, so a calculator the
  // student has already edited is never overwritten.
  const seededCoursesRef = useRef(false);
  useEffect(() => {
    if (seededCoursesRef.current) return;
    if (gpaSync === 'loading') return;
    seededCoursesRef.current = true;
    const codes = Array.from(
      new Set((courseCodes || []).map((c) => c.trim().toUpperCase()).filter(Boolean))
    );
    if (codes.length === 0) return;
    setGpaState((prev) => {
      if (prev.courses.length > 0) return prev;
      return {
        ...prev,
        courses: codes.map((code, i) => ({
          id: `seed_${i}_${code.replace(/\s+/g, '_')}`,
          code,
          units: 3,
          grade: 'A',
        })),
      };
    });
  }, [courseCodes, gpaSync]);

  const lastAddNonceRef = useRef(0);
  useEffect(() => {
    if (gpaSync === 'loading' || !addCourseNonce || addCourseNonce === lastAddNonceRef.current) return;
    lastAddNonceRef.current = addCourseNonce;
    addCourse();
  }, [addCourseNonce, gpaSync]);

  // The account copy wins when it exists; otherwise the entries already on this
  // device are pushed up once so nothing is lost when sync first turns on.
  useEffect(() => {
    let active = true;
    fetchMyGpaState(userId)
      .then(async (accountState) => {
        if (!active) return;
        if (accountState) {
          setGpaState(accountState);
          setGpaSync('account');
        } else if (!isGpaStateEmpty(initialGpaStateRef.current)) {
          await saveMyGpaState(userId, initialGpaStateRef.current);
          if (!active) return;
          setGpaSync('account');
        } else {
          setGpaSync('device');
        }
        gpaHydratedRef.current = true;
      })
      .catch(() => {
        if (!active) return;
        gpaHydratedRef.current = true;
        setGpaSync('error');
      });
    return () => {
      active = false;
    };
  }, [userId]);

  useEffect(() => {
    try {
      localStorage.setItem(gpaStorageKey, JSON.stringify(gpaState));
    } catch {
      // Ignore storage quota errors
    }
    if (!gpaHydratedRef.current) return;
    const version = ++saveVersion.current;
    const timer = window.setTimeout(() => {
      setGpaSync('saving');
      saveMyGpaState(userId, gpaState)
        .then(() => { if (live.current && version === saveVersion.current) setGpaSync('account'); })
        .catch(() => { if (live.current && version === saveVersion.current) setGpaSync('error'); });
    }, 900);
    return () => { window.clearTimeout(timer); saveVersion.current += 1; };
  }, [gpaStorageKey, gpaState, userId, retrySave]);

  const gpaMetrics = useMemo(() => {
    let semUnits = 0;
    let semPoints = 0;
    for (const c of gpaState.courses) {
      const u = Math.max(0, Math.min(12, Math.round(Number(c.units) || 0)));
      const pts = GSU_GRADE_POINTS[c.grade] ?? 0;
      semUnits += u;
      semPoints += u * pts;
    }
    const semesterGpa = semUnits > 0 ? semPoints / semUnits : 0;

    const priorU = Math.max(0, Math.min(400, Number(gpaState.priorUnits) || 0));
    const priorG = Math.max(0, Math.min(5, Number(gpaState.priorCgpa) || 0));
    const priorPoints = priorU * priorG;

    const totalUnits = priorU + semUnits;
    const totalPoints = priorPoints + semPoints;
    const cumulativeCgpa = totalUnits > 0 ? totalPoints / totalUnits : 0;

    const rawUpcoming = gpaState.upcomingUnits.trim();
    const parsedUpcoming = Number(rawUpcoming);
    const hasUpcomingUnits =
      rawUpcoming !== '' && Number.isFinite(parsedUpcoming) && parsedUpcoming >= 1 && parsedUpcoming <= 200;
    const upcomingU = hasUpcomingUnits ? Math.round(parsedUpcoming) : 0;
    const requiredPoints =
      upcomingU > 0 ? gpaState.targetCgpa * (totalUnits + upcomingU) - totalPoints : 0;
    const requiredAvg = upcomingU > 0 ? requiredPoints / upcomingU : 0;

    const gradeCounts: Record<GsuGradeLetter, number> = {
      A: 0,
      B: 0,
      C: 0,
      D: 0,
      E: 0,
      F: 0,
    };
    for (const c of gpaState.courses) {
      if (gradeCounts[c.grade] !== undefined) {
        gradeCounts[c.grade] += 1;
      }
    }

    const rawPriorCgpa = Number(gpaState.priorCgpa);
    const priorCgpaInvalid =
      gpaState.priorCgpa.trim() !== '' &&
      (!Number.isFinite(rawPriorCgpa) || rawPriorCgpa < 0 || rawPriorCgpa > 5);
    const upcomingUnitsInvalid =
      rawUpcoming !== '' &&
      (!Number.isFinite(parsedUpcoming) || parsedUpcoming < 1 || parsedUpcoming > 200);

    return {
      semUnits,
      semPoints,
      semesterGpa,
      totalUnits,
      totalPoints,
      cumulativeCgpa,
      hasUpcomingUnits,
      upcomingU,
      requiredAvg,
      gradeCounts,
      priorCgpaInvalid,
      upcomingUnitsInvalid,
    };
  }, [gpaState]);

  const hasEnteredAnyData = gpaMetrics.totalUnits > 0 || gpaMetrics.semUnits > 0;
  const displayCgpa =
    gpaMetrics.totalUnits > 0 ? gpaMetrics.cumulativeCgpa : gpaMetrics.semesterGpa;
  const currentStanding = hasEnteredAnyData
    ? getGsuStanding(displayCgpa)
    : {
        label: 'No courses entered yet',
        toneClass: 'bg-sunken text-ink-body dark:text-ink-soft',
      };
  const alreadyAtTarget = displayCgpa >= gpaState.targetCgpa && gpaMetrics.totalUnits > 0;
  const safeRequiredAvg = Math.max(0, gpaMetrics.requiredAvg);
  const targetProgressPct =
    gpaState.targetCgpa > 0
      ? Math.min(100, Math.max(0, Math.round((displayCgpa / gpaState.targetCgpa) * 100)))
      : 0;

  const handleApplySemesterToPrior = () => {
    if (gpaMetrics.totalUnits === 0) return;
    setGpaState((prev) => ({
      ...prev,
      priorUnits: String(gpaMetrics.totalUnits),
      priorCgpa: gpaMetrics.cumulativeCgpa.toFixed(2),
      courses: [],
    }));
  };

  const handleCopyGpaSummary = async () => {
    const summaryLines = [
      `GSU GPA Summary — ${userName}`,
      `Semester GPA: ${gpaMetrics.semesterGpa.toFixed(2)} / 5.00 (${gpaMetrics.semUnits} units, ${gpaMetrics.semPoints} pts)`,
      `Cumulative CGPA: ${displayCgpa.toFixed(2)} / 5.00 (${gpaMetrics.totalUnits} total units) · ${currentStanding.label}`,
      ...gpaState.courses.map((c) => `• ${c.code || 'Course'}: ${c.units}u — Grade ${c.grade}`),
    ];
    setCopyError(null);
    try {
      await navigator.clipboard.writeText(summaryLines.join('\n'));
      setCopiedGpa(true);
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopiedGpa(false), 2000);
    } catch {
      setCopyError('Could not copy your summary. Clipboard access may be blocked.');
    }
  };

  const ringValue = gpaMetrics.semUnits > 0 ? gpaMetrics.semesterGpa : hasEnteredAnyData ? displayCgpa : 0;
  const ringPct = Math.min(100, Math.max(0, (ringValue / 5) * 100));

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      {!hideBackButton && onBack && (
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="gx-press inline-flex min-h-[44px] items-center gap-2 rounded-full bg-fill px-4 text-[14px] font-semibold text-ink hover:bg-fill-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Campus</span>
          </button>
        </div>
      )}

      <section aria-label="GSU 5.0 GPA and CGPA Calculator">
        <fieldset disabled={gpaSync === 'loading'} className="min-w-0 space-y-4 border-0 p-0">
          <legend className="sr-only">GPA estimate entries</legend>
          {copyError && <p role="alert" className="rounded-[16px] bg-coral-soft p-3 text-sm text-coral-ink">{copyError}</p>}
          {gpaSync === 'error' && <div role="alert" className="rounded-[16px] bg-gold-soft p-3 text-sm text-ink">Account sync failed. Retry saving this device’s entries to your account.<Button variant="secondary" size="sm" onClick={() => setRetrySave(n => n + 1)}>Retry save</Button></div>}
        {/* Compact toolbar: heading kept for landmarks; + lives in the shell header */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <IconTile icon={Calculator} tone="green" size="sm" />
            <div className="min-w-0">
              <h2 className="truncate text-[15px] font-bold text-ink">
                GSU 5.0 GPA / CGPA Calculator
              </h2>
              <p className="text-[12px] text-ink-2" role="status">
                {gpaSync === 'loading'
                  ? 'Loading saved entries…'
                  : gpaSync === 'account'
                    ? 'Saved to your account · A=5 B=4 C=3 D=2 E=1 F=0'
                    : gpaSync === 'error'
                      ? 'Account sync unavailable'
                      : gpaSync === 'saving' ? 'Saving to your account…' : 'Saved on this device'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={!hasEnteredAnyData}
              onClick={handleCopyGpaSummary}
              className="gx-press inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-fill px-3 text-[13px] font-semibold text-ink disabled:opacity-50"
            >
              {copiedGpa ? (
                <CheckCircle2 className="h-4 w-4 text-brand" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
              <span>{copiedGpa ? 'Copied' : 'Copy Summary'}</span>
            </button>
            <button
              type="button"
              onClick={() => setConfirmation('roll')}
              disabled={gpaMetrics.semUnits === 0}
              title="Roll current semester units & points into Prior standing and clear this semester's courses"
              className="gx-press inline-flex min-h-[44px] items-center rounded-full bg-tint-bg px-3 text-[13px] font-semibold text-brand disabled:opacity-50"
            >
              Roll to Prior
            </button>
          </div>
        </div>

        <p className="text-[13px] leading-snug text-ink-2">Planning defaults: new courses start at 3 units and grade A. Enter your actual units and grades; these are not official results.</p>
        {/* Final §7.8 conic ring card + Units / Points / Courses */}
        <div className="rounded-[28px] bg-surface p-5 ring-[0.5px] ring-line">
          <div
            role="img"
            aria-label={`Current ${gpaMetrics.semUnits > 0 ? 'semester GPA' : 'CGPA'} ${(gpaMetrics.semUnits > 0 ? gpaMetrics.semesterGpa : hasEnteredAnyData ? displayCgpa : 0).toFixed(2)} out of 5.00`}
            className="relative mx-auto grid h-[190px] w-[190px] place-items-center rounded-full"
            style={{
              // Prototype ring: green → gold, like the prototype.
              background: `conic-gradient(#12a56c 0%, #f6b91a ${ringPct}%, var(--fill) ${ringPct}%)`,
            }}
          >
            <div className="absolute inset-[14px] rounded-full bg-surface" />
            <div className="relative text-center">
              <p className="text-[44px] font-bold leading-none tracking-[-1px] text-ink tabular-nums">
                {hasEnteredAnyData ? ringValue.toFixed(2) : '0.00'}
              </p>
              {hasEnteredAnyData && (
                <p className="mt-0.5 text-[13px] text-ink-2 tabular-nums">of 5.00</p>
              )}
              <p className="mt-1.5 max-w-[132px] text-[14px] leading-snug text-ink-2">
                {hasEnteredAnyData ? (
                  <span className="inline-flex items-center rounded-full bg-brand-soft px-2.5 py-0.5 text-[12px] font-semibold text-brand-ink">
                    {getGsuStanding(ringValue).label}
                  </span>
                ) : (
                  'Add courses to begin'
                )}
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-3 text-center">
            <div>
              <p className="text-[20px] font-bold text-ink tabular-nums">{gpaMetrics.semUnits}</p>
              <p className="text-[14px] text-ink-2">Units</p>
            </div>
            <div>
              <p className="text-[20px] font-bold text-ink tabular-nums">{gpaMetrics.semPoints}</p>
              <p className="text-[14px] text-ink-2">Points</p>
            </div>
            <div>
              <p className="text-[20px] font-bold text-ink tabular-nums">{gpaState.courses.length}</p>
              <p className="text-[14px] text-ink-2">Courses</p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-[13px] text-ink-2">
            <span>
              {gpaMetrics.semUnits > 0 && (
                <>
                  Semester{' '}
                  <b className="text-ink tabular-nums">{gpaMetrics.semesterGpa.toFixed(2)}</b>
                  {' · '}
                </>
              )}
              {hasEnteredAnyData ? (
                <>
                  CGPA <b className="text-brand tabular-nums">{displayCgpa.toFixed(2)}</b>
                  <span className="tabular-nums"> ({gpaMetrics.totalUnits}u)</span>
                </>
              ) : (
                <span>No grades yet — add a course to see your semester GPA and CGPA.</span>
              )}
            </span>
            <span className="inline-flex flex-wrap items-center gap-1 tabular-nums" aria-label="Grade mix">
              {(['A', 'B', 'C', 'D', 'E', 'F'] as GsuGradeLetter[]).map((g) => (
                <span
                  key={g}
                  className={`rounded-md px-1.5 py-0.5 text-[12px] font-bold ${
                    gpaMetrics.gradeCounts[g] > 0 ? 'bg-tint-bg text-brand' : 'bg-fill text-ink-3'
                  }`}
                >
                  {g}:{gpaMetrics.gradeCounts[g]}
                </span>
              ))}
            </span>
          </div>
        </div>

        {/* Courses ListGroup (Final §7.8 steppers + A–F grade pills) */}
        <div>
          <SectionTitle action="Add Course" onAction={addCourse}>
            Courses
          </SectionTitle>
          {gpaState.courses.length === 0 ? (
            <div className="rounded-[22px] bg-surface px-5 py-6 text-center ring-[0.5px] ring-line">
              <p className="text-[15px] text-ink-2">
                No courses yet. Tap <b className="text-ink">Add Course</b> or <b className="text-ink">+</b> above to enter units and grades.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-line overflow-hidden rounded-[22px] bg-surface ring-[0.5px] ring-line">
              {gpaState.courses.map((course, idx) => {
                const units = Math.max(1, Math.min(6, Math.round(Number(course.units) || 1)));
                const rowPts = units * (GSU_GRADE_POINTS[course.grade] ?? 0);
                const updateCourse = (patch: Partial<GpaCourseEntry>) =>
                  setGpaState((prev) => ({
                    ...prev,
                    courses: prev.courses.map((item) =>
                      item.id === course.id ? { ...item, ...patch } : item,
                    ),
                  }));
                return (
                  <div key={course.id} className="space-y-2.5 px-3.5 py-3">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        aria-label={`Course ${idx + 1} code`}
                        value={course.code}
                        maxLength={24}
                        onChange={(e) => updateCourse({ code: e.target.value.toUpperCase() })}
                        placeholder={`Course ${idx + 1} (e.g. CSC 301)`}
                        className="min-h-[44px] min-w-0 flex-1 rounded-[12px] bg-fill px-3 text-[15px] font-semibold text-ink placeholder:font-normal placeholder:text-ink-2 focus:outline-none focus:ring-2 focus:ring-brand/40"
                      />
                      <span className="shrink-0 text-[13px] font-semibold text-ink-2 tabular-nums">
                        {rowPts} pts
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setGpaState((prev) => ({
                            ...prev,
                            courses: prev.courses.filter((item) => item.id !== course.id),
                          }))
                        }
                        title={`Points: ${rowPts}`}
                        aria-label={`Remove course ${course.code || idx + 1}`}
                        className="-mr-1.5 grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink-2 hover:bg-danger-bg hover:text-danger"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    {/* Units row, then the grade segment across the full width.
                        The prototype stacks these; side by side the segment was
                        squeezed to a sliver and the letters collided. */}
                    <div className="flex flex-col gap-2">
                      <div
                        role="group"
                        aria-label={`Course ${idx + 1} units`}
                        className="inline-flex min-h-[44px] w-fit items-center rounded-[12px] bg-fill p-0.5"
                      >
                        <button
                          type="button"
                          aria-label={`Fewer units for course ${course.code || idx + 1}`}
                          disabled={units <= 1}
                          onClick={() => updateCourse({ units: Math.max(1, units - 1) })}
                          className="grid h-11 w-11 place-items-center rounded-[10px] text-[18px] font-semibold text-ink disabled:opacity-35"
                        >
                          −
                        </button>
                        <output className="min-w-[62px] text-center text-[14px] font-semibold text-ink tabular-nums">
                          {units} {units === 1 ? 'unit' : 'units'}
                        </output>
                        <button
                          type="button"
                          aria-label={`More units for course ${course.code || idx + 1}`}
                          disabled={units >= 6}
                          onClick={() => updateCourse({ units: Math.min(6, units + 1) })}
                          className="grid h-11 w-11 place-items-center rounded-[10px] text-[18px] font-semibold text-ink disabled:opacity-35"
                        >
                          +
                        </button>
                      </div>

                      <div
                        role="radiogroup"
                        aria-label={`Course ${idx + 1} grade`}
                        // The prototype draws the six grades as one segmented
                        // control spanning the row, so the letters line up with
                        // the course above and the whole row is a single target.
                        // Six detached 32px circles read as a loose keypad.
                        className="grid w-full grid-cols-3 min-[380px]:grid-cols-6 gap-1 rounded-[24px] bg-fill p-1"
                      >
                        {(['A', 'B', 'C', 'D', 'E', 'F'] as GsuGradeLetter[]).map((g) => {
                          const on = course.grade === g;
                          return (
                            <button
                              key={g}
                              type="button"
                              role="radio"
                              aria-checked={on}
                              tabIndex={on ? 0 : -1}
                              onKeyDown={(event) => {
                                const grades: GsuGradeLetter[] = ['A', 'B', 'C', 'D', 'E', 'F'];
                                const i = grades.indexOf(g);
                                const next = event.key === 'Home' ? 0 : event.key === 'End' ? 5 : ['ArrowRight', 'ArrowDown'].includes(event.key) ? (i + 1) % 6 : ['ArrowLeft', 'ArrowUp'].includes(event.key) ? (i + 5) % 6 : -1;
                                if (next < 0) return;
                                event.preventDefault(); updateCourse({ grade: grades[next] });
                                event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('button')[next]?.focus();
                              }}
                              aria-label={`Grade ${g} (${GSU_GRADE_POINTS[g]} points) for course ${course.code || idx + 1}`}
                              onClick={() => updateCourse({ grade: g })}
                              className={`grid min-h-[44px] place-items-center rounded-full text-[13px] font-bold transition-colors ${
                                on
                                  ? 'bg-surface text-ink shadow-[0_1px_3px_rgba(0,0,0,0.12)]'
                                  : 'text-ink-2'
                              }`}
                            >
                              {g}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Final §7.8 gold estimate note + centred Reset */}
        <div
          role="note"
          className="rounded-[22px] bg-gold-soft px-3.5 py-3 text-[14px] leading-snug text-ink"
        >
          <b>Estimate only.</b> This isn’t an official GSU result or transcript. Check your grades
          and credit units against your department’s records. New courses start at 3 units and grade A as editable planning defaults, not recorded results.
        </div>
        <div className="flex justify-center">
          <Button variant="gray" size="md" onClick={() => setConfirmation('reset')}>
            <RotateCcw className="h-4 w-4" />
            Reset
          </Button>
        </div>

        {/* Cumulative standing & target planner (real GSU CGPA tools, Final 22px group) */}
        <div className="space-y-4 rounded-[22px] bg-surface p-4 ring-[0.5px] ring-line">
          <div className="flex items-center gap-2">
            <IconTile icon={Award} tone="gold" size="sm" />
            <h3 className="text-[17px] font-semibold text-ink">Prior standing &amp; target CGPA</h3>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[13px] font-semibold text-ink-2" htmlFor="gpa-prior-units">
                Prior earned units
              </label>
              <input id="gpa-prior-units"
                type="number"
                min={0}
                max={400}
                step={1}
                value={gpaState.priorUnits}
                onChange={(e) =>
                  setGpaState((prev) => ({ ...prev, priorUnits: e.target.value }))
                }
                placeholder="0"
                className="min-h-[44px] w-full rounded-[14px] bg-fill px-3.5 text-[15px] text-ink tabular-nums focus:outline-none focus:ring-2 focus:ring-brand/40 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[13px] font-semibold text-ink-2" htmlFor="gpa-prior-cgpa">
                Prior CGPA (0.00 – 5.00)
              </label>
              <input id="gpa-prior-cgpa"
                type="number"
                min={0}
                max={5}
                step={0.01}
                aria-invalid={gpaMetrics.priorCgpaInvalid || undefined}
                value={gpaState.priorCgpa}
                onChange={(e) =>
                  setGpaState((prev) => ({ ...prev, priorCgpa: e.target.value }))
                }
                placeholder="0.00"
                className={`min-h-[44px] w-full rounded-[14px] bg-fill px-3.5 text-[15px] text-ink tabular-nums focus:outline-none focus:ring-2 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none ${
                  gpaMetrics.priorCgpaInvalid ? 'ring-2 ring-danger' : 'focus:ring-brand/40'
                }`}
              />
              {gpaMetrics.priorCgpaInvalid && (
                <p className="mt-1 text-[12px] text-danger">Enter a value between 0.00 and 5.00.</p>
              )}
            </div>
          </div>

          <div className="space-y-2.5 border-t border-line pt-3.5">
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 shrink-0 text-brand" />
              <h4 className="text-[14px] font-semibold text-ink">Target CGPA after upcoming units</h4>
            </div>
            {/* Three fixed options, so a grid keeps all of them on screen.
                A scrolling row hid "2:2 Lower" behind an invisible scrollbar. */}
            <div className="grid grid-cols-3 gap-2">
              {[
                { value: 4.5, label: 'First Class (4.50+)' },
                { value: 3.5, label: '2:1 Upper (3.50+)' },
                { value: 2.4, label: '2:2 Lower (2.40+)' },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={gpaState.targetCgpa === opt.value}
                  onClick={() =>
                    setGpaState((prev) => ({ ...prev, targetCgpa: opt.value }))
                  }
                  className={`flex min-h-[44px] items-center justify-center rounded-full px-2 py-1.5 text-center text-[13px] font-semibold leading-tight transition-colors ${
                    gpaState.targetCgpa === opt.value
                      ? 'chip-selected'
                      : 'bg-fill text-ink-2'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-baseline justify-between gap-2 text-[13px] text-ink-2">
                <span>
                  {hasEnteredAnyData ? (
                    <>
                      Now <b className="text-ink tabular-nums">{displayCgpa.toFixed(2)}</b>
                    </>
                  ) : (
                    <span>No CGPA yet</span>
                  )}
                  {' → '}
                  Target <b className="text-ink tabular-nums">{gpaState.targetCgpa.toFixed(2)}</b>
                </span>
                <span className="font-bold text-brand tabular-nums">{targetProgressPct}%</span>
              </div>
              <div
                role="progressbar"
                aria-valuenow={targetProgressPct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`Progress from current CGPA to the ${gpaState.targetCgpa.toFixed(2)} target`}
                className="h-2 w-full overflow-hidden rounded-full bg-fill"
              >
                <div
                  className="h-full rounded-full bg-brand-fill transition-[width] duration-300 ease-out"
                  style={{ width: `${Math.max(targetProgressPct, hasEnteredAnyData ? 2 : 0)}%` }}
                />
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
              <div className="shrink-0 sm:w-44">
                <label className="mb-1 block text-[13px] font-semibold text-ink-2" htmlFor="gpa-upcoming-units">
                  Upcoming credit units
                </label>
                <input id="gpa-upcoming-units"
                  type="number"
                  min={1}
                  max={200}
                  step={1}
                  placeholder="e.g. 24"
                  aria-invalid={gpaMetrics.upcomingUnitsInvalid || undefined}
                  value={gpaState.upcomingUnits}
                  onChange={(e) =>
                    setGpaState((prev) => ({ ...prev, upcomingUnits: e.target.value }))
                  }
                  className={`min-h-[44px] w-full rounded-[14px] bg-fill px-3.5 text-[15px] font-semibold text-ink tabular-nums focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none ${
                    gpaMetrics.upcomingUnitsInvalid ? 'ring-2 ring-danger' : 'focus:ring-2 focus:ring-brand/40'
                  }`}
                />
                {gpaMetrics.upcomingUnitsInvalid && (
                  <p className="mt-1 text-[12px] text-danger">Must be between 1 and 200 units.</p>
                )}
              </div>

              <div className="flex-1 rounded-[14px] bg-fill px-3.5 py-2.5">
                {!gpaMetrics.hasUpcomingUnits ? (
                  <p className="text-[14px] text-ink-2">
                    Enter upcoming credit units to see the GPA needed to hit{' '}
                    {gpaState.targetCgpa.toFixed(2)}.
                  </p>
                ) : gpaMetrics.requiredAvg > 5 ? (
                  <div className="space-y-0.5">
                    <p className="text-[14px] font-bold text-warn">
                      Needs {gpaMetrics.requiredAvg.toFixed(2)} GPA over next {gpaMetrics.upcomingU} units
                    </p>
                    <p className="text-[13px] text-ink-2">
                      Exceeds the 5.00 max — add more upcoming units or adjust the target.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-0.5">
                    <p className="flex items-center gap-1.5 text-[14px] font-bold text-brand">
                      <TrendingUp className="h-4 w-4 shrink-0" />
                      <span>
                        {alreadyAtTarget
                          ? `On track! Keep ≥ ${safeRequiredAvg.toFixed(2)} GPA over next ${gpaMetrics.upcomingU} units`
                          : `Need ${safeRequiredAvg.toFixed(2)} GPA over next ${gpaMetrics.upcomingU} units`}
                      </span>
                    </p>
                    <p className="text-[13px] text-ink-2">{describeGradeMixHint(safeRequiredAvg)}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
        </fieldset>
      </section>
      <GlassSheet open={confirmation !== null} onClose={() => setConfirmation(null)} title={confirmation === 'reset' ? 'Reset GPA estimate?' : 'Roll semester to prior?'}>
        <p className="text-[15px] leading-relaxed text-ink-2">{confirmation === 'reset' ? 'This clears courses, prior standing and targets from this estimate. It does not change your official results.' : 'This adds the semester to prior standing and clears the individual course rows. Only do this once for a completed semester.'}</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Button variant="secondary" onClick={() => setConfirmation(null)}>Cancel</Button>
          <Button onClick={() => { if (confirmation === 'reset') setGpaState(EMPTY_GPA_STATE); else handleApplySemesterToPrior(); setConfirmation(null); }}>Confirm {confirmation === 'reset' ? 'reset' : 'roll'}</Button>
        </div>
      </GlassSheet>
    </div>
  );
};

// Keep account-local drafts, hydration and pending callbacks isolated on account switches.
export const GpaCalculatorScreen: React.FC<GpaCalculatorScreenProps> = props => <GpaCalculatorBody key={props.userId} {...props} />;
