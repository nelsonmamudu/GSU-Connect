import React, { useState } from 'react';
import { Calculator, CalendarDays, Library, Users } from 'lucide-react';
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

  const tiles: {
    key: string;
    label: string;
    hint: string;
    icon: React.ComponentType<{ className?: string }>;
    glow: string;
    bg: string;
    ink: string;
    active: boolean;
    onClick: () => void;
  }[] = [
    {
      key: 'timetable',
      label: 'Timetable',
      hint: upcomingCount > 0 ? `${upcomingCount} coming up` : 'Your week',
      icon: CalendarDays,
      glow: 'rgba(79,140,255,0.28)',
      bg: 'rgba(79,140,255,0.16)',
      ink: '#4f8cff',
      active: section === 'timetable' && !gpaOpen && !partnersOpen,
      onClick: () => {
        setSection('timetable');
        setGpaOpen(false);
        setPartnersOpen(false);
      },
    },
    {
      key: 'materials',
      label: 'Past questions',
      hint: `${resourceCount} materials`,
      icon: Library,
      glow: 'rgba(255,138,92,0.28)',
      bg: 'rgba(255,138,92,0.16)',
      ink: '#ff8a5c',
      active: section === 'materials' && !gpaOpen && !partnersOpen,
      onClick: () => {
        setSection('materials');
        setGpaOpen(false);
        setPartnersOpen(false);
      },
    },
    {
      key: 'gpa',
      label: 'GPA calculator',
      hint: 'Plan your CGPA',
      icon: Calculator,
      glow: 'rgba(176,107,255,0.28)',
      bg: 'rgba(176,107,255,0.16)',
      ink: '#b06bff',
      active: gpaOpen,
      onClick: () => {
        setSection('materials');
        setGpaOpen((v) => !v);
        setPartnersOpen(false);
      },
    },
    {
      key: 'partners',
      label: 'Study partners',
      hint: 'Find your people',
      icon: Users,
      glow: 'rgba(52,211,127,0.28)',
      bg: 'rgba(52,211,127,0.16)',
      ink: '#1fb36b',
      active: partnersOpen,
      onClick: () => {
        setSection('materials');
        setPartnersOpen((v) => !v);
        setGpaOpen(false);
      },
    },
  ];

  return (
    <div className="space-y-4 bg-transparent">
      <div className="min-w-0 px-1">
        <h1 className="font-display text-[28px] font-extrabold leading-tight tracking-tight text-ink">
          {currentUser.department || 'Your department'}
        </h1>
        <p className="text-[13px] text-ink-muted">{levelLabel}</p>
      </div>

      <div className="neo-stagger grid grid-cols-2 gap-3" role="tablist" aria-label="Academic tools">
        {tiles.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={t.active}
              onClick={t.onClick}
              className={`neo-tile ${t.active ? 'ring-2 ring-ink/70' : ''}`}
              style={
                {
                  '--tile-glow': t.glow,
                  '--tile-bg': t.bg,
                  '--tile-ink': t.ink,
                } as React.CSSProperties
              }
            >
              <span className="neo-tile-icon">
                <Icon className="h-[19px] w-[19px]" />
              </span>
              <span className="relative z-[1]">
                <span className="block text-[15px] font-bold leading-tight text-ink">{t.label}</span>
                <span className="block text-[12.5px] text-ink-muted">{t.hint}</span>
              </span>
            </button>
          );
        })}
      </div>

      {gpaOpen && <div>{gpa(() => setGpaOpen(false))}</div>}
      {partnersOpen && <div>{studyPartners}</div>}
      {!gpaOpen && !partnersOpen && (section === 'timetable' ? timetable : repository)}
    </div>
  );
};
