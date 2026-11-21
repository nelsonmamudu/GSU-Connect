import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Clapperboard, MessageCircle } from 'lucide-react';
import { MomentsStrip } from './MomentsStrip';

type CampusSection = 'feed' | 'moments';

interface CampusViewProps {
  currentUserId: string;
  feed: React.ReactNode;
}

/**
 * Campus is the student side of the app: the feed and moments.
 *
 * Student updates used to live here as a third tab, but a status update and a
 * moment are the same idea in two containers — a short-lived post from someone
 * on campus. Moments is the home for that now, so Campus has two sections and
 * the segmented control stays honest about it.
 */
export const CampusView: React.FC<CampusViewProps> = ({ currentUserId, feed }) => {
  const [section, setSection] = useState<CampusSection>('feed');

  const tabs: {
    id: CampusSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'feed', label: 'Campus feed', icon: MessageCircle },
    { id: 'moments', label: 'Moments', icon: Clapperboard },
  ];

  return (
    <div className="space-y-4">
      <div
        role="tablist"
        aria-label="Campus sections"
        className="glass-card inline-flex max-w-full self-start gap-1 rounded-full p-1"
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
              className={`relative inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full px-4 text-[13px] font-semibold transition-colors cursor-pointer ${
                active ? 'text-ink' : 'text-ink-muted hover:text-ink'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="campus-segment"
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full bg-surface/90 shadow-resting"
                  transition={{ type: 'spring', bounce: 0, duration: 0.32 }}
                />
              )}
              <span className="relative z-10 inline-flex items-center gap-1.5">
                <Icon className={`h-3.5 w-3.5 ${active ? 'text-brand' : ''}`} />
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>

      <div key={section} className="page-enter">
        {section === 'feed' && feed}
        {section === 'moments' && <MomentsStrip currentUserId={currentUserId} />}
      </div>
    </div>
  );
};
