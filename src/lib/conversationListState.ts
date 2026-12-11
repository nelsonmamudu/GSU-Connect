import { useSyncExternalStore } from 'react';

type ListState = { archived: string[]; unread: string[]; deleted: Record<string, number> };
const empty = (): ListState => ({ archived: [], unread: [], deleted: {} });
const cache = new Map<string, ListState>();
const listeners = new Set<() => void>();
const key = (uid: string) => `gsu_conversation_list_${uid}`;
const ids = (value: unknown): string[] => Array.isArray(value) ? [...new Set(value.filter((v): v is string => typeof v === 'string'))] : [];
export function parseConversationListState(raw: string | null, legacyArchive: string | null = null): ListState {
  try {
    if (!raw) return { ...empty(), archived: ids(JSON.parse(legacyArchive || '[]')) };
    const value = JSON.parse(raw);
    if (!value || typeof value !== 'object') return empty();
    const deleted: Record<string, number> = {};
    for (const [id, ms] of Object.entries(value.deleted || {})) {
      if (typeof ms === 'number' && Number.isFinite(ms) && ms >= 0) Object.defineProperty(deleted, id, {value: ms, enumerable: true, writable: true, configurable: true});
    }
    return { archived: ids(value.archived), unread: ids(value.unread), deleted };
  } catch { return empty(); }
}
export function getConversationListState(uid: string): ListState {
  if (!cache.has(uid)) {
    let state = empty();
    try { state = parseConversationListState(localStorage.getItem(key(uid)), localStorage.getItem(`gsu_archived_chats_${uid}`)); } catch { /* Memory-only when storage is blocked. */ }
    cache.set(uid, state);
  }
  return cache.get(uid)!;
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (!event.key || event.key.startsWith('gsu_conversation_list_') || event.key.startsWith('gsu_archived_chats_')) {
      cache.clear(); listener();
    }
  };
  window.addEventListener('storage', onStorage);
  return () => { listeners.delete(listener); window.removeEventListener('storage', onStorage); };
}
/** Per-account device preferences, never a substitute for deleting server data. */
export function updateConversationListState(uid: string, update: (state: ListState) => ListState): boolean {
  const next = update(getConversationListState(uid));
  cache.set(uid, next);
  let persisted = true;
  try { localStorage.setItem(key(uid), JSON.stringify(next)); } catch { persisted = false; }
  listeners.forEach(listener => listener());
  return persisted;
}
export function useConversationListState(uid: string) {
  return useSyncExternalStore(subscribe, () => getConversationListState(uid), () => getConversationListState(uid));
}
export function isConversationHidden(state: ListState, chatId: string, lastMessageMs: number): boolean {
  return Object.hasOwn(state.deleted, chatId) && lastMessageMs <= state.deleted[chatId];
}
export function clearConversationReminder(uid: string, chatId: string): void {
  const state = getConversationListState(uid);
  if (!state.unread.includes(chatId) && !Object.hasOwn(state.deleted, chatId)) return;
  updateConversationListState(uid, previous => {
    const deleted = { ...previous.deleted }; delete deleted[chatId];
    return { ...previous, unread: previous.unread.filter(id => id !== chatId), deleted };
  });
}
