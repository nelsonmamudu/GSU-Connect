import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EMPTY_GPA_STATE,
  isGpaStateEmpty,
  normalizeGpaState,
} from '../src/utils/gpaState';

test('a stored GPA state is read back safely', () => {
  const state = normalizeGpaState({
    courses: [{ id: 'a', code: 'CSC301', units: 3, grade: 'A' }],
    priorUnits: '42',
    priorCgpa: '3.80',
    targetCgpa: 4.5,
    upcomingUnits: '18',
  });
  assert.deepEqual(state, {
    courses: [{ id: 'a', code: 'CSC301', units: 3, grade: 'A' }],
    priorUnits: '42',
    priorCgpa: '3.80',
    targetCgpa: 4.5,
    upcomingUnits: '18',
  });
  assert.equal(isGpaStateEmpty(state), false);
});

test('bad entries, wrong targets and junk are normalised or dropped', () => {
  const state = normalizeGpaState({
    courses: [
      { id: 'a', code: 'CSC301', units: '3', grade: 'b' },
      { id: 'b', code: 'CSC302', units: 2, grade: 'Z' },
      'not a course',
    ],
    priorUnits: '0',
    priorCgpa: 12,
    targetCgpa: 3.9,
    upcomingUnits: null,
  });
  assert.deepEqual(state.courses, [{ id: 'a', code: 'CSC301', units: 3, grade: 'B' }]);
  assert.equal(state.priorUnits, '');
  assert.equal(state.priorCgpa, '');
  assert.equal(state.targetCgpa, 4.5);
  assert.equal(state.upcomingUnits, '');
});

test('missing, empty and legacy demo states fall back to empty', () => {
  assert.deepEqual(normalizeGpaState(null), EMPTY_GPA_STATE);
  assert.deepEqual(normalizeGpaState('garbage'), EMPTY_GPA_STATE);
  assert.equal(isGpaStateEmpty(EMPTY_GPA_STATE), true);
  assert.deepEqual(
    normalizeGpaState({
      courses: [
        { id: 'c1', code: 'GST 101', units: 2, grade: 'A' },
        { id: 'c2', code: 'Course 2', units: 3, grade: 'B' },
        { id: 'c3', code: 'Course 3', units: 3, grade: 'A' },
        { id: 'c4', code: 'Course 4', units: 2, grade: 'B' },
      ],
      priorUnits: '0',
      priorCgpa: '',
    }),
    EMPTY_GPA_STATE,
  );
});
