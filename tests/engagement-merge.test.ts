/**
 * Merging the persisted engagement over the derived one.
 *
 * This is the file that decides whether the screen ever claims something that
 * did not happen, so the cases worth testing are the disagreements between the
 * two sources rather than the happy path:
 *
 *   * with no snapshot, the derived numbers stand unchanged;
 *   * the ledger wins on points and streak, because it counts real awards;
 *   * a badge is unlocked if either source can prove it, so a deletion does not
 *     relock a badge and a missing trigger does not hide one;
 *   * the longest streak survives a reset, and
 *   * a badge the catalogue has never heard of is still shown.
 *
 * Pure functions, no network, no DOM.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { mergeEngagement, REASON_LABELS } from '../src/lib/engagement';
import type { Badge, EngagementSnapshot, PointsBreakdown, StreakState } from '../src/lib/engagement';

const derived: { streak: StreakState; points: PointsBreakdown; badges: Badge[] } = {
  streak: { current: 2, longest: 5, activeToday: true, activeDays: ['2026-12-03', '2026-12-02'] },
  points: {
    total: 25,
    awards: [{ reason: 'notice', label: 'Notices published', count: 1, each: 25, total: 25 }],
  },
  badges: [
    { id: 'rep-default', name: 'Rep Default', family: 'service', evidence: 'Published a notice', unlocked: true },
    { id: 'first-gist', name: 'First Whisper', family: 'social', evidence: 'Posted your first Gist', unlocked: false },
    { id: 'flame-7', name: '7-Day Flame', family: 'consistency', evidence: 'Active 7 days in a row', unlocked: false },
  ],
};

const snapshot = (over: Partial<EngagementSnapshot> = {}): EngagementSnapshot => ({
  points: 0,
  awards: [],
  streak: null,
  badges: [],
  activeDays: [],
  ...over,
});

test('with no stored snapshot the derived numbers are returned untouched', () => {
  assert.equal(mergeEngagement(derived, null), derived);
});

test('an empty snapshot does not zero out the derived view', () => {
  // This is the first-frame case: the tables are empty, or the read has not
  // landed. Showing 0 points here would be a lie about work that did happen.
  const merged = mergeEngagement(derived, snapshot());
  assert.equal(merged.points.total, 25);
  assert.equal(merged.streak.current, 2);
  assert.equal(merged.badges.find((b) => b.id === 'rep-default')?.unlocked, true);
});

test('the ledger supersedes the derived total once it has rows', () => {
  const merged = mergeEngagement(
    derived,
    snapshot({
      points: 145,
      awards: [{ reason: 'visit', label: 'Days visited', count: 3, each: 10, total: 30 }],
    }),
  );
  assert.equal(merged.points.total, 145);
  assert.deepEqual(merged.points.awards, [{ reason: 'visit', label: 'Days visited', count: 3, each: 10, total: 30 }]);
});

test('a negative correction is carried through, not clamped away', () => {
  // The ledger is append-only; a mistake is fixed by adding a negative row.
  const merged = mergeEngagement(derived, snapshot({ points: -10, awards: [] }));
  assert.equal(merged.points.total, -10);
});

test('the stored streak wins, but a longer derived run is not lost', () => {
  const merged = mergeEngagement(
    derived,
    snapshot({ streak: { current: 1, longest: 3, freezes: 1, activeToday: false } }),
  );
  assert.equal(merged.streak.current, 1);
  // Derived knew about a run of 5 that the stored row has not caught up with.
  assert.equal(merged.streak.longest, 5);
  assert.equal(merged.streak.activeToday, false);
});

test('stored active days are preferred when present', () => {
  const merged = mergeEngagement(
    derived,
    snapshot({ activeDays: ['2026-12-03', '2026-12-01'] }),
  );
  assert.deepEqual(merged.streak.activeDays, ['2026-12-03', '2026-12-01']);
});

test('a held badge stays held even when the notice that earned it is gone', () => {
  const withoutNotice = {
    ...derived,
    points: { total: 0, awards: [] },
    badges: derived.badges.map((badge) => ({ ...badge, unlocked: false })),
  };
  const merged = mergeEngagement(withoutNotice, snapshot({ badges: [{ id: 'rep-default', family: 'service' }] }));
  assert.equal(merged.badges.find((b) => b.id === 'rep-default')?.unlocked, true);
});

test('a badge proven by the derivation stays unlocked before the trigger fires', () => {
  const merged = mergeEngagement(derived, snapshot());
  assert.equal(merged.badges.find((b) => b.id === 'rep-default')?.unlocked, true);
  assert.equal(merged.badges.find((b) => b.id === 'first-gist')?.unlocked, false);
});

test('an unearned badge is never unlocked by merging', () => {
  const merged = mergeEngagement(derived, snapshot({ badges: [{ id: 'rep-default', family: 'service' }] }));
  for (const id of ['first-gist', 'flame-7']) {
    assert.equal(merged.badges.find((b) => b.id === id)?.unlocked, false, id);
  }
});

test('a badge the catalogue does not know is still shown as earned', () => {
  const merged = mergeEngagement(derived, snapshot({ badges: [{ id: 'lab-regular', family: 'academic' }] }));
  const extra = merged.badges.find((b) => b.id === 'lab-regular');
  assert.ok(extra, 'the stored badge is not dropped');
  assert.equal(extra?.unlocked, true);
  assert.equal(extra?.family, 'academic');
  assert.equal(extra?.name, 'Lab Regular');
});

test('every ledger reason has a sentence for the breakdown', () => {
  // A reason the database accepts but the card cannot name would crash the list.
  for (const reason of ['notice', 'gist', 'upvote', 'helpful', 'material', 'visit', 'streak', 'moderation'] as const) {
    assert.ok(REASON_LABELS[reason]?.label, reason);
    assert.ok(REASON_LABELS[reason].each > 0, reason);
  }
});
