import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { replayChain } from '../supabase/tests/chain/run-chain.mjs';

test('pending reminder RPCs enforce session, scope, pending-only, cooldown, recovery inbox and honest recording', async () => {
  const { db } = await replayChain();
  const id = n => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
  const owner = async () => {
    await db.exec(`reset role; select set_config('request.jwt.claims', '{}', false)`);
  };
  const asUser = async n => {
    await db.exec(
      `reset role; select set_config('request.jwt.claims', '${JSON.stringify({
        sub: id(n),
        role: 'authenticated',
        session_id: id(n + 100),
      })}', false); set role authenticated`
    );
  };
  const reminderAt = async n => {
    await owner();
    const row = (await db.query(`select last_reminder_at from public.profiles where id = '${id(n)}'`)).rows[0];
    return row.last_reminder_at;
  };
  try {
    await owner();
    await db.exec("insert into public.app_settings(key,value) values ('policy_version','2026-12-01') on conflict(key) do update set value=excluded.value");
    await db.exec("alter table public.profiles add column if not exists faculty text; alter table public.profiles drop constraint if exists profiles_role_check; alter table public.profiles add constraint profiles_role_check check (role in ('student','staff','lecturer','class_rep','dept_helper','admin','dept_admin','founder','faculty_admin','alumni'))");

    // 601 class-rep reviewer and 611 dept-admin reviewer with active sessions;
    // 610 reviewer without a session row.
    // 602/603/605/607/608/609 are pending applicants; 604 is approved;
    // 606 is an approved student who cannot review.
    const people = [
      [601, 'class_rep', 'approved', 'CS', '200'],
      [611, 'dept_admin', 'approved', 'CS', '200'],
      [610, 'class_rep', 'approved', 'CS', '200'],
      [602, 'student', 'pending', 'CS', '200'],
      [603, 'student', 'pending', 'CS', '300'],
      [604, 'student', 'approved', 'CS', '200'],
      [605, 'student', 'pending', 'CS', '200'],
      [606, 'student', 'approved', 'CS', '200'],
      [607, 'student', 'pending', 'CS', '200'],
      [608, 'student', 'pending', 'CS', '200'],
      [609, 'student', 'pending', 'CS', '200'],
    ];
    for (const [n, role, status, dept, level] of people) {
      await db.exec(`insert into auth.users(id,email,raw_user_meta_data) values ('${id(n)}','synthetic-${n}@example.invalid','{"full_name":"Synthetic ${n} Bello","recovery_email":"synthetic-${n}@example.invalid","age_confirmed":true,"terms_accepted":true,"policy_version":"2026-12-01"}');
        update public.profiles set role='${role}',status='${status}',department='${dept}',level='${level}',matric_no='SYN-${n}',full_name='Synthetic ${n} Bello' where id='${id(n)}';`);
      if (n !== 610) {
        await db.exec(`insert into auth.sessions(id,user_id) values ('${id(n + 100)}','${id(n)}')`);
      }
    }
    // The replay environment has no pgcrypto extensions.hmac(), so the
    // HMAC-lookup trigger on verified_recovery is paused while synthetic
    // inbox rows are inserted; the reminder functions only read email here.
    await db.exec(`alter table phase1_private.verified_recovery disable trigger user`);
    for (const n of [602, 603, 605, 607, 608]) {
      await db.exec(`insert into storage.objects(bucket_id,name) values ('id-cards','${id(n)}/proof.jpg'); update public.profiles set id_card_path='${id(n)}/proof.jpg' where id='${id(n)}'`);
    }
    // 609 stays without proof: 20261340 keeps a no-proof pending applicant in
    // the reviewer queue so Send reminder can reach them.
    for (const n of [602, 603, 607, 608, 609]) {
      const hmac = String(n).padStart(64, '0');
      await db.exec(`insert into phase1_private.verified_recovery(user_id,email,email_key,email_hmac) values ('${id(n)}','synthetic-${n}@example.invalid','synthetic-${n}@example.invalid','${hmac}')`);
    }
    await db.exec(`alter table phase1_private.verified_recovery enable trigger user`);
    await db.exec(`update public.profiles set last_reminder_at = now() - interval '1 hour' where id = '${id(607)}'`);

    // Anonymous and non-reviewer callers cannot trigger a reminder.
    await owner();
    await db.exec(`select set_config('request.jwt.claims', '{"role":"anon"}', false); set role anon`);
    await assert.rejects(
      db.query(`select * from public.prepare_pending_reminder('${id(602)}')`),
      /permission denied/i
    );
    await asUser(606);
    await assert.rejects(
      db.query(`select * from public.prepare_pending_reminder('${id(602)}')`),
      /cannot review this applicant/i
    );

    // An approved reviewer without an active session is refused first.
    await asUser(610);
    await assert.rejects(
      db.query(`select * from public.prepare_pending_reminder('${id(602)}')`),
      /Active approved session required/i
    );

    // Reviewer scope: a class rep cannot remind another level.
    await asUser(601);
    assert.equal(
      (await db.query(`select public.staff_review_method('${id(609)}') result`)).rows[0].result,
      null
    );
    const noProofRow = (await db.query(
      `select proof_method from public.entry_review_queue where id='${id(609)}'`
    )).rows;
    assert.equal(noProofRow.length, 1);
    assert.equal(noProofRow[0].proof_method, null);
    await asUser(606);
    assert.equal(
      (await db.query(`select count(*)::int as n from public.entry_review_queue where id='${id(609)}'`)).rows[0].n,
      0
    );
    await asUser(601);
    await assert.rejects(
      db.query(`select * from public.prepare_pending_reminder('${id(603)}')`),
      /cannot review this applicant/i
    );

    // Non-pending applicants are refused.
    await asUser(601);
    await assert.rejects(
      db.query(`select * from public.prepare_pending_reminder('${id(604)}')`),
      /cannot review this applicant|no longer pending/i
    );

    // 20-hour cooldown is enforced on the server.
    await asUser(601);
    await assert.rejects(
      db.query(`select * from public.prepare_pending_reminder('${id(607)}')`),
      /20 hours/i
    );

    // Missing verified recovery inbox returns a clear failure and stamps nothing.
    await asUser(601);
    await assert.rejects(
      db.query(`select * from public.prepare_pending_reminder('${id(605)}')`),
      /No recovery email on file/i
    );
    assert.equal(await reminderAt(605), null);

    // Successful path: prepare returns the inbox to the authorized reviewer but
    // does not change last_reminder_at; only complete(...,'sent') records it.
    await asUser(601);
    const prepared = (await db.query(`select * from public.prepare_pending_reminder('${id(608)}')`)).rows[0];
    assert.match(prepared.recovery_email, /^synthetic-608@example\.invalid$/);
    assert.equal(prepared.first_name, 'Synthetic');
    assert.match(prepared.event_key, /^[0-9a-f-]{36}$/);
    assert.equal(await reminderAt(608), null);

    // A second reviewer cannot start another send while the first is in flight.
    await asUser(601);
    await assert.rejects(
      db.query(`select * from public.prepare_pending_reminder('${id(608)}')`),
      /already being sent/i
    );

    // Wrong event key cannot record delivery.
    await asUser(601);
    await assert.rejects(
      db.query(`select public.complete_pending_reminder('${id(608)}','${id(999)}','sent')`),
      /not found or expired/i
    );
    assert.equal(await reminderAt(608), null);

    // Provider failure: release reservation, last_reminder_at stays unchanged.
    await asUser(601);
    const released = (await db.query(`select public.complete_pending_reminder('${id(608)}','${prepared.event_key}','failed') as at`)).rows[0];
    assert.equal(released.at, null);
    assert.equal(await reminderAt(608), null);

    // A failed attempt does not consume the cooldown, so a retry can prepare again.
    await asUser(601);
    const retry = (await db.query(`select * from public.prepare_pending_reminder('${id(608)}')`)).rows[0];
    assert.notEqual(retry.event_key, prepared.event_key);
    const sentAt = (await db.query(`select public.complete_pending_reminder('${id(608)}','${retry.event_key}','sent') as at`)).rows[0].at;
    assert.ok(sentAt);
    assert.ok(await reminderAt(608));

    // Once recorded, the 20-hour cooldown blocks the next reminder.
    await asUser(601);
    await assert.rejects(
      db.query(`select * from public.prepare_pending_reminder('${id(608)}')`),
      /20 hours/i
    );

    // A no-proof pending applicant can also be prepared for a reminder.
    await asUser(601);
    const noProofPrepared = (await db.query(
      `select * from public.prepare_pending_reminder('${id(609)}')`
    )).rows[0];
    assert.match(noProofPrepared.recovery_email, /^synthetic-609@example\.invalid$/);
    assert.match(noProofPrepared.event_key, /^[0-9a-f-]{36}$/);
    await asUser(601);
    await db.query(`select public.complete_pending_reminder('${id(609)}','${noProofPrepared.event_key}','failed')`);

    // The legacy RPC no longer stamps last_reminder_at without an email.
    await asUser(601);
    await assert.rejects(
      db.query(`select public.nudge_pending_signup('${id(609)}')`),
      /Reminders are sent through the review reminder email action/i
    );
    assert.equal(await reminderAt(609), null);
  } finally {
    await db.close();
  }
});

test('AdminView shows Send reminder for no-proof applicants and proof preview for uploaded proof', () => {
  const source = readFileSync(new URL('../src/components/AdminView.tsx', import.meta.url), 'utf8');
  assert.match(source, /\{!user\.proofMethod && \([\s\S]*?Send reminder/);
  assert.match(
    source,
    /\{!!user\.proofMethod && \['Uploaded document','Staff ID photo'\]\.includes\(user\.proofMethod\) && \([\s\S]*?View verification proof/
  );
});
