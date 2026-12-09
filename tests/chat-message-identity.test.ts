import test from 'node:test';
import assert from 'node:assert/strict';
import {isDuplicateMessageId} from '../src/lib/chatMessageIdentity';

test('only a duplicate of this message identity is an acknowledgement', () => {
  const id = '6fe09d40-4e6a-444e-9627-817947071ef1';
  assert.equal(isDuplicateMessageId({code: '23505', details: `Key (id)=(${id}) already exists.`}, id), true);
  assert.equal(isDuplicateMessageId({code: '23505', message: 'duplicate key violates unique constraint "messages_pkey"'}, id), true);
  assert.equal(isDuplicateMessageId({code: '23505', details: 'Key (sender_id)=(other) already exists.'}, id), false);
  assert.equal(isDuplicateMessageId({code: '23505', details: 'Key (id)=(another) already exists.'}, id), false);
  assert.equal(isDuplicateMessageId({code: '42501', details: `Key (id)=(${id})`}, id), false);
});
