import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Calculator, ChevronRight, Timer, Users } from 'lucide-react';
import { AppUser, formatCompactLevelLabel } from '../types';
import { GlassSegmented } from './ui/Glass';
import { haptic } from '../lib/haptics';

export type AcademicsSection = 'timetable' | 'materials' | 'gpa' | 'partners';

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
  /** Opens the 25:00 Focus Room Pomodoro overlay. */
  onOpenFocusRoom?: () => void;
  /** Shell deep-link into a section (e.g. Campus toolkit or Create → Share a file). */
  sectionRequest?: { section: AcademicsSection; nonce: number } | null;
}

type PrimarySection = 'timetable' | 'materials';

/**
 * Academics: Timetable and Materials as the primary segmented switcher, with
 * GPA calculator and Study partners as direct tool shortcuts. The v2 shell
 * already owns the "Academics" large title and back step.
 */
export const AcademicsView: React.FC<AcademicsViewProps> = ({
  currentUser,
  resourceCount,
  upcomingCount,
  gpa,
  studyPartners,
  repository,
  timetable,
  onOpenFocusRoom,
  sectionRequest = null,
}) => {
  const initialRequest = sectionRequest?.section;
  const [section, setSection] = useState<PrimarySection>(
    initialRequest === 'timetable' ? 'timetable' : 'materials',
  );
  const [gpaOpen, setGpaOpen] = useState(initialRequest === 'gpa');
  const [partnersOpen, setPartnersOpen] = useState(initialRequest === 'partners');
  const lastRequestNonceRef = useRef(0);

  const applySection = (next: AcademicsSection) => {
    haptic('selection');
    if (next === 'timetable') {
      setSection('timetable');
      setGpaOpen(false);
      setPartnersOpen(false);
      return;
    }
    setSection('materials');
    setGpaOpen(next === 'gpa');
    setPartnersOpen(next === 'partners');
  };

  useEffect(() => {
    if (!sectionRequest || sectionRequest.nonce === lastRequestNonceRef.current) return;
    lastRequestNonceRef.current = sectionRequest.nonce;
    const next = sectionRequest.section;
    if (next === 'timetable') {
      setSection('timetable');
      setGpaOpen(false);
      setPartnersOpen(false);
    } else {
      setSection('materials');
      setGpaOpen(next === 'gpa');
      setPartnersOpen(next === 'partners');
    }
  }, [sectionRequest]);

  const levelLabel =
    formatCompactLevelLabel(currentUser.level || '', currentUser.is_alumni) || 'Your level';
  const toolOpen = gpaOpen || partnersOpen;

  return (
    <div className="space-y-4 bg-transparent">
      <div className="flex items-center justify-between gap-2 px-1 text-[13px] font-semibold text-ink-2">
        <span className="truncate">{currentUser.department || 'Your department'}</span>
        <span className="shrink-0 rounded-full bg-sunken px-2.5 py-1 text-[12px] text-ink-2">
          {levelLabel}
        </span>
      </div>

      <GlassSegmented
        label="Academics sections"
        items={[
          { key: 'timetable', label: 'Timetable', count: upcomingCount },
          { key: 'materials', label: 'Materials', count: resourceCount },
        ]}
        value={section}
        onChange={applySection}
      />

      {!toolOpen && (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2" aria-label="Academic tools">
          <button
            type="button"
            onClick={() => applySection('gpa')}
            className="gx-press flex min-h-[68px] items-center gap-3 rounded-[24px] border border-line/70 bg-surface p-3 text-left shadow-card"
          >
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[16px] bg-pink-soft text-ink">
              <Calculator className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-bold text-ink">GPA calculator</span>
              <span className="block text-[13px] text-ink-2">GSU 5.0 scale · plan your CGPA</span>
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-ink-3" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => applySection('partners')}
            className="gx-press flex min-h-[68px] items-center gap-3 rounded-[24px] border border-line/70 bg-surface p-3 text-left shadow-card"
          >
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[16px] bg-coral-soft text-coral-ink">
              <Users className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-bold text-ink">Study partners</span>
              <span className="block text-[13px] text-ink-2">Coursemates revising the same courses</span>
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-ink-3" aria-hidden="true" />
          </button>

          {onOpenFocusRoom && (
            <button
              type="button"
              onClick={() => {
                haptic('medium');
                onOpenFocusRoom();
              }}
              className="gx-press flex min-h-[68px] items-center gap-3 rounded-[24px] border border-white/15 bg-[linear-gradient(135deg,var(--brand-deep),#071f17)] p-3 text-left text-white shadow-card sm:col-span-2"
            >
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[16px] bg-white/15 text-[var(--tint-2)]">
                <Timer className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-bold">Focus room</span>
                <span className="block text-[13px] text-white/70">
                  25:00 Pomodoro · finished blocks count toward your streak
                </span>
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-white/60" aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      {partnersOpen && (
        <div>
          <button
            type="button"
            onClick={() => applySection('materials')}
            className="gx-press inline-flex min-h-[44px] items-center gap-2 rounded-full border border-line bg-surface px-4 text-[14px] font-semibold text-ink"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Materials
          </button>
        </div>
      )}

      {gpaOpen && <div>{gpa(() => applySection('materials'))}</div>}
      {partnersOpen && <div>{studyPartners}</div>}
      {!toolOpen && (section === 'timetable' ? timetable : repository)}
    </div>
  );
};
