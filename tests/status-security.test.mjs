import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

test('status updates are owner or admin only and immutable fields stay locked', async () => {
  const db = new PGlite();
  try {
    await db.exec(`
      create role authenticated; create role anon; create schema auth;
      create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid',true),'')::uuid $$;
      grant usage on schema auth to authenticated;
      create function public.is_admin() returns boolean language sql stable as $$ select current_setting('test.admin',true)='yes' $$;
      create table public.statuses (id uuid primary key,user_id uuid,created_at timestamptz,content text,media_url text,bg_color text,expires_at timestamptz);
      alter table public.statuses enable row level security;
      grant select,update on public.statuses to authenticated;
      create policy read_status on public.statuses for select to authenticated using (true);
      create policy update_status on public.statuses for update to authenticated using (user_id=auth.uid() or public.is_admin()) with check (user_id=auth.uid() or public.is_admin());
      insert into public.statuses(id,user_id,content) values ('00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000010','one'),('00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000020','two');
    `);
    await db.exec(await readFile(new URL('../supabase/migrations/20261274_status_owner_admin_guard.sql', import.meta.url), 'utf8'));
    await db.exec(`create trigger status_guard before update on public.statuses for each row execute function public.guard_status_update();
      set role authenticated; set test.uid='00000000-0000-0000-0000-000000000010'; set test.admin='no';`);
    assert.equal((await db.query("update public.statuses set content='changed' where id='00000000-0000-0000-0000-000000000002' returning id")).rows.length, 0);
    assert.equal((await db.query("update public.statuses set content='mine' where id='00000000-0000-0000-0000-000000000001' returning id")).rows.length, 1);
    await db.exec("set test.admin='yes'");
    assert.equal((await db.query("update public.statuses set content='moderated' where id='00000000-0000-0000-0000-000000000002' returning id")).rows.length, 1);
    await assert.rejects(db.query("update public.statuses set id='00000000-0000-0000-0000-000000000099' where id='00000000-0000-0000-0000-000000000002'"), /cannot change/i);
  } finally { await db.close(); }
});
