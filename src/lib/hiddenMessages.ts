import { useCallback, useRef, useState } from 'react';

const prefix = 'gsu_hidden_messages_v1:';
export const hiddenMessagesKey = (uid: string, chatId: string) => `${prefix}${encodeURIComponent(uid)}:${encodeURIComponent(chatId)}`;

export function readHiddenMessages(storage: Pick<Storage, 'getItem'> | undefined, key: string): Set<string> {
  try {
    const value: unknown = JSON.parse(storage?.getItem(key) || '[]');
    return new Set(Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string' && id.length > 0 && id.length <= 200).slice(0, 10000) : []);
  } catch { return new Set(); }
}

/** Delete-for-me is a device-local visibility choice, not a destructive server
 * operation. Persist IDs only, isolate both account and room, survive realtime
 * refreshes, and never send DELETE/PATCH or fabricate a shared tombstone. */
export function useHiddenMessages(uid: string, chatId: string | null) {
  const cache = useRef(new Map<string, Set<string>>());
  const activeUid = useRef(uid);
  activeUid.current = uid;
  const [, render] = useState(0);
  const key = chatId ? hiddenMessagesKey(uid, chatId) : '';
  const storage = () => { try { return window.localStorage; } catch { return undefined; } };
  if (!cache.current.has(key)) cache.current.set(key, key ? readHiddenMessages(storage(), key) : new Set());
  const hidden = cache.current.get(key)!;
  const hide = useCallback((id: string): boolean => {
    if (!key || activeUid.current !== uid || !id || id.length > 200) return false;
    const next = new Set(cache.current.get(key) ?? readHiddenMessages(storage(), key));
    if (next.size >= 10000 && !next.has(id)) throw new Error('This device has reached its hidden-message limit. No message was removed.');
    next.add(id);
    cache.current.set(key, next);
    let persisted = false;
    try {
      const local = storage();
      if (local) { local.setItem(key, JSON.stringify([...next])); persisted = true; }
    } catch { /* Still hidden for this mounted account; report persistence honestly. */ }
    render(v => v + 1);
    return persisted;
  }, [key, uid]);
  return {hidden, hide};
}
