// Isolated PGlite check of migration 20261129 (admin access without TOTP).
// Synthetic schema and JWT claims only; does not contact Supabase, GoTrue or the UI.
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const db = new PGlite();
const sql = (s) => db.exec(s);
const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const admin = id(1), student = id(2), suspendedAdmin = id(3);

try {
  await sql(`create role authenticated; create role anon; create schema auth;
    create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),'')::jsonb,'{}'::jsonb)$$;
    create function auth.uid() returns uuid language sql stable as $$select (auth.jwt()->>'sub')::uuid$$;
    create table public.profiles(id uuid primary key, role text not null, status text not null, expires_at timestamptz);
    insert into public.profiles values('${admin}','admin','approved',null),('${student}','student','approved',null),('${suspendedAdmin}','admin','suspended',null);
    -- Stand-in for the live-session + approved-profile check (session claim plus profile status/expiry).
    create function public.is_approved() returns boolean language sql stable as $$
      select coalesce((auth.jwt()->>'approved')::boolean,false) and exists(select from public.profiles where id=auth.uid() and status='approved' and (expires_at is null or expires_at>now())) $$;
    grant usage on schema public to authenticated, anon;
    grant execute on all functions in schema public to authenticated, anon;`);

  // Before the migration: the 20261119 definition still demands AAL2 + TOTP.
  await sql(`create function public.is_admin() returns boolean language sql stable security definer set search_path='' as $$
    select public.is_approved() and coalesce(auth.jwt()->>'aal','')='aal2'
    and exists(select from jsonb_array_elements(auth.jwt()->'amr') m where m->>'method' in ('totp','mfa/totp'))
    and exists(select from public.profiles where id=auth.uid() and role='admin')
  $$;`);

  const act = (who, claims = {}) =>
    sql(`reset role; set role authenticated; set request.jwt.claims='${JSON.stringify({ sub: who, approved: true, aal: 'aal1', amr: [{ method: 'password' }], ...claims })}'`);
  const check = async () => (await db.query('select public.is_admin() as ok')).rows[0].ok;

  await act(admin);
  assert.equal(await check(), false, 'before migration: AAL1 admin is denied (baseline)');

  const migration = readFileSync(new URL('../migrations/20261129_admin_without_mfa.sql', import.meta.url), 'utf8');
  await sql('reset role');
  await sql(migration);

  // Admin signed in with password only (AAL1, no TOTP) is allowed.
  await act(admin);
  assert.equal(await check(), true, 'approved admin without TOTP');

  // Admin whose session is not approved (e.g. suspended profile) is denied.
  await act(suspendedAdmin);
  assert.equal(await check(), false, 'suspended admin denied');

  // Approved admin without an approved session claim is denied.
  await act(admin, { approved: false });
  assert.equal(await check(), false, 'unapproved session denied');

  // Non-admin is denied even with a TOTP-looking session.
  await act(student, { aal: 'aal2', amr: [{ method: 'totp' }] });
  assert.equal(await check(), false, 'student denied');

  await sql('reset role');
  console.log('PASS admin access without TOTP: approved admin allowed at AAL1; suspended, unapproved and non-admin denied.');
} finally {
  await db.close?.();
}
