import test from 'node:test';
import assert from 'node:assert/strict';
import { catalogueFor, cleanTypedCode, preselectedCodes } from '../src/lib/courseCatalogue';

// A minimal localStorage: the flow's store is device state, so the tests give
// it a device. `window` has to exist before the module is read.
const store = new Map<string, string>();
(globalThis as unknown as { window: unknown }).window = {
  localStorage: {
    getItem: (key: string) => (store.has(key) ? store.get(key)! : null),
    setItem: (key: string, value: string) => void store.set(key, value),
    removeItem: (key: string) => void store.delete(key),
  },
};

const { FEED_SETUP_STEPS, feedSetupEntry, markFeedSetupDone, needsFeedSetup, readFeedSetup, writeFeedSetup, connectedUids } =
  await import('../src/lib/feedSetup');

test('the register answers only for the level asked, and never invents a course', () => {
  const second = catalogueFor('Computer Science', '200').map((course) => course.code);
  assert.deepEqual(second, ['CSC 201', 'CSC 203', 'MTH 201', 'STA 211', 'GST 212', 'PHY 201']);
  // A department with no register is empty, not a guess.
  assert.deepEqual(catalogueFor('Medicine', '200'), []);
  // The level arrives from sign-up as either “200L” or “200”.
  assert.equal(catalogueFor('Computer Science', '200L').length, 6);
});

test('the step opens with the whole year ticked, plus anything already on the profile', () => {
  const codes = preselectedCodes('Computer Science', '300', ['csc 101', 'CSC 301']);
  assert.ok(codes.includes('CSC 301'));
  assert.ok(codes.includes('CSC 101'), 'a course already on the profile stays');
  assert.equal(new Set(codes).size, codes.length, 'no duplicates');
});

test('a typed code is cleaned, never stored as the student typed it', () => {
  assert.equal(cleanTypedCode('  csc 401 '), 'CSC 401');
  assert.equal(cleanTypedCode('mth-201!'), 'MTH-201');
  assert.ok(cleanTypedCode('x'.repeat(60)).length <= 20);
});

test('the flow asks once: finishing it stops it asking again', () => {
  store.clear();
  assert.equal(needsFeedSetup(''), true, 'a fresh phone gets the flow');
  markFeedSetupDone({ courses: ['CSC 201'] });
  assert.equal(needsFeedSetup(''), false);
  assert.equal(needsFeedSetup('?setup=1'), true, 'Settings can reopen it');
  assert.equal(needsFeedSetup('?setup=camera'), true, 'or open one screen');
});

test('every screen the flow can open on survives a round trip', () => {
  for (const step of FEED_SETUP_STEPS) {
    assert.equal(feedSetupEntry(`?setup=${step}`), step);
  }
  assert.equal(feedSetupEntry('?setup=nonsense'), undefined);
  assert.equal(feedSetupEntry(''), undefined);
});

test('connections are the graph Home reads back', () => {
  store.clear();
  writeFeedSetup({ connections: ['uid-a', 'uid-b'] });
  assert.deepEqual(connectedUids(), ['uid-a', 'uid-b']);
  assert.deepEqual(readFeedSetup().interests, []);
});

test('a corrupted store is treated as a fresh phone, not as a crash', () => {
  store.set('gsu:feed-setup', '{not json');
  const read = readFeedSetup();
  assert.equal(read.done, false);
  assert.deepEqual(read.connections, []);
});
