import {test} from 'node:test';
import assert from 'node:assert/strict';
import {replayChain} from '../supabase/tests/chain/run-chain.mjs';

test('review sessions, cohort boundary, invites and grant scope fail closed', async () => {
 const {db}=await replayChain();
 const id=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
 const actor=async n=>db.exec(`select set_config('request.jwt.claims','{"sub":"${id(n)}","role":"authenticated","session_id":"${id(n+100)}"}',false)`);
 try {
  await db.exec("insert into public.app_settings(key,value) values ('policy_version','2026-12-01') on conflict(key) do update set value=excluded.value");
  // Replay baseline has an older role constraint; staging supports dept_admin.
  await db.exec("alter table public.profiles add column if not exists faculty text; alter table public.profiles drop constraint profiles_role_check; alter table public.profiles add constraint profiles_role_check check (role in ('student','staff','lecturer','class_rep','dept_helper','admin','dept_admin'))");
  for (const [n,role,status,dept,level] of [[501,'class_rep','approved','CS','200'],[502,'student','pending','CS','200'],[503,'student','pending','CS','300'],[504,'student','pending','Arts','200'],[505,'dept_admin','approved','CS','200'],[506,'student','approved','Arts','200'],[507,'student','approved','CS','200']]) {
   await db.exec(`insert into auth.users(id,email,raw_user_meta_data) values ('${id(n)}','synthetic-${n}@example.invalid','{"full_name":"Synthetic ${n}","recovery_email":"synthetic-${n}@example.invalid","age_confirmed":true,"terms_accepted":true,"policy_version":"2026-12-01"}');
    update public.profiles set role='${role}',status='${status}',department='${dept}',level='${level}',matric_no='SYN-${n}' where id='${id(n)}';
    insert into auth.sessions(id,user_id) values ('${id(n+100)}','${id(n)}');`);
  }
  for(const n of [502,503,504]) await db.exec(`insert into storage.objects(bucket_id,name) values ('id-cards','${id(n)}/proof.jpg'); update public.profiles set id_card_path='${id(n)}/proof.jpg' where id='${id(n)}'`);
  await actor(501);
  assert.equal((await db.query(`select public.can_review('${id(502)}') ok`)).rows[0].ok,true);
  await assert.rejects(db.exec(`select public.review_signup('${id(503)}','approved',null)`),/department and level/);
  await assert.rejects(db.exec(`select public.review_signup('${id(504)}','approved',null)`),/department and level/);
  await db.exec(`select public.review_signup('${id(502)}','approved',null)`);
  assert.equal((await db.query(`select status from public.profiles where id='${id(502)}'`)).rows[0].status,'approved');
  await db.exec(`insert into public.chats(id,created_by,name,is_group) values ('${id(508)}','${id(501)}','Synthetic',true)`);
  assert.equal((await db.query(`select public.can_invite_to_chat('${id(508)}','${id(507)}') ok`)).rows[0].ok,true);
  await db.exec(`update public.profiles set expires_at=now()-interval '1 day' where id='${id(507)}'`);
  assert.equal((await db.query(`select public.can_invite_to_chat('${id(508)}','${id(507)}') ok`)).rows[0].ok,false);
  await db.exec(`update public.profiles set expires_at=now()-interval '1 day' where id='${id(501)}'`);
  assert.equal((await db.query(`select public.can_manage_user('${id(501)}','${id(503)}') ok`)).rows[0].ok,false);
  await assert.rejects(db.exec(`select public.review_signup('${id(503)}','approved',null)`),/Active approved session required/);
  for(const sql of [
    `select public.confirm_review_level('${id(503)}','300')`,
    `select public.nudge_pending_signup('${id(503)}')`,
    `select public.review_scoped_item('resource','${id(509)}','approve',null)`,
    `select public.accept_chat_invite('${id(509)}')`,
    `select public.decline_chat_invite('${id(509)}')`,
  ]) await assert.rejects(db.exec(sql),/Active approved session required/);
  assert.equal((await db.query('select * from public.my_chat_invites()')).rows.length,0);
  assert.equal((await db.query(`select public.staff_review_method('${id(503)}') result`)).rows[0].result,null);
  assert.equal((await db.query(`select public.can_assign_role('${id(501)}','${id(503)}','student') result`)).rows[0].result,false);
  await db.exec(`update public.profiles set expires_at=null where id='${id(501)}'; update auth.sessions set not_after=now()-interval '1 second' where user_id='${id(501)}'`);
  assert.equal((await db.query('select public.active_app_session() ok')).rows[0].ok,false);
  assert.equal((await db.query(`select public.can_review('${id(503)}') ok`)).rows[0].ok,false);
  await db.exec(`delete from auth.sessions where user_id='${id(501)}'`);
  assert.equal((await db.query(`select public.can_review('${id(503)}') ok`)).rows[0].ok,false);
  // A service token with an active caller cannot use a different actor's session.
  await db.exec(`select set_config('request.jwt.claims','{"sub":"${id(505)}","role":"service_role","session_id":"${id(605)}"}',false)`);
  assert.equal((await db.query(`select public.can_manage_user('${id(501)}','${id(503)}') ok`)).rows[0].ok,false);
  await actor(505);
  await db.exec(`insert into public.role_grants(id,user_id,role,scope_tier,scope_value) values
   ('${id(510)}','${id(507)}','moderator','department','CS'),
   ('${id(511)}','${id(506)}','moderator','department','Arts')`);
  await db.exec('set role authenticated');
  const visible=(await db.query('select id from public.role_grants order by id')).rows.map(r=>r.id);
  assert.ok(visible.includes(id(510))); assert.ok(!visible.includes(id(511)));
  await assert.rejects(db.exec(`select public.revoke_role_grant('${id(511)}','out of scope')`),/outside your scope/);
  await db.exec(`select public.revoke_role_grant('${id(510)}','in scope')`);
  await db.exec('reset role');
  assert.ok((await db.query(`select revoked_at from public.role_grants where id='${id(510)}'`)).rows[0].revoked_at);
  assert.equal((await db.query(`select revoked_at from public.role_grants where id='${id(511)}'`)).rows[0].revoked_at,null);
 } finally {await db.close();}
});
