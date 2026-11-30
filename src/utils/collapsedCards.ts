/**
 * Collapse state for the chat list's community cards.
 *
 * It is a per-device convenience, not server state: a card a student closed
 * stays closed while they switch tabs (which unmounts the chat view) or reload
 * the app. Keeping the read/write here makes the rule testable without a DOM.
 */

/** Key for one account's collapsed cards. */
export const collapsedCardsKey = (uid: string) => `gsu_collapsed_communities_${uid}`;

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

/** Saved card keys → collapsed? Anything else in storage is ignored. */
export function readCollapsedCards(
  storage: StorageLike | undefined,
  uid: string
): Record<string, boolean> {
  if (!storage) return {};
  try {
    const raw = storage.getItem(collapsedCardsKey(uid));
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return Object.fromEntries(
      Object.entries(parsed as Record<string, unknown>).filter(([, value]) => typeof value === 'boolean')
    ) as Record<string, boolean>;
  } catch {
    return {};
  }
}

/** Flip one card and persist the result. Storage failures never lose the flip. */
export function toggleCollapsedCard(
  storage: StorageLike | undefined,
  uid: string,
  current: Record<string, boolean>,
  cardKey: string
): Record<string, boolean> {
  const next = { ...current, [cardKey]: !current[cardKey] };
  if (storage) {
    try {
      storage.setItem(collapsedCardsKey(uid), JSON.stringify(next));
    } catch {
      /* A blocked quota or private-mode storage only costs the preference. */
    }
  }
  return next;
}
