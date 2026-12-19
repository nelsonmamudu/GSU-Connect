-- Lock required buckets against concurrent removal; defer queued batches.
create or replace function public.identifier_available(lookup_type text,value text)
returns boolean language plpgsql security definer set search_path='' as $fn$
declare v_clean text:=btrim(coalesce(identifier_available.value,''));
begin
 perform 1 from phase1_private.rate_limit_config where bucket in ('identifier_available','identifier_available_ip') order by bucket for share;
 if (select count(*) from phase1_private.rate_limit_config where bucket in ('identifier_available','identifier_available_ip'))<>2
    or not exists(select 1 from phase1_private.rate_limit_secret where id and nullif(salt,'') is not null) then
   raise exception 'Rate limit configuration unavailable' using errcode='55000';
 end if;
 perform phase1_private.hit_rate_limit('identifier_available',coalesce(identifier_available.lookup_type,'')||':'||v_clean);
 if identifier_available.lookup_type not in ('matric','staff_id') or identifier_available.lookup_type is null then raise exception 'Invalid lookup type'; end if;
 if char_length(v_clean)<3 or char_length(v_clean)>120 then return false; end if;
 return not exists(select 1 from public.public_lookups l where l.hash_id=public.norm_hash(v_clean)
                   and l.lookup_type=identifier_available.lookup_type);
end $fn$;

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
 -- A queued or timed-out invocation should not monopolize the oldest slots.
 update public.notifications set next_push_attempt_at=now()+interval '2 minutes' where id=any(v_ids);
 perform net.http_post(url:=v_url,headers:=jsonb_build_object('Content-Type','application/json','Authorization','Bearer '||v_token),body:=jsonb_build_object('notification_ids',to_jsonb(v_ids)),timeout_milliseconds:=10000);
 return cardinality(v_ids);
end $fn$;
