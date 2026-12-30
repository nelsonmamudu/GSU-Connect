// Policy reacceptance for existing accounts: server helper, accept RPC,
// no backfill, signup compatibility, and no database gate policy.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {replayChain} from '../supabase/tests/chain/run-chain.mjs';

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');

test('existing accounts must accept the current policy; accepting records version and hashes; signup still works', async () => {
  const {db} = await replayChain();
  const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
  const legacy = id(1501);
  const other = id(1502);
  const pending = id(1503);
  const expired = id(1504);
  const signupUser = id(1505);
  const legacySession = id(1601);
  const otherSession = id(1602);
  const pendingSession = id(1603);
  const expiredSession = id(1604);
  const policyVersion = '2026-11-22';
  const hash = 'b'.repeat(64);

  const claim = (u, session) => db.exec(
    `select set_config('request.jwt.claims', '${JSON.stringify({sub: u, role: 'authenticated', session_id: session})}', false); set role authenticated;`
  );
  const clearClaim = () => db.exec("reset role; select set_config('request.jwt.claims', '', false);");

  try {
    await db.exec(`
      insert into public.app_settings(key, value) values ('policy_version', '${policyVersion}')
        on conflict (key) do update set value = excluded.value;
      insert into phase1_private.policy_document_hashes(policy_version, document_hash)
        values ('${policyVersion}', '${hash}')
        on conflict (policy_version) do update set document_hash = excluded.document_hash;

      -- Existing accounts predate consent capture: create them without the
      -- signup trigger and leave signup_consent/consent_events empty.
      set session_replication_role = replica;
      insert into auth.users(id, email) values
        ('${legacy}', 'legacy1501@example.invalid'),
        ('${other}', 'other1502@example.invalid'),
        ('${pending}', 'pending1503@example.invalid'),
        ('${expired}', 'expired1504@example.invalid');
      insert into public.profiles(id, full_name, role, status, department, level, email, expires_at) values
        ('${legacy}', 'Legacy User', 'student', 'approved', 'CS', '200', 'legacy1501@example.invalid', null),
        ('${other}', 'Other User', 'student', 'approved', 'CS', '200', 'other1502@example.invalid', null),
        ('${pending}', 'Pending User', 'student', 'pending', 'CS', '200', 'pending1503@example.invalid', null),
        ('${expired}', 'Expired User', 'student', 'approved', 'CS', '200', 'expired1504@example.invalid', now() - interval '1 day');
      insert into auth.sessions(id, user_id) values
        ('${legacySession}', '${legacy}'),
        ('${otherSession}', '${other}'),
        ('${pendingSession}', '${pending}'),
        ('${expiredSession}', '${expired}');
      set session_replication_role = origin;
    `);

    // No backfill: none of the existing accounts has an acceptance yet.
    const before = await db.query(
      `select
         (select count(*)::int from phase1_private.signup_consent) as signup_rows,
         (select count(*)::int from phase1_private.consent_events) as event_rows`
    );
    assert.deepEqual(before.rows[0], {signup_rows: 0, event_rows: 0});

    // No database gate policy was added to the consent tables.
    const policies = await db.query(
      `select count(*)::int as n from pg_policies
        where schemaname = 'phase1_private'
          and tablename in ('signup_consent', 'consent_events')`
    );
    assert.equal(policies.rows[0].n, 0, 'the gate stays in the app and accept RPC, not RLS');

    await claim(legacy, legacySession);
    assert.equal((await db.query('select public.has_accepted_current_policy() as accepted')).rows[0].accepted, false);
    await clearClaim();

    // A user cannot accept for another account.
    await claim(other, otherSession);
    await assert.rejects(
      db.exec(`select public.accept_current_policy('${legacy}', '${policyVersion}')`),
      /own account/i
    );
    assert.equal((await db.query('select public.has_accepted_current_policy() as accepted')).rows[0].accepted, false);
    await clearClaim();

    // Old, missing and unknown versions are rejected.
    await claim(legacy, legacySession);
    for (const version of ["'2026-11-21'", 'null', "'unknown-version'"]) {
      await assert.rejects(
        db.exec(`select public.accept_current_policy('${legacy}', ${version})`),
        /policy version/i,
        `version ${version} must be rejected`
      );
    }
    await clearClaim();

    // Signed-out callers cannot record anything: anon has no grant, and an
    // authenticated role without a user id is refused inside the RPC.
    await db.exec("reset role; select set_config('request.jwt.claims', '', false); set role anon;");
    await assert.rejects(
      db.exec(`select public.accept_current_policy('${legacy}', '${policyVersion}')`),
      /permission denied/i
    );
    await db.exec(`reset role; select set_config('request.jwt.claims', '{"role":"authenticated"}', false); set role authenticated;`);
    await assert.rejects(
      db.exec(`select public.accept_current_policy('${legacy}', '${policyVersion}')`),
      /sign in to accept/i
    );
    await clearClaim();

    // Pending and expired accounts are refused even with a live auth session.
    await claim(pending, pendingSession);
    await assert.rejects(
      db.exec(`select public.accept_current_policy('${pending}', '${policyVersion}')`),
      /approved account required/i
    );
    await clearClaim();
    await claim(expired, expiredSession);
    await assert.rejects(
      db.exec(`select public.accept_current_policy('${expired}', '${policyVersion}')`),
      /approved account required/i
    );
    await clearClaim();

    // The approved account accepts its own current policy.
    await claim(legacy, legacySession);
    await db.exec(`select public.accept_current_policy('${legacy}', '${policyVersion}')`);
    assert.equal((await db.query('select public.has_accepted_current_policy() as accepted')).rows[0].accepted, true);
    // Repeating the call is harmless and records no duplicates.
    await db.exec(`select public.accept_current_policy('${legacy}', '${policyVersion}')`);
    await clearClaim();

    const events = (await db.query(
      `select user_id, policy_version, document_hash, acceptance_type, accepted_at
         from phase1_private.consent_events
        where user_id = '${legacy}'
        order by acceptance_type`
    )).rows;
    assert.deepEqual(events.map((row) => row.acceptance_type), ['age_confirmation', 'terms_privacy']);
    assert.ok(events.every((row) => row.user_id === legacy));
    assert.ok(events.every((row) => row.policy_version === policyVersion));
    assert.ok(events.every((row) => row.document_hash === hash));
    assert.ok(events.every((row) => row.accepted_at), 'accepted_at is recorded');

    // Only the caller was recorded; no signup_consent row was invented.
    assert.equal((await db.query(`select count(*)::int as n from phase1_private.consent_events where user_id = '${other}'`)).rows[0].n, 0);
    assert.equal((await db.query(`select count(*)::int as n from phase1_private.signup_consent where user_id = '${legacy}'`)).rows[0].n, 0);

    // Sign-up keeps working exactly as before: the auth trigger creates the
    // pending profile, signup_consent and both hash-bearing consent events.
    await db.exec(`
      insert into auth.users(id, email, raw_user_meta_data) values (
        '${signupUser}',
        'signup1505@example.invalid',
        '{"full_name":"New Signup","recovery_email":"signup1505@example.invalid","age_confirmed":true,"terms_accepted":true,"policy_version":"${policyVersion}"}'
      );
    `);
    const profile = (await db.query(`select status from public.profiles where id = '${signupUser}'`)).rows[0];
    assert.equal(profile.status, 'pending');
    const signupConsent = (await db.query(`select policy_version from phase1_private.signup_consent where user_id = '${signupUser}'`)).rows;
    assert.deepEqual(signupConsent, [{policy_version: policyVersion}]);
    const signupEvents = (await db.query(
      `select policy_version, document_hash, acceptance_type
         from phase1_private.consent_events
        where user_id = '${signupUser}'
        order by acceptance_type`
    )).rows;
    assert.deepEqual(signupEvents.map((row) => row.acceptance_type), ['age_confirmation', 'terms_privacy']);
    assert.ok(signupEvents.every((row) => row.policy_version === policyVersion && row.document_hash === hash));

    // An already-accepted account goes straight in.
    await db.exec(`select set_config('request.jwt.claims', '${JSON.stringify({sub: signupUser, role: 'authenticated'})}', false); set role authenticated;`);
    assert.equal((await db.query('select public.has_accepted_current_policy() as accepted')).rows[0].accepted, true);
    await clearClaim();

    // A signup with the current policy but missing the consent flags is still refused.
    await assert.rejects(
      db.exec(`insert into auth.users(id, email, raw_user_meta_data) values ('${id(1506)}', 'noconsent@example.invalid', '{"full_name":"No Consent","recovery_email":"noconsent@example.invalid","policy_version":"${policyVersion}"}')`),
      /Age confirmation|16 or older/
    );
  } finally {
    await clearClaim().catch(() => {});
    await db.close();
  }
});

test('app gate is Door Book p.535: one button, the change cards, and it holds approved users before the shell', () => {
  const screen = read('src/components/AuthScreen.tsx');
  const gate = read('src/components/auth/TermsNewScreen.tsx');
  const shell = read('src/components/shell/MainShell.tsx');
  const service = read('src/services/authService.ts');

  // The gate screen is p.535 now, so its guard reads p.535's words. What the two checkboxes used to
  // carry is not lost, it moved: the age/affiliation statement and the terms-and-privacy agreement
  // are printed on the page as the change cards and the button label, and the RPC still records both
  // consent events (age_confirmation and terms_privacy) for the version — the first test in this file
  // proves that against the chain. What DID leave is the second tick box, because the frame draws one
  // button, and the privacy sheet link, because the frame's footer is `I accept` plus `Read the full
  // terms` and nothing else. Both are asserted below so neither comes back unnoticed.
  const policyScreen = screen.slice(screen.indexOf('export const PolicyReacceptanceScreen'));
  for (const copy of [
    '<TermsNewScreen',
    'fetchPolicySummary(',
    'acceptCurrentPolicy(userId, policyVersion)',
    'onAccepted()',
  ]) {
    assert.ok(policyScreen.includes(copy), `policy gate must keep this wiring: ${copy}`);
  }

  for (const copy of [
    'We updated our terms',
    'It takes 30 seconds',
    'Anonymous posts: the truth, written down',
    'Deleting your account',
    'Removed after 30 days',
    'I accept',
    'Read the full terms',
    'data-sheet="terms"',
  ]) {
    assert.ok(gate.includes(copy), `p.535 page must carry the frame's own copy: ${copy}`);
  }

  assert.doesNotMatch(gate, /<select\b/, 'no new form control design');
  assert.doesNotMatch(gate, /type="checkbox"/, 'p.535 replaced the two checkboxes with one button');
  assert.doesNotMatch(gate, /data-sheet="privacy"/, 'the frame prints one legal link on this page: the terms');
  // The summary is content, not a hard-coded page: the cards render from a list, and the fallback is
  // the Book's own copy so a version with no `policy_change_summary` row still shows the plate.
  assert.match(gate, /rows\.map\(/, 'the change cards come from a list, not a hard-coded page');
  assert.ok(gate.includes('POLICY_CHANGES_FALLBACK'), 'the gate is never blank when the row is missing');

  // The gate lives in MainShell, not App — it moved when the shell was split, and this guard followed
  // it. It still has to sit before the shell renders, i.e. before the tab bar is decided.
  const gateAt = shell.indexOf('if (policyAccepted !== true)');
  assert.ok(gateAt > 0, 'the shell renders the policy gate');
  assert.ok(gateAt < shell.indexOf('const activePrimaryTab'), 'policy gate renders before the app shell');
  assert.match(shell, /if \(policyAccepted === false\)/);
  assert.match(shell, /<LazyPolicyReacceptanceScreen/);
  assert.match(shell, /setPolicyAccepted\(true\)/);
  assert.match(shell, /hasAcceptedCurrentPolicy\(\)/);

  assert.match(service, /rpc\('has_accepted_current_policy'\)/);
  assert.match(service, /rpc\('accept_current_policy', \{\s*p_user_id: uid,\s*p_policy_version: version/);
});
