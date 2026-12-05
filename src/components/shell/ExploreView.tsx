import React, { useState } from 'react';
import { Bike, Clock3, ShieldCheck, ShoppingBag } from 'lucide-react';
import { LAUNCH_SCOPE } from '../../config/launchScope';
import type { AppUser, ChatThread } from '../../types';
import { GlassSegmented } from '../ui/Glass';
import { PeopleView } from '../PeopleView';
import { haptic } from '../../lib/haptics';

type ExploreSegment = 'people' | 'market' | 'rides';

interface ExploreViewProps {
  currentUser: AppUser;
  approvedUsers: AppUser[];
  chats: ChatThread[];
  nowMs: number;
  onlineUserIds: Set<string>;
  hasMore: boolean;
  loadingMore: boolean;
  onLoadMore: () => void;
  onStartDm: (chatId: string) => void;
  /** Header capsule Filters control (Final §4.2). */
  filtersOpen?: boolean;
  onFiltersOpenChange?: (open: boolean) => void;
  onActiveFiltersChange?: (active: boolean) => void;
}

const SEGMENTS: Array<{ key: ExploreSegment; label: string }> = [
  { key: 'people', label: 'People' },
  { key: 'market', label: 'Market' },
  { key: 'rides', label: 'Rides' },
];

/**
 * Explore (Blueprint §10): People & Study buddies are live. Market and Rides &
 * errands stay visible so students can see what is on the roadmap, and are
 * clearly marked "Coming soon" while LAUNCH_SCOPE keeps them off. When a flag
 * is off, no marketplace or rides data is fetched and no live view is mounted.
 */
export const ExploreView: React.FC<ExploreViewProps> = (props) => {
  const [segment, setSegment] = useState<ExploreSegment>('people');
  const isMarket = segment === 'market';
  const comingSoon =
    (isMarket && !LAUNCH_SCOPE.marketplace) ||
    (segment === 'rides' && !LAUNCH_SCOPE.ridesErrands);

  return (
    <div className="space-y-4">
      <GlassSegmented
        label="Explore sections"
        items={SEGMENTS}
        value={segment}
        onChange={(next) => {
          haptic('selection');
          setSegment(next);
        }}
      />

      {segment === 'people' && <PeopleView {...props} initialSegment="all" />}

      {segment !== 'people' && (
        <div className="rounded-card border border-line bg-surface p-6 text-center shadow-card">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-brand-soft text-brand-ink">
            {isMarket ? (
              <ShoppingBag className="h-6 w-6" aria-hidden="true" />
            ) : (
              <Bike className="h-6 w-6" aria-hidden="true" />
            )}
          </span>
          {comingSoon && (
            <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-gold-soft px-3 py-1 text-[12px] font-bold uppercase tracking-[0.06em] text-gold-ink">
              <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
              Coming soon
            </span>
          )}
          <h2 className="mt-3 font-display text-[22px] font-extrabold tracking-[-0.02em] text-ink">
            {isMarket ? 'Campus Market' : 'Rides & errands'}
          </h2>
          <p className="mx-auto mt-2 max-w-[36ch] text-[15px] leading-relaxed text-ink-2">
            {isMarket
              ? 'Buy, sell and swap with verified GSU students.'
              : 'Split a ride into town or ask a coursemate for a quick errand.'}
          </p>
          {comingSoon && (
            <p className="mx-auto mt-3 max-w-[40ch] text-[13px] leading-relaxed text-ink-3">
              {isMarket
                ? 'Campus Market is not open in this release yet, so there are no in-app listings or sellers here right now.'
                : 'Ride splits and campus errands open in a later update. Nothing posted here is live yet.'}
            </p>
          )}
          <div className="mx-auto mt-5 max-w-[38ch] rounded-[20px] bg-sunken px-4 py-3 text-left">
            <p className="flex items-center gap-1.5 text-[13px] font-semibold text-ink">
              <ShieldCheck className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
              {comingSoon
                ? isMarket
                  ? 'When Market opens: meet on campus. Pay after you inspect.'
                  : 'When Rides opens: agree the fare before you leave.'
                : 'Meet on campus. Pay after you inspect.'}
            </p>
            {comingSoon && (
              <p className="mt-1 text-[12px] leading-snug text-ink-3">
                Until then, treat any request for upfront payment as unverified.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
