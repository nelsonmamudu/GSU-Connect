-- 20261126_security_hardening_followup.sql
--
-- One transaction. Follow-up to 20261125_security_hardening.sql.
--
-- Why this exists:
--   The first pass limited resolve_login / identifier_available per client IP
--   only. On campus Wi-Fi and carrier NAT a whole hall shares one IP, so one
--   busy hour would lock real students out on launch day while barely slowing
--   an attacker down.
--
-- What changes:
--   1. Two levels of limit for the identifier helpers:
--        (a) per IP *and* identifier being checked (both hashed): 10 / 10 min
--            for resolve_login, 30 / 10 min for identifier_available;
--        (b) a per-IP ceiling of 300 / 10 min for both, which only a script can
--            plausibly reach.
--      Every number lives in phase1_private.rate_limit_config; the function
--      bodies contain none.
--   2. anon loses ALL privileges on every public table and view except
--      public.app_settings (SELECT) and public.support_requests (INSERT).
--      None of those tables has an anon policy, and the logged-out screens only
--      touch app_settings plus resolve_login / identifier_available /
--      list_departments / session_end_year / entry_invite_department.
--
-- Rollback: supabase/rollbacks/20261125_security_hardening_down.sql, section 7.

begin;

-- ===========================================================================
-- 1. TWO-LEVEL RATE LIMITS
-- ===========================================================================
--
-- Bucket naming rule enforced below: <bucket> limits one IP+identifier pair,
-- and if a <bucket>_ip row exists it is the per-IP ceiling checked after it.
-- support_requests_insert has no _ip row, so its single per-IP check (unchanged
-- from the first migration, still 5 per hour) is all that runs.

insert into phase1_private.rate_limit_config (bucket, max_hits, window_seconds) values
  ('resolve_login',            10,  600),
  ('resolve_login_ip',        300,  600),
  ('identifier_available',     30,  600),
  ('identifier_available_ip', 300,  600)
on conflict (bucket) do update
  set max_hits = excluded.max_hits,
      window_seconds = excluded.window_seconds;

comment on table phase1_private.rate_limit_config is
  'Single source of truth for public rate limits. Numbers live here only, never in function bodies. RLS on with no policy: reachable only through phase1_private.hit_rate_limit(). A bucket named <name>_ip is the per-IP ceiling checked after the <name> bucket (which is per IP + identifier).';

comment on table phase1_private.rate_limits is
  'Fixed-window counters. key is a salted SHA-256 of the client IP, or of IP + the identifier being checked; the raw IP and identifier are never stored. RLS on with no policy: written only by phase1_private.rate_limit_bump().';

-- Counter upsert, split out so hit_rate_limit can run it twice (pair, then
-- ceiling) without duplicating the conflict handling.
create or replace function phase1_private.rate_limit_bump(
  p_bucket text,
  p_key    text,
  p_window integer
)
returns integer
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_hits integer;
  v_now  timestamptz := now();
begin
  insert into phase1_private.rate_limits as rl (bucket, key, window_start, hits)
  values (p_bucket, p_key, v_now, 1)
  -- Constraint name, not a column list: a column list would be ambiguous with
  -- the `bucket` column inside plpgsql.
  on conflict on constraint rate_limits_pkey do update
    set hits = case
                 when rl.window_start + make_interval(secs => p_window) <= v_now then 1
                 else rl.hits + 1
               end,
        window_start = case
                         when rl.window_start + make_interval(secs => p_window) <= v_now then v_now
                         else rl.window_start
                       end
  returning rl.hits into v_hits;

  return v_hits;
end;
$fn$;

revoke all on function phase1_private.rate_limit_bump(text, text, integer)
  from public, anon, authenticated;

-- Replaces the one-argument version from 20261125. The trigger function
-- phase1_private.support_requests_rate_limit() keeps calling it with one
-- argument, which now resolves to the NULL subject default.
drop function if exists phase1_private.hit_rate_limit(text);

-- Client IP: cf-connecting-ip is set by Cloudflare and cannot be spoofed from
-- the browser. Only when it is absent do we fall back to x-forwarded-for, and
-- then we take the RIGHTMOST entry, because the last trusted proxy appends the
-- address it saw; the first entry is caller-controlled. Evidence from a probe
-- call through PostgREST on this project: request.headers carried
--   cf-connecting-ip: <client ip>
--   x-forwarded-for:  <client ip>     (one entry, identical)
--   sb-forwarded-for: <client ip>
-- so rightmost and leftmost coincide there, and only the rightmost is safe when
-- a client sends its own X-Forwarded-For.
create or replace function phase1_private.hit_rate_limit(
  p_bucket  text,
  p_subject text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_max          integer;
  v_window       integer;
  v_ceil_bucket  text := p_bucket || '_ip';
  v_ceil_max     integer;
  v_ceil_window  integer;
  v_subject      text := nullif(lower(btrim(coalesce(p_subject, ''))), '');
  v_ip           text;
  v_fwd          text;
  v_parts        text[];
  v_salt         text;
  v_key          text;
  v_hits         integer;
begin
  select c.max_hits, c.window_seconds
    into v_max, v_window
  from phase1_private.rate_limit_config c
  where c.bucket = p_bucket;

  -- Unknown bucket: fail open rather than silently blocking a caller.
  if v_max is null then
    return;
  end if;

  select c.max_hits, c.window_seconds
    into v_ceil_max, v_ceil_window
  from phase1_private.rate_limit_config c
  where c.bucket = v_ceil_bucket;

  if v_ceil_max is null then
    v_ceil_bucket := null;
  end if;

  begin
    v_ip := btrim(coalesce(
      (current_setting('request.headers', true))::jsonb ->> 'cf-connecting-ip',
      ''));
  exception when others then
    v_ip := '';
  end;

  if v_ip = '' then
    begin
      v_fwd := coalesce(
        (current_setting('request.headers', true))::jsonb ->> 'x-forwarded-for',
        '');
    exception when others then
      v_fwd := '';
    end;

    if v_fwd <> '' then
      v_parts := string_to_array(v_fwd, ',');
      v_ip := btrim(v_parts[array_length(v_parts, 1)]);
    end if;
  end if;

  if v_ip = '' then
    v_ip := 'unknown';
  end if;

  select s.salt into v_salt from phase1_private.rate_limit_secret s where s.id;

  -- (a) the pair: this IP and this identifier, both hashed into one key.
  if v_subject is null then
    -- Single per-IP bucket (support_requests_insert).
    v_key := encode(sha256(convert_to(coalesce(v_salt, '') || '|' || v_ip, 'UTF8')), 'hex');
  else
    v_key := encode(sha256(convert_to(
      coalesce(v_salt, '') || '|' || v_ip || '|' || v_subject, 'UTF8')), 'hex');
  end if;

  v_hits := phase1_private.rate_limit_bump(p_bucket, v_key, v_window);

  if v_hits > v_max then
    raise exception 'RATE_LIMITED' using errcode = 'P0001';
  end if;

  -- (b) the per-IP ceiling, when this bucket has one configured.
  if v_ceil_bucket is not null then
    v_key := encode(sha256(convert_to(coalesce(v_salt, '') || '|' || v_ip, 'UTF8')), 'hex');
    v_hits := phase1_private.rate_limit_bump(v_ceil_bucket, v_key, v_ceil_window);

    if v_hits > v_ceil_max then
      raise exception 'RATE_LIMITED' using errcode = 'P0001';
    end if;
  end if;

  -- Opportunistic retention: drop counters older than a day a small
  -- percentage of the time, so no separate cron job is needed.
  if random() < 0.01 then
    delete from phase1_private.rate_limits rlx
     where rlx.window_start < now() - interval '1 day';
  end if;
end;
$fn$;

revoke all on function phase1_private.hit_rate_limit(text, text)
  from public, anon, authenticated;

-- Same results as before, with the identifier passed in as the rate-limit
-- subject. Nothing else in these bodies changes.
create or replace function public.resolve_login(identifier text)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $fn$
declare
  v_email text;
begin
  perform phase1_private.hit_rate_limit('resolve_login', btrim(resolve_login.identifier));

  if length(btrim(resolve_login.identifier)) between 3 and 120 then
    select l.auth_email
      into v_email
    from public.public_lookups l
    where l.lookup_type in ('matric', 'staff_id')
      and l.hash_id = public.norm_hash(btrim(resolve_login.identifier))
    limit 1;
  end if;

  return v_email;
end;
$fn$;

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

-- ===========================================================================
-- 2. anon LOSES EVERY TABLE PRIVILEGE EXCEPT THE TWO IT USES
--    Row security is untouched. Every one of these tables has no anon policy,
--    and the signed-out screens read only app_settings plus the five RPCs, so
--    nothing logged-out depends on them.
-- ===========================================================================

do $do$
declare
  r record;
begin
  for r in
    select c.oid::regclass as rel, c.relname
    from pg_catalog.pg_class c
    join pg_catalog.pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relkind in ('r', 'p', 'v', 'm')
      and c.relname not in ('app_settings', 'support_requests')
    order by c.relname
  loop
    begin
      execute format('revoke all on %s from anon', r.rel);
    exception when insufficient_privilege then
      -- Extension objects owned by supabase_admin (e.g. pg_net). Nothing to do.
      raise notice 'anon revoke skipped, not owner: %', r.relname;
    end;
  end loop;
end
$do$;

-- The two exceptions, re-asserted so the intent is explicit and survives edits
-- to the loop above.
revoke all on public.app_settings from anon;
grant select on public.app_settings to anon;

revoke all on public.support_requests from anon;
grant insert on public.support_requests to anon;

-- ===========================================================================
-- 3. VERIFICATION (fails the transaction if the change is not in effect)
-- ===========================================================================

do $do$
declare
  v_bad text;
begin
  select string_agg(c.relname, ', ' order by c.relname)
    into v_bad
  from pg_catalog.pg_class c
  join pg_catalog.pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public'
    and c.relkind in ('r', 'p', 'v', 'm')
    and c.relname not in ('app_settings', 'support_requests')
    and has_table_privilege('anon', c.oid, 'SELECT,INSERT,UPDATE,DELETE');

  if v_bad is not null then
    raise exception 'anon still holds table privileges on: %', v_bad;
  end if;

  if not has_table_privilege('anon', 'public.app_settings', 'SELECT') then
    raise exception 'anon lost SELECT on app_settings';
  end if;

  if not has_table_privilege('anon', 'public.support_requests', 'INSERT') then
    raise exception 'anon lost INSERT on support_requests';
  end if;

  if not has_function_privilege('anon', 'public.resolve_login(text)', 'EXECUTE')
     or not has_function_privilege('anon', 'public.identifier_available(text,text)', 'EXECUTE')
     or not has_function_privilege('anon', 'public.list_departments()', 'EXECUTE') then
    raise exception 'anon lost a helper it needs';
  end if;

  if not exists (select 1 from phase1_private.rate_limit_config
                  where bucket = 'resolve_login' and max_hits = 10 and window_seconds = 600)
     or not exists (select 1 from phase1_private.rate_limit_config
                  where bucket = 'resolve_login_ip' and max_hits = 300 and window_seconds = 600)
     or not exists (select 1 from phase1_private.rate_limit_config
                  where bucket = 'identifier_available' and max_hits = 30 and window_seconds = 600)
     or not exists (select 1 from phase1_private.rate_limit_config
                  where bucket = 'identifier_available_ip' and max_hits = 300 and window_seconds = 600)
     or not exists (select 1 from phase1_private.rate_limit_config
                  where bucket = 'support_requests_insert' and max_hits = 5 and window_seconds = 3600) then
    raise exception 'rate_limit_config does not hold the expected numbers';
  end if;
end
$do$;

notify pgrst, 'reload schema';

commit;
