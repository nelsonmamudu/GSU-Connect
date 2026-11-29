// Isolated PostgreSQL engine. Verifies that 20261210_realtime_publication.sql
// publishes exactly the tables the client subscribes to and no others, that it
// is idempotent, and that it fails closed when Realtime is off.
//
// Does not contact Supabase and does not exercise the Realtime service itself:
// publication membership and replica identity are database state, which is what
// this checks against a fixture whose baseline mirrors production's publication.
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const migration = readFileSync(
  new URL('../migrations/20261210_realtime_publication.sql', import.meta.url),
  'utf8'
);
const rollback = readFileSync(
  new URL('../rollbacks/20261210_realtime_publication_down.sql', import.meta.url),
  'utf8'
);

// Production baseline, read from pg_publication_tables on 2026-11-23, restricted
// to the tables involved here: chat_members and confession_upvotes are already
// published; the six below are the subscription set this migration must cover.
// profiles and chats are created but deliberately unpublished (removed in
// 20261116) so that republishing them would fail the equality assertion.
const baselinePublished = ['chat_members', 'confession_upvotes'];
const expectedPublished = [
  'chat_invites',
  'chat_members',
  'confession_upvotes',
  'confessions',
  'events',
  'resources',
].sort();

async function makeDb({ withPublication = true } = {}) {
  const db = new PGlite();
  const sql = (s) => db.exec(s);
  await sql(`
    create table public.confessions(id uuid primary key);
    create table public.confession_upvotes(id uuid primary key);
    create table public.events(id uuid primary key);
    create table public.resources(id uuid primary key);
    create table public.chat_invites(id uuid primary key);
    create table public.chat_members(id uuid primary key);
    create table public.profiles(id uuid primary key);
    create table public.chats(id uuid primary key);
  `);
  if (withPublication) {
    await sql(`
      create publication supabase_realtime for table
        public.chat_members, public.confession_upvotes;
    `);
  }
  return { db, sql };
}

const published = async (db) =>
  (await db.query(
    `select tablename from pg_publication_tables
     where pubname = 'supabase_realtime' and schemaname = 'public'
     order by tablename`
  )).rows.map((r) => r.tablename);

const replident = async (db) =>
  (await db.query(
    `select c.relname, c.relreplident from pg_class c
     join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public'
       and c.relname in ('chat_members', 'chat_invites')
     order by c.relname`
  )).rows;

// 1. Fails closed instead of silently doing nothing when Realtime is not enabled.
{
  const { db, sql } = await makeDb({ withPublication: false });
  await assert.rejects(sql(migration), /supabase_realtime publication is missing/);
  console.log('ok 1 - fails closed when Realtime is not enabled');
}

// 2. Adds the missing tables. Exact equality means it also cannot resurrect
//    profiles or chats, and cannot publish anything the client does not use.
{
  const { db, sql } = await makeDb();
  assert.deepEqual(await published(db), baselinePublished);
  await sql(migration);
  assert.deepEqual(await published(db), expectedPublished);
  console.log('ok 2 - publishes exactly the six subscribed tables');
}

// 3. Idempotent: already-published tables are skipped, not an error.
{
  const { db, sql } = await makeDb();
  await sql(migration);
  await sql(migration);
  assert.deepEqual(await published(db), expectedPublished);
  console.log('ok 3 - re-running is a no-op');
}

// 4. Replica identity is set on the tables whose DELETE events matter.
{
  const { db, sql } = await makeDb();
  await sql(migration);
  assert.deepEqual(await replident(db), [
    { relname: 'chat_invites', relreplident: 'f' },
    { relname: 'chat_members', relreplident: 'f' },
  ]);
  console.log('ok 4 - replica identity full on chat_members and chat_invites');
}

// 5. The rollback returns the publication and replica identity to baseline.
{
  const { db, sql } = await makeDb();
  await sql(migration);
  await sql(rollback);
  // chat_invites is in the rollback's removal list; confession_upvotes is
  // published in the baseline and the rollback does not touch it.
  assert.deepEqual(await published(db), ['chat_members', 'confession_upvotes']);
  const ids = await replident(db);
  assert.deepEqual(
    ids.map((r) => r.relreplident),
    ['d', 'd'],
    'replica identity should be back to default'
  );
  console.log('ok 5 - rollback restores the previous publication and replica identity');
}

console.log('\nall realtime publication checks passed');
