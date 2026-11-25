-- 20261127_auth_lookup_rate_limits.sql
--
-- Change 3 of the auth hardening task, plus the storage the support-request
-- function needs (change 4). Numbers only live in
-- phase1_private.rate_limit_config, as in 20261125/20261126.
--
-- Starting values (tuned for Nigerian mobile carriers and campus Wi-Fi, where
-- hundreds of students share one public IP):
--   identifier_available   30 per 10 min per IP              (key = IP)
--   resolve_login          10 per 10 min per IP + identifier (key = IP + id)
--   resolve_login_ip       60 per 10 min per IP (ceiling)    (key = IP)
--   support_request_ip      5 per hour per IP
--   support_request_identifier 1 per 24 h per identifier
--   support_requests_insert 5 per hour (existing DB trigger, unchanged)
--
-- Recorded pre-change definition of the one function this rewrites
-- (pg_get_functiondef, 2026-11-25):
--
--   CREATE OR REPLACE FUNCTION public.identifier_available(lookup_type text, value text)
--    RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
--   AS $function$
--   declare
--     v_clean text := btrim(coalesce(identifier_available.value, ''));
--   begin
--     perform phase1_private.hit_rate_limit(
--       'identifier_available',
--       coalesce(identifier_available.lookup_type, '') || ':' || v_clean
--     );
--     if identifier_available.lookup_type not in ('matric', 'staff_id') then
--       raise exception 'Invalid lookup type';
--     end if;
--     if char_length(v_clean) < 3 or char_length(v_clean) > 120 then
--       return false;
--     end if;
--     return not exists (
--       select 1 from public.public_lookups l
--       where l.hash_id = public.norm_hash(v_clean)
--         and l.lookup_type = identifier_available.lookup_type
--     );
--   end;
--   $function$
--
-- The only change below is dropping the identifier from the rate-limit key, so
-- one IP gets 30 of these per 10 minutes in total instead of 30 per identifier.
-- The lookup itself is byte-for-byte the same.
--
-- Rollback: supabase/rollbacks/20261127_auth_lookup_rate_limits_down.sql

begin;

insert into phase1_private.rate_limit_config (bucket, max_hits, window_seconds) values
  ('identifier_available',        30,   600),
  ('resolve_login',               10,   600),
  ('resolve_login_ip',            60,   600),
  ('support_request_ip',           5,  3600),
  ('support_request_identifier',   1, 86400),
  ('support_requests_insert',      5,  3600)
on conflict (bucket) do update
  set max_hits = excluded.max_hits,
      window_seconds = excluded.window_seconds;

-- identifier_available is now a flat per-IP bucket, so its ceiling row is gone.
delete from phase1_private.rate_limit_config where bucket = 'identifier_available_ip';

-- Same body, IP-only key.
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
  perform phase1_private.hit_rate_limit('identifier_available');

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

comment on function public.identifier_available(text, text) is
  'Public signup lookup: is this matric/staff id free? Rate limited per client IP only (30 per 10 min), because many students share one campus/carrier IP. Throttled calls raise RATE_LIMITED; the app maps that to its own copy.';

-- Storage for the support-request function (change 4). Keyed by hashes, never
-- by the raw IP or identifier.
create table if not exists phase1_private.support_request_log (
  id              bigint generated always as identity primary key,
  requester_hash  text not null,
  identifier_hash text not null,
  created_at      timestamptz not null default now()
);

create index if not exists support_request_log_identifier_idx
  on phase1_private.support_request_log (identifier_hash, created_at desc);
create index if not exists support_request_log_created_idx
  on phase1_private.support_request_log (created_at);

alter table phase1_private.support_request_log enable row level security;
revoke all on phase1_private.support_request_log from public, anon, authenticated;

comment on table phase1_private.support_request_log is
  'One row per accepted support request. requester_hash is a salted SHA-256 of the client IP, identifier_hash a SHA-256 of the normalised identifier; neither raw value is stored. Used for the 5-per-IP-per-hour and once-per-24h-per-identifier rules. RLS on with no policy and no client grants: written only by the support-request Edge Function through the service role.';

do $verify$
begin
  if (select max_hits from phase1_private.rate_limit_config where bucket = 'resolve_login_ip') <> 60 then
    raise exception 'resolve_login_ip ceiling not applied';
  end if;
  if exists (select 1 from phase1_private.rate_limit_config where bucket = 'identifier_available_ip') then
    raise exception 'identifier_available_ip should be gone';
  end if;
end
$verify$;

notify pgrst, 'reload schema';

commit;
