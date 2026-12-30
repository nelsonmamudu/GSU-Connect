/**
 * The HOT chip: reaction velocity, and nothing else.
 *
 * A post is hot while it keeps pulling reactions — fifteen or more inside the
 * last six hours — and the chip goes the moment it drops below that. Comments
 * and views are not reactions and never count, and the chip is not a lifetime
 * total either: a post with four hundred reactions over a term is not hot, a
 * post with fifteen since lunchtime is.
 *
 * Both numbers live here and only here. The window is also sent to
 * `post_reaction_times()` as a parameter rather than being written into the
 * migration, so the SQL cannot drift from this file.
 */

/** Reactions needed inside the window before a post is hot. */
export const HOT_MIN_REACTIONS = 15;

/** How far back the chip looks. */
export const HOT_WINDOW_MS = 6 * 60 * 60 * 1000;

/** The window as the whole minutes `post_reaction_times()` takes. */
export const HOT_WINDOW_MINUTES = HOT_WINDOW_MS / 60_000;

/**
 * Reactions that landed inside the window ending at `nowMs`.
 *
 * The window is half-open — a reaction exactly six hours old has expired, one a
 * millisecond younger has not — so a post leaves the chip on the hour rather
 * than lingering for a tick. Reactions stamped in the future (a skewed device
 * clock on another phone) are ignored rather than counted.
 */
export function countRecentReactions(
  reactionTimesMs: readonly number[],
  nowMs: number,
): number {
  const cutoff = nowMs - HOT_WINDOW_MS;
  let count = 0;
  for (const at of reactionTimesMs) {
    if (Number.isFinite(at) && at > cutoff && at <= nowMs) count += 1;
  }
  return count;
}

/** True when the post has HOT_MIN_REACTIONS reactions inside the window. */
export function isHotPost(reactionTimesMs: readonly number[], nowMs: number): boolean {
  return countRecentReactions(reactionTimesMs, nowMs) >= HOT_MIN_REACTIONS;
}

/**
 * Every post that is hot right now, with the number of reactions behind the
 * chip. Posts below the threshold are simply absent, which is what removes the
 * chip.
 */
export function hotReactionCounts(
  reactionTimesByPost: Readonly<Record<string, readonly number[]>>,
  nowMs: number,
): Map<string, number> {
  const hot = new Map<string, number>();
  for (const [postId, times] of Object.entries(reactionTimesByPost)) {
    const count = countRecentReactions(times, nowMs);
    if (count >= HOT_MIN_REACTIONS) hot.set(postId, count);
  }
  return hot;
}

/** "6 hours" — the window as the chip's screen-reader label says it. */
export function hotWindowLabel(): string {
  const hours = HOT_WINDOW_MS / 3_600_000;
  if (Number.isInteger(hours)) return `${hours} ${hours === 1 ? 'hour' : 'hours'}`;
  const minutes = Math.round(HOT_WINDOW_MINUTES);
  return `${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`;
}

/** What a screen reader hears on the chip. */
export function hotChipLabel(recentReactions: number): string {
  const reactions = recentReactions === 1 ? 'reaction' : 'reactions';
  return `Hot: ${recentReactions} ${reactions} in the last ${hotWindowLabel()}`;
}
