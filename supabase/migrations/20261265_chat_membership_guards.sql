-- Chat membership authorisation (security review, 2026-12-12)
--
-- 20261263 guarded INSERTs only, and it accepted any invite row. Three gaps
-- stayed open:
--   1. a member could move their own chat_members row into another chat;
--   2. a pending invite the group owner minted was enough to be added;
--   3. the campus, department and level scope lived only in a client check.
--
-- Joining a group now needs a membership row a person created for themselves
-- or an invite they accepted. Staff keep the provisioning path. A row can never
-- change its chat or its user. A group that is not invite-only needs staff.

-- ---------------------------------------------------------------------------
-- 1. accept_chat_invite: accept first, then add the member row
-- ---------------------------------------------------------------------------
-- The insert guard below reads the invite status, so the order matters.
create or replace function public.accept_chat_invite(p_invite uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_invite public.chat_invites%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Sign in to respond to invitations.';
  end if;

  select * into v_invite
  from public.chat_invites
  where id = p_invite and user_id = auth.uid()
  for update;

  if v_invite.id is null then
    raise exception 'That invitation is no longer available.';
  end if;
  if v_invite.status <> 'pending' then
    raise exception 'You have already responded to this invitation.';
  end if;
  if not exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.status = 'approved'
  ) then
    raise exception 'Your account needs to be approved before you can join a group.';
  end if;
  if not exists (
    select 1 from public.chats c where c.id = v_invite.chat_id and coalesce(c.is_group, false)
  ) then
    raise exception 'Invitations are only for group chats.';
  end if;

  update public.chat_invites
  set status = 'accepted', responded_at = now()
  where id = v_invite.id;

  insert into public.chat_members (chat_id, user_id)
  values (v_invite.chat_id, auth.uid())
  on conflict do nothing;

  return v_invite.chat_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- 2. Inserts: self, an accepted invite, or staff
-- ---------------------------------------------------------------------------
create or replace function public.guard_chat_member_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_me uuid := auth.uid();
  v_role text;
  v_is_group boolean;
begin
  if v_me is null or new.user_id = v_me then
    return new;
  end if;

  select c.is_group into v_is_group from public.chats c where c.id = new.chat_id;
  -- Direct conversations are created by a security-definer RPC.
  if not coalesce(v_is_group, false) then
    return new;
  end if;

  select p.role into v_role from public.profiles p where p.id = v_me;
  if v_role in ('admin', 'lecturer', 'staff') then
    return new;
  end if;

  -- Only an invite the person accepted lets someone else add them.
  if exists (select 1 from public.chat_invites i
              where i.chat_id = new.chat_id
                and i.user_id = new.user_id
                and i.status = 'accepted') then
    return new;
  end if;

  raise exception 'Only staff can add members to a group. Send an invite instead.'
    using errcode = '42501';
end
$function$;

revoke all on function public.guard_chat_member_insert() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. Updates: a row never moves chat, and never changes owner
-- ---------------------------------------------------------------------------
create or replace function public.guard_chat_member_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if new.chat_id is distinct from old.chat_id
     or new.user_id is distinct from old.user_id then
    raise exception 'A membership row cannot be moved to another chat or user.'
      using errcode = '42501';
  end if;
  return new;
end
$function$;

revoke all on function public.guard_chat_member_update() from public, anon, authenticated;

drop trigger if exists chat_members_guard_update on public.chat_members;
create trigger chat_members_guard_update
before update on public.chat_members
for each row execute function public.guard_chat_member_update();

-- ---------------------------------------------------------------------------
-- 4. Chats: a group that is not invite-only needs staff
-- ---------------------------------------------------------------------------
create or replace function public.guard_chat_scope()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_me uuid := auth.uid();
  v_role text;
  v_key text;
  v_body jsonb;
begin
  -- Service-role writes (migrations, seeded rooms) carry no session.
  if v_me is null then
    return new;
  end if;

  select p.role into v_role from public.profiles p where p.id = v_me;
  if v_role in ('admin', 'lecturer', 'staff') then
    return new;
  end if;

  -- The kind of chat is not the owner's to change after it exists.
  if tg_op = 'UPDATE'
     and (new.is_group is distinct from old.is_group
          or new.group_type is distinct from old.group_type
          or new.created_by is distinct from old.created_by) then
    raise exception 'Only staff can change what kind of chat this is.'
      using errcode = '42501';
  end if;

  if not coalesce(new.is_group, false) then
    return new;
  end if;

  begin
    if left(new.last_message, 13) = '__GSU_META__:' then
      v_body := substr(new.last_message, 14)::jsonb;
    elsif left(new.last_message, 1) = '{' then
      v_body := new.last_message::jsonb;
    end if;
    v_key := v_body ->> 'accessKey';
  exception when others then
    v_key := null;
  end;

  if v_key is distinct from 'invited' then
    raise exception 'Section-wide groups are created by staff. Create a private group instead.'
      using errcode = '42501';
  end if;
  return new;
end
$function$;

revoke all on function public.guard_chat_scope() from public, anon, authenticated;

drop trigger if exists chats_guard_scope on public.chats;
create trigger chats_guard_scope
before insert or update on public.chats
for each row execute function public.guard_chat_scope();

-- ---------------------------------------------------------------------------
-- 5. Invites: the sender cannot mark their own invite accepted
-- ---------------------------------------------------------------------------
-- The insert policy only checks invited_by and can_invite_to_chat, so the
-- sender could write status = 'accepted' in the same request and walk past the
-- membership guard. Every new invite is pending, and only a group can take one.
create or replace function public.prepare_chat_invite()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_me uuid := auth.uid();
  v_is_group boolean;
begin
  if v_me is not null then
    new.invited_by := v_me;
  end if;
  new.status := 'pending';
  new.responded_at := null;

  select c.is_group into v_is_group from public.chats c where c.id = new.chat_id;
  if not coalesce(v_is_group, false) then
    raise exception 'Invitations are only for group chats.'
      using errcode = '42501';
  end if;
  return new;
end
$function$;

revoke all on function public.prepare_chat_invite() from public, anon, authenticated;

drop trigger if exists chat_invites_prepare on public.chat_invites;
create trigger chat_invites_prepare
before insert on public.chat_invites
for each row execute function public.prepare_chat_invite();
