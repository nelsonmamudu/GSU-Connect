import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { replayChain } from '../supabase/tests/chain/run-chain.mjs';

// The shell moved out of App.tsx (a thin wrapper) into MainShell.tsx.
const app = readFileSync(new URL('../src/components/shell/MainShell.tsx', import.meta.url), 'utf8');
const explore = readFileSync(new URL('../src/components/shell/ExploreView.tsx', import.meta.url), 'utf8');
const createSheet = readFileSync(new URL('../src/components/CreateSheet.tsx', import.meta.url), 'utf8');
const confessions = readFileSync(new URL('../src/components/ConfessionsView.tsx', import.meta.url), 'utf8');
const chats = readFileSync(new URL('../src/components/ChatsView.tsx', import.meta.url), 'utf8');

let db;
const alice = '00000000-0000-4000-8000-000000000901';
const bob = '00000000-0000-4000-8000-000000000902';
const session = '00000000-0000-4000-8000-000000000903';
const post = '00000000-0000-4000-8000-000000000904';
const comment = '00000000-0000-4000-8000-000000000905';

before(async () => {
  ({ db } = await replayChain());
  await db.exec("insert into public.app_settings(key,value) values ('policy_version','2026-12-01') on conflict(key) do update set value=excluded.value");
  await db.exec(`
    insert into auth.users(id,email,raw_user_meta_data) values
      ('${alice}','switch-a@example.invalid','{"full_name":"Synthetic A","recovery_email":"switch-a@example.invalid","age_confirmed":true,"terms_accepted":true,"policy_version":"2026-12-01"}'),
      ('${bob}','switch-b@example.invalid','{"full_name":"Synthetic B","recovery_email":"switch-b@example.invalid","age_confirmed":true,"terms_accepted":true,"policy_version":"2026-12-01"}');
    update public.profiles set status='approved', role='student', department='CS', level='200' where id in ('${alice}','${bob}');
    insert into auth.sessions(id,user_id) values ('${session}','${alice}');
    insert into public.confessions(id,content,author_id,post_as,status) values ('${post}','synthetic anonymous post','${alice}','anonymous','approved');
  `);
  // Seed one existing anonymous comment while the switch is briefly on, then
  // restore the current off value so reads can prove they return nothing.
  await db.exec("update public.feature_flags set enabled=true where key='anonymous_comments'");
  await db.exec(`
    insert into phase1_private.confession_comments(id,post_id,author_id,body,status)
    values ('${comment}','${post}','${bob}','Hidden existing comment','approved');
    update public.feature_flags set enabled=false where key='anonymous_comments';
    select set_config('request.jwt.claims','{"sub":"${alice}","role":"authenticated","session_id":"${session}"}',false);
    set role authenticated;
  `);
});

after(async () => {
  await db?.close();
});

test('marketplace switch off: no client route or nav entry and the server refuses writes', async () => {
  assert.match(explore, /featureEnabled\('marketplace'\)/);
  assert.match(explore, /isMarket && !featureEnabled\('marketplace'\)/);
  assert.match(createSheet, /tile\.key === 'sell' \? featureEnabled\('marketplace'\)/); // hidden while off, not a preview
  assert.doesNotMatch(app, /MarketplaceView/);
  // The Explore segment shows a 'Coming soon' empty state while off (branch design); the gate is the featureEnabled check above.

  await assert.rejects(
    db.exec(`insert into public.marketplace_listings(id,seller_id,title,location) values ('00000000-0000-4000-8000-000000000911','${alice}','Blocked item','Campus')`),
    /Feature "marketplace" is currently disabled/,
  );
  const rows = (await db.query("select id from public.marketplace_listings where title='Blocked item'")).rows;
  assert.equal(rows.length, 0);
});

test('rides and errands switch off: no client route or nav entry and the server refuses writes', async () => {
  // One switch, 'rides_errands', controls the client and the table guard.
  assert.match(explore, /segment === 'rides' && !featureEnabled\('rides_errands'\)/);
  assert.match(createSheet, /tile\.key === 'ride' \? featureEnabled\('rides_errands'\)/);
  assert.doesNotMatch(app, /RidesErrandsView/);
  // The Explore segment shows a 'Coming soon' empty state while off (branch design); the gate is the featureEnabled check above.

  await assert.rejects(
    db.exec(`insert into public.rides_errands(id,posted_by,post_type,origin,destination) values ('00000000-0000-4000-8000-000000000912','${alice}','Ride Share','A','B')`),
    /Feature "rides_errands" is currently disabled/,
  );
  const rows = (await db.query("select id from public.rides_errands where origin='A' and destination='B'")).rows;
  assert.equal(rows.length, 0);
});

test('anonymous comments switch off: comments UI is absent, reads return nothing and writes are refused', async () => {
  assert.match(confessions, /featureEnabled\('anonymous_comments'\)/);
  assert.match(confessions, /\{featureEnabled\('anonymous_comments'\) && /);
  assert.doesNotMatch(confessions, /LAUNCH_SCOPE/);
  assert.doesNotMatch(app, /anonymousCommentsEnabled.*coming soon/i);

  const list = await db.query(`select * from public.list_anonymous_comments('${post}')`);
  assert.equal(list.rows.length, 0, 'existing anonymous comments are not returned while off');
  const counts = await db.query(`select * from public.confession_comment_counts(array['${post}']::uuid[])`);
  assert.equal(counts.rows.length, 0);

  await assert.rejects(
    db.query(`select public.submit_anonymous_comment('${post}','Blocked comment')`),
    /Feature "anonymous_comments" is currently disabled/,
  );
  await db.exec('reset role');
  const stored = (await db.query(`select body from phase1_private.confession_comments where body='Blocked comment'`)).rows;
  assert.equal(stored.length, 0);
  await db.exec('set role authenticated');
});

test('voice calls switch off: call UI is absent and the server refuses call writes', async () => {
  assert.match(chats, /featureEnabled\('voice_calls'\)/);
  assert.match(chats, /\{featureEnabled\('voice_calls'\) && \(\s*<CallsSheet/);
  assert.match(chats, /featureEnabled\('voice_calls'\) && \([\s\S]*?Voice call/);
  assert.doesNotMatch(app, /onStartVoiceCall\s*=/);
  assert.doesNotMatch(app, /<LazyVoiceCallModal/);

  await assert.rejects(
    db.exec(`insert into public.calls(id,caller_id,receiver_id,status) values ('00000000-0000-4000-8000-000000000913','${alice}','${bob}','ringing')`),
    /Feature "voice_calls" is currently disabled/,
  );
  const rows = (await db.query("select id from public.calls where caller_id='" + alice + "'")).rows;
  assert.equal(rows.length, 0);
});

test('only admins can change a switch on the server', async () => {
  await assert.rejects(
    db.query("select public.admin_set_feature_flag('marketplace', true)"),
    /Only admins can change feature flags/,
  );
  await db.exec('reset role');
  const row = (await db.query("select enabled from public.feature_flags where key='marketplace'")).rows[0];
  assert.equal(row.enabled, false);
});
