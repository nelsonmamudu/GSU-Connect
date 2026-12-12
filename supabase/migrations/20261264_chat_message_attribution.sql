-- Chat message attribution (security review, 2026-12-12)
--
-- Chat still let the sender's own payload supply identity:
--   * senderName / senderRole were rewritten on insert only, so an edit kept
--     whatever the client sent;
--   * quoted-reply and forward credits (replyToSenderName, replyToSnippet,
--     forwardedFromName) came from the envelope;
--   * an envelope the browser can parse but jsonb cannot left the row untouched.
--
-- The trigger now runs on insert and update, derives the actor from
-- public.profiles for new.sender_id (a session value: prepare_message sets it
-- from auth.uid()), fills the quote from the stored message that reply_to_id
-- points at, drops any forward credit, and fails closed on an unparsable
-- prefixed envelope.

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
  v_body jsonb;
  v_quote record;
  v_quote_name text;
  v_quote_text text;
  v_quote_type text;
  v_contact record;
begin
  if tg_op = 'INSERT' then
    if auth.uid() is not null then
      new.sender_id := auth.uid();
    end if;
    if (select count(*) from public.messages
         where sender_id = new.sender_id and created_at > now() - interval '1 minute') >= 20 then
      raise exception 'You are sending too fast. Wait a moment.';
    end if;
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
  elsif left(new.content, 1) = '{' then
    begin
      v_body := new.content::jsonb;
    exception when others then
      -- Not JSON at all; the reader shows it as plain text, with no fields.
      return new;
    end;
    if jsonb_typeof(v_body) <> 'object' then
      return new;
    end if;
  else
    -- Plain-text legacy row: nothing to rewrite.
    return new;
  end if;

  -- Drop every attribution key the caller wrote, then write the real ones.
  v_body := (v_body
    - 'senderName' - 'senderRole' - 'forwardedFromName'
    - 'replyToSenderName' - 'replyToSnippet' - 'replyToMessageType'
    - 'contactName' - 'contactDepartment' - 'contactLevel'
    - 'contactRole' - 'contactIdNumber')
    || jsonb_build_object(
         'senderName', coalesce(v_name, 'GSU Member'),
         'senderRole', v_role
       );

  -- A quoted reply names and shows the stored message, never the sender's copy.
  if new.reply_to_id is not null then
    select m.sender_id, m.content, m.media_type
      into v_quote
      from public.messages m
     where m.id = new.reply_to_id
       and m.chat_id = new.chat_id;
    if found then
      select coalesce(nullif(btrim(p.full_name), ''), 'GSU Member')
        into v_quote_name
        from public.profiles p
       where p.id = v_quote.sender_id;

      begin
        if left(v_quote.content, 13) = v_prefix then
          v_quote_text := substr(v_quote.content, 14)::jsonb ->> 'text';
          v_quote_type := substr(v_quote.content, 14)::jsonb ->> 'messageType';
        elsif left(v_quote.content, 1) = '{' then
          v_quote_text := (v_quote.content::jsonb) ->> 'text';
          v_quote_type := (v_quote.content::jsonb) ->> 'messageType';
        else
          v_quote_text := v_quote.content;
        end if;
      exception when others then
        v_quote_text := null;
        v_quote_type := null;
      end;

      v_body := v_body || jsonb_build_object(
        'replyToSenderName', coalesce(v_quote_name, 'GSU Member'),
        'replyToSnippet', left(coalesce(v_quote_text, ''), 180),
        'replyToMessageType', coalesce(v_quote_type, 'text')
      );
    end if;
  end if;

  -- A shared-contact card carries a copy of the contact's details too.
  if v_body ? 'contactUid' then
    begin
      select nullif(btrim(p.full_name), '') as name,
             p.department as department,
             p.level as level,
             p.role as role
        into v_contact
        from public.profiles p
       where p.id = nullif(v_body ->> 'contactUid', '')::uuid;
      if found then
        v_body := v_body || jsonb_build_object(
          'contactName', coalesce(v_contact.name, 'GSU Member'),
          'contactDepartment', v_contact.department,
          'contactLevel', v_contact.level,
          'contactRole', v_contact.role
        );
      end if;
    exception when others then
      null;
    end;
  end if;

  new.content := case when left(new.content, 13) = v_prefix
    then v_prefix || v_body::text
    else v_body::text end;
  return new;
end
$function$;

revoke all on function public.prepare_message() from public, anon, authenticated;

drop trigger if exists messages_prepare on public.messages;
create trigger messages_prepare
before insert or update on public.messages
for each row execute function public.prepare_message();

-- Repair stored messages written before this rule, including rows that only
-- carry a forged quote credit.
update public.messages
   set content = content
 where content like '%"senderName"%'
    or content like '%"replyToSenderName"%'
    or content like '%"replyToSnippet"%'
    or content like '%"forwardedFromName"%'
    or content like '%"contactName"%';
