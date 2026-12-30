// Regression guards for two offline failures from the GSU-Connect audit:
//   1. Sending a chat message offline showed the raw "TypeError: Failed to fetch".
//   2. Opening Campus while offline could show a blank screen.
// Run with: npm run test:offline-cases
//
// Pure helpers are exercised directly. UI wiring is asserted at the source
// level, following the repo convention for effect-driven UI without jsdom.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  OFFLINE_SEND_MESSAGE,
  OFFLINE_WORKSPACE_MESSAGE,
  friendlySendError,
  friendlyWorkspaceError,
  isNetworkFailure,
} from '../src/lib/offlineMessages';
import {
  parseCampusCache,
  serializeCampusAnnouncements,
  serializeCampusEvents,
} from '../src/lib/campusCache';
import { AppTimestamp, type Announcement, type CalendarEvent } from '../src/types';
import { chunkLoad, createChunkRecoverer } from '../src/lib/lazyChunk';

const read = (rel: string) => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');

class FakeStorage {
  private map = new Map<string, string>();
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
}

test('offline send error is plain language and hides the raw fetch exception', () => {
  assert.equal(friendlySendError(new TypeError('Failed to fetch')), OFFLINE_SEND_MESSAGE);
  assert.equal(friendlySendError(new Error('NetworkError when attempting to fetch resource.')), OFFLINE_SEND_MESSAGE);
  assert.equal(isNetworkFailure('TypeError: Failed to fetch'), true);
  assert.doesNotMatch(OFFLINE_SEND_MESSAGE, /TypeError|Failed to fetch/i);
  assert.equal(
    friendlySendError(new Error('Message is too long (5000/4000 characters).')),
    'Message is too long (5000/4000 characters).',
    'real server messages are not replaced',
  );
  assert.equal(friendlySendError(null), 'Message could not be sent.');
});

test('workspace error strings replace raw fetch exceptions', () => {
  assert.equal(
    friendlyWorkspaceError('Unable to load campus members: TypeError: Failed to fetch'),
    OFFLINE_WORKSPACE_MESSAGE,
  );
  assert.equal(friendlyWorkspaceError('Unable to load campus members: permission denied'), 'Unable to load campus members: permission denied');
  assert.equal(friendlyWorkspaceError(null), null);
});

test('Campus cache round-trips events and notices with AppTimestamp values', () => {
  const event: CalendarEvent = {
    id: 'ev-1',
    title: 'CSC 205',
    description: 'Lecture Hall B',
    eventType: 'campus_event',
    date: '2026-12-25',
    startTime: '09:00',
    endTime: '10:30',
    venue: 'Lecture Hall B',
    courseCode: 'CSC 205',
    department: 'Computer Science',
    level: '200',
    authorId: 'u-1',
    authorName: 'Dr. Okafor',
    authorRole: 'lecturer',
    createdAt: new AppTimestamp(1_700_000_000_000),
    updatedAt: new AppTimestamp(1_700_000_100_000),
  };
  const notice: Announcement = {
    id: 'n-1',
    title: 'Revision week',
    body: 'Revision starts Monday.',
    scope: 'All GSU',
    authorId: 'u-2',
    authorName: 'Admin',
    authorRole: 'faculty_admin',
    createdAt: new AppTimestamp(1_700_000_200_000),
    expiresAt: new AppTimestamp(1_700_100_000_000),
  };
  const raw = JSON.stringify({
    calendarEvents: serializeCampusEvents([event]),
    announcements: serializeCampusAnnouncements([notice]),
  });
  const parsed = parseCampusCache(raw);
  assert.equal(parsed.calendarEvents.length, 1);
  assert.equal(parsed.calendarEvents[0].title, 'CSC 205');
  assert.equal(parsed.calendarEvents[0].createdAt?.toMillis(), 1_700_000_000_000);
  assert.equal(parsed.announcements.length, 1);
  assert.equal(parsed.announcements[0].expiresAt?.toMillis(), 1_700_100_000_000);
  assert.deepEqual(parseCampusCache('not json'), { calendarEvents: [], announcements: [] });
});

test('chat send fails fast offline, keeps the draft, and maps network errors', () => {
  const chats = read('src/components/ChatsView.tsx');
  assert.match(chats, /if \(typeof navigator !== 'undefined' && navigator\.onLine === false\) \{/);
  assert.match(chats, /setSendError\(OFFLINE_SEND_MESSAGE\);\s*return;/);
  assert.match(chats, /setMessageDraft\(\(prev\) => \(prev \? prev : textToSend\)\)/);
  // Failures go through requestErrorText (connection errors map to the offline copy).
  assert.match(chats, /setSendError\(requestErrorText\(err, 'Message could not be sent\.'\)\)/);
  assert.match(chats, /requestErrorText\(err, 'Message could not be edited/);
  assert.ok(
    !/setSendError\(err instanceof Error \? err\.message : 'Message could not be sent\.'\)/.test(chats),
    'the raw exception must never be shown for a failed send',
  );
});

test('Campus shows an offline state with retry and keeps cached data', () => {
  const campus = read('src/components/CampusView.tsx');
  assert.match(campus, /const \[isOnline, setIsOnline\] = useState/);
  assert.match(campus, /Showing saved campus data\. Reconnect to refresh\./);
  assert.match(campus, /You are offline\. Campus will show here when you have signal\./);
  assert.match(campus, /role="status"/);
  assert.match(campus, /Try again/);
  assert.match(campus, /actionLabel=\{onRetry \? 'Try again' : undefined\}/);
  assert.match(campus, /hasCachedSchedule/);
  assert.ok(
    !/loading && calendarEvents\.length === 0 && !error/.test(campus),
    'offline loading must not leave a permanent skeleton instead of the offline state',
  );

  // Campus is rendered by the shell (MainShell.tsx); App.tsx is a thin wrapper now.
  const shell = read('src/components/shell/MainShell.tsx');
  assert.match(shell, /<LazyCampusView[\s\S]*?onRetry=\{retryWorkspace\}/);
  assert.match(shell, /import\('\.\.\/\.\.\/components\/CampusView'\)/);
});

test('workspace caches and hydrates Campus calendar events and notices', () => {
  const service = read('src/services/supabaseService.ts');
  assert.match(service, /writeCachedCalendarEvents\(uid, calendar\)/);
  assert.match(service, /writeCachedAnnouncements\(uid, mapped\)/);
  assert.match(service, /readCampusCache\(uid\)/);
  assert.match(service, /handlers\.onCalendarEvents\(cachedCampus\.calendarEvents\)/);
  assert.match(service, /handlers\.onAnnouncements\(cachedCampus\.announcements, 'cache'\)/);
  assert.match(service, /handlers\.onError\?\.\(friendlyWorkspaceError\(msg\), scope\)/);
});

test('a failed lazy chunk while offline rejects instead of reloading to a blank page', async () => {
  let reloads = 0;
  const recover = createChunkRecoverer({
    storage: new FakeStorage(),
    reload: () => {
      reloads += 1;
    },
    guardAtStartup: null,
    isOnline: () => false,
  });
  await assert.rejects(
    chunkLoad(async () => {
      throw new Error('Failed to fetch dynamically imported module');
    }, recover),
  );
  assert.equal(reloads, 0, 'an offline reload would land on a blank browser page');
});
