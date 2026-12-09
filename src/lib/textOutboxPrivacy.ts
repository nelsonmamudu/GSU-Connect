/** Shared key prefix, also used by auth cleanup without loading the chat UI. */
export const OUTBOX_PREFIX = 'gsu_text_outbox_';

/** Clear all queued text at sign-out, or everything belonging to other users. */
export function clearOtherTextOutboxes(ownerId?: string, storage?: Storage): void {
  try {
    const target = storage ?? localStorage;
    const keep = ownerId ? `${OUTBOX_PREFIX}${encodeURIComponent(ownerId)}` : null;
    const keys: string[] = [];
    for (let i = 0; i < target.length; i += 1) {
      const key = target.key(i);
      if (key?.startsWith(OUTBOX_PREFIX) && key !== keep) keys.push(key);
    }
    keys.forEach((key) => target.removeItem(key));
  } catch {
    // Storage can be unavailable in private browsing. Do not interrupt sign-out.
  }
}
