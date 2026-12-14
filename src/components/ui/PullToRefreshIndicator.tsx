import React from 'react';
import { Loader2, ArrowDown } from 'lucide-react';
import { TRIGGER_PX, MAX_PULL_PX } from '../../lib/usePullToRefresh';

export interface PullToRefreshIndicatorProps {
  /** Live pull distance in px. Drives the height of the gap it opens. */
  distance: number;
  /** The release will refresh. */
  armed: boolean;
  /** A refresh is in flight. */
  refreshing: boolean;
}

/** Where the control parks while refreshing, clear of the status bar. */
const REFRESH_REST_PX = 46;
/** How far below the top of the gap the control sits while the finger is down. */
const PULL_TOP_GAP_PX = 10;

/**
 * The visible half of pull-to-refresh.
 *
 * This is the detail that separates a real iOS pull from a web one: the
 * refresh control does **not** float on top of the page. It opens a gap in the
 * content and the whole screen — header, title and feed — travels down into
 * it, then springs back. Covering the title with a pill looks like a toast and
 * hides the very thing the student is looking at.
 *
 * So this renders *in flow*, above the content, and its height is the pull.
 * Inside that gap the control behaves like the native one:
 *
 * - **while the finger is down it hugs the top of the gap**, nudging down a
 *   few px as the pull grows, so it reads as being drawn out of the edge
 * - **once released it parks lower**, clear of the status bar and the notch,
 *   and stays there for the duration of the refresh
 *
 * Three states, each legible without reading a label: a downward arrow rotated
 * by how close the pull is to firing, a flipped arrow plus a tint once armed,
 * and a spinner while refreshing. `aria-live` announces the change once rather
 * than narrating every pixel of the drag.
 */
export const PullToRefreshIndicator: React.FC<PullToRefreshIndicatorProps> = ({
  distance,
  armed,
  refreshing,
}) => {
  const settling = !refreshing && distance === 0;
  const visible = refreshing || distance > 4;
  const progress = Math.min(1, distance / TRIGGER_PX);
  const rotation = armed ? 180 : Math.round(progress * 160);
  const opacity = refreshing || armed ? 1 : Math.min(1, distance / 30);
  const top = refreshing ? REFRESH_REST_PX : PULL_TOP_GAP_PX;

  return (
    <div
      aria-hidden={!visible}
      data-testid="pull-to-refresh-gap"
      className={`relative flex w-full flex-none items-start justify-center overflow-hidden motion-reduce:transition-none ${
        settling ? 'transition-[height] duration-[var(--gx-d-page)] ease-out' : ''
      }`}
      // The cap is enforced by rubberBand; clamped again so a stray value can
      // never push the feed off screen.
      style={{ height: Math.min(MAX_PULL_PX, Math.max(0, distance)) }}
    >
      <div
        data-testid="pull-to-refresh"
        data-armed={armed ? 'true' : 'false'}
        data-state={refreshing ? 'refreshing' : armed ? 'armed' : 'pulling'}
        className={`absolute flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-[opacity,transform,background-color,top] duration-200 ease-out motion-reduce:transition-none ${
          armed || refreshing ? 'bg-brand-soft text-brand-strong' : 'bg-fill text-ink-2'
        }`}
        style={{
          top,
          opacity,
          // Only scale while pulling: the settle must not re-scale the pill as
          // it parks, or it looks like it jumps.
          transform: refreshing ? undefined : `scale(${0.92 + 0.08 * progress})`,
        }}
      >
        {refreshing ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          <ArrowDown
            className="h-4 w-4 transition-transform duration-150 ease-out motion-reduce:transition-none"
            aria-hidden="true"
            style={{ transform: `rotate(${rotation}deg)` }}
          />
        )}
        <span aria-live="polite" className="whitespace-nowrap">
          {refreshing ? 'Refreshing…' : armed ? 'Release to refresh' : 'Pull to refresh'}
        </span>
      </div>
    </div>
  );
};
