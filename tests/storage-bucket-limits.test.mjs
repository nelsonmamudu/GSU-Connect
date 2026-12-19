import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {replayChain} from '../supabase/tests/chain/run-chain.mjs';
test('storage buckets have server-side ceilings and explicit MIME lists',async()=>{
 const {db}=await replayChain();
 try {
  await db.exec(`insert into storage.buckets(id,name) values ('avatars','avatars'),('id-cards','id-cards'),('notice-attachments','notice-attachments'),('chat-media','chat-media'),('chat-files','chat-files'),('resources','resources') on conflict do nothing`);
  await db.exec(readFileSync(new URL('../supabase/migrations/20261309_storage_bucket_limits.sql',import.meta.url),'utf8'));
  const rows=(await db.query(`select id,file_size_limit,allowed_mime_types from storage.buckets where id in ('avatars','id-cards','notice-attachments','chat-media','chat-files','resources')`)).rows;
  const map=new Map(rows.map(x=>[x.id,x]));
  for(const [bucket,bytes] of [['avatars',2097152],['id-cards',3145728],['notice-attachments',8388608],['chat-media',26214400],['chat-files',26214400],['resources',10485760]]) {
   assert.equal(Number(map.get(bucket)?.file_size_limit),bytes,bucket);
   assert.ok(map.get(bucket).allowed_mime_types.length>0,bucket);
   assert.ok(!map.get(bucket).allowed_mime_types.includes('application/octet-stream'),bucket);
  }
 }finally{await db.close();}
});
