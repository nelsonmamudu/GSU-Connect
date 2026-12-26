import React from 'react';
import { DsChevronUp } from '../system/icons';

export interface PullToRefreshIndicatorProps {
  distance: number;
  armed: boolean;
  refreshing: boolean;
  tilt: number;
}

/** Zip-style pull indicator: follows the finger, parks at 30px, then spins. */
export const PullToRefreshIndicator: React.FC<PullToRefreshIndicatorProps> = ({
  distance,
  armed,
  refreshing,
  tilt,
}) => {
  const visible = refreshing || distance > 0;
  const progress = Math.min(1.15, distance / 90);
  const translateY = refreshing ? 30 : Math.min(distance * 0.5, 74) - 20;
  const scale = refreshing ? 1 : 0.6 + 0.4 * progress;
  const rotation = refreshing ? 0 : tilt;

  return (
    <div
      aria-hidden={!visible}
      data-testid="pull-to-refresh"
      data-armed={armed ? 'true' : 'false'}
      data-state={refreshing ? 'refreshing' : armed ? 'armed' : 'pulling'}
      className="glass pointer-events-none absolute left-1/2 top-0 z-30 grid h-10 w-10 place-items-center rounded-full text-brand shadow-float"
      style={{
        position: 'absolute',
        marginLeft: -20,
        opacity: refreshing ? 1 : progress,
        transform: `translateY(${translateY}px) scale(${scale}) rotate(${rotation}deg)`,
        transition: distance === 0 || refreshing
          ? 'transform 560ms var(--spring), opacity 300ms ease-out'
          : 'none',
      }}
    >
      <DsChevronUp className={`h-5 w-5 ${refreshing ? 'gx-spin' : ''}`} aria-hidden="true" />
      <span className="sr-only" aria-live="polite">
        {refreshing ? 'Refreshing' : armed ? 'Release to refresh' : 'Pull to refresh'}
      </span>
    </div>
  );
};
