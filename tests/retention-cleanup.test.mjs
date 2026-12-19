import {test} from 'node:test';
import assert from 'node:assert/strict';
import {replayChain} from '../supabase/tests/chain/run-chain.mjs';

test('retention preserves recent, open and unresolved-age records and queues known expired media', async () => {
 const {db}=await replayChain();
 const u='00000000-0000-4000-8000-000000000341',cdn='https://media.gsuconnect.com/';
 try {
  await db.exec("insert into public.app_settings(key,value) values ('policy_version','2026-12-01') on conflict(key) do update set value=excluded.value");
  await db.exec(`insert into auth.users(id,email,raw_user_meta_data) values ('${u}','retention-341@example.invalid','{"full_name":"Synthetic Retention","recovery_email":"retention-341@example.invalid","age_confirmed":true,"terms_accepted":true,"policy_version":"2026-12-01"}');
   insert into public.client_errors(kind,message,created_at) values ('error','old',now()-interval '91 days'),('error','new',now()-interval '89 days');
   insert into public.funnel_events(event,user_id,session_id,created_at) values ('old','${u}','s',now()-interval '181 days'),('new','${u}','s',now()-interval '179 days');
   insert into public.notifications(id,user_id,kind,title,created_at) values ('00000000-0000-4000-8000-000000000342','${u}','system','old',now()-interval '91 days'),('00000000-0000-4000-8000-000000000343','${u}','system','new',now()-interval '89 days');
   insert into public.message_reports(id,chat_id,reporter_id,reason,target_kind,message_id,reported_user_id,status) values
   ('00000000-0000-4000-8000-000000000344','00000000-0000-4000-8000-000000000349','${u}','other','conversation',null,null,'resolved'),
   ('00000000-0000-4000-8000-000000000345','00000000-0000-4000-8000-000000000349','${u}','other','conversation',null,null,'resolved'),
   ('00000000-0000-4000-8000-000000000346','00000000-0000-4000-8000-000000000349','${u}','other','conversation',null,null,'open'),
   ('00000000-0000-4000-8000-000000000347','00000000-0000-4000-8000-000000000349','${u}','other','conversation',null,null,'resolved');
   update public.message_reports set retention_resolved_at=now()-interval '181 days' where id='00000000-0000-4000-8000-000000000344';
   update public.message_reports set retention_resolved_at=null where id='00000000-0000-4000-8000-000000000347';
   insert into public.statuses(id,user_id,media_url,expires_at) values
    ('00000000-0000-4000-8000-000000000351','${u}','${cdn}chat-media/${u}/old.jpg',now()-interval '8 days'),
    ('00000000-0000-4000-8000-000000000352','${u}','${cdn}chat-media/${u}/recent.jpg',now()-interval '6 days'),
    ('00000000-0000-4000-8000-000000000353','${u}','https://unknown.invalid/untracked.jpg',now()-interval '8 days');
   insert into public.moments(id,author_id,media_url,poster_url,expires_at) values
    ('00000000-0000-4000-8000-000000000354','${u}','${cdn}chat-media/${u}/old.mp4','${cdn}chat-media/${u}/poster.jpg',now()-interval '31 days'),
    ('00000000-0000-4000-8000-000000000355','${u}','${cdn}chat-media/${u}/new.mp4',null,now()-interval '29 days');
   update public.moments set expires_at=now()-interval '31 days' where id='00000000-0000-4000-8000-000000000354';
   update public.moments set expires_at=now()-interval '29 days' where id='00000000-0000-4000-8000-000000000355';
   insert into public.media_assets(key,owner,bucket,width,height,thumb_key) values ('chat-media/${u}/poster.jpg','${u}','chat-media',10,10,'chat-media/${u}/poster-thumb.jpg');
  `);
  const result=(await db.query('select phase1_private.cleanup_retained_data(500) as result')).rows[0].result;
  assert.deepEqual(result,{client_errors:1,funnel_events:1,message_reports:1,notifications:1,statuses:1,moments:1});
  assert.equal((await db.query("select count(*)::int n from public.message_reports")).rows[0].n,3);
  assert.equal((await db.query("select count(*)::int n from public.statuses")).rows[0].n,2);
  assert.equal((await db.query("select count(*)::int n from public.moments")).rows[0].n,1);
  const keys=(await db.query('select object_key from phase1_private.media_deletion_queue')).rows.map(r=>r.object_key);
  for(const k of ['old.jpg','old.mp4','poster.jpg','poster-thumb.jpg']) assert.ok(keys.includes(`${u}/${k}`),k);
  assert.equal((await db.query('select phase1_private.cleanup_retained_data(500) as result')).rows[0].result.statuses,0);
  await db.exec('set role authenticated');
  await assert.rejects(db.exec('select phase1_private.cleanup_retained_data(500)'),/permission denied/i);
  await db.exec('reset role');
 } finally { await db.close(); }
});
