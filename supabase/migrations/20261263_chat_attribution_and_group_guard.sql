-- Chat attribution and group membership guard (security review, 2026-12-12)
--
-- Chat was the last surface that still showed a name the sender wrote:
--   * messages.content kept the caller's senderName (and contact fields);
--   * message_reports kept the reporter's own copy of the quoted text;
--   * a non-staff caller could force-add anyone to a group, bypassing invites.
--
-- The client checks stay in place as defence in depth.

-- ---------------------------------------------------------------------------
-- 1. Messages: derive the sender name and role from the profile
-- ---------------------------------------------------------------------------
create or replace function public.prepare_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_prefix constant text := '__GSU_META__:';
  v_name text;
  v_role text;
  v_contact record;
  v_body jsonb;
begin
  if auth.uid() is not null then
    new.sender_id := auth.uid();
  end if;
  if (select count(*) from public.messages
       where sender_id = new.sender_id and created_at > now() - interval '1 minute') >= 20 then
    raise exception 'You are sending too fast. Wait a moment.';
  end if;

  select nullif(btrim(p.full_name), ''), p.role
    into v_name, v_role
    from public.profiles p
   where p.id = new.sender_id;
  if not found or new.content is null then
    return new;
  end if;

  if left(new.content, 13) = v_prefix then
    -- Fail closed: a body the browser can parse but jsonb cannot must not keep
    -- the caller's name.
    v_body := substr(new.content, 14)::jsonb;
    if not (v_body ? '__gsu') then
      return new;
    end if;
  elsif left(new.content, 1) = '{' then
    begin
      v_body := new.content::jsonb;
    exception when others then
      return new;
    end;
    if not (v_body ? '__gsu') then
      return new;
    end if;
  else
    -- Plain-text legacy row: nothing to rewrite.
    return new;
  end if;

  v_body := v_body || jsonb_build_object(
    'senderName', coalesce(v_name, 'GSU Member'),
    'senderRole', v_role
  );

  -- A shared-contact card carries a copy of the contact's details too.
  if v_body ? 'contactUid' then
    select nullif(btrim(p.full_name), '') as name,
           p.department as department,
           p.level as level,
           p.role as role,
           p.id_number as id_number
      into v_contact
      from public.profiles p
     where p.id = nullif(v_body ->> 'contactUid', '')::uuid;
    if found then
      v_body := v_body || jsonb_build_object(
        'contactName', coalesce(v_contact.name, 'GSU Member'),
        'contactDepartment', v_contact.department,
        'contactLevel', v_contact.level,
        'contactRole', v_contact.role,
        'contactIdNumber', v_contact.id_number
      );
    end if;
  end if;

  new.content := case when left(new.content, 13) = v_prefix
    then v_prefix || v_body::text
    else v_body::text end;
  return new;
end
$function$;

revoke all on function public.prepare_message() from public, anon, authenticated;

-- Repair stored messages written before this rule.
update public.messages
   set content = content
 where content like '%"senderName"%';

-- ---------------------------------------------------------------------------
-- 2. Message reports: quote the stored message, not the reporter's copy
-- ---------------------------------------------------------------------------
create or replace function public.prepare_message_report()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_content text;
  v_text text;
begin
  if new.message_id is null then
    return new;
  end if;

  select m.content into v_content
    from public.messages m
   where m.id = new.message_id
     and m.chat_id = new.chat_id;
  if v_content is null then
    return new;
  end if;

  begin
    if left(v_content, 13) = '__GSU_META__:' then
      v_text := substr(v_content, 14)::jsonb ->> 'text';
    elsif left(v_content, 1) = '{' then
      v_text := (v_content::jsonb) ->> 'text';
    end if;
  exception when others then
    v_text := null;
  end;

  new.message_text := left(coalesce(v_text, ''), 2000);
  -- The reporter files a case; only an admin update may resolve it.
  new.status := 'open';
  new.resolution_action := '';
  new.created_at := now();
  new.updated_at := now();
  return new;
end
$function$;

revoke all on function public.prepare_message_report() from public, anon, authenticated;

drop trigger if exists message_reports_prepare on public.message_reports;
create trigger message_reports_prepare
before insert on public.message_reports
for each row execute function public.prepare_message_report();

-- ---------------------------------------------------------------------------
-- 3. Group membership: only staff may add other people without an invite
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

  if exists (select 1 from public.chat_invites i
              where i.chat_id = new.chat_id and i.user_id = new.user_id) then
    return new;
  end if;

  raise exception 'Only staff can add members to a group. Send an invite instead.'
    using errcode = '42501';
end
$function$;

revoke all on function public.guard_chat_member_insert() from public, anon, authenticated;

drop trigger if exists chat_members_guard_insert on public.chat_members;
create trigger chat_members_guard_insert
before insert on public.chat_members
for each row execute function public.guard_chat_member_insert();
