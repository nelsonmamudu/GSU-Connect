-- Enqueue private chat attachments atomically when delete-for-everyone clears
-- the message. This deliberately handles only Storage objects whose recorded
-- uploader is the message sender; forwarded, legacy and B2 media require the
-- separate ownership/reference design. No worker schedule is enabled here.
create function phase1_private.queue_deleted_message_media()
returns trigger language plpgsql security definer set search_path='' as $fn$
begin
  if not coalesce(old.is_deleted,false) and coalesce(new.is_deleted,false)
     and old.media_url is not null
     and old.media_url like old.chat_id::text || '/%'
     and position('..' in old.media_url)=0
     and position(chr(92) in old.media_url)=0
     and exists (select 1 from storage.objects o
       where o.bucket_id='chat-files' and o.name=old.media_url
         and (o.owner_id=old.sender_id::text or o.owner=old.sender_id)) then
    perform phase1_private.enqueue_media_deletion('supabase','chat-files',old.media_url);
  end if;
  return new;
end $fn$;
revoke all on function phase1_private.queue_deleted_message_media() from public,anon,authenticated;
create trigger queue_deleted_message_media
  after update of is_deleted on public.messages
  for each row execute function phase1_private.queue_deleted_message_media();
