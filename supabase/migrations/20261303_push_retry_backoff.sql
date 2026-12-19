-- Avoid a no-device or temporarily failing recipient starving the queue.
alter table public.notifications add column next_push_attempt_at timestamptz not null default now();
create or replace function public.finish_push_device(p_notification uuid,p_token text,p_lease uuid,p_state text) returns boolean
language plpgsql security definer set search_path='' as $fn$
begin
 if p_state not in ('delivered','retryable_failure','permanent_failure') then raise exception 'Invalid push state'; end if;
 update phase1_private.push_delivery set state=p_state,lease=null,lease_until=null,updated_at=now()
 where notification_id=p_notification and token=p_token and state='processing' and lease=p_lease;
 if not found then return false; end if;
 update public.notifications set pushed_at=case when p_state='delivered' then coalesce(pushed_at,now()) else pushed_at end,
 push_delivery_state=case when p_state='delivered' or pushed_at is not null then 'delivered' else p_state end,
 next_push_attempt_at=case when p_state='retryable_failure' then now()+interval '1 minute' else now() end where id=p_notification;
 return true;
end $fn$;
create or replace function public.mark_push_no_devices(p_notification uuid) returns void
language sql security definer set search_path='' as $fn$
 update public.notifications set push_delivery_state='retryable_failure', next_push_attempt_at=now()+interval '1 minute' where id=p_notification and pushed_at is null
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
   where n.next_push_attempt_at<=now() and (n.pushed_at is null or exists(select 1 from phase1_private.push_delivery d where d.notification_id=n.id and (d.state in ('pending','retryable_failure') or (d.state='processing' and d.lease_until<now()))))
     and coalesce(np.push_enabled,true) and not public.notification_quiet_now(np.quiet_hours_start,np.quiet_hours_end)
   order by n.created_at limit greatest(1,least(coalesce(p_limit,100),500))
 ) s;
 if v_ids is null then return 0; end if;
 perform net.http_post(url:=v_url,headers:=jsonb_build_object('Content-Type','application/json','Authorization','Bearer '||v_token),body:=jsonb_build_object('notification_ids',to_jsonb(v_ids)),timeout_milliseconds:=10000);
 return cardinality(v_ids);
end $fn$;
