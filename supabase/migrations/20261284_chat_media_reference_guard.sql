-- Narrow, fail-closed reference check for private chat-files jobs. Other
-- providers and buckets remain unapproved until their reference models exist.
-- A read before an external deletion is not an atomic fence against a later
-- reference or object overwrite: worker activation remains prohibited.
create function phase1_private.chat_file_referenced(p_key text)
returns boolean language sql stable security definer set search_path='' as $fn$
 select exists(select 1 from public.messages m where not coalesce(m.is_deleted,false) and position(p_key in coalesce(m.media_url,''))>0)
     or exists(select 1 from public.confessions c where position(p_key in coalesce(c.media_url,''))>0)
     or exists(select 1 from public.statuses s where position(p_key in coalesce(s.media_url,''))>0)
     or exists(select 1 from public.moments m where position(p_key in coalesce(m.media_url,''))>0 or position(p_key in coalesce(m.poster_url,''))>0)
$fn$;
revoke all on function phase1_private.chat_file_referenced(text) from public,anon,authenticated;

create or replace function phase1_private.queue_deleted_message_media()
returns trigger language plpgsql security definer set search_path='' as $fn$
begin
  if not coalesce(old.is_deleted,false) and coalesce(new.is_deleted,false)
     and old.media_url is not null and old.media_url like old.chat_id::text || '/%'
     and position('..' in old.media_url)=0 and position(chr(92) in old.media_url)=0
     and exists (select 1 from storage.objects o where o.bucket_id='chat-files' and o.name=old.media_url
         and (o.owner_id=old.sender_id::text or o.owner=old.sender_id)) then
    perform phase1_private.enqueue_media_deletion('supabase','chat-files',old.media_url);
    -- Retain the job if it is shared; the worker must check again later.
    if phase1_private.chat_file_referenced(old.media_url) then
      update phase1_private.media_deletion_queue set next_attempt_at=greatest(next_attempt_at,now()+interval '1 day')
      where provider='supabase' and bucket='chat-files' and object_key=old.media_url and state='pending';
    end if;
  end if;
  return new;
end $fn$;

create function public.media_deletion_preflight(p_id bigint,p_lease uuid)
returns boolean language sql stable security definer set search_path='' as $fn$
 select coalesce((select q.provider='supabase' and q.bucket='chat-files'
   and not phase1_private.chat_file_referenced(q.object_key)
   from phase1_private.media_deletion_queue q
   where q.id=p_id and q.lease_id=p_lease and q.state='leased' and q.lease_until>now()),false)
$fn$;
revoke all on function public.media_deletion_preflight(bigint,uuid) from public,anon,authenticated;
grant execute on function public.media_deletion_preflight(bigint,uuid) to service_role;
