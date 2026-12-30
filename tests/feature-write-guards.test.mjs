import {test} from 'node:test';
import assert from 'node:assert/strict';
import {replayChain} from '../supabase/tests/chain/run-chain.mjs';

test('owner feature lifecycles and protected fields', async () => {
 const {db}=await replayChain(); const id=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
 const a=id(701),b=id(702),c=id(703),session=id(801);
 const claim=async (u,s)=>db.exec(`select set_config('request.jwt.claims','{"sub":"${u}","role":"authenticated","session_id":"${s}"}',false)`);
 try {
  await db.exec("insert into public.app_settings(key,value) values ('policy_version','2026-12-01') on conflict(key) do update set value=excluded.value");
  await db.exec("insert into public.feature_flags(key,label,description,enabled) values ('marketplace','Marketplace','test fixture',true),('rides_errands','Rides and errands','test fixture',true),('voice_calls','Voice calls','test fixture',true) on conflict (key) do update set enabled=true");
  await db.exec(`alter table public.profiles add column if not exists faculty text;
   insert into auth.users(id,email,raw_user_meta_data) values
   ('${a}','feature-a@example.invalid','{"full_name":"Synthetic A","recovery_email":"feature-a@example.invalid","age_confirmed":true,"terms_accepted":true,"policy_version":"2026-12-01"}'),
   ('${b}','feature-b@example.invalid','{"full_name":"Synthetic B","recovery_email":"feature-b@example.invalid","age_confirmed":true,"terms_accepted":true,"policy_version":"2026-12-01"}'),
   ('${c}','feature-c@example.invalid','{"full_name":"Synthetic C","recovery_email":"feature-c@example.invalid","age_confirmed":true,"terms_accepted":true,"policy_version":"2026-12-01"}');
   update public.profiles set status='approved',role='class_rep',department='CS',level='200' where id='${a}';
   update public.profiles set status='approved',department='CS',level='200' where id in ('${b}','${c}');
   insert into auth.sessions(id,user_id) values ('${session}','${a}'),('${id(802)}','${b}'),('${id(803)}','${c}');
   insert into public.notifications(id,user_id,kind,title,body,link) values ('${id(704)}','${a}','system','Synthetic','original','/test');
   insert into public.calls(id,caller_id,receiver_id,status) values ('${id(705)}','${a}','${b}','ringing');
  `);
  await claim(a,session); await db.exec('set role authenticated');
  await db.exec(`insert into public.marketplace_listings(id,seller_id,title,location) values ('${id(706)}','${a}','Synthetic','Campus');
   update public.marketplace_listings set title='Changed',is_sold=true where id='${id(706)}';
   insert into public.rides_errands(id,posted_by,post_type,origin,destination) values ('${id(707)}','${a}','Ride Share','A','B');
   update public.rides_errands set note='Changed' where id='${id(707)}';`);
  await assert.rejects(db.exec(`insert into public.marketplace_listings(seller_id,title,location) values ('${b}','Spoof','Campus')`),/row-level security/);
  await assert.rejects(db.exec(`insert into public.rides_errands(posted_by,post_type,origin,destination) values ('${b}','Ride Share','A','B')`),/row-level security/);
  await assert.rejects(db.exec(`update public.marketplace_listings set seller_id='${b}' where id='${id(706)}'`),/row-level security/);
  await assert.rejects(db.exec(`update public.rides_errands set posted_by='${b}' where id='${id(707)}'`),/row-level security/);
  await db.exec(`insert into public.resources(title,course_code,department,level,file_url,uploaded_by) values ('Synthetic','SYN101','CS','200','https://media.gsuconnect.com/resources/${a}/file.pdf','${a}')`);
  const resource=(await db.query(`select id,approval_status from public.resources where uploaded_by='${a}'`)).rows[0];
  assert.equal(resource.approval_status,'pending');
  for(const col of ["approval_status='approved'",`reviewed_by='${a}'`,"reviewed_at=now()","rejection_reason='x'","scope_tier='global'","target_department='Arts'"]) await assert.rejects(db.exec(`update public.resources set ${col} where id='${resource.id}'`),/permission denied/);
  await assert.rejects(db.exec(`select public.review_scoped_item('resource','${resource.id}','approve',null)`),/own resource/);
  await db.exec(`update public.resources set title='Updated' where id='${resource.id}'`);
  assert.equal((await db.query(`select approval_status from public.resources where id='${resource.id}'`)).rows[0].approval_status,'pending');
  for(const field of [`created_by`, `created_at`]) {
    const value = field === 'created_by' ? `'${b}'` : `now()-interval '1 day'`;
    await assert.rejects(db.exec(`insert into public.events(title,start_time,end_time,${field}) values ('Spoof',now(),now(),${value})`),/permission denied/);
  }
  await db.exec(`insert into public.events(title,department,start_time,end_time) values ('Synthetic','CS',now(),now())`);
  const event=(await db.query(`select id,created_by,created_at from public.events where title='Synthetic'`)).rows[0]; assert.equal(event.created_by,a);
  for(const col of [`id='${id(708)}'`,`created_by='${b}'`,`created_at=now()-interval '1 day'`]) await assert.rejects(db.exec(`update public.events set ${col} where id='${event.id}'`),/permission denied/);
  await assert.rejects(db.exec(`insert into public.events(id,title,start_time,end_time) values ('${id(708)}','Spoof',now(),now())`),/permission denied/);
  await db.exec(`insert into public.statuses(id,user_id,content,expires_at) values ('${id(709)}','${a}','Hi',now()+interval '24 hours')`);
  await assert.rejects(db.exec(`insert into public.statuses(user_id,content,expires_at) values ('${a}','Long',now()+interval '24 hours 1 second')`),/24 hours/);
  await assert.rejects(db.exec(`update public.statuses set expires_at=expires_at+interval '1 second' where id='${id(709)}'`),/cannot be extended|24 hours/);
  await db.exec(`update public.statuses set expires_at=expires_at-interval '1 hour' where id='${id(709)}'; update public.notifications set read_at=now() where id='${id(704)}'`);
  for(const col of ["body='changed'","link='/evil'","created_at=now()","pushed_at=now()",`user_id='${b}'`]) await assert.rejects(db.exec(`update public.notifications set ${col} where id='${id(704)}'`),/permission denied/);
  await db.exec(`update public.calls set offer='{"sdp":"caller"}',caller_candidates='[{"candidate":"a"}]' where id='${id(705)}'`);
  await assert.rejects(db.exec(`update public.calls set receiver_candidates='[]'::jsonb || '[{"candidate":"wrong"}]'::jsonb where id='${id(705)}'`),/Receiver call fields/);
  await assert.rejects(db.exec(`update public.calls set answer='{"sdp":"wrong"}' where id='${id(705)}'`),/Receiver call fields/);
  await assert.rejects(db.exec(`update public.calls set status='accepted' where id='${id(705)}'`),/Invalid call status/);
  await claim(b,id(802));
  assert.equal((await db.query(`update public.marketplace_listings set title='Not mine' where id='${id(706)}' returning id`)).rows.length,0);
  assert.equal((await db.query(`update public.rides_errands set note='Not mine' where id='${id(707)}' returning id`)).rows.length,0);
  assert.equal((await db.query(`delete from public.marketplace_listings where id='${id(706)}' returning id`)).rows.length,0);
  assert.equal((await db.query(`update public.notifications set read_at=now() where id='${id(704)}' returning id`)).rows.length,0);
  await assert.rejects(db.exec(`update public.calls set offer='{"sdp":"wrong"}' where id='${id(705)}'`),/Caller call fields/);
  await assert.rejects(db.exec(`update public.calls set caller_candidates='[{"candidate":"wrong"}]' where id='${id(705)}'`),/Caller call fields/);
  await db.exec(`update public.calls set answer='{"sdp":"receiver"}',receiver_candidates='[{"candidate":"b"}]',status='accepted',started_at=now() where id='${id(705)}'`);
  await assert.rejects(db.exec(`update public.calls set status='ringing' where id='${id(705)}'`),/Invalid call status/);
  await db.exec(`update public.calls set status='ended',ended_at=now() where id='${id(705)}'`);
  await assert.rejects(db.exec(`update public.calls set status='accepted' where id='${id(705)}'`),/already ended/);
  await claim(c,id(803)); assert.equal((await db.query(`update public.calls set status='ended' where id='${id(705)}' returning id`)).rows.length,0);
  await claim(a,session); await db.exec(`delete from public.marketplace_listings where id='${id(706)}'`);
  await db.exec('reset role'); assert.equal((await db.query(`select count(*)::int n from public.marketplace_listings where id='${id(706)}'`)).rows[0].n,0);
 } finally {await db.close();}
});
