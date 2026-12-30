import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HOT_MIN_REACTIONS,
  HOT_WINDOW_MINUTES,
  HOT_WINDOW_MS,
  countRecentReactions,
  hotChipLabel,
  hotReactionCounts,
  hotWindowLabel,
  isHotPost,
} from '../src/lib/hotPosts';

/**
 * The HOT chip is reaction velocity: fifteen reactions inside six hours. These
 * tests pin both boundaries — the count and the clock — because "hot" that
 * lingers past its window, or appears at fourteen, is a different product.
 */

const NOW = Date.UTC(2026, 11, 23, 20, 0, 0);
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

/** `n` reaction moments, one minute apart, the newest a minute ago. */
function reactions(count: number, { ageOfNewestMs = MINUTE, spacingMs = MINUTE } = {}): number[] {
  return Array.from({ length: count }, (_, i) => NOW - ageOfNewestMs - i * spacingMs);
}

test('the two numbers live in one place: fifteen reactions, six hours', () => {
  assert.equal(HOT_MIN_REACTIONS, 15);
  assert.equal(HOT_WINDOW_MS, 6 * HOUR);
  assert.equal(HOT_WINDOW_MINUTES, 360);
});

test('the count boundary: fourteen reactions is not hot, fifteen is', () => {
  assert.equal(isHotPost(reactions(14), NOW), false);
  assert.equal(isHotPost(reactions(15), NOW), true);
  assert.equal(countRecentReactions(reactions(14), NOW), 14);
  assert.equal(countRecentReactions(reactions(15), NOW), 15);
});

test('the clock boundary: six hours old is outside, a millisecond younger is inside', () => {
  const justInside = [NOW - HOT_WINDOW_MS + 1];
  const exactly = [NOW - HOT_WINDOW_MS];
  const justOutside = [NOW - HOT_WINDOW_MS - 1];

  assert.equal(countRecentReactions(justInside, NOW), 1);
  assert.equal(countRecentReactions(exactly, NOW), 0);
  assert.equal(countRecentReactions(justOutside, NOW), 0);
});

test('a chip goes when the window rolls past the fifteenth-newest reaction', () => {
  // Fifteen reactions: the oldest is the one that edges the post back under
  // the threshold, so the post is hot until that moment — and not after it.
  const times = Array.from({ length: 15 }, (_, i) => NOW - i * MINUTE);
  const oldest = times[14];

  assert.equal(isHotPost(times, NOW), true);
  assert.equal(isHotPost(times, oldest + HOT_WINDOW_MS - 1), true);
  assert.equal(isHotPost(times, oldest + HOT_WINDOW_MS), false);
  assert.equal(isHotPost(times, oldest + HOT_WINDOW_MS + HOUR), false);
});

test('yesterday s reactions never count, however many there were', () => {
  const yesterday = reactions(40, { ageOfNewestMs: 25 * HOUR });
  assert.equal(countRecentReactions(yesterday, NOW), 0);
  assert.equal(isHotPost(yesterday, NOW), false);

  // Fourteen fresh plus forty old is still fourteen.
  assert.equal(isHotPost([...yesterday, ...reactions(14)], NOW), false);
  assert.equal(isHotPost([...yesterday, ...reactions(15)], NOW), true);
});

test('the chip counts reaction moments only — nothing else is an input', () => {
  // The signature is the rule: a list of reaction times and a clock. Comments
  // and views have no way in, which is why a post with 300 comments and one
  // reaction is not hot.
  assert.equal(countRecentReactions.length, 2);
  assert.equal(isHotPost([], NOW), false);
});

test('per-post counts only carry the posts that are actually hot', () => {
  const hot = hotReactionCounts(
    {
      hot: reactions(18),
      borderline: reactions(15),
      quiet: reactions(14),
      stale: reactions(30, { ageOfNewestMs: 7 * HOUR }),
    },
    NOW,
  );

  assert.deepEqual([...hot.keys()].sort(), ['borderline', 'hot']);
  assert.equal(hot.get('hot'), 18);
  assert.equal(hot.get('borderline'), 15);
  assert.equal(hot.has('quiet'), false);
  assert.equal(hot.has('stale'), false);
});

test('the screen reader hears the rule, not just the word', () => {
  assert.equal(hotWindowLabel(), '6 hours');
  assert.equal(hotChipLabel(18), 'Hot: 18 reactions in the last 6 hours');
});
