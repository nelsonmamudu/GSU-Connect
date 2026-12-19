-- Preserve all existing account-deletion guard logic and add transactional
-- cleanup immediately before the final auth.users deletion.
create function phase1_private.prepare_account_lifecycle(p_user uuid, p_sentinel uuid)
returns void language plpgsql security definer set search_path='' as $fn$
begin
  -- Preserve queue entries before content or metadata cascades erase their keys.
  perform phase1_private.queue_owned_media(p.photo_url, p_user, 'avatars')
    from public.profiles p where p.id = p_user;
  perform phase1_private.queue_owned_media(a.media_url, p_user, 'notice-attachments')
    from public.announcements a where a.author_id = p_user;
  perform phase1_private.queue_owned_media('https://media.gsuconnect.com/' || a.key, p_user, a.bucket)
    from public.media_assets a where a.owner = p_user and a.bucket in ('avatars','chat-media','resources');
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

do $migration$
declare
  definition text := pg_get_functiondef('phase1_private.delete_own_account(uuid)'::regprocedure);
  marker constant text := 'delete from auth.users where id = v_id;';
begin
  if position(marker in definition)=0 or position('prepare_account_lifecycle' in definition)>0
     or (length(definition)-length(replace(definition,marker,'')))/length(marker)<>1 then
    raise exception 'Unexpected account-deletion function; manual review required';
  end if;
  execute replace(definition,marker,
    'perform phase1_private.prepare_account_lifecycle(v_id, v_sentinel); ' || marker);
end $migration$;

create or replace function public.anonymize_expired_accounts()
returns integer language plpgsql security definer set search_path = '' as $fn$
declare n integer;
begin
  -- An expired pending/rejected identity inferred as staff from staff_id or
  -- level must leave the review workflow before its identifiers are cleared.
  -- Keep the existing staff reclassification guard in force.
  update public.profiles p set status='suspended'
   where p.expires_at < now() - interval '90 days' and p.anonymized_at is null
     and p.status in ('pending','rejected') and phase1_private.staff(p)
     and p.role not in ('staff','lecturer');
  delete from public.account_recovery where user_id in (
    select id from public.profiles where expires_at < now() - interval '90 days' and anonymized_at is null
  );
  delete from phase1_private.verified_recovery where user_id in (
    select id from public.profiles where expires_at < now() - interval '90 days' and anonymized_at is null
  );
  delete from public.public_lookups where owner_id in (
    select id from public.profiles where expires_at < now() - interval '90 days' and anonymized_at is null
  );
  update public.profiles set full_name='Former student', phone=null, matric_no=null, staff_id=null,
    email='expired+' || id::text || '@invalid.local', photo_url=null, avatar_id=null, id_card_path=null,
    department=null, level=null, grad_year=null, study_courses='{}'::text[], study_bio=null, anonymized_at=now()
  where expires_at < now() - interval '90 days' and anonymized_at is null;
  get diagnostics n = row_count;
  return n;
end $fn$;
