// Disposable authorization/shape tests; never connects to a Supabase project.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const db = new PGlite();
const id = n => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const me=id(1), peer=id(2), outsider=id(3), pending=id(4);
const group=id(10), dm=id(11), managed=id(12), hidden=id(13), malformed=id(14);
const q=(sql,args=[])=>db.query(sql,args);
const login=async uid=>{
  await db.exec('reset role');
  await q("select set_config('test.uid',$1,false)",[uid]);
  await db.exec('set role authenticated');
};
async function denied(sql,args,pattern){await assert.rejects(q(sql,args),pattern);}
try {
  await db.exec(`
    create role authenticated; create role anon; create schema auth;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid',true),'')::uuid $$;
    grant usage on schema auth to authenticated,anon;
    create table public.profiles(id uuid primary key,status text);
    create table public.chats(id uuid primary key,is_group boolean,group_type text,name text);
    create table public.chat_members(chat_id uuid,user_id uuid,primary key(chat_id,user_id));
    create table public.messages(id uuid primary key,chat_id uuid,sender_id uuid);
    create table public.message_reports(id uuid primary key default gen_random_uuid(), chat_id uuid not null,
      message_id uuid not null,message_text text not null default '',reported_user_id uuid not null,
      reporter_id uuid not null,reason text not null,resolution_action text not null default '');
    alter table public.message_reports enable row level security;
    grant select,insert on public.message_reports to authenticated;
    grant select on public.messages to authenticated;
    create function public.is_approved() returns boolean language sql stable security definer set search_path='' as $$
      select exists(select 1 from public.profiles where id=auth.uid() and status='approved') $$;
    create function public.is_chat_member(cid uuid) returns boolean language sql stable security definer set search_path='' as $$
      select exists(select 1 from public.chat_members where chat_id=cid and user_id=auth.uid()) $$;
    create function public.can_access_chat(cid uuid) returns boolean language sql stable security definer set search_path='' as $$
      select public.is_approved() and exists(select 1 from public.chats where id=cid and (group_type='general' or public.is_chat_member(cid))) $$;
    insert into public.profiles values ('${me}','approved'),('${peer}','approved'),('${outsider}','approved'),('${pending}','pending');
    insert into public.chats values ('${group}',true,'custom','Study group'),('${dm}',false,null,null),
      ('${managed}',true,'general','GSU General'),('${hidden}',true,'custom','Other group'),('${malformed}',false,null,'Broken DM');
    insert into public.chat_members values ('${group}','${me}'),('${group}','${peer}'),('${dm}','${me}'),('${dm}','${peer}'),
      ('${hidden}','${outsider}'),('${managed}','${me}'),('${malformed}','${me}');
    insert into public.messages values ('${id(20)}','${group}','${peer}');
  `);
  await db.exec(readFileSync('supabase/migrations/20261258_chat_safety_actions.sql','utf8'));
  await login(me);
  const report=async (chat,reason='Spam or scam')=>(await q('select public.submit_chat_safety_report($1,$2) as id',[chat,reason])).rows[0].id;
  const groupReport=await report(group);
  const dmReport=await report(dm,'Harassment or bullying');
  await denied('select public.submit_chat_safety_report($1,$2)',[hidden,'Spam or scam'],/cannot report/);
  await denied('select public.submit_chat_safety_report($1,$2)',[group,'made-up'],/Choose a report reason/);
  await denied('select public.submit_chat_safety_report($1,$2)',[group,null],/Choose a report reason/);
  await denied('select public.submit_chat_safety_report($1,$2)',[malformed,'Spam or scam'],/no unique recipient/);
  // Inaccessible reports cannot be inspected by an ordinary reporter.
  assert.equal((await q('select * from public.message_reports')).rows.length,0);
  await denied('insert into public.message_reports(chat_id,reporter_id,reason,target_kind) values ($1,$2,$3,$4)',[group,me,'Spam','conversation'],/row-level security/);
  await q('insert into public.message_reports(chat_id,message_id,reported_user_id,reporter_id,reason) values ($1,$2,$3,$4,$5)',[group,id(20),peer,me,'Spam']);
  await denied('insert into public.message_reports(chat_id,message_id,reported_user_id,reporter_id,reason) values ($1,$2,$3,$4,$5)',[group,id(20),outsider,me,'Spam'],/row-level security/);
  await denied('insert into public.message_reports(chat_id,message_id,reported_user_id,reporter_id,reason) values ($1,$2,$3,$4,$5)',[group,id(20),peer,outsider,'Spam'],/row-level security/);
  await denied('select public.leave_custom_chat($1)',[managed],/managed by GSU/);
  await denied('select public.leave_custom_chat($1)',[dm],/managed by GSU/);
  await denied('select public.leave_custom_chat($1)',[hidden],/unavailable/);
  await login(pending);
  await denied('select public.submit_chat_safety_report($1,$2)',[managed,'Spam or scam'],/cannot report/);
  await denied('select public.leave_custom_chat($1)',[group],/approved account/);
  await db.exec('reset role; set role anon;');
  await denied('select public.submit_chat_safety_report($1,$2)',[group,'Spam or scam'],/permission denied/);
  await denied('select public.leave_custom_chat($1)',[group],/permission denied/);
  await login(me);
  assert.equal((await q('select public.leave_custom_chat($1) as ok',[group])).rows[0].ok,true);
  await denied('select public.leave_custom_chat($1)',[group],/unavailable/);
  await denied('select public.submit_chat_safety_report($1,$2)',[group,'Spam or scam'],/cannot report/);
  await db.exec('reset role');
  const rows=(await q('select * from public.message_reports where id in ($1,$2)',[groupReport,dmReport])).rows;
  const gr=rows.find(r=>r.id===groupReport), dr=rows.find(r=>r.id===dmReport);
  await denied("update public.message_reports set resolution_action='message_deleted' where id=$1",[groupReport],/resolution_target/);
  await denied("update public.message_reports set resolution_action='user_suspended' where id=$1",[groupReport],/resolution_target/);
  await denied("update public.message_reports set resolution_action='message_deleted' where id=$1",[dmReport],/resolution_target/);
  assert.equal(gr.target_kind,'conversation');assert.equal(gr.message_id,null);assert.equal(gr.reported_user_id,null);assert.equal(gr.reporter_id,me);
  assert.equal(dr.target_kind,'member');assert.equal(dr.message_id,null);assert.equal(dr.reported_user_id,peer);assert.equal(dr.message_text,'Direct conversation');
  assert.equal((await q('select * from public.chat_members where chat_id=$1',[group])).rows[0].user_id,peer);
  assert.equal((await q('select * from public.chats where id=$1',[group])).rows.length,1,'leave never deletes the room');
  await denied("insert into public.message_reports(chat_id,reporter_id,reason,target_kind,reported_user_id) values ($1,$2,'Spam','conversation',$3)",[group,me,peer],/target_shape/);
  console.log('PASS: chat report targets, legacy message reports, RLS, revoked access, managed-room guard and self-only leave (disposable database).');
} finally {await db.close();}
