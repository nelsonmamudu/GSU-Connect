import type { ReplyTarget } from '../types';
import { OUTBOX_OWNER_KEY, OUTBOX_PREFIX } from './textOutboxPrivacy';

/** Pending text is stored locally until it is accepted or the user deletes it. */
export interface OutboxMessage {
  id: string;
  chatId: string;
  text: string;
  replyTo: ReplyTarget | null;
  createdAt: number;
  attempts: number;
  nextAttemptAt: number;
  state: 'waiting' | 'sending' | 'failed';
}

export const OUTBOX_MAX_MESSAGES = 50;
export const OUTBOX_MAX_TEXT_LENGTH = 2000; // The existing database limit.
const MAX_ATTEMPTS = 3;
const RETRY_BASE_MS = 1500;

type LockProvider = Pick<LockManager, 'request'>;
interface Options {
  ownerId: string;
  send: (message: OutboxMessage) => Promise<void>;
  storage?: Storage;
  locks?: LockProvider;
  online?: () => boolean;
}

/**
 * The storage lock makes writes atomic across tabs. The separate chat lock is
 * held across the request, so two tabs cannot flush the same chat concurrently.
 * Fail closed if locks or storage are unavailable instead of claiming a message
 * was saved when it was not. Message IDs make an interrupted request retryable.
 */
export class TextOutbox {
  private readonly key: string;
  private readonly storage: Storage;
  private readonly locks: LockProvider | undefined;
  private readonly online: () => boolean;
  private readonly listeners = new Set<() => void>();
  private readonly timers = new Map<string, ReturnType<typeof setTimeout>>();
  private stopped = false;
  private readonly ownerId: string;
  private readonly send: Options['send'];

  constructor(options: Options) {
    this.ownerId = options.ownerId;
    this.send = options.send;
    this.key = `${OUTBOX_PREFIX}${encodeURIComponent(options.ownerId)}`;
    this.storage = options.storage ?? localStorage;
    this.locks = options.locks ?? (typeof navigator === 'undefined' ? undefined : navigator.locks);
    this.online = options.online ?? (() => typeof navigator === 'undefined' || navigator.onLine);
  }

  private lock<T>(name: string, run: () => Promise<T> | T): Promise<T> {
    if (!this.locks) return Promise.reject(new Error('Offline message storage is not available in this browser. Your draft has been kept.'));
    return this.locks.request(`${OUTBOX_PREFIX}${this.ownerId}_${name}`, () => run());
  }

  private read(): OutboxMessage[] {
    const raw = this.storage.getItem(this.key);
    if (!raw) return [];
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) throw new Error('Could not read saved messages. Your draft has been kept.');
    return data as OutboxMessage[];
  }

  private write(items: OutboxMessage[]): void {
    const activeOwner = this.storage.getItem(OUTBOX_OWNER_KEY);
    if (activeOwner !== null && activeOwner !== this.ownerId) {
      throw new Error('Your account has changed. This message was not saved.');
    }
    if (items.length) this.storage.setItem(this.key, JSON.stringify(items));
    else this.storage.removeItem(this.key);
    this.notify();
  }

  private notify(): void { this.listeners.forEach((listener) => listener()); }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  snapshot(): OutboxMessage[] { return this.read(); }

  async enqueue(chatId: string, text: string, replyTo: ReplyTarget | null = null): Promise<OutboxMessage> {
    const trimmed = text.trim();
    if (!chatId || !trimmed || trimmed.length > OUTBOX_MAX_TEXT_LENGTH) {
      throw new Error(`Enter a message of up to ${OUTBOX_MAX_TEXT_LENGTH} characters.`);
    }
    const item: OutboxMessage = {
      id: crypto.randomUUID(), chatId, text: trimmed, replyTo, createdAt: Date.now(),
      attempts: 0, nextAttemptAt: 0, state: 'waiting',
    };
    await this.lock('store', () => {
      const items = this.read();
      if (items.length >= OUTBOX_MAX_MESSAGES) {
        throw new Error(`The outbox is full (${OUTBOX_MAX_MESSAGES} messages). Send or delete a waiting message, then try again.`);
      }
      this.write([...items, item]);
    });
    void this.flushChat(chatId);
    return item;
  }

  /** A request already in flight cannot safely be recalled. */
  async remove(id: string): Promise<boolean> {
    const chatId = this.read().find((entry) => entry.id === id)?.chatId;
    if (!chatId) return false;
    // Wait for any active send to settle before deciding whether it can be
    // deleted. A stale "sending" marker after a restart is then safe to remove.
    const removed = await this.lock(`flush_${chatId}`, () => this.lock('store', () => {
      const items = this.read();
      if (!items.some((entry) => entry.id === id)) return false;
      this.write(items.filter((entry) => entry.id !== id));
      return true;
    }));
    if (removed) void this.flushChat(chatId);
    return removed;
  }

  async retry(id: string): Promise<void> {
    let chatId = '';
    await this.lock('store', () => {
      const items = this.read();
      const item = items.find((entry) => entry.id === id);
      if (!item || item.state === 'sending') return;
      item.state = 'waiting'; item.attempts = 0; item.nextAttemptAt = 0;
      chatId = item.chatId;
      this.write(items);
    });
    if (chatId) void this.flushChat(chatId);
  }

  private schedule(chatId: string, delay: number): void {
    if (this.stopped || this.timers.has(chatId)) return;
    this.timers.set(chatId, setTimeout(() => {
      this.timers.delete(chatId);
      void this.flushChat(chatId);
    }, Math.max(0, delay)));
  }

  async flushChat(chatId: string): Promise<void> {
    if (this.stopped || !this.online()) return;
    try {
      await this.lock(`flush_${chatId}`, async () => {
        while (!this.stopped && this.online()) {
          let item: OutboxMessage | undefined;
          await this.lock('store', () => {
            const items = this.read();
            item = items.find((entry) => entry.chatId === chatId);
            if (!item || item.state === 'failed') return;
            if (item.nextAttemptAt > Date.now()) {
              this.schedule(chatId, item.nextAttemptAt - Date.now());
              item = undefined;
              return;
            }
            item.state = 'sending';
            this.write(items);
          });
          if (!item || item.state === 'failed') break;
          const sending: OutboxMessage = item;
          try {
            // Check the account again after taking the chat lock. A sign-out or
            // account change removes the entry and invalidates this manager.
            const activeOwner = this.storage.getItem(OUTBOX_OWNER_KEY);
            if (activeOwner !== null && activeOwner !== this.ownerId) break;
            await this.send(sending);
            await this.lock('store', () => {
              const items = this.read();
              if (items.some((entry) => entry.id === sending.id)) {
                this.write(items.filter((entry) => entry.id !== sending.id));
              }
            });
          } catch {
            await this.lock('store', () => {
              const items = this.read();
              const current = items.find((entry) => entry.id === sending.id);
              if (!current) return;
              current.attempts += 1;
              current.state = current.attempts >= MAX_ATTEMPTS ? 'failed' : 'waiting';
              current.nextAttemptAt = current.state === 'failed' ? 0 : Date.now() + RETRY_BASE_MS * 2 ** (current.attempts - 1);
              this.write(items);
              if (current.state === 'waiting') this.schedule(chatId, current.nextAttemptAt - Date.now());
            });
            break; // Later messages in this chat never pass the failed one.
          }
        }
      });
    } catch {
      // A storage or locking error leaves the queue intact. The UI can surface
      // errors from enqueue; a later explicit trigger may retry the flush.
    }
  }

  flushAll(): void {
    if (this.stopped || !this.online()) return;
    try {
      for (const chatId of new Set(this.read().map((entry) => entry.chatId))) void this.flushChat(chatId);
    } catch { /* keep corrupt or inaccessible storage untouched */ }
  }

  start(): () => void {
    this.stopped = false;
    const onOnline = () => this.flushAll();
    const onVisibility = () => { if (document.visibilityState === 'visible') this.flushAll(); };
    const onStorage = (event: StorageEvent) => { if (event.key === this.key || event.key === null) this.notify(); };
    window.addEventListener('online', onOnline);
    window.addEventListener('storage', onStorage);
    document.addEventListener('visibilitychange', onVisibility);
    this.flushAll();
    return () => {
      this.stopped = true;
      window.removeEventListener('online', onOnline);
      window.removeEventListener('storage', onStorage);
      document.removeEventListener('visibilitychange', onVisibility);
      this.timers.forEach(clearTimeout);
      this.timers.clear();
    };
  }
}
