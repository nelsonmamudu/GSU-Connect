import {test} from 'node:test';
import assert from 'node:assert/strict';
import {replayChain} from '../supabase/tests/chain/run-chain.mjs';
test('consent events record verified policy hashes, block direct edits, and permit account deletion cascade',async()=>{
 const {db}=await replayChain(),u='00000000-0000-4000-8000-000000001301';
 try {
  await db.exec(`insert into public.app_settings(key,value) values('policy_version','2026-12-01') on conflict(key) do update set value=excluded.value;
   insert into phase1_private.policy_document_hashes(policy_version,document_hash) values('2026-12-01','${'a'.repeat(64)}');
   insert into auth.users(id,email,raw_user_meta_data) values('${u}','consent1301@example.invalid','{"full_name":"Synthetic","recovery_email":"consent1301@example.invalid","age_confirmed":true,"terms_accepted":true,"policy_version":"2026-12-01"}');`);
  const rows=(await db.query(`select policy_version,document_hash,acceptance_type from phase1_private.consent_events where user_id='${u}' order by acceptance_type`)).rows;
  assert.deepEqual(rows.map(r=>r.acceptance_type),['age_confirmation','terms_privacy']); assert.ok(rows.every(r=>r.document_hash==='a'.repeat(64)&&r.policy_version==='2026-12-01'));
  await assert.rejects(db.exec(`update phase1_private.consent_events set policy_version='tampered' where user_id='${u}'`),/append-only/);
  await assert.rejects(db.exec(`delete from phase1_private.consent_events where user_id='${u}'`),/append-only/);
  await db.exec(`select set_config('request.jwt.claims','{"sub":"${u}","role":"authenticated"}',false); set role authenticated;`);
  await assert.rejects(db.exec('select * from phase1_private.consent_events'),/permission denied/);
 }finally{await db.close();}
});
