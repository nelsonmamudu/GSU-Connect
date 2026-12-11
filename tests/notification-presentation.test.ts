import test from 'node:test';
import assert from 'node:assert/strict';
import {matchesNotificationFilter,notificationGroup,notificationTimeLabel} from '../src/lib/notificationPresentation';
import type {AppNotification} from '../src/services/notifications';
const base: AppNotification={id:'n',kind:'system',title:'Account',body:'Approved',link:null,entityId:null,readAt:null,createdAt:'bad'};
test('source Mentions groups message and supported post activity, not an invented tagged-mention signal',()=>{
  const post={...base,link:'/?post=00000000-0000-4000-8000-000000000001'};
  for(const item of [{...base,kind:'chat' as const},post]){assert.equal(matchesNotificationFilter(item,'mentions'),true);assert.equal(matchesNotificationFilter(item,'notices'),false);}
  for(const kind of ['system','notice','moderation'] as const){assert.equal(matchesNotificationFilter({...base,kind},'notices'),true);assert.equal(matchesNotificationFilter({...base,kind},'mentions'),false);}
  assert.equal(matchesNotificationFilter({...base,link:'/?post=invalid'},'mentions'),false);
  assert.equal(matchesNotificationFilter(base,'all'),true);
});
test('invalid dates stay visible under Earlier; future clocks do not produce negative relative times',()=>{
  const now=new Date(2026,11,10,12).getTime();
  assert.equal(notificationGroup('bad',now),'Earlier');assert.equal(notificationTimeLabel('bad',now),'Date unavailable');
  assert.equal(notificationTimeLabel(new Date(now+60000).toISOString(),now),'now');
  assert.equal(notificationTimeLabel(new Date(now-23*60000).toISOString(),now),'23m');
  assert.equal(notificationGroup(new Date(2026,11,10,0).toISOString(),now),'Today');
  assert.equal(notificationGroup(new Date(2026,11,9,23,59).toISOString(),now),'Earlier');
});
