import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

test('feed cannot select author identity and direct writes cannot choose or change it', async () => {
  const db = new PGlite();
  try {
    await db.exec(`
      create role anon; create role authenticated; create role service_role;
      create schema auth; create schema phase1_private;
      create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid',true),'')::uuid $$;
      grant usage on schema auth to authenticated;
      create function public.is_admin() returns boolean language sql stable as $$ select current_setting('test.admin',true) = 'yes' $$;
      create function public.confession_author(uuid) returns uuid language sql as $$ select null::uuid $$;
      create table public.confessions (
        id uuid primary key, content text not null, status text, author_id uuid, created_at timestamptz,
        post_as text, author_name text, expires_at timestamptz, media_url text, media_type text,
        upvotes uuid[], author_department text, poll_question text, poll_options jsonb,
        poll_ends_at timestamptz, audience text default 'everyone'
      );
      create table phase1_private.confession_reports(id uuid,post_id uuid,reason text,details text,status text,created_at timestamptz);
      grant select, insert, update on public.confessions to authenticated;
    `);
    await db.exec(await readFile(new URL('../supabase/migrations/20261271_confession_identity_guard.sql', import.meta.url), 'utf8'));
    await db.exec(`create trigger guard_update before update on public.confessions for each row execute function public.guard_confession_update();
      set role authenticated; set test.uid = '00000000-0000-0000-0000-000000000001'; set test.admin = 'no';`);
    await db.exec("insert into public.confessions(id,content,status) values ('00000000-0000-0000-0000-000000000002','hello','approved')");
    assert.equal((await db.query('select id,content,status from public.confessions')).rows.length, 1);
    await assert.rejects(db.query('select author_id from public.confessions'), /permission denied/i);
    await assert.rejects(db.query("insert into public.confessions(id,content,author_id) values ('00000000-0000-0000-0000-000000000003','x','00000000-0000-0000-0000-000000000004')"), /permission denied/i);
    for (const field of ['author_id','upvotes','media_url','media_type','audience']) {
      await assert.rejects(db.query(`update public.confessions set ${field} = ${field}`), /permission denied/i);
    }
    await assert.rejects(db.query("update public.confessions set content = 'changed'"), /moderator authority/i);
    await db.exec("set test.admin = 'yes'; update public.confessions set content = 'reviewed'");
    const result = await db.query('select * from public.list_confession_reports()');
    assert.equal(result.fields.some((column) => column.name === 'post_author'), false);
    await db.exec('reset role');
    const { rows } = await db.query('select author_id from public.confessions');
    assert.equal(rows[0].author_id, '00000000-0000-0000-0000-000000000001');
  } finally { await db.close(); }
});
