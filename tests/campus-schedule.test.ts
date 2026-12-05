import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyTodayEvents,
  daysUntil,
  eventHue,
  formatTime12,
  localDateKey,
  summarizeUpNext,
} from '../src/lib/campusSchedule';
import type { CalendarEvent } from '../src/types';

function ev(overrides: Partial<CalendarEvent>): CalendarEvent {
  return {
    id: overrides.id ?? 'e1',
    title: 'Operating Systems',
    description: '',
    eventType: 'seminar',
    date: '2026-12-05',
    startTime: '10:00',
    endTime: '11:00',
    venue: 'Science Complex · Hall B',
    courseCode: 'CSC 301',
    department: 'Computer Science',
    level: '300',
    authorId: 'u1',
    authorName: 'Dr. Garba',
    authorRole: 'lecturer',
    ...overrides,
  };
}

test('localDateKey uses the device local day rather than UTC', () => {
  // 00:30 WAT on Dec 5 is 23:30 UTC on Dec 4 — under Africa/Lagos Campus must
  // still call it Dec 5 even though toISOString() says Dec 4. Assert against
  // the runtime's local getters so the test passes in any sandbox TZ.
  const instant = new Date('2026-12-04T23:30:00.000Z');
  const expected = `${instant.getFullYear()}-${String(instant.getMonth() + 1).padStart(2, '0')}-${String(
    instant.getDate(),
  ).padStart(2, '0')}`;
  assert.equal(localDateKey(instant), expected);
  if (instant.getTimezoneOffset() === -60) {
    assert.equal(expected, '2026-12-05');
    assert.equal(instant.toISOString().slice(0, 10), '2026-12-04');
  }
});

test('formatTime12 and daysUntil format timetable values', () => {
  assert.equal(formatTime12('09:00'), '9:00 AM');
  assert.equal(formatTime12('14:30'), '2:30 PM');
  assert.equal(formatTime12('00:05'), '12:05 AM');
  assert.equal(formatTime12(''), '');
  const now = new Date(2026, 11, 5, 9, 0);
  assert.equal(daysUntil('2026-12-05', now), 0);
  assert.equal(daysUntil('2026-12-06', now), 1);
  assert.equal(daysUntil('2026-12-08', now), 3);
});

test('classifyTodayEvents marks done, live, next and later rows', () => {
  const events = [
    ev({ id: 'later', startTime: '14:00', endTime: '15:00' }),
    ev({ id: 'done', startTime: '08:00', endTime: '09:00' }),
    ev({ id: 'next', startTime: '10:00', endTime: '11:00' }),
    ev({ id: 'tomorrow', date: '2026-12-06' }),
  ];
  const rows = classifyTodayEvents(events, new Date(2026, 11, 5, 9, 30));
  assert.deepEqual(
    rows.map((r) => [r.event.id, r.status]),
    [
      ['done', 'done'],
      ['next', 'next'],
      ['later', 'later'],
    ],
  );

  const duringClass = classifyTodayEvents(events, new Date(2026, 11, 5, 10, 15));
  assert.equal(duringClass.find((r) => r.event.id === 'next')?.status, 'live');
});

test('summarizeUpNext counts minutes under an hour, then hours, then future days', () => {
  const classAt10 = ev({ id: 'c1', startTime: '10:00', endTime: '11:00' });
  const at942 = summarizeUpNext([classAt10], new Date(2026, 11, 5, 9, 42));
  assert.equal(at942?.headline, '18');
  assert.equal(at942?.unit, 'min');

  const at800 = summarizeUpNext([classAt10], new Date(2026, 11, 5, 8, 0));
  assert.equal(at800?.headline, '2');
  assert.equal(at800?.unit, 'hr');

  const live = summarizeUpNext([classAt10], new Date(2026, 11, 5, 10, 20));
  assert.equal(live?.isLive, true);
  assert.equal(live?.headline, 'Now');
  assert.equal(live?.unit, '40 min left');

  const afterToday = summarizeUpNext(
    [classAt10, ev({ id: 'exam', date: '2026-12-08', eventType: 'exam' })],
    new Date(2026, 11, 5, 12, 0),
  );
  assert.equal(afterToday?.event.id, 'exam');
  assert.equal(afterToday?.headline, '3');
  assert.equal(afterToday?.unit, 'days');

  assert.equal(summarizeUpNext([], new Date(2026, 11, 5, 12, 0)), null);
});

test('eventHue maps exam, seminar, deadline and campus_event to blueprint tones', () => {
  assert.equal(eventHue('exam'), 'coral');
  assert.equal(eventHue('seminar'), 'sky');
  assert.equal(eventHue('deadline'), 'gold');
  assert.equal(eventHue('campus_event'), 'brand');
});
