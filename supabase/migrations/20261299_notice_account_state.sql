-- Only a trusted worker / cron owner may expire all users' notices.
create or replace function public.expire_stale_notices() returns integer
language plpgsql security definer set search_path='' as $fn$
declare v_count integer;
begin
 update public.announcements set status='declined', decided_at=now(),
   decline_reason='No reviewer decision within 7 days, so it expired. Send it again if it still matters.'
 where status='pending' and submitted_at < now()-interval '7 days';
 get diagnostics v_count=row_count;
 return v_count;
end $fn$;
revoke all on function public.expire_stale_notices() from public, anon, authenticated;
grant execute on function public.expire_stale_notices() to service_role;
-- Schedules under the migration owner; unlike the former browser call this works
-- without an authenticated user session.
select cron.schedule('gsu-expire-stale-notices','15 * * * *','select public.expire_stale_notices()');

create or replace function phase1_private.search_people(q text)
returns table(id uuid, full_name text, department text, level text, role text, photo_url text)
language sql stable security definer set search_path='' as $fn$
 select p.id,p.full_name,p.department,p.level,p.role,p.photo_url
 from public.profiles p
 where public.is_approved() and p.status='approved' and p.id<>auth.uid()
   and (p.expires_at is null or p.expires_at>now())
   and exists(select 1 from auth.sessions s where s.user_id=p.id and (s.not_after is null or s.not_after>now()))
   and char_length(btrim(q))>=2
   and p.full_name ilike '%' || replace(replace(btrim(q),'%',''),'_','') || '%'
 order by p.full_name limit 20
$fn$;

create or replace function public.notify_approved_notice() returns trigger
language plpgsql security definer set search_path='' as $fn$
declare tier text;
begin
 if new.approval_status<>'approved' then return new; end if;
 if tg_op='UPDATE' and old.approval_status='approved' then return new; end if;
 tier:=coalesce(new.scope_tier,new.audience_kind,'global');
 insert into public.notifications(user_id,kind,title,body,link,entity_id)
 select p.id,'notice','New notice: '||left(coalesce(new.title,'Notice'),120),
        left(coalesce(new.body,''),200),'?notice='||new.id,new.id
 from public.profiles p
 where p.status='approved' and (p.expires_at is null or p.expires_at>now())
   and exists(select 1 from auth.sessions s where s.user_id=p.id and (s.not_after is null or s.not_after>now()))
   and p.id<>coalesce(new.author_id,'00000000-0000-0000-0000-000000000000'::uuid)
   and case tier when 'faculty' then p.faculty=new.target_faculty
     when 'department' then p.department=new.target_department
     when 'level' then p.department=new.target_department and p.level=new.target_level else true end
   and public.notification_pref_allows(p.id,'notice');
 return new;
end $fn$;
