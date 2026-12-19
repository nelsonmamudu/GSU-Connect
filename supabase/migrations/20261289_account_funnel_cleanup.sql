create or replace function phase1_private.prepare_account_lifecycle(p_user uuid, p_sentinel uuid)
returns void language plpgsql security definer set search_path='' as $fn$
begin
  -- Preserve queue entries before content or metadata cascades erase their keys.
  perform phase1_private.queue_owned_media(p.photo_url, p_user, 'avatars')
    from public.profiles p where p.id = p_user;
  perform phase1_private.queue_owned_media(a.media_url, p_user, 'notice-attachments')
    from public.announcements a where a.author_id = p_user;
  perform phase1_private.queue_owned_media('https://media.gsuconnect.com/' || a.key, p_user, a.bucket)
    from public.media_assets a where a.owner = p_user and a.bucket in ('avatars','chat-media','resources');
  -- Queue known B2 uploads even when variant metadata was never recorded.
  -- Referenced retained content remains deferred; the worker stays disabled.
  perform phase1_private.queue_owned_media(c.media_url,p_user,'chat-media')
    from public.confessions c where c.author_id=p_user;
  perform phase1_private.queue_owned_media(m.media_url,p_user,'chat-media')
    from public.messages m where m.sender_id=p_user;
  perform phase1_private.queue_owned_media(r.file_url,p_user,'resources')
    from public.resources r where r.uploaded_by=p_user;
  perform phase1_private.queue_owned_media(image.url,p_user,'chat-media')
    from public.marketplace_listings m cross join lateral unnest(coalesce(m.images,array[]::text[])) image(url)
   where m.seller_id=p_user;
  -- Existing private uploads can be addressed by chat rather than user ID.
  -- Only catalog objects explicitly owned by this account are selected.
  perform phase1_private.enqueue_media_deletion('supabase', o.bucket_id, o.name)
    from storage.objects o
   where o.bucket_id in ('avatars','chat-media','resources','chat-files','notice-attachments')
     and (o.owner_id = p_user::text or o.owner = p_user)
     and length(o.name) between 1 and 1024 and left(o.name,1) <> '/'
     and position(chr(92) in o.name)=0 and position('..' in o.name)=0;

  -- Delete owned content while author attribution and media metadata still exist.
  delete from public.confessions where author_id=p_user and post_as='anonymous';
  delete from public.moments where author_id=p_user;
  delete from public.statuses where user_id=p_user;
  delete from public.message_reports where reporter_id=p_user;
  delete from public.funnel_events where user_id=p_user;
  delete from phase1_private.confession_comment_reports where reporter_id=p_user;
  delete from phase1_private.confession_reports where reporter_id=p_user;
  -- Keep other people's replies intact instead of cascading them away.
  update phase1_private.confession_comments
     set author_id=p_sentinel, body='[deleted]', status='removed'
   where author_id=p_user;
  update public.announcements set media_url=null, media_type=null
   where author_id=p_user and media_url is not null;

end $fn$;
revoke all on function phase1_private.prepare_account_lifecycle(uuid,uuid) from public,anon,authenticated;

