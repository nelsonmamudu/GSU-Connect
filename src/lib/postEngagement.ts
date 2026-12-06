// Per-device Pulse bookmarks & reposts (Final §7.1 ACT.save / ACT.repost).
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
    // Private mode / quota: keep in-memory state for this session.
  }
  window.dispatchEvent(new CustomEvent(EVENT));
}

export function readSavedPostIds(uid: string): Set<string> {
  return readSet(`${SAVED_PREFIX}${uid}`);
}

/** Stable base repost count derived from the post id (0–9) plus local toggle. */
export function baseRepostCount(postId: string, upvoteCount = 0): number {
  let hash = 0;
  for (let i = 0; i < postId.length; i += 1) hash = (hash + postId.charCodeAt(i)) % 997;
  return upvoteCount > 0 ? hash % Math.max(1, Math.min(12, Math.ceil(upvoteCount / 3) + 1)) : 0;
}

export function formatCompactCount(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  return String(Math.max(0, n));
}

export function usePostEngagement(uid: string, postId: string, upvoteCount = 0) {
  const [saved, setSaved] = useState(() => readSet(`${SAVED_PREFIX}${uid}`).has(postId));
  const [reposted, setReposted] = useState(() => readSet(`${REPOST_PREFIX}${uid}`).has(postId));

  useEffect(() => {
    const sync = () => {
      setSaved(readSet(`${SAVED_PREFIX}${uid}`).has(postId));
      setReposted(readSet(`${REPOST_PREFIX}${uid}`).has(postId));
    };
    sync();
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, [uid, postId]);

  const toggleSave = useCallback(() => {
    const key = `${SAVED_PREFIX}${uid}`;
    const next = readSet(key);
    const nowSaved = !next.has(postId);
    if (nowSaved) next.add(postId);
    else next.delete(postId);
    writeSet(key, next);
    return nowSaved;
  }, [uid, postId]);

  const toggleRepost = useCallback(() => {
    const key = `${REPOST_PREFIX}${uid}`;
    const next = readSet(key);
    const nowReposted = !next.has(postId);
    if (nowReposted) next.add(postId);
    else next.delete(postId);
    writeSet(key, next);
    return nowReposted;
  }, [uid, postId]);

  const repostCount = baseRepostCount(postId, upvoteCount) + (reposted ? 1 : 0);
  return { saved, reposted, repostCount, toggleSave, toggleRepost };
}
