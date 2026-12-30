import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { formatOnlineCount, pluralise } from '../src/utils/pluralise';

const read = (rel: string) => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');

test('pluralise formats 0, 1, and plural counts with UK locale and optional zero-count phrase', () => {
  assert.equal(pluralise(0, 'notice', 'notices', 'No notices yet'), 'No notices yet');
  assert.equal(pluralise(1, 'notice', 'notices', 'No notices yet'), '1 notice');
  assert.equal(pluralise(4, 'notice', 'notices', 'No notices yet'), '4 notices');

  assert.equal(pluralise(0, 'class', 'classes', 'No classes this week'), 'No classes this week');
  assert.equal(pluralise(1, 'class', 'classes'), '1 class');
  assert.equal(pluralise(3, 'class', 'classes'), '3 classes');

  assert.equal(pluralise(0, 'vote', 'votes', 'No votes yet'), 'No votes yet');
  assert.equal(pluralise(1, 'vote', 'votes', 'No votes yet'), '1 vote');
  assert.equal(pluralise(1250, 'vote', 'votes', 'No votes yet'), '1,250 votes');

  // Without explicit zero phrase, 0 uses the plural noun.
  assert.equal(pluralise(0, 'message'), '0 messages');
  assert.equal(pluralise(1, 'message'), '1 message');
});

test('formatOnlineCount replaces bare "0 online" with "No one active right now"', () => {
  assert.equal(formatOnlineCount(0), 'No one active right now');
  assert.equal(formatOnlineCount(1), '1 online');
  assert.equal(formatOnlineCount(42), '42 online');
});

test('PostActionsBar hides bare zero counts while preserving zeroReplyLabel and accessible labels', () => {
  const src = read('src/components/feed/PostActionsBar.tsx');
  assert.match(src, /zeroReplyLabel/);
  assert.match(src, /replyCount > 0 \? \(\s*formatCompactCount\(replyCount\)\s*\) : null/); // reply count is plain text in the button
  assert.doesNotMatch(src, /repostCount/); // No server tally exists; never fabricate one.
  assert.match(src, /Mark for resharing on this device/);
  assert.match(src, /likeCount > 0 \? <span>\{formatCompactCount\(likeCount\)\}<\/span> : null/);
  assert.match(src, /aria-label=/);
});
