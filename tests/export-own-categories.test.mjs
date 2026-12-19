import {test} from 'node:test';
import assert from 'node:assert/strict';
import {replayChain} from '../supabase/tests/chain/run-chain.mjs';
test('export returns only caller records without tokens, targets, or another author',async()=>{
 const {db}=await replayChain(),a='00000000-0000-4000-8000-000000001401',b='00000000-0000-4000-8000-000000001402',session='00000000-0000-4000-8000-000000001403';
 try{
 await db.exec(`insert into public.app_settings(key,value) values('policy_version','2026-12-01') on conflict(key) do update set value=excluded.value;
 insert into auth.users(id,email,raw_user_meta_data) values
 ('${a}','export1401@example.invalid','{"full_name":"Synthetic A","recovery_email":"export1401@example.invalid","age_confirmed":true,"terms_accepted":true,"policy_version":"2026-12-01"}'),
 ('${b}','export1402@example.invalid','{"full_name":"Synthetic B","recovery_email":"export1402@example.invalid","age_confirmed":true,"terms_accepted":true,"policy_version":"2026-12-01"}');
 update public.profiles set status='approved' where id in ('${a}','${b}');
 insert into auth.sessions(id,user_id) values('${session}','${a}');
 insert into public.marketplace_listings(seller_id,title,location) values('${a}','mine','campus'),('${b}','other','campus');
 insert into public.push_devices(token,user_id) values('secret-token','${a}'),('other-token','${b}');
 select set_config('request.jwt.claims','{"sub":"${a}","role":"authenticated","session_id":"${session}"}',false); set role authenticated;`);
 const query=async c=>(await db.query(`select * from public.export_own_category('${c}',0,500)`)).rows.map(r=>Object.values(r)[0]);
 const market=await query('marketplace'); assert.equal(market.length,1); assert.equal(market[0].title,'mine');
 const devices=await query('devices'); assert.equal(devices.length,1); assert.ok(!JSON.stringify(devices).includes('token'));
 const consent=await query('consent'); assert.equal(consent.length,2); assert.ok(consent.every(x=>x.document_hash===null));
 for (const c of ['statuses','moments','confessions','comments','reports','confession_votes','poll_votes','reactions','notification_preferences']) await query(c);
 await assert.rejects(db.exec("select * from public.export_own_category('other_user',0,1)"),/Unknown export/);
 } finally {await db.close();}
});
