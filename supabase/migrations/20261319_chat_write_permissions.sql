-- Chat write permissions (security review, 2026-12-20)
--
-- The workspace gate is RESTRICTIVE on these four tables, so it narrows the
-- permissive policies below instead of replacing them. Recreate it explicitly
-- on every table so a drifted permissive gate cannot survive this migration.
-- is_approved() already requires an active, approved, unexpired session.
--
-- Reads are unchanged. Direct client writes are narrowed to the chat owner,
-- the row owner, the message sender, or an accepted invite. Existing admin
-- overrides and the stricter membership/message triggers stay in place.
begin;

-- ---------------------------------------------------------------------------
-- 1. Active, approved, unexpired gate on every read and write
-- ---------------------------------------------------------------------------
drop policy if exists workspace_gate on public.chats;
create policy workspace_gate on public.chats as restrictive for all to public
  using ((select public.is_approved()))
  with check ((select public.is_approved()));

drop policy if exists workspace_gate on public.chat_members;
create policy workspace_gate on public.chat_members as restrictive for all to public
  using ((select public.is_approved()))
  with check ((select public.is_approved()));

drop policy if exists workspace_gate on public.chat_invites;
create policy workspace_gate on public.chat_invites as restrictive for all to public
  using ((select public.is_approved()))
  with check ((select public.is_approved()));

drop policy if exists workspace_gate on public.messages;
create policy workspace_gate on public.messages as restrictive for all to public
  using ((select public.is_approved()))
  with check ((select public.is_approved()));

-- ---------------------------------------------------------------------------
-- 2. Chats: the creator can create and manage their own room
-- ---------------------------------------------------------------------------
drop policy if exists "chats create groups" on public.chats;
create policy "chats create groups" on public.chats
  for insert to authenticated
  with check (
    public.is_approved()
    and is_group
    and created_by = (select auth.uid())
    and group_type = 'custom'
  );

drop policy if exists "chats update" on public.chats;
create policy "chats update" on public.chats
  for update to authenticated
  using (
    public.is_approved()
    and (
      created_by = (select auth.uid())
      or public.is_admin()
      or (public.is_privileged() and public.can_access_chat(id))
    )
  )
  with check (
    public.is_approved()
    and (
      created_by = (select auth.uid())
      or public.is_admin()
      or (public.is_privileged() and public.can_access_chat(id))
    )
  );

drop policy if exists "chats delete" on public.chats;
create policy "chats delete" on public.chats
  for delete to authenticated
  using (
    public.is_approved()
    and (created_by = (select auth.uid()) or public.is_admin())
  );

-- Staff keep their metadata/pin/radar update path above, but no non-owner can
-- rename a chat. The owner or an MFA admin may rename it.
create or replace function phase1_private.guard_chat_rename()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_me uuid := auth.uid();
begin
  if v_me is null then
    return new;
  end if;
  if new.name is distinct from old.name
     and old.created_by is distinct from v_me
     and not public.is_admin() then
    raise exception 'Only the group owner can rename this chat.'
      using errcode = '42501';
  end if;
  return new;
end
$function$;

revoke all on function phase1_private.guard_chat_rename() from public, anon, authenticated;

drop trigger if exists chats_guard_rename on public.chats;
create trigger chats_guard_rename
before update on public.chats
for each row execute function phase1_private.guard_chat_rename();

-- ---------------------------------------------------------------------------
-- 3. Chat members: add is owner/admin (or self-join), leave is self-remove
-- ---------------------------------------------------------------------------
drop policy if exists "members add" on public.chat_members;
create policy "members add" on public.chat_members
  for insert to authenticated
  with check (
    public.is_approved()
    and (
      (user_id = (select auth.uid()) and public.can_access_chat(chat_id))
      or public.is_chat_owner(chat_id)
      or public.is_admin()
    )
  );

drop policy if exists "members remove" on public.chat_members;
create policy "members remove" on public.chat_members
  for delete to authenticated
  using (
    public.is_approved()
    and (
      user_id = (select auth.uid())
      or public.is_chat_owner(chat_id)
      or public.is_admin()
    )
  );

drop policy if exists "members update own" on public.chat_members;
create policy "members update own" on public.chat_members
  for update to authenticated
  using (public.is_approved() and user_id = (select auth.uid()))
  with check (public.is_approved() and user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- 4. Chat invites: only the chat owner sends or cancels; only the invitee
--    accepts or declines through the security-definer RPCs.
-- ---------------------------------------------------------------------------
drop policy if exists "group creator sends invites" on public.chat_invites;
create policy "group creator sends invites" on public.chat_invites
  for insert to authenticated
  with check (
    public.is_approved()
    and invited_by = (select auth.uid())
    and public.can_invite_to_chat(chat_id, user_id)
  );

-- authenticated keeps UPDATE although no invite can be updated (there is no
-- UPDATE policy): the client sends invites as an upsert, and Postgres requires
-- the privilege for ON CONFLICT DO UPDATE even when nothing conflicts. Installed
-- APKs send the same statement.
revoke update, delete, truncate on public.chat_invites from anon;
revoke truncate on public.chat_invites from authenticated;
grant delete on public.chat_invites to authenticated;

drop policy if exists "chat owner cancels invites" on public.chat_invites;
create policy "chat owner cancels invites" on public.chat_invites
  for delete to authenticated
  using (
    public.is_approved()
    and status = 'pending'
    and public.is_chat_owner(chat_id)
  );

-- ---------------------------------------------------------------------------
-- 5. Messages: members send their own rows; only the sender (or admin) edits
--    or deletes them. can_post_chat already applies the chat membership rules.
-- ---------------------------------------------------------------------------
drop policy if exists "messages send" on public.messages;
create policy "messages send" on public.messages
  for insert to authenticated
  with check (
    public.is_approved()
    and sender_id = (select auth.uid())
    and public.can_post_chat(chat_id)
  );

drop policy if exists "messages update" on public.messages;
create policy "messages update" on public.messages
  for update to authenticated
  using (
    public.is_approved()
    and (sender_id = (select auth.uid()) or public.is_admin())
  )
  with check (
    public.is_approved()
    and (sender_id = (select auth.uid()) or public.is_admin())
  );

drop policy if exists "messages delete" on public.messages;
create policy "messages delete" on public.messages
  for delete to authenticated
  using (
    public.is_approved()
    and (sender_id = (select auth.uid()) or public.is_admin())
  );

notify pgrst, 'reload schema';
commit;
