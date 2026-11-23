-- A chat's identity lives in the metadata envelope stored in chats.last_message
-- (type, accessKey, pinned text, ...). The message trigger replaced that whole
-- envelope with the new message's content, so a private group silently turned
-- into "Campus-wide group" in the header as soon as someone posted in it.
--
-- Merge the new preview into the existing envelope instead of replacing it,
-- and take the preview from the message envelope's text, not the raw JSON.

create or replace function public.on_message_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  existing text;
  merged text;
  preview text;
begin
  if new.content like '__GSU_META__:%' then
    begin
      preview := substring(new.content from 14)::jsonb->>'text';
    exception when others then
      preview := null;
    end;
    preview := coalesce(nullif(preview, ''), 'New message');
  else
    preview := coalesce(nullif(new.content, ''), '[' || coalesce(new.media_type, 'file') || ']');
  end if;
  preview := left(preview, 200);

  select last_message into existing from public.chats where id = new.chat_id;

  if existing is not null and (existing like '__GSU_META__:%' or existing like '{"__gsu":1%') then
    -- Keep every stored key (accessKey, type, pinned fields) and only move the preview forward.
    merged := jsonb_set(
      coalesce(nullif(regexp_replace(existing, '^__GSU_META__:', ''), '')::jsonb, '{}'::jsonb),
      '{lastMessageText}',
      to_jsonb(preview),
      true
    )::text;
    merged := '__GSU_META__:' || merged;
  else
    merged := preview;
  end if;

  update public.chats
    set last_message = merged,
        last_message_at = new.created_at
    where id = new.chat_id;

  update public.chat_members set unread_count = coalesce(unread_count, 0) + 1
    where chat_id = new.chat_id and user_id <> new.sender_id;

  return new;
end;
$$;
