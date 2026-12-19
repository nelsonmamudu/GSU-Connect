-- Restore the pair and shared per-IP ceiling; existing durable counters and
-- trusted-proxy extraction remain in phase1_private.hit_rate_limit.
insert into phase1_private.rate_limit_config(bucket,max_hits,window_seconds)
values ('identifier_available',30,600),('identifier_available_ip',300,600)
on conflict(bucket) do update set max_hits=excluded.max_hits,window_seconds=excluded.window_seconds;
create or replace function public.identifier_available(lookup_type text,value text)
returns boolean language plpgsql security definer set search_path='' as $fn$
declare v_clean text:=btrim(coalesce(identifier_available.value,''));
begin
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
