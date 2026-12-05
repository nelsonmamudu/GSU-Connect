import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPollTallies,
  buildPostPoll,
  formatPollTimeLeft,
  isPollClosed,
  parseLegacyPoll,
  shouldShowPollResults,
  validatePollDraft,
} from '../src/lib/postPolls';

const ts = (ms: number) => ({ toMillis: () => ms }) as never;

test('validatePollDraft trims and accepts 2–4 distinct options', () => {
  const { draft, error } = validatePollDraft('  Best venue?  ', [' SLT 1 ', 'Library']);
  assert.equal(error, null);
  assert.deepEqual(draft, { question: 'Best venue?', options: ['SLT 1', 'Library'] });
});

test('validatePollDraft rejects missing question, <2 options, duplicates and long options', () => {
  assert.match(validatePollDraft('  ', ['A', 'B']).error ?? '', /question/i);
  assert.match(validatePollDraft('Q?', ['A', '  ']).error ?? '', /at least two/i);
  assert.match(validatePollDraft('Q?', ['Hall A', 'hall a']).error ?? '', /different/i);
  assert.match(validatePollDraft('Q?', ['x'.repeat(61), 'B']).error ?? '', /60 characters/i);
  assert.match(validatePollDraft('Q?', ['A', 'B', 'C', 'D', 'E']).error ?? '', /at most 4/i);
});

test('buildPollTallies maps server rows to option indexes and ignores out-of-range rows', () => {
  assert.deepEqual(
    buildPollTallies(
      [
        { option_index: 0, vote_count: '4' },
        { option_index: '2', vote_count: 7 },
        { option_index: 9, vote_count: 100 },
        { option_index: -1, vote_count: 3 },
      ],
      3,
    ),
    [4, 0, 7],
  );
});

test('buildPostPoll totals votes and clamps invalid myVote to null', () => {
  const poll = buildPostPoll({
    question: ' Q? ',
    options: ['A', 'B'],
    tallies: [{ option_index: 1, vote_count: 3 }],
    myVote: 5,
  });
  assert.ok(poll);
  assert.equal(poll.totalVotes, 3);
  assert.deepEqual(poll.counts, [0, 3]);
  assert.equal(poll.myVote, null);
});

test('results show only after voting or once closed, and time left is human', () => {
  const now = 1_800_000_000_000;
  const open = buildPostPoll({
    question: 'Q?',
    options: ['A', 'B'],
    endsAt: ts(now + 45 * 60_000),
  })!;
  assert.equal(isPollClosed(open, now), false);
  assert.equal(shouldShowPollResults(open, now), false);
  assert.equal(formatPollTimeLeft(open.endsAt, now), '45m left');
  assert.equal(formatPollTimeLeft(open.endsAt, now + 60 * 60_000), 'Final results');
  assert.equal(shouldShowPollResults(open, now + 60 * 60_000), true);
  assert.equal(shouldShowPollResults({ ...open, myVote: 0 }, now), true);
});

test('legacy [[poll]] bodies still parse for pre-migration rows', () => {
  const parsed = parseLegacyPoll('[[poll]]{"q":"Lunch?","o":["RSH","Tumfure"]}\nVote below');
  assert.deepEqual(parsed, {
    poll: { q: 'Lunch?', o: ['RSH', 'Tumfure'] },
    caption: 'Vote below',
  });
  assert.equal(parseLegacyPoll('Just a normal post'), null);
});
