import test from 'node:test';
import assert from 'node:assert/strict';
import {TextOutbox, OUTBOX_MAX_MESSAGES} from '../src/lib/textOutbox';
import {clearOtherTextOutboxes} from '../src/lib/textOutboxPrivacy';

class MemoryStorage implements Storage {
  private data = new Map<string, string>();
  get length() { return this.data.size; }
  clear() { this.data.clear(); }
  getItem(key: string) { return this.data.get(key) ?? null; }
  key(index: number) { return [...this.data.keys()][index] ?? null; }
  removeItem(key: string) { this.data.delete(key); }
  setItem(key: string, value: string) { this.data.set(key, value); }
}
// Serialise requests by name, like navigator.locks across tabs.
function locks(): Pick<LockManager, 'request'> {
  const tails = new Map<string, Promise<unknown>>();
  return {request: ((name: string, callback: () => unknown) => {
    const next = (tails.get(name) ?? Promise.resolve()).catch(() => {}).then(callback);
    tails.set(name, next);
    return next;
  }) as LockManager['request']};
}

test('offline messages survive a new manager and flush once in chat order', async () => {
  const storage = new MemoryStorage(); const sharedLocks = locks(); let online = false;
  const sent: string[] = [];
  const options = {ownerId: 'user-1', storage, locks: sharedLocks, online: () => online,
    send: async (item: {text: string}) => { sent.push(item.text); }};
  const first = new TextOutbox(options);
  for (const text of ['one', 'two', 'three']) await first.enqueue('room', text);
  const restored = new TextOutbox(options);
  assert.deepEqual(restored.snapshot().map(x => x.text), ['one', 'two', 'three']);
  online = true;
  await Promise.all([first.flushChat('room'), restored.flushChat('room')]);
  assert.deepEqual(sent, ['one', 'two', 'three']);
  assert.equal(restored.snapshot().length, 0);
});

test('queue is capped, scoped to the user and unsent messages can be removed', async () => {
  const storage = new MemoryStorage(); const sharedLocks = locks();
  const options = {storage, locks: sharedLocks, online: () => false, send: async () => {}};
  const alice = new TextOutbox({...options, ownerId: 'alice'});
  const bob = new TextOutbox({...options, ownerId: 'bob'});
  const first = await alice.enqueue('room', 'first');
  for (let i = 1; i < OUTBOX_MAX_MESSAGES; i++) await alice.enqueue('room', `message ${i}`);
  await assert.rejects(alice.enqueue('room', 'overflow'), /outbox is full/i);
  assert.equal(bob.snapshot().length, 0);
  assert.equal(await alice.remove(first.id), true);
  assert.equal(alice.snapshot().length, OUTBOX_MAX_MESSAGES - 1);
});

 test('an old manager cannot recreate a queue after sign-out or account switch', async () => {
  const storage = new MemoryStorage();
  const box = new TextOutbox({ownerId: 'alice', storage, locks: locks(), online: () => false, send: async () => {}});
  await box.enqueue('room', 'draft');
  clearOtherTextOutboxes(undefined, storage);
  await assert.rejects(box.enqueue('room', 'another'), /account has changed/i);
  assert.equal(box.snapshot().length, 0);
  clearOtherTextOutboxes('bob', storage);
  await assert.rejects(box.enqueue('room', 'another'), /account has changed/i);
});
