import test from 'node:test';
import assert from 'node:assert/strict';
import { RequestScope } from '../src/lib/scopedRequest';

test('a synchronous lock prevents duplicate sends, and finish allows a new operation', () => {
  const scope = new RequestScope();
  scope.setContext(['uid', 'room', 'photo']);
  const first = scope.start()!;
  assert.equal(first.isCurrent(), true);
  assert.equal(scope.start(), null);
  first.finish();
  const second = scope.start()!;
  assert.equal(first.isCurrent(), false);
  first.finish();
  assert.equal(scope.start(), null);
  assert.equal(second.isCurrent(), true);
  second.finish();
  assert.ok(scope.start());
});
test('room, account, presentation and active-route changes invalidate old work, not new work', () => {
  for (const next of [
    ['other', 'room', true, 'contact'],
    ['uid', 'other', true, 'contact'],
    ['uid', 'room', false, 'contact'],
    ['uid', 'room', true, null],
  ]) {
    const scope = new RequestScope();
    scope.setContext(['uid', 'room', true, 'contact']);
    const old = scope.start()!;
    scope.setContext(next);
    const current = scope.start()!;
    assert.equal(old.isCurrent(), false);
    old.finish();
    assert.equal(scope.start(), null);
    assert.equal(current.isCurrent(), true);
  }
});
test('stable renders do not invalidate work; new preview objects and unmount do', () => {
  const scope = new RequestScope(),
    preview = {};
  scope.setContext(['uid', preview]);
  const request = scope.start()!;
  scope.setContext(['uid', preview]);
  assert.equal(request.isCurrent(), true);
  scope.setContext(['uid', {}]);
  assert.equal(request.isCurrent(), false);
  const current = scope.capture();
  scope.invalidate();
  assert.equal(current(), false);
});
