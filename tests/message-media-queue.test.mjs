import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import { readFile } from 'node:fs/promises';

test('deleting a message atomically queues only its owned private attachment', async () => {
  const db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create role service_role;
  create schema phase1_private; create schema storage;
  create table storage.objects(bucket_id text,name text,owner_id text,owner uuid);
  create table public.messages(id uuid primary key,chat_id uuid,sender_id uuid,media_url text,is_deleted boolean default false);`);
  for (const f of ['20261281_media_deletion_queue.sql','20261282_media_queue_expired_leases.sql','20261283_message_media_enqueue.sql']) await db.exec(await readFile(new URL(`../supabase/migrations/${f}`, import.meta.url), 'utf8'));
  const chat='00000000-0000-4000-8000-000000000001', owner='00000000-0000-4000-8000-000000000002', other='00000000-0000-4000-8000-000000000003';
  await db.exec(`insert into storage.objects values ('chat-files','${chat}/own.jpg','${owner}',null),('chat-files','${chat}/other.jpg','${other}',null);
  insert into public.messages values ('00000000-0000-4000-8000-000000000010','${chat}','${owner}','${chat}/own.jpg',false),('00000000-0000-4000-8000-000000000011','${chat}','${owner}','${chat}/other.jpg',false);
  update public.messages set is_deleted=true,media_url=null;`);
  const rows=(await db.query('select provider,bucket,object_key from phase1_private.media_deletion_queue')).rows;
  assert.deepEqual(rows,[{provider:'supabase',bucket:'chat-files',object_key:`${chat}/own.jpg`}]);
  await db.exec(`update public.messages set is_deleted=true where id='00000000-0000-4000-8000-000000000010'`);
  assert.equal((await db.query('select count(*)::int n from phase1_private.media_deletion_queue')).rows[0].n,1);
  await db.close();
});
