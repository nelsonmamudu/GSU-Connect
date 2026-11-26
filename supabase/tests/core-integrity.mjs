// Disposable PGlite regression fixture for the 20261214 integrity migration.
// It exercises trigger/RLS behavior without touching a live Supabase project.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const db = new PGlite();
const exec = (sql) => db.exec(sql);
const query = (sql, params = []) => db.query(sql, params);
const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const student = id(1);
const reviewer = id(2);
const founder = id(3);
const other = id(4);
const chat = id(20);
const poll = id(21);
const message = id(22);
const confession = id(23);

try {
  await exec(`
    create role anon;
    create role authenticated;
    create schema auth;
    create schema phase1_private;
    grant usage on schema auth to authenticated, anon;
    create function auth.uid() returns uuid language sql stable as $$
      select (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')::uuid
    $$;
    create table public.profiles(id uuid primary key, status text not null, role text not null);
    insert into public.profiles values
      ('${student}','approved','student'),
      ('${reviewer}','approved','dept_admin'),
      ('${founder}','approved','founder'),
      ('${other}','approved','student');
    create function public.is_approved() returns boolean language sql stable security definer set search_path='' as $$
      select exists(select 1 from public.profiles where id=auth.uid() and status='approved')
    $$;
    create function public.is_founder() returns boolean language sql stable security definer set search_path='' as $$
      select public.is_approved() and exists(select 1 from public.profiles where id=auth.uid() and role='founder')
    $$;
    create function public.is_admin() returns boolean language sql stable security definer set search_path='' as $$
      select public.is_approved() and exists(select 1 from public.profiles where id=auth.uid() and role in ('founder','dept_admin'))
    $$;
    create function public.can_review_scoped_item(text,text,text,text) returns boolean language sql stable security definer set search_path='' as $$
      select exists(select 1 from public.profiles where id=auth.uid() and status='approved' and role in ('founder','dept_admin'))
    $$;
    create function public.can_access_chat(uuid) returns boolean language sql stable as $$ select public.is_approved() $$;

    create table public.resources(
      id uuid primary key, uploaded_by uuid, approval_status text not null default 'pending',
      scope_tier text not null default 'department', target_faculty text,
      target_department text, target_level text
    );
    create function public.apply_scoped_approval() returns trigger language plpgsql set search_path='' as $$
    begin
      if tg_op='INSERT' then
        new.approval_status := case when public.can_review_scoped_item(new.scope_tier,new.target_faculty,new.target_department,new.target_level)
          then 'approved' else 'pending' end;
      end if;
      return new;
    end $$;
    create trigger zz_scoped_approval before insert or update on public.resources
      for each row execute function public.apply_scoped_approval();
    grant select,insert,update on public.resources to authenticated;

    create table public.polls(
      id uuid primary key, chat_id uuid not null, message_id uuid, question text not null,
      options jsonb not null default '[]', votes jsonb not null default '{}',
      created_by uuid, created_at timestamptz default now()
    );
    alter table public.polls enable row level security;
    create policy "polls fixture read" on public.polls for select to authenticated using (true);
    grant select,insert,update,delete on public.polls to authenticated;

    create table public.messages(
      id uuid primary key, chat_id uuid not null, sender_id uuid not null,
      content text not null, created_at timestamptz default now(), media_url text,
      media_type text, file_name text, is_view_once boolean default false,
      viewed_by uuid[] default '{}', reply_to_id uuid, starred_by uuid[] default '{}',
      reactions jsonb default '{}', is_deleted boolean default false
    );
    grant select,update on public.messages to authenticated;

    create table public.confessions(id uuid primary key, author_id uuid not null, content text, status text);
    alter table public.confessions enable row level security;
    create policy "confessions fixture read" on public.confessions for select to authenticated using (true);
    grant select,delete on public.confessions to authenticated;
    create table phase1_private.confession_author_access_log(
      id bigint generated always as identity primary key, confession_id uuid,
      reviewer_id uuid, reason text, accessed_at timestamptz default now()
    );
    revoke all on phase1_private.confession_author_access_log from public,anon,authenticated;

    create table public.announcements(id uuid primary key, author_id uuid not null, title text);
    alter table public.announcements enable row level security;
    grant select,insert on public.announcements to authenticated;
  `);

  await exec(readFileSync(new URL('../migrations/20261126102053_core_integrity_and_permissions.sql', import.meta.url), 'utf8'));

  const act = (who) => exec(`reset role; set role authenticated; set request.jwt.claims='${JSON.stringify({ sub: who })}'`);

  // A forged approved insert is normalized by the scope trigger; a later direct
  // self-approval is rejected. A real scoped reviewer may make the transition.
  await act(student);
  await query(`insert into public.resources(id,uploaded_by,approval_status,target_department)
               values($1,$2,'approved','Computer Science')`, [id(30), student]);
  assert.equal((await query('select approval_status from public.resources where id=$1', [id(30)])).rows[0].approval_status, 'pending');
  await assert.rejects(
    query("update public.resources set approval_status='approved' where id=$1", [id(30)]),
    /Only a scoped reviewer can approve this material/,
  );
  await act(reviewer);
  await query("update public.resources set approval_status='approved' where id=$1", [id(30)]);
  assert.equal((await query('select approval_status from public.resources where id=$1', [id(30)])).rows[0].approval_status, 'approved');

  // Legacy poll tallies/options cannot be changed directly. Safe metadata is
  // still editable by the author under the narrowed policy/column grant.
  await exec(`reset role; insert into public.polls(id,chat_id,question,options,votes,created_by)
    values('${poll}','${chat}','Pick one','["Yes","No"]','{}','${student}')`);
  await act(student);
  await assert.rejects(
    query("update public.polls set options='[\"Forged\"]' where id=$1", [poll]),
    /permission denied|Poll choices and votes/,
  );
  await assert.rejects(
    query("update public.polls set votes='{\"x\":1}' where id=$1", [poll]),
    /permission denied|Poll choices and votes/,
  );
  await query("update public.polls set question='Updated wording' where id=$1", [poll]);

  // Active message-envelope polls have the same direct-write guard, including
  // for an admin; a security-definer RPC remains able to write the tally.
  await exec(`reset role; insert into public.messages(id,chat_id,sender_id,content)
    values('${message}','${chat}','${student}','{"messageType":"poll","pollOptions":["Yes","No"],"pollVotes":{}}')`);
  await act(student);
  await assert.rejects(
    query(`update public.messages set content='{"messageType":"poll","pollOptions":["Yes","No"],"pollVotes":{"${student}":0}}' where id=$1`, [message]),
    /vote_on_poll/,
  );
  await exec(`reset role;
    create function public.fixture_vote(uuid) returns void language sql security definer set search_path='' as $$
      update public.messages set content='{"messageType":"poll","pollOptions":["Yes","No"],"pollVotes":{"${student}":0}}' where id=$1
    $$;
    grant execute on function public.fixture_vote(uuid) to authenticated;`);
  await act(student);
  await query('select public.fixture_vote($1)', [message]);
  assert.match((await query('select content from public.messages where id=$1', [message])).rows[0].content, /pollVotes/);

  // Faculty/department admins cannot disclose identity; the founder can and an
  // audit row is written before the id is returned.
  await exec(`reset role; insert into public.confessions values('${confession}','${student}','hello','approved')`);
  await act(reviewer);
  await assert.rejects(
    query("select public.reveal_confession_author($1,'credible_threat')", [confession]),
    /Founder authorization required/,
  );
  await act(founder);
  assert.equal(
    (await query("select public.reveal_confession_author($1,'credible_threat') as author", [confession])).rows[0].author,
    student,
  );
  await exec('reset role');
  assert.equal((await query('select count(*)::int as n from phase1_private.confession_author_access_log')).rows[0].n, 1);

  // Post authors can delete their own row, while a different student gets the
  // normal RLS zero-row result that the client now treats as an error.
  await act(other);
  assert.equal((await query('delete from public.confessions where id=$1 returning id', [confession])).rows.length, 0);
  await act(student);
  assert.equal((await query('delete from public.confessions where id=$1 returning id', [confession])).rows.length, 1);

  // Notice insertion is restricted to actual composer roles.
  await act(other);
  await assert.rejects(
    query('insert into public.announcements values($1,$2,$3)', [id(40), other, 'No']),
    /row-level security policy/,
  );
  await act(reviewer);
  await query('insert into public.announcements values($1,$2,$3)', [id(41), reviewer, 'Allowed']);

  console.log('PASS core integrity fixture: material approval, poll writes, founder disclosure, author delete and notice roles.');
} finally {
  await db.close();
}
