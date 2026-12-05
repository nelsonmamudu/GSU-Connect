import React, { useState } from 'react';
import { Bike, ShieldCheck, ShoppingBag } from 'lucide-react';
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
}

/**
 * Explore (Blueprint §10): People & Study buddies live now; Market and Rides &
 * errands only appear when LAUNCH_SCOPE enables them, so this release never
 * links to an unshipped surface.
 */
export const ExploreView: React.FC<ExploreViewProps> = (props) => {
  const [segment, setSegment] = useState<ExploreSegment>('people');
  const showMarket = LAUNCH_SCOPE.marketplace;
  const showRides = LAUNCH_SCOPE.ridesErrands;
  const segments = [
    { key: 'people' as const, label: 'People' },
    ...(showMarket ? [{ key: 'market' as const, label: 'Market' }] : []),
    ...(showRides ? [{ key: 'rides' as const, label: 'Rides' }] : []),
  ];

  return (
    <div className="space-y-4">
      {segments.length > 1 && (
        <GlassSegmented
          label="Explore sections"
          items={segments}
          value={segment}
          onChange={(next) => {
            haptic('selection');
            setSegment(next);
          }}
        />
      )}

      {segment === 'people' && <PeopleView {...props} initialSegment="all" />}

      {segment !== 'people' && (
        <div className="rounded-card border border-line bg-surface p-6 text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-brand-soft text-brand-ink">
            {segment === 'market' ? (
              <ShoppingBag className="h-6 w-6" aria-hidden="true" />
            ) : (
              <Bike className="h-6 w-6" aria-hidden="true" />
            )}
          </span>
          <h2 className="mt-4 font-display text-[22px] font-extrabold tracking-[-0.02em] text-ink">
            {segment === 'market' ? 'Campus Market' : 'Rides & errands'}
          </h2>
          <p className="mx-auto mt-2 max-w-[36ch] text-[15px] leading-relaxed text-ink-2">
            {segment === 'market'
              ? 'Buy, sell and swap with verified GSU students.'
              : 'Split a ride into town or ask a coursemate for a quick errand.'}
          </p>
          <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-sunken px-3.5 py-2 text-[13px] font-semibold text-ink-2">
            <ShieldCheck className="h-4 w-4 text-brand" aria-hidden="true" />
            Meet on campus. Pay after you inspect.
          </p>
        </div>
      )}
    </div>
  );
};
