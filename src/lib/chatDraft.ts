import { useCallback, useEffect, useRef, useState, type SetStateAction } from 'react';
import { MAX_MESSAGE_CONTENT_LENGTH } from '../types';

const keyFor = (uid: string, chatId: string) => `gsu_chat_draft:${uid}:${chatId}`;

function read(key: string): string {
  try { return (sessionStorage.getItem(key) || '').slice(0, MAX_MESSAGE_CONTENT_LENGTH); }
  catch { return ''; }
}

/** Session-only text drafts, isolated by account AND conversation. No media/IDs
 * of reply authors are persisted. A captured setter always writes its own chat,
 * even when an asynchronous send fails after navigation to another thread. */
export function useChatDraft(uid: string, chatId: string | null) {
  const cache = useRef(new Map<string, string>());
  const active = useRef(false);
  const currentUid = useRef(uid);
  currentUid.current = uid;
  useEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);
  const [, render] = useState(0);
  const key = chatId ? keyFor(uid, chatId) : '';
  const draft = key ? cache.current.get(key) ?? read(key) : '';
  const setDraft = useCallback((update: SetStateAction<string>) => {
    if (!key || !active.current || currentUid.current !== uid) return;
    const previous = cache.current.get(key) ?? read(key);
    const next = (typeof update === 'function' ? update(previous) : update).slice(0, MAX_MESSAGE_CONTENT_LENGTH);
    cache.current.set(key, next);
    try {
      if (next) sessionStorage.setItem(key, next);
      else sessionStorage.removeItem(key);
    } catch { /* Private mode / quota: the in-memory draft still works. */ }
    render((value) => value + 1);
  }, [key, uid]);
  return [draft, setDraft] as const;
}
