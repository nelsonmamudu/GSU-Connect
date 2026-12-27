/**
 * Mute, the design's middle path between "Not interested" and Block (p.78).
 *
 * Not interested is one post; Block is a person and stops them seeing you.
 * Mute is one person's posts, this phone, reversible in the same menu — so it
 * belongs on the device for the same reason the hidden-post list does: the
 * schema has no mute table, and inventing a server one would promise a setting
 * no other device can read.
 *
 * Keys are the author as the card prints them (name · department), because a
 * post row carries no author id to join on. Two students with the same name and
 * department are one key until there is an identity to mute by — the same
 * honest limit lib/feedSetup records for Connections.
 */
const KEY = 'gsu:muted-authors';

type Listener = () => void;
const listeners = new Set<Listener>();

function canStore(): boolean {
  try {
    return typeof window !== 'undefined' && !!window.localStorage;
  } catch {
    return false;
  }
}

export function readMutedAuthors(): string[] {
  if (!canStore()) return [];
  try {
    const parsed = JSON.parse(window.localStorage.getItem(KEY) || '[]');
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

/** The key a post is muted by: what the card shows, not an id it does not carry. */
export function muteKeyFor(authorName: string, authorDepartment?: string | null): string {
  return `${(authorName || '').trim()}\u0000${(authorDepartment || '').trim()}`;
}

export function isAuthorMuted(authorName?: string | null, authorDepartment?: string | null): boolean {
  return readMutedAuthors().includes(muteKeyFor(authorName || '', authorDepartment));
}

export function muteAuthor(authorName?: string | null, authorDepartment?: string | null): void {
  const key = muteKeyFor(authorName || '', authorDepartment);
  const next = Array.from(new Set([...readMutedAuthors(), key]));
  if (canStore()) {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* private mode: the mute holds for this render and no longer */
    }
  }
  listeners.forEach((listener) => listener());
}

export function unmuteAuthor(authorName?: string | null, authorDepartment?: string | null): void {
  const key = muteKeyFor(authorName || '', authorDepartment);
  const next = readMutedAuthors().filter((entry) => entry !== key);
  if (canStore()) {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* as above */
    }
  }
  listeners.forEach((listener) => listener());
}

export function subscribeMutedAuthors(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
