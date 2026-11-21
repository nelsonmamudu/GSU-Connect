import React, { useState } from 'react';
import { Clapperboard, Compass, Megaphone, MessageCircle, Users } from 'lucide-react';
import { MomentsStrip } from './MomentsStrip';

type CampusSection = 'feed' | 'notices' | 'moments' | 'partners';

interface CampusViewProps {
  currentUserId: string;
  noticeCount: number;
  feed: React.ReactNode;
  notices: React.ReactNode;
  studyPartners: React.ReactNode;
}

export const CampusView: React.FC<CampusViewProps> = ({
  currentUserId,
  noticeCount,
  feed,
  notices,
  studyPartners,
}) => {
  const [section, setSection] = useState<CampusSection>('feed');

  const tabs: { id: CampusSection; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }[] = [
    { id: 'feed', label: 'Feed', icon: MessageCircle },
    { id: 'notices', label: 'Notices', icon: Megaphone, badge: noticeCount },
    { id: 'moments', label: 'Moments', icon: Clapperboard },
    { id: 'partners', label: 'Study partners', icon: Users },
  ];

  return (
    <div className="space-y-4">
      <header className="bg-surface rounded-3xl border border-line/80 dark:border-line p-4 sm:p-5">
        <div className="flex items-center gap-2">
          <Compass className="w-5 h-5 text-brand" />
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink">Campus</h1>
        </div>
        <p className="mt-1 text-xs text-ink-muted">
          The feed, notices, moments and the people around you — everything outside the classroom.
        </p>
        <div role="tablist" aria-label="Campus sections" className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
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
                className={`min-h-[38px] shrink-0 rounded-xl px-3 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                  active ? 'bg-brand text-on-brand' : 'bg-sunken text-ink-body dark:bg-sunken/70'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
                {tab.badge ? (
                  <span className={`min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold ${active ? 'bg-white/25' : 'bg-brand text-on-brand'}`}>
                    {tab.badge > 99 ? '99+' : tab.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </header>

      {section === 'feed' && feed}
      {section === 'notices' && notices}
      {section === 'moments' && (
        <div className="space-y-3">
          <MomentsStrip currentUserId={currentUserId} />
        </div>
      )}
      {section === 'partners' && studyPartners}
    </div>
  );
};
