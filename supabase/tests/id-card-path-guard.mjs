// Isolated PostgreSQL engine. Verifies 20261213_id_card_path_guard.sql.
//
// The requirement is two-sided, so both sides are tested:
//   * the legitimate flow keeps working - a pending applicant attaches the file
//     they just uploaded into their own folder, and can clear it again;
//   * values that would misdirect a reviewer's proof fetch are rejected -
//     another student's path, traversal, an object that does not exist, and an
//     approved account trying to reattach proof.
//
// It also records the baseline that motivated the change: before the migration
// a pending account can point id_card_path at another student's upload, which is
// the value public.can_review() and review_proof_path() later trust.
//
// Does not contact Supabase. Synthetic profiles, JWT claims and storage rows,
// not Auth and not the storage service.
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const migration = readFileSync(
  new URL('../migrations/20261213_id_card_path_guard.sql', import.meta.url),
  'utf8'
);
const rollback = readFileSync(
  new URL('../rollbacks/20261213_id_card_path_guard_down.sql', import.meta.url),
  'utf8'
);

const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const student = id(10);   // pending applicant
const victim = id(20);    // another student who uploaded proof
const approved = id(30);  // an already-approved account
const admin = id(40);

async function fixture() {
  const db = new PGlite();
  const sql = (s) => db.exec(s);

  await sql(`
    create role authenticated;
    create role anon;
    create schema auth;
    create schema storage;

    create table public.profiles(
      id uuid primary key,
      role text,
      status text,
      full_name text,
      id_card_path text
    );
    -- Only the columns this trigger reads; the real bucket is private.
    create table storage.objects(bucket_id text, name text);

    create function auth.uid() returns uuid language sql stable
      as $$select nullif(current_setting('request.jwt.claims', true)::jsonb->>'sub', '')::uuid$$;
    create function public.is_admin() returns boolean language sql stable security definer
      as $$select exists(select from public.profiles where id = auth.uid() and role = 'admin')$$;

    grant usage on schema public, auth, storage to authenticated, anon;
    grant select, insert, update on public.profiles to authenticated;
    grant select on storage.objects to authenticated;

    -- The row-owner policies the real table has: "profiles read"
    -- (id = auth.uid()) and "profiles update own". Both are needed - UPDATE
    -- needs SELECT visibility to find the row it is allowed to touch.
    alter table public.profiles enable row level security;
    create policy own_read on public.profiles for select
      to authenticated using (id = auth.uid());
    create policy own_update on public.profiles for update
      to authenticated using (id = auth.uid()) with check (id = auth.uid());

    insert into public.profiles(id, role, status, full_name) values
      ('${student}', 'student', 'pending', 'Pending Student'),
      ('${victim}', 'student', 'pending', 'Other Student'),
      ('${approved}', 'student', 'approved', 'Approved Student'),
      ('${admin}', 'admin', 'approved', 'Admin');
    insert into storage.objects values
      ('id-cards', '${student}/11111111-1111-4111-8111-111111111111_id.jpg'),
      ('id-cards', '${victim}/22222222-2222-4222-8222-222222222222_id.jpg');
  `);

  const reset = () => sql("reset role; set request.jwt.claims = ''");
  return { db, sql, reset };
}

const asUser = (sql, uid) =>
  sql(`set role authenticated; set request.jwt.claims = '${JSON.stringify({ sub: uid })}'`);

const setPath = (db, uid, path) =>
  db.query('update public.profiles set id_card_path = $1 where id = $2', [path, uid]);

const ownUpload = `${student}/11111111-1111-4111-8111-111111111111_id.jpg`;
const victimUpload = `${victim}/22222222-2222-4222-8222-222222222222_id.jpg`;

// 1. Baseline: before the guard, a pending account can point the column at
//    somebody else's upload. This is what the migration closes.
{
  const { db, sql, reset } = await fixture();
  await reset();
  await asUser(sql, student);
  await setPath(db, student, victimUpload);
  await reset();
  const stored = (await db.query('select id_card_path from public.profiles where id=$1', [student]))
    .rows[0].id_card_path;
  assert.equal(stored, victimUpload, 'baseline: foreign path is accepted');
  console.log('ok 1 - baseline: a foreign proof path is currently accepted');
  await db.close();
}

// 2. The legitimate flow still works: attach the file you just uploaded, then
//    clear it.
{
  const { db, sql, reset } = await fixture();
  await reset();
  await sql(migration);
  await asUser(sql, student);
  await setPath(db, student, ownUpload);
  await reset();
  assert.equal(
    (await db.query('select id_card_path from public.profiles where id=$1', [student]))
      .rows[0].id_card_path,
    ownUpload
  );

  await asUser(sql, student);
  await setPath(db, student, null);
  await reset();
  assert.equal(
    (await db.query('select id_card_path from public.profiles where id=$1', [student]))
      .rows[0].id_card_path,
    null,
    'clearing your own proof must stay allowed'
  );
  console.log('ok 2 - own upload attaches, and clearing stays allowed');
  await db.close();
}

// 3. Another student's path is rejected.
{
  const { db, sql, reset } = await fixture();
  await reset();
  await sql(migration);
  await asUser(sql, student);
  await assert.rejects(setPath(db, student, victimUpload), /own folder/);
  console.log('ok 3 - foreign folder rejected');
  await db.close();
}

// 4. Traversal and absolute paths are rejected.
{
  const { db, sql, reset } = await fixture();
  await reset();
  await sql(migration);
  await asUser(sql, student);
  for (const bad of [
    `${student}/../${victim}/22222222-2222-4222-8222-222222222222_id.jpg`,
    `/${student}/11111111-1111-4111-8111-111111111111_id.jpg`,
    `${student}//11111111-1111-4111-8111-111111111111_id.jpg`,
  ]) {
    await assert.rejects(setPath(db, student, bad), /Invalid proof path|own folder/, bad);
  }
  console.log('ok 4 - traversal, absolute and doubled separators rejected');
  await db.close();
}

// 5. A path with no stored object is rejected: you must upload first.
{
  const { db, sql, reset } = await fixture();
  await reset();
  await sql(migration);
  await asUser(sql, student);
  await assert.rejects(
    setPath(db, student, `${student}/33333333-3333-4333-8333-333333333333_never.jpg`),
    /Upload the proof file before attaching it/
  );
  console.log('ok 5 - unuploaded path rejected');
  await db.close();
}

// 6. An approved account cannot attach proof; a pending one still can.
{
  const { db, sql, reset } = await fixture();
  await reset();
  await sql(migration);
  // Give the approved account an object of its own so the only failing rule is
  // the status check.
  await sql(`insert into storage.objects values
    ('id-cards', '${approved}/44444444-4444-4444-8444-444444444444_id.jpg')`);
  await asUser(sql, approved);
  await assert.rejects(
    setPath(db, approved, `${approved}/44444444-4444-4444-8444-444444444444_id.jpg`),
    /under review/
  );
  console.log('ok 6 - approved accounts cannot attach proof');
  await db.close();
}

// 7. The admin/service path is unaffected: current_user outside
//    authenticated/anon can still set the column.
{
  const { db, sql, reset } = await fixture();
  await reset();
  await sql(migration);
  // An admin acting through the client is still 'authenticated', so this case is
  // about server-side maintenance, not an admin in the app.
  await sql(`update public.profiles set id_card_path = '${victimUpload}' where id = '${approved}'`);
  assert.equal(
    (await db.query('select id_card_path from public.profiles where id=$1', [approved]))
      .rows[0].id_card_path,
    victimUpload,
    'owner/service writes must not be blocked'
  );
  console.log('ok 7 - owner and service-role writes unaffected');
  await db.close();
}

// 8. Rollback removes both triggers and restores the previous behaviour.
{
  const { db, sql, reset } = await fixture();
  await reset();
  await sql(migration);
  await sql(rollback);
  await asUser(sql, student);
  await setPath(db, student, victimUpload);
  await reset();
  assert.equal(
    (await db.query('select id_card_path from public.profiles where id=$1', [student]))
      .rows[0].id_card_path,
    victimUpload,
    'rollback restores the unguarded behaviour'
  );
  console.log('ok 8 - rollback removes the guard');
  await db.close();
}

console.log('\nall id_card_path guard checks passed');
