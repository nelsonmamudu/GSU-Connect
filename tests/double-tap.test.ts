import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DOUBLE_TAP_WINDOW_MS,
  HEART_VISIBLE_MS,
  MAX_TAP_DRIFT_PX,
  MAX_TAP_MS,
} from '../src/lib/useDoubleTap';

/**
 * The gesture itself is exercised in the browser pass; these pin the numbers so
 * they cannot drift into "feels about right" territory. The window is the one
 * that matters: too short and a normal double tap is missed, too long and two
 * deliberate separate taps register as a like the student never asked for.
 */
test('double-tap window sits inside the range a real double tap lands in', () => {
  // Apple's own double-tap recognisers use ~300ms; below ~200ms is unreliable
  // for real fingers, and above ~400ms separate taps start pairing.
  assert.ok(DOUBLE_TAP_WINDOW_MS >= 200, 'window must not be tighter than a human double tap');
  assert.ok(DOUBLE_TAP_WINDOW_MS <= 400, 'window must not swallow two deliberate separate taps');
});

test('a press that rests is not counted as a tap', () => {
  // Long-press belongs to the message/post menu, not to this gesture.
  assert.ok(MAX_TAP_MS < DOUBLE_TAP_WINDOW_MS * 3);
  assert.ok(MAX_TAP_MS <= 800);
});

test('tap drift stays small enough to mean "the same spot"', () => {
  // Two taps either side of a card are two taps, not one gesture.
  assert.ok(MAX_TAP_DRIFT_PX > 0);
  assert.ok(MAX_TAP_DRIFT_PX <= 60, 'a 92px confirmation heart should not span two unrelated taps');
});

test('the confirmation heart outlives the tap window', () => {
  // If the heart vanished faster than the window, a second double tap could
  // start after the animation had already gone and look like nothing happened.
  assert.ok(HEART_VISIBLE_MS > DOUBLE_TAP_WINDOW_MS);
  assert.ok(HEART_VISIBLE_MS >= 500, 'too short to see');
  assert.ok(HEART_VISIBLE_MS <= 1200, 'a confirmation that lingers becomes clutter');
});
