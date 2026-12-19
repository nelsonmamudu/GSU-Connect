import {test} from 'node:test';
import assert from 'node:assert/strict';
import {replayChain} from '../supabase/tests/chain/run-chain.mjs';

test('push claims fence concurrent attempts, retry failure, and mark only confirmed success',async()=>{
 const {db}=await replayChain(); const u='00000000-0000-4000-8000-000000001021', n='00000000-0000-4000-8000-000000001022';
 try{
  await db.exec(`create table if not exists phase1_private.signup_consent(user_id uuid primary key,age_confirmed_at timestamptz,terms_accepted_at timestamptz,policy_version text);
  insert into public.app_settings(key,value) values('policy_version','2026-12-01') on conflict(key) do update set value=excluded.value;
  insert into auth.users(id,email,raw_user_meta_data) values('${u}','push1021@example.invalid','{"full_name":"Synthetic","recovery_email":"push1021@example.invalid","age_confirmed":true,"terms_accepted":true,"policy_version":"2026-12-01"}');
  insert into public.notifications(id,user_id,kind,title) values('${n}','${u}','notice','Synthetic');
  insert into public.push_devices(token,user_id) values('synthetic-device','${u}');
  set role service_role;
  select public.prepare_push_device('${n}','synthetic-device');`);
  const claim=async()=>(await db.query(`select public.claim_push_device('${n}','synthetic-device') as lease`)).rows[0].lease;
  const finish=async(lease,state)=>(await db.query(`select public.finish_push_device('${n}','synthetic-device','${lease}','${state}') as ok`)).rows[0].ok;
  let lease=await claim(); assert.ok(lease); assert.equal(await claim(),null);
  assert.equal(await finish(lease,'retryable_failure'),true);
  await db.exec('reset role'); assert.equal((await db.query(`select pushed_at from public.notifications where id='${n}'`)).rows[0].pushed_at,null); await db.exec('set role service_role');
  assert.equal(await claim(),null);
  await db.exec(`reset role; update phase1_private.push_delivery set next_attempt_at=now() where notification_id='${n}'; set role service_role;`);
  lease=await claim(); assert.ok(lease);
  const staleLease=lease;
  await db.exec(`reset role; update phase1_private.push_delivery set lease_until=now()-interval '1 second' where notification_id='${n}'; set role service_role;`);
  lease=await claim(); assert.ok(lease); assert.notEqual(lease,staleLease);
  assert.equal(await finish(staleLease,'delivered'),false);
  assert.equal(await finish(lease,'delivered'),true); assert.equal(await claim(),null);
  await db.exec('reset role'); const row=(await db.query(`select pushed_at,push_delivery_state from public.notifications where id='${n}'`)).rows[0]; assert.ok(row.pushed_at); assert.equal(row.push_delivery_state,'delivered');
  await db.exec('set role authenticated'); await assert.rejects(db.exec(`select public.prepare_push_device('${n}','synthetic-device')`),/permission denied/);
 }finally{await db.close();}
});

test('device retry schedule is bounded, no-device is terminal, and retries do not block another device',async()=>{
 const {db}=await replayChain(); const u='00000000-0000-4000-8000-000000001031', n='00000000-0000-4000-8000-000000001032', no='00000000-0000-4000-8000-000000001033';
 try {
  await db.exec(`insert into public.app_settings(key,value) values('policy_version','2026-12-01') on conflict(key) do update set value=excluded.value;
   insert into auth.users(id,email,raw_user_meta_data) values('${u}','push1031@example.invalid','{"full_name":"Synthetic Retry","recovery_email":"push1031@example.invalid","age_confirmed":true,"terms_accepted":true,"policy_version":"2026-12-01"}');
   insert into public.notifications(id,user_id,kind,title) values('${n}','${u}','notice','Retry'),('${no}','${u}','notice','No devices');
   set role service_role; select public.mark_push_no_devices('${no}'); reset role;
   insert into public.push_devices(token,user_id) values('retry-device','${u}'),('other-device','${u}');
   set role service_role; select public.prepare_push_device('${n}','retry-device'); select public.prepare_push_device('${n}','other-device');`);
  for (const [i,seconds] of [[1,60],[2,300],[3,1800],[4,7200],[5,0]]) {
   const lease=(await db.query(`select public.claim_push_device('${n}','retry-device') lease`)).rows[0].lease; assert.ok(lease);
   assert.equal((await db.query(`select public.finish_push_device('${n}','retry-device','${lease}','retryable_failure') ok`)).rows[0].ok,true);
   await db.exec('reset role');
   const row=(await db.query(`select attempts,state,round(extract(epoch from next_attempt_at-now()))::int delay from phase1_private.push_delivery where notification_id='${n}' and token='retry-device'`)).rows[0];
   assert.equal(row.attempts,i);assert.equal(row.state,i===5?'permanent_failure':'retryable_failure');assert.ok(Math.abs(row.delay-seconds)<=2);
   if(i<5) await db.exec(`update phase1_private.push_delivery set next_attempt_at=now() where notification_id='${n}' and token='retry-device'`);
   await db.exec('set role service_role');
  }
  assert.equal((await db.query(`select public.claim_push_device('${n}','retry-device') lease`)).rows[0].lease,null);
  // A crash during attempt five is terminal, and its late success is fenced.
  await db.exec(`reset role; update phase1_private.push_delivery set state='processing',lease='00000000-0000-4000-8000-000000001099',lease_until=now()-interval '1 second' where notification_id='${n}' and token='retry-device'; set role service_role;`);
  assert.equal((await db.query(`select public.claim_push_device('${n}','retry-device') lease`)).rows[0].lease,null);
  assert.equal((await db.query(`select public.finish_push_device('${n}','retry-device','00000000-0000-4000-8000-000000001099','delivered') ok`)).rows[0].ok,false);
  const other=(await db.query(`select public.claim_push_device('${n}','other-device') lease`)).rows[0].lease; assert.ok(other);
  assert.equal((await db.query(`select public.finish_push_device('${n}','other-device','${other}','delivered') ok`)).rows[0].ok,true);
  await db.exec('reset role');
  const rows=(await db.query(`select id,push_delivery_state,pushed_at from public.notifications where id in ('${n}','${no}') order by id`)).rows;
  assert.equal(rows[0].push_delivery_state,'delivered'); assert.ok(rows[0].pushed_at); assert.equal(rows[1].push_delivery_state,'permanent_failure');assert.equal(rows[1].pushed_at,null);
 } finally {await db.close();}
});
