-- Chat membership authorisation (security review, 2026-12-12)
--
-- 20261263 guarded INSERTs only, and it accepted any invite row. These gaps
-- stayed open:
--   1. a member could move their own chat_members row into another chat;
--   2. a pending invite the group owner minted was enough to be added;
--   3. an accepted invite was never used up, so it worked again later;
--   4. the audience columns stayed writable after the room existed;
--   5. the group kind and the pinned-card names came from an envelope the
--      caller wrote.
--
-- Joining a group now needs a membership row a person created for themselves or
-- an invite they accepted and that acceptance is consumed. Staff keep the
-- provisioning path. A row never changes its chat or its user. A non-staff
-- group is always invite-only, and its pinned card is named from the pinned
-- message and from the session.

-- ---------------------------------------------------------------------------
-- 1. A redeemed invite is used up
-- ---------------------------------------------------------------------------
alter table public.chat_invites
  add column if not exists consumed_at timestamp with time zone;

-- Every invite that was already accepted may have been replayed; retire them.
update public.chat_invites
   set consumed_at = coalesce(responded_at, now())
 where status = 'accepted'
   and consumed_at is null;

-- ---------------------------------------------------------------------------
-- 2. accept_chat_invite: accept, add the member, then consume the invite
-- ---------------------------------------------------------------------------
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

  -- One acceptance, one join.
  update public.chat_invites
  set consumed_at = now()
  where id = v_invite.id;

  return v_invite.chat_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- 3. Inserts: self, a fresh accepted invite, or staff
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

  -- Only an invite the person accepted, and that no one has used yet.
  if exists (select 1 from public.chat_invites i
              where i.chat_id = new.chat_id
                and i.user_id = new.user_id
                and i.status = 'accepted'
                and i.consumed_at is null) then
    return new;
  end if;

  raise exception 'Only staff can add members to a group. Send an invite instead.'
    using errcode = '42501';
end
$function$;

revoke all on function public.guard_chat_member_insert() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 4. Updates: a row never moves chat, and never changes owner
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
-- 5. Chats: kind, audience and pinned card are decided on the server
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
  v_prefix constant text := '__GSU_META__:';
  v_body jsonb;
  v_has_prefix boolean;
  v_pin_sender text;
  v_me_name text;
  v_preview_sender text;
  v_owner boolean;
  v_msg_content text;
  v_msg_text text;
  v_key_name text;
  v_staff boolean;
  v_old_key text;
begin
  -- Service-role writes (migrations, seeded rooms) carry no session.
  if v_me is null then
    return new;
  end if;

  select p.role, coalesce(nullif(btrim(p.full_name), ''), 'GSU Member')
    into v_role, v_me_name
    from public.profiles p
   where p.id = v_me;

  -- The owner, the kind and the audience are fixed for everyone below admin.
  if tg_op = 'UPDATE' then
    if new.created_by is distinct from old.created_by
       and coalesce(v_role, '') <> 'admin' then
      raise exception 'Only an admin can change who owns this chat.'
        using errcode = '42501';
    end if;
    if (new.is_group is distinct from old.is_group
        or new.group_type is distinct from old.group_type
        or new.department is distinct from old.department
        or new.level is distinct from old.level
        or new.grad_year is distinct from old.grad_year)
       and coalesce(v_role, '') <> 'admin' then
      raise exception 'Only an admin can change what kind of chat this is.'
        using errcode = '42501';
    end if;
    if new.name is distinct from old.name
       and coalesce(v_role, '') <> 'admin'
       and lower(coalesce(new.name, '')) ~
         '(^|[^a-z0-9])gsu([^a-z0-9]*)(connect|official)|official([^a-z0-9]*)gsu|(^|[^a-z0-9])(admin|moderator|support|security)([^a-z0-9]|$)' then
      raise exception 'That name looks official. Choose a name clearly tied to your own group.';
    end if;
  end if;

  -- Staff keep their room-kind rights below, but the card and preview rebuild
  -- still runs for them: their name on a card is not proof either.
  v_staff := coalesce(v_role, '') in ('admin', 'lecturer', 'staff');

  if not coalesce(new.is_group, false) then
    return new;
  end if;

  -- Only the person who created the room may pin its kind and audience. A
  -- member who only sends a message updates the preview and nothing else.
  v_owner := not v_staff and (tg_op = 'INSERT' or new.created_by = v_me);
  if v_owner then
    new.group_type := 'custom';
    new.department := null;
    new.level := null;
    new.grad_year := null;
  end if;

  if new.last_message is null then
    return new;
  end if;

  v_has_prefix := left(new.last_message, 13) = v_prefix;
  begin
    if v_has_prefix then
      v_body := substr(new.last_message, 14)::jsonb;
    elsif left(new.last_message, 1) = '{' then
      v_body := new.last_message::jsonb;
    else
      return new;
    end if;
  exception when others then
    -- Fail closed for anything the reader would parse as an envelope. This is
    -- where a body the browser accepts but jsonb rejects used to slip by.
    if v_has_prefix or left(new.last_message, 10) = '{"__gsu":1' then
      raise exception 'Invalid chat metadata.';
    end if;
    return new;
  end;

  if jsonb_typeof(v_body) <> 'object' then
    return new;
  end if;

  -- Drop every copy of a name, sender or role the caller wrote. Only the keys
  -- below, rebuilt from stored rows, survive.
  for v_key_name in select jsonb_object_keys(v_body) loop
    if v_key_name ~* '(name|sender|role|by)$' then
      v_body := v_body - v_key_name;
    end if;
  end loop;

  if v_owner then
    v_body := v_body || jsonb_build_object('accessKey', 'invited');
  elsif not v_staff and tg_op = 'UPDATE' then
    -- A member cannot relabel someone else's room. Keep the stored key.
    begin
      if left(old.last_message, 13) = v_prefix then
        v_old_key := substr(old.last_message, 14)::jsonb ->> 'accessKey';
      elsif left(old.last_message, 1) = '{' then
        v_old_key := (old.last_message::jsonb) ->> 'accessKey';
      end if;
    exception when others then
      v_old_key := null;
    end;
    if v_old_key is not null then
      v_body := v_body || jsonb_build_object('accessKey', v_old_key);
    end if;
  end if;

  -- The pinned card names the real sender of the pinned message and the real
  -- person who pinned it.
  if v_body ? 'pinnedMessageSender' or v_body ? 'pinnedByName' then
    if new.pinned_message_id is null then
      v_body := v_body - 'pinnedMessageSender' - 'pinnedBy' - 'pinnedByName';
    else
      select m.content, coalesce(nullif(btrim(p.full_name), ''), 'GSU Member')
        into v_msg_content, v_pin_sender
        from public.messages m
        join public.profiles p on p.id = m.sender_id
       where m.id = new.pinned_message_id
         and m.chat_id = new.id;
      -- Name and words come from the same stored row.
      begin
        if left(v_msg_content, 13) = v_prefix then
          v_msg_text := substr(v_msg_content, 14)::jsonb ->> 'text';
        elsif left(v_msg_content, 1) = '{' then
          v_msg_text := (v_msg_content::jsonb) ->> 'text';
        else
          v_msg_text := v_msg_content;
        end if;
      exception when others then
        v_msg_text := null;
      end;
      v_body := v_body || jsonb_build_object(
        'pinnedMessageText', left(coalesce(v_msg_text, ''), 180),
        'pinnedMessageSender', coalesce(v_pin_sender, 'GSU Member'),
        'pinnedBy', v_me,
        'pinnedByName', v_me_name
      );
    end if;
  end if;

  -- The chat-list preview names the sender of the newest stored message.
  if tg_op = 'UPDATE' then
    select m.content, coalesce(nullif(btrim(p.full_name), ''), 'GSU Member')
      into v_msg_content, v_preview_sender
      from public.messages m
      join public.profiles p on p.id = m.sender_id
     where m.chat_id = new.id
     order by m.created_at desc
     limit 1;
    if found then
      begin
        if left(v_msg_content, 13) = v_prefix then
          v_msg_text := substr(v_msg_content, 14)::jsonb ->> 'text';
        elsif left(v_msg_content, 1) = '{' then
          v_msg_text := (v_msg_content::jsonb) ->> 'text';
        else
          v_msg_text := v_msg_content;
        end if;
      exception when others then
        v_msg_text := null;
      end;
      v_body := v_body || jsonb_build_object('lastMessageSender', v_preview_sender);
      if v_msg_text is not null then
        v_body := v_body || jsonb_build_object('lastMessageText', left(v_msg_text, 180));
      end if;
    else
      v_body := v_body - 'lastMessageSender' - 'lastMessageText';
    end if;
  end if;

  if tg_op = 'INSERT' and v_owner then
    -- The intro line is written by the person creating the room.
    v_body := v_body || jsonb_build_object('lastMessageSender', v_me_name);
  end if;

  new.last_message := case when v_has_prefix
    then v_prefix || v_body::text
    else v_body::text end;
  return new;
end
$function$;

revoke all on function public.guard_chat_scope() from public, anon, authenticated;

drop trigger if exists chats_guard_scope on public.chats;
create trigger chats_guard_scope
before insert or update on public.chats
for each row execute function public.guard_chat_scope();

-- ---------------------------------------------------------------------------
-- 6. Invites: the sender cannot mark their own invite accepted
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
  new.consumed_at := null;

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
