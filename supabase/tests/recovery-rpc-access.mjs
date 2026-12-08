// Composed-chain coverage for the recovery/staff RPC grants.
//
// This is deliberately not a per-file test. The bug was created by one file
// (20261225_anon_execute_lockdown.sql, which granted EXECUTE to `authenticated`
// on every public function outside its six-name list) undoing another
// (20261125_verified_recovery_email.sql, which had revoked it). So the harness
// builds the chain in order — pre-fix functions, then the lockdown file, then
// 20261250_revoke_recovery_and_staff_rpcs.sql — and asserts the state the chain
// actually composes to, not what one file says in isolation.
//
// It also re-grants EXECUTE to `authenticated` at the end to simulate a future
// blanket-grant file, and proves the in-function account check still refuses a
// signed-in caller acting on someone else's id.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const alice = '00000000-0000-4000-8000-000000000401';
const bob = '00000000-0000-4000-8000-000000000402';

const RECOVERY = [
  ['public.request_recovery_email(uuid, text, text, text)', 'request_recovery_email'],
  ['public.confirm_recovery_email(uuid, text)', 'confirm_recovery_email'],
];
const STAFF = [
  ['public.issue_staff_email(uuid, text, text)', 'issue_staff_email'],
  ['public.consume_staff_email(uuid, text)', 'consume_staff_email'],
];
const ALL = [...RECOVERY, ...STAFF, ['public.has_verified_recovery(uuid)', 'has_verified_recovery']];

export async function testRecoveryRpcAccess() {
  const db = new PGlite();
  const superq = (s) => db.exec(`reset role;${s}`);
  const val = async (q) => {
    await db.exec('reset role');
    const row = (await db.query(q)).rows[0];
    return row ? Object.values(row)[0] : undefined;
  };
  const asUser = async (uid) => {
    await db.exec(`reset role;set request.jwt.claims='${JSON.stringify({ sub: uid, role: 'authenticated' })}';set role authenticated`);
  };
  const asService = async () => {
    await db.exec(`reset role;set request.jwt.claims='${JSON.stringify({ role: 'service_role' })}';set role service_role`);
  };

  await superq(`
    create role authenticated;
    create role anon;
    create role service_role;
    create schema auth;
    create schema phase1_private;

    create function auth.jwt() returns jsonb language sql stable
      as $$select current_setting('request.jwt.claims', true)::jsonb$$;
    create function auth.uid() returns uuid language sql stable
      as $$select (auth.jwt()->>'sub')::uuid$$;

    -- The two helpers request_recovery_email() needs, in their production shape.
    create function phase1_private.normalize_recovery_email(mail text) returns text
    language sql immutable set search_path = '' as $$
      select lower(btrim(coalesce(mail, '')))
    $$;
    create function phase1_private.recovery_email_key(mail text) returns text
    language plpgsql immutable set search_path = '' as $$
    declare m text := lower(btrim(coalesce(mail, ''))); at_pos int; local_part text; domain text; plus_pos int;
    begin
      at_pos := position('@' in m);
      if at_pos < 2 then return m; end if;
      local_part := substring(m from 1 for at_pos - 1);
      domain := substring(m from at_pos + 1);
      if domain in ('gmail.com', 'googlemail.com') then
        plus_pos := position('+' in local_part);
        if plus_pos > 0 then local_part := substring(local_part from 1 for plus_pos - 1); end if;
        local_part := replace(local_part, '.', '');
        if local_part = '' then return m; end if;
        return local_part || '@gmail.com';
      end if;
      return local_part || '@' || domain;
    end $$;

    create table phase1_private.verified_recovery (
      user_id uuid primary key, email text not null, email_key text not null,
      challenge_id uuid, verified_at timestamptz default now()
    );
    create table phase1_private.recovery_challenges (
      id uuid primary key default gen_random_uuid(),
      user_id uuid, email text, token_digest text,
      expires_at timestamptz, consumed_at timestamptz
    );
    create table phase1_private.recovery_mail_limits (
      user_id uuid, destination text, ip_hash text, sent_at timestamptz default now()
    );
  `);

  // --- the pre-fix chain ----------------------------------------------------
  // The two write RPCs as they exist in production before this PR: same
  // signatures, no account check. Nothing has revoked them, so EXECUTE comes
  // from PostgreSQL's default PUBLIC grant and `authenticated` inherits it.
  await superq(`
    create function public.request_recovery_email(u uuid, mail text, token_hash text, ip_hash text default ''::text)
      returns void language plpgsql security definer set search_path = '' as $$
      begin insert into phase1_private.recovery_challenges (user_id, email, token_digest, expires_at)
        values (u, mail, token_hash, now() + interval '60 minutes'); end $$;
    create function public.confirm_recovery_email(u uuid, token_hash text)
      returns jsonb language plpgsql security definer set search_path = '' as $$
      begin raise exception 'Link invalid or expired'; end $$;
    create function public.issue_staff_email(u uuid, mail text, token_hash text)
      returns void language plpgsql security definer set search_path = '' as $$ begin return; end $$;
    create function public.consume_staff_email(u uuid, token_hash text)
      returns void language plpgsql security definer set search_path = '' as $$ begin return; end $$;
    create function public.has_verified_recovery(u uuid)
      returns boolean language sql stable security definer set search_path = '' as $$
      select exists (select 1 from phase1_private.verified_recovery where user_id = u) $$;
    create function public.consume_password_reset_rate_limit(
      p_ip_hash text, p_identifier_hash text, p_window_seconds integer default 900,
      p_ip_max integer default 10, p_identifier_max integer default 3)
      returns boolean language sql security definer set search_path = '' as $$ select true $$;
  `);

  for (const [sig] of ALL) {
    assert.equal(await val(`select has_function_privilege('authenticated', '${sig}', 'execute')`), true,
      `${sig} starts out client-executable, as in production before the fix`);
  }

  // The file that caused the regression, run as written.
  await superq(readFileSync(new URL('../migrations/20261225_anon_execute_lockdown.sql', import.meta.url), 'utf8'));
  for (const [sig] of ALL) {
    assert.equal(await val(`select has_function_privilege('authenticated', '${sig}', 'execute')`), true,
      `the blanket grant re-opened ${sig}`);
    assert.equal(await val(`select has_function_privilege('anon', '${sig}', 'execute')`), false,
      `the blanket grant did not re-open ${sig} to anon`);
  }

  // --- the fix, in the same chain ------------------------------------------
  const migration = readFileSync(
    new URL('../migrations/20261250_revoke_recovery_and_staff_rpcs.sql', import.meta.url),
    'utf8'
  );
  assert.match(migration, /revoke all on function public\.request_recovery_email/,
    'the revoke has to name the function, not rely on a later loop');
  assert.match(migration, /u is distinct from auth\.uid\(\)/,
    'each function needs the account check inside it');
  await superq(migration);

  for (const [sig, name] of ALL) {
    assert.equal(await val(`select has_function_privilege('authenticated', '${sig}', 'execute')`), false,
      `authenticated must not execute ${name}`);
    assert.equal(await val(`select has_function_privilege('anon', '${sig}', 'execute')`), false,
      `anon must not execute ${name}`);
    assert.equal(await val(`select has_function_privilege('service_role', '${sig}', 'execute')`), true,
      `service_role keeps ${name}`);
  }

  // The reset ledger has the same stray-grant defect and no account argument:
  // the caller chooses the hashes it charges, so it is a lockout primitive.
  assert.equal(
    await val(`select has_function_privilege('authenticated', 'public.consume_password_reset_rate_limit(text, text, integer, integer, integer)', 'execute')`),
    false
  );
  assert.equal(
    await val(`select has_function_privilege('service_role', 'public.consume_password_reset_rate_limit(text, text, integer, integer, integer)', 'execute')`),
    true
  );

  // The grant is the only thing standing between a client and these calls, so
  // check the actual call, not just the catalogue.
  await asUser(bob);
  for (const [sig, name] of ALL) {
    const call = name === 'request_recovery_email'
      ? `select public.request_recovery_email('${alice}', 'x@example.com', '${'a'.repeat(64)}')`
      : name === 'confirm_recovery_email'
        ? `select public.confirm_recovery_email('${alice}', '${'a'.repeat(64)}')`
        : name === 'issue_staff_email'
          ? `select public.issue_staff_email('${alice}', 'x@gsu.edu.ng', '${'a'.repeat(64)}')`
          : name === 'consume_staff_email'
            ? `select public.consume_staff_email('${alice}', '${'a'.repeat(64)}')`
            : `select public.has_verified_recovery('${alice}')`;
    await assert.rejects(db.query(call), /permission denied/i, `${name} must refuse a signed-in caller`);
  }
  await asService();
  assert.equal((await db.query(`select public.has_verified_recovery('${alice}')`)).rows[0].has_verified_recovery, false);
  await superq('select 1');

  // --- defence in depth: a future blanket grant must not re-create the hole --
  await superq(`
    grant execute on function public.request_recovery_email(uuid, text, text, text) to authenticated;
    grant execute on function public.confirm_recovery_email(uuid, text) to authenticated;
    grant execute on function public.issue_staff_email(uuid, text, text) to authenticated;
    grant execute on function public.consume_staff_email(uuid, text) to authenticated;
  `);

  await asUser(bob);
  await assert.rejects(
    db.query(`select public.request_recovery_email('${alice}', 'attacker@example.com', '${'b'.repeat(64)}')`),
    /You can only change your own recovery email/
  );
  await assert.rejects(
    db.query(`select public.confirm_recovery_email('${alice}', '${'b'.repeat(64)}')`),
    /You can only change your own recovery email/
  );
  await assert.rejects(
    db.query(`select public.issue_staff_email('${alice}', 'attacker@gsu.edu.ng', '${'b'.repeat(64)}')`),
    /You can only use your own staff email/
  );
  await assert.rejects(
    db.query(`select public.consume_staff_email('${alice}', '${'b'.repeat(64)}')`),
    /You can only use your own staff email/
  );
  await superq('select 1');

  // A caller acting on their own account still gets through the guard.
  await asUser(bob);
  await db.query(
    `select public.request_recovery_email('${bob}', 'bob@example.com', '${'c'.repeat(64)}')`
  );
  await superq('select 1');
  assert.equal(
    await val(`select count(*)::int from phase1_private.recovery_challenges where user_id = '${bob}'`),
    1,
    'the self-service path still works'
  );

  // The Edge Function path — service_role, auth.uid() null — is untouched.
  await asUser(bob);
  await assert.rejects(
    db.query(`select public.confirm_recovery_email('${alice}', '${'d'.repeat(64)}')`),
    /You can only change your own recovery email/
  );
  await asService();
  await assert.rejects(
    db.query(`select public.confirm_recovery_email('${alice}', '${'d'.repeat(64)}')`),
    /Link invalid or expired/,
    'service_role passes the account check and reaches the real body'
  );
  await superq('select 1');

  await db.close();
  console.log('Recovery/staff RPC access: composed chain keeps request_recovery_email, confirm_recovery_email, issue_staff_email, consume_staff_email and has_verified_recovery service_role-only after 20261225 blanket-granted them to authenticated; the in-function account check refuses a signed-in caller using another id even if a future grant re-opens EXECUTE; service_role and the owner pass.');
}
