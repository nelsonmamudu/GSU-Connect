// PGlite coverage for 20261214_verified_email_auth_identifiers.sql.
// Runs after recovery-email.mjs has created verified and unverified bindings.
// PGlite does not ship pgcrypto; the fixture provides deterministic stand-ins
// for extensions.hmac/gen_random_bytes. Production availability of the real
// pgcrypto functions is checked separately against the Supabase catalog.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

export async function testAuthIdentifiers(db) {
  const id = n => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
  const superq = s => db.exec(`reset role;${s}`);
  const val = async q => {
    await db.exec('reset role');
    const row = (await db.query(q)).rows[0];
    return row ? Object.values(row)[0] : undefined;
  };
  const rows = async q => {
    await db.exec('reset role');
    return (await db.query(q)).rows;
  };

  await superq(`
    -- Match Supabase Auth's production type so RETURN QUERY catches varchar/text
    -- mismatches in table-returning RPCs.
    alter table auth.users add column if not exists email character varying;
    update auth.users set email = case id
      when '${id(201)}' then 'ug21cs1001@gsuconnect.app'
      when '${id(202)}' then 'gsustf1042@gsuconnect.app'
      when '${id(203)}' then 'ug-unverified@gsuconnect.app'
      when '${id(211)}' then 'gmail-owner@gsuconnect.app'
      else coalesce(email, replace(id::text, '-', '') || '@gsuconnect.app')
    end;

    create table public.public_lookups (
      hash_id text primary key,
      lookup_type text not null,
      auth_email text not null,
      owner_id uuid not null
    );

    create function public.norm_hash(txt text) returns text
    language sql immutable set search_path = '' as $$
      select encode(sha256(convert_to(lower(btrim(coalesce(txt, ''))), 'UTF8')), 'hex')
    $$;

    create function phase1_private.hit_rate_limit(p_bucket text, p_subject text default null)
    returns void language plpgsql security definer set search_path = '' as $$begin return; end$$;

    create schema if not exists extensions;
    create function extensions.gen_random_bytes(n integer) returns bytea
    language sql immutable set search_path = '' as $$
      select decode(substr(repeat('a5', n), 1, n * 2), 'hex')
    $$;
    create function extensions.hmac(data bytea, key bytea, algorithm text) returns bytea
    language sql immutable set search_path = '' as $$
      select sha256(key || convert_to(algorithm, 'UTF8') || data)
    $$;

    insert into public.public_lookups(hash_id, lookup_type, auth_email, owner_id) values
      (public.norm_hash('UG21/CS/1001'), 'matric', 'ug21cs1001@gsuconnect.app', '${id(201)}'),
      (public.norm_hash('GSU/STF/1042'), 'staff_id', 'gsustf1042@gsuconnect.app', '${id(202)}'),
      (public.norm_hash('08031234567'), 'phone', 'ug21cs1001@gsuconnect.app', '${id(201)}');
  `);

  const migration = readFileSync(
    new URL('../migrations/20261214_verified_email_auth_identifiers.sql', import.meta.url),
    'utf8'
  );
  assert.match(migration, /extensions\.hmac\(/, 'migration must use keyed HMAC, not an unkeyed email digest');
  await superq(migration);

  const returnTypeFix = readFileSync(
    new URL('../migrations/20261215_password_reset_account_return_types.sql', import.meta.url),
    'utf8'
  );
  assert.match(returnTypeFix, /u\.email::text/, 'reset resolver must cast auth.users.email to its declared text result');
  await superq(returnTypeFix);

  // Matric number, staff ID, and verified recovery email resolve to Auth login.
  assert.equal(await val(`select public.resolve_login('UG21/CS/1001')`), 'ug21cs1001@gsuconnect.app');
  assert.equal(await val(`select public.resolve_login('gsu/stf/1042')`), 'gsustf1042@gsuconnect.app');
  assert.equal(await val(`select public.resolve_login(' Replacement@Example.com ')`), 'ug21cs1001@gsuconnect.app');
  // Gmail variants share the recovery_email_key before HMAC.
  assert.equal(await val(`select public.resolve_login('a.b+anything@googlemail.com')`), 'gmail-owner@gsuconnect.app');

  // Unknown/unverified email and legacy phone lookup rows do not resolve.
  assert.equal(await val(`select public.resolve_login('shared-dest@example.com')`), null);
  assert.equal(await val(`select public.resolve_login('unknown@example.com')`), null);
  assert.equal(await val(`select public.resolve_login('08031234567')`), null);
  assert.equal(await val(`select count(*)::int from public.public_lookups where lookup_type = 'phone'`), 0);
  await superq(`insert into public.public_lookups values(public.norm_hash('08039999999'),'phone','ug21cs1001@gsuconnect.app','${id(201)}')`);
  assert.equal(await val(`select count(*)::int from public.public_lookups where lookup_type = 'phone'`), 0, 'future phone lookup inserts are suppressed');

  // The private binding has a keyed digest; public_lookups never receives the
  // recovery address or either its normalized/unkeyed digest.
  const binding = (await rows(`select email, email_key, email_hmac from phase1_private.verified_recovery where user_id = '${id(201)}'`))[0];
  assert.match(binding.email_hmac, /^[a-f0-9]{64}$/);
  assert.notEqual(binding.email_hmac, binding.email);
  assert.notEqual(binding.email_hmac, binding.email_key);
  assert.notEqual(binding.email_hmac, await val(`select public.norm_hash('replacement@example.com')`));
  assert.equal(
    await val(`select count(*)::int from public.public_lookups where auth_email = 'replacement@example.com' or hash_id = public.norm_hash('replacement@example.com')`),
    0
  );

  // Password reset resolves the same three identifier types and returns only
  // the currently verified destination. Phone/unverified/unknown return no row.
  const reset = async identifier => rows(`select * from public.resolve_password_reset_account('${identifier.replaceAll("'", "''")}')`);
  assert.deepEqual(await reset('UG21/CS/1001'), [{
    auth_email: 'ug21cs1001@gsuconnect.app', owner_id: id(201), recovery_email: 'replacement@example.com'
  }]);
  assert.deepEqual(await reset('GSU/STF/1042'), [{
    auth_email: 'gsustf1042@gsuconnect.app', owner_id: id(202), recovery_email: 'one-owner@example.com'
  }]);
  assert.deepEqual(await reset('replacement@example.com'), [{
    auth_email: 'ug21cs1001@gsuconnect.app', owner_id: id(201), recovery_email: 'replacement@example.com'
  }]);
  assert.deepEqual(await reset('shared-dest@example.com'), []);
  assert.deepEqual(await reset('unknown@example.com'), []);
  assert.deepEqual(await reset('08031234567'), []);

  // Public callers can use only resolve_login. The reset resolver and HMAC helper
  // remain service-role/private boundaries.
  await db.exec('reset role;set role anon');
  assert.equal(Object.values((await db.query(`select public.resolve_login('replacement@example.com')`)).rows[0])[0], 'ug21cs1001@gsuconnect.app');
  await assert.rejects(db.query(`select * from public.resolve_password_reset_account('replacement@example.com')`), /permission denied/i);
  await assert.rejects(db.query(`select phase1_private.recovery_email_lookup_hmac('replacement@example.com')`), /permission denied/i);
  await db.exec('reset role;set role service_role');
  assert.equal((await db.query(`select count(*)::int as n from public.resolve_password_reset_account('replacement@example.com')`)).rows[0].n, 1);
  await superq('select 1');

  console.log('Auth identifiers: matric/staff/verified-email login and reset passed; unverified email, unknown email, and phone lookup denied; private keyed-HMAC and grants passed.');
}
