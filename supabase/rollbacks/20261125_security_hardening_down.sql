-- 20261125_security_hardening_down.sql
--
-- Exact rollback for supabase/migrations/20261125_security_hardening.sql.
-- The definitions and privilege maps below are the captured pre-change state
-- (pg_get_functiondef / pg_class.relacl / pg_proc.proacl / pg_default_acl) for
-- the objects the migration touches. Everything else was not modified.
--
-- Run in one transaction; if a statement fails the database is unchanged.

begin;

-- ---------------------------------------------------------------------------
-- 1. Remove rate limiting
-- ---------------------------------------------------------------------------
drop trigger if exists support_requests_rate_limit on public.support_requests;
drop function if exists phase1_private.support_requests_rate_limit();

-- Restore the pre-change public helpers exactly as captured.
create or replace function public.resolve_login(identifier text)
returns text
language sql
stable
security definer
set search_path = ''
as $function$
  select l.auth_email from public.public_lookups l
  where length(btrim(identifier)) between 3 and 120
    and l.lookup_type in ('matric', 'staff_id')
    and l.hash_id = public.norm_hash(btrim(identifier))
  limit 1
$function$;

create or replace function public.identifier_available(lookup_type text, value text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  v_clean text := btrim(coalesce(value, ''));
begin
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
$function$;

drop function if exists phase1_private.hit_rate_limit(text);
drop table if exists phase1_private.rate_limits;
drop table if exists phase1_private.rate_limit_config;
drop table if exists phase1_private.rate_limit_secret;

-- ---------------------------------------------------------------------------
-- 2. Table privileges: restore the captured ACLs
-- ---------------------------------------------------------------------------
grant usage on schema public to anon, authenticated, service_role;

-- Tables that held the full client grant for anon and authenticated.
grant select, insert, update, delete, truncate, references, trigger on
  public.announcements,
  public.app_settings,
  public.calls,
  public.chat_invites,
  public.chat_members,
  public.chats,
  public.departments,
  public.events,
  public.funnel_events,
  public.gpa_states,
  public.lecturer_radars,
  public.marketplace_listings,
  public.message_reports,
  public.messages,
  public.moments,
  public.polls,
  public.resources,
  public.rides_errands,
  public.statuses,
  public.support_requests
to anon, authenticated, service_role;

-- Narrower grants, restored individually.
grant select, truncate, references, trigger on public.account_recovery to authenticated;
grant select on public.confession_upvotes, public.entry_changes,
  public.confession_upvote_counts, public.entry_review_queue, public.public_profiles
  to authenticated;
grant insert, update, delete, truncate, references, trigger on public.confessions to authenticated;
grant select, insert, update, delete, truncate, references, trigger on public.profiles to authenticated;

revoke all on public.public_lookups, public.password_reset_rate_limits from anon, authenticated;

-- phase1_private: no table grants to client roles (unchanged before and after).
revoke all on all tables in schema phase1_private from anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. Function privileges: restore the captured EXECUTE map
-- ---------------------------------------------------------------------------

-- Functions in public that inherited EXECUTE from PUBLIC before the change.
grant execute on function
  public.active_app_session(),
  public.can_review_notice(text, text, text),
  public.can_use_anonymous_pilot(),
  public.clear_id_card_on_approval(),
  public.confession_comment_counts(uuid[]),
  public.expire_stale_notices(),
  public.guard_announcement_audience(),
  public.guard_announcement_scope(),
  public.guard_custom_group_creation(),
  public.guard_group_capacity(),
  public.guard_id_card_path(),
  public.guard_id_card_path_insert(),
  public.guard_moment_insert(),
  public.is_founder(),
  public.list_anonymous_comment_review(uuid),
  public.list_anonymous_comments(uuid, timestamptz, uuid),
  public.list_confession_reports(),
  public.my_confessions(),
  public.notice_author_department(uuid),
  public.notice_needs_review(text, text),
  public.prepare_announcement(),
  public.protect_founder_account(),
  public.report_anonymous_comment(uuid, text),
  public.report_confession(uuid, text),
  public.reveal_anonymous_comment_author(uuid, text),
  public.reveal_confession_author(uuid, text),
  public.review_announcement(uuid, text, text),
  public.review_anonymous_comment(uuid, text),
  public.review_confession(uuid, text),
  public.submit_anonymous_comment(uuid, text, uuid)
to public;

-- Trigger helpers in phase1_private that inherited EXECUTE from PUBLIC.
grant execute on function
  phase1_private.clear_referral(),
  phase1_private.dispatch_proof_cleanup(),
  phase1_private.entry_changed(),
  phase1_private.evidence(public.profiles),
  phase1_private.guard_rejected_edit(),
  phase1_private.guard_staff_approval(),
  phase1_private.immutable_owner(),
  phase1_private.invalidate_confirmation(),
  phase1_private.invalidate_identity_confirmation(),
  phase1_private.protect_owner(),
  phase1_private.reset_staff(),
  phase1_private.revoke_suspended_sessions(),
  phase1_private.staff(public.profiles),
  phase1_private.staff_applicant(uuid),
  phase1_private.staff_starts_pending(),
  phase1_private.tag_invited_applicant(),
  phase1_private.validate_proof_link(),
  phase1_private.witness_ok(uuid, text)
to public;

-- Restore the two functions this migration rewrote without search_path.
create or replace function public.notice_needs_review(p_role text, p_kind text)
returns boolean
language sql
immutable
as $function$ select case when p_role in ('admin','lecturer','staff') then false when p_role = 'dept_helper' then coalesce(p_kind,'') in ('faculty','school') when p_role = 'class_rep' then coalesce(p_kind,'') in ('department','faculty','school') else true end; $function$;

create or replace function phase1_private.staff(p public.profiles)
returns boolean
language sql
immutable
as $function$select coalesce(p.role in ('staff','lecturer') or lower(p.level)='staff' or nullif(btrim(p.staff_id),'') is not null,false)$function$;

-- ---------------------------------------------------------------------------
-- 4. View comments (grants above already restored anon=none / authenticated=select)
-- ---------------------------------------------------------------------------
comment on view public.public_profiles is null;
comment on view public.entry_review_queue is null;

-- ---------------------------------------------------------------------------
-- 5. Table comments
-- ---------------------------------------------------------------------------
comment on table public.password_reset_rate_limits is null;
comment on table public.public_lookups is
  'Hashed identifier lookup table read only through resolve_login() and identifier_available(). Direct access is restricted.';
comment on table phase1_private.recovery_challenges is null;
comment on table phase1_private.recovery_mail_limits is null;
comment on table phase1_private.verified_recovery is null;

-- ---------------------------------------------------------------------------
-- 6. Default privileges: restore the captured pg_default_acl state
--    postgres in public tables: {postgres,anon,authenticated,service_role} all
--    postgres in public functions: {postgres,anon,authenticated,service_role}
-- ---------------------------------------------------------------------------
alter default privileges for role postgres in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges for role postgres in schema public revoke execute on functions from public;
alter default privileges for role postgres in schema public grant execute on functions to anon, authenticated, service_role;

-- supabase_admin's default privileges could not be changed by postgres in the
-- forward migration, so they need no restore; re-assert them if that role is
-- ever usable from here.
do $do$
begin
  execute 'alter default privileges for role supabase_admin in schema public grant all on tables to anon, authenticated, service_role';
  execute 'alter default privileges for role supabase_admin in schema public revoke execute on functions from public';
  execute 'alter default privileges for role supabase_admin in schema public grant execute on functions to anon, authenticated, service_role';
exception when insufficient_privilege then
  null;
end
$do$;

-- ---------------------------------------------------------------------------
-- 7. Follow-up migration 20261126_security_hardening_followup.sql
--    Undo the two-level rate limits and the anon table revokes.
-- ---------------------------------------------------------------------------

-- Back to the one-argument limiter and the 20/60 + 40/60 numbers.
delete from phase1_private.rate_limit_config
 where bucket in ('resolve_login_ip', 'identifier_available_ip');

update phase1_private.rate_limit_config
   set max_hits = 20, window_seconds = 60
 where bucket = 'resolve_login';

update phase1_private.rate_limit_config
   set max_hits = 40, window_seconds = 60
 where bucket = 'identifier_available';

comment on table phase1_private.rate_limit_config is
  'Single source of truth for public rate limits. Numbers live here only, never in function bodies. RLS on with no policy: reachable only through phase1_private.hit_rate_limit().';

comment on table phase1_private.rate_limits is
  'Fixed-window counters keyed by a salted SHA-256 of the client IP. RLS on with no policy: written only by phase1_private.hit_rate_limit().';

drop function if exists phase1_private.hit_rate_limit(text, text);
drop function if exists phase1_private.rate_limit_bump(text, text, integer);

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

  if random() < 0.01 then
    delete from phase1_private.rate_limits rlx
     where rlx.window_start < v_now - interval '1 day';
  end if;
end;
$fn$;

revoke all on function phase1_private.hit_rate_limit(text) from public, anon, authenticated;

-- Helpers back to one IP-only check (their 20261125 definitions).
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

-- anon table privileges: the captured pre-20261125 ACL for these tables was
-- select, insert, update, delete, maintain (truncate/trigger/references were
-- already revoked by 20261125 itself).
grant select, insert, update, delete, maintain on
  public.announcements,
  public.calls,
  public.chat_invites,
  public.chat_members,
  public.chats,
  public.events,
  public.gpa_states,
  public.lecturer_radars,
  public.marketplace_listings,
  public.message_reports,
  public.messages,
  public.moments,
  public.polls,
  public.resources,
  public.rides_errands,
  public.statuses
to anon;

commit;
