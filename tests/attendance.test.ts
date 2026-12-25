import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ATTENDANCE_AT_RISK,
  ATTENDANCE_TARGET,
  attendanceCaption,
  attendanceTone,
  classesNeededForTarget,
  formatClassDate,
  streakCaption,
} from '../src/lib/attendance';

// The design's colour rule: green at 75% and above, amber below it, red once
// the course is at risk. The boundaries are inclusive at the bottom of each
// band, which is where integer rounding lands most often.

test('the target is 75 per cent and the at-risk floor is 60', () => {
  assert.equal(ATTENDANCE_TARGET, 75);
  assert.equal(ATTENDANCE_AT_RISK, 60);
});

test('the tone is green at exactly the target, not one per cent later', () => {
  assert.equal(attendanceTone(75), 'good');
  assert.equal(attendanceTone(74), 'watch');
  assert.equal(attendanceTone(100), 'good');
});

test('the tone turns red at the at-risk floor', () => {
  assert.equal(attendanceTone(60), 'watch');
  assert.equal(attendanceTone(59), 'at-risk');
  assert.equal(attendanceTone(0), 'at-risk');
});

test('a course already at the target needs no more classes', () => {
  assert.equal(classesNeededForTarget(3, 4), 0); // exactly 75%
  assert.equal(classesNeededForTarget(8, 9), 0); // 89%
});

test('the number of classes that would reach 75% is the smallest one that works', () => {
  // 5 of 7 = 71%: one more attendance is 6 of 8 = 75%.
  assert.equal(classesNeededForTarget(5, 7), 1);
  // 6 of 11 = 55%: nine more is 15 of 20 = 75%, eight is 14 of 19 = 74%.
  assert.equal(classesNeededForTarget(6, 11), 9);
  // 0 of 4 = 0%: three more is 3 of 7 = 43%, eleven more is 11 of 15 = 73%,
  // twelve more is 12 of 16 = 75%.
  assert.equal(classesNeededForTarget(0, 4), 12);
});

test('the arithmetic it solves really does reach the target and one fewer does not', () => {
  for (let present = 0; present <= 20; present += 1) {
    for (let total = Math.max(present, 1); total <= 22; total += 1) {
      const needed = classesNeededForTarget(present, total);
      if (needed === 0) {
        assert.ok((present / total) * 100 >= ATTENDANCE_TARGET - 1e-9, `${present}/${total} already there`);
        continue;
      }
      const after = ((present + needed) / (total + needed)) * 100;
      assert.ok(after >= ATTENDANCE_TARGET - 1e-9, `${present}/${total} + ${needed} reaches 75`);
      if (needed > 1) {
        const short = ((present + needed - 1) / (total + needed - 1)) * 100;
        assert.ok(short < ATTENDANCE_TARGET, `${present}/${total}: ${needed - 1} is not enough`);
      }
    }
  }
});

test('captions say the count, and the next step only when there is one', () => {
  assert.equal(
    attendanceCaption({ present: 8, total_sessions: 9, percentage: 89 }),
    '8 of 9 classes',
  );
  assert.equal(
    attendanceCaption({ present: 5, total_sessions: 7, percentage: 71 }),
    '5 of 7 classes · attend 1 more to reach 75%',
  );
  assert.equal(
    attendanceCaption({ present: 6, total_sessions: 11, percentage: 55 }),
    '6 of 11 classes · at risk',
  );
  assert.equal(attendanceCaption({ present: 0, total_sessions: 0 }), 'No classes counted yet');
  assert.equal(
    attendanceCaption({ present: 1, total_sessions: 1, percentage: 100 }),
    '1 of 1 class',
  );
});

test('a streak of one is a class, not classes', () => {
  assert.equal(streakCaption(0), 'No streak yet');
  assert.equal(streakCaption(1), '1 class in a row');
  assert.equal(streakCaption(8), '8 classes in a row');
});

test('class dates read as the design writes them', () => {
  assert.equal(formatClassDate('2026-12-02'), 'Wed 2 Dec');
  assert.equal(formatClassDate('2026-03-05'), 'Thu 5 Mar');
  assert.equal(formatClassDate(''), '');
  assert.equal(formatClassDate('not a date'), 'not a date');
});
