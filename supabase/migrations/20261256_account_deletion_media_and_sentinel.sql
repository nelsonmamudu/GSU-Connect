-- 20261256_account_deletion_media_and_sentinel.sql
--
-- Three defects in 20261249_real_account_deletion.sql, and two copied names it
-- left behind. Nothing here is applied yet; 20261249 is untouched.
--
-- 1. The deletion deleted storage rows in place. storage.objects carries
--    storage.protect_objects_delete (BEFORE DELETE ... FOR EACH STATEMENT,
--    storage.protect_delete()), which raises unless storage.allow_delete_query
--    is set — and only storage's own functions set it. So both `delete from
--    storage.objects` statements aborted the transaction and nothing at all was
--    erased. Worse, avatars/chat-media rows are only a catalogue: those bytes
--    are in the Backblaze B2 bucket served from media.gsuconnect.com, and no
--    code in this repository can delete a B2 object. Deleting the rows would
--    have removed no picture even if the trigger had allowed it.
--
--    So the RPC no longer touches storage.objects. The verification document
--    is removed through the pattern the repository already uses: once the
--    profile is gone, public.entry_orphan_batch returns the id-cards object and
--    the Storage-API worker (api/proof-cleanup.js, service_role) deletes the
--    bytes, keeping metadata and storage in step. The profile photo and chat
--    pictures are NOT deleted, and the notice now says so.
--
-- 2. The sentinel could be squatted. It was created on first deletion under one
--    fixed address, `deleted@gsuconnect.invalid`, with `on conflict (id)` only,
--    while auth.users.users_email_partial_key is unique on email. One signup
--    holding that address made every later deletion fail with 23505. This
--    migration reserves the domain with a BEFORE INSERT trigger on auth.users,
--    pre-creates the sentinel, and makes ensure_deleted_account() retry under a
--    derived address on unique_violation.
--
-- 3. Two Strix LOW findings on the PR: announcements.decided_by_name /
--    decided_by_role kept the reviewer's real name, and messages.content keeps
--    the author's name inside its __GSU_META__ envelope. Both are cleared here
--    for the departing account.
--
-- ROLLBACK:
--   drop trigger if exists reject_reserved_email on auth.users;
--   drop function if exists phase1_private.reject_reserved_email();
--   -- then restore the 20261249 bodies of
--   --   phase1_private.ensure_deleted_account()
--   --   phase1_private.delete_own_account(uuid)
--   -- (the trigger is the only new object; the pre-created sentinel row is
--   -- harmless and should stay if any message still points at it).

begin;

-- ---------------------------------------------------------------------------
-- 1. Reserve @gsuconnect.invalid so no signup can claim the placeholder.
-- ---------------------------------------------------------------------------
create or replace function phase1_private.reject_reserved_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
begin
  -- The sentinel itself is the only row allowed to hold this domain. It is
  -- inserted by ensure_deleted_account() below, under its fixed id.
  if new.id <> '00000000-0000-4000-8000-00000000dead'
     and lower(coalesce(new.email, '')) like '%@gsuconnect.invalid' then
    raise exception 'This email address cannot be used to create an account'
      using errcode = '23514';
  end if;
  return new;
end;
$fn$;

comment on function phase1_private.reject_reserved_email() is
  'Refuses self-service signups on the reserved @gsuconnect.invalid domain, so nobody can occupy the deletion sentinel address.';

revoke all on function phase1_private.reject_reserved_email() from public, anon, authenticated;

drop trigger if exists reject_reserved_email on auth.users;
create trigger reject_reserved_email
  before insert on auth.users
  for each row execute function phase1_private.reject_reserved_email();

-- ---------------------------------------------------------------------------
-- 2. The sentinel: pick a free address instead of aborting the deletion.
-- ---------------------------------------------------------------------------
create or replace function phase1_private.ensure_deleted_account()
returns uuid
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_sentinel constant uuid := '00000000-0000-4000-8000-00000000dead';
  v_email text := 'deleted@gsuconnect.invalid';
begin
  if exists (select 1 from public.profiles where id = v_sentinel) then
    return v_sentinel;
  end if;

  -- handle_new_user() refuses an auth user without consent metadata, so the
  -- insert carries it. Everything that trigger creates for the sentinel —
  -- recovery row, lookups, consent — is removed again below. The insert is
  -- wrapped because `on conflict (id)` never covered users_email_partial_key
  -- or profiles_email_key: a signup that already holds the placeholder address
  -- would otherwise fail the whole deletion. On any unique violation the row is
  -- retried under a derived address this migration's trigger keeps reserved.
  begin
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      created_at, updated_at, raw_app_meta_data, raw_user_meta_data,
      is_super_admin, is_sso_user, is_anonymous, banned_until, deleted_at
    ) values (
      '00000000-0000-0000-0000-000000000000', v_sentinel, 'authenticated', 'authenticated',
      v_email, null, null,
      now(), now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object(
        'age_confirmed', 'true',
        'terms_accepted', 'true',
        'recovery_email', v_email,
        'full_name', 'Deleted account',
        'requested_role', 'student'
      ),
      false, false, false, 'infinity', now()
    )
    on conflict (id) do nothing;
  exception when unique_violation then
    v_email := 'deleted+' || replace(v_sentinel::text, '-', '') || '@gsuconnect.invalid';
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      created_at, updated_at, raw_app_meta_data, raw_user_meta_data,
      is_super_admin, is_sso_user, is_anonymous, banned_until, deleted_at
    ) values (
      '00000000-0000-0000-0000-000000000000', v_sentinel, 'authenticated', 'authenticated',
      v_email, null, null,
      now(), now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object(
        'age_confirmed', 'true',
        'terms_accepted', 'true',
        'recovery_email', v_email,
        'full_name', 'Deleted account',
        'requested_role', 'student'
      ),
      false, false, false, 'infinity', now()
    )
    on conflict (id) do nothing;
  end;

  if not exists (select 1 from public.profiles where id = v_sentinel) then
    raise exception 'Could not create the deleted-account sentinel';
  end if;

  delete from public.account_recovery where user_id = v_sentinel;
  delete from public.public_lookups where owner_id = v_sentinel;
  delete from phase1_private.signup_consent where user_id = v_sentinel;
  delete from public.entry_changes where user_id = v_sentinel;

  update public.profiles
     set full_name = 'Deleted account',
         role = 'student',
         status = 'suspended',
         email = v_email,
         matric_no = null,
         staff_id = null,
         department = null,
         level = null,
         phone = null,
         photo_url = null,
         avatar_id = null,
         id_card_path = null,
         is_alumni = false,
         is_exempt = false,
         verify_deadline = null,
         alumni_verified_at = null,
         grad_year = null,
         anonymized_at = now(),
         expires_at = now()
   where id = v_sentinel;

  delete from public.entry_changes where user_id = v_sentinel;
  return v_sentinel;
end;
$fn$;

comment on function phase1_private.ensure_deleted_account() is
  'Idempotently creates the placeholder account that keeps a deleted student''s messages in other people''s chats. Picks an address that is free, so a squatted placeholder cannot block a deletion. Unreachable by any client: no identifier maps to it, it cannot authenticate, and its profile is suspended and expired.';

revoke all on function phase1_private.ensure_deleted_account() from public, anon, authenticated;
grant execute on function phase1_private.ensure_deleted_account() to service_role;

-- ---------------------------------------------------------------------------
-- 3. The deletion itself: no storage row deletes, no copied names left.
-- ---------------------------------------------------------------------------
create or replace function phase1_private.delete_own_account(p_user uuid default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_role text := coalesce(auth.jwt() ->> 'role', '');
  v_caller uuid := auth.uid();
  v_id uuid;
  v_role_on_profile text;
  v_name text;
  v_sentinel uuid;
  v_admin_count int;
begin
  -- Self-service callers can only ever delete themselves; p_user exists for
  -- service_role, which is how support completes a request from someone who
  -- cannot sign in. The public wrapper passes no argument.
  v_id := case when v_role = 'service_role' then coalesce(p_user, v_caller) else v_caller end;
  if v_id is null then
    raise exception 'Sign in required' using errcode = '42501';
  end if;
  if v_role <> 'service_role' and p_user is not null and p_user <> v_caller then
    raise exception 'You can only delete your own account' using errcode = '42501';
  end if;

  select role, full_name into v_role_on_profile, v_name
    from public.profiles where id = v_id for update;
  if not found then
    raise exception 'Profile not found';
  end if;

  -- The old guard tested role = 'admin', which profiles_role_check has never
  -- allowed, so it could not fire. Keep the intent, on the roles that exist: a
  -- sole elevated administrator deleting itself would leave nobody able to
  -- approve accounts. The owner is separately blocked below.
  if v_role_on_profile in ('founder', 'faculty_admin') then
    select count(*) into v_admin_count
      from public.profiles
     where role in ('founder', 'faculty_admin') and status = 'approved';
    if v_admin_count <= 1 then
      raise exception 'You cannot delete the last admin account';
    end if;
  end if;

  -- The owner row is RESTRICT-referenced from phase1_private.app_owner; say so
  -- here rather than letting a raw foreign-key error surface.
  if exists (select 1 from phase1_private.app_owner where account = v_id) then
    raise exception 'The owner account cannot be deleted';
  end if;

  -- Storage is deliberately not touched here.
  --
  --   * storage.protect_objects_delete refuses any direct delete from
  --     storage.objects, so the two statements 20261249 had rolled the whole
  --     transaction back in production.
  --   * avatars and chat-media are Backblaze B2 objects behind
  --     media.gsuconnect.com. The rows are only a catalogue; no code in this
  --     repository can delete a B2 object, so removing the rows would remove
  --     no picture.
  --   * the verification document is removed through the storage layer: once
  --     this profile is gone, public.entry_orphan_batch returns the id-cards
  --     object and the Storage-API worker (api/proof-cleanup.js) deletes the
  --     bytes. Its catalogue row stays until the worker removes both.
  -- The notice and the in-app copy say plainly that the profile photo and the
  -- pictures already sent are not removed from the media server.

  -- References with no ON DELETE action. Nulling them keeps the chat, poll and
  -- radar row itself, which belongs to the group rather than to this person.
  update public.chats set created_by = null where created_by = v_id;
  update public.polls set created_by = null where created_by = v_id;
  update public.lecturer_radars set updated_by = null where updated_by = v_id;
  update public.profiles set assigned_reviewer_id = null where assigned_reviewer_id = v_id;

  -- Authored messages are re-pointed, never deleted: the thread on the other
  -- side keeps its place, its replies and its order. Before the re-point, the
  -- display name the client copies into the message envelope is replaced: the
  -- chat reader prefers that copy over the sender profile, so it would keep
  -- showing the real name after the profile is gone.
  update public.messages
     set content = regexp_replace(content, '"senderName":"([^"\\]|\\.)*"', '"senderName":"Deleted account"')
   where sender_id = v_id
     and content like '\_\_GSU\_META\_\_:%';

  v_sentinel := phase1_private.ensure_deleted_account();
  update public.messages set sender_id = v_sentinel where sender_id = v_id;

  -- The chat list preview holds its own copy of the last sender's name, under
  -- lastMessageSender (the client's ChatMetaEnvelope); older rows carry
  -- senderName instead. Replace both.
  update public.chats
     set last_message = replace(
           replace(last_message,
                   '"lastMessageSender":"' || v_name || '"',
                   '"lastMessageSender":"Deleted account"'),
           '"senderName":"' || v_name || '"',
           '"senderName":"Deleted account"')
   where last_message is not null
     and v_name is not null
     and (position('"lastMessageSender":"' || v_name || '"' in last_message) > 0
          or position('"senderName":"' || v_name || '"' in last_message) > 0);

  -- Three tables copy a display name onto the row. Their author/reviewer ids
  -- either have no foreign key (announcements) or are set to null on delete
  -- (confessions), so the copied values would otherwise outlive the account and
  -- contradict the notice. The published notice and named post themselves stay.
  update public.announcements set author_name = 'Deleted account' where author_id = v_id;
  update public.announcements
     set decided_by_name = null, decided_by_role = null, decided_by = null
   where decided_by = v_id;
  update public.announcements set reviewed_by = null where reviewed_by = v_id;
  update public.confessions set author_name = 'Deleted account'
   where author_id = v_id and author_name is not null;

  -- Both recovery destinations and their outstanding challenges.
  delete from phase1_private.verified_recovery where user_id = v_id;
  delete from public.account_recovery where user_id = v_id;

  -- The identifier mapping, so the matric/staff ID is free to register again.
  delete from public.public_lookups where owner_id = v_id;

  -- Finally the account itself: profiles, chat membership, devices, sessions,
  -- consents and personal content go with it by cascade.
  delete from auth.users where id = v_id;

  return jsonb_build_object('deleted', true);
end;
$fn$;

comment on function phase1_private.delete_own_account(uuid) is
  'Deletes one account for real: keeps authored messages by re-pointing them at the deleted-account sentinel (with the copied sender name replaced), clears reviewer references and the copied reviewer name, removes both recovery rows and the identifier mapping, then deletes auth.users. Storage objects are left to the Storage-API worker: the profile photo and pictures already sent are not deleted. p_user is honoured only for service_role; a signed-in caller can only delete themselves.';

revoke all on function phase1_private.delete_own_account(uuid) from public, anon, authenticated;
grant execute on function phase1_private.delete_own_account(uuid) to service_role;

-- ---------------------------------------------------------------------------
-- 4. Pre-create the sentinel, so the window before the first deletion (in
--    which the address was registrable) no longer exists.
-- ---------------------------------------------------------------------------
-- The call is guarded because ensure_deleted_account() also clears
-- phase1_private.signup_consent, a table that arrives in 20261128: on a schema
-- older than that, such as the migration-chain replay snapshot, the sentinel is
-- created by the first deletion instead, through the same function.
do $precreate$
begin
  if to_regclass('phase1_private.signup_consent') is not null then
    perform phase1_private.ensure_deleted_account();
  end if;
end
$precreate$;

notify pgrst, 'reload schema';

commit;
