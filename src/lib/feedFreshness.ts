/**
 * Counting what arrived in the feed while the student was reading further down.
 *
 * Kept out of the view so it can be tested without mounting a component, and
 * because the rule is easy to get subtly wrong: the pill promises a number, so
 * the number has to be arrivals rather than "the head changed".
 */
export interface FeedHead {
  id: string;
}

/**
 * How many posts landed above the one that was newest last time we looked.
 *
 * A burst of three is three, not one. If the old head is gone (removed,
 * expired, or filtered out) there is no anchor to measure from, so the answer
 * is one: under-reporting is safe, inventing a count is not.
 */
export function countArrivedSince(confessions: FeedHead[], previousNewestId: string): number {
  const index = confessions.findIndex((post) => post.id === previousNewestId);
  return index > 0 ? index : 1;
}
