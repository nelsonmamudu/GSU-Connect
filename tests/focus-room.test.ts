import test from 'node:test';
import assert from 'node:assert/strict';
import {
  appendFocusSession,
  describeFocusCompletion,
  FOCUS_RING_RADIUS,
  FOCUS_TOTAL_SECONDS,
  focusCourseOptions,
  focusSessionMinutes,
  focusSessionsTotalMinutes,
  focusDayKey,
  focusRingOffset,
  formatFocusClock,
  readFocusSessionsToday,
  remainingFocusSeconds,
  SELF_STUDY_LABEL,
} from '../src/lib/focusRoom';
import type { StreakState } from '../src/lib/engagement';

function streak(current: number, activeToday: boolean): StreakState {
  return { current, longest: Math.max(current, 4), activeToday, activeDays: [] };
}

function withLocalStorage(run: (store: Map<string, string>) => void) {
  const store = new Map<string, string>();
  const original = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: {
      localStorage: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => void store.set(key, String(value)),
        removeItem: (key: string) => void store.delete(key),
      },
    },
  });
  try {
    run(store);
  } finally {
    if (original) Object.defineProperty(globalThis, 'window', original);
    else delete (globalThis as { window?: unknown }).window;
  }
}

test('Focus Room totals 25 minutes and formats mm:ss', () => {
  assert.equal(FOCUS_TOTAL_SECONDS, 1500);
  assert.equal(formatFocusClock(1500), '25:00');
  assert.equal(formatFocusClock(65), '01:05');
  assert.equal(formatFocusClock(9), '00:09');
  assert.equal(formatFocusClock(0), '00:00');
  assert.equal(formatFocusClock(-4), '00:00');
});

test('remaining time is wall-clock anchored so background throttling cannot drift it', () => {
  const start = 1_000_000;
  const endsAt = start + FOCUS_TOTAL_SECONDS * 1000;
  assert.equal(remainingFocusSeconds(null, start), 1500);
  assert.equal(remainingFocusSeconds(endsAt, start), 1500);
  assert.equal(remainingFocusSeconds(endsAt, start + 600_000), 900);
  // A phone locked for 24 minutes and 59.6s has 1 whole second left, then finishes.
  assert.equal(remainingFocusSeconds(endsAt, endsAt - 600), 1);
  assert.equal(remainingFocusSeconds(endsAt, endsAt + 5000), 0);
});

test('progress ring offset drains linearly from full circumference to zero', () => {
  const circumference = 2 * Math.PI * FOCUS_RING_RADIUS;
  assert.ok(Math.abs(focusRingOffset(1500) - circumference) < 1e-9);
  assert.ok(Math.abs(focusRingOffset(750) - circumference / 2) < 1e-9);
  assert.equal(focusRingOffset(0), 0);
  assert.equal(focusRingOffset(-10), 0);
});

test('course options come from real timetable entries, active class first', () => {
  const options = focusCourseOptions(
    [
      { courseCode: 'phy 201', eventType: 'lecture' },
      { courseCode: 'CSC 301', eventType: 'lecture' },
      { courseCode: 'PHY 201', eventType: 'test' },
      { courseCode: 'GSU', eventType: 'campus_event' },
      { courseCode: 'MTH 101', eventType: 'campus_event' },
      { courseCode: '', eventType: 'lecture' },
    ],
    'csc 301',
  );
  assert.deepEqual(options, ['CSC 301', 'PHY 201']);
});

test('completion copy only claims an extension when the streak actually grew', () => {
  assert.equal(
    describeFocusCompletion({ before: streak(3, false), after: streak(4, true), synced: true }),
    'Session done. Streak extended to 4 days.',
  );
  assert.equal(
    describeFocusCompletion({ before: streak(0, false), after: streak(1, true), synced: true }),
    'Session done. Streak extended to 1 day.',
  );
  assert.equal(
    describeFocusCompletion({ before: streak(6, true), after: streak(6, true), synced: true }),
    "Session done — 25 minutes logged. Today's streak day is counted.",
  );
  assert.match(
    describeFocusCompletion({ before: streak(3, false), after: streak(3, false), synced: false }),
    /Reconnect to count it on your campus streak/,
  );
});

test('completion copy reports the length of the block that just finished', () => {
  const same = { before: streak(6, true), after: streak(6, true), synced: true };
  assert.equal(
    describeFocusCompletion({ ...same, minutes: 50 }),
    "Session done — 50 minutes logged. Today's streak day is counted.",
  );
  assert.equal(
    describeFocusCompletion({ ...same, minutes: 45 }),
    "Session done — 45 minutes logged. Today's streak day is counted.",
  );
  // Omitting the length keeps the old Pomodoro default rather than saying "undefined".
  assert.equal(
    describeFocusCompletion(same),
    "Session done — 25 minutes logged. Today's streak day is counted.",
  );
  assert.match(
    describeFocusCompletion({ before: streak(3, false), after: streak(3, false), synced: false, minutes: 50 }),
    /^Session done — 50 minutes saved on this device\./,
  );
});

test('device session log is per user, per local day, and pruned after 14 days', () => {
  withLocalStorage(() => {
    const today = new Date(2026, 11, 5, 14, 0, 0).getTime();
    assert.equal(focusDayKey(new Date(today)), '2026-12-05');

    // Written 20 days ago, then pruned when today's first session is saved.
    appendFocusSession('user-a', 'OLD', today - 20 * 86_400_000);
    appendFocusSession('user-a', 'CSC 301', today);
    appendFocusSession('user-a', '', today + 60_000);
    appendFocusSession('user-b', 'PHY 201', today);
    // Yesterday does not count toward today's total.
    appendFocusSession('user-a', 'YESTERDAY', today - 86_400_000);

    const mine = readFocusSessionsToday('user-a', new Date(today + 2_000));
    assert.equal(mine.length, 2);
    assert.equal(mine[0].course, 'CSC 301');
    assert.equal(mine[1].course, SELF_STUDY_LABEL);
    assert.equal(readFocusSessionsToday('user-b', new Date(today)).length, 1);
    assert.equal(readFocusSessionsToday(null, new Date(today)).length, 0);
  });
});

test('a finished session records its own length, not a hardcoded 25 minutes', () => {
  withLocalStorage(() => {
    const today = new Date(2026, 11, 5, 14, 0, 0).getTime();
    appendFocusSession('user-a', 'CSC 301', today, 25);
    appendFocusSession('user-a', 'CSC 301', today + 1_000, 50);
    appendFocusSession('user-a', 'CSC 301', today + 2_000, 45);

    const mine = readFocusSessionsToday('user-a', new Date(today + 5_000));
    assert.deepEqual(
      mine.map((entry) => entry.minutes),
      [25, 50, 45],
    );
    // 25 + 50 + 45, not 3 x 25.
    assert.equal(focusSessionsTotalMinutes(mine), 120);
  });
});

test('sessions logged before focus modes existed count as 25 minutes', () => {
  // No `minutes` field: these rows were always Pomodoro-length.
  assert.equal(focusSessionMinutes({}), 25);
  assert.equal(focusSessionMinutes({ minutes: undefined }), 25);
  assert.equal(focusSessionMinutes({ minutes: null }), 25);
  assert.equal(focusSessionMinutes(null), 25);
  // Rubbish values fall back rather than poisoning the total with NaN.
  assert.equal(focusSessionMinutes({ minutes: 0 }), 25);
  assert.equal(focusSessionMinutes({ minutes: Number.NaN }), 25);
  assert.equal(focusSessionMinutes({ minutes: 50 }), 50);
  assert.equal(focusSessionsTotalMinutes([]), 0);
  assert.equal(focusSessionsTotalMinutes([{}, { minutes: 50 }]), 75);
});
