import {test} from 'node:test';
import assert from 'node:assert/strict';
import {replayChain} from '../supabase/tests/chain/run-chain.mjs';
test('profile owner has only content columns and proof is bound to a pending owner',async()=>{
 const {db}=await replayChain(), u='00000000-0000-4000-8000-000000001201';
 try{
 await db.exec(`insert into public.app_settings(key,value) values('policy_version','2026-12-01') on conflict(key) do update set value=excluded.value;
 insert into auth.users(id,email,raw_user_meta_data) values('${u}','profile1201@example.invalid','{"full_name":"Synthetic","recovery_email":"profile1201@example.invalid","age_confirmed":true,"terms_accepted":true,"policy_version":"2026-12-01"}');
 insert into auth.sessions(id,user_id) values('00000000-0000-4000-8000-000000001202','${u}');
 insert into storage.buckets(id,name) values('id-cards','id-cards') on conflict do nothing;
 insert into storage.objects(bucket_id,name,owner_id) values('id-cards','${u}/proof.pdf','${u}');
 select set_config('request.jwt.claims','{"sub":"${u}","role":"authenticated","session_id":"00000000-0000-4000-8000-000000001202"}',false); set role authenticated;`);
 for (const col of ['id','role','status','matric_no','staff_id','department','level','email','id_card_path','rejection_reason','assigned_reviewer_id','last_reminder_at','is_online','created_at','grad_year','is_alumni','is_exempt','verify_deadline','alumni_verified_at','expires_at','anonymized_at'])
  await assert.rejects(db.exec(`update public.profiles set ${col}=${col} where id='${u}'`),/permission denied/,col);
 await db.exec(`update public.profiles set full_name='Synthetic Name',phone='1234567890',study_bio='Bio' where id='${u}'; select public.attach_own_proof('${u}/proof.pdf');`);
 await assert.rejects(db.exec("select public.attach_own_proof('someone-else/proof.pdf')"),/Invalid proof path/);
 await db.exec('reset role'); assert.equal((await db.query(`select id_card_path from public.profiles where id='${u}'`)).rows[0].id_card_path,`${u}/proof.pdf`);
 }finally{await db.close();}
});
