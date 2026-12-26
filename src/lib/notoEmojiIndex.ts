/**
 * The Noto pack's index: labels and search tags, lazily loaded.
 *
 * Nothing on a first paint needs this — a feed draws six reactions, and the URL
 * for each is derived from its codepoint by `lib/notoEmoji`. Only the picker and
 * search need the 3,750 names, so this module (and its eight JSON shards) is
 * imported lazily and stays out of the first-load budget.
 */
export interface NotoEmojiEntry {
  /** The Unicode key, exactly as stored. */
  k: string;
  /** The SVG file inside `/noto-emoji/`. */
  f: string;
  /** English label, from Unicode CLDR annotations. */
  n: string;
  /** Search tags. */
  t: string[];
  /** Reserved for the animated pack (gsu_plus). Never set today. */
  a?: string;
}

let indexCache: Map<string, NotoEmojiEntry> | null = null;
let indexPromise: Promise<Map<string, NotoEmojiEntry>> | null = null;

/**
 * Every emoji in the pack with its label and tags, loaded once on demand.
 *
 * The shards are JSON, not SVGs: they are the only part big enough to matter
 * (≈600 KB raw, ≈150 KB gzipped) and they are needed by the picker and by
 * search, never by a feed that is only drawing six reactions.
 */
export function loadNotoIndex(): Promise<Map<string, NotoEmojiEntry>> {
  if (indexCache) return Promise.resolve(indexCache);
  if (indexPromise) return indexPromise;
  const shards = import.meta.glob('../data/noto-emoji/manifest-*.json', {
    eager: false,
    import: 'default',
  }) as Record<string, () => Promise<NotoEmojiEntry[]>>;
  indexPromise = Promise.all(Object.keys(shards).sort().map((path) => shards[path]()))
    .then((all) => {
      const map = new Map<string, NotoEmojiEntry>();
      for (const list of all) for (const entry of list) map.set(entry.k, entry);
      indexCache = map;
      return map;
    })
    .catch(() => new Map<string, NotoEmojiEntry>());
  return indexPromise;
}

export interface NotoSearchHit extends NotoEmojiEntry {
  score: number;
}

/**
 * Rank the pack for a query: label prefix, then label words, then tags, then
 * the codepoint as typed. An empty query returns the pack in its own order.
 */
export function searchNotoEmoji(index: Map<string, NotoEmojiEntry>, query: string, limit = 60): NotoEmojiEntry[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...index.values()].slice(0, limit);
  const hits: NotoSearchHit[] = [];
  for (const entry of index.values()) {
    const label = entry.n.toLowerCase();
    let score = 0;
    if (label.startsWith(q)) score = 100;
    else if (label.split(/[\s,:-]+/).some((word) => word.startsWith(q))) score = 70;
    else if (label.includes(q)) score = 45;
    else if (entry.t.some((tag) => tag.startsWith(q))) score = 35;
    else if (entry.t.some((tag) => tag.includes(q))) score = 20;
    if (score) hits.push({ ...entry, score });
  }
  hits.sort((a, b) => b.score - a.score);
  return hits.slice(0, limit);
}
