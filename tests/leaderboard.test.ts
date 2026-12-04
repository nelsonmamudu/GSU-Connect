/**
 * The leaderboard as the screen reads it.
 *
 * The database is tested separately (supabase/tests/campus-engagement.mjs covers
 * ranking, the Monday window, cohort scoping and access). What is tested here is
 * the promise the *screen* makes on top of those rows:
 *
 *   * a reader inside the top three is not shown twice and is not told they have
 *     a separate appended row;
 *   * a reader outside it is, and is ranked where the server said;
 *   * a reader on zero points is shown as unranked, never as a number;
 *   * a failed or empty read never looks like a win, and
 *   * a cohort of one is not dressed up as a leaderboard.
 *
 * Pure functions, no network, no DOM.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  boardSubtitle,
  isBoardWorthShowing,
  rankLabel,
  shapeBoard,
} from '../src/lib/leaderboard';
import type { BoardRow } from '../src/lib/leaderboard';

function row(over: Partial<BoardRow> & Pick<BoardRow, 'user_id'>): BoardRow {
  return {
    rank: 1,
    display_name: 'Student',
    avatar_id: null,
    photo_url: null,
    points: 0,
    is_me: false,
    ...over,
  };
}

const topThree = [
  row({ rank: 1, user_id: 'a', display_name: 'Amina', points: 90 }),
  row({ rank: 2, user_id: 'b', display_name: 'Bello', points: 70 }),
  row({ rank: 3, user_id: 'c', display_name: 'Chidi', points: 50 }),
];

test('a reader inside the top three is not appended as a separate row', () => {
  const board = shapeBoard([...topThree, row({ rank: 2, user_id: 'b', display_name: 'Bello', points: 70, is_me: true })]);
  // The server unions, so the duplicate should never arrive; if it does, it is
  // dropped rather than drawn as a second Bello.
  assert.equal(board.entries.length, 3);
  assert.equal(board.entries.filter((entry) => entry.isMe).length, 1);
  assert.equal(board.meInTopThree, true);
  assert.equal(board.me?.isOwnRowOutside, false);
  assert.match(boardSubtitle(board), /you are on it/);
});

test('a reader outside the top three gets their own row, marked as appended', () => {
  const board = shapeBoard([...topThree, row({ rank: 5, user_id: 'd', display_name: 'Dayo', points: 20, is_me: true })]);
  assert.equal(board.entries.length, 4);
  assert.equal(board.entries[3].isMe, true);
  assert.equal(board.meInTopThree, false);
  assert.equal(board.me?.isOwnRowOutside, true);
  assert.match(boardSubtitle(board), /then you/);
});

test('a reader on zero points is unranked and is shown as such', () => {
  const board = shapeBoard([...topThree, row({ rank: null, user_id: 'e', display_name: 'Emeka', points: 0, is_me: true })]);
  const me = board.me;
  assert.ok(me);
  assert.equal(me?.rank, null);
  assert.equal(me?.points, 0);
  assert.equal(rankLabel(me?.rank ?? null), '—');
  assert.match(boardSubtitle(board), /not scored yet/);
  // The unranked row sorts last, not first, so a zero does not top the board.
  assert.equal(board.entries[board.entries.length - 1].isMe, true);
});

test('the empty board says so instead of looking like a ranking', () => {
  const board = shapeBoard([]);
  assert.equal(board.empty, true);
  assert.equal(board.me, null);
  assert.match(boardSubtitle(board), /No points in your cohort yet this week/);
  assert.equal(isBoardWorthShowing(board), false);
});

test('a failed read is indistinguishable from an empty one, and both are silent', () => {
  // The caller passes whatever it got: null on error, [] on nothing. Neither may
  // produce a row, a rank or a subtitle that implies someone won something.
  for (const value of [null, undefined, [] as BoardRow[]]) {
    const board = shapeBoard(value);
    assert.equal(board.empty, true);
    assert.equal(board.entries.length, 0);
    assert.equal(isBoardWorthShowing(board), false);
  }
});

test('a cohort of one is not dressed up as a leaderboard', () => {
  const solo = shapeBoard([row({ rank: 1, user_id: 's', display_name: 'Solo', points: 10, is_me: true })]);
  assert.equal(solo.entries.length, 1);
  assert.equal(solo.meInTopThree, true);
  assert.equal(isBoardWorthShowing(solo), false, 'winning a field of one is not a signal');
});

test('a two-person cohort is a board', () => {
  const pair = shapeBoard([
    row({ rank: 1, user_id: 'a', display_name: 'Amina', points: 30 }),
    row({ rank: 2, user_id: 'b', display_name: 'Bello', points: 10, is_me: true }),
  ]);
  assert.equal(isBoardWorthShowing(pair), true);
});

test('ranks read as ordinals, including the teens', () => {
  assert.equal(rankLabel(1), '1st');
  assert.equal(rankLabel(2), '2nd');
  assert.equal(rankLabel(3), '3rd');
  assert.equal(rankLabel(4), '4th');
  assert.equal(rankLabel(11), '11th');
  assert.equal(rankLabel(12), '12th');
  assert.equal(rankLabel(13), '13th');
  assert.equal(rankLabel(21), '21st');
  assert.equal(rankLabel(102), '102nd');
  assert.equal(rankLabel(null), '—');
});

test('a blank or missing display name never renders as empty space', () => {
  const board = shapeBoard([row({ rank: 1, user_id: 'a', display_name: '   ' })]);
  assert.equal(board.entries[0].name, 'GSU Student');
});

test('nonsense points do not become NaN on screen', () => {
  const board = shapeBoard([row({ rank: 1, user_id: 'a', points: Number.NaN })]);
  assert.equal(board.entries[0].points, 0);
});

test('the board is ordered by rank even if the rows arrive shuffled', () => {
  const board = shapeBoard([
    row({ rank: 3, user_id: 'c', points: 50 }),
    row({ rank: 1, user_id: 'a', points: 90 }),
    row({ rank: null, user_id: 'z', points: 0, is_me: true }),
    row({ rank: 2, user_id: 'b', points: 70 }),
  ]);
  assert.deepEqual(
    board.entries.map((entry) => entry.userId),
    ['a', 'b', 'c', 'z'],
  );
});

test('ties on points keep the rank the server assigned', () => {
  const board = shapeBoard([
    row({ rank: 1, user_id: 'a', points: 40, is_me: true }),
    row({ rank: 1, user_id: 'b', points: 40 }),
  ]);
  assert.equal(board.entries[0].rank, 1);
  assert.equal(board.entries[1].rank, 1);
  assert.equal(board.meInTopThree, true);
});
