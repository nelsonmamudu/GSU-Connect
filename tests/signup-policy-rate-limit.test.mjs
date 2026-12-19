import {test} from 'node:test';
import assert from 'node:assert/strict';
import {replayChain} from '../supabase/tests/chain/run-chain.mjs';

test('signup checks current policy and identifier lookups enforce two durable buckets',async()=>{
 const {db}=await replayChain();
 try {
  await db.exec(`create table if not exists phase1_private.signup_consent(user_id uuid primary key,age_confirmed_at timestamptz,terms_accepted_at timestamptz,policy_version text);
   insert into public.app_settings(key,value) values('policy_version','2026-12-01') on conflict(key) do update set value=excluded.value;`);
  const signup=(n,version)=>db.exec(`insert into auth.users(id,email,raw_user_meta_data) values ('00000000-0000-4000-8000-00000000${n}','policy${n}@example.invalid',jsonb_build_object('full_name','Synthetic','recovery_email','policy${n}@example.invalid','age_confirmed',true,'terms_accepted',true${version===null?'':`, 'policy_version','${version}'`}))`);
  await assert.rejects(signup('1011',null),/policy version/i);
  await assert.rejects(signup('1012','2026-11-22'),/policy version/i);
  await signup('1013','2026-12-01');
  assert.equal((await db.query("select policy_version from phase1_private.signup_consent where user_id='00000000-0000-4000-8000-000000001013'")).rows[0].policy_version,'2026-12-01');
  await db.exec(`select set_config('request.headers','{"x-forwarded-for":"192.0.2.41"}',false); set role anon; select public.identifier_available('matric','SYN001'); select public.identifier_available('matric','SYN002'); reset role;`);
  let rows=(await db.query("select bucket,hits from phase1_private.rate_limits where bucket like 'identifier_available%' order by bucket,hits")).rows;
  assert.deepEqual(rows.map(x=>[x.bucket,x.hits]),[['identifier_available',1],['identifier_available',1],['identifier_available_identifier',1],['identifier_available_identifier',1],['identifier_available_ip',2]]);
  await db.exec("update phase1_private.rate_limit_config set max_hits=1 where bucket='identifier_available_identifier'; select set_config('request.headers','{\"x-forwarded-for\":\"192.0.2.42\"}',false); set role anon;");
  await assert.rejects(db.exec("select public.identifier_available('matric','SYN001')"),/RATE_LIMITED/);
  await db.exec("reset role; select set_config('request.headers','{\"x-forwarded-for\":\"192.0.2.41\"}',false); update phase1_private.rate_limit_config set max_hits=2 where bucket='identifier_available_ip'; set role anon;");
  await assert.rejects(db.exec("select public.identifier_available('matric','SYN003')"),/RATE_LIMITED/);
  await db.exec("reset role; delete from phase1_private.rate_limit_config where bucket='identifier_available_ip'; set role anon;");
  await assert.rejects(db.exec("select public.identifier_available('matric','SYN003')"),/configuration unavailable/);
 } finally {await db.close();}
});
