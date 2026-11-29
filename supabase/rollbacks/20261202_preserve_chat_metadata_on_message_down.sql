-- Rollback for 20261202_preserve_chat_metadata_on_message.sql
-- Restores the previous message trigger function exactly as it was captured on 2026-11-23.

create or replace function public.on_message_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.chats
    set last_message = left(coalesce(nullif(new.content, ''), '[' || coalesce(new.media_type, 'file') || ']'), 200),
        last_message_at = new.created_at
    where id = new.chat_id;
  update public.chat_members set unread_count = coalesce(unread_count, 0) + 1
    where chat_id = new.chat_id and user_id <> new.sender_id;
  return new;
end;
$$;
