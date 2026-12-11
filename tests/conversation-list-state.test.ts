import test from 'node:test';
import assert from 'node:assert/strict';
import {parseConversationListState, getConversationListState, updateConversationListState, isConversationHidden, clearConversationReminder} from '../src/lib/conversationListState';

const values = new Map<string, string>();
let blocked = false;
Object.defineProperty(globalThis, 'localStorage', {configurable: true, value: {
  getItem: (key: string) => values.get(key) ?? null,
  setItem: (key: string, value: string) => { if (blocked) throw Error('storage blocked'); values.set(key, value); },
}});

test('list state validates malformed values and migrates only string legacy archives', () => {
  assert.deepEqual(parseConversationListState('{bad'), {archived: [], unread: [], deleted: {}});
  assert.deepEqual(parseConversationListState(null, '["a",2,"a"]'), {archived: ['a'], unread: [], deleted: {}});
  const state = parseConversationListState('{"archived":["a","a"],"unread":[null,"b"],"deleted":{"x":4,"bad":-1,"str":"5"}}');
  assert.deepEqual(state, {archived: ['a'], unread: ['b'], deleted: {x: 4}});
});
test('account-isolated preferences, legacy migration and synchronous consecutive updates', () => {
  values.set('gsu_archived_chats_test-a', '["legacy"]');
  assert.deepEqual(getConversationListState('test-a').archived, ['legacy']);
  assert.equal(updateConversationListState('test-a', s => ({...s, unread: ['one']})), true);
  updateConversationListState('test-a', s => ({...s, unread: [...s.unread, 'two']}));
  assert.deepEqual(getConversationListState('test-a').unread, ['one', 'two']);
  assert.deepEqual(getConversationListState('test-b'), {archived: [], unread: [], deleted: {}});
});
test('Delete differs from Archive and returns only on newer messages or reopening', () => {
  const s = {archived: [], unread: [], deleted: {chat: 100}};
  assert.equal(isConversationHidden(s, 'chat', 100), true);
  assert.equal(isConversationHidden(s, 'chat', 99), true);
  assert.equal(isConversationHidden(s, 'chat', 101), false);
  assert.equal(isConversationHidden(s, 'other', 0), false);
  assert.equal(isConversationHidden(s, 'toString', 0), false);
  updateConversationListState('test-c', () => ({...s, unread: ['chat']}));
  clearConversationReminder('test-c', 'chat');
  assert.deepEqual(getConversationListState('test-c'), {archived: [], unread: [], deleted: {}});
});
test('blocked storage reports a memory-only change instead of silently claiming persistence', () => {
  blocked = true;
  assert.equal(updateConversationListState('test-d', s => ({...s, archived: ['chat']})), false);
  assert.deepEqual(getConversationListState('test-d').archived, ['chat']);
  assert.equal(values.has('gsu_conversation_list_test-d'), false);
  blocked = false;
});
