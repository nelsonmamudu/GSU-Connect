import {test} from 'node:test';
import assert from 'node:assert/strict';
import {replayChain} from '../supabase/tests/chain/run-chain.mjs';

test('under-18 defaults enforce age bands and minor guards', async () => {
  const {db} = await replayChain();
  const id = n => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
  const minor = id(2001);
  const sameClass = id(2002);
  const otherClass = id(2003);
  const adult = id(2004);
  const minorSession = id(2101);
  const otherClassSession = id(2103);
  const claim = (u, s) => db.exec(
    `select set_config('request.jwt.claims','{"sub":"${u}","role":"authenticated","session_id":"${s}"}',false)`
  );
  try {
    // Boundaries of the shared age band helper.
    const bands = (await db.query(`
      select
        public.age_band_for((current_date - interval '15 years')::date) as a15,
        public.age_band_for((current_date - interval '16 years')::date) as a16,
        public.age_band_for((current_date - interval '17 years')::date) as a17,
        public.age_band_for((current_date - interval '18 years')::date) as a18,
        public.age_band_for((current_date - interval '24 years')::date) as a24,
        public.age_band_for((current_date - interval '25 years')::date) as a25
    `)).rows[0];
    assert.deepEqual(bands, {
      a15: 'under16', a16: '16-17', a17: '16-17',
      a18: '18-24', a24: '18-24', a25: '25+',
    });

    await db.exec(`
      insert into public.app_settings(key,value) values ('policy_version','2026-12-01')
        on conflict(key) do update set value=excluded.value;
      insert into public.feature_flags(key,label,description,enabled)
        values ('marketplace','Marketplace','test fixture',true)
        on conflict (key) do update set enabled=true;
    `);

    const signup = (u, email, dob) => db.query(`
      insert into auth.users(id,email,raw_user_meta_data) values ($1,$2,$3)
    `, [u, email, JSON.stringify({
      full_name: 'Synthetic User', recovery_email: email, age_confirmed: true,
      terms_accepted: true, policy_version: '2026-12-01', date_of_birth: dob,
    })]);

    const dob17 = new Date();
    dob17.setUTCFullYear(dob17.getUTCFullYear() - 17);
    const dob20 = new Date();
    dob20.setUTCFullYear(dob20.getUTCFullYear() - 20);
    const iso = d => d.toISOString().slice(0, 10);

    await signup(minor, 'minor2001@example.invalid', iso(dob17));
    await signup(sameClass, 'same2002@example.invalid', iso(dob20));
    await signup(otherClass, 'other2003@example.invalid', iso(dob20));
    await signup(adult, 'adult2004@example.invalid', iso(dob20));

    // A future client cannot sign up a 12-year-old.
    await assert.rejects(
      signup(id(2005), 'young2005@example.invalid', '2014-01-01'),
      /You must be 16 or older to join\./
    );

    const stored = (await db.query(
      `select date_of_birth::text as dob, age_band from public.profiles where id=$1`, [minor]
    )).rows[0];
    assert.equal(stored.dob, iso(dob17));
    assert.equal(stored.age_band, '16-17');

    await db.exec(`
      update public.profiles set status='approved', role='student', department='CS', level='200'
        where id in ('${minor}','${sameClass}','${adult}');
      update public.profiles set status='approved', role='student', department='ENV', level='300'
        where id='${otherClass}';
      insert into auth.sessions(id,user_id) values
        ('${minorSession}','${minor}'), ('${otherClassSession}','${otherClass}');
    `);

    // Existing minor listing for the update refusal below (written by postgres).
    await db.exec(`
      insert into public.marketplace_listings(id,seller_id,title,location)
        values ('${id(2201)}','${minor}','Legacy listing','Campus')
    `);

    // date_of_birth is not readable by a signed-in student, even for their own row.
    await claim(minor, minorSession);
    await db.exec('set role authenticated');
    await assert.rejects(
      db.query(`select date_of_birth from public.profiles where id=$1`, [minor]),
      /permission denied/i
    );
    const self = (await db.query(`select full_name, age_band from public.profiles where id=$1`, [minor])).rows[0];
    assert.equal(self.age_band, '16-17');

    // Anonymous posts are refused for a minor; named posts keep working.
    await assert.rejects(
      db.query(`insert into public.confessions(content, post_as) values ('whisper','anonymous')`),
      /Anonymous posting is for adults only\./
    );
    await db.exec(
      `insert into public.confessions(content, post_as) values ('signed','named')`
    );

    // Marketplace create/update is refused for a minor.
    await assert.rejects(
      db.query(
        `insert into public.marketplace_listings(seller_id,title,location) values ($1,'Synthetic','Campus')`,
        [minor]
      ),
      /Marketplace listings are for adults only\./
    );
    await assert.rejects(
      db.query(`update public.marketplace_listings set title='Changed' where id=$1`, [id(2201)]),
      /Marketplace listings are for adults only\./
    );

    // Direct 1:1 chat with a different class is refused for a minor.
    await assert.rejects(
      db.query(`select public.start_dm($1)`, [otherClass]),
      /Minors can only have direct chats with classmates in the same department and level\./
    );
    // Same class is allowed and creates the direct chat with both members.
    const dm = await db.query(`select public.start_dm($1) as chat_id`, [sameClass]);
    const chatId = dm.rows[0].chat_id;
    assert.ok(chatId);
    const members = (await db.query(
      `select user_id::text from public.chat_members where chat_id=$1 order by user_id`, [chatId]
    )).rows.map(r => r.user_id).sort();
    assert.deepEqual(members, [minor, sameClass].sort());

    // The membership path also refuses adding a minor to a different-class DM.
    await db.exec('reset role');
    await db.exec(`
      insert into public.chats(id, is_group, created_by) values ('${id(2301)}', false, '${otherClass}');
    `);
    await assert.rejects(
      db.query(`insert into public.chat_members(chat_id, user_id) values ($1,$2)`, [id(2301), minor]),
      /Minors can only have direct chats with classmates/
    );
  } finally {
    await db.close();
  }
});
