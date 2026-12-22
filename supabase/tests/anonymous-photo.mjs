// Disposable PGlite regression test for 20261322_anonymous_posts_no_photo.sql.
//
// Replays the migration chain up to 20261321, stores an anonymous post with a
// photo as older clients could, applies 20261322, then checks what an approved
// student can still post. Does not contact Supabase.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { replayChain, repoRoot } from './chain/run-chain.mjs';

const migration = readFileSync(
  path.join(repoRoot, 'supabase', 'migrations', '20261322_anonymous_posts_no_photo.sql'),
  'utf8'
);

const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const student = id(1);
const session = id(101);
const legacy = id(20);
const signed = id(21);
const photo = `https://media.gsuconnect.com/chat-media/${student}/campus/photo.jpg`;
const refusal = /Anonymous posts can't include a photo/;

const { db } = await replayChain({ stopAfter: '20261321_chat_notification_privacy.sql' });
const q = (sql, args = []) => db.query(sql, args);
const asPostgres = async () => {
  await db.exec('reset role');
  await q(`select set_config('request.jwt.claims','{}',false)`);
};
const asStudent = async () => {
  await db.exec('reset role');
  await q(`select set_config('request.jwt.claims',$1,false)`, [
    JSON.stringify({ sub: student, role: 'authenticated', session_id: session }),
  ]);
  await db.exec('set role authenticated');
};
const row = async (postId) =>
  (await q('select media_url, media_type from public.confessions where id=$1', [postId])).rows[0];

try {
  await asPostgres();
  await q(
    "insert into public.app_settings(key,value) values ('policy_version','2026-12-01') on conflict(key) do update set value=excluded.value"
  );
  await q('insert into auth.users(id,email,raw_user_meta_data) values ($1,$2,$3)', [
    student,
    'anonymous-photo@example.invalid',
    JSON.stringify({
      full_name: 'Synthetic Student',
      recovery_email: 'anonymous-photo@example.invalid',
      age_confirmed: true,
      terms_accepted: true,
      policy_version: '2026-12-01',
    }),
  ]);
  await q(
    `update public.profiles
        set role='student', status='approved', department=null, level=null, grad_year=null, expires_at=null
      where id=$1`,
    [student]
  );
  await q('insert into auth.sessions(id,user_id) values ($1,$2)', [session, student]);
  await q(
    `insert into public.confessions(id,content,author_id,post_as,media_url,media_type) values
       ($1,'legacy whisper',$3,'anonymous',$4,'image'),
       ($2,'signed post',$3,'named',$4,'image')`,
    [legacy, signed, student, photo]
  );

  await db.exec(migration);

  assert.deepEqual(await row(legacy), { media_url: null, media_type: null }, 'existing anonymous posts lose the photo link');
  assert.deepEqual(await row(signed), { media_url: photo, media_type: 'image' }, 'named posts keep their photo');

  // The writes a signed-in client can make.
  await asStudent();
  const post = (postAs, mediaUrl) =>
    q('insert into public.confessions(content,post_as,media_url,media_type) values ($1,$2,$3,$4)', [
      `${postAs} post`,
      postAs,
      mediaUrl,
      mediaUrl ? 'image' : null,
    ]);
  await assert.rejects(post('anonymous', photo), refusal);
  // post_as defaults to anonymous, so leaving it out is refused too.
  await assert.rejects(
    q('insert into public.confessions(content,media_url) values ($1,$2)', ['no identity chosen', photo]),
    refusal
  );
  await post('anonymous', null);
  await post('named', photo);

  // No later write can attach one either, whoever makes it.
  await asPostgres();
  await assert.rejects(
    q('update public.confessions set media_url=$2 where id=$1', [legacy, photo]),
    /confessions_anonymous_has_no_photo/
  );
  const counts = (
    await q(
      `select post_as, count(*)::int as posts, count(media_url)::int as photos
         from public.confessions group by post_as order by post_as`
    )
  ).rows;
  assert.deepEqual(counts, [
    { post_as: 'anonymous', posts: 2, photos: 0 },
    { post_as: 'named', posts: 2, photos: 2 },
  ]);

  console.log('PASS anonymous posts cannot carry a photo; named posts can');
} finally {
  await db.close();
}
