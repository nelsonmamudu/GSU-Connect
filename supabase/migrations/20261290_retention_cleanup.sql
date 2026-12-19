-- Bounded retention cleanup; the media provider worker remains disabled.
-- Existing resolved reports have unknown resolution dates and are not backdated.
alter table public.message_reports add column retention_resolved_at timestamptz;
create function phase1_private.message_report_retention_clock() returns trigger
language plpgsql security invoker set search_path='' as $fn$
begin
  if tg_op='INSERT' then
    new.retention_resolved_at := case when new.status='resolved' then now() else null end;
  elsif new.status is distinct from old.status then
    new.retention_resolved_at := case when new.status='resolved' then now() else null end;
  elsif current_user in ('anon','authenticated') and new.retention_resolved_at is distinct from old.retention_resolved_at then
    raise exception 'Resolution time is server managed';
  end if;
  return new;
end $fn$;
revoke all on function phase1_private.message_report_retention_clock() from public,anon,authenticated;
create trigger message_reports_retention_clock before insert or update on public.message_reports
for each row execute function phase1_private.message_report_retention_clock();

-- Never discard an expiring row if its known original or thumbnail cannot be
-- recorded in the disabled worker's queue. Unsupported legacy URLs are kept.
create function phase1_private.retention_queue_media(p_url text,p_owner uuid)
returns boolean language plpgsql security definer set search_path='' as $fn$
declare v_bucket text; v_provider text; v_key text; v_prefix text; v_thumb text;
begin
 if p_url is null or p_url='' then return true; end if;
 if p_owner is null then return false; end if;
 v_prefix := 'https://media.gsuconnect.com/chat-media/';
 if left(p_url,length(v_prefix))=v_prefix then
   v_bucket:='chat-media'; v_provider:='b2'; v_key:=substr(p_url,length(v_prefix)+1);
 elsif p_url !~ '^https?://' then
   v_bucket:='chat-files'; v_provider:='supabase'; v_key:=p_url;
 else return false; end if;
 if v_key !~ '^[a-zA-Z0-9_./-]+$' or length(v_key)>1024 or position('..' in v_key)>0
    or left(v_key,length(p_owner::text)+1)<>p_owner::text || '/' then return false; end if;
 if v_provider='supabase' and not exists(select 1 from storage.objects o where o.bucket_id=v_bucket and o.name=v_key and (o.owner_id=p_owner::text or o.owner=p_owner)) then return false; end if;
 perform phase1_private.queue_owned_media(p_url,p_owner,v_bucket);
 if not exists(select 1 from phase1_private.media_deletion_queue q
   where q.provider=v_provider and q.bucket=v_bucket and q.object_key=v_key and q.state in ('pending','leased')) then return false; end if;
 if v_provider='b2' then
   select a.thumb_key into v_thumb from public.media_assets a where a.key=v_bucket || '/' || v_key and a.owner=p_owner and a.bucket=v_bucket;
   if v_thumb is not null then
     if left(v_thumb,length(v_bucket)+1)<>v_bucket || '/' or not exists(
       select 1 from phase1_private.media_deletion_queue q where q.provider='b2' and q.bucket=v_bucket
        and q.object_key=substr(v_thumb,length(v_bucket)+2) and q.state in ('pending','leased')
     ) then return false; end if;
   end if;
 end if;
 return true;
end $fn$;
revoke all on function phase1_private.retention_queue_media(text,uuid) from public,anon,authenticated;

create function phase1_private.cleanup_retained_data(p_batch integer default 500)
returns jsonb language plpgsql security definer set search_path='' as $fn$
declare n_errors int; n_funnel int; n_reports int; n_notifications int;
 n_statuses int:=0; n_moments int:=0; r record; v_limit int;
begin
 v_limit:=greatest(1,least(coalesce(p_batch,500),1000));
 with candidates as (select id from public.client_errors where created_at < now()-interval '90 days' order by created_at,id for update skip locked limit v_limit)
 delete from public.client_errors x using candidates c where x.id=c.id;
 get diagnostics n_errors=row_count;
 with candidates as (select id from public.funnel_events where created_at < now()-interval '180 days' order by created_at,id for update skip locked limit v_limit)
 delete from public.funnel_events x using candidates c where x.id=c.id;
 get diagnostics n_funnel=row_count;
 with candidates as (select id from public.message_reports where status='resolved' and retention_resolved_at < now()-interval '180 days' order by retention_resolved_at,id for update skip locked limit v_limit)
 delete from public.message_reports x using candidates c where x.id=c.id;
 get diagnostics n_reports=row_count;
 with candidates as (select id from public.notifications where created_at < now()-interval '90 days' order by created_at,id for update skip locked limit v_limit)
 delete from public.notifications x using candidates c where x.id=c.id;
 get diagnostics n_notifications=row_count;
 for r in select id,user_id,media_url from public.statuses where expires_at < now()-interval '7 days' order by expires_at,id for update skip locked limit v_limit loop
   if phase1_private.retention_queue_media(r.media_url,r.user_id) then
     delete from public.statuses where id=r.id; n_statuses:=n_statuses+1;
   end if;
 end loop;
 for r in select id,author_id,media_url,poster_url from public.moments where expires_at < now()-interval '30 days' order by expires_at,id for update skip locked limit v_limit loop
   if phase1_private.retention_queue_media(r.media_url,r.author_id)
      and phase1_private.retention_queue_media(r.poster_url,r.author_id) then
     delete from public.moments where id=r.id; n_moments:=n_moments+1;
   end if;
 end loop;
 return jsonb_build_object('client_errors',n_errors,'funnel_events',n_funnel,'message_reports',n_reports,
   'notifications',n_notifications,'statuses',n_statuses,'moments',n_moments);
end $fn$;
revoke all on function phase1_private.cleanup_retained_data(integer) from public,anon,authenticated;
grant execute on function phase1_private.cleanup_retained_data(integer) to service_role;

-- The provider deletion endpoint is separate and is not scheduled here.
select cron.schedule('gsu-retention-cleanup','15 3 * * *','select phase1_private.cleanup_retained_data(500)');
-- Explicit activation is a separate owner-approved operational step.
select cron.alter_job((select jobid from cron.job where jobname='gsu-retention-cleanup'),active=>false);
