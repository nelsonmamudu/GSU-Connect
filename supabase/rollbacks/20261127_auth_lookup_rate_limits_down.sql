-- 20261127_auth_lookup_rate_limits_down.sql
-- Rollback for supabase/migrations/20261127_auth_lookup_rate_limits.sql.
-- Restores the exact pre-change numbers, the identifier-keyed
-- identifier_available() body, and removes the support-request storage.

begin;

update phase1_private.rate_limit_config set max_hits = 30, window_seconds = 600
 where bucket = 'identifier_available';
update phase1_private.rate_limit_config set max_hits = 10, window_seconds = 600
 where bucket = 'resolve_login';
update phase1_private.rate_limit_config set max_hits = 300, window_seconds = 600
 where bucket = 'resolve_login_ip';

insert into phase1_private.rate_limit_config (bucket, max_hits, window_seconds)
values ('identifier_available_ip', 300, 600)
on conflict (bucket) do update
  set max_hits = excluded.max_hits, window_seconds = excluded.window_seconds;

delete from phase1_private.rate_limit_config
 where bucket in ('support_request_ip', 'support_request_identifier');

create or replace function public.identifier_available(lookup_type text, value text)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $fn$
declare
  v_clean text := btrim(coalesce(identifier_available.value, ''));
begin
  perform phase1_private.hit_rate_limit(
    'identifier_available',
    coalesce(identifier_available.lookup_type, '') || ':' || v_clean
  );

  if identifier_available.lookup_type not in ('matric', 'staff_id') then
    raise exception 'Invalid lookup type';
  end if;

  if char_length(v_clean) < 3 or char_length(v_clean) > 120 then
    return false;
  end if;

  return not exists (
    select 1
    from public.public_lookups l
    where l.hash_id = public.norm_hash(v_clean)
      and l.lookup_type = identifier_available.lookup_type
  );
end;
$fn$;

comment on function public.identifier_available(text, text) is null;

drop table if exists phase1_private.support_request_log;

notify pgrst, 'reload schema';
commit;
