import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

test('follow-up removes blanket policies and restricts media metadata to its owner', async () => {
  const db = new PGlite();
  try {
    await db.exec(`
      create role authenticated;
      create schema auth;
      create function auth.uid() returns uuid language sql stable
        as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
      create schema storage;
      create function public.is_admin() returns boolean language sql stable as $$ select false $$;
      create function public.is_approved() returns boolean language sql stable as $$ select true $$;
      create table storage.objects (id int, bucket_id text);
      create policy "Public read resources" on storage.objects for select using (true);
      create table public.announcements (id int);
      create table public.confessions (id int);
      create table public.statuses (id int, user_id uuid);
      create table public.message_reports (id int);
      create policy workspace_gate on public.announcements for all to authenticated using (true);
      create policy workspace_gate on public.confessions for all to authenticated using (true);
      create policy workspace_gate on public.statuses for all to authenticated using (true);
      create policy workspace_gate on public.message_reports for all to authenticated using (true);
      create table public.media_assets (owner uuid not null);
      alter table public.media_assets enable row level security;
      grant select on public.media_assets to authenticated;
      create policy media_assets_read on public.media_assets for select to authenticated using (true);
      insert into public.media_assets values
        ('00000000-0000-0000-0000-000000000001'),
        ('00000000-0000-0000-0000-000000000002');
    `);
    await db.exec(await readFile(new URL('../supabase/migrations/20261270_security_access_followup.sql', import.meta.url), 'utf8'));
    const remaining = await db.query(`select policyname from pg_policies where policyname in ('workspace_gate', 'Public read resources')`);
    assert.equal(remaining.rows.length, 0);
    await db.exec(`set role authenticated; set test.uid = '00000000-0000-0000-0000-000000000001'`);
    const rows = await db.query('select owner from public.media_assets');
    assert.deepEqual(rows.rows, [{ owner: '00000000-0000-0000-0000-000000000001' }]);
    await db.exec("set test.uid = ''");
    assert.equal((await db.query('select owner from public.media_assets')).rows.length, 0);
  } finally {
    await db.close();
  }
});
