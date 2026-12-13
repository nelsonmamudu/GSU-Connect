import React, { useEffect, useState } from 'react';
import { Bike, Clock3, Search, ShieldCheck, ShoppingBag } from 'lucide-react';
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
        <div className="space-y-4">
          {comingSoon ? (
            <StateBlock
              kind="empty"
              icon={isMarket ? ShoppingBag : Bike}
              title={isMarket ? 'Campus Market — coming soon' : 'Rides & errands — coming soon'}
              body={
                isMarket
                  ? 'Buy, sell and swap books, calculators and lab coats with verified GSU students. Meet on campus and pay after you inspect.'
                  : 'Split a ride into town or ask a coursemate for a quick errand. Agree the fare before you leave.'
              }
            />
          ) : null}

          <div className="rounded-[22px] bg-surface p-4 ring-[0.5px] ring-line">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-soft px-2.5 py-1 text-[12px] font-bold text-gold-ink">
                <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
                Coming soon
              </span>
              <span className="text-[13px] font-semibold text-ink-2">Not available in this release</span>
            </div>
            <h2 className="mt-3 text-[22px] font-bold leading-tight tracking-[-0.02em] text-ink">
              {isMarket ? 'Meet on campus. Pay after you inspect.' : 'Agree the fare before you leave.'}
            </h2>
            <p className="mt-1 flex items-start gap-2 text-[14px] leading-snug text-ink-2">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
              {isMarket
                ? 'No in-app listings or sellers are live in this release. Never send upfront payment to an unverified account.'
                : 'No ride posts or errands are live in this release yet. Share live location with a friend when Rides opens.'}
            </p>
            <button type="button" onClick={() => setSegment('people')} className="gx-press mt-4 inline-flex min-h-[44px] items-center justify-center rounded-full bg-ds-mint px-5 text-[15px] font-semibold text-brand">Browse people instead</button>
          </div>
        </div>
      )}
    </div>
  );
};
