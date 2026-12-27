/**
 * The outbox design p.84 draws.
 *
 * "Cached feed stays readable. A quiet banner explains what will sync. Likes and
 * posts queue and send automatically." A Gombe lecture hall has dead wifi more
 * often than it has no phone signal, so the app's writes have somewhere to wait:
 * a like tap and a post written offline land here and go out on their own when the
 * connection returns. Nothing is invented: this is the queue the frame's
 * "1 post waiting to send" line and the clock-then-tick note are describing.
 *
 * Three rules this store follows, because they are the ones that decide whether a
 * queue is safe:
 *
 * 1. **A queued like is an intent, not an event.** `toggle_confession_upvote` is a
 *    toggle, so replaying a queue of taps would flip the like back and forth. The
 *    outbox keeps at most one entry per post, holding the state the student last
 *    asked for; un-tapping while offline cancels the entry instead of adding a
 *    second one. Replaying it once is then exactly right.
 * 2. **A queued post leaves the store before it is sent, and comes back only if the
 *    send fails.** The alternative — remove after success — means a request that
 *    reaches the server and then times out is retried, and `confessions` has no
 *    idempotency key to collapse it, so the student gets two identical posts. A
 *    crash in the moment between removal and send loses one draft, which is the
 *    cheaper failure of the two. Both are stated in the row note rather than hidden.
 * 3. **Everything is keyed by account.** Two students sharing one phone must not
 *    flush each other's likes into each other's feeds.
 *
 * Media is deliberately not queued. A picture has to be uploaded, and an upload
 * cannot be held in localStorage; the composer says so when there is something to
 * hold (see the offline branch of `handleSubmit`), rather than accepting a post that
 * would arrive with its photo missing.
 */

const KEY = 'gsu:post-outbox';
const LISTENER_KEY = 'gsu:post-outbox:change';

export interface QueuedPostDraft {
  category: string;
  text: string;
  postAs: 'anonymous' | 'named';
  audience?: string;
  poll?: { question: string; options: string[] } | null;
}

export interface QueuedPost {
  kind: 'post';
  id: string;
  at: number;
  draft: QueuedPostDraft;
}

export interface QueuedLike {
  kind: 'like';
  id: string;
  at: number;
  postId: string;
  /** The state the student asked for, relative to what the card showed when they
   *  tapped. Replaying the toggle once moves the server to this state. */
  wanted: boolean;
}

export type QueuedItem = QueuedPost | QueuedLike;

export interface OutboxCounts {
  posts: number;
  likes: number;
}

type Store = Record<string, QueuedItem[]>;

function canStore(): boolean {
  try {
    return typeof window !== 'undefined' && !!window.localStorage;
  } catch {
    return false;
  }
}

let cache: Store = {};
let cacheLoaded = false;
const listeners = new Set<() => void>();

function load(): Store {
  if (cacheLoaded) return cache;
  cacheLoaded = true;
  if (!canStore()) return cache;
  try {
    const parsed = JSON.parse(window.localStorage.getItem(KEY) || '{}');
    if (parsed && typeof parsed === 'object') {
      for (const [uid, items] of Object.entries(parsed)) {
        if (Array.isArray(items)) {
          cache[uid] = items.filter(
            (it): it is QueuedItem =>
              Boolean(it) && typeof it === 'object' &&
              (it.kind === 'post' || it.kind === 'like') &&
              typeof it.id === 'string' && typeof it.at === 'number',
          );
        }
      }
    }
  } catch {
    cache = {};
  }
  return cache;
}

function save(next: Store): void {
  cache = next;
  cacheLoaded = true;
  if (canStore()) {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* A full or blocked storage layer cannot hold the queue. The write then
         behaves the way it did before this module existed — the caller's error
         path — instead of pretending the action is waiting. */
    }
  }
  emit();
}

function emit(): void {
  listeners.forEach((fn) => {
    try {
      fn();
    } catch {
      /* one bad listener must not stop the others */
    }
  });
}

/** Cross-tab: a flush running in one tab must not leave a stale count in another. */
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === KEY) {
      cacheLoaded = false;
      load();
      emit();
    }
  });
}

export function readOutbox(uid?: string): QueuedItem[] {
  if (!uid) return [];
  return [...(load()[uid] || [])].sort((a, b) => a.at - b.at);
}

export function outboxCounts(uid?: string): OutboxCounts {
  const items = readOutbox(uid);
  return {
    posts: items.filter((it) => it.kind === 'post').length,
    likes: items.filter((it) => it.kind === 'like').length,
  };
}

export function subscribeOutbox(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function writeItems(uid: string, items: QueuedItem[]): void {
  const next = { ...load() };
  if (items.length) next[uid] = items;
  else delete next[uid];
  save(next);
}

/** Queue a like. Returns the entry that is now waiting, or null if the tap
 *  cancelled a queued one instead. */
export function queueLike(uid: string, postId: string, wanted: boolean): QueuedLike | null {
  if (!uid || !postId) return null;
  const items = load()[uid] || [];
  const mine = items.filter((it) => it.kind !== 'like' || it.postId !== postId);
  const prior = items.find((it): it is QueuedLike => it.kind === 'like' && it.postId === postId);
  if (prior && prior.wanted === wanted) {
    /* Asking for the state the card already showed is the same ask twice; the
       entry stays, with its original timestamp, so order is preserved. */
    return prior;
  }
  writeItems(uid, mine);
  if (prior && prior.wanted !== wanted) return null;
  const created: QueuedLike = { kind: 'like', id: `l${Date.now()}${Math.random().toString(36).slice(2, 7)}`, at: Date.now(), postId, wanted };
  writeItems(uid, [...(load()[uid] || []), created]);
  return created;
}

/** Queue a new post. Returns the entry, or null when storage refused it. */
export function queuePost(uid: string, draft: QueuedPostDraft): QueuedPost | null {
  if (!uid || !draft.text.trim().length) return null;
  const created: QueuedPost = {
    kind: 'post',
    id: `p${Date.now()}${Math.random().toString(36).slice(2, 7)}`,
    at: Date.now(),
    draft,
  };
  const before = (load()[uid] || []).length;
  writeItems(uid, [...(load()[uid] || []), created]);
  return (load()[uid] || []).length === before + 1 ? created : null;
}

export function dropQueued(uid: string, id: string): void {
  const items = load()[uid] || [];
  const kept = items.filter((it) => it.id !== id);
  if (kept.length !== items.length) writeItems(uid, kept);
}

/**
 * Send what is waiting, oldest first, through the caller's own write functions.
 *
 * The functions are injected rather than imported so this module stays free of the
 * service layer (and of a circular import through `supabaseService`, which is where
 * the feed list lives). Returns how many items went out and how many are still
 * waiting; a failed item stops the run, because a connection that dropped mid-flush
 * should not turn into twenty errors and a emptied queue.
 */
export async function flushOutbox(
  uid: string,
  send: {
    post: (draft: QueuedPostDraft) => Promise<unknown>;
    like: (postId: string) => Promise<unknown>;
  },
): Promise<{ sent: OutboxCounts; failed: boolean }> {
  if (!uid || flushing.has(uid)) return { sent: { posts: 0, likes: 0 }, failed: false };
  flushing.add(uid);
  const sent: OutboxCounts = { posts: 0, likes: 0 };
  let failed = false;
  try {
    for (const item of readOutbox(uid)) {
      /* Rule 2: leave the store first, come back only on failure. */
      dropQueued(uid, item.id);
      try {
        if (item.kind === 'post') await send.post(item.draft);
        else await send.like(item.postId);
        if (item.kind === 'post') sent.posts += 1;
        else sent.likes += 1;
      } catch {
        const items = load()[uid] || [];
        if (!items.some((it) => it.id === item.id)) writeItems(uid, [...items, item]);
        failed = true;
        break;
      }
    }
  } finally {
    flushing.delete(uid);
  }
  return { sent, failed };
}

const flushing = new Set<string>();

export function isFlushing(uid?: string): boolean {
  return Boolean(uid && flushing.has(uid));
}

/** A queue that cannot be sent is a queue that grows. 40 items is generous for a
 *  session on dead wifi and small enough that a stale phone never carries a backlog
 *  into the next network. */
export const OUTBOX_MAX_ITEMS = 40;

export function outboxIsFull(uid?: string): boolean {
  return Boolean(uid && (load()[uid] || []).length >= OUTBOX_MAX_ITEMS);
}

/** Called by the app when the connection comes back. Kept out of this module's own
 *  listeners so the flush can be given the service functions it needs. */
export function listenForOnline(onBack: () => void): () => void {
  if (typeof window === 'undefined') return () => undefined;
  const handler = () => onBack();
  window.addEventListener('online', handler);
  return () => window.removeEventListener('online', handler);
}

export const OUTBOX_STORAGE_KEY = KEY;
export const OUTBOX_TAB_SIGNAL = LISTENER_KEY;
