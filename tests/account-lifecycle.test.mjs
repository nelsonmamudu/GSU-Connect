import {test} from 'node:test';
import assert from 'node:assert/strict';
import {replayChain} from '../supabase/tests/chain/run-chain.mjs';

test('account deletion covers owned anonymous content and queues owned media, preserving another user', async () => {
  const {db}=await replayChain();
  const u='00000000-0000-4000-8000-000000000111', other='00000000-0000-4000-8000-000000000112';
  try {
  await db.exec("insert into public.app_settings(key,value) values ('policy_version','2026-12-01') on conflict(key) do update set value=excluded.value");
    await db.exec("insert into public.feature_flags(key,label,description,enabled) values ('anonymous_comments','Anonymous comments','test fixture',true) on conflict (key) do update set enabled=true");
    await db.exec("insert into public.feature_flags(key,label,description,enabled) values ('marketplace','Marketplace','test fixture',true) on conflict (key) do update set enabled=true");
    // The captured chain baseline omits this column that exists on staging.
    await db.exec('alter table public.profiles add column if not exists faculty text');
    await db.exec(`insert into auth.users(id,email,raw_user_meta_data) values
      ('${u}','synthetic-111@example.invalid','{"full_name":"Synthetic User","recovery_email":"synthetic-111@example.invalid","age_confirmed":true,"terms_accepted":true,"policy_version":"2026-12-01"}'),
      ('${other}','synthetic-112@example.invalid','{"full_name":"Synthetic Other","recovery_email":"synthetic-112@example.invalid","age_confirmed":true,"terms_accepted":true,"policy_version":"2026-12-01"}');
      update public.profiles set status='approved', expires_at=null where id in ('${u}','${other}');
      update public.profiles set role='class_rep' where id='${u}';
      select set_config('request.jwt.claims','{"sub":"${u}","role":"authenticated"}',false);
      insert into public.confessions(id,content,author_id,post_as,media_url) values ('00000000-0000-4000-8000-000000000121','synthetic','${u}','anonymous',null), ('00000000-0000-4000-8000-000000000122','other','${other}','anonymous',null), ('00000000-0000-4000-8000-000000000120','signed','${u}','named','https://media.gsuconnect.com/chat-media/${u}/c.jpg');
      insert into phase1_private.confession_comments(id,post_id,author_id,body,status) values ('00000000-0000-4000-8000-000000000131','00000000-0000-4000-8000-000000000122','${u}','Synthetic comment','approved');
      insert into phase1_private.confession_comments(id,post_id,author_id,body,status,parent_id) values ('00000000-0000-4000-8000-000000000132','00000000-0000-4000-8000-000000000122','${other}','Other reply','approved','00000000-0000-4000-8000-000000000131');
      insert into public.resources(id,title,course_code,department,level,file_url,uploaded_by,scope_tier) values ('00000000-0000-4000-8000-000000000133','Synthetic','SYN101','Synthetic','100','https://media.gsuconnect.com/resources/${u}/retained.pdf','${u}','global');
      insert into public.marketplace_listings(id,title,location,seller_id,images) values ('00000000-0000-4000-8000-000000000134','Synthetic','Synthetic','${u}',array['https://media.gsuconnect.com/chat-media/${u}/listing.jpg']);
      insert into public.moments(id,author_id,media_url,poster_url) values ('00000000-0000-4000-8000-000000000123','${u}','https://media.gsuconnect.com/chat-media/${u}/video.mp4','https://media.gsuconnect.com/chat-media/${u}/poster.jpg');
      insert into public.statuses(id,user_id,media_url) values ('00000000-0000-4000-8000-000000000124','${u}','https://media.gsuconnect.com/chat-media/${u}/status.jpg');
      insert into public.media_assets(key,owner,bucket,width,height,thumb_key) values ('chat-media/${u}/poster.jpg','${u}','chat-media',10,10,'chat-media/${u}/thumb.jpg');
      insert into public.announcements(id,title,body,author_id,media_url,media_type,scope_tier) values ('00000000-0000-4000-8000-000000000125','Synthetic','Synthetic','${u}','${u}/notice.pdf','pdf','global');
      insert into storage.buckets(id,name) values ('notice-attachments','notice-attachments') on conflict do nothing;
      insert into storage.objects(bucket_id,name,owner_id) values ('notice-attachments','${u}/notice.pdf','${u}');
      insert into public.funnel_events(event,user_id,session_id) values ('test_event','${u}','synthetic');
      insert into public.message_reports(id,chat_id,reporter_id,reported_user_id,message_id,reason) values ('00000000-0000-4000-8000-000000000126','00000000-0000-4000-8000-000000000127','${u}','${other}','00000000-0000-4000-8000-000000000128','other');
      select set_config('request.jwt.claims','{"sub":"${u}","role":"authenticated"}',false);
    `);
    await assert.rejects(db.exec(`select phase1_private.delete_own_account('${other}')`), /only delete your own account/i);
    await db.exec('select phase1_private.delete_own_account()');
    assert.equal((await db.query(`select count(*)::int n from auth.users where id='${u}'`)).rows[0].n,0);
    assert.equal((await db.query(`select count(*)::int n from phase1_private.consent_events where user_id='${u}'`)).rows[0].n,0);
    assert.equal((await db.query(`select count(*)::int n from auth.users where id='${other}'`)).rows[0].n,1);
    assert.equal((await db.query(`select count(*)::int n from public.confessions where id='00000000-0000-4000-8000-000000000121'`)).rows[0].n,0);
    assert.equal((await db.query(`select count(*)::int n from public.confessions where id='00000000-0000-4000-8000-000000000122'`)).rows[0].n,1);
    assert.equal((await db.query(`select count(*)::int n from public.moments where author_id='${u}'`)).rows[0].n,0);
    const comment=(await db.query(`select author_id,body,status from phase1_private.confession_comments where id='00000000-0000-4000-8000-000000000131'`)).rows[0];
    assert.deepEqual(comment,{author_id:'00000000-0000-4000-8000-00000000dead',body:'[deleted]',status:'removed'});
    assert.equal((await db.query(`select count(*)::int n from phase1_private.confession_comments where id='00000000-0000-4000-8000-000000000132'`)).rows[0].n,1);
    assert.equal((await db.query(`select count(*)::int n from public.funnel_events where user_id='${u}'`)).rows[0].n,0);
    assert.equal((await db.query(`select count(*)::int n from public.message_reports where reporter_id='${u}'`)).rows[0].n,0);
    assert.equal((await db.query(`select media_url from public.announcements where id='00000000-0000-4000-8000-000000000125'`)).rows[0].media_url,null);
    const keys=(await db.query(`select object_key from phase1_private.media_deletion_queue where object_key like '${u}/%'`)).rows.map(x=>x.object_key);
    for (const path of ['c.jpg','video.mp4','poster.jpg','thumb.jpg','status.jpg','notice.pdf','retained.pdf','listing.jpg']) assert.ok(keys.includes(`${u}/${path}`),path);
  } finally { await db.close(); }
});

test('expired anonymisation clears requested fields and leaves active profiles unchanged', async () => {
  const {db}=await replayChain();
  const u='00000000-0000-4000-8000-000000000211', other='00000000-0000-4000-8000-000000000212';
  try {
  await db.exec("insert into public.app_settings(key,value) values ('policy_version','2026-12-01') on conflict(key) do update set value=excluded.value");
    await db.exec(`insert into auth.users(id,email,raw_user_meta_data) values
    ('${u}','synthetic-211@example.invalid','{"full_name":"Synthetic Expired","recovery_email":"synthetic-211@example.invalid","age_confirmed":true,"terms_accepted":true,"policy_version":"2026-12-01"}'),
    ('${other}','synthetic-212@example.invalid','{"full_name":"Synthetic Active","recovery_email":"synthetic-212@example.invalid","age_confirmed":true,"terms_accepted":true,"policy_version":"2026-12-01"}');
    insert into storage.objects(bucket_id,name,owner_id) values ('id-cards','${u}/proof.jpg','${u}');
    update public.profiles set expires_at=now()-interval '100 days',matric_no='synthetic-matric',staff_id='synthetic-staff',photo_url='https://media.gsuconnect.com/avatars/${u}/avatar.jpg',avatar_id='synthetic',id_card_path='${u}/proof.jpg',study_courses=array['SYN101'],study_bio='synthetic',department='synthetic',level='100',grad_year=2020 where id='${u}';`);
    assert.equal((await db.query('select public.anonymize_expired_accounts() as n')).rows[0].n,1);
    const p=(await db.query(`select * from public.profiles where id='${u}'`)).rows[0];
    for(const k of ['matric_no','staff_id','photo_url','avatar_id','id_card_path','study_bio','department','level','grad_year']) assert.equal(p[k],null,k);
    assert.deepEqual(p.study_courses,[]); assert.match(p.email,/^expired\+[0-9a-f-]{36}@gsuconnect\.invalid$/); assert.notEqual(p.email,`expired+${u}@gsuconnect.invalid`); assert.ok(p.anonymized_at);
    assert.equal((await db.query(`select email from public.profiles where id='${other}'`)).rows[0].email,'synthetic-212@example.invalid');
    assert.equal((await db.query('select public.anonymize_expired_accounts() as n')).rows[0].n,0);
  } finally { await db.close(); }
});
