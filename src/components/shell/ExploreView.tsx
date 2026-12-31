import React, { useEffect, useState } from 'react';
import { Search, Sparkles } from 'lucide-react';
import type { AppUser, ChatThread } from '../../types';
import { PeopleView } from '../PeopleView';
import { LiveRoomsView } from '../live/LiveRoomsView';
import { haptic } from '../../lib/haptics';
import { featureEnabled, useFeatures } from '../../lib/featureFlags';

export type ExploreSegment = 'people' | 'market' | 'rides' | 'live';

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
  onStartVoiceCall?: (target: AppUser, options?: { video?: boolean }) => Promise<void> | void;
  filtersOpen?: boolean;
  onFiltersOpenChange?: (open: boolean) => void;
  onActiveFiltersChange?: (active: boolean) => void;
  onOpenSearch?: () => void;
  onOpenStudyPartners?: () => void;
  segment?: ExploreSegment;
  onSegmentChange?: (next: ExploreSegment) => void;
}

const SEGMENTS: Array<{ key: ExploreSegment; label: string }> = [
  { key: 'people', label: 'People' },
  { key: 'market', label: 'Market' },
  { key: 'rides', label: 'Rides' },
  { key: 'live', label: 'Live' },
];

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

  // A switched-off segment has no tab (#309): the list follows the switches, so\n  // Market and Rides are absent until their switch is on.
  const [marketOn, ridesOn, liveRoomsOn] = useFeatures(['marketplace', 'rides_errands', 'live_rooms']);
  const segments = SEGMENTS.filter(
    (item) =>
      (item.key !== 'market' || marketOn) &&
      (item.key !== 'rides' || ridesOn) &&
      (item.key !== 'live' || liveRoomsOn),
  );

  const isMarket = segment === 'market';
  const comingSoon =
    (isMarket && !featureEnabled('marketplace')) ||
    (segment === 'rides' && !featureEnabled('rides_errands'));

  return (
    <div className="-mx-4 space-y-0">
      {onOpenSearch && (
        <div className="px-4 pb-3">
          <button
            type="button"
            onClick={() => {
              haptic('light');
              onOpenSearch();
            }}
            className="flex h-[52px] w-full items-center gap-[10px] rounded-[14px] bg-fill px-4 text-left text-[17px] text-ink-3"
          >
            <Search className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>Search people, notices, files</span>
          </button>
        </div>
      )}

      <div className="px-4 pb-3">
        <div
          role="tablist"
          aria-label="Explore sections"
          className="relative flex h-10 rounded-[14px] bg-fill p-[3px]"
        >
          <span
            aria-hidden="true"
            className="absolute bottom-[3px] left-[3px] top-[3px] rounded-[11px] bg-surface shadow-[0_2px_8px_rgba(0,0,0,0.12),0_0_0_0.5px_rgba(0,0,0,0.05)] transition-transform duration-500 [transition-timing-function:cubic-bezier(.34,1.45,.5,1)] dark:bg-[#3a413e]"
            style={{
              width: `calc((100% - 6px) / ${segments.length})`,
              transform: `translateX(${Math.max(0, segments.findIndex((item) => item.key === segment)) * 100}%)`,
            }}
          />
          {segments.map((item, index) => {
            const active = segment === item.key;
            return (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={active}
                tabIndex={active ? 0 : -1}
                onKeyDown={(event) => {
                  const next = event.key === 'Home' ? 0 : event.key === 'End' ? segments.length - 1 : event.key === 'ArrowRight' ? (index + 1) % segments.length : event.key === 'ArrowLeft' ? (index + segments.length - 1) % segments.length : -1;
                  if (next < 0) return;
                  event.preventDefault();
                  haptic('selection');
                  setSegment(segments[next].key);
                  event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
                }}
                onClick={() => {
                  haptic('selection');
                  setSegment(item.key);
                }}
                className={`hit-44 relative z-10 grid h-full min-h-0 min-w-0 flex-1 place-items-center whitespace-nowrap px-2 text-[14px] font-semibold transition-colors ${active ? 'text-ink' : 'text-ink-2'}`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {segment === 'people' ? (
        <PeopleView
          {...peopleProps}
          initialSegment="all"
          onOpenStudyPartners={onOpenStudyPartners}
          filtersOpen={filtersOpen}
          onFiltersOpenChange={onFiltersOpenChange}
          onActiveFiltersChange={onActiveFiltersChange}
          variant="zipExplore"
        />
      ) : segment === 'live' ? (
        <LiveRoomsView currentUser={peopleProps.currentUser} />
      ) : (
        <section
          aria-label={isMarket ? 'Campus market' : 'Rides and errands'}
          className="mx-4 mt-[6px] overflow-hidden rounded-[22px] bg-surface px-5 py-5 text-center shadow-[0_0_0_0.5px_var(--line)]"
        >
          <div aria-hidden="true" className="mb-3.5 flex h-[84px] items-center justify-center gap-2.5 opacity-70 blur-[2.5px]">
            {isMarket ? (
              <>
                <span className="h-[84px] w-[84px] rounded-[16px] bg-[linear-gradient(145deg,#7c9b83,#d6c19a)]" />
                <span className="h-[84px] w-[84px] rounded-[16px] bg-[linear-gradient(145deg,#a8a6a0,#e5d9bd)]" />
                <span className="h-[84px] w-[84px] rounded-[16px] bg-[linear-gradient(145deg,#718b9b,#d5dfdd)]" />
              </>
            ) : (
              <>
                <span className="h-[52px] w-[104px] rounded-[16px] bg-fill-2" />
                <span className="h-[52px] w-[104px] rounded-[16px] bg-fill-2" />
              </>
            )}
          </div>
          <span className="inline-flex h-[26px] items-center gap-1.5 rounded-full bg-tint-bg px-2.5 text-[12px] font-semibold text-tint-text">
            <Sparkles className="h-[13px] w-[13px]" aria-hidden="true" />
            {comingSoon ? 'Coming soon' : isMarket ? 'No listings yet' : 'No rides yet'}
          </span>
          <h2 className="font-display text-[20px] font-semibold leading-[1.25] tracking-[-0.014em] text-ink">
            {isMarket ? 'Campus market' : 'Rides & errands'}
          </h2>
          <p className="mx-auto mb-3.5 mt-1 max-w-[270px] text-[15px] leading-[1.32] text-ink-2">
            {isMarket
              ? 'We’re launching with notices, chats and study tools first. Buy and sell books, calculators and hostel gear with verified students.'
              : 'We’re launching with notices, chats and study tools first. Share a ride to town or ask a classmate to pick something up.'}
          </p>
          <button
            type="button"
            onClick={() => {
              haptic('light');
              setSegment('people');
            }}
            className="hit-44 inline-flex h-9 w-auto items-center justify-center rounded-full bg-brand-fill px-4 text-[15px] font-semibold text-on-brand"
          >
            Browse people
          </button>
        </section>
      )}
    </div>
  );
};
