import React from 'react';
import { ArrowUpRight, BookOpen, Megaphone } from 'lucide-react';
import { GlassSheet } from './ui/Glass';

interface CampusSheetProps {
  open: boolean;
  onClose: () => void;
  onOpenNotices: () => void;
  onOpenAcademics: () => void;
}

/**
 * The Campus hub, as a sheet.
 *
 * Campus was a dock destination holding two doors. The Today strip on Home now
 * answers the daily academic question, so the hub's remaining job is to be one
 * tap away when a student wants the full timetable or the notice board — which
 * is a sheet's job, not a tab's.
 *
 * The content is unchanged: same two doors, same destinations.
 */
export const CampusSheet: React.FC<CampusSheetProps> = ({
  open,
  onClose,
  onOpenNotices,
  onOpenAcademics,
}) => {
  const doors = [
    {
      key: 'notices',
      label: 'Notice Board',
      hint: 'Campus notices, scoped to you',
      meta: 'Institutional',
      icon: Megaphone,
      tile: 'bg-brand-subtle text-brand',
      onClick: onOpenNotices,
    },
    {
      key: 'academics',
      label: 'Academics',
      hint: 'Timetable, past questions, GPA',
      meta: 'Your courses',
      icon: BookOpen,
      tile: 'bg-sky-subtle text-sky',
      onClick: onOpenAcademics,
    },
  ];

  return (
    <GlassSheet
      open={open}
      onClose={onClose}
      title="Campus"
      subtitle="Notices, academics and your courses"
    >
      <div className="space-y-2.5 pb-3">
        {doors.map((door) => {
          const Icon = door.icon;
          return (
            <button
              key={door.key}
              type="button"
              onClick={() => {
                onClose();
                door.onClick();
              }}
              className="group flex w-full items-center gap-3 rounded-[18px] border border-line bg-surface p-3.5 text-left transition-colors hover:border-line-strong hover:bg-sunken/50 active:scale-[0.995] cursor-pointer"
            >
              <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-[14px] ${door.tile}`}>
                <Icon className="h-[19px] w-[19px]" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5">
                  <span className="truncate text-[14.5px] font-bold leading-tight text-ink">
                    {door.label}
                  </span>
                  <span className="shrink-0 rounded-full bg-sunken px-2 py-0.5 text-[9.5px] font-extrabold uppercase tracking-[0.05em] text-ink-muted">
                    {door.meta}
                  </span>
                </span>
                <span className="mt-1 block truncate text-[12px] leading-snug text-ink-muted">
                  {door.hint}
                </span>
              </span>
              <ArrowUpRight
                className="h-4 w-4 shrink-0 text-ink-muted transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-brand"
                aria-hidden="true"
              />
            </button>
          );
        })}
      </div>
    </GlassSheet>
  );
};
