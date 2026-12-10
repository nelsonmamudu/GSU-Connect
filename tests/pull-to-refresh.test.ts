import test from 'node:test';
import assert from 'node:assert/strict';
import { MAX_PULL_PX, TRIGGER_PX } from '../src/lib/usePullToRefresh';
import { rubberBand } from '../src/lib/usePullToRefresh';

/**
 * The pull has to feel linear under the finger until it is armed, then resist.
 * These pin the curve rather than the pixels, so a later tweak cannot quietly
 * make an accidental nudge reload the feed.
 */
test('the pull tracks the finger exactly until it is armed', () => {
  assert.equal(rubberBand(0), 0);
  assert.equal(rubberBand(10), 10);
  assert.equal(rubberBand(TRIGGER_PX), TRIGGER_PX);
  // Negative movement is not a pull at all.
  assert.equal(rubberBand(-40), 0);
});

test('past the trigger the pull resists instead of running away', () => {
  const past = TRIGGER_PX + 200;
  const damped = rubberBand(past);
  assert.ok(damped > TRIGGER_PX, 'still moves once armed');
  assert.ok(damped < past, 'but travels less than the finger');
});

test('the pull is capped so the surface cannot be dragged off screen', () => {
  assert.equal(rubberBand(100_000), MAX_PULL_PX);
  assert.ok(MAX_PULL_PX > TRIGGER_PX, 'there is room past the arm point to feel the resistance');
});

test('the trigger distance is reachable but not accidental', () => {
  // Shorter than ~48px fires on a scroll nudge; longer than ~120px is a chore.
  assert.ok(TRIGGER_PX >= 48, 'too easy to trip by accident');
  assert.ok(TRIGGER_PX <= 120, 'too far to be worth doing');
});

/**
 * The gesture belongs to the root tabs only. A chat thread has its own
 * bottom-anchored scroller (pulling would fight it) and a pushed screen must
 * keep its scroll position where the student left it.
 */
test('the refresh is limited to root tabs', async () => {
  const { pullToRefreshEnabled } = await import('../src/lib/usePullToRefresh');
  assert.equal(pullToRefreshEnabled({ adminOpen: false, inChatThread: false, postOpen: false }), true);
  assert.equal(pullToRefreshEnabled({ adminOpen: false, inChatThread: false, postOpen: true }), false);
  assert.equal(pullToRefreshEnabled({ adminOpen: false, inChatThread: true, postOpen: false }), false);
  assert.equal(pullToRefreshEnabled({ adminOpen: true, inChatThread: false, postOpen: false }), false);
});

/**
 * The pill above the feed says "N new posts", so N has to be right. A burst of
 * three arrivals is three, not one; a post whose old anchor has vanished must
 * not invent a number.
 */
test('the new-posts pill counts every arrival, not just the head', async () => {
  const { countArrivedSince } = await import('../src/lib/feedFreshness');
  const list = [{ id: 'c' }, { id: 'b' }, { id: 'a' }];
  assert.equal(countArrivedSince(list, 'a'), 2, 'two posts landed above the old head');
  assert.equal(countArrivedSince(list, 'c'), 1, 'one new post since it was last the head');
  assert.equal(countArrivedSince(list, 'gone'), 1, 'no anchor means under-report, never invent');
});
