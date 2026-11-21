import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, CalendarDays, ChevronRight, Library, Plus, X } from 'lucide-react';
import { updateOwnStudyProfile } from '../services/supabaseService';
import { AppUser, formatCompactLevelLabel } from '../types';
import { hintClass, inputClass, inputTone, labelClass } from './ui/styles';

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
  { id: 'courses', label: 'Courses' },
  { id: 'gpa', label: 'GPA' },
  { id: 'partners', label: 'Partners' },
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
      {courses.length === 0 && (
        <span className="text-[13px] text-ink-muted">No courses saved yet.</span>
      )}
      {courses.map((course) => (
        <span
          key={course}
          className="inline-flex items-center gap-1 rounded border border-line bg-sunken px-2 py-1 font-mono text-[12px] font-semibold text-ink-soft"
        >
          {course}
          <button
            type="button"
            onClick={() => setCourses((prev) => prev.filter((c) => c !== course))}
            aria-label={`Remove ${course}`}
            className="inline-flex h-5 w-5 items-center justify-center rounded text-ink-muted hover:text-danger"
          >
            <X className="h-3 w-3" />
          </button>
        </span>
      ))}
    </div>
  );

  const quickLinks: { id: AcademicsSection; title: string; detail: string }[] = [
    { id: 'gpa', title: 'GPA calculator', detail: 'Semester GPA and CGPA target' },
    { id: 'partners', title: 'Study partners', detail: 'Classmates on the same courses' },
    { id: 'resources', title: 'Past questions', detail: 'Shared notes and past papers' },
    { id: 'timetable', title: 'Timetable', detail: 'Classes, tests and deadlines' },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
            {currentUser.department || 'Your department'}
          </h1>
          <p className="text-[13px] text-ink-muted">
            {levelLabel} · {courses.length === 1 ? '1 course' : `${courses.length} courses`} saved
          </p>
        </div>
        <div
          role="tablist"
          aria-label="Academics sections"
          className="flex max-w-full overflow-x-auto no-scrollbar glass-field gap-1 rounded-full p-1"
        >
          {SECTIONS.map((item) => (
            <button
              key={item.id}
              role="tab"
              aria-selected={section === item.id}
              type="button"
              onClick={() => setSection(item.id)}
              className={`relative min-h-[40px] shrink-0 rounded-full px-3.5 text-[13px] font-semibold transition-colors cursor-pointer ${
                section === item.id ? 'text-ink' : 'text-ink-muted hover:text-ink'
              }`}
            >
              {section === item.id && (
                <span
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full bg-surface/85 shadow-resting"
                />
              )}
              <span className="relative z-10">{item.label}</span>
            </button>
          ))}
        </div>
      </div>

      {section === 'overview' && (
        <div className="overflow-hidden rounded-xl border border-line/80 glass-card">
          <div className="grid grid-cols-3 divide-x divide-line">
            {[
              { icon: BookOpen, value: courses.length, label: 'Courses saved' },
              { icon: Library, value: resourceCount, label: 'Past questions' },
              { icon: CalendarDays, value: upcomingCount, label: 'Coming up' },
            ].map((stat) => {
              const Icon = stat.icon;
              return (
                <div key={stat.label} className="p-4">
                  <Icon className="h-4 w-4 text-brand" />
                  <p className="mt-2 font-display text-xl font-bold tabular-nums text-ink">
                    {stat.value}
                  </p>
                  <p className="text-[12px] leading-snug text-ink-muted">{stat.label}</p>
                </div>
              );
            })}
          </div>

          <div className="grid divide-y divide-line border-t border-line sm:grid-cols-2 sm:divide-x sm:divide-y-0">
            {quickLinks.map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => setSection(link.id)}
                className="flex min-h-[60px] items-center justify-between gap-3 p-4 text-left transition-colors hover:bg-sunken cursor-pointer"
              >
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-ink">{link.title}</span>
                  <span className="block text-[12px] text-ink-muted">{link.detail}</span>
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-ink-muted" />
              </button>
            ))}
          </div>

          <div className="space-y-2 border-t border-line p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[13px] font-semibold text-ink-soft">Your courses</p>
              <button
                type="button"
                onClick={() => setSection('courses')}
                className="text-[13px] font-semibold text-brand hover:underline cursor-pointer"
              >
                Edit
              </button>
            </div>
            {courseChips}
          </div>
        </div>
      )}

      {section === 'courses' && (
        <div className="space-y-4 rounded-xl border border-line/80 glass-card p-4 sm:p-5">
          <div>
            <h2 className="text-sm font-semibold text-ink">My courses</h2>
            <p className={hintClass}>Up to 8 course codes. Study partners are matched on these.</p>
          </div>

          {courseChips}

          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="flex-1">
              <label htmlFor="acad-course" className={labelClass}>
                Add a course code
              </label>
              <input
                id="acad-course"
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
                className={`${inputClass} ${inputTone(false)}`}
              />
            </div>
            <button
              type="button"
              onClick={addCourse}
              disabled={courses.length >= 8}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 self-end rounded-lg border border-line px-4 text-[13px] font-semibold text-ink-soft hover:bg-sunken disabled:opacity-50 cursor-pointer"
            >
              <Plus className="h-4 w-4" /> Add course
            </button>
          </div>

          <div>
            <label htmlFor="acad-spot" className={labelClass}>
              Usual study spot (optional)
            </label>
            <input
              id="acad-spot"
              value={spot}
              onChange={(e) => setSpot(e.target.value)}
              maxLength={80}
              placeholder="e.g. Library, 2nd floor"
              className={`${inputClass} ${inputTone(false)}`}
            />
          </div>

          {note && <p className="text-[13px] font-semibold text-brand">{note}</p>}
          {error && <p className="text-[13px] font-medium text-danger">{error}</p>}

          <button
            type="button"
            disabled={saving}
            onClick={saveCourses}
            className="min-h-[44px] rounded-lg bg-brand px-4 text-sm font-semibold text-on-brand hover:bg-brand-strong disabled:opacity-60 cursor-pointer"
          >
            {saving ? 'Saving…' : 'Save courses'}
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
