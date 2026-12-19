-- A caller must be approved with an active session; recipients need not be signed in.
create or replace function phase1_private.search_people(q text)
returns table(id uuid, full_name text, department text, level text, role text, photo_url text)
language sql stable security definer set search_path='' as $fn$
 select p.id,p.full_name,p.department,p.level,p.role,p.photo_url
 from public.profiles p
 where public.is_approved() and p.status='approved' and p.id<>auth.uid()
   and (p.expires_at is null or p.expires_at>now())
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
   and p.id<>coalesce(new.author_id,'00000000-0000-0000-0000-000000000000'::uuid)
   and case tier when 'faculty' then p.faculty=new.target_faculty
     when 'department' then p.department=new.target_department
     when 'level' then p.department=new.target_department and p.level=new.target_level else true end
   and public.notification_pref_allows(p.id,'notice');
 return new;
end $fn$;

-- A claim counts as an attempt, including an ambiguous worker crash. Device
-- deadlines are separate so one failure cannot delay another device.
alter table phase1_private.push_delivery add column attempts integer not null default 0 check (attempts between 0 and 5);
alter table phase1_private.push_delivery add column next_attempt_at timestamptz not null default now();

create function phase1_private.refresh_push_state(p_notification uuid) returns void
language sql security definer set search_path='' as $fn$
 update public.notifications n set
  push_delivery_state=case when n.pushed_at is not null then 'delivered'
    when exists(select 1 from phase1_private.push_delivery d join public.push_devices dev on dev.token=d.token and dev.user_id=n.user_id and dev.enabled where d.notification_id=n.id and d.state in ('pending','processing','retryable_failure')) then 'retryable_failure'
    else 'permanent_failure' end,
  next_push_attempt_at=coalesce((select min(case when d.state='processing' then d.lease_until else d.next_attempt_at end) from phase1_private.push_delivery d join public.push_devices dev on dev.token=d.token and dev.user_id=n.user_id and dev.enabled where d.notification_id=n.id and d.state in ('pending','processing','retryable_failure')),now())
 where n.id=p_notification
$fn$;
revoke all on function phase1_private.refresh_push_state(uuid) from public,anon,authenticated;

create or replace function public.claim_push_device(p_notification uuid,p_token text) returns uuid
language plpgsql security definer set search_path='' as $fn$
declare v_lease uuid:=gen_random_uuid(); v_claim uuid;
begin
 perform 1 from public.notifications where id=p_notification for update;
 if not exists(select 1 from public.notifications n join public.push_devices d on d.user_id=n.user_id where n.id=p_notification and d.token=p_token and d.enabled) then return null; end if;
 insert into phase1_private.push_delivery(notification_id,token) values(p_notification,p_token) on conflict do nothing;
 update phase1_private.push_delivery set state='permanent_failure',lease=null,lease_until=null,updated_at=now()
 where notification_id=p_notification and token=p_token and state='processing' and lease_until<=now() and attempts>=5;
 update phase1_private.push_delivery set state='processing',attempts=attempts+1,lease=v_lease,lease_until=now()+interval '2 minutes',updated_at=now()
 where notification_id=p_notification and token=p_token and attempts<5
   and ((state in ('pending','retryable_failure') and next_attempt_at<=now()) or (state='processing' and lease_until<=now())) returning lease into v_claim;
 perform phase1_private.refresh_push_state(p_notification);
 return v_claim;
end $fn$;

create or replace function public.finish_push_device(p_notification uuid,p_token text,p_lease uuid,p_state text) returns boolean
language plpgsql security definer set search_path='' as $fn$
begin
 if p_state is null or p_state not in ('delivered','retryable_failure','permanent_failure') then raise exception 'Invalid push state'; end if;
 perform 1 from public.notifications where id=p_notification for update;
 update phase1_private.push_delivery set
   state=case when p_state='retryable_failure' and attempts>=5 then 'permanent_failure' else p_state end,
   next_attempt_at=case when p_state='retryable_failure' and attempts<5 then now()+case attempts when 1 then interval '1 minute' when 2 then interval '5 minutes' when 3 then interval '30 minutes' else interval '2 hours' end else now() end,
   lease=null,lease_until=null,updated_at=now()
 where notification_id=p_notification and token=p_token and state='processing' and lease=p_lease and lease_until>now();
 if not found then return false; end if;
 if p_state='delivered' then update public.notifications set pushed_at=coalesce(pushed_at,now()) where id=p_notification; end if;
 perform phase1_private.refresh_push_state(p_notification);
 return true;
end $fn$;

-- No enabled device is a terminal outcome, not an endlessly retried send.
create or replace function public.mark_push_no_devices(p_notification uuid) returns void
language sql security definer set search_path='' as $fn$
 update public.notifications n set push_delivery_state='permanent_failure' where n.id=p_notification and n.pushed_at is null
 and not exists(select 1 from public.push_devices d where d.user_id=n.user_id and d.enabled)
$fn$;

create or replace function public.push_dispatch(p_limit integer default 100) returns integer
language plpgsql security definer set search_path='' as $fn$
declare v_url text; v_token text; v_ids uuid[];
begin
 begin
  select decrypted_secret into v_url from vault.decrypted_secrets where name='push_function_url' limit 1;
  select decrypted_secret into v_token from vault.decrypted_secrets where name='push_function_token' limit 1;
 exception when undefined_table or invalid_schema_name then return 0; end;
 if coalesce(v_url,'')='' or coalesce(v_token,'')='' then return 0; end if;
 select array_agg(s.id) into v_ids from (
   select n.id from public.notifications n left join public.notification_preferences np on np.user_id=n.user_id
   where n.next_push_attempt_at<=now() and
     ((n.pushed_at is null and n.push_delivery_state = 'pending') or exists(
       select 1 from phase1_private.push_delivery d join public.push_devices dev on dev.token=d.token and dev.user_id=n.user_id and dev.enabled where d.notification_id=n.id and
       ((d.state in ('pending','retryable_failure') and d.next_attempt_at<=now()) or (d.state='processing' and d.lease_until<=now()))))
     and coalesce(np.push_enabled,true) and not public.notification_quiet_now(np.quiet_hours_start,np.quiet_hours_end)
   order by n.created_at limit greatest(1,least(coalesce(p_limit,100),500))
 ) s;
 if v_ids is null then return 0; end if;
 update public.notifications set next_push_attempt_at=now()+interval '2 minutes' where id=any(v_ids);
 perform net.http_post(url:=v_url,headers:=jsonb_build_object('Content-Type','application/json','Authorization','Bearer '||v_token),body:=jsonb_build_object('notification_ids',to_jsonb(v_ids)),timeout_milliseconds:=10000);
 return cardinality(v_ids);
end $fn$;
