-- 20261125_security_hardening.sql
--
-- One transaction. Every statement below is designed to roll back together:
-- if anything raises, nothing is applied.
--
-- Scope:
--   1. Rate limits for the anon-callable helpers (config rows, counters, the
--      hit_rate_limit() gate) and the temporary support_requests trigger.
--   2. Least-privilege table grants + default privileges for future objects.
--   3. Function EXECUTE grants: anon keeps only the five helpers logged-out
--      screens actually call; trigger functions lose PUBLIC/anon/authenticated.
--   4. The two creator-rights views: proved not switchable to security_invoker
--      (see the comment in section 4), so kept definer and locked to
--      authenticated SELECT only, anon revoked.
--   5. search_path on two functions, comments on intentionally-closed tables,
--      pg_net left in place (owned by supabase_admin, see the note in section 5).
--
-- Rollback: supabase/rollbacks/20261125_security_hardening_down.sql
-- A later auth migration replaces the support_requests trigger and the numbers
-- in phase1_private.rate_limit_config.

begin;

-- ===========================================================================
-- 1. RATE LIMITS
-- ===========================================================================

create table if not exists phase1_private.rate_limit_config (
  bucket         text primary key,
  max_hits       integer not null check (max_hits > 0),
  window_seconds integer not null check (window_seconds > 0)
);

insert into phase1_private.rate_limit_config (bucket, max_hits, window_seconds) values
  ('resolve_login',           20,   60),
  ('identifier_available',    40,   60),
  ('support_requests_insert',  5, 3600)
on conflict (bucket) do update
  set max_hits = excluded.max_hits,
      window_seconds = excluded.window_seconds;

alter table phase1_private.rate_limit_config enable row level security;
revoke all on phase1_private.rate_limit_config from public, anon, authenticated;

comment on table phase1_private.rate_limit_config is
  'Single source of truth for public rate limits. Numbers live here only, never in function bodies. RLS on with no policy: reachable only through phase1_private.hit_rate_limit().';

create table if not exists phase1_private.rate_limits (
  bucket       text not null,
  key          text not null,
  window_start timestamptz not null default now(),
  hits         integer not null default 1,
  primary key (bucket, key)
);

alter table phase1_private.rate_limits enable row level security;
revoke all on phase1_private.rate_limits from public, anon, authenticated;

comment on table phase1_private.rate_limits is
  'Fixed-window counters keyed by a salted SHA-256 of the client IP. RLS on with no policy: written only by phase1_private.hit_rate_limit().';

create table if not exists phase1_private.rate_limit_secret (
  id   boolean primary key default true check (id),
  salt text not null
);

insert into phase1_private.rate_limit_secret (id, salt)
values (true, replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''))
on conflict (id) do nothing;

alter table phase1_private.rate_limit_secret enable row level security;
revoke all on phase1_private.rate_limit_secret from public, anon, authenticated;

comment on table phase1_private.rate_limit_secret is
  'Secret salt for hashing client IPs in rate-limit keys. RLS on with no policy. Rotating it resets every counter, which is harmless.';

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
create or replace function phase1_private.hit_rate_limit(bucket text)
returns void
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_max      integer;
  v_window   integer;
  v_ip       text;
  v_fwd      text;
  v_parts    text[];
  v_salt     text;
  v_key      text;
  v_now      timestamptz := now();
  v_hits     integer;
begin
  select c.max_hits, c.window_seconds
    into v_max, v_window
  from phase1_private.rate_limit_config c
  where c.bucket = hit_rate_limit.bucket;

  -- Unknown bucket: fail open rather than silently blocking a caller.
  if v_max is null then
    return;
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
  v_key := encode(sha256(convert_to(v_ip || '|' || coalesce(v_salt, ''), 'UTF8')), 'hex');

  insert into phase1_private.rate_limits as rl (bucket, key, window_start, hits)
  values (hit_rate_limit.bucket, v_key, v_now, 1)
  -- Constraint name, not a column list: a column list here would be ambiguous
  -- with the `bucket` parameter inside plpgsql.
  on conflict on constraint rate_limits_pkey do update
    set hits = case
                 when rl.window_start + make_interval(secs => v_window) <= v_now then 1
                 else rl.hits + 1
               end,
        window_start = case
                         when rl.window_start + make_interval(secs => v_window) <= v_now then v_now
                         else rl.window_start
                       end
  returning rl.hits into v_hits;

  if v_hits > v_max then
    raise exception 'RATE_LIMITED' using errcode = 'P0001';
  end if;

  -- Opportunistic retention: drop counters older than a day a small
  -- percentage of the time, so no separate cron job is needed.
  if random() < 0.01 then
    delete from phase1_private.rate_limits rlx
     where rlx.window_start < v_now - interval '1 day';
  end if;
end;
$fn$;

revoke all on function phase1_private.hit_rate_limit(text) from public, anon, authenticated;

-- Public helpers converted from SQL to plpgsql so they can gate on the limiter.
-- Results are identical; only volatility and the first statement change.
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
  perform phase1_private.hit_rate_limit('resolve_login');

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

-- Temporary: anon INSERT on support_requests is rate limited for as long as the
-- client writes to the table directly. Statement level, so one hit per request.
create or replace function phase1_private.support_requests_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
begin
  perform phase1_private.hit_rate_limit('support_requests_insert');
  return null;
end;
$fn$;

revoke all on function phase1_private.support_requests_rate_limit() from public, anon, authenticated;

drop trigger if exists support_requests_rate_limit on public.support_requests;
create trigger support_requests_rate_limit
  before insert on public.support_requests
  for each statement
  execute function phase1_private.support_requests_rate_limit();

comment on trigger support_requests_rate_limit on public.support_requests is
  'TEMPORARY - drop when the support-request Edge Function replaces anon insert';
comment on function phase1_private.support_requests_rate_limit() is
  'TEMPORARY - drop when the support-request Edge Function replaces anon insert';

-- ===========================================================================
-- 2. TABLE PRIVILEGES
--    Row security is untouched. app_settings / departments / funnel_events /
--    support_requests get the client-facing minimum; every public table loses
--    TRUNCATE, TRIGGER and REFERENCES for anon and authenticated.
-- ===========================================================================

-- app_settings: logged-out screens read allowed_email_domain; only admins write
-- (RLS policies already enforce that).
revoke all on public.app_settings from anon;
grant select on public.app_settings to anon;
grant select, insert, update, delete on public.app_settings to authenticated;

-- departments: the anonymous drop-down goes through list_departments(); the only
-- direct reads are behind canReadDepartments, i.e. a signed-in approved user.
revoke all on public.departments from anon;
grant select, insert, update, delete on public.departments to authenticated;

-- funnel_events: the client only ever inserts (src/services/funnel.ts), and its
-- RLS policy is authenticated-only, so anon keeps nothing.
revoke all on public.funnel_events from anon;
revoke select, update, delete, truncate, trigger, references on public.funnel_events from authenticated;
grant insert on public.funnel_events to authenticated;

-- support_requests: anon may only submit; admins read and close.
revoke all on public.support_requests from anon;
grant insert on public.support_requests to anon;
grant select, insert, update, delete on public.support_requests to authenticated;

do $do$
declare
  r record;
begin
  for r in
    select c.oid::regclass as rel
    from pg_catalog.pg_class c
    join pg_catalog.pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relkind in ('r', 'p')
  loop
    execute format('revoke truncate, trigger, references on %s from anon, authenticated', r.rel);
  end loop;
end
$do$;

-- Future objects created by postgres in public must not inherit Supabase's wide
-- default grants. New functions need an explicit GRANT after this.
alter default privileges for role postgres in schema public revoke all on tables from anon;
alter default privileges for role postgres in schema public revoke execute on functions from anon;
alter default privileges for role postgres revoke execute on functions from public;

-- Same rules for whichever role is running this statement, so the probe below
-- (and any object created by that role) is covered too.
do $do$
begin
  execute format('alter default privileges for role %I in schema public revoke all on tables from anon', current_user);
  execute format('alter default privileges for role %I in schema public revoke execute on functions from anon', current_user);
  execute format('alter default privileges for role %I in schema public revoke execute on functions from public', current_user);
exception when insufficient_privilege then
  null;
end
$do$;

-- Some objects in public are created by supabase_admin (dashboard tooling).
-- postgres cannot edit another role's default privileges; attempt it and move on
-- if the server refuses.
do $do$
begin
  execute 'alter default privileges for role supabase_admin in schema public revoke all on tables from anon';
exception when insufficient_privilege then
  null;
end
$do$;

do $do$
begin
  execute 'alter default privileges for role supabase_admin in schema public revoke execute on functions from anon';
exception when insufficient_privilege then
  null;
end
$do$;

do $do$
begin
  execute 'alter default privileges for role supabase_admin revoke execute on functions from public';
exception when insufficient_privilege then
  null;
end
$do$;

-- Proof: a throwaway function created now must not be anon-executable.
create function public._default_priv_probe() returns integer language sql as 'select 1';

do $do$
begin
  if has_function_privilege('anon', 'public._default_priv_probe()', 'EXECUTE') then
    raise exception 'default privileges: anon can still execute a newly created public function';
  end if;
end
$do$;

drop function public._default_priv_probe();

-- ===========================================================================
-- 3. FUNCTION PRIVILEGES
--    anon keeps exactly the five helpers logged-out screens call:
--      resolve_login            src/services/authService.ts sign-in
--      identifier_available     src/services/authService.ts signup
--      list_departments         src/services/supabaseService.ts guest directory
--      session_end_year         src/services/supabaseService.ts label fallback
--      entry_invite_department  src/components/AuthScreen.tsx invite link
--    Trigger functions lose EXECUTE from every client role (triggers do not
--    check it). authenticated keeps everything else it already had.
-- ===========================================================================

do $do$
declare
  r      record;
  v_auth boolean;
  keep   constant text[] := array[
    'resolve_login', 'identifier_available', 'list_departments',
    'session_end_year', 'entry_invite_department'
  ];
begin
  for r in
    select p.oid, p.proname, p.prorettype, p.oid::regprocedure as sig
    from pg_catalog.pg_proc p
    join pg_catalog.pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.prokind = 'f'
  loop
    if r.prorettype = 'pg_catalog.trigger'::pg_catalog.regtype then
      execute format('revoke execute on function %s from public, anon, authenticated', r.sig);
    elsif r.proname = any (keep) then
      execute format('revoke execute on function %s from public', r.sig);
      execute format('grant execute on function %s to anon, authenticated', r.sig);
    else
      v_auth := has_function_privilege('authenticated', r.oid, 'EXECUTE');
      execute format('revoke execute on function %s from public, anon', r.sig);
      if v_auth then
        execute format('grant execute on function %s to authenticated', r.sig);
      end if;
    end if;
  end loop;
end
$do$;

-- Trigger functions in the private schema: same rule.
do $do$
declare
  r record;
begin
  for r in
    select p.oid::regprocedure as sig
    from pg_catalog.pg_proc p
    join pg_catalog.pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'phase1_private'
      and p.prokind = 'f'
      and p.prorettype = 'pg_catalog.trigger'::pg_catalog.regtype
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', r.sig);
  end loop;
end
$do$;

-- ===========================================================================
-- 4. VIEWS THAT RUN WITH CREATOR PERMISSIONS
--
-- Decision: KEEP public.public_profiles and public.entry_review_queue as
-- SECURITY DEFINER (owner postgres) views.
--
-- Why not security_invoker: public_profiles' WHERE clause is
--   (id = auth.uid() and active_app_session()) or can_review(id)
--   or (is_approved() and status='approved') or (is_admin() and ...)
-- and profiles' own RLS only lets a user read their own row. Switching the view
-- to invoker rights therefore collapses the directory to one row for an approved
-- student (measured: 4 -> 1 in supabase/tests/view-invoker.mjs) and makes
-- entry_review_queue fail with 42501 on phase1_private.entry_referrals. That
-- would break people search and the admin review queue, which this change must
-- not do.
--
-- Compensating controls instead:
--   * anon has no grant on either view;
--   * authenticated has SELECT only;
--   * neither view exposes email, phone, id_card_path, blocked_users,
--     recovery_email, staff_email or auth_email (columns verified);
--   * matric_no / staff_id stay, but the view masks them to NULL unless the
--     caller is the owner, a reviewer or an admin - the review screens need them
--     and masking already applies to everyone else.
-- ===========================================================================

revoke all on public.public_profiles from anon;
revoke insert, update, delete on public.public_profiles from authenticated;
grant select on public.public_profiles to authenticated;

revoke all on public.entry_review_queue from anon;
revoke insert, update, delete on public.entry_review_queue from authenticated;
grant select on public.entry_review_queue to authenticated;

comment on view public.public_profiles is
  'SECURITY DEFINER by design (owner postgres): invoker rights collapse the approved-user directory to the caller''s own row because profiles RLS is self-only. anon has no grant; authenticated has SELECT only. Exposes no email/phone/id_card_path/blocked_users/recovery_email/staff_email; matric_no and staff_id are masked to NULL unless caller is owner, reviewer or admin.';
comment on view public.entry_review_queue is
  'SECURITY DEFINER by design (owner postgres): invoker rights fail with 42501 on phase1_private.entry_referrals. anon has no grant; authenticated has SELECT only. Rows are gated by can_review(id); no email/phone/id_card_path/blocked_users/recovery_email columns.';

-- ===========================================================================
-- 5. SMALL ITEMS
-- ===========================================================================

create or replace function public.notice_needs_review(p_role text, p_kind text)
returns boolean
language sql
immutable
set search_path = ''
as $fn$
  select case
           when p_role in ('admin', 'lecturer', 'staff') then false
           when p_role = 'dept_helper' then coalesce(p_kind, '') in ('faculty', 'school')
           when p_role = 'class_rep' then coalesce(p_kind, '') in ('department', 'faculty', 'school')
           else true
         end
$fn$;

create or replace function phase1_private.staff(p public.profiles)
returns boolean
language sql
immutable
set search_path = ''
as $fn$
  select coalesce(
    p.role in ('staff', 'lecturer')
    or lower(p.level) = 'staff'
    or nullif(btrim(p.staff_id), '') is not null,
    false)
$fn$;

comment on table public.password_reset_rate_limits is
  'Intentional: RLS enabled with no policy and no client grants. Reached only through the service-role password-reset helpers.';
comment on table public.public_lookups is
  'Intentional: RLS enabled with no policy and no client grants. Hashed identifier lookup, read only through resolve_login() and identifier_available().';
comment on table phase1_private.recovery_challenges is
  'Intentional: RLS enabled with no policy and no client grants. Private schema, reached only through SECURITY DEFINER helpers.';
comment on table phase1_private.recovery_mail_limits is
  'Intentional: RLS enabled with no policy and no client grants. Private schema, reached only through SECURITY DEFINER helpers.';
comment on table phase1_private.verified_recovery is
  'Intentional: RLS enabled with no policy and no client grants. Private schema, reached only through SECURITY DEFINER helpers.';

-- pg_net: left in public. It is owned by supabase_admin (ALTER EXTENSION ...
-- SET SCHEMA requires extension ownership) and moving it would silently break
-- every net.http_post() caller, including cron jobs. Reported, not changed.

commit;
