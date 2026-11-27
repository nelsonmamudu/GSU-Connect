import React, { useState } from 'react';
import { Compass, Users } from 'lucide-react';
import { MomentsStrip } from './MomentsStrip';

interface CampusViewProps {
  currentUserId: string;
  feed: React.ReactNode;
  /** Privacy-filtered PeopleView, shown only in the Directory segment. */
  directory?: React.ReactNode;
}

/**
 * Campus is the student side of the app. A single switcher separates the social
 * feed (moments + campus gist) from the directory, so ID-bearing profile rows
 * are never mixed into the feed surface.
 */
export const CampusView: React.FC<CampusViewProps> = ({
  currentUserId,
  feed,
  directory,
}) => {
  const [section, setSection] = useState<'feed' | 'directory'>('feed');

  return (
    <div className="space-y-4 bg-transparent">
      <div
        role="tablist"
        aria-label="Campus sections"
        className="flex gap-1 rounded-full border border-line/80 bg-surface/70 p-1"
      >
        {([
          { id: 'feed', label: 'Feed', icon: Compass },
          { id: 'directory', label: 'Directory', icon: Users },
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
              className={`flex min-h-[40px] flex-1 items-center justify-center gap-2 rounded-full px-3 text-[13px] font-semibold transition-colors cursor-pointer ${
                active ? 'bg-brand-subtle text-brand' : 'text-ink-muted hover:text-ink'
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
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
