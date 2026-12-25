// The Today card's flame chip is the student's attendance streak for the class
// on the card: hidden at zero, and opening My attendance for that course.
import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { TodayCard } from '../src/components/shell/TodayCard';
import { AppTimestamp, type CalendarEvent } from '../src/types';

const NOW = new Date(2026, 11, 25, 12, 0, 0); // Fri 25 Dec 2026, 12:00 local
const today = `2026-12-25`;

const event: CalendarEvent = {
  id: 'e1',
  title: 'Operating Systems',
  description: '',
  eventType: 'campus_event',
  date: today,
  startTime: '13:40',
  endTime: '15:20',
  venue: 'LT2',
  courseCode: 'CSC 301',
  department: 'Computer Science',
  level: '300',
  authorId: 'u1',
  authorName: 'Dr Abdullahi',
  authorRole: 'lecturer',
  createdAt: AppTimestamp.fromMillis(Date.UTC(2026, 11, 25, 8, 0, 0)),
  updatedAt: AppTimestamp.fromMillis(Date.UTC(2026, 11, 25, 8, 0, 0)),
};

const render = (streak: number | undefined) =>
  renderToStaticMarkup(
    <TodayCard
      events={[event]}
      now={NOW}
      onOpen={() => {}}
      streakFor={streak === undefined ? undefined : () => streak}
      onOpenAttendance={() => {}}
    />,
  );

test('the chip is hidden when the streak is zero', () => {
  const html = render(0);
  assert.doesNotMatch(html, /Attendance streak/);
  assert.match(html, /CSC 301 · Operating Systems/);
});

test('the chip is hidden when the data is not there at all', () => {
  assert.doesNotMatch(render(undefined), /Attendance streak/);
});

test('the chip shows the streak and names the course', () => {
  const html = render(6);
  assert.match(html, /Attendance streak: 6 classes in a row in CSC 301\. Open my attendance/);
  assert.match(html, />6</);
});

test('one class reads as a class, not classes', () => {
  assert.match(render(1), /1 class in a row in CSC 301/);
});

test('the streak is read for the card\'s own course, not the timetable', () => {
  const asked: string[] = [];
  renderToStaticMarkup(
    <TodayCard
      events={[event]}
      now={NOW}
      onOpen={() => {}}
      streakFor={(code) => {
        asked.push(code);
        return 3;
      }}
      onOpenAttendance={() => {}}
    />,
  );
  assert.deepEqual(asked, ['CSC 301']);
});
