import {test} from 'node:test';
import assert from 'node:assert/strict';
import {replayChain} from '../supabase/tests/chain/run-chain.mjs';

test('notice expiry privileges and active account search', async () => {
 const {db}=await replayChain(); const id=n=>`00000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
 try {
  await db.exec("insert into public.app_settings(key,value) values ('policy_version','2026-12-01') on conflict(key) do update set value=excluded.value");
  await db.exec(`alter table public.profiles add column if not exists faculty text;
    insert into auth.users(id,email,raw_user_meta_data) values
    ('${id(901)}','n901@example.invalid','{"full_name":"Synthetic Actor","recovery_email":"n901@example.invalid","age_confirmed":true,"terms_accepted":true,"policy_version":"2026-12-01"}'),
    ('${id(902)}','n902@example.invalid','{"full_name":"Synthetic Live","recovery_email":"n902@example.invalid","age_confirmed":true,"terms_accepted":true,"policy_version":"2026-12-01"}'),
    ('${id(903)}','n903@example.invalid','{"full_name":"Synthetic NoSession","recovery_email":"n903@example.invalid","age_confirmed":true,"terms_accepted":true,"policy_version":"2026-12-01"}'),
    ('${id(904)}','n904@example.invalid','{"full_name":"Synthetic Expired","recovery_email":"n904@example.invalid","age_confirmed":true,"terms_accepted":true,"policy_version":"2026-12-01"}'),
    ('${id(905)}','n905@example.invalid','{"full_name":"Synthetic OldSession","recovery_email":"n905@example.invalid","age_confirmed":true,"terms_accepted":true,"policy_version":"2026-12-01"}');
    update public.profiles set status='approved' where id::text like '00000000-0000-4000-8000-00000000090%';
    update public.profiles set expires_at=now()-interval '1 day' where id='${id(904)}';
    insert into auth.sessions(id,user_id,not_after) values
    ('${id(911)}','${id(901)}',null),('${id(912)}','${id(902)}',null),('${id(914)}','${id(904)}',null),('${id(915)}','${id(905)}',now()-interval '1 second');
    select set_config('request.jwt.claims','{"sub":"${id(901)}","role":"authenticated","session_id":"${id(911)}"}',false);
    set role authenticated;`);
  await assert.rejects(db.exec('select public.expire_stale_notices()'),/permission denied/);
  const rows=(await db.query("select full_name from public.search_people('Synthetic')")).rows;
  assert.deepEqual(rows.map(x=>x.full_name),['Synthetic Live','Synthetic NoSession','Synthetic OldSession']);
  await db.exec(`select set_config('request.jwt.claims','{"sub":"${id(903)}","role":"authenticated"}',false);`);
  await assert.rejects(db.query("select full_name from public.search_people('Synthetic')"), /Approved account required/);
  await db.exec(`reset role;
    create temporary table notice_fixture(id uuid,approval_status text,scope_tier text,audience_kind text,title text,body text,author_id uuid,target_faculty text,target_department text,target_level text);
    create trigger fixture_notice after insert on notice_fixture for each row execute function public.notify_approved_notice();
    insert into notice_fixture(id,approval_status,scope_tier,title,body,author_id) values ('${id(920)}','approved','global','Synthetic Notice','Body','${id(901)}');`);
  const recipients=(await db.query(`select user_id from public.notifications where entity_id='${id(920)}' order by user_id`)).rows;
  assert.deepEqual(recipients.map(x=>x.user_id),[id(902),id(903),id(905)]);
  await db.exec('set role service_role; select public.expire_stale_notices(); reset role;');
 } finally {await db.close();}
});
