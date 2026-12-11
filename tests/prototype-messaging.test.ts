import test from 'node:test';
import assert from 'node:assert/strict';
import { hiddenMessagesKey, readHiddenMessages } from '../src/lib/hiddenMessages';
import { isOfficialChat, storedChatLevel } from '../src/lib/chatPresentation';
import { formatBubbleTime, type ChatThread } from '../src/types';

const chat = (over: Partial<ChatThread> = {}): ChatThread => ({id:'c1',type:'custom',name:'Science Faculty',department:'Science',level:'',participantIds:[],lastMessageSender:'',lastMessageText:'',...over});

test('official presentation requires explicit server metadata, never a display-name guess', () => {
  assert.equal(isOfficialChat(chat()),false);
  assert.equal(isOfficialChat(chat({sourceGroupType:'custom'})),false);
  assert.equal(isOfficialChat(chat({sourceGroupType:'announcement'})),true);
  assert.equal(isOfficialChat(chat({sourceGroupType:'faculty',name:'Renamed channel'})),true);
  assert.equal(isOfficialChat(chat({sourceGroupType:'general'})),false);
});

test('legacy numeric cohort labels do not turn into All levels when no grad_year exists', () => {
  for(const level of ['200','200L','200 Level'])assert.equal(storedChatLevel(chat({level})),'200 Level');
  assert.equal(storedChatLevel(chat({level:'Class of 2028'})),'Class of 2028');
  assert.equal(storedChatLevel(chat({level:'Alumni'})),'Alumni');
  assert.equal(storedChatLevel(chat()),null);
  assert.equal(storedChatLevel(chat({level:'Staff'})),null);
});

test('delete-for-me keys isolate account and room, including separator-shaped identifiers', () => {
  const a=hiddenMessagesKey('a:b','c');
  assert.notEqual(a,hiddenMessagesKey('a','b:c'));
  assert.notEqual(a,hiddenMessagesKey('another','c'));
  assert.notEqual(a,hiddenMessagesKey('a:b','another'));
});

test('device deletion cache rejects malformed, unavailable and non-string entries', () => {
  assert.deepEqual([...readHiddenMessages(undefined,'key')],[]);
  assert.deepEqual([...readHiddenMessages({getItem:()=>{throw Error('Denied');}},'key')],[]);
  for(const value of ['not json','null','{}','true'])assert.deepEqual([...readHiddenMessages({getItem:()=>value},'key')],[]);
  assert.deepEqual([...readHiddenMessages({getItem:()=>JSON.stringify(['m1','m1',null,1,'',{},'x'.repeat(201),'m2'])},'key')],['m1','m2']);
});

test('message clock uses the reference two-digit twelve-hour format and keeps unknown times honest', () => {
  // Local wall time, independent of the test host timezone.
  assert.equal(formatBubbleTime(new Date(2026,11,7,9,5).getTime()),'09:05 AM');
  assert.equal(formatBubbleTime(new Date(2026,11,7,16,19).getTime()),'04:19 PM');
  assert.equal(formatBubbleTime(null),'Just now');
});
