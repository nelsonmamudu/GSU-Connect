/**
 * The sort choice the Door Book's `feed-order` row asks for (P#110, and the added
 * control #1 in 15-door-controls.md).
 *
 * "Default is Top; the choice is remembered." Remembered per device, which is what
 * the book says (U-019 keeps the last Home tab per device too) — a shared phone is
 * two students, and neither of them wants the other's sort.
 *
 * The two orders are the app's real ones, not a claim: `top` is the score the feed
 * already computes (likes + 2 × replies, ties broken by recency) and `newest` is
 * strictly latest-first. There is no personal ranking behind `top`, and the row note
 * says so rather than repeating the design's "What matters to you first" promise.
 *
 * Deliberately dependency-free (like lib/motionPref.ts) so it can be read by the
 * feed's own memo without pulling anything into the first-load bundle.
 */
import { useCallback, useEffect, useState } from 'react';

const KEY = 'gsu:feed-order';
const EVENT = 'gsu:feed-order-change';

export type FeedOrder = 'top' | 'newest';

export function readFeedOrder(): FeedOrder {
  try {
    return window.localStorage.getItem(KEY) === 'newest' ? 'newest' : 'top';
  } catch {
    return 'top';
  }
}

export function writeFeedOrder(order: FeedOrder): void {
  try {
    window.localStorage.setItem(KEY, order);
  } catch {
    /* A blocked storage layer keeps this session's choice in memory; the next read
       falls back to the book's default rather than throwing at the tap. */
  }
  window.dispatchEvent(new CustomEvent(EVENT));
}

/** The word the chip and the sheet print. The chip shows the current choice, not the
 *  one a tap would make — the book's label rule. */
export function feedOrderLabel(order: FeedOrder): string {
  return order === 'top' ? 'Top' : 'Newest';
}

export function useFeedOrder(): [FeedOrder, (order: FeedOrder) => void] {
  const [order, setOrder] = useState<FeedOrder>(() => readFeedOrder());
  useEffect(() => {
    const sync = () => setOrder(readFeedOrder());
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    sync();
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  const choose = useCallback((next: FeedOrder) => {
    setOrder(next);
    writeFeedOrder(next);
  }, []);
  return [order, choose];
}

export const FEED_ORDER_KEY = KEY;

/**
 * DEC-13: at 320 the sort chip is icon-only (44x30) — the label goes, the chevron and
 * the 44 px target stay. A media query, not a Tailwind variant, because the stylesheet
 * is at its cap and this state is already known to the browser.
 */
export function useFeedOrderLabel(): boolean {
  const [wide, setWide] = useState(() => typeof window === 'undefined' || window.innerWidth > 350);
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(max-width: 350px)');
    const sync = () => setWide(!mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);
  return wide;
}
