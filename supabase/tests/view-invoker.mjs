// Isolated PostgreSQL engine. Covers 20261212_view_security_invoker.sql and
// records, as executable evidence, why the two owner-rights views are NOT
// switched to security_invoker in this step.
//
// A view owned by a superuser runs with the owner's rights, so RLS on the base
// tables does not apply to the caller. public_profiles and entry_review_queue
// depend on exactly that. The tests turn the flag on in a scratch database and
// show what breaks, so the decision rests on measurements rather than a comment.
//
// The helper functions are SECURITY DEFINER, matching production (prosecdef was
// verified true in the live catalog for can_review, staff_review_method and
// staff_review_detail).
//
// Does not contact Supabase. Synthetic profiles and JWT claims, not Auth.
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const migration = readFileSync(
  new URL('../migrations/20261212_view_security_invoker.sql', import.meta.url),
  'utf8'
);
const rollback = readFileSync(
  new URL('../rollbacks/20261212_view_security_invoker_down.sql', import.meta.url),
  'utf8'
);

const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const me = id(10);
const other = id(20);
const applicant = id(30);
const rep = id(40);
const admin = id(50);

async function fixture() {
  const db = new PGlite();
  const sql = (s) => db.exec(s);

  await sql(`
    create role authenticated;
    create role anon;
    create schema auth;
    create schema phase1_private;

    create table public.profiles(
      id uuid primary key, full_name text, role text, status text,
      matric_no text, staff_id text, department text, level text,
      photo_url text, avatar_id text, last_seen timestamptz,
      study_courses text[], study_bio text, is_alumni boolean, is_exempt boolean,
      verify_deadline timestamptz, alumni_verified_at timestamptz,
      expires_at timestamptz, created_at timestamptz, last_reminder_at timestamptz,
      email text, phone text, blocked_users uuid[], rejection_reason text
    );
    create table phase1_private.entry_referrals(applicant uuid, rep uuid, dept text);
    create table public.confessions(id uuid primary key, status text, author_id uuid);
    create table public.confession_upvotes(confession_id uuid, user_id uuid);

    create function auth.uid() returns uuid language sql stable
      as $$select nullif(current_setting('request.jwt.claims', true)::jsonb->>'sub', '')::uuid$$;

    create function public.is_approved() returns boolean language sql stable security definer
      as $$select exists(select from public.profiles where id = auth.uid() and status='approved')$$;
    create function public.is_admin() returns boolean language sql stable security definer
      as $$select exists(select from public.profiles where id = auth.uid() and role='admin')$$;
    create function public.can_review(target uuid) returns boolean language sql stable
      security definer set search_path to 'public'
      as $$select exists(
        select from public.profiles p join public.profiles reviewer on reviewer.id = auth.uid()
        where p.id = target and p.status = 'pending'
          and reviewer.role = 'class_rep' and reviewer.department = p.department
      )$$;
    create function public.staff_review_method(u uuid) returns text language sql stable
      security definer set search_path to 'public'
      as $$select case when exists(select from public.profiles p where p.id=u) then 'vouch' end$$;
    create function public.staff_review_detail(u uuid) returns text language sql stable
      security definer set search_path to 'public'
      as $$select case when exists(select from public.profiles p where p.id=u) then 'detail' end$$;

    insert into public.profiles(id, full_name, role, status, matric_no, department, level, email, phone)
    values
      ('${me}', 'Me Student', 'student', 'approved', 'UG/1', 'CS', '200', 'me@example.test', '0801'),
      ('${other}', 'Other Student', 'student', 'approved', 'UG/2', 'CS', '200', 'other@example.test', '0802'),
      ('${applicant}', 'Applicant', 'student', 'pending', 'UG/3', 'CS', '200', 'app@example.test', '0803'),
      ('${rep}', 'Class Rep', 'class_rep', 'approved', 'UG/4', 'CS', '200', 'rep@example.test', '0804'),
      ('${admin}', 'Admin', 'admin', 'approved', 'UG/5', 'CS', '200', 'admin@example.test', '0805');
    insert into phase1_private.entry_referrals values ('${applicant}', '${rep}', 'CS');
  `);

  // Live definitions, captured from the catalog before the change.
  await sql(`
    create view public.public_profiles with (security_barrier = true) as
    select id, full_name, role, status,
      case when id = auth.uid() or can_review(id) or is_admin() then matric_no end as matric_no,
      case when id = auth.uid() or can_review(id) or is_admin() then staff_id end as staff_id,
      department, level, photo_url, avatar_id, last_seen, study_courses, study_bio,
      is_alumni, is_exempt, verify_deadline, alumni_verified_at, expires_at, created_at,
      email, phone, blocked_users
    from public.profiles p
    where id = auth.uid() or can_review(id) or (is_approved() and status = 'approved')
       or (is_admin() and status in ('rejected','suspended'));

    create view public.entry_review_queue with (security_barrier = true) as
    select p.*,
      exists (
        select from phase1_private.entry_referrals r
        join public.profiles rep on rep.id = r.rep
        where r.applicant = p.id and r.dept = p.department
          and rep.role = 'class_rep' and rep.status = 'approved'
          and rep.department = r.dept
          and (rep.expires_at is null or rep.expires_at > now())
      ) as invited,
      public.staff_review_method(p.id) as proof_method,
      public.staff_review_detail(p.id) as proof_detail,
      (select pr.last_reminder_at from public.profiles pr where pr.id = p.id) as last_reminder_at
    from public.public_profiles p
    where p.status = 'pending' and public.can_review(p.id)
      and public.staff_review_method(p.id) is not null;

    create view public.confession_upvote_counts with (security_invoker = true) as
    select u.confession_id, count(*) as upvote_count
    from public.confession_upvotes u
    join public.confessions c on c.id = u.confession_id and c.status = 'approved'
    group by u.confession_id;

    grant usage on schema public, auth to authenticated;
    grant select on public.public_profiles, public.entry_review_queue,
      public.confession_upvote_counts to authenticated;

    alter table public.profiles enable row level security;
    create policy self_read on public.profiles for select
      using (id = auth.uid() or public.is_admin());
    grant select on public.profiles to authenticated;
  `);

  const reset = () => sql("reset role; set request.jwt.claims = ''");
  return { db, sql, reset };
}

const asUser = (sql, uid) =>
  sql(`set role authenticated; set request.jwt.claims = '${JSON.stringify({ sub: uid })}'`);
const query = async (db, q) => (await db.query(q)).rows;
const options = (db, view) =>
  db.query(`select reloptions::text as o from pg_class where relname=$1`, [view])
    .then((r) => String(r.rows[0].o || ''));
const viewColumns = (db, view) =>
  db.query(
    `select column_name from information_schema.columns
     where table_schema='public' and table_name=$1 order by ordinal_position`,
    [view]
  ).then((r) => r.rows.map((x) => x.column_name));

// 1. Baseline: directory and queue work through owner rights, and the live view
//    really does expose the three columns this step removes.
{
  const { db, sql } = await fixture();
  const cols = await viewColumns(db, 'public_profiles');
  for (const c of ['email', 'phone', 'blocked_users']) {
    assert.ok(cols.includes(c), `fixture should expose ${c} before the migration`);
  }
  await asUser(sql, me);
  const directory = await query(db, 'select id, matric_no, email from public.public_profiles order by id');
  assert.equal(directory.length, 4, 'approved directory excludes only the pending applicant');
  assert.equal(directory.find((r) => r.id === me).matric_no, 'UG/1');

  await sql(`reset role; set role authenticated; set request.jwt.claims = '{"sub":"${rep}"}'`);
  assert.equal((await query(db, 'select * from public.entry_review_queue')).length, 1);
  console.log('ok 1 - baseline: directory, queue, and the three exposed columns');
  await db.close();
}

// 2. The shipped change: email, phone and blocked_users are gone from the view,
//    and the mask plus WHERE clause are unchanged.
{
  const { db, sql, reset } = await fixture();
  await reset();
  await sql(migration);
  const cols = await viewColumns(db, 'public_profiles');
  for (const c of ['email', 'phone', 'blocked_users']) {
    assert.ok(!cols.includes(c), `${c} must no longer be readable through the view`);
  }
  for (const c of ['id', 'full_name', 'matric_no', 'staff_id', 'department', 'created_at']) {
    assert.ok(cols.includes(c), `${c} must survive`);
  }

  await asUser(sql, me);
  const directory = await query(db, 'select id, matric_no from public.public_profiles order by id');
  assert.equal(directory.length, 4, 'narrowing columns must not change visibility');
  assert.equal(directory.find((r) => r.id === me).matric_no, 'UG/1', 'own matric visible');
  assert.ok(
    directory.filter((r) => r.id !== me).every((r) => r.matric_no === null),
    'matric_no still masked for others'
  );
  console.log('ok 2 - view narrowed; mask and visibility unchanged');
  await db.close();
}

// 3. Dropping the columns from the view does not remove anyone's own data: the
//    table path under RLS still returns it.
{
  const { db, sql, reset } = await fixture();
  await reset();
  await sql(migration);
  await asUser(sql, me);
  const own = await query(db, 'select email, phone from public.profiles where id = auth.uid()');
  assert.deepEqual(own, [{ email: 'me@example.test', phone: '0801' }]);
  const others = await query(db, 'select id from public.profiles');
  assert.equal(others.length, 1, 'the raw table still shows only your own row');
  console.log('ok 3 - own email/phone still readable from the table under RLS');
  await db.close();
}

// 4. Evidence for the decision not to switch: public_profiles empties.
{
  const { db, sql, reset } = await fixture();
  await reset();
  await sql('alter view public.public_profiles set (security_invoker = true)');
  await asUser(sql, me);
  const directory = await query(db, 'select id from public.public_profiles');
  assert.equal(directory.length, 1, 'security_invoker collapses the directory to yourself');
  assert.equal(directory[0].id, me);
  console.log('ok 4 - public_profiles + security_invoker: directory 4 rows -> 1');
  await db.close();
}

// 5. Evidence for the decision not to switch: the review queue errors.
{
  const { db, sql, reset } = await fixture();
  await reset();
  await sql('alter view public.entry_review_queue set (security_invoker = true)');
  await asUser(sql, rep);
  await assert.rejects(
    db.query('select * from public.entry_review_queue'),
    (e) => /permission denied/i.test(e.message),
    'the reviewer loses the queue once the caller must read entry_referrals'
  );
  console.log('ok 5 - entry_review_queue + security_invoker: permission denied on entry_referrals');
  await db.close();
}

// 6. anon holds nothing on the three views; the guard fails loudly on drift.
{
  const { db, sql, reset } = await fixture();
  await reset();
  await sql(migration);
  const anonGrants = (await query(
    db,
    `select count(*)::int as n from information_schema.role_table_grants
     where grantee = 'anon' and table_name in
       ('public_profiles','entry_review_queue','confession_upvote_counts')`
  ))[0].n;
  assert.equal(anonGrants, 0, 'anon must hold nothing on these views');

  // Simulate drift - anon granted by hand - and confirm the migration repairs it
  // rather than assuming a clean baseline.
  const { db: db2, sql: sql2, reset: reset2 } = await fixture();
  await reset2();
  await sql2('grant select on public.public_profiles to anon');
  const drifted = (await db2.query(
    `select count(*)::int as n from information_schema.role_table_grants
     where grantee='anon' and table_name='public_profiles'`
  )).rows[0].n;
  assert.equal(drifted, 1, 'fixture should have the drift in place');

  await sql2(migration);
  const after = (await db2.query(
    `select count(*)::int as n from information_schema.role_table_grants
     where grantee='anon' and table_name='public_profiles'`
  )).rows[0].n;
  assert.equal(after, 0, 'the migration must remove anon access, not assume it is absent');
  console.log('ok 6 - anon access is revoked even when a grant had drifted in');
  await db.close();
}

// 7. The two untouched views keep their options, and the rollback restores the
//    removed columns.
{
  const { db, sql, reset } = await fixture();
  await reset();
  await sql(migration);
  assert.ok(!/security_invoker/.test(await options(db, 'public_profiles')));
  assert.ok(!/security_invoker/.test(await options(db, 'entry_review_queue')));
  assert.match(await options(db, 'public_profiles'), /security_barrier=true/);

  await sql(rollback);
  const cols = await viewColumns(db, 'public_profiles');
  for (const c of ['email', 'phone', 'blocked_users']) {
    assert.ok(cols.includes(c), `rollback must restore ${c}`);
  }
  console.log('ok 7 - untouched views keep their options; rollback restores the columns');
  await db.close();
}

console.log('\nall view security checks passed');
