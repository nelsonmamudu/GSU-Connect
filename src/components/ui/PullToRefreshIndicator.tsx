import React from 'react';
import { BrandMark } from '../system/BrandMark';

export interface PullToRefreshIndicatorProps {
  distance: number;
  armed: boolean;
  refreshing: boolean;
  tilt: number;
}

/**
 * Design p.74: the small green GSU mark with "Updating the gist…" beside it,
 * inline in the feed under the tab row.
 *
 * It is a row, not a floating chip: it sits in the flow where the design puts
 * it, pushes the moments and the feed down while it is out, and never covers
 * the tabs. Below the threshold it reads "Pull to update", at the threshold
 * "Release to update", and once the reads are out the mark turns while the line
 * says "Updating the gist…". A screen reader hears the same words the screen
 * shows.
 */
export const PullToRefreshIndicator: React.FC<PullToRefreshIndicatorProps> = ({
  distance,
  armed,
  refreshing,
  tilt,
}) => {
  const visible = refreshing || distance > 0;
  const progress = Math.min(1, distance / 90);
  const label = refreshing ? 'Updating the gist…' : armed ? 'Release to update' : 'Pull to update';

  return (
    <div
      aria-hidden={!visible}
      data-testid="pull-to-refresh"
      data-armed={armed ? 'true' : 'false'}
      data-state={refreshing ? 'refreshing' : armed ? 'armed' : 'pulling'}
      className="pointer-events-none flex items-center justify-center gap-2 overflow-hidden text-brand-ink"
      style={{
        height: refreshing ? 34 : Math.round(34 * progress),
        opacity: refreshing ? 1 : progress,
        transition: refreshing ? 'height 220ms ease-out, opacity 220ms ease-out' : 'none',
      }}
    >
      <span
        className={`grid h-[22px] w-[22px] shrink-0 place-items-center rounded-[7px] bg-brand text-brand-on ${refreshing ? 'gx-spin' : ''}`}
        aria-hidden="true"
        style={{ transform: refreshing ? undefined : `rotate(${Math.round(tilt)}deg)` }}
      >
        <BrandMark size={14} />
      </span>
      <span className="whitespace-nowrap text-[13px] font-semibold">{label}</span>
      <span className="sr-only" aria-live="polite">{label}</span>
    </div>
  );
};
