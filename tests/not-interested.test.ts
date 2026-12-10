import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/**
 * "Not interested" is a reversible, session-only preference. The two things
 * that make it safe are easy to lose in a refactor: it must never hide the
 * student's *own* posts or the moderation queue, and it must always be
 * undoable. Pinned against the source because both failures are silent.
 */
const source = readFileSync(
  new URL('../src/components/ConfessionsView.tsx', import.meta.url),
  'utf8',
);

test('hiding a post only affects discovery, not My posts or Reported', () => {
  const start = source.indexOf('notInterestedIds.has(c.id)');
  assert.ok(start > 0, 'the filter must exist');
  const guard = source.slice(Math.max(0, start - 400), start);
  assert.match(guard, /viewMode !== 'mine'/, 'own posts must stay visible');
  assert.match(guard, /viewMode !== 'reported'/, 'the moderation queue must stay intact');
});

test('the hide is undoable and the undo restores the exact post', () => {
  const hideStart = source.indexOf("setUndoNotInterestedId(hidden.id)");
  assert.ok(hideStart > 0, 'hiding must record what to undo');
  const undoStart = source.indexOf('next.delete(restoreId)');
  assert.ok(undoStart > 0, 'undo must remove that id from the hidden set');
  assert.ok(
    source.indexOf("name: 'Undo'") === -1,
    'the undo control is labelled by its text, not an aria-label duplicate',
  );
});

test('the hidden set is state, not persisted account data', () => {
  // A preference about this feed should not follow the account to another
  // device, so it must not reach localStorage or the service layer.
  const start = source.indexOf('const [notInterestedIds');
  const body = source.slice(start, source.indexOf(';', start));
  assert.match(body, /useState/);
  assert.doesNotMatch(body, /localStorage|supabase/);
});
