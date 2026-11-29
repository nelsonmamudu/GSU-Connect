import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

export async function testReviewDecisionEmail(db) {
  const id = n => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
  const superq = s => db.exec(`reset role;${s}`);
  const serviceRows = async q => {
    await db.exec('reset role;set role service_role');
    const result = (await db.query(q)).rows;
    await db.exec('reset role');
    return result;
  };
  const superRows = async q => {
    await db.exec('reset role');
    return (await db.query(q)).rows;
  };
  const value = async q => {
    await db.exec('reset role');
    const row = (await db.query(q)).rows[0];
    return row ? Object.values(row)[0] : undefined;
  };

  const migration = readFileSync(
    new URL('../migrations/20261216_review_decision_email_outbox.sql', import.meta.url),
    'utf8'
  );
  assert.doesNotMatch(migration, /(?:grant|revoke)[^;]*review_signup/i, 'review RPC permissions must not change');
  assert.doesNotMatch(migration, /rejection_reason|id_card_path|reviewed_by/i, 'outbox must not capture review details');
  assert.match(migration, /first_attempt_at <= clock_timestamp\(\) - interval '25 minutes'/);
  assert.match(migration, /interval '2 minutes'[\s\S]*interval '5 minutes'[\s\S]*interval '10 minutes'/);
  await superq(migration);

  await superq(`
    insert into auth.users(id, raw_user_meta_data, email) values
      ('${id(220)}', '{}', 'student220@gsuconnect.app'),
      ('${id(221)}', '{}', 'staff221@gsuconnect.app')
    on conflict do nothing;
    insert into public.profiles(id, role, status, department, level, matric_no, staff_id, full_name) values
      ('${id(220)}', 'student', 'pending', 'CS', '200', 'UG22/CS/0220', null, 'Amina Bello'),
      ('${id(221)}', 'lecturer', 'pending', 'CS', 'Staff', null, 'GSU/STF/0221', 'Musa Ibrahim');
    insert into phase1_private.verified_recovery(user_id, email, email_key)
    values ('${id(220)}', 'amina.recovery@example.com', 'amina.recovery@example.com');
  `);

  // One event per qualifying transition; unrelated writes and same-value status
  // updates do not enqueue duplicates. A later opposite decision is a new event.
  await superq(`update public.profiles set status = 'approved' where id = '${id(220)}'`);
  assert.equal(await value(`select count(*)::int from phase1_private.review_decision_email_outbox`), 1);
  await superq(`update public.profiles set full_name = 'Amina Bello Updated' where id = '${id(220)}'`);
  await superq(`update public.profiles set status = 'approved' where id = '${id(220)}'`);
  assert.equal(await value(`select count(*)::int from phase1_private.review_decision_email_outbox`), 1);
  await superq(`update public.profiles set status = 'rejected' where id = '${id(220)}'`);
  await superq(`update public.profiles set status = 'rejected' where id = '${id(221)}'`);
  assert.equal(await value(`select count(*)::int from phase1_private.review_decision_email_outbox`), 3);

  const columns = await superRows(`
    select column_name from information_schema.columns
    where table_schema = 'phase1_private' and table_name = 'review_decision_email_outbox'
  `);
  assert.equal(columns.some(row => /email|reason|proof|reviewer|document/.test(String(row.column_name))), false);

  await db.exec('set role anon');
  await assert.rejects(db.query('select * from phase1_private.review_decision_email_outbox'), /permission denied/i);
  await assert.rejects(db.query('select * from public.claim_review_decision_emails(1)'), /permission denied/i);
  await db.exec('reset role;set role authenticated');
  await assert.rejects(db.query('select * from public.claim_review_decision_emails(1)'), /permission denied/i);
  await db.exec('reset role');

  const first = (await serviceRows(`select * from public.claim_review_decision_emails(1)`))[0];
  assert.equal(first.decision, 'approved');
  assert.equal(first.recovery_email, 'amina.recovery@example.com');
  assert.equal(first.first_name, 'Amina');
  assert.equal(first.login_label, 'matric number');
  assert.equal(first.attempt_no, 1);

  // A second claim cannot return the already-claimed first decision.
  const second = (await serviceRows(`select * from public.claim_review_decision_emails(1)`))[0];
  assert.notEqual(second.job_id, first.job_id);
  assert.equal(second.decision, 'rejected');
  assert.equal(second.event_key, (await superRows(`select event_key from phase1_private.review_decision_email_outbox where id = ${second.job_id}`))[0].event_key);

  assert.equal(
    (await serviceRows(`select public.complete_review_decision_email(${first.job_id}, 'sent', null) as state`))[0].state,
    'sent'
  );
  assert.equal(
    (await serviceRows(`select public.complete_review_decision_email(${second.job_id}, 'failed', 'provider_5xx') as state`))[0].state,
    'retry'
  );

  const noInbox = (await serviceRows(`select * from public.claim_review_decision_emails(1)`))[0];
  assert.equal(noInbox.recovery_email, null);
  assert.equal(noInbox.login_label, 'staff ID');
  assert.equal(
    (await serviceRows(`select public.complete_review_decision_email(${noInbox.job_id}, 'skipped', null) as state`))[0].state,
    'skipped'
  );

  // Three retries reuse the same event key. The fourth total failed attempt is
  // terminal and failure_count records every provider failure.
  const stableKey = second.event_key;
  for (let attempt = 2; attempt <= 4; attempt += 1) {
    await superq(`update phase1_private.review_decision_email_outbox set next_attempt_at = clock_timestamp() where id = ${second.job_id}`);
    const retried = (await serviceRows(`select * from public.claim_review_decision_emails(1)`))[0];
    assert.equal(retried.event_key, stableKey);
    assert.equal(retried.attempt_no, attempt);
    const state = (await serviceRows(`select public.complete_review_decision_email(${second.job_id}, 'failed', 'network') as state`))[0].state;
    assert.equal(state, attempt === 4 ? 'failed' : 'retry');
  }

  const stats = (await serviceRows('select * from public.review_decision_email_stats()'))[0];
  assert.deepEqual(
    Object.fromEntries(Object.entries(stats).map(([key, count]) => [key, Number(count)])),
    { pending: 0, sent: 1, skipped: 1, failed: 1, failures: 4 }
  );

  await superq(`
    insert into phase1_private.review_decision_email_outbox(
      user_id, decision, first_attempt_at, next_attempt_at, attempt_count
    ) values (
      '${id(220)}', 'approved', clock_timestamp() - interval '26 minutes',
      clock_timestamp() - interval '20 minutes', 1
    )
  `);
  assert.equal((await serviceRows('select * from public.claim_review_decision_emails(1)')).length, 0);
  assert.equal(
    await value(`select last_failure_code from phase1_private.review_decision_email_outbox order by id desc limit 1`),
    'idempotency_window_expired'
  );

  const scheduler = readFileSync(
    new URL('../migrations/20261217_review_decision_email_scheduler.sql', import.meta.url),
    'utf8'
  );
  assert.doesNotMatch(scheduler.match(/cron\.schedule\([\s\S]*?\);/)?.[0] ?? '', /Bearer|token|secret/i);
  await superq(`
    alter table vault.decrypted_secrets add column created_at timestamptz not null default clock_timestamp();
    create schema cron;
    create table cron.job(jobid bigint generated always as identity, jobname text, schedule text, command text);
    create function cron.schedule(p_name text, p_schedule text, p_command text) returns bigint
      language plpgsql as $$declare n bigint;begin insert into cron.job(jobname,schedule,command) values(p_name,p_schedule,p_command) returning jobid into n;return n;end$$;
    create function cron.unschedule(p_jobid bigint) returns boolean
      language plpgsql as $$begin delete from cron.job where jobid=p_jobid;return found;end$$;
    create function net.http_post(url text, headers jsonb, body jsonb, timeout_milliseconds integer)
      returns bigint language plpgsql as $$begin insert into net.test_calls values(url);return 2;end$$;
    insert into vault.decrypted_secrets(name,decrypted_secret) values
      ('review_decision_worker_url','https://fixture.test/functions/v1/review-decision-email'),
      ('review_decision_worker_token',repeat('w',40));
  `);
  await superq(scheduler);
  assert.equal(await value(`select command from cron.job where jobname='review-decision-email-every-minute'`), 'select phase1_private.wake_review_decision_email()');
  assert.equal(await value('select phase1_private.wake_review_decision_email()'), 2);
  assert.equal(await value(`select count(*)::int from net.test_calls where url='https://fixture.test/functions/v1/review-decision-email'`), 1);

  console.log('Review decision email: one private outbox event per decision, service-only claim, saved-inbox resolution, skip count, stable retry key, bounded idempotency window, secret-free cron metadata and terminal failure count passed.');
}
