-- 20261249_real_account_deletion.sql
--
-- delete_own_account() renamed the profile and left everything else in place:
-- the auth user, the bandwidth of PII around it, the matric mapping and the
-- recovery rows all survived, and the student could sign in again. The NDPA
-- notice at public/delete-account.html promised deletion, so the notice was not
-- true.
--
-- Deleting the profile or the auth user naively is not the fix either:
--
--   * messages.sender_id -> profiles ON DELETE CASCADE,
--     profiles.id -> auth.users ON DELETE CASCADE. Deleting either takes the
--     person's messages out of every other student's chat — conversation
--     history those students are entitled to keep.
--   * profiles.assigned_reviewer_id -> auth.users has NO ON DELETE action, so a
--     single profile still pointing at the account blocks the delete outright.
--   * chats.created_by, polls.created_by and lecturer_radars.updated_by ->
--     profiles also have no ON DELETE action. A student who ever created a
--     group chat or a poll could not delete at all.
--   * public_lookups owns the matric/staff-id mapping. Left behind, the
--     identifier can never be registered again, and a re-registration collides.
--   * the recovery address lives in phase1_private.verified_recovery AND in
--     public.account_recovery; both are read by the reset flow.
--
-- So this migration replaces the private function with a real delete in one
-- transaction, in this order: keep media a surviving message still points at,
-- re-point authored messages to a sentinel account, clear the reviewer
-- references, drop both recovery rows, drop the identifier mapping, then delete
-- auth.users (which takes profiles with it by cascade).
--
-- The sentinel is a real auth.users row because profiles.id is a foreign key to
-- auth.users: a profile without one cannot exist. It is created on demand by
-- phase1_private.ensure_deleted_account() and is impossible to sign in as:
--   * its email is @gsuconnect.invalid — a reserved, unroutable TLD with no
--     mailbox, and not a domain resolve_login() ever treats as a login;
--   * it has no encrypted_password and no email_confirmed_at, and is marked
--     banned_until 'infinity' and deleted_at now(), so GoTrue refuses it;
--   * it has no public_lookups row, so no matric, staff ID, email or phone
--     resolves to it, and no account_recovery row, so no reset can be sent;
--   * its profile is 'suspended' and already expired, so it fails the app's own
--     approved-account gates even if a session somehow existed.
-- A single stable row means every deleted account's messages read as one
-- "Deleted account", rather than a new ghost profile per deletion.
--
-- ROLLBACK: the previous body is phase1_private.delete_own_account() in
-- 20261246_push_session_teardown.sql's dependency chain, i.e. the anonymising
-- version in supabase/baseline/production-schema.sql:526. Restoring it needs
--   drop function if exists phase1_private.delete_own_account(uuid);
-- plus that body again (no argument), then
--   drop function if exists phase1_private.ensure_deleted_account();
-- but only once no message points at the sentinel. The sentinel row itself is
-- harmless and should be left in place if any message still references it.

begin;

-- The zero-argument version has to go: PostgreSQL would keep both and prefer it
-- for the argless call the public wrapper makes, silently running the old body.
drop function if exists phase1_private.delete_own_account();

create or replace function phase1_private.ensure_deleted_account()
returns uuid
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_sentinel constant uuid := '00000000-0000-4000-8000-00000000dead';
  v_email constant text := 'deleted@gsuconnect.invalid';
begin
  if exists (select 1 from public.profiles where id = v_sentinel) then
    return v_sentinel;
  end if;

  -- handle_new_user() refuses an auth user without consent metadata, so the
  -- insert carries it. Everything that trigger creates for the sentinel —
  -- recovery row, lookups, consent — is removed again below.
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
  'Idempotently creates the placeholder account that keeps a deleted student''s messages in other people''s chats. Unreachable by any client: no identifier maps to it, it cannot authenticate, and its profile is suspended and expired.';

revoke all on function phase1_private.ensure_deleted_account() from public, anon, authenticated;
grant execute on function phase1_private.ensure_deleted_account() to service_role;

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
  v_idcard text;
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

  select role, id_card_path into v_role_on_profile, v_idcard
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

  -- Media that only this account ever owned. Chat media is kept when a surviving
  -- message still points at it: those messages are other students' history and
  -- the pictures in them have to keep loading. Anything else in the caller's own
  -- chat-media folder was never attached to a message. chat-files objects are
  -- stored per chat, not per user, so they are never touched here.
  if v_idcard is not null then
    delete from storage.objects where bucket_id = 'id-cards' and name = v_idcard;
  end if;
  delete from storage.objects
   where bucket_id = 'avatars'
     and split_part(name, '/', 1) = v_id::text;
  delete from storage.objects o
   where o.bucket_id = 'chat-media'
     and split_part(o.name, '/', 1) = v_id::text
     and not exists (
       select 1 from public.messages m
        where m.sender_id = v_id
          and position(o.name in coalesce(m.media_url, '')) > 0
     );

  -- References with no ON DELETE action. Nulling them keeps the chat, poll and
  -- radar row itself, which belongs to the group rather than to this person.
  update public.chats set created_by = null where created_by = v_id;
  update public.polls set created_by = null where created_by = v_id;
  update public.lecturer_radars set updated_by = null where updated_by = v_id;
  update public.profiles set assigned_reviewer_id = null where assigned_reviewer_id = v_id;

  -- Authored messages are re-pointed, never deleted: the thread on the other
  -- side keeps its place, its replies and its order.
  v_sentinel := phase1_private.ensure_deleted_account();
  update public.messages set sender_id = v_sentinel where sender_id = v_id;

  -- Two tables copy the author's display name onto the row. Their author_id
  -- either has no foreign key (announcements) or is set to null on delete
  -- (confessions), so the copied name would otherwise outlive the account and
  -- contradict the notice. The published notice and named post themselves stay.
  update public.announcements set author_name = 'Deleted account' where author_id = v_id;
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
  'Deletes one account for real: media with no surviving message, keeps authored messages by re-pointing them at the deleted-account sentinel, clears reviewer references, removes both recovery rows and the identifier mapping, then deletes auth.users. p_user is honoured only for service_role; a signed-in caller can only delete themselves.';

revoke all on function phase1_private.delete_own_account(uuid) from public, anon, authenticated;
grant execute on function phase1_private.delete_own_account(uuid) to service_role;

-- 20261246 added push_devices cleanup to the public wrapper because the auth
-- user used to survive. It now cascades; the wrapper is unchanged and the extra
-- delete simply matches nothing. Nothing else about the public surface moves,
-- so the installed client keeps calling the same RPC.

notify pgrst, 'reload schema';

commit;
