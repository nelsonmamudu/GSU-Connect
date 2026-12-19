// Per-device Pulse bookmarks & reshare marks (Final §7.1 ACT.save / ACT.repost).
// Kept in a tiny module with a window event so Pulse feed cards, the pushed
// Post screen and Profile → Saved stay in sync without a new server table.
import { useCallback, useEffect, useState } from 'react';

const SAVED_PREFIX = 'gsu_post_saved_v1:';
const REPOST_PREFIX = 'gsu_post_reposts_v1:';
// Per-device emoji reactions on Pulse posts. Server-side post reactions would
// need a new RPC (confessions UPDATE is admin-only), so like bookmarks this
// stays on-device and honest about it.
const REACTIONS_PREFIX = 'gsu_post_reactions_v1:';
const EVENT = 'gsu:post-engagement';

function readSet(key: string): Set<string> {
  try {
    const raw = window.localStorage.getItem(key);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : []);
  } catch {
    return new Set();
  }
}

function writeSet(key: string, values: Set<string>) {
  try {
    window.localStorage.setItem(key, JSON.stringify([...values]));
  } catch {
    throw new Error('Could not save on this device. Check browser storage and try again.');
  }
  window.dispatchEvent(new CustomEvent(EVENT));
}

export function readSavedPostIds(uid: string): Set<string> {
  return readSet(`${SAVED_PREFIX}${uid}`);
}

export function toggleSavedPost(uid: string, postId: string): boolean {
  if (!uid || !postId) throw new Error('Open a post before saving it.');
  const key = `${SAVED_PREFIX}${uid}`;
  const next = readSet(key);
  const nowSaved = !next.has(postId);
  if (nowSaved) next.add(postId); else next.delete(postId);
  writeSet(key, next);
  return nowSaved;
}

/** postId → emoji for this device's viewer. */
export function readPostReactions(uid: string): Record<string, string> {
  try {
    const raw = window.localStorage.getItem(`${REACTIONS_PREFIX}${uid}`);
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return Object.fromEntries(
      Object.entries(parsed).filter(
        (entry): entry is [string, string] => typeof entry[1] === 'string'
      )
    );
  } catch {
    return {};
  }
}

/**
 * Set (or, with the same emoji or `null`, clear) this device's reaction on a
 * post. Mirrors `toggleSavedPost`: quota failures throw so the caller can say
 * the truth instead of claiming a save.
 */
export function setPostReaction(
  uid: string,
  postId: string,
  emoji: string | null
): Record<string, string> {
  if (!uid || !postId) throw new Error('Could not save on this device. Check browser storage and try again.');
  const next = readPostReactions(uid);
  if (emoji === null || next[postId] === emoji) delete next[postId];
  else next[postId] = emoji;
  try {
    window.localStorage.setItem(`${REACTIONS_PREFIX}${uid}`, JSON.stringify(next));
  } catch {
    throw new Error('Could not save on this device. Check browser storage and try again.');
  }
  window.dispatchEvent(new CustomEvent(EVENT));
  return next;
}

export function formatCompactCount(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  return String(Math.max(0, n));
}

export function usePostEngagement(uid: string, postId: string) {
  const key = `${uid}:${postId}`;
  const read = () => ({key, saved:readSet(`${SAVED_PREFIX}${uid}`).has(postId), reposted:readSet(`${REPOST_PREFIX}${uid}`).has(postId)});
  const [snapshot, setSnapshot] = useState(read);
  // Do not expose the previous identity for even the render before effect cleanup.
  const {saved, reposted} = snapshot.key === key ? snapshot : read();
  useEffect(() => {
    const sync = () => setSnapshot({key, saved:readSet(`${SAVED_PREFIX}${uid}`).has(postId), reposted:readSet(`${REPOST_PREFIX}${uid}`).has(postId)});
    sync();
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => { window.removeEventListener(EVENT, sync); window.removeEventListener('storage', sync); };
  }, [uid, postId, key]);

  const toggleSave = useCallback(() => {
    if (!uid || !postId) throw new Error('Open a post before saving it.');
    return toggleSavedPost(uid, postId);
  }, [uid, postId]);

  const toggleRepost = useCallback(() => {
    if (!uid || !postId) throw new Error('Open a post before marking it.');
    const key = `${REPOST_PREFIX}${uid}`;
    const next = readSet(key);
    const nowReposted = !next.has(postId);
    if (nowReposted) next.add(postId);
    else next.delete(postId);
    writeSet(key, next);
    return nowReposted;
  }, [uid, postId]);

  return { saved, reposted, toggleSave, toggleRepost };
}
