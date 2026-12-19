import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

test('anonymous settings access is limited to approved keys', async () => {
  const db = new PGlite();
  try {
    await db.exec(`create role anon; create role authenticated;
      create table public.app_settings(key text primary key,value text);
      alter table public.app_settings enable row level security;
      grant select on public.app_settings to anon,authenticated;
      create policy "Everyone can read app settings" on public.app_settings for select to anon,authenticated using(true);
      create table public.support_requests(id int);
      grant insert,update,delete on public.support_requests to anon,authenticated;
      insert into public.app_settings values ('allowed_email_domain','example.invalid'),('policy_version','test'),('synthetic_internal_key','secret');`);
    await db.exec(await readFile(new URL('../supabase/migrations/20261275_public_settings_and_support.sql', import.meta.url), 'utf8'));
    await db.exec('set role anon');
    assert.deepEqual((await db.query('select key from public.app_settings order by key')).rows.map(r => r.key), ['allowed_email_domain','policy_version']);
    assert.deepEqual((await db.query('select key from public.public_app_settings order by key')).rows.map(r => r.key), ['allowed_email_domain','policy_version']);
    await assert.rejects(db.exec('insert into public.support_requests values (1)'), /permission denied/i);
  } finally { await db.close(); }
});
