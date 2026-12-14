import React, { useEffect, useState } from 'react';
import { Bike, Search, ShoppingBag } from 'lucide-react';
import { LAUNCH_SCOPE } from '../../config/launchScope';
import type { AppUser, ChatThread } from '../../types';
import { GlassSegmented } from '../ui/Glass';
import { StateBlock } from '../ui/StateBlock';
import { PeopleView } from '../PeopleView';
import { haptic } from '../../lib/haptics';

export type ExploreSegment = 'people' | 'market' | 'rides';

interface ExploreViewProps {
  currentUser: AppUser;
  approvedUsers: AppUser[];
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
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
  /** Final §7.5: search bar sits above People / Market / Rides and pushes Search. */
  onOpenSearch?: () => void;
  /** Study buddies `Edit courses` pushes Study partners (Final §7.9). */
  onOpenStudyPartners?: () => void;
  /** Optional controlled segment (Create -> Sell an item / Offer a ride previews). */
  segment?: ExploreSegment;
  onSegmentChange?: (next: ExploreSegment) => void;
}

const SEGMENTS: Array<{ key: ExploreSegment; label: string }> = [
  { key: 'people', label: 'People' },
  { key: 'market', label: 'Market' },
  { key: 'rides', label: 'Rides' },
];

/**
 * Final §7.5 Explore: search bar above the People / Market / Rides segmented
 * control, Study buddies rail + single-group Directory, header Filters sheet.
 * Market and Rides stay visible as honest Coming-soon previews while
 * LAUNCH_SCOPE keeps their tables and queries completely unmounted.
 */
export const ExploreView: React.FC<ExploreViewProps> = ({
  onOpenSearch,
  onOpenStudyPartners,
  filtersOpen,
  onFiltersOpenChange,
  onActiveFiltersChange,
  segment: controlledSegment,
  onSegmentChange,
  ...peopleProps
}) => {
  const [localSegment, setLocalSegment] = useState<ExploreSegment>('people');
  const segment = controlledSegment ?? localSegment;
  const setSegment = (next: ExploreSegment) => {
    setLocalSegment(next);
    onSegmentChange?.(next);
  };
  useEffect(() => {
    if (segment !== 'people') {
      if (filtersOpen) onFiltersOpenChange?.(false);
      onActiveFiltersChange?.(false);
    }
  }, [segment, filtersOpen, onFiltersOpenChange, onActiveFiltersChange]);
  const isMarket = segment === 'market';
  const comingSoon =
    (isMarket && !LAUNCH_SCOPE.marketplace) ||
    (segment === 'rides' && !LAUNCH_SCOPE.ridesErrands);

  return (
    <div className="space-y-3.5">
      {onOpenSearch ? (
        <button
          type="button"
          onClick={() => {
            haptic('light');
            onOpenSearch();
          }}
          className="ds-search gx-press w-full text-left !text-[15px] text-ink-3"
        >
          <Search className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
          <span className="gx-search-long">Name, department or course code</span>
          <span className="gx-search-short">Search</span>
        </button>
      ) : null}

      <GlassSegmented
        label="Explore sections"
        items={SEGMENTS}
        value={segment}
        onChange={(next) => {
          haptic('selection');
          if (next !== 'people') {
            if (filtersOpen) onFiltersOpenChange?.(false);
            onActiveFiltersChange?.(false);
          }
          setSegment(next);
        }}
      />

      {segment === 'people' && (
        <PeopleView
          {...peopleProps}
          initialSegment="all"
          hideSearch={Boolean(onOpenSearch)}
          onOpenStudyPartners={onOpenStudyPartners}
          filtersOpen={filtersOpen}
          onFiltersOpenChange={onFiltersOpenChange}
          onActiveFiltersChange={onActiveFiltersChange}
        />
      )}

      {segment !== 'people' && (
        <StateBlock
          kind="empty"
          icon={isMarket ? ShoppingBag : Bike}
          title={
            isMarket
              ? comingSoon ? 'Market opens soon' : 'No listings yet'
              : comingSoon ? 'Rides open soon' : 'No rides yet'
          }
          body={
            isMarket
              ? 'Books, calculators and lab coats, sold by verified GSU students. You meet on campus and pay after you inspect.'
              : 'Share a ride into town or ask a coursemate for an errand. Agree the fare before you leave.'
          }
          actionLabel="Browse people"
          onAction={() => setSegment('people')}
        />
      )}
    </div>
  );
};
