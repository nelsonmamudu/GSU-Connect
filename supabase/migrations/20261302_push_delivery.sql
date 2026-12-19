-- Per-device outcomes are private; a leased processing row can be retried after
-- an ambiguous crash. Delivery is at-least-once, not exactly-once.
alter table public.notifications add column push_delivery_state text not null default 'pending' check(push_delivery_state in ('pending','processing','delivered','retryable_failure','permanent_failure'));
create table phase1_private.push_delivery (
 notification_id uuid not null references public.notifications(id) on delete cascade,
 token text not null,
 state text not null default 'pending' check(state in ('pending','processing','delivered','retryable_failure','permanent_failure')),
 lease uuid, lease_until timestamptz, updated_at timestamptz not null default now(),
 primary key(notification_id,token)
);
revoke all on phase1_private.push_delivery from public,anon,authenticated;
alter table phase1_private.push_delivery enable row level security;

create function public.prepare_push_device(p_notification uuid,p_token text) returns void
language sql security definer set search_path='' as $fn$
 insert into phase1_private.push_delivery(notification_id,token)
 select n.id,d.token from public.notifications n join public.push_devices d on d.user_id=n.user_id
 where n.id=p_notification and d.token=p_token and d.enabled on conflict do nothing
$fn$;
revoke all on function public.prepare_push_device(uuid,text) from public,anon,authenticated;
grant execute on function public.prepare_push_device(uuid,text) to service_role;
create function public.claim_push_device(p_notification uuid,p_token text) returns uuid
language plpgsql security definer set search_path='' as $fn$
declare v_lease uuid:=gen_random_uuid(); v_claim uuid;
begin
 if not exists(select 1 from public.notifications n join public.push_devices d on d.user_id=n.user_id where n.id=p_notification and d.token=p_token and d.enabled) then return null; end if;
 insert into phase1_private.push_delivery(notification_id,token) values(p_notification,p_token) on conflict do nothing;
 update phase1_private.push_delivery set state='processing',lease=v_lease,lease_until=now()+interval '2 minutes',updated_at=now()
 where notification_id=p_notification and token=p_token and (state in ('pending','retryable_failure') or (state='processing' and lease_until<now())) returning lease into v_claim;
 if v_claim is not null then update public.notifications set push_delivery_state=case when pushed_at is not null then 'delivered' else 'processing' end where id=p_notification; end if;
 return v_claim;
end $fn$;
create function public.finish_push_device(p_notification uuid,p_token text,p_lease uuid,p_state text) returns boolean
language plpgsql security definer set search_path='' as $fn$
begin
 if p_state not in ('delivered','retryable_failure','permanent_failure') then raise exception 'Invalid push state'; end if;
 update phase1_private.push_delivery set state=p_state,lease=null,lease_until=null,updated_at=now()
 where notification_id=p_notification and token=p_token and state='processing' and lease=p_lease;
 if not found then return false; end if;
 update public.notifications set pushed_at=case when p_state='delivered' then coalesce(pushed_at,now()) else pushed_at end,
 push_delivery_state=case when p_state='delivered' or pushed_at is not null then 'delivered' else p_state end where id=p_notification;
 return true;
end $fn$;
create function public.mark_push_no_devices(p_notification uuid) returns void
language sql security definer set search_path='' as $fn$
 update public.notifications set push_delivery_state='retryable_failure' where id=p_notification and pushed_at is null
$fn$;
revoke all on function public.mark_push_no_devices(uuid) from public,anon,authenticated;
grant execute on function public.mark_push_no_devices(uuid) to service_role;
revoke all on function public.claim_push_device(uuid,text) from public,anon,authenticated;
revoke all on function public.finish_push_device(uuid,text,uuid,text) from public,anon,authenticated;
grant execute on function public.claim_push_device(uuid,text),public.finish_push_device(uuid,text,uuid,text) to service_role;

-- Disable scheduling until the matching push-send worker has been deployed.
-- This prevents an older worker from setting pushed_at on failures.
select cron.alter_job((select jobid from cron.job where jobname='gsu-push-dispatch'),active=>false);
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
   where (n.pushed_at is null or exists(select 1 from phase1_private.push_delivery d where d.notification_id=n.id and (d.state in ('pending','retryable_failure') or (d.state='processing' and d.lease_until<now()))))
     and coalesce(np.push_enabled,true) and not public.notification_quiet_now(np.quiet_hours_start,np.quiet_hours_end)
   order by n.created_at limit greatest(1,least(coalesce(p_limit,100),500))
 ) s;
 if v_ids is null then return 0; end if;
 perform net.http_post(url:=v_url,headers:=jsonb_build_object('Content-Type','application/json','Authorization','Bearer '||v_token),body:=jsonb_build_object('notification_ids',to_jsonb(v_ids)),timeout_milliseconds:=10000);
 return cardinality(v_ids);
end $fn$;
