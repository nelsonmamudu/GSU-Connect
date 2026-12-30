import { useEffect, useMemo, useState } from 'react';
import { hotReactionCounts } from '../lib/hotPosts';

/**
 * Which posts are hot right now, with the number of reactions behind each
 * chip.
 *
 * The counting is pure (`hotReactionCounts` in lib/hotPosts), but a chip has to
 * *go* when a post stops being hot, and nothing else would re-render the feed on
 * the hour. So while at least one post is hot, a clock ticks and the chips are
 * recomputed; the moment none are left the ticker stops and the feed sits still
 * again. Reactions that age out therefore remove the chip without a refetch.
 */
export function useHotPosts(
  reactionTimesByPost: Readonly<Record<string, readonly number[]>>,
  /** Injectable clock for tests; defaults to the real one. */
  now: () => number = Date.now,
): Map<string, number> {
  const [nowMs, setNowMs] = useState(() => now());

  const hot = useMemo(
    () => hotReactionCounts(reactionTimesByPost, nowMs),
    [reactionTimesByPost, nowMs],
  );

  const anyHot = hot.size > 0;

  useEffect(() => {
    if (!anyHot) return;
    // Half a minute is well inside the six-hour window, so a chip can never
    // outlive its window by more than that.
    const timer = window.setInterval(() => setNowMs(now()), 30_000);
    return () => window.clearInterval(timer);
  }, [anyHot, now]);

  return hot;
}
