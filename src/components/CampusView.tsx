import React, { useState } from 'react';
import { MomentsStrip } from './MomentsStrip';
import { GlassSegmented } from './ui/Glass';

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
 *
 * The switcher is the shared segmented control, so the same gliding highlight
 * students learn in Chats and the feed appears here too.
 */
export const CampusView: React.FC<CampusViewProps> = ({
  currentUserId,
  feed,
  directory,
}) => {
  const [section, setSection] = useState<'feed' | 'directory'>('feed');

  return (
    <div className="space-y-4 bg-transparent">
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-display text-[28px] font-extrabold leading-tight tracking-tight text-ink">
          Campus
        </h1>
        <GlassSegmented
          label="Campus sections"
          items={[
            { key: 'feed', label: 'Feed' },
            { key: 'directory', label: 'Directory' },
          ]}
          value={section}
          onChange={(next) => setSection(next as 'feed' | 'directory')}
        />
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
