-- Queue known owned objects inside the row mutation transaction. External
-- deletion remains disabled: no SQL preflight can fence an already-issued B2
-- presigned PUT or an independent Storage write.
create function phase1_private.media_key_referenced(p_key text)
returns boolean language sql stable security definer set search_path = '' as $fn$
  select exists(select 1 from public.messages x where not coalesce(x.is_deleted,false) and position(p_key in coalesce(x.media_url,'') || coalesce(x.content,''))>0)
      or exists(select 1 from public.confessions x where position(p_key in coalesce(x.media_url,''))>0)
      or exists(select 1 from public.statuses x where position(p_key in coalesce(x.media_url,''))>0)
      or exists(select 1 from public.moments x where position(p_key in coalesce(x.media_url,'') || coalesce(x.poster_url,''))>0)
      or exists(select 1 from public.profiles x where position(p_key in coalesce(x.photo_url,''))>0)
      or exists(select 1 from public.resources x where position(p_key in coalesce(x.file_url,''))>0)
      or exists(select 1 from public.marketplace_listings x where position(p_key in coalesce(array_to_string(x.images,' '),''))>0)
      or exists(select 1 from public.announcements x where position(p_key in coalesce(x.media_url,''))>0)
$fn$;
revoke all on function phase1_private.media_key_referenced(text) from public, anon, authenticated;

create function phase1_private.queue_owned_media(p_url text, p_owner uuid, p_bucket text)
returns void language plpgsql security definer set search_path = '' as $fn$
declare
  v_key text; v_thumb text; v_prefix text; v_provider text; v_shared boolean;
begin
  if p_url is null or p_owner is null then return; end if;
  v_prefix := 'https://media.gsuconnect.com/' || p_bucket || '/';
  if p_bucket in ('avatars','chat-media','resources') and left(p_url,length(v_prefix))=v_prefix then
    v_key := substr(p_url,length(v_prefix)+1); v_provider := 'b2';
  elsif p_bucket in ('chat-files','notice-attachments') and p_url !~ '^https?://' then
    v_key := p_url; v_provider := 'supabase';
  else
    return;
  end if;
  -- Reject ambiguous URLs, encoded delimiters and paths outside the author's
  -- own upload prefix. Do not infer that a caller-controlled URL is owned.
  if v_key !~ '^[a-zA-Z0-9_./-]+$' or length(v_key)>1024
     or position('..' in v_key)>0 or left(v_key,length(p_owner::text)+1)<>p_owner::text || '/' then return; end if;
  if v_provider='supabase' and not exists(select 1 from storage.objects o where o.bucket_id=p_bucket and o.name=v_key and (o.owner_id=p_owner::text or o.owner=p_owner)) then return; end if;
  perform phase1_private.enqueue_media_deletion(v_provider,p_bucket,v_key);
  v_shared := phase1_private.media_key_referenced(v_key);
  if v_shared then
    update phase1_private.media_deletion_queue set next_attempt_at=greatest(next_attempt_at,now()+interval '1 day')
     where provider=v_provider and bucket=p_bucket and object_key=v_key and state='pending';
  end if;
  if v_provider='b2' then
    select a.thumb_key into v_thumb from public.media_assets a
     where a.key=p_bucket || '/' || v_key and a.owner=p_owner and a.bucket=p_bucket;
    if v_thumb is not null and left(v_thumb,length(p_bucket)+1)=p_bucket || '/' then
      v_thumb := substr(v_thumb,length(p_bucket)+2);
      if v_thumb ~ '^[a-zA-Z0-9_./-]+$' and length(v_thumb)<=1024 and position('..' in v_thumb)=0
         and left(v_thumb,length(p_owner::text)+1)=p_owner::text || '/' then
        perform phase1_private.enqueue_media_deletion('b2',p_bucket,v_thumb);
        if v_shared or phase1_private.media_key_referenced(v_thumb) then
          update phase1_private.media_deletion_queue set next_attempt_at=greatest(next_attempt_at,now()+interval '1 day')
           where provider='b2' and bucket=p_bucket and object_key=v_thumb and state='pending';
        end if;
      end if;
    end if;
  end if;
end $fn$;
revoke all on function phase1_private.queue_owned_media(text,uuid,text) from public, anon, authenticated;

create function phase1_private.queue_content_media() returns trigger
language plpgsql security definer set search_path = '' as $fn$
declare v_url text;
begin
  if tg_table_name='profiles' then
    if old.photo_url is distinct from new.photo_url then
      perform phase1_private.queue_owned_media(old.photo_url,old.id,'avatars');
    end if;
    return new;
  elsif tg_table_name='confessions' then
    perform phase1_private.queue_owned_media(old.media_url,old.author_id,'chat-media');
    perform phase1_private.queue_owned_media(old.media_url,old.author_id,'chat-files');
  elsif tg_table_name='statuses' then
    perform phase1_private.queue_owned_media(old.media_url,old.user_id,'chat-media');
    perform phase1_private.queue_owned_media(old.media_url,old.user_id,'chat-files');
  elsif tg_table_name='resources' then
    perform phase1_private.queue_owned_media(old.file_url,old.uploaded_by,'resources');
  elsif tg_table_name='marketplace_listings' then
    foreach v_url in array coalesce(old.images,array[]::text[]) loop
      perform phase1_private.queue_owned_media(v_url,old.seller_id,'chat-media');
    end loop;
  elsif tg_table_name='announcements' then
    perform phase1_private.queue_owned_media(old.media_url,old.author_id,'notice-attachments');
  elsif tg_table_name='moments' then
    foreach v_url in array array[old.media_url,old.poster_url] loop
      perform phase1_private.queue_owned_media(v_url,old.author_id,'chat-media');
      perform phase1_private.queue_owned_media(v_url,old.author_id,'chat-files');
    end loop;
  end if;
  return old;
end $fn$;
revoke all on function phase1_private.queue_content_media() from public, anon, authenticated;
create trigger queue_confession_media after delete on public.confessions for each row execute function phase1_private.queue_content_media();
create trigger queue_status_media after delete on public.statuses for each row execute function phase1_private.queue_content_media();
create trigger queue_resource_media after delete on public.resources for each row execute function phase1_private.queue_content_media();
create trigger queue_marketplace_media after delete on public.marketplace_listings for each row execute function phase1_private.queue_content_media();
create trigger queue_notice_media after delete on public.announcements for each row execute function phase1_private.queue_content_media();
create trigger queue_moment_media after delete on public.moments for each row execute function phase1_private.queue_content_media();
create trigger queue_avatar_media after update of photo_url on public.profiles for each row execute function phase1_private.queue_content_media();

-- Fail closed for every provider until a generation-aware fence covers new
-- references and provider writes. Existing read-only preflight was racy.
create or replace function public.media_deletion_preflight(p_id bigint,p_lease uuid)
returns boolean language sql stable security definer set search_path='' as $fn$
 select false
$fn$;
