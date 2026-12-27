import React from 'react';
import { BrandMark } from '../system/BrandMark';

export interface PullToRefreshIndicatorProps {
  distance: number;
  armed: boolean;
  refreshing: boolean;
  tilt: number;
}

/**
 * Design p.74: the GSU mark over the words "Updating the gist…".
 *
 * The mark spins while the reads are out and the line sits beside it, so a pull
 * that is still under the finger reads as a springy chip and a released one
 * reads as the app going to get the gist. The copy comes from the design's own
 * frame; the words change with the state so a screen reader hears the same
 * thing the screen shows.
 */
export const PullToRefreshIndicator: React.FC<PullToRefreshIndicatorProps> = ({
  distance,
  armed,
  refreshing,
  tilt,
}) => {
  const visible = refreshing || distance > 0;
  const progress = Math.min(1.15, distance / 90);
  const translateY = refreshing ? 44 : Math.min(distance * 0.5, 74) + 4;
  const scale = refreshing ? 1 : 0.6 + 0.4 * progress;
  const rotation = refreshing ? 0 : tilt;
  const label = refreshing ? 'Updating the gist…' : armed ? 'Release to update' : 'Pull to update';

  return (
    <div
      aria-hidden={!visible}
      data-testid="pull-to-refresh"
      data-armed={armed ? 'true' : 'false'}
      data-state={refreshing ? 'refreshing' : armed ? 'armed' : 'pulling'}
      className="glass pointer-events-none absolute inset-x-0 top-0 z-30 mx-auto flex w-max items-center gap-2 rounded-full py-1.5 pl-1.5 pr-3.5 text-brand shadow-float"
      style={{
        opacity: refreshing ? 1 : progress,
        transform: `translateY(${translateY}px) scale(${scale}) rotate(${rotation}deg)`,
        transition: distance === 0 || refreshing
          ? 'transform 560ms var(--spring), opacity 300ms ease-out'
          : 'none',
      }}
    >
      <span
        className={`grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand text-brand-on ${refreshing ? 'gx-spin' : ''}`}
        aria-hidden="true"
      >
        <BrandMark size={18} />
      </span>
      <span className="whitespace-nowrap text-[12.5px] font-semibold">{label}</span>
      <span className="sr-only" aria-live="polite">{label}</span>
    </div>
  );
};
