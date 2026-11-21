import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CalendarDays,
  Calculator,
  GraduationCap,
  Library,
  Plus,
  Users,
  X,
} from 'lucide-react';
import { updateOwnStudyProfile } from '../services/supabaseService';
import { AppUser, formatCompactLevelLabel } from '../types';

type AcademicsSection = 'overview' | 'courses' | 'gpa' | 'partners' | 'resources' | 'timetable';

interface AcademicsViewProps {
  currentUser: AppUser;
  resourceCount: number;
  upcomingCount: number;
  /** Pre-built sections so this tab shows real content instead of link tiles. */
  gpa: (onBack: () => void) => React.ReactNode;
  studyPartners: React.ReactNode;
  repository: React.ReactNode;
  timetable: React.ReactNode;
  onProfileUpdated?: () => void;
}

const SECTIONS: { id: AcademicsSection; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'courses', label: 'My courses' },
  { id: 'gpa', label: 'GPA' },
  { id: 'partners', label: 'Study partners' },
  { id: 'resources', label: 'Past questions' },
  { id: 'timetable', label: 'Timetable' },
];

export const AcademicsView: React.FC<AcademicsViewProps> = ({
  currentUser,
  resourceCount,
  upcomingCount,
  gpa,
  studyPartners,
  repository,
  timetable,
  onProfileUpdated,
}) => {
  const [section, setSection] = useState<AcademicsSection>('overview');
  const [courses, setCourses] = useState<string[]>(currentUser.studyCourses || []);
  const [spot, setSpot] = useState(currentUser.studySpot || '');
  const [newCourse, setNewCourse] = useState('');
  const [saving, setSaving] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setCourses(currentUser.studyCourses || []);
    setSpot(currentUser.studySpot || '');
  }, [currentUser.studyCourses, currentUser.studySpot]);

  const levelLabel = useMemo(
    () => formatCompactLevelLabel(currentUser.level || '', currentUser.is_alumni) || 'Your level',
    [currentUser.level, currentUser.is_alumni]
  );

  const addCourse = () => {
    const clean = newCourse.trim().toUpperCase().replace(/\s+/g, ' ');
    if (clean.length < 2 || courses.includes(clean) || courses.length >= 8) return;
    setCourses((prev) => [...prev, clean]);
    setNewCourse('');
  };

  const saveCourses = async () => {
    if (saving) return;
    setSaving(true);
    setError(null);
    try {
      await updateOwnStudyProfile(currentUser.uid, courses, spot);
      setNote('Saved.');
      window.setTimeout(() => setNote(null), 3000);
      onProfileUpdated?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save your courses.');
    } finally {
      setSaving(false);
    }
  };

  const courseChips = (
    <div className="flex flex-wrap gap-1.5">
      {courses.length === 0 && <span className="text-xs text-ink-muted">No courses added yet.</span>}
      {courses.map((course) => (
        <span
          key={course}
          className="inline-flex items-center gap-1 rounded-xl bg-brand-subtle px-2.5 py-1.5 text-[11px] font-bold text-brand"
        >
          {course}
          <button
            type="button"
            onClick={() => setCourses((prev) => prev.filter((c) => c !== course))}
            aria-label={`Remove ${course}`}
          >
            <X className="w-3 h-3" />
          </button>
        </span>
      ))}
    </div>
  );

  return (
    <div className="space-y-4">
      <header className="bg-surface rounded-3xl border border-line/80 dark:border-line p-4 sm:p-5">
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-brand/70">Academics</p>
        <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-ink">
          {currentUser.department || 'Your department'} · {levelLabel}
        </h1>
        <p className="mt-1 text-xs text-ink-muted">
          Courses, GPA, study partners, past questions and your timetable — all in one place.
        </p>
        <div className="mt-3">
          <div
            role="tablist"
            aria-label="Academics sections"
            className="flex flex-wrap gap-1.5"
          >
            {SECTIONS.map((item) => (
              <button
                key={item.id}
                role="tab"
                aria-selected={section === item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`min-h-[36px] shrink-0 rounded-xl px-3 text-xs font-semibold transition-colors ${
                  section === item.id
                    ? 'bg-brand text-on-brand'
                    : 'bg-sunken text-ink-body hover:text-ink dark:bg-sunken/70'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      {section === 'overview' && (
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            <div className="rounded-2xl border border-line/80 bg-surface p-3 sm:p-4">
              <BookOpen className="w-4 h-4 text-brand" />
              <p className="mt-2 font-display text-xl sm:text-2xl font-bold text-ink">{courses.length}</p>
              <p className="text-[11px] sm:text-xs text-ink-muted leading-snug">Your saved courses</p>
            </div>
            <div className="rounded-2xl border border-line/80 bg-surface p-3 sm:p-4">
              <Library className="w-4 h-4 text-brand" />
              <p className="mt-2 font-display text-xl sm:text-2xl font-bold text-ink">{resourceCount}</p>
              <p className="text-[11px] sm:text-xs text-ink-muted leading-snug">Past questions and notes</p>
            </div>
            <div className="rounded-2xl border border-line/80 bg-surface p-3 sm:p-4">
              <CalendarDays className="w-4 h-4 text-brand" />
              <p className="mt-2 font-display text-xl sm:text-2xl font-bold text-ink">{upcomingCount}</p>
              <p className="text-[11px] sm:text-xs text-ink-muted leading-snug">Classes and deadlines ahead</p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setSection('gpa')}
              className="rounded-2xl border border-line/80 bg-surface p-4 text-left hover:border-success-line"
            >
              <Calculator className="w-4 h-4 text-brand" />
              <p className="mt-2 text-sm font-bold text-ink">GPA calculator</p>
              <p className="text-xs text-ink-muted">Work out your semester GPA and CGPA target.</p>
            </button>
            <button
              type="button"
              onClick={() => setSection('partners')}
              className="rounded-2xl border border-line/80 bg-surface p-4 text-left hover:border-success-line"
            >
              <Users className="w-4 h-4 text-brand" />
              <p className="mt-2 text-sm font-bold text-ink">Find a study partner</p>
              <p className="text-xs text-ink-muted">Match with classmates taking the same courses.</p>
            </button>
          </div>

          <div className="rounded-2xl border border-line/80 bg-surface p-4 space-y-2">
            <p className="text-sm font-bold text-ink">Your courses</p>
            {courseChips}
            <button
              type="button"
              onClick={() => setSection('courses')}
              className="text-xs font-semibold text-brand"
            >
              Edit courses
            </button>
          </div>
        </div>
      )}

      {section === 'courses' && (
        <div className="rounded-3xl border border-line/80 bg-surface p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-ink">My courses</h2>
              <p className="text-xs text-ink-muted">Add up to 8 course codes so study partners can find you.</p>
            </div>
            <GraduationCap className="w-5 h-5 text-brand" />
          </div>
          {courseChips}
          <div className="flex gap-2">
            <input
              value={newCourse}
              onChange={(e) => setNewCourse(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addCourse();
                }
              }}
              maxLength={20}
              placeholder="e.g. CSC 201"
              className="min-h-[42px] flex-1 rounded-xl border border-line bg-sunken px-3 text-sm text-ink"
            />
            <button
              type="button"
              onClick={addCourse}
              className="min-h-[42px] px-3 rounded-xl bg-brand text-on-brand text-xs font-semibold inline-flex items-center gap-1"
            >
              <Plus className="w-4 h-4" /> Add
            </button>
          </div>
          <div>
            <label className="block text-xs font-semibold text-ink-soft mb-1">
              Usual study spot (optional)
            </label>
            <input
              value={spot}
              onChange={(e) => setSpot(e.target.value)}
              maxLength={80}
              placeholder="e.g. Library, 2nd floor"
              className="w-full min-h-[42px] rounded-xl border border-line bg-sunken px-3 text-sm text-ink"
            />
          </div>
          {note && <p className="text-xs font-semibold text-brand">{note}</p>}
          {error && <p className="text-xs text-danger">{error}</p>}
          <button
            type="button"
            disabled={saving}
            onClick={saveCourses}
            className="min-h-[42px] px-4 rounded-xl bg-brand text-on-brand text-xs font-semibold disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save courses'}
          </button>
        </div>
      )}

      {section === 'gpa' && gpa(() => setSection('overview'))}
      {section === 'partners' && studyPartners}
      {section === 'resources' && repository}
      {section === 'timetable' && timetable}
    </div>
  );
};
