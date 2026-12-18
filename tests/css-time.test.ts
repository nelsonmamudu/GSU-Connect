import test from 'node:test';
import assert from 'node:assert/strict';
import { cssTimeToMs } from '../src/lib/cssTime';

test('cssTimeToMs converts CSS milliseconds and seconds for WAAPI', () => {
  assert.equal(cssTimeToMs('430ms'), 430);
  assert.equal(cssTimeToMs('.43s'), 430);
});

test('cssTimeToMs uses the fallback for empty or invalid values', () => {
  assert.equal(cssTimeToMs('', 430), 430);
  assert.equal(cssTimeToMs('not-a-time', 430), 430);
});
