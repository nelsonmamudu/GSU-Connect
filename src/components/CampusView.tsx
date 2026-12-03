import React from 'react';
import { ArrowUpRight, BookOpen, Megaphone } from 'lucide-react';
import { MomentsStrip } from './MomentsStrip';

interface CampusViewProps {
  currentUserId: string;
  /** Privacy-filtered PeopleView. Campus is where the directory lives. */
  directory?: React.ReactNode;
  /** Opens the notice board, which is a Campus section now rather than a tab. */
  onOpenNotices: () => void;
  /** Opens timetables and materials, previously its own tab. */
  onOpenAcademics: () => void;
}

/**
 * Campus is the hub for everything that is not a conversation or the feed.
 * Notice Board and Academics used to be tabs of their own; their doors live here
 * now, so the bottom bar holds four destinations plus the create action.
 *
 * Gist is not here: it is the Campus segment of the feed, and it has exactly one
 * entry point, the feed itself. This screen is doors, Moments and the directory.
 */
export const CampusView: React.FC<CampusViewProps> = ({
  currentUserId,
  directory,
  onOpenNotices,
  onOpenAcademics,
}) => {
  const doors = [
    {
      key: 'notices',
      label: 'Notice Board',
      hint: 'Official notices, scoped to you',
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
      tile: 'bg-info-bg text-info',
      onClick: onOpenAcademics,
    },
  ];

  return (
    <div className="space-y-4 bg-transparent">
      <div className="min-w-0">
        <h1 className="type-page-title">
          Campus
        </h1>
        <p className="text-[12.5px] font-medium text-ink-muted">
          Notices, academics and the directory
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:max-w-lg lg:max-w-none lg:grid-cols-2">
        {doors.map((door) => {
          const Icon = door.icon;
          return (
            <button
              key={door.key}
              type="button"
              onClick={door.onClick}
              className="group flex items-center gap-3 rounded-2xl border border-line bg-surface p-3.5 text-left shadow-resting transition-colors hover:border-line-strong hover:bg-sunken/40 active:scale-[0.99] cursor-pointer"
            >
              <span
                className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${door.tile}`}
              >
                <Icon className="h-[19px] w-[19px]" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5">
                  <span className="truncate text-[14.5px] font-bold leading-tight text-ink">
                    {door.label}
                  </span>
                  <span className="shrink-0 rounded bg-sunken px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-[0.05em] text-ink-muted">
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

      <MomentsStrip currentUserId={currentUserId} />

      {directory && <div className="space-y-3">{directory}</div>}
    </div>
  );
};
