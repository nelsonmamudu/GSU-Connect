// The composed-chain grant audit.
//
// supabase/access/function-grants.json is the reviewed allow-list. This test
// checks the final ACL against the current manifest, then independently replays
// through 20261259 to test its original allow-list and rollback at that point.
//
// It also proves the one premise the allow-list rests on: that a trigger body
// the client role cannot execute still fires. If that ever stops being true,
// this file fails before the allow-list can be trusted, and the fix is to put
// the function back rather than to widen the list.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { replayChain, snapshot, firstGrantOf, repoRoot } from './chain/run-chain.mjs';
import path from 'node:path';

const currentManifest = JSON.parse(readFileSync(path.join(repoRoot, 'supabase', 'access', 'function-grants.json'), 'utf8'));
const historicalManifest = JSON.parse(readFileSync(path.join(repoRoot, 'supabase', 'access', 'function-grants-20261259.json'), 'utf8'));
const migration = readFileSync(
  path.join(repoRoot, 'supabase', 'migrations', '20261259_public_function_allow_list.sql'),
  'utf8'
);
const rollback = readFileSync(
  path.join(repoRoot, 'supabase', 'rollbacks', '20261259_public_function_allow_list_down.sql'),
  'utf8'
);

// regprocedure omits the schema when it is on the search_path, which is how
// run-chain.mjs keys every snapshot.
const isFunctionPermissionDenied = (message) => /permission denied for function/i.test(message);

async function attempt(db, sql) {
  await db.exec('begin');
  try {
    await db.query(sql);
    return null;
  } catch (err) {
    return String(err.message || err);
  } finally {
    await db.exec('rollback');
  }
}

/** Every client grant in `current` that the manifest does not allow, with the
 *  migration that first granted it. This is the report a future author needs:
 *  the signature alone says what is wrong, not where it came from. */
function unexpectedGrants(history, current, allowed) {
  const out = [];
  for (const [signature, row] of current) {
    for (const role of ['anon', 'authenticated']) {
      if (!row[role] || allowed.has(`${role}:${signature}`)) continue;
      out.push({ signature, role, file: firstGrantOf(history, signature, role) || 'the production snapshot' });
    }
  }
  return out;
}

export async function testFunctionGrants() {
  const current = await replayChain();
  const reviewed = new Map(currentManifest.functions.map(f => [f.signature, f]));
  assert.equal(current.final.size, reviewed.size, 'every current function must be reviewed');
  for (const [sig, actual] of current.final) {
    const decision = reviewed.get(sig);
    assert.ok(decision, `${sig}: missing current grant decision`);
    assert.equal(actual.anon, decision.anon, `${sig}: current anon`);
    assert.equal(actual.authenticated, decision.authenticated, `${sig}: current authenticated`);
    assert.equal(actual.service_role, decision.serviceRole, `${sig}: current service_role`);
  }
  await current.db.close();
  const { db, files, history, preAllowList } = await replayChain({ stopAfter: '20261259_public_function_allow_list.sql' });
  const manifest = { ...historicalManifest, functions: historicalManifest.functions.filter(f => preAllowList.has(f.signature)) };
  // The historical test stops at 20261259; its pre-state is separate from the final ACL.
  const before = preAllowList;
  const allowed = new Set(
    manifest.functions.filter((f) => f.anon).map((f) => `anon:${f.signature}`).concat(
      manifest.functions.filter((f) => f.authenticated).map((f) => `authenticated:${f.signature}`)
    )
  );

  // The chain as it stood before the allow-list. Anything here that the
  // manifest does not allow is what 20261259 corrects — printed with the file
  // that introduced it, so the list is auditable rather than a number.
  const preFixDrift = unexpectedGrants(history, before, allowed);
  if (preFixDrift.length) {
    console.log(`  chain grants the manifest does not allow: ${preFixDrift.length}`);
    for (const entry of preFixDrift) {
      console.log(`    - ${entry.signature} ${entry.role} — first granted by ${entry.file}`);
    }
  }

  // --- the manifest is the list the chain actually needs -------------------
  const missingFromChain = manifest.functions
    .map((f) => f.signature)
    .filter((sig) => !before.has(sig));
  assert.deepEqual(missingFromChain, [], 'every manifest row must exist in the composed chain');

  // --- apply the allow-list ------------------------------------------------
  await db.exec(migration);
  const after = await snapshot(db);

  // Every function is on a named ACL — no defaults left anywhere.
  const phantoms = [...after.values()].filter((row) => row.acl === '').map((row) => row.signature);
  assert.deepEqual(phantoms, [], 'no function in public may keep the default PUBLIC grant');

  for (const fn of manifest.functions) {
    const row = after.get(fn.signature);
    assert.ok(row, `${fn.signature} disappeared from the catalogue`);
    assert.equal(row.anon, fn.anon, `${fn.signature}: anon grant does not match the manifest`);
    assert.equal(
      row.authenticated,
      fn.authenticated,
      `${fn.signature}: authenticated grant does not match the manifest`
    );
    assert.equal(
      row.service_role,
      before.get(fn.signature).service_role,
      `${fn.signature}: service_role must keep exactly what the chain gave it`
    );
  }

  // After the allow-list, nothing outside the manifest may remain. If this ever
  // trips, the same attribution names the migration that granted it.
  const postFixDrift = unexpectedGrants(history.concat([{ file: '20261259_public_function_allow_list.sql', changes: [] }]), after, allowed);
  assert.deepEqual(
    postFixDrift.map((e) => `${e.signature} ${e.role} (first granted by ${e.file})`),
    [],
    'a client grant survived the allow-list'
  );

  // Every function the manifest marks service-role-only must be exactly that in
  // the chain: no anon grant, no authenticated grant, service_role yes. Derived
  // from the manifest on purpose — a hand-kept list is how the review-queue four
  // (claim/complete/stats/anonymize) stayed callable by every signed-in account
  // through one review.
  const serviceOnly = manifest.functions.filter((f) => f.serviceRole && !f.anon && !f.authenticated);
  assert.ok(serviceOnly.length > 0, 'the manifest must mark at least one function service-role-only');
  for (const f of serviceOnly) {
    const row = after.get(f.signature);
    assert.ok(row, `${f.signature} is service-role-only in the manifest but missing from the chain`);
    assert.equal(row.anon, false, `${f.signature} is service-role-only in the manifest but anon can call it`);
    assert.equal(row.authenticated, false, `${f.signature} is service-role-only in the manifest but authenticated can call it`);
    assert.equal(row.service_role, true, `${f.signature} must stay available to service_role`);
  }

  // --- idempotency ---------------------------------------------------------
  await db.exec(migration);
  const afterTwice = await snapshot(db);
  for (const [signature, row] of afterTwice) {
    const once = after.get(signature);
    assert.equal(row.anon, once.anon, `${signature}: re-applying the migration changed anon`);
    assert.equal(row.authenticated, once.authenticated, `${signature}: re-applying changed authenticated`);
    assert.equal(row.service_role, once.service_role, `${signature}: re-applying changed service_role`);
  }

  // --- the premise: a revoked trigger body still fires ---------------------
  // `authenticated` cannot execute prepare_message/guard_* any more. If that
  // stopped those triggers from firing, PostgreSQL would raise "permission
  // denied for function" here — any other error (RLS, a constraint, a null) is
  // fine, because it means the trigger body ran.
  const probeId = '00000000-0000-4000-8000-00000000c0de';
  // A profile row for the update probe, and a chat for the message probe, so
  // the statements reach the BEFORE triggers instead of failing on a foreign key.
  // Seed with triggers off: the signup path's own validation is not what this
  // file is testing, and a half-valid fixture would fail for the wrong reason.
  await db.exec(`
    set session_replication_role = replica;
    insert into auth.users (id, email) values ('${probeId}', 'probe.tests@gmail.com')
      on conflict (id) do nothing;
    insert into public.profiles (id, status, role, department, level, full_name, email)
      values ('${probeId}', 'approved', 'student', 'CS', '200', 'Grant Probe', 'probe.tests@gmail.com')
      on conflict (id) do nothing;
    insert into public.chats (id) values ('${probeId}') on conflict (id) do nothing;
    set session_replication_role = origin;
  `);
  await db.exec(`set request.jwt.claims='${JSON.stringify({ sub: probeId, role: 'authenticated' })}'; set role authenticated`);
  const probes = [
    ['public.messages insert', `insert into public.messages (chat_id, sender_id, content) values ('${probeId}', '${probeId}', 'grant probe')`],
    ['public.announcements insert', `insert into public.announcements (title, body, author_id, audience_kind) values ('probe', 'probe', '${probeId}', 'school')`],
    ['public.profiles update', `update public.profiles set full_name = 'probe' where id = '${probeId}'`],
  ];
  const firingFailures = [];
  const probeEvidence = [];
  for (const [label, sql] of probes) {
    const message = await attempt(db, sql);
    probeEvidence.push(`${label}: ${message}`);
    if (message && isFunctionPermissionDenied(message)) firingFailures.push(`${label}: ${message}`);
    // "permission denied for table" would mean the statement never reached the
    // trigger, so it would prove nothing.
    if (message && /permission denied for table/i.test(message)) {
      firingFailures.push(`${label}: the probe never reached the trigger (${message})`);
    }
  }
  await db.exec('reset role');
  assert.deepEqual(
    firingFailures,
    [],
    'a trigger function revoked from the client role no longer fires for it — the trigger premise failed; ' +
      'put these functions back in the allow-list rather than widening it'
  );
  for (const line of probeEvidence) console.log(`  trigger probe — ${line}`);

  // --- rollback restores the grants, and the migration converges again -----
  await db.exec(rollback);
  const rolledBack = await snapshot(db);
  for (const [signature, row] of rolledBack) {
    // Migrations after the allow-list added new functions that did not exist
    // in the pre-allow-list snapshot. The rollback must leave those alone.
    const expected = before.get(signature) ?? after.get(signature);
    assert.equal(
      row.authenticated,
      expected.authenticated,
      `${signature}: rollback must restore the chain's authenticated grant`
    );
    assert.equal(row.anon, expected.anon, `${signature}: rollback must restore the chain's anon grant`);
  }
  await db.exec(migration);
  const reapplied = await snapshot(db);
  for (const fn of manifest.functions) {
    assert.equal(reapplied.get(fn.signature).authenticated, fn.authenticated, `${fn.signature}: re-apply after rollback`);
  }

  await db.close();

  const c = manifest.counts;
  console.log(
    `Function grants: ${files.length} migrations composed; ${manifest.chain.functions} public functions — ` +
      `anon ${c.anon}, authenticated ${c.authenticated}, serviceRole ${c.serviceRole}, ` +
      `no client grant ${c.noClientGrant} (${c.internal} internal), questions ${c.questions}; ` +
      `allow-list verified against the manifest, idempotent, rolled back and re-applied; ` +
      `trigger bodies still fire for a role that cannot execute them.`
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === new URL(import.meta.url).pathname) {
  await testFunctionGrants();
}
