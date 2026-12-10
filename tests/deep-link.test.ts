import test from 'node:test';
import assert from 'node:assert/strict';
import { withoutConsumedDeepLink, deepLinkToQuery, parseDeepLink, parseNotificationLink } from '../src/lib/deepLink';

const CHAT = '4e0a1a4c-6a0b-4d5e-9f52-3f0d1b2c3a4d';
const NOTICE = 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d';

test('a chat link opens that chat', () => {
  assert.deepEqual(parseDeepLink(`?chat=${CHAT}`), { kind: 'chat', chatId: CHAT });
});

test('a notice link opens that notice', () => {
  assert.deepEqual(parseDeepLink(`?notice=${NOTICE}`), { kind: 'notice', noticeId: NOTICE });
});

test('a malformed id is ignored instead of navigating to a dead screen', () => {
  assert.equal(parseDeepLink('?chat=not-a-uuid'), null);
  assert.equal(parseDeepLink('?notice=12345'), null);
  assert.equal(parseDeepLink('?chat='), null);
});

test('the hash form works too', () => {
  assert.deepEqual(parseDeepLink('', `#chat=${CHAT}`), { kind: 'chat', chatId: CHAT });
});

test('chat wins over notice when both are present, and noise is ignored', () => {
  const link = parseDeepLink(`?utm=push&notice=${NOTICE}&chat=${CHAT}`);
  assert.deepEqual(link, { kind: 'chat', chatId: CHAT });
});

test('a shared Pulse post link opens the pushed Post screen', () => {
  const link = { kind: 'post' as const, postId: NOTICE };
  assert.deepEqual(parseDeepLink(`?post=${NOTICE}`), link);
  assert.deepEqual(parseNotificationLink(deepLinkToQuery(link)), link);
  assert.equal(parseDeepLink('?post=not-a-uuid'), null);
});

test('the notification inbox has its own link', () => {
  assert.deepEqual(parseDeepLink('?notifications=1'), { kind: 'notifications' });
});

test('a stored notification link round-trips', () => {
  for (const link of [
    { kind: 'chat' as const, chatId: CHAT },
    { kind: 'notice' as const, noticeId: NOTICE },
  ]) {
    assert.deepEqual(parseNotificationLink(deepLinkToQuery(link)), link);
  }
  assert.deepEqual(parseNotificationLink('/?notice=' + NOTICE), {
    kind: 'notice',
    noticeId: NOTICE,
  });
});

test('empty and null links are safe', () => {
  assert.equal(parseNotificationLink(null), null);
  assert.equal(parseNotificationLink(''), null);
});

test('consumed shell routes are removed from both query and hash without losing other state', () => {
  assert.equal(withoutConsumedDeepLink('/app', `?post=${CHAT}&keep=1`, `#chat=${CHAT}&other=2`), '/app?keep=1#other=2');
  assert.equal(withoutConsumedDeepLink('/', '', `#chat=${CHAT}`), '/');
  assert.equal(withoutConsumedDeepLink('/', `?chat=${CHAT}`, '#sheet-privacy'), '/#sheet-privacy');
  assert.equal(withoutConsumedDeepLink('/', '?keep=1', '#access_token=fixture&type=recovery'), '/?keep=1#access_token=fixture&type=recovery');
});
