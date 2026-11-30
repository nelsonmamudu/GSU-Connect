// Local only: a fake storage stands in for the browser. No DOM, no network.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  collapsedCardsKey,
  readCollapsedCards,
  toggleCollapsedCard,
} from '../src/utils/collapsedCards';

const fakeStorage = (initial: Record<string, string> = {}) => {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (key: string) => (data.has(key) ? (data.get(key) as string) : null),
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
  };
};

test('a closed card is still closed for the next mount', () => {
  const storage = fakeStorage();
  const uid = 'user-1';

  const closed = toggleCollapsedCard(storage, uid, readCollapsedCards(storage, uid), 'community_dept_SLT');
  assert.equal(closed.community_dept_SLT, true);

  // Remounting the view (tab switch, reload) reads the saved state back.
  const reopened = readCollapsedCards(storage, uid);
  assert.deepEqual(reopened, { community_dept_SLT: true });

  // Opening it again clears the flag and is saved too.
  const opened = toggleCollapsedCard(storage, uid, reopened, 'community_dept_SLT');
  assert.equal(opened.community_dept_SLT, false);
  assert.deepEqual(readCollapsedCards(storage, uid), { community_dept_SLT: false });
});

test('cards collapse independently of one another', () => {
  const storage = fakeStorage();
  const uid = 'user-1';
  let state = readCollapsedCards(storage, uid);
  state = toggleCollapsedCard(storage, uid, state, 'community_dept_SLT');
  state = toggleCollapsedCard(storage, uid, state, 'community_dept_SLT::level');

  assert.deepEqual(readCollapsedCards(storage, uid), {
    community_dept_SLT: true,
    'community_dept_SLT::level': true,
  });
});

test('collapse state is per account', () => {
  const storage = fakeStorage();
  toggleCollapsedCard(storage, 'user-1', {}, 'community_special');
  assert.equal(readCollapsedCards(storage, 'user-1').community_special, true);
  assert.deepEqual(readCollapsedCards(storage, 'user-2'), {});
});

test('damaged or foreign storage never breaks the list', () => {
  const storage = fakeStorage({
    [collapsedCardsKey('user-1')]: '{"ok":true,"bad":"yes"}',
    [collapsedCardsKey('user-2')]: 'not json',
    [collapsedCardsKey('user-3')]: '[true,false]',
  });
  assert.deepEqual(readCollapsedCards(storage, 'user-1'), { ok: true });
  assert.deepEqual(readCollapsedCards(storage, 'user-2'), {});
  assert.deepEqual(readCollapsedCards(storage, 'user-3'), {});
  assert.deepEqual(readCollapsedCards(undefined, 'user-1'), {});
});

test('a storage that refuses writes still toggles in memory', () => {
  const storage = {
    getItem: () => null,
    setItem: () => {
      throw new Error('QuotaExceededError');
    },
  };
  const next = toggleCollapsedCard(storage, 'user-1', { a: true }, 'a');
  assert.equal(next.a, false);
});
