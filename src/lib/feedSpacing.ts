/**
 * For You shows at most one anonymous post in any six consecutive items
 * (design rule, `home-foryou` notes: "at most 1 anonymous post per 6 items and
 * only in For You. Never in Connections.").
 *
 * The rule has to survive pagination edges, refreshes and new posts arriving at
 * the top, so it is enforced on the rendered list every time instead of once at
 * compose time. Named posts never change relative order; an anonymous post that
 * would break the window is deferred and re-considered after the next item, and
 * dropped only when the list ends with no legal slot left (there is no position
 * that satisfies the rule, and showing it anyway would break the promise).
 */
export interface SpacingItem {
  id: string;
}

export const ANON_WINDOW = 6;
export const ANON_PER_WINDOW = 1;

export function enforceAnonSpacing<T extends SpacingItem>(
  items: readonly T[],
  isAnonymous: (item: T) => boolean,
  window: number = ANON_WINDOW,
  perWindow: number = ANON_PER_WINDOW,
): T[] {
  if (window < 1 || perWindow < 1) return items.slice();
  const out: T[] = [];
  const pending: T[] = [];
  let dropped = 0;

  // How many anonymous posts sit in the last `window - 1` placed items.
  const recentAnon: boolean[] = [];
  const canPlaceAnon = () => {
    let count = 0;
    for (let i = recentAnon.length - 1; i >= Math.max(0, recentAnon.length - (window - 1)); i -= 1) {
      if (recentAnon[i]) count += 1;
    }
    return count < perWindow;
  };
  const place = (item: T) => {
    out.push(item);
    recentAnon.push(isAnonymous(item));
    if (recentAnon.length > window) recentAnon.shift();
  };
  const flushPending = () => {
    while (pending.length && canPlaceAnon()) place(pending.shift() as T);
  };

  for (const item of items) {
    if (isAnonymous(item)) {
      pending.push(item);
      flushPending();
    } else {
      place(item);
      flushPending();
    }
  }
  dropped += pending.length;
  if (dropped) {
    // Nothing to show for these: the window is full to the end of the list.
    // They stay in the Whispers destination, which is where anonymous posts
    // belong when For You has no room for them.
  }
  return out;
}
