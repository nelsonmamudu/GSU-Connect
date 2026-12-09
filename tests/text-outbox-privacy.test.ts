import test from 'node:test';
import assert from 'node:assert/strict';
import {clearOtherTextOutboxes, OUTBOX_PREFIX} from '../src/lib/textOutboxPrivacy';

class MemoryStorage implements Storage {
  data = new Map<string, string>();
  get length() { return this.data.size; }
  clear() { this.data.clear(); }
  getItem(key: string) { return this.data.get(key) ?? null; }
  key(index: number) { return [...this.data.keys()][index] ?? null; }
  removeItem(key: string) { this.data.delete(key); }
  setItem(key: string, value: string) { this.data.set(key, value); }
}

test('account change removes other accounts and sign-out removes all queues', () => {
  const storage = new MemoryStorage();
  storage.setItem(`${OUTBOX_PREFIX}alice`, 'private');
  storage.setItem(`${OUTBOX_PREFIX}bob`, 'private');
  storage.setItem('unrelated', 'preserved');
  clearOtherTextOutboxes('bob', storage);
  assert.equal(storage.getItem(`${OUTBOX_PREFIX}alice`), null);
  assert.equal(storage.getItem(`${OUTBOX_PREFIX}bob`), 'private');
  clearOtherTextOutboxes(undefined, storage);
  assert.equal(storage.getItem(`${OUTBOX_PREFIX}bob`), null);
  assert.equal(storage.getItem('unrelated'), 'preserved');
});
