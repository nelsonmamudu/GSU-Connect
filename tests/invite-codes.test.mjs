import {test} from 'node:test';
import assert from 'node:assert/strict';
import {replayChain} from '../supabase/tests/chain/run-chain.mjs';

test('invite codes redeem once and reject reused, expired and revoked codes; only approved leaders create them; sign-up uses the code class', async () => {
  const {db} = await replayChain();
  const id = n => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
  const rep = id(3001);
  const student = id(3002);
  const newStudent = id(3003);
  const repSession = id(3101);
  const studentSession = id(3102);
  const codeIds = {
    once: id(3201),
    expired: id(3202),
    revoked: id(3203),
    signup: id(3204),
  };
  try {
    await db.exec(`
      insert into public.app_settings(key,value) values ('policy_version','2026-12-01')
        on conflict(key) do update set value=excluded.value;
    `);

    const signupExisting = (uid, email, name) => db.query(`
      insert into auth.users(id,email,raw_user_meta_data) values ($1,$2,$3)
    `, [uid, email, JSON.stringify({
      full_name: name,
      recovery_email: email,
      age_confirmed: true,
      terms_accepted: true,
      policy_version: '2026-12-01',
    })]);

    await signupExisting(rep, 'rep3001@example.invalid', 'Class Rep');
    await signupExisting(student, 'student3002@example.invalid', 'Regular Student');

    await db.exec(`
      update public.profiles set status='approved', role='class_rep', department='CS', level='200'
        where id='${rep}';
      update public.profiles set status='approved', role='student', department='CS', level='200'
        where id='${student}';
      insert into auth.sessions(id,user_id) values
        ('${repSession}','${rep}'), ('${studentSession}','${student}');
    `);

    // Wrong role cannot create a code (approved student, RLS refuses).
    await db.exec(`select set_config('request.jwt.claims','{"sub":"${student}","role":"authenticated","session_id":"${studentSession}"}',false)`);
    await db.exec('set role authenticated');
    await assert.rejects(
      db.query(`
        insert into public.invite_codes(code, created_by, department, level)
        values ('ABCD2345', $1, 'CS', '200')
      `, [student]),
      /row-level security|permission denied/i
    );
    await db.exec('reset role');

    // The rep can create a code for their own department and level.
    await db.exec(`select set_config('request.jwt.claims','{"sub":"${rep}","role":"authenticated","session_id":"${repSession}"}',false)`);
    await db.exec('set role authenticated');
    const created = await db.query(`
      insert into public.invite_codes(code, created_by, department, level)
      values ('WXYZ2345', $1, 'CS', '200')
      returning code, department, level, uses, max_uses, role
    `, [rep]);
    assert.deepEqual(created.rows[0], {
      code: 'WXYZ2345', department: 'CS', level: '200', uses: 0, max_uses: 1, role: 'student',
    });
    await db.exec('reset role');

    // Seed codes directly as the owner for redemption paths.
    await db.exec(`
      insert into public.invite_codes(id, code, created_by, department, level, max_uses, expires_at, revoked_at)
      values
        ('${codeIds.once}', 'ABCD2345', '${rep}', 'CS', '200', 1, null, null),
        ('${codeIds.expired}', 'EFGH6789', '${rep}', 'CS', '200', 1, now() - interval '1 day', null),
        ('${codeIds.revoked}', 'JKLM2345', '${rep}', 'CS', '200', 1, null, now()),
        ('${codeIds.signup}', 'NPQR6789', '${rep}', 'ENV', '300', 1, null, null);
    `);

    // anon cannot read the invite_codes table at all.
    await db.exec('set role anon');
    await assert.rejects(
      db.query('select code from public.invite_codes'),
      /permission denied/i
    );

    // Valid code redeems once and returns the code's class and inviter name.
    const redeemed = await db.query(`select * from public.redeem_invite_code('ABCD2345')`);
    assert.deepEqual(redeemed.rows[0], {
      department: 'CS', level: '200', inviter_name: 'Class Rep',
    });
    await db.exec('reset role');
    assert.equal(
      (await db.query('select uses from public.invite_codes where id=$1', [codeIds.once])).rows[0].uses,
      1
    );

    // Second use of the one-use code fails.
    await db.exec('set role anon');
    await assert.rejects(
      db.query(`select * from public.redeem_invite_code('ABCD2345')`),
      /invalid or has already been used up/i
    );

    // Expired and revoked codes fail.
    await assert.rejects(
      db.query(`select * from public.redeem_invite_code('EFGH6789')`),
      /invalid or has already been used up/i
    );
    await assert.rejects(
      db.query(`select * from public.redeem_invite_code('JKLM2345')`),
      /invalid or has already been used up/i
    );
    await db.exec('reset role');

    // Sign-up with a valid code stores the code's department and level, not the
    // client-sent ones, and records the code and inviter.
    await db.query(`
      insert into auth.users(id,email,raw_user_meta_data) values ($1,$2,$3)
    `, [newStudent, 'new3003@example.invalid', JSON.stringify({
      full_name: 'New Student',
      recovery_email: 'new3003@example.invalid',
      age_confirmed: true,
      terms_accepted: true,
      policy_version: '2026-12-01',
      date_of_birth: '2000-01-01',
      department: 'Client Claimed Dept',
      level: '100',
      invite_code: 'NPQR6789',
    })]);

    const profile = (await db.query(
      `select department, level from public.profiles where id=$1`, [newStudent]
    )).rows[0];
    assert.deepEqual(profile, {department: 'ENV', level: '300'});

    const audit = (await db.query(
      `select code_id::text as code_id, inviter_id::text as inviter_id
         from phase1_private.invite_code_redemptions where user_id=$1`, [newStudent]
    )).rows;
    assert.deepEqual(audit, [{code_id: codeIds.signup, inviter_id: rep}]);

    assert.equal(
      (await db.query('select uses from public.invite_codes where id=$1', [codeIds.signup])).rows[0].uses,
      1
    );
  } finally {
    await db.close();
  }
});
