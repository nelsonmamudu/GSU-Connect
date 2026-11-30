import React, { useState } from 'react';
import { BookOpen, Megaphone } from 'lucide-react';
import { MomentsStrip } from './MomentsStrip';
import { GlassSegmented } from './ui/Glass';

interface CampusViewProps {
  currentUserId: string;
  /** Campus Gist, rendered in the Feed section. */
  feed: React.ReactNode;
  /** Privacy-filtered PeopleView, shown only in the Directory section. */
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
 * The doors are tiles, not a five-way switcher: a student should be able to see
 * what Campus contains before choosing. Gist and Directory stay as one switcher
 * because they are the two things you flip between on this screen.
 */
export const CampusView: React.FC<CampusViewProps> = ({
  currentUserId,
  feed,
  directory,
  onOpenNotices,
  onOpenAcademics,
}) => {
  const [section, setSection] = useState<'feed' | 'directory'>('feed');

  const doors = [
    {
      key: 'notices',
      label: 'Notice Board',
      hint: 'Official notices, scoped to you',
      icon: Megaphone,
      onClick: onOpenNotices,
    },
    {
      key: 'academics',
      label: 'Academics',
      hint: 'Timetable, past questions, GPA',
      icon: BookOpen,
      onClick: onOpenAcademics,
    },
  ];

  return (
    <div className="space-y-4 bg-transparent">
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="font-display text-[28px] font-extrabold leading-tight tracking-tight text-ink">
            Campus
          </h1>
          <p className="text-[12.5px] font-medium text-ink-muted">
            Notices, academics and the directory
          </p>
        </div>
        <GlassSegmented
          className="w-full sm:w-auto"
          label="Campus sections"
          items={[
            { key: 'feed', label: 'Gist' },
            ...(directory ? [{ key: 'directory' as const, label: 'Directory' }] : []),
          ]}
          value={section}
          onChange={(next) => setSection(next as 'feed' | 'directory')}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        {doors.map((door) => {
          const Icon = door.icon;
          return (
            <button
              key={door.key}
              type="button"
              onClick={door.onClick}
              className="neo-tile p-3.5 text-left"
            >
              <span className="neo-tile-icon">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="block">
                <span className="block text-[14.5px] font-bold text-ink">{door.label}</span>
                <span className="block text-[12.5px] leading-snug text-ink-muted">
                  {door.hint}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {section === 'feed' ? (
        <div className="space-y-4">
          <MomentsStrip currentUserId={currentUserId} />
          <div className="space-y-3">{feed}</div>
        </div>
      ) : (
        <div className="space-y-3">{directory}</div>
      )}
    </div>
  );
};
