/** Shared key prefix, also used by auth cleanup without loading the chat UI. */
export const OUTBOX_PREFIX = 'gsu_text_outbox_';
export const OUTBOX_OWNER_KEY = 'gsu_current_outbox_owner';

/** Clear all queued text at sign-out, or everything belonging to other users. */
export function clearOtherTextOutboxes(ownerId?: string, storage?: Storage): void {
  try {
    const target = storage ?? localStorage;
    const keep = ownerId ? `${OUTBOX_PREFIX}${encodeURIComponent(ownerId)}` : null;
    // Invalidate old managers before removing their data, including in other tabs.
    try { target.setItem(OUTBOX_OWNER_KEY, ownerId || ''); } catch { /* Still attempt to remove queued text. */ }
    const keys: string[] = [];
    for (let i = 0; i < target.length; i += 1) {
      const key = target.key(i);
      if (key?.startsWith(OUTBOX_PREFIX) && key !== keep) keys.push(key);
    }
    keys.forEach((key) => {
      target.removeItem(key);
      // A different tab may be in the middle of a locked write. Clean again
      // after that write finishes, unless this owner has signed back in since.
      if (typeof navigator !== 'undefined' && navigator.locks) {
        let priorOwner: string;
        try { priorOwner = decodeURIComponent(key.slice(OUTBOX_PREFIX.length)); }
        catch { return; }
        void navigator.locks.request(`${OUTBOX_PREFIX}${priorOwner}_store`, () => {
          if (target.getItem(OUTBOX_OWNER_KEY) !== priorOwner) target.removeItem(key);
        }).catch(() => undefined);
      }
    });
  } catch {
    // Storage can be unavailable in private browsing. Do not interrupt sign-out.
  }
}
