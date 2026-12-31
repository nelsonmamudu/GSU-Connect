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
const bobSession = '00000000-0000-4000-8000-000000000906';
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
    insert into auth.sessions(id,user_id) values ('${session}','${alice}'),('${bobSession}','${bob}');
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

test('voice calls switch on: call UI is wired and the server accepts call writes', async () => {
  assert.match(chats, /featureEnabled\('voice_calls'\)/);
  assert.match(chats, /\{featureEnabled\('voice_calls'\) && \(\s*<CallsSheet/);
  assert.match(chats, /featureEnabled\('voice_calls'\) && \([\s\S]*?Voice call/);
  assert.match(chats, /Start video call/);
  assert.match(app, /onStartVoiceCall\s*=/);
  assert.match(app, /<LazyCallsManager/);

  await db.exec(`insert into public.calls(id,caller_id,receiver_id,status) values ('00000000-0000-4000-8000-000000000913','${alice}','${bob}','ringing')`);
  const rows = (await db.query("select id from public.calls where caller_id='" + alice + "'")).rows;
  assert.equal(rows.length, 1, 'signalling rows are accepted while the switch is on');
});

test('live rooms: host owns the room, listeners only raise a hand, and the room ends in 3 hours', async () => {
  const roomId = '00000000-0000-4000-8000-000000000914';
  await db.exec(`
    insert into public.live_rooms(id,host_id,host_name,title,topic)
    values ('${roomId}','${alice}','Synthetic A','Study room','CSC 301');
  `);
  const created = (await db.query(`select host_id, status, speakers, raised_hands, extract(epoch from ends_at - started_at)::int as span from public.live_rooms where id='${roomId}'`)).rows[0];
  assert.equal(created.host_id, alice, 'the insert trigger fixes the host to the signed-in user');
  assert.equal(created.status, 'live');
  assert.deepEqual(created.speakers, []);
  assert.equal(created.span, 10800, 'rooms end after 3 hours');

  // Bob is a listener: he may raise and lower his own hand, not change speakers.
  const claim = (uid, sid) =>
    db.exec(`select set_config('request.jwt.claims','{"sub":"${uid}","role":"authenticated","session_id":"${sid}"}',false)`);
  await claim(bob, bobSession);
  await db.exec(`update public.live_rooms set raised_hands = array['${bob}']::uuid[] where id='${roomId}'`);
  await assert.rejects(
    db.exec(`update public.live_rooms set speakers = array['${bob}']::uuid[] where id='${roomId}'`),
    /Only the host can change speakers/,
  );
  await assert.rejects(
    db.exec(`update public.live_rooms set status='ended', ended_at=now() where id='${roomId}'`),
    /Only the host can change room details/,
  );

  // Alice is the host: she allows Bob to speak and clears his raised hand.
  await claim(alice, session);
  await db.exec(`update public.live_rooms set speakers = array['${bob}']::uuid[], raised_hands = '{}'::uuid[] where id='${roomId}'`);

  // Bob can step back to listening by removing only himself.
  await claim(bob, bobSession);
  await db.exec(`update public.live_rooms set speakers = '{}'::uuid[] where id='${roomId}'`);

  // The host ends the room; the ended timestamp is filled by the trigger.
  await claim(alice, session);
  await db.exec(`update public.live_rooms set status='ended' where id='${roomId}'`);
  const ended = (await db.query(`select status, ended_at from public.live_rooms where id='${roomId}'`)).rows[0];
  assert.equal(ended.status, 'ended');
  assert.ok(ended.ended_at);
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
