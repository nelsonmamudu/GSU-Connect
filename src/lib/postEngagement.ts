// Per-device Pulse bookmarks & reshare marks (Final §7.1 ACT.save / ACT.repost).
// Kept in a tiny module with a window event so Pulse feed cards, the pushed
// Post screen and Profile → Saved stay in sync without a new server table.
import { useCallback, useEffect, useState } from 'react';

const SAVED_PREFIX = 'gsu_post_saved_v1:';
const REPOST_PREFIX = 'gsu_post_reposts_v1:';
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
