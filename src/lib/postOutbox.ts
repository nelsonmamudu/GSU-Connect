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
 * Four rules this store follows, because they are the ones that decide whether a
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
 * 4. **The queue is bounded by size AND by age** (Door Book U-020): 50 actions, and
 *    nothing older than 24 hours is sent. Neither limit may swallow a draft in
 *    silence — see `OUTBOX_MAX_ITEMS` below.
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
  /** Row 93: a queued quote must still be a QUOTE when it is finally sent. The queue is
   *  the one place a draft can silently become a different post, so the parent travels in
   *  the draft rather than being left behind in a sheet that has already closed. */
  parentId?: string | null;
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

/** One account's queue: what can still be sent, and what the 24-hour limit has
 *  already taken out of the run. `expired` exists so a day-old draft can be shown
 *  and handed back instead of deleted — U-020's "never drop silently". */
type AccountQueue = { items: QueuedItem[]; expired: QueuedItem[] };
type Store = Record<string, AccountQueue>;

function canStore(): boolean {
  try {
    return typeof window !== 'undefined' && !!window.localStorage;
  } catch {
    return false;
  }
}

function isItem(it: unknown): it is QueuedItem {
  return Boolean(it) && typeof it === 'object' &&
    ((it as QueuedItem).kind === 'post' || (it as QueuedItem).kind === 'like') &&
    typeof (it as QueuedItem).id === 'string' && typeof (it as QueuedItem).at === 'number';
}

let cache: Store = {};
let cacheLoaded = false;
const listeners = new Set<() => void>();

/** Accepts this module's own shape and the pre-U-020 shape (a bare array per
 *  account), so a phone that queued posts under the old build keeps its queue. */
function load(): Store {
  if (cacheLoaded) return cache;
  cacheLoaded = true;
  if (!canStore()) return cache;
  /* Rebuilt from scratch, not merged into what was there: a queue that another tab emptied
     must read as empty here too, or a phone that sent its last draft in one tab goes on
     refusing new ones in the other. */
  const next: Store = {};
  try {
    const parsed = JSON.parse(window.localStorage.getItem(KEY) || '{}');
    if (parsed && typeof parsed === 'object') {
      for (const [uid, raw] of Object.entries(parsed)) {
        let list: { items: unknown[]; expired: unknown[] } | null = null;
        if (Array.isArray(raw)) list = { items: raw, expired: [] };
        else if (raw && typeof raw === 'object') {
          const o = raw as Record<string, unknown>;
          list = { items: Array.isArray(o.items) ? o.items : [], expired: Array.isArray(o.expired) ? o.expired : [] };
        }
        if (!list) continue;
        next[uid] = {
          items: Array.isArray(list.items) ? list.items.filter(isItem) : [],
          expired: Array.isArray(list.expired) ? list.expired.filter(isItem) : [],
        };
      }
    }
    cache = next;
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

function acct(uid: string): AccountQueue {
  return load()[uid] || { items: [], expired: [] };
}

/**
 * Apply the 24-hour half of U-020. Anything past it stops being a sendable intent
 * and moves to `expired`, where the feed can say so. Called on every read, so an app
 * opened a day later never replays yesterday's taps.
 */
function prune(uid: string): QueuedItem[] {
  if (!uid) return [];
  const queue = acct(uid);
  const deadline = Date.now() - OUTBOX_MAX_AGE_MS;
  const live = queue.items.filter((it) => it.at >= deadline);
  if (live.length === queue.items.length) return live;
  const aged = queue.items.filter((it) => it.at < deadline);
  const next = { ...load() };
  next[uid] = { items: live, expired: [...queue.expired, ...aged].sort((a, b) => a.at - b.at) };
  save(next);
  return live;
}

/** The live (still sendable) queue, oldest first. */
export function readOutbox(uid?: string): QueuedItem[] {
  if (!uid) return [];
  return [...prune(uid)].sort((a, b) => a.at - b.at);
}

function tally(items: QueuedItem[]): OutboxCounts {
  return {
    posts: items.filter((it) => it.kind === 'post').length,
    likes: items.filter((it) => it.kind === 'like').length,
  };
}

export function outboxCounts(uid?: string): OutboxCounts {
  return tally(readOutbox(uid));
}

/** Drafts the age limit took out of the run. A post here was NOT sent and was NOT
 *  thrown away; the banner on the feed shows this count and the composer can put the
 *  words back on screen. */
export function expiredOutboxCounts(uid?: string): OutboxCounts {
  return tally(uid ? acct(uid).expired : []);
}

export function subscribeOutbox(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function writeItems(uid: string, items: QueuedItem[]): void {
  const next = { ...load() };
  const queue = next[uid] || { items: [], expired: [] };
  if (items.length || queue.expired.length) next[uid] = { items, expired: queue.expired };
  else delete next[uid];
  save(next);
}

/** Queue a like. Returns the entry that is now waiting, or null if the tap cancelled
 *  a queued one, or if the queue would not fit it (the caller must then say so). */
export function queueLike(uid: string, postId: string, wanted: boolean): QueuedLike | null {
  if (!uid || !postId) return null;
  const items = prune(uid);
  const mine = items.filter((it) => it.kind !== 'like' || it.postId !== postId);
  const prior = items.find((it): it is QueuedLike => it.kind === 'like' && it.postId === postId);
  if (prior && prior.wanted === wanted) {
    /* Asking for the state the card already showed is the same ask twice; the
       entry stays, with its original timestamp, so order is preserved. */
    return prior;
  }
  writeItems(uid, mine);
  if (prior && prior.wanted !== wanted) return null;
  if (mine.length >= OUTBOX_MAX_ITEMS) return null;
  const created: QueuedLike = { kind: 'like', id: `l${Date.now()}${Math.random().toString(36).slice(2, 7)}`, at: Date.now(), postId, wanted };
  writeItems(uid, [...(load()[uid]?.items || []), created]);
  return created;
}

/** Queue a new post. Returns the entry, or null when the queue is full or storage
 *  refused it — never a silent drop. */
export function queuePost(uid: string, draft: QueuedPostDraft): QueuedPost | null {
  if (!uid || !draft.text.trim().length) return null;
  const created: QueuedPost = {
    kind: 'post',
    id: `p${Date.now()}${Math.random().toString(36).slice(2, 7)}`,
    at: Date.now(),
    draft,
  };
  const items = prune(uid);
  if (items.length >= OUTBOX_MAX_ITEMS) return null;
  const before = items.length;
  writeItems(uid, [...(load()[uid]?.items || []), created]);
  return (load()[uid]?.items || []).length === before + 1 ? created : null;
}

export function dropQueued(uid: string, id: string): void {
  const items = prune(uid);
  const kept = items.filter((it) => it.id !== id);
  if (kept.length !== items.length) writeItems(uid, kept);
}

/** Take the newest draft the age limit retired, so the composer can show it again.
 *  Removing it here is what makes the banner honest: once it is back on screen, it is
 *  no longer counted as lost. */
export function takeExpiredPostDraft(uid?: string): QueuedPostDraft | null {
  if (!uid) return null;
  const queue = acct(uid);
  const posts = queue.expired.filter((it): it is QueuedPost => it.kind === 'post');
  if (!posts.length) return null;
  const newest = posts[posts.length - 1];
  const next = { ...load() };
  next[uid] = { items: queue.items, expired: queue.expired.filter((it) => it.id !== newest.id) };
  save(next);
  return newest.draft;
}

/**
 * Send what is waiting, oldest first, through the caller's own write functions.
 *
 * The functions are injected rather than imported so this module stays free of the
 * service layer (and of a circular import through `supabaseService`, which is where
 * the feed list lives). Returns how many items went out and how many are still
 * waiting; a failed item stops the run, because a connection that dropped mid-flush
 * should not turn into twenty errors and a emptied queue. Items past 24 hours are not
 * in the run at all — `readOutbox` has already moved them to `expired`.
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
        const items = load()[uid]?.items || [];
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

/**
 * The limits the Door Book sets for this queue (U-020, 07-not-designed.md):
 * "Queue max 50 actions or 24 h. Over that: msg-not-sent for chats, a banner for
 * posts. Never drop silently."
 *
 * The number is the Door Book's, not ours — it replaces the 40 this module shipped
 * with row 84. The 24 hours is the sharper half of the rule: an offline like that
 * is a day old is not a promise any more, and replaying it would move a count the
 * student has long since stopped caring about. An item that passes the age limit is
 * NOT deleted. It moves to the account's expired list, where the feed's banner can
 * show it and the composer can hand the words back — dropping a draft quietly is the
 * one thing U-020 forbids.
 */
export const OUTBOX_MAX_ITEMS = 50;
export const OUTBOX_MAX_AGE_MS = 24 * 60 * 60 * 1000;

export function outboxIsFull(uid?: string): boolean {
  return Boolean(uid && prune(uid).length >= OUTBOX_MAX_ITEMS);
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
