import React, { useState } from 'react';
import { Clapperboard, MessageCircle, Radio } from 'lucide-react';
import { MomentsStrip } from './MomentsStrip';

type CampusSection = 'feed' | 'updates' | 'moments';

interface CampusViewProps {
  currentUserId: string;
  feed: React.ReactNode;
  updates: React.ReactNode;
}

/**
 * Campus is the student side of the app: the feed, student updates and moments.
 * Notices moved to their own tab, so this screen has no header of its own — the
 * page header already says Campus, and the tab strip is the first thing to use.
 */
export const CampusView: React.FC<CampusViewProps> = ({ currentUserId, feed, updates }) => {
  const [section, setSection] = useState<CampusSection>('feed');

  const tabs: {
    id: CampusSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'feed', label: 'Feed', icon: MessageCircle },
    { id: 'updates', label: 'Student updates', icon: Radio },
    { id: 'moments', label: 'Moments', icon: Clapperboard },
  ];

  return (
    <div className="space-y-4">
      <div
        role="tablist"
        aria-label="Campus sections"
        className="inline-flex max-w-full self-start overflow-x-auto rounded-lg border border-line bg-sunken p-0.5"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = section === tab.id;
          return (
            <button
              key={tab.id}
              role="tab"
              aria-selected={active}
              type="button"
              onClick={() => setSection(tab.id)}
              className={`min-h-[40px] shrink-0 rounded-md px-3 text-[13px] font-semibold transition-colors cursor-pointer ${
                active ? 'bg-surface text-ink' : 'text-ink-muted hover:text-ink'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>

      {section === 'feed' && feed}
      {section === 'updates' && updates}
      {section === 'moments' && <MomentsStrip currentUserId={currentUserId} />}
    </div>
  );
};
