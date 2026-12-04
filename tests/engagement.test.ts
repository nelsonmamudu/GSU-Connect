/**
 * The engagement layer is derived from rows that already exist, so the thing
 * worth testing is the derivation: does a published notice actually become
 * points, does consecutive activity actually become a streak, and does an
 * unearned badge actually stay locked?
 *
 * These run against hand-built rows rather than the mock server, because the
 * point is the arithmetic, not the transport.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeBadges,
  computePoints,
  computeStreak,
  dayKey,
  nextCountdown,
} from '../src/lib/engagement';
import type { Announcement, AppUser, CalendarEvent, CampusConfession } from '../src/types';

const user = {
  uid: 'u-1',
  fullName: 'Test Student',
  idNumber: 'UG/22/ENV/0412',
  idNumberNormalized: 'ug22env0412',
  accountType: 'student',
  department: 'Environmental Management',
  level: '200',
  role: 'student',
  status: 'approved',
} as unknown as AppUser;

function notice(id: string, authorId: string, createdAt: string): Announcement {
  return {
    id,
    title: `Notice ${id}`,
    body: 'body',
    scope: 'All GSU',
    authorId,
    authorName: authorId === 'u-1' ? 'Test Student' : 'Someone Else',
    authorRole: 'class_rep',
    createdAt,
  } as unknown as Announcement;
}

function gist(id: string, createdAt: string): CampusConfession {
  return {
    id,
    category: 'Confession',
    text: 'text',
    status: 'approved',
    upvoteCount: 0,
    upvotedByMe: false,
    createdAt,
  } as unknown as CampusConfession;
}

function event(id: string, date: string): CalendarEvent {
  return {
    id,
    title: `Event ${id}`,
    description: '',
    eventType: 'exam',
    date,
    startTime: '09:00',
    endTime: '11:00',
    venue: 'LT1',
    courseCode: 'CSC 205',
    department: 'Computer Science',
  } as unknown as CalendarEvent;
}

test('points count only rows the student actually authored', () => {
  const mine = notice('a1', 'u-1', new Date().toISOString());
  const theirs = notice('a2', 'u-2', new Date().toISOString());

  const points = computePoints(user, [mine, theirs], []);
  assert.equal(points.total, 25, 'one authored notice is worth 25');
  assert.equal(points.awards.length, 1);
  assert.equal(points.awards[0].count, 1);
});

test('a student with no activity earns no points and sees no award rows', () => {
  const points = computePoints(user, [notice('a1', 'u-2', new Date().toISOString())], []);
  assert.equal(points.total, 0);
  assert.deepEqual(points.awards, [], 'no award line is shown for a zero count');
});

test('gist activity is never credited, because Gist is anonymous', () => {
  const gists = [
    gist('g1', new Date().toISOString()),
    gist('g2', new Date().toISOString()),
  ];
  const points = computePoints(user, [], gists);
  assert.equal(points.total, 0, 'anonymous posts cannot be attributed to the signed-in user');

  const badges = computeBadges(
    user,
    [],
    gists,
    { current: 0, longest: 0, activeToday: false, activeDays: [] },
  );
  const firstWhisper = badges.find((b) => b.id === 'first-gist');
  assert.equal(firstWhisper?.unlocked, false, 'the Gist badge stays locked rather than guessing');
});

test('a streak counts consecutive days ending today', () => {
  const now = new Date('2026-12-03T10:00:00');
  const day = (offset: number) =>
    new Date(now.getTime() - offset * 86_400_000).toISOString();

  const active = { ...user, lastSeen: day(0) } as unknown as AppUser;
  const streak = computeStreak(
    active,
    [notice('a1', 'u-1', day(1)), notice('a2', 'u-1', day(2))],
    [],
    now,
  );

  assert.equal(streak.current, 3, 'today plus the two preceding days');
  assert.equal(streak.activeToday, true);
});

test('a gap breaks the streak rather than being bridged', () => {
  const now = new Date('2026-12-03T10:00:00');
  const day = (offset: number) =>
    new Date(now.getTime() - offset * 86_400_000).toISOString();

  const active = { ...user, lastSeen: day(0) } as unknown as AppUser;
  const streak = computeStreak(
    active,
    [
      // day 2 is missing, so the run stops at 2 (today + yesterday)
      notice('a1', 'u-1', day(1)),
      notice('a2', 'u-1', day(3)),
    ],
    [],
    now,
  );

  assert.equal(streak.current, 2);
  assert.ok(streak.longest >= 2, 'the longest run still reports what it saw');
});

test('no activity at all is a zero streak, not a broken one', () => {
  const streak = computeStreak(user, [], [], new Date('2026-12-03T10:00:00'));
  assert.equal(streak.current, 0);
  assert.equal(streak.activeToday, false);
});

test('badges unlock from evidence and stay locked without it', () => {
  const now = new Date().toISOString();
  const notPatient = computeBadges(
    user,
    [notice('a1', 'u-1', now)],
    [],
    { current: 3, longest: 3, activeToday: true, activeDays: [] },
  );
  assert.equal(notPatient.find((b) => b.id === 'rep-default')?.unlocked, true);
  assert.equal(notPatient.find((b) => b.id === 'flame-3')?.unlocked, true);
  assert.equal(notPatient.find((b) => b.id === 'flame-7')?.unlocked, false);
  assert.equal(notPatient.find((b) => b.id === 'notice-desk')?.unlocked, false);

  const many = Array.from({ length: 5 }, (_, i) => notice(`n${i}`, 'u-1', now));
  const veteran = computeBadges(
    user,
    many,
    [],
    { current: 14, longest: 14, activeToday: true, activeDays: [] },
  );
  assert.equal(veteran.find((b) => b.id === 'notice-desk')?.unlocked, true);
  assert.equal(veteran.find((b) => b.id === 'flame-14')?.unlocked, true);
});

test('dayKey is local, so a late-night action lands on the right day', () => {
  // 23:30 on 3 Dec local time must be 2026-12-03, not the next UTC day.
  const late = new Date(2026, 11, 3, 23, 30, 0);
  assert.equal(dayKey(late), '2026-12-03');

  const early = new Date(2026, 11, 3, 0, 30, 0);
  assert.equal(dayKey(early), '2026-12-03');
});

test('the countdown picks the soonest event and ignores the past', () => {
  const now = new Date('2026-12-03T10:00:00');
  const result = nextCountdown(
    [event('e1', '2026-12-01'), event('e2', '2026-12-10'), event('e3', '2026-12-05')],
    now,
  );
  assert.equal(result?.event.id, 'e3');
  assert.equal(result?.days, 2);
});

test('the countdown stays empty when nothing is scheduled', () => {
  const now = new Date('2026-12-03T10:00:00');
  assert.equal(nextCountdown([event('e1', '2026-11-01')], now), null);
});
