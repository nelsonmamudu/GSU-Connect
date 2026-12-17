import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Info, Plus, Target } from 'lucide-react';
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
import './gpa.css';

interface GpaCalculatorScreenProps {
  userId: string;
  userName: string;
  onBack?: () => void;
  /** Header `+` button increments this to append a course row. */
  addCourseNonce?: number;
  /** The shell's Back to Campus button owns navigation on pushed screens. */
  hideBackButton?: boolean;
  /** Registered timetable courses are offered as editable course codes. */
  courseCodes?: string[];
}

const GRADE_ORDER: GsuGradeLetter[] = ['A', 'B', 'C', 'D', 'E', 'F'];

function classStanding(cgpa: number, hasUnits: boolean): string {
  if (!hasUnits) return '—';
  if (cgpa >= 4.5) return 'First';
  if (cgpa >= 3.5) return '2:1';
  if (cgpa >= 2.4) return '2:2';
  return 'Third';
}

const GpaCalculatorBody: React.FC<GpaCalculatorScreenProps> = ({
  userId,
  onBack,
  addCourseNonce = 0,
  hideBackButton = false,
  courseCodes,
}) => {
  const [retrySave, setRetrySave] = useState(0);
  const saveVersion = useRef(0);
  const live = useRef(true);
  useEffect(() => { live.current = true; return () => { live.current = false; }; }, []);

  const gpaStorageKey = `gsu_gpa_calc_${userId}`;
  const [gpaState, setGpaState] = useState<StoredGpaState>(() => {
    try {
      const raw = localStorage.getItem(gpaStorageKey);
      if (raw) return normalizeGpaState(JSON.parse(raw));
    } catch {
      // Ignore storage access errors.
    }
    return EMPTY_GPA_STATE;
  });
  const initialGpaStateRef = useRef(gpaState);
  const gpaHydratedRef = useRef(false);
  const [gpaSync, setGpaSync] = useState<'loading' | 'saving' | 'account' | 'device' | 'error'>('loading');

  const addCourse = () => setGpaState((prev) => ({
    ...prev,
    courses: [...prev.courses, {
      id: `c_${Date.now()}_${prev.courses.length + 1}`,
      code: '',
      units: 3,
      grade: 'A',
    }],
  }));

  const seededCoursesRef = useRef(false);
  useEffect(() => {
    if (seededCoursesRef.current || gpaSync === 'loading') return;
    seededCoursesRef.current = true;
    const codes = Array.from(new Set((courseCodes || []).map((code) => code.trim().toUpperCase()).filter(Boolean)));
    if (!codes.length) return;
    setGpaState((prev) => prev.courses.length ? prev : {
      ...prev,
      courses: codes.map((code, index) => ({
        id: `seed_${index}_${code.replace(/\s+/g, '_')}`,
        code,
        units: 3,
        grade: 'A',
      })),
    });
  }, [courseCodes, gpaSync]);

  const lastAddNonceRef = useRef(0);
  useEffect(() => {
    if (gpaSync === 'loading' || !addCourseNonce || addCourseNonce === lastAddNonceRef.current) return;
    lastAddNonceRef.current = addCourseNonce;
    addCourse();
  }, [addCourseNonce, gpaSync]);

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
    return () => { active = false; };
  }, [userId]);

  useEffect(() => {
    try {
      localStorage.setItem(gpaStorageKey, JSON.stringify(gpaState));
    } catch {
      // Ignore storage quota errors.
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

  const metrics = useMemo(() => {
    let semesterUnits = 0;
    let semesterPoints = 0;
    for (const course of gpaState.courses) {
      const units = Math.max(0, Math.min(12, Math.round(Number(course.units) || 0)));
      semesterUnits += units;
      semesterPoints += units * (GSU_GRADE_POINTS[course.grade] ?? 0);
    }
    const semesterGpa = semesterUnits ? semesterPoints / semesterUnits : 0;
    const previousUnits = Math.max(0, Math.min(400, Number(gpaState.priorUnits) || 0));
    const previousCgpa = Math.max(0, Math.min(5, Number(gpaState.priorCgpa) || 0));
    const totalUnits = previousUnits + semesterUnits;
    const totalPoints = previousUnits * previousCgpa + semesterPoints;
    const cgpa = totalUnits ? totalPoints / totalUnits : 0;
    const rawCgpa = Number(gpaState.priorCgpa);
    const previousCgpaInvalid = gpaState.priorCgpa.trim() !== '' &&
      (!Number.isFinite(rawCgpa) || rawCgpa < 0 || rawCgpa > 5);
    const rawUnits = Number(gpaState.priorUnits);
    const previousUnitsInvalid = gpaState.priorUnits.trim() !== '' &&
      (!Number.isFinite(rawUnits) || rawUnits < 0 || rawUnits > 400);
    const requiredSemesterAverage = semesterUnits > 0
      ? (gpaState.targetCgpa * totalUnits - previousUnits * previousCgpa) / semesterUnits
      : 0;
    return {
      semesterUnits,
      semesterPoints,
      semesterGpa,
      previousUnits,
      totalUnits,
      cgpa,
      previousCgpaInvalid,
      previousUnitsInvalid,
      requiredSemesterAverage,
    };
  }, [gpaState]);

  const updateCourse = (courseId: string, patch: Partial<GpaCourseEntry>) => {
    setGpaState((prev) => ({
      ...prev,
      courses: prev.courses.map((course) => course.id === courseId ? { ...course, ...patch } : course),
    }));
  };
  const lowerTarget = () => setGpaState((prev) => ({
    ...prev,
    targetCgpa: Math.max(1, Math.round((prev.targetCgpa - 0.1) * 10) / 10),
  }));
  const raiseTarget = () => setGpaState((prev) => ({
    ...prev,
    targetCgpa: Math.min(5, Math.round((prev.targetCgpa + 0.1) * 10) / 10),
  }));

  const circumference = 2 * Math.PI * 72;
  const ringOffset = circumference * (1 - Math.min(5, Math.max(0, metrics.semesterGpa)) / 5);
  const disabled = gpaSync === 'loading';
  const syncLabel = gpaSync === 'loading'
    ? 'Loading saved entries…'
    : gpaSync === 'account'
      ? 'Saved to your account'
      : gpaSync === 'saving'
        ? 'Saving to your account…'
        : gpaSync === 'error'
          ? 'Account sync unavailable'
          : 'Saved on this device';

  return (
    <div className="gpa-screen">
      {!hideBackButton && onBack && (
        <button type="button" onClick={onBack} className="gpa-back hit-44">
          <ArrowLeft aria-hidden="true" /> Back to Campus
        </button>
      )}
      {gpaSync === 'error' && (
        <div role="alert" className="gpa-error">
          <span>Account sync failed. Your entries are saved on this device.</span>
          <Button variant="secondary" size="sm" onClick={() => setRetrySave((attempt) => attempt + 1)}>Retry save</Button>
        </div>
      )}
      <fieldset disabled={disabled} className="gpa-form">
        <legend className="sr-only">GPA calculator entries</legend>
        <section className="gpa-summary" aria-label="Semester GPA summary">
          <div className="ring" role="img" aria-label={`Current semester GPA ${metrics.semesterGpa.toFixed(2)} out of 5.00`}>
            <svg viewBox="0 0 170 170" aria-hidden="true">
              <circle className="ring-track" cx="85" cy="85" r="72" />
              <circle
                className="ring-progress"
                cx="85"
                cy="85"
                r="72"
                strokeDasharray={circumference}
                strokeDashoffset={ringOffset}
              />
            </svg>
            <div className="ring-copy">
              <strong>{metrics.semesterGpa.toFixed(2)}</strong>
              <span>semester GPA<br />out of 5.00</span>
            </div>
          </div>
          <div className="gpa-stats" aria-label="Cumulative results">
            <div><strong>{metrics.cgpa.toFixed(2)}</strong><span>CGPA</span></div>
            <div><strong>{metrics.totalUnits}</strong><span>units</span></div>
            <div><strong>{classStanding(metrics.cgpa, metrics.totalUnits > 0)}</strong><span>class</span></div>
          </div>
        </section>

        <section aria-labelledby="gpa-semester-heading">
          <header className="sect"><h2 id="gpa-semester-heading">This semester</h2></header>
          {gpaState.courses.length === 0 ? (
            <div className="grp gpa-no-courses">
              <p>Add a course with the plus button to estimate your semester GPA.</p>
            </div>
          ) : (
            <div className="grp gpa-courses" aria-label="This semester courses">
              {gpaState.courses.map((course, index) => {
                const units = Math.max(1, Math.min(6, Math.round(Number(course.units) || 1)));
                const selectedGrade = course.grade;
                return (
                  <article className="gp" key={course.id}>
                    <div className="gp-main">
                      <input
                        className="gp-code t-head"
                        type="text"
                        aria-label={`Course ${index + 1} code`}
                        value={course.code}
                        maxLength={24}
                        onChange={(event) => updateCourse(course.id, { code: event.target.value.toUpperCase() })}
                        placeholder={`Course ${index + 1}`}
                      />
                      <div className="gp-units" role="group" aria-label={`Course ${index + 1} units`}>
                        <button
                          type="button"
                          className="gp-step hit-44"
                          aria-label="Fewer units"
                          disabled={units <= 1}
                          onClick={() => updateCourse(course.id, { units: Math.max(1, units - 1) })}
                        ><span aria-hidden="true">−</span></button>
                        <span className="gp-unit-count t-sub">{units} {units === 1 ? 'unit' : 'units'}</span>
                        <button
                          type="button"
                          className="gp-step hit-44"
                          aria-label="More units"
                          disabled={units >= 6}
                          onClick={() => updateCourse(course.id, { units: Math.min(6, units + 1) })}
                        ><Plus aria-hidden="true" /></button>
                      </div>
                    </div>
                    <div className="gb2" role="group" aria-label={`Course ${index + 1} grade`}>
                      {GRADE_ORDER.map((grade) => {
                        const selected = selectedGrade === grade;
                        return (
                          <button
                            type="button"
                            key={grade}
                            className={`gb2-grade hit-44${selected ? ' is-selected' : ''}`}
                            aria-label={`Grade ${grade} (${GSU_GRADE_POINTS[grade]} points) for course ${course.code || index + 1}`}
                            aria-pressed={selected}
                            onClick={() => updateCourse(course.id, { grade })}
                          >{grade}</button>
                        );
                      })}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <section aria-labelledby="gpa-previous-heading">
          <header className="sect"><h2 id="gpa-previous-heading">Before this semester</h2></header>
          <div className="grp gpa-previous">
            <label className="grp-row" htmlFor="gpa-prior-cgpa">
              <span className="t-sub">Previous CGPA</span>
              <input
                id="gpa-prior-cgpa"
                className={`gp-number${metrics.previousCgpaInvalid ? ' is-invalid' : ''}`}
                type="text"
                inputMode="decimal"
                placeholder="0.00"
                value={gpaState.priorCgpa}
                aria-invalid={metrics.previousCgpaInvalid || undefined}
                onChange={(event) => setGpaState((prev) => ({ ...prev, priorCgpa: event.target.value }))}
              />
            </label>
            <label className="grp-row" htmlFor="gpa-prior-units">
              <span className="t-sub">Units completed</span>
              <input
                id="gpa-prior-units"
                className={`gp-number${metrics.previousUnitsInvalid ? ' is-invalid' : ''}`}
                type="text"
                inputMode="numeric"
                placeholder="0"
                value={gpaState.priorUnits}
                aria-invalid={metrics.previousUnitsInvalid || undefined}
                onChange={(event) => setGpaState((prev) => ({ ...prev, priorUnits: event.target.value }))}
              />
            </label>
          </div>
          {(metrics.previousCgpaInvalid || metrics.previousUnitsInvalid) && (
            <p className="gpa-validation" role="alert">Enter a CGPA from 0.00 to 5.00 and completed units from 0 to 400.</p>
          )}
        </section>

        <section aria-labelledby="gpa-target-heading">
          <header className="sect"><h2 id="gpa-target-heading">Target planner</h2></header>
          <div className="grp gpa-target">
            <div className="grp-row gpa-target-control">
              <span className="t-sub">Target CGPA</span>
              <div className="gpa-target-stepper">
                <button type="button" className="gp-step hit-44" aria-label="Lower target" disabled={gpaState.targetCgpa <= 1} onClick={lowerTarget}><span aria-hidden="true">−</span></button>
                <strong className="t-head">{gpaState.targetCgpa.toFixed(1)}</strong>
                <button type="button" className="gp-step hit-44" aria-label="Raise target" disabled={gpaState.targetCgpa >= 5} onClick={raiseTarget}><Plus aria-hidden="true" /></button>
              </div>
            </div>
            <div className="gpa-target-note" role="status">
              {metrics.requiredSemesterAverage > 5 ? <Info className="is-impossible" aria-hidden="true" /> : <Target aria-hidden="true" />}
              <p className="t-sub">
                {metrics.semesterUnits === 0
                  ? 'Add this semester’s courses to see the average needed for your target.'
                  : metrics.requiredSemesterAverage > 5
                    ? `A ${gpaState.targetCgpa.toFixed(1)} CGPA would need ${metrics.requiredSemesterAverage.toFixed(2)} this semester, which is above 5.00. Try a lower target or add units.`
                    : `To reach ${gpaState.targetCgpa.toFixed(1)} you need an average of ${Math.max(0, metrics.requiredSemesterAverage).toFixed(2)} across this semester’s ${metrics.semesterUnits} units.`}
              </p>
            </div>
          </div>
        </section>
      </fieldset>

      <p className="gpa-footnote">Sample figures only. Always confirm results on the university portal.</p>
      <p className="gpa-sync" role="status">{syncLabel}</p>
    </div>
  );
};

export const GpaCalculatorScreen: React.FC<GpaCalculatorScreenProps> = (props) => (
  <GpaCalculatorBody key={props.userId} {...props} />
);
