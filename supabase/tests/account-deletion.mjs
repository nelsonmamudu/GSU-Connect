// PGlite coverage for account deletion: 20261249_real_account_deletion.sql plus
// the corrections in 20261256_account_deletion_media_and_sentinel.sql.
//
// The harness has no production baseline, so the tables the RPC touches are
// created here in their production shape — including the pieces whose absence
// hid real bugs:
//   * messages.sender_id -> profiles ON DELETE CASCADE,
//   * profiles.assigned_reviewer_id -> auth.users with no ON DELETE action,
//   * auth.users.users_email_partial_key and public.profiles_email_key, so a
//     squatted sentinel address fails the way it fails in production,
//   * storage.protect_objects_delete, so an in-place storage.objects delete
//     aborts exactly as it does in production.
//
// Three cases: the real deletion, the deletion with the storage trigger
// present, and the deletion after someone has taken the placeholder address.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const alice = '00000000-0000-4000-8000-000000000301';
const bob = '00000000-0000-4000-8000-000000000302';
const carol = '00000000-0000-4000-8000-000000000303';
const squatter = '00000000-0000-4000-8000-000000000309';
const dave = '00000000-0000-4000-8000-00000000030a';
const SENTINEL = '00000000-0000-4000-8000-00000000dead';
const chat = '00000000-0000-4000-8000-000000000330';

const migration249 = readFileSync(
  new URL('../migrations/20261249_real_account_deletion.sql', import.meta.url),
  'utf8'
);
const migration256 = readFileSync(
  new URL('../migrations/20261256_account_deletion_media_and_sentinel.sql', import.meta.url),
  'utf8'
);

async function buildHarness({ squatSentinel = false } = {}) {
  const db = new PGlite();
  const superq = (s) => db.exec(`reset role;${s}`);
  const val = async (q) => {
    await db.exec('reset role');
    const row = (await db.query(q)).rows[0];
    return row ? Object.values(row)[0] : undefined;
  };
  const rows = async (q) => {
    await db.exec('reset role');
    return (await db.query(q)).rows;
  };

  await superq(`
    create role authenticated;
    create role anon;
    create role service_role;
    create schema auth;
    create schema storage;
    create schema phase1_private;

    create table auth.users (
      instance_id uuid,
      id uuid primary key,
      aud varchar,
      role varchar,
      email varchar,
      encrypted_password varchar,
      email_confirmed_at timestamptz,
      raw_app_meta_data jsonb,
      raw_user_meta_data jsonb,
      is_super_admin boolean,
      is_sso_user boolean default false not null,
      is_anonymous boolean default false not null,
      banned_until timestamptz,
      deleted_at timestamptz,
      created_at timestamptz default now(),
      updated_at timestamptz default now()
    );
    -- Production: CREATE UNIQUE INDEX users_email_partial_key ON auth.users
    -- USING btree (email) WHERE (is_sso_user = false). The sentinel bug is
    -- invisible without it.
    create unique index users_email_partial_key on auth.users (email) where is_sso_user = false;
    create table auth.sessions (id uuid primary key, user_id uuid);

    create function auth.jwt() returns jsonb language sql stable
      as $$select current_setting('request.jwt.claims', true)::jsonb$$;
    create function auth.uid() returns uuid language sql stable
      as $$select (auth.jwt()->>'sub')::uuid$$;

    create function public.norm_hash(txt text) returns text
    language sql immutable set search_path = '' as $$
      select encode(sha256(convert_to(lower(btrim(coalesce(txt, ''))), 'UTF8')), 'hex')
    $$;

    create table public.profiles (
      id uuid primary key references auth.users(id) on delete cascade,
      full_name text not null,
      role text not null,
      status text not null,
      matric_no text,
      staff_id text,
      department text,
      level text,
      email text not null,
      phone text,
      photo_url text,
      avatar_id text,
      id_card_path text,
      assigned_reviewer_id uuid references auth.users(id),
      is_alumni boolean default false not null,
      is_exempt boolean default false not null,
      verify_deadline timestamptz,
      alumni_verified_at timestamptz,
      grad_year integer,
      anonymized_at timestamptz,
      expires_at timestamptz,
      created_at timestamptz default now(),
      updated_at timestamptz default now()
    );
    -- Production: ADD CONSTRAINT profiles_email_key UNIQUE (email).
    alter table public.profiles add constraint profiles_email_key unique (email);

    create table public.chats (
      id uuid primary key,
      name text,
      created_by uuid references public.profiles(id),
      last_message text
    );
    create table public.chat_members (
      chat_id uuid,
      user_id uuid references public.profiles(id) on delete cascade
    );
    create table public.messages (
      id uuid primary key,
      chat_id uuid not null,
      sender_id uuid not null references public.profiles(id) on delete cascade,
      content text,
      media_url text,
      created_at timestamptz default now()
    );
    create table public.polls (
      id uuid primary key,
      chat_id uuid not null,
      question text not null,
      options jsonb default '[]'::jsonb,
      created_by uuid references public.profiles(id)
    );
    create table public.lecturer_radars (
      id uuid primary key,
      department text not null,
      course_code text not null,
      status_text text not null,
      updated_by uuid references public.profiles(id),
      expires_at timestamptz not null
    );

    create table public.public_lookups (
      hash_id text primary key,
      lookup_type text not null,
      auth_email text not null,
      owner_id uuid not null references auth.users(id) on delete cascade
    );
    create table public.account_recovery (
      user_id uuid primary key references auth.users(id) on delete cascade,
      email text not null
    );
    create table phase1_private.verified_recovery (
      user_id uuid primary key references auth.users(id) on delete cascade,
      email text not null,
      email_key text not null unique
    );
    create table phase1_private.signup_consent (
      user_id uuid primary key references auth.users(id) on delete cascade
    );
    create table public.announcements (
      id uuid primary key,
      title text not null,
      body text not null,
      author_id uuid not null,
      author_name text not null,
      decided_by uuid,
      decided_by_name text,
      decided_by_role text,
      reviewed_by uuid
    );
    create table public.confessions (
      id uuid primary key,
      content text not null,
      author_id uuid references public.profiles(id) on delete set null,
      post_as text not null default 'anonymous',
      author_name text,
      constraint confessions_anonymous_has_no_name check (post_as <> 'anonymous' or author_name is null)
    );
    create table public.entry_changes (
      user_id uuid primary key references public.profiles(id) on delete cascade,
      changed_at timestamptz default now()
    );
    create table phase1_private.app_owner (
      singleton boolean default true not null,
      account uuid not null
    );
    create table storage.objects (bucket_id text, name text);

    -- Production: storage.protect_objects_delete is BEFORE DELETE FOR EACH
    -- STATEMENT and raises unless storage.allow_delete_query is set. Only
    -- storage's own functions set it, so an in-place row delete aborts.
    create function storage.protect_delete() returns trigger
    language plpgsql as $$
    begin
      if coalesce(current_setting('storage.allow_delete_query', true), 'false') <> 'true' then
        raise exception 'Direct deletion from storage tables is not allowed. Use the Storage API instead.'
          using errcode = '42501';
      end if;
      return null;
    end $$;
    create trigger protect_objects_delete
      before delete on storage.objects
      for each statement execute function storage.protect_delete();

    -- The production signup gate: an auth user without recorded consent and a
    -- recovery address is refused. The sentinel has to satisfy it too.
    create function public.handle_new_user() returns trigger
    language plpgsql security definer set search_path = '' as $$
    declare m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
    begin
      if lower(coalesce(btrim(m->>'age_confirmed'), '')) <> 'true'
         or lower(coalesce(btrim(m->>'terms_accepted'), '')) <> 'true' then
        raise exception 'Consent is required to create an account';
      end if;
      if nullif(btrim(m->>'recovery_email'), '') is null then
        raise exception 'A valid email address is required';
      end if;
      insert into public.profiles (id, full_name, role, status, email)
      values (new.id, coalesce(nullif(btrim(m->>'full_name'), ''), 'New user'), 'student', 'pending', new.email);
      insert into phase1_private.signup_consent (user_id) values (new.id);
      insert into public.account_recovery (user_id, email) values (new.id, m->>'recovery_email');
      insert into public.public_lookups (hash_id, lookup_type, auth_email, owner_id)
      values (public.norm_hash(new.email), 'email', new.email, new.id);
      return new;
    end $$;
    create trigger on_auth_user_created after insert on auth.users
      for each row execute function public.handle_new_user();

    -- Production: public.entry_orphan_batch() is what the Storage-API worker
    -- (api/proof-cleanup.js) drains. The deletion relies on it for the proof
    -- document, so the harness carries the real thing.
    create function public.entry_orphan_batch(p_limit integer default 100)
    returns text[] language sql stable security definer set search_path = '' as $$
      select coalesce(array_agg(o.name order by o.name), '{}'::text[])
      from (
        select name
        from storage.objects
        where bucket_id = 'id-cards'
          and (
            split_part(name,'/',1) !~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
            or not exists (select 1 from public.profiles p where p.id::text = split_part(name,'/',1))
          )
        order by name
        limit greatest(1, least(coalesce(p_limit, 100), 500))
      ) o;
    $$;
  `);

  assert.match(migration249, /drop function if exists phase1_private\.delete_own_account\(\)/,
    'the zero-argument function has to be dropped, or PostgreSQL keeps it and prefers it');
  assert.match(migration249, /delete from storage\.objects/,
    '20261249 is the migration that made the mistake; the correction lives in 20261256');
  await superq(migration249);

  if (squatSentinel) {
    // Someone signed up with the published placeholder before this migration.
    await superq(`insert into auth.users (id, aud, role, email, email_confirmed_at, raw_user_meta_data)
      values ('${squatter}', 'authenticated', 'authenticated', 'deleted@gsuconnect.invalid', now(),
        '${JSON.stringify({ age_confirmed: 'true', terms_accepted: 'true', recovery_email: 'squat@example.com', full_name: 'Squatter' })}'::jsonb)`);
  }

  await superq(migration256);

  return { db, superq, val, rows };
}

async function seedUser(superq, uid, mail, name) {
  await superq(`insert into auth.users (id, aud, role, email, email_confirmed_at, raw_user_meta_data)
    values ('${uid}', 'authenticated', 'authenticated', '${mail}', now(),
      '${JSON.stringify({ age_confirmed: 'true', terms_accepted: 'true', recovery_email: 'inbox@example.com', full_name: name })}'::jsonb)`);
}

export async function testAccountDeletion() {
  const { db, superq, val, rows } = await buildHarness();

  // --- seed -----------------------------------------------------------------
  await seedUser(superq, alice, 'ug21cs9001@gsuconnect.app', 'Alice Test');
  await seedUser(superq, bob, 'ug21ee9002@gsuconnect.app', 'Bob Test');
  await seedUser(superq, carol, 'ug21ee9003@gsuconnect.app', 'Carol Test');
  await superq(`
    update public.profiles set status = 'approved', department = 'CS', level = '200' where id in ('${alice}','${bob}');
    update public.profiles set status = 'approved', department = 'EE', level = '300' where id = '${carol}';

    -- Alice's identity, contact details and proof document.
    update public.profiles
       set matric_no = 'UG21/CS/9001',
           phone = '08031234567',
           photo_url = 'https://media.example/avatars/${alice}/photo.jpg',
           id_card_path = '${alice}/proof.jpg'
     where id = '${alice}';
    insert into public.public_lookups (hash_id, lookup_type, auth_email, owner_id)
      values (public.norm_hash('UG21/CS/9001'), 'matric', 'ug21cs9001@gsuconnect.app', '${alice}');

    -- Bob has Alice recorded as the reviewer of his pending application, and she
    -- authored the group chat, a poll and a radar note.
    update public.profiles set assigned_reviewer_id = '${alice}' where id = '${bob}';
    insert into public.chats (id, name, created_by, last_message)
      values ('${chat}', 'CS 200', '${alice}',
              '__GSU_META__:{"__gsu":1,"type":"custom","lastMessageText":"Private group created by Alice Test.","lastMessageSender":"Alice Test","pinnedMessageSender":"Alice Test","pinnedByName":"Alice Test","radarUpdatedByName":"Alice Test"}');
    insert into public.chat_members (chat_id, user_id) values ('${chat}','${alice}'),('${chat}','${bob}');
    insert into public.polls (id, chat_id, question, created_by)
      values ('00000000-0000-4000-8000-000000000340', '${chat}', 'Lecture moved?', '${alice}');
    insert into public.lecturer_radars (id, department, course_code, status_text, updated_by, expires_at)
      values ('00000000-0000-4000-8000-000000000350', 'CS', 'CSC 201', 'In progress', '${alice}', now() + interval '1 day');

    -- A published notice she authored, one she approved, and a named confession:
    -- each carries a copied display name on the row.
    insert into public.announcements (id, title, body, author_id, author_name)
      values ('00000000-0000-4000-8000-000000000370', 'CS 200 lecture', 'Moved to 10am', '${alice}', 'Alice Test');
    insert into public.announcements (id, title, body, author_id, author_name, decided_by, decided_by_name, decided_by_role)
      values ('00000000-0000-4000-8000-000000000371', 'EE lab', 'Moved to 2pm', '${bob}', 'Bob Test', '${alice}', 'Alice Test', 'faculty_admin');
    insert into public.confessions (id, content, author_id, post_as, author_name)
      values ('00000000-0000-4000-8000-000000000380', 'Named post', '${alice}', 'named', 'Alice Test');

    -- The thread: one message each. Alice's carries a picture and the client's
    -- __GSU_META__ envelope, which copies her name onto the row.
    insert into public.messages (id, chat_id, sender_id, content, media_url) values
      ('00000000-0000-4000-8000-000000000360', '${chat}', '${alice}',
       '__GSU_META__:{"text":"See the timetable","senderName":"Alice Test"}', 'https://media.example/chat-media/${alice}/keep.jpg'),
      ('00000000-0000-4000-8000-000000000361', '${chat}', '${bob}', 'Got it, thanks', null);

    -- Her own inbox rows, and the media she owns.
    insert into phase1_private.verified_recovery (user_id, email, email_key)
      values ('${alice}', 'alice.private@example.com', 'alice.private@example.com');
    insert into public.account_recovery (user_id, email)
      values ('${alice}', 'signup.alice@gsuconnect.app')
      on conflict (user_id) do update set email = excluded.email;
    insert into storage.objects (bucket_id, name) values
      ('avatars', '${alice}/photo.jpg'),
      ('id-cards', '${alice}/proof.jpg'),
      ('chat-media', '${alice}/keep.jpg'),
      ('chat-media', '${alice}/orphan.jpg');
  `);

  // --- a signed-in caller can only delete themselves -------------------------
  await superq(`set request.jwt.claims='${JSON.stringify({ sub: bob, role: 'authenticated' })}'`);
  await assert.rejects(
    (async () => { await superq(`select phase1_private.delete_own_account('${carol}')`); })(),
    /You can only delete your own account/
  );

  // --- Alice deletes her own account ----------------------------------------
  await superq(`set request.jwt.claims='${JSON.stringify({ sub: alice, role: 'authenticated' })}'`);
  const result = await val(`select phase1_private.delete_own_account()`);
  assert.equal(result.deleted, true);

  // The account itself is gone.
  assert.equal(await val(`select count(*)::int from auth.users where id = '${alice}'`), 0);
  assert.equal(await val(`select count(*)::int from public.profiles where id = '${alice}'`), 0);
  assert.equal(await val(`select count(*)::int from public.chat_members where user_id = '${alice}'`), 0);

  // PII and identifier mapping are gone; the matric can be registered again.
  assert.equal(await val(`select count(*)::int from public.public_lookups where owner_id = '${alice}'`), 0);
  assert.equal(await val(`select count(*)::int from public.account_recovery where user_id = '${alice}'`), 0);
  assert.equal(await val(`select count(*)::int from phase1_private.verified_recovery where user_id = '${alice}'`), 0);
  assert.equal(await val(`select count(*)::int from phase1_private.signup_consent where user_id = '${alice}'`), 0);
  assert.equal(
    await val(`select count(*)::int from public.public_lookups where hash_id = public.norm_hash('UG21/CS/9001')`),
    0
  );
  await superq(`insert into public.public_lookups (hash_id, lookup_type, auth_email, owner_id)
                values (public.norm_hash('UG21/CS/9001'), 'matric', 'ug21ee9003@gsuconnect.app', '${carol}')`);
  assert.equal(
    await val(`select owner_id::text from public.public_lookups where hash_id = public.norm_hash('UG21/CS/9001')`),
    carol,
    'the matric is free to register again'
  );

  // The thread survives, anonymised: both messages, in order, text intact.
  const thread = await rows(`select sender_id::text, content from public.messages where chat_id = '${chat}' order by id`);
  assert.deepEqual(thread, [
    { sender_id: SENTINEL, content: '__GSU_META__:{"text":"See the timetable","senderName":"Deleted account"}' },
    { sender_id: bob, content: 'Got it, thanks' },
  ]);
  assert.ok(!JSON.stringify(thread).includes('Alice'),
    'the copied sender name in the message envelope is gone');

  // The chat list preview keeps copies under lastMessageSender (the key the
  // chat list renders), the pinned and radar keys, and inside the intro text.
  // All of them have to go, not just senderName.
  const preview = await val(`select last_message from public.chats where id = '${chat}'`);
  assert.ok(!preview.includes('Alice'), 'the preview no longer carries her name');
  assert.ok(preview.includes('"lastMessageSender":"Deleted account"'), 'the rendered preview sender is replaced');
  assert.ok(preview.includes('"radarUpdatedByName":"Deleted account"'), 'the radar key is replaced too');
  assert.ok(preview.includes('Private group created by Deleted account.'), 'the intro text is replaced too');

  // The sentinel is inert: no identifier, no recovery, no working credentials.
  const sentinel = (await rows(`select status, anonymized_at, email, matric_no from public.profiles where id = '${SENTINEL}'`))[0];
  assert.equal(sentinel.status, 'suspended');
  assert.ok(sentinel.anonymized_at, 'sentinel profile is marked anonymised');
  assert.equal(sentinel.email, 'deleted@gsuconnect.invalid');
  assert.equal(sentinel.matric_no, null);
  assert.equal(await val(`select count(*)::int from public.public_lookups where owner_id = '${SENTINEL}'`), 0);
  assert.equal(await val(`select count(*)::int from public.account_recovery where user_id = '${SENTINEL}'`), 0);
  const sentinelAuth = (await rows(`select encrypted_password, banned_until, deleted_at, email_confirmed_at
                                       from auth.users where id = '${SENTINEL}'`))[0];
  assert.equal(sentinelAuth.encrypted_password, null);
  assert.equal(sentinelAuth.email_confirmed_at, null);
  assert.ok(sentinelAuth.banned_until, 'sentinel auth user is banned');
  assert.ok(sentinelAuth.deleted_at, 'sentinel auth user is marked deleted');

  // References that would have blocked the delete are cleared.
  assert.equal(await val(`select assigned_reviewer_id from public.profiles where id = '${bob}'`), null);
  assert.equal(await val(`select created_by from public.chats where id = '${chat}'`), null);
  assert.equal(await val(`select created_by from public.polls where id = '00000000-0000-4000-8000-000000000340'`), null);
  assert.equal(await val(`select updated_by from public.lecturer_radars where id = '00000000-0000-4000-8000-000000000350'`), null);
  assert.equal(await val(`select count(*)::int from public.chats where id = '${chat}'`), 1, 'the group chat itself survives');

  // The notice and the named post survive, without her name on them. The notice
  // she approved keeps its row but loses the copied reviewer name and role.
  assert.equal(await val(`select author_name from public.announcements where id = '00000000-0000-4000-8000-000000000370'`), 'Deleted account');
  const approved = (await rows(`select decided_by, decided_by_name, decided_by_role, author_name
                                  from public.announcements where id = '00000000-0000-4000-8000-000000000371'`))[0];
  assert.deepEqual(approved, {
    decided_by: null,
    decided_by_name: null,
    decided_by_role: null,
    author_name: 'Bob Test',
  });
  assert.equal(await val(`select author_name from public.confessions where id = '00000000-0000-4000-8000-000000000380'`), 'Deleted account');

  // Media: nothing in SQL deletes a storage object, because none of these rows
  // is the object. The proof document is picked up by the Storage-API worker
  // once the profile is gone.
  assert.deepEqual(
    (await rows(`select bucket_id, name from storage.objects order by bucket_id, name`)),
    [
      { bucket_id: 'avatars', name: `${alice}/photo.jpg` },
      { bucket_id: 'chat-media', name: `${alice}/keep.jpg` },
      { bucket_id: 'chat-media', name: `${alice}/orphan.jpg` },
      { bucket_id: 'id-cards', name: `${alice}/proof.jpg` },
    ],
    'the RPC leaves storage alone; deleting the catalogue would remove no bytes'
  );
  assert.deepEqual(
    await rows(`select public.entry_orphan_batch(10) as names`).then((r) => r[0].names),
    [`${alice}/proof.jpg`],
    'the orphaned proof document is queued for the Storage-API worker'
  );

  // Grants: self-service only, service_role for support, never anon.
  assert.equal(
    await val(`select has_function_privilege('anon', 'phase1_private.delete_own_account(uuid)', 'execute')`),
    false
  );
  assert.equal(
    await val(`select has_function_privilege('authenticated', 'phase1_private.delete_own_account(uuid)', 'execute')`),
    false
  );
  assert.equal(
    await val(`select has_function_privilege('service_role', 'phase1_private.delete_own_account(uuid)', 'execute')`),
    true
  );

  // service_role is the one caller that may name someone else.
  await superq(`set request.jwt.claims='${JSON.stringify({ role: 'service_role' })}'`);
  const carolRemoval = await val(`select phase1_private.delete_own_account('${carol}')`);
  assert.equal(carolRemoval.deleted, true);
  assert.equal(await val(`select count(*)::int from auth.users where id = '${carol}'`), 0);

  // The sentinel survives every deletion and is reused, not duplicated.
  assert.equal(await val(`select count(*)::int from public.profiles where id = '${SENTINEL}'`), 1);

  await db.close();
  console.log('Account deletion: profile, login, identifier mapping, both recovery rows erased; authored messages kept in the shared thread under one inert sentinel with the copied sender name replaced; reviewer name, role and creator references cleared; the matric registers again; media left to the storage worker; service_role-only grants passed.');
}

export async function testAccountDeletionStorageTrigger() {
  const { db, superq, val } = await buildHarness();

  // The trigger is real and would abort an in-place row delete, which is what
  // made 20261249 remove nothing at all.
  await superq(`insert into storage.objects (bucket_id, name) values ('id-cards', 'x/proof.jpg')`);
  await assert.rejects(
    (async () => { await superq(`delete from storage.objects where bucket_id = 'id-cards'`); })(),
    /Direct deletion from storage tables is not allowed/
  );

  await seedUser(superq, dave, 'ug21cs9004@gsuconnect.app', 'Dave Test');
  await superq(`
    update public.profiles
       set status = 'approved', id_card_path = '${dave}/proof.jpg',
           photo_url = 'https://media.example/avatars/${dave}/photo.jpg'
     where id = '${dave}';
    insert into storage.objects (bucket_id, name) values
      ('id-cards', '${dave}/proof.jpg'),
      ('avatars', '${dave}/photo.jpg'),
      ('chat-media', '${dave}/only.jpg');
  `);

  // With the production trigger installed, and the two email unique indexes,
  // the deletion still completes. Before 20261256 it aborted here.
  await superq(`set request.jwt.claims='${JSON.stringify({ sub: dave, role: 'authenticated' })}'`);
  assert.equal((await val(`select phase1_private.delete_own_account()`)).deleted, true);
  assert.equal(await val(`select count(*)::int from auth.users where id = '${dave}'`), 0);
  assert.ok(
    (await val(`select public.entry_orphan_batch(10)`)).includes(`${dave}/proof.jpg`),
    'the worker queue hands the proof document to the Storage API'
  );

  await db.close();
  console.log('Account deletion under storage.protect_objects_delete: the in-place delete is refused, the RPC completes without touching storage.objects, and the proof document is queued for the Storage-API worker.');
}

export async function testAccountDeletionSentinelSquat() {
  const { db, superq, val, rows } = await buildHarness({ squatSentinel: true });

  // The migration pre-created the sentinel, and it had to move off the taken
  // address instead of aborting.
  const sentinelEmail = await val(`select email from public.profiles where id = '${SENTINEL}'`);
  assert.equal(sentinelEmail, 'deleted+0000000000004000800000000000dead@gsuconnect.invalid',
    'a squatted placeholder address must not stop the sentinel from being created');
  assert.equal(await val(`select count(*)::int from public.profiles where id = '${SENTINEL}'`), 1);

  // The domain is reserved now: a self-service signup cannot take it again.
  await assert.rejects(
    (async () => {
      await seedUser(superq, '00000000-0000-4000-8000-00000000030b', 'deleted@gsuconnect.invalid', 'Thief');
    })(),
    /cannot be used to create an account/
  );

  // A normal student can still delete their account.
  await seedUser(superq, dave, 'ug21cs9005@gsuconnect.app', 'Dave Test');
  await superq(`set request.jwt.claims='${JSON.stringify({ sub: dave, role: 'authenticated' })}'`);
  assert.equal((await val(`select phase1_private.delete_own_account()`)).deleted, true);
  assert.equal(await val(`select count(*)::int from auth.users where id = '${dave}'`), 0);

  // And the squatter's row is untouched, not deleted or renamed.
  const squatterRow = (await rows(`select email, is_sso_user from auth.users where id = '${squatter}'`))[0];
  assert.deepEqual(squatterRow, { email: 'deleted@gsuconnect.invalid', is_sso_user: false });

  await db.close();
  console.log('Account deletion after a squatted sentinel: the migration pre-creates the sentinel under a derived free address, signup on the reserved domain is refused, and deletion still succeeds.');
}
