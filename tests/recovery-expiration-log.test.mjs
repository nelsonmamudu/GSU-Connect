import {test} from 'node:test';
import assert from 'node:assert/strict';
import {replayChain} from '../supabase/tests/chain/run-chain.mjs';

test('verified recovery only, scoped log denial, and atomic expiration session revocation', async () => {
 const {db}=await replayChain();
 const a='00000000-0000-4000-8000-000000000401',u='00000000-0000-4000-8000-000000000402',sid='00000000-0000-4000-8000-000000000403',us='00000000-0000-4000-8000-000000000404';
 try {
  await db.exec("insert into public.app_settings(key,value) values ('policy_version','2026-12-01') on conflict(key) do update set value=excluded.value");
  // PGlite replay has no pgcrypto; stub the lookup only in this isolated test.
  await db.exec(`create or replace function phase1_private.recovery_email_lookup_hmac(mail text) returns text language sql stable as $$ select repeat(md5(lower(mail)),2) $$;`);
  await db.exec(`insert into auth.users(id,email,raw_user_meta_data) values
  ('${a}','ret-admin@example.invalid','{"full_name":"Synthetic Admin","recovery_email":"ret-admin@example.invalid","age_confirmed":true,"terms_accepted":true,"policy_version":"2026-12-01"}'),
  ('${u}','ret-user@example.invalid','{"full_name":"Synthetic User","recovery_email":"ret-user@example.invalid","age_confirmed":true,"terms_accepted":true,"policy_version":"2026-12-01"}');
  update public.profiles set status='approved',role='admin' where id='${a}';
  update public.profiles set status='approved' where id='${u}';
  insert into auth.sessions(id,user_id) values ('${sid}','${a}'),('${us}','${u}');
  select set_config('request.jwt.claims','{"sub":"${a}","role":"authenticated","session_id":"${sid}"}',false);`);
  assert.equal((await db.query("select to_regprocedure('public.set_recovery_email(text)') as f")).rows[0].f,null);
  assert.equal((await db.query("select * from public.resolve_password_reset_account('ret-user@example.invalid')")).rows.length,0);
  await db.exec(`insert into phase1_private.verified_recovery(user_id,email,email_key) values ('${u}','verified@example.invalid','verified@example.invalid')`);
  const row=(await db.query("select * from public.resolve_password_reset_account('verified@example.invalid')")).rows[0];
  assert.equal(row.recovery_email,'verified@example.invalid');
  await db.exec('select * from public.gist_unmask_log(5)');
  // A scoped moderator cannot read the global log; a global admin grant can.
  await db.exec(`insert into public.role_grants(user_id,role,scope_tier,scope_value) values ('${u}','moderator','department','Test');
    select set_config('request.jwt.claims','{"sub":"${u}","role":"authenticated","session_id":"${us}"}',false)`);
  await assert.rejects(db.exec('select * from public.gist_unmask_log(5)'),/not authorized/i);
  await db.exec(`insert into public.role_grants(user_id,role,scope_tier) values ('${u}','institution_admin','global');`);
  await db.exec('select * from public.gist_unmask_log(5)');
  await db.exec(`select set_config('request.jwt.claims','{"sub":"${a}","role":"authenticated","session_id":"${sid}"}',false)`);
  await db.exec(`select public.admin_expire_user('${u}')`);
  assert.equal((await db.query(`select count(*)::int n from auth.sessions where user_id='${u}'`)).rows[0].n,0);
  assert.equal((await db.query(`select count(*)::int n from auth.sessions where user_id='${a}'`)).rows[0].n,1);
  await db.exec(`select set_config('request.jwt.claims','{"sub":"${u}","role":"authenticated","session_id":"${us}"}',false)`);
  await assert.rejects(db.exec('select * from public.gist_unmask_log(5)'),/not authorized/i);
 } finally {await db.close();}
});
