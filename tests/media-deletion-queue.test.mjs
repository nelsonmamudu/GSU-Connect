import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import handler, { drainMediaQueue, createB2Remover } from '../api/media-cleanup.js';
import { S3Client } from '@aws-sdk/client-s3';

test('queue leases, rejects stale acknowledgements, retries and terminates', async () => {
  const db = new PGlite();
  await db.exec('create role anon; create role authenticated; create role service_role; create schema phase1_private;');
  await db.exec(await readFile(new URL('../supabase/migrations/20261281_media_deletion_queue.sql', import.meta.url), 'utf8'));
  await db.exec(await readFile(new URL('../supabase/migrations/20261282_media_queue_expired_leases.sql', import.meta.url), 'utf8'));
  await db.exec("select phase1_private.enqueue_media_deletion('b2','avatars','a/file.jpg'); select phase1_private.enqueue_media_deletion('b2','avatars','a/file.jpg');");
  assert.equal((await db.query('select count(*)::int n from phase1_private.media_deletion_queue')).rows[0].n,1);
  await db.exec('set role anon');
  await assert.rejects(db.exec('select * from public.claim_media_deletions(1)'), /permission denied/);
  await db.exec('reset role; set role service_role');
  const job = (await db.query('select * from public.claim_media_deletions(1)')).rows[0];
  assert.equal((await db.query('select * from public.claim_media_deletions(1)')).rows.length,0);
  assert.equal((await db.query(`select public.finish_media_deletion(${job.id},'00000000-0000-4000-8000-000000000001',true) ok`)).rows[0].ok,false);
  assert.equal((await db.query(`select public.finish_media_deletion(${job.id},'${job.lease_id}',false) ok`)).rows[0].ok,true);
  await db.exec('reset role');
  const retry=(await db.query('select state,attempts,next_attempt_at>now() delayed from phase1_private.media_deletion_queue')).rows[0];
  assert.deepEqual(retry,{state:'pending',attempts:1,delayed:true});
  await db.exec("update phase1_private.media_deletion_queue set attempts=9,next_attempt_at=now(); set role service_role");
  const tenth=(await db.query('select * from public.claim_media_deletions(1)')).rows[0];
  await db.exec(`select public.finish_media_deletion(${tenth.id},'${tenth.lease_id}',false); reset role`);
  assert.equal((await db.query('select state from phase1_private.media_deletion_queue')).rows[0].state,'dead');
  await db.exec("update phase1_private.media_deletion_queue set state='leased', lease_id=gen_random_uuid(), lease_until=now()-interval '1 minute', attempts=10, finished_at=null; set role service_role;");
  assert.equal((await db.query('select * from public.claim_media_deletions(1)')).rows.length,0);
  await db.exec('reset role');
  assert.equal((await db.query('select state from phase1_private.media_deletion_queue')).rows[0].state,'dead');
  await db.close();
});

test('worker selects provider, retries failures and refuses unsafe queue entries', async () => {
  const jobs=[{id:1,provider:'b2',bucket:'avatars',object_key:'owner/file.jpg',lease_id:'a'}, {id:2,provider:'supabase',bucket:'chat-files',object_key:'owner/file.jpg',lease_id:'b'}, {id:3,provider:'b2',bucket:'avatars',object_key:'../bad',lease_id:'c'}, {id:4,provider:'b2',bucket:'chat-media',object_key:'owner/failed',lease_id:'d'}];
  const finished=[]; const deleted=[];
  const db={rpc:async(name,args)=>name==='claim_media_deletions'?{data:jobs}:name==='media_deletion_preflight'?{data:true}:{data:(finished.push(args),true)}, storage:{from:bucket=>({remove:async paths=>(deleted.push([bucket,...paths]),{error:null})})}};
  const result=await drainMediaQueue(db,async key=>{if(key.endsWith('/failed')) throw new Error('network');deleted.push(key)});
  assert.deepEqual(result,{completed:2,failed:2});
  assert.deepEqual(deleted,['avatars/owner/file.jpg',['chat-files','owner/file.jpg']]);
  assert.deepEqual(finished.map(x=>x.p_success),[true,true,false,false]);
});

test('B2 deletion sends a signed S3 DELETE without real network access', async () => {
  let request;
  const client = new S3Client({ region: 'us-west-004', endpoint: 'https://s3.example.invalid', forcePathStyle: true, credentials: { accessKeyId: 'test-key', secretAccessKey: 'test-secret' }, requestHandler: { handle: async req => { request = req; return { response: { statusCode: 204, headers: {}, body: undefined } }; } } });
  await createB2Remover(client, 'isolated-bucket')('avatars/synthetic/test.jpg');
  assert.equal(request.method, 'DELETE');
  assert.equal(request.path, '/isolated-bucket/avatars/synthetic/test.jpg');
  assert.match(request.headers.authorization, /^AWS4-HMAC-SHA256 /);
  client.destroy();
});

test('worker never deletes if reference preflight is denied or unavailable', async () => {
  const jobs=[{id:1,provider:'supabase',bucket:'chat-files',object_key:'chat/held.jpg',lease_id:'a'}];
  let removals=0;const finished=[];
  const db={rpc:async(name,args)=>name==='claim_media_deletions'?{data:jobs}:name==='media_deletion_preflight'?{data:false}:{data:(finished.push(args),true)},storage:{from:()=>({remove:async()=>{removals++;return {error:null}}})}};
  assert.deepEqual(await drainMediaQueue(db,async()=>{removals++}),{completed:0,failed:1});
  assert.equal(removals,0);assert.equal(finished[0].p_success,false);
});


test('HTTP worker stays disabled even in production with valid credentials', async () => {
  const previous = process.env.CRON_SECRET;
  const previousEnvironment = process.env.VERCEL_ENV;
  process.env.CRON_SECRET = 'synthetic-cron-secret';
  process.env.VERCEL_ENV = 'production';
  try {
    const response = { code: 0, body: null, setHeader() {}, status(code) { this.code = code; return this; }, json(body) { this.body = body; return this; } };
    await handler({ method: 'GET', headers: { authorization: 'Bearer synthetic-cron-secret' } }, response);
    assert.equal(response.code, 503);
    assert.match(response.body.error, /disabled/);
  } finally {
    if (previous === undefined) delete process.env.CRON_SECRET; else process.env.CRON_SECRET = previous;
    if (previousEnvironment === undefined) delete process.env.VERCEL_ENV; else process.env.VERCEL_ENV = previousEnvironment;
  }
});

test('duplicate enqueue and overlapping claim calls yield a single lease in PGlite', async () => {
  const db = new PGlite();
  try {
    await db.exec('create role anon; create role authenticated; create role service_role; create schema phase1_private;');
    for (const file of ['20261281_media_deletion_queue.sql', '20261282_media_queue_expired_leases.sql']) {
      await db.exec(await readFile(new URL(`../supabase/migrations/${file}`, import.meta.url), 'utf8'));
    }
    await db.exec("select phase1_private.enqueue_media_deletion('b2','avatars','owner/same.jpg'); select phase1_private.enqueue_media_deletion('b2','avatars','owner/same.jpg');");
    const results = await Promise.all([db.query('select * from public.claim_media_deletions(1)'), db.query('select * from public.claim_media_deletions(1)')]);
    assert.deepEqual(results.map(result => result.rows.length).sort(), [0, 1]);
    assert.equal((await db.query('select count(*)::int n from phase1_private.media_deletion_queue')).rows[0].n, 1);
  } finally {
    await db.close();
  }
});

test('denied preflight never calls either provider when a reference appears during the check', async () => {
  const key = 'owner/new-reference.jpg';
  const references = new Set();
  let deleted = 0;
  let finished;
  const db = {
    rpc: async (name, args) => {
      if (name === 'claim_media_deletions') return { data: [{ id: 1, lease_id: 'lease', provider: 'b2', bucket: 'chat-media', object_key: key }] };
      if (name === 'media_deletion_preflight') {
        references.add(key); // Simulate a concurrent reference before preflight returns.
        return { data: false }; // Current migration deliberately denies every key.
      }
      finished = args;
      return { data: true };
    },
    storage: { from: () => ({ remove: async () => { deleted++; return { error: null }; } }) },
  };
  const result = await drainMediaQueue(db, async () => { deleted++; });
  assert.equal(references.has(key), true);
  assert.equal(deleted, 0);
  assert.equal(finished.p_success, false);
  assert.deepEqual(result, { completed: 0, failed: 1 });
});
