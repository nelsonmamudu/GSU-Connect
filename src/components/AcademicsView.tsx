import React, { useState } from 'react';
import { BookOpen, CalendarDays, Library } from 'lucide-react';
import { AppUser, formatCompactLevelLabel } from '../types';

type AcademicsSection = 'timetable' | 'materials';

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

/**
 * Academics has exactly two top-level sections: the editable timetable and the
 * shared materials repository. GPA and study partners stay as shortcuts inside
 * Materials so the primary switcher remains simple.
 */
export const AcademicsView: React.FC<AcademicsViewProps> = ({
  currentUser,
  resourceCount,
  upcomingCount,
  gpa,
  studyPartners,
  repository,
  timetable,
}) => {
  const [section, setSection] = useState<AcademicsSection>('timetable');
  const [gpaOpen, setGpaOpen] = useState(false);
  const [partnersOpen, setPartnersOpen] = useState(false);
  const levelLabel =
    formatCompactLevelLabel(currentUser.level || '', currentUser.is_alumni) || 'Your level';

  return (
    <div className="space-y-4 bg-transparent">
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
            {currentUser.department || 'Your department'}
          </h1>
          <p className="text-[13px] text-ink-muted">
            {levelLabel} · {resourceCount} materials · {upcomingCount} coming up
          </p>
        </div>
        <div
          role="tablist"
          aria-label="Academics sections"
          className="flex max-w-full gap-1 rounded-full border border-line/80 bg-surface/70 p-1"
        >
          {([
            { id: 'timetable', label: 'Timetable', icon: CalendarDays },
            { id: 'materials', label: 'Materials & Past Questions', icon: Library },
          ] as const).map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setSection(item.id)}
                className={`flex min-h-[40px] shrink-0 items-center gap-2 rounded-full px-3.5 text-[13px] font-semibold transition-colors cursor-pointer ${
                  active ? 'bg-brand-subtle text-brand' : 'text-ink-muted hover:text-ink'
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {section === 'timetable' ? (
        timetable
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setGpaOpen((v) => !v);
                setPartnersOpen(false);
              }}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-line px-3 text-[13px] font-semibold text-ink-soft hover:bg-sunken cursor-pointer"
            >
              <BookOpen className="h-4 w-4 text-brand" /> GPA calculator
            </button>
            <button
              type="button"
              onClick={() => {
                setPartnersOpen((v) => !v);
                setGpaOpen(false);
              }}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-line px-3 text-[13px] font-semibold text-ink-soft hover:bg-sunken cursor-pointer"
            >
              Study partners
            </button>
          </div>
          {gpaOpen && <div>{gpa(() => setGpaOpen(false))}</div>}
          {partnersOpen && <div>{studyPartners}</div>}
          {repository}
        </div>
      )}
    </div>
  );
};
