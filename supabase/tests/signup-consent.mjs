// Disposable PGlite regression for 20261129_signup_consent_enforce.sql.
// It proves the auth trigger rejects either missing/false consent flag and that
// a valid signup records both timestamps plus the accepted policy version.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const db = new PGlite();
const exec = (sql) => db.exec(sql);
const query = (sql, params = []) => db.query(sql, params);
const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

try {
  await exec(`
    create schema auth;
    create schema phase1_private;

    create table auth.users(
      id uuid primary key,
      email text not null,
      raw_user_meta_data jsonb
    );

    create table public.profiles(
      id uuid primary key,
      full_name text not null,
      role text not null,
      status text not null,
      matric_no text,
      staff_id text,
      department text,
      level text,
      email text,
      phone text
    );

    create table public.account_recovery(
      user_id uuid primary key,
      email text not null
    );

    create table public.public_lookups(
      hash_id text not null,
      lookup_type text not null,
      auth_email text not null,
      owner_id uuid not null,
      unique(hash_id, lookup_type)
    );

    create table phase1_private.signup_consent(
      user_id uuid primary key,
      age_confirmed_at timestamptz not null,
      terms_accepted_at timestamptz not null,
      policy_version text not null
    );

    create function public.norm_phone(value text) returns text
      language sql immutable set search_path = '' as $$
        select regexp_replace(coalesce(value, ''), '[^0-9]+', '', 'g')
      $$;
    create function public.norm_hash(value text) returns text
      language sql immutable set search_path = '' as $$
        select md5(lower(btrim(coalesce(value, ''))))
      $$;
    create function public.graduation_class_year() returns int
      language sql stable set search_path = '' as $$ select 2026 $$;

    create function public.handle_new_user() returns trigger
      language plpgsql as $$ begin return new; end $$;
    create trigger on_auth_user_created
      after insert on auth.users
      for each row execute function public.handle_new_user();
  `);

  await exec(
    readFileSync(
      new URL('../migrations/20261129_signup_consent_enforce.sql', import.meta.url),
      'utf8',
    ),
  );

  const base = {
    full_name: 'Amina Bello',
    requested_role: 'student',
    matric_no: 'UG21/CS/1001',
    department: 'Computer Science',
    level: '300',
    recovery_email: 'amina@example.com',
    policy_version: '2026-11-22',
  };
  const insertUser = (n, metadata) =>
    query(
      'insert into auth.users(id, email, raw_user_meta_data) values($1, $2, $3::jsonb)',
      [id(n), `student-${n}@auth.invalid`, JSON.stringify(metadata)],
    );

  await assert.rejects(
    insertUser(1, { ...base, terms_accepted: true }),
    /Age confirmation \(18\+\) is required/,
  );
  await assert.rejects(
    insertUser(2, { ...base, age_confirmed: false, terms_accepted: true }),
    /Age confirmation \(18\+\) is required/,
  );
  await assert.rejects(
    insertUser(3, { ...base, age_confirmed: true }),
    /Accepting the Terms of Use and Privacy Policy is required/,
  );
  await assert.rejects(
    insertUser(4, { ...base, age_confirmed: true, terms_accepted: false }),
    /Accepting the Terms of Use and Privacy Policy is required/,
  );

  assert.equal((await query('select count(*)::int as n from public.profiles')).rows[0].n, 0);
  assert.equal(
    (await query('select count(*)::int as n from phase1_private.signup_consent')).rows[0].n,
    0,
  );

  await insertUser(5, { ...base, age_confirmed: true, terms_accepted: true });
  const consent = (
    await query(
      `select age_confirmed_at is not null as age_recorded,
              terms_accepted_at is not null as terms_recorded,
              policy_version
         from phase1_private.signup_consent
        where user_id = $1`,
      [id(5)],
    )
  ).rows[0];
  assert.deepEqual(consent, {
    age_recorded: true,
    terms_recorded: true,
    policy_version: '2026-11-22',
  });

  // Consent enforcement must not regress the newer alumni path: the role is
  // promoted only after the configured graduation class has been validated.
  await insertUser(6, {
    ...base,
    requested_role: 'alumni',
    is_graduate: true,
    graduation_class_year: 2026,
    age_confirmed: true,
    terms_accepted: true,
  });
  assert.deepEqual(
    (
      await query(
        `select p.role, p.level, c.policy_version
           from public.profiles p
           join phase1_private.signup_consent c on c.user_id = p.id
          where p.id = $1`,
        [id(6)],
      )
    ).rows[0],
    { role: 'alumni', level: 'Class of 2026', policy_version: '2026-11-22' },
  );
  assert.equal((await query('select count(*)::int as n from public.profiles')).rows[0].n, 2);

  console.log('signup consent enforcement regression: ok');
} finally {
  await db.close();
}
