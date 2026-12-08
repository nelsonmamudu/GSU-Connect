import test from 'node:test';
import assert from 'node:assert/strict';
import {
  checkWorkspaceNativeSelects,
  scanSourceForNativeSelects,
} from '../scripts/check-native-selects.mjs';

test('check-native-selects passes across the entire src/ tree', () => {
  const violations = checkWorkspaceNativeSelects();
  assert.deepEqual(violations, []);
});

test('check-native-selects flags JSX <select> elements', () => {
  const bad = scanSourceForNativeSelects(
    `export function Demo() { return <select value="a"><option value="a">A</option></select>; }`,
  );
  assert.equal(bad.length, 1);
  assert.match(bad[0].reason, /native <select> is forbidden/);
});

test('check-native-selects honours select-allow comments and ignores SheetPicker/Select', () => {
  const allowed = scanSourceForNativeSelects(
    `export function Demo() {\n  // select-allow: synthetic test\n  return <select value="a"><option value="a">A</option></select>;\n}`,
  );
  assert.deepEqual(allowed, []);

  const custom = scanSourceForNativeSelects(
    `export function Demo() { return <Select value="a"><option value="a">A</option></Select>; }`,
  );
  assert.deepEqual(custom, []);
});
