-- Admin launch controls: last login, admin password reset, block with reason,
-- server-enforced feature flags and one append-only admin audit log.
--
-- Every client-callable function checks public.is_admin() on the server and is
-- granted to authenticated only. Direct table access is revoked; audit rows are
-- written through phase1_private.write_admin_audit() from RPCs and triggers so
-- every admin write path records who did what and when.

create table if not exists public.admin_audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null check (char_length(action) between 1 and 80),
  target_type text not null default 'system' check (char_length(target_type) between 1 and 40),
  target_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists admin_audit_log_created_idx
  on public.admin_audit_log (created_at desc, id desc);
create index if not exists admin_audit_log_actor_idx
  on public.admin_audit_log (actor_id, created_at desc);

alter table public.admin_audit_log enable row level security;
revoke all on public.admin_audit_log from public, anon, authenticated;

-- The server-side audit helper. It lives in the private schema and is called
-- from definer RPCs and triggers, never directly by a client.
create or replace function phase1_private.write_admin_audit(
  p_action text,
  p_target_type text default 'system',
  p_target_id text default null,
  p_details jsonb default '{}'::jsonb,
  p_actor uuid default null
) returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := coalesce(p_actor, auth.uid());
begin
  insert into public.admin_audit_log (actor_id, action, target_type, target_id, details)
  values (
    v_actor,
    left(coalesce(nullif(btrim(p_action), ''), 'admin_action'), 80),
    left(coalesce(nullif(btrim(p_target_type), ''), 'system'), 40),
    left(p_target_id, 200),
    coalesce(p_details, '{}'::jsonb)
  );
end;
$$;

revoke all on function phase1_private.write_admin_audit(text, text, text, jsonb, uuid)
  from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- 1. Last sign-in time, read from auth.users by an admin-only RPC
-- -----------------------------------------------------------------------------
create or replace function public.admin_get_last_logins(p_user_ids uuid[] default null)
returns table (user_id uuid, last_sign_in_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can read last login times' using errcode = '42501';
  end if;

  return query
    select u.id, u.last_sign_in_at
      from auth.users u
     where (p_user_ids is null and exists (select 1 from public.profiles p where p.id = u.id))
        or (p_user_ids is not null and u.id = any (p_user_ids))
     order by u.last_sign_in_at desc nulls last, u.id
     limit 1000;
end;
$$;

revoke all on function public.admin_get_last_logins(uuid[]) from public, anon, authenticated;
grant execute on function public.admin_get_last_logins(uuid[]) to authenticated;

-- -----------------------------------------------------------------------------
-- 2. Admin-triggered password reset: rate limit + target resolution server-side
-- -----------------------------------------------------------------------------
create table if not exists public.admin_password_reset_requests (
  id bigint generated always as identity primary key,
  actor_id uuid not null references public.profiles(id) on delete cascade,
  target_id uuid not null references public.profiles(id) on delete cascade,
  requested_at timestamptz not null default now()
);

create index if not exists admin_password_reset_requests_actor_idx
  on public.admin_password_reset_requests (actor_id, requested_at desc);
create index if not exists admin_password_reset_requests_target_idx
  on public.admin_password_reset_requests (target_id, requested_at desc);

alter table public.admin_password_reset_requests enable row level security;
revoke all on public.admin_password_reset_requests from public, anon, authenticated;

create or replace function public.admin_begin_password_reset(p_user_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_auth_email text;
  v_delivery text;
  v_delivery_kind text;
  v_actor_count int;
  v_target_count int;
begin
  if not public.is_admin() then
    raise exception 'Only admins can send password resets' using errcode = '42501';
  end if;
  if p_user_id is null then
    raise exception 'Choose an account first' using errcode = '22023';
  end if;
  if not exists (select 1 from public.profiles where id = p_user_id) then
    raise exception 'Account not found' using errcode = 'P0002';
  end if;

  perform pg_advisory_xact_lock(hashtext('admin_password_reset:' || v_actor::text || ':' || p_user_id::text));

  select count(*) into v_actor_count
    from public.admin_password_reset_requests
   where actor_id = v_actor and requested_at > now() - interval '1 hour';
  if v_actor_count >= 10 then
    raise exception 'Too many password reset emails. Try again later.' using errcode = 'P0001';
  end if;

  select count(*) into v_target_count
    from public.admin_password_reset_requests
   where target_id = p_user_id and requested_at > now() - interval '1 hour';
  if v_target_count >= 3 then
    raise exception 'Too many password reset emails for this account. Try again later.' using errcode = 'P0001';
  end if;

  select u.email::text into v_auth_email
    from auth.users u where u.id = p_user_id;
  if nullif(btrim(coalesce(v_auth_email, '')), '') is null then
    raise exception 'This account has no sign-in address on file.' using errcode = 'P0002';
  end if;

  -- Prefer the verified recovery inbox, then the sign-up recovery address, then
  -- the auth address only when it is a real mailbox (never a synthetic login).
  select v.email into v_delivery
    from phase1_private.verified_recovery v
   where v.user_id = p_user_id
   limit 1;
  if v_delivery is not null then
    v_delivery_kind := 'verified_recovery';
  else
    select a.email into v_delivery
      from public.account_recovery a
     where a.user_id = p_user_id;
    if v_delivery is not null then
      v_delivery_kind := 'signup_email';
    elsif lower(split_part(coalesce(v_auth_email, ''), '@', 2)) not in ('gsuconnect.app', 'gsuconnect.invalid') then
      v_delivery := v_auth_email;
      v_delivery_kind := 'auth_email';
    end if;
  end if;

  if v_delivery is null
     or v_delivery !~* '^[^@\s]+@[^@\s]+\.[^@\s]{2,}$'
     or lower(split_part(v_delivery, '@', 2)) in ('gsuconnect.app', 'gsuconnect.invalid') then
    raise exception 'This account has no recovery email address on file.' using errcode = 'P0002';
  end if;

  insert into public.admin_password_reset_requests (actor_id, target_id)
  values (v_actor, p_user_id);

  perform phase1_private.write_admin_audit(
    'password_reset_requested',
    'user',
    p_user_id::text,
    jsonb_build_object('delivery', v_delivery_kind),
    v_actor
  );

  return jsonb_build_object(
    'auth_email', v_auth_email,
    'delivery_email', v_delivery,
    'delivery_kind', v_delivery_kind
  );
end;
$$;

revoke all on function public.admin_begin_password_reset(uuid) from public, anon, authenticated;
grant execute on function public.admin_begin_password_reset(uuid) to authenticated;

-- -----------------------------------------------------------------------------
-- 3. Block an account from the admin page, with a required reason
-- -----------------------------------------------------------------------------
create or replace function public.admin_block_account(p_target uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_reason text := left(btrim(coalesce(p_reason, '')), 500);
begin
  if not public.is_admin() then
    raise exception 'Only admins can block an account' using errcode = '42501';
  end if;
  if p_target is null or p_target = auth.uid() then
    raise exception 'Choose another account to block' using errcode = '22023';
  end if;
  if char_length(v_reason) < 3 then
    raise exception 'Give a reason for blocking this account' using errcode = '22023';
  end if;
  if not exists (select 1 from public.profiles where id = p_target) then
    raise exception 'Account not found' using errcode = 'P0002';
  end if;

  update public.profiles
     set status = 'suspended',
         rejection_reason = v_reason,
         assigned_reviewer_id = auth.uid(),
         updated_at = now()
   where id = p_target;

  delete from auth.sessions where user_id = p_target;
end;
$$;

revoke all on function public.admin_block_account(uuid, text) from public, anon, authenticated;
grant execute on function public.admin_block_account(uuid, text) to authenticated;

-- -----------------------------------------------------------------------------
-- 4. Generic server-enforced feature flags
-- -----------------------------------------------------------------------------
create table if not exists public.feature_flags (
  key text primary key check (key ~ '^[a-z][a-z0-9_]{1,39}$'),
  label text not null,
  description text not null default '',
  enabled boolean not null default true,
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

alter table public.feature_flags enable row level security;
revoke all on public.feature_flags from public, anon, authenticated;

insert into public.feature_flags (key, label, description, enabled) values
  ('moments', 'Moments', '24-hour video moments.', true),
  ('confessions', 'Gist confessions', 'Anonymous Gist posts, comments and upvotes.', true),
  ('class_checkin', 'Class check-in', 'Lecturers and reps opening class check-in sessions and students checking in.', true)
on conflict (key) do nothing;

create or replace function phase1_private.feature_enabled(p_key text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select f.enabled from public.feature_flags f where f.key = p_key),
    true
  );
$$;

revoke all on function phase1_private.feature_enabled(text) from public, anon, authenticated;

create or replace function phase1_private.enforce_feature_flag()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_key text := coalesce(TG_ARGV[0], '');
begin
  if v_key <> '' and not phase1_private.feature_enabled(v_key) then
    raise exception 'Feature "%" is currently disabled', v_key using errcode = 'P0001';
  end if;
  if TG_OP = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

revoke all on function phase1_private.enforce_feature_flag() from public, anon, authenticated;

-- Feature enforcement is attached at the table boundary, so direct writes and
-- RPC writes both pass through it while an existing flag defaults to enabled.
drop trigger if exists feature_guard_moments on public.moments;
create trigger feature_guard_moments
  before insert or update on public.moments
  for each row execute function phase1_private.enforce_feature_flag('moments');

drop trigger if exists feature_guard_confessions on public.confessions;
create trigger feature_guard_confessions
  before insert or update on public.confessions
  for each row execute function phase1_private.enforce_feature_flag('confessions');

drop trigger if exists feature_guard_confession_upvotes on public.confession_upvotes;
create trigger feature_guard_confession_upvotes
  before insert or delete on public.confession_upvotes
  for each row execute function phase1_private.enforce_feature_flag('confessions');

drop trigger if exists feature_guard_confession_comments on phase1_private.confession_comments;
create trigger feature_guard_confession_comments
  before insert on phase1_private.confession_comments
  for each row execute function phase1_private.enforce_feature_flag('confessions');

drop trigger if exists feature_guard_checkin_sessions on public.class_checkin_sessions;
create trigger feature_guard_checkin_sessions
  before insert on public.class_checkin_sessions
  for each row execute function phase1_private.enforce_feature_flag('class_checkin');

drop trigger if exists feature_guard_checkin_records on public.class_checkin_records;
create trigger feature_guard_checkin_records
  before insert on public.class_checkin_records
  for each row execute function phase1_private.enforce_feature_flag('class_checkin');

create or replace function public.admin_list_feature_flags()
returns table (
  key text,
  label text,
  description text,
  enabled boolean,
  updated_at timestamptz,
  updated_by uuid,
  updated_by_name text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can read feature flags' using errcode = '42501';
  end if;

  return query
    select f.key, f.label, f.description, f.enabled, f.updated_at, f.updated_by,
           coalesce(p.full_name, '')
      from public.feature_flags f
      left join public.profiles p on p.id = f.updated_by
     order by f.label;
end;
$$;

revoke all on function public.admin_list_feature_flags() from public, anon, authenticated;
grant execute on function public.admin_list_feature_flags() to authenticated;

create or replace function public.admin_set_feature_flag(p_key text, p_enabled boolean)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old boolean;
begin
  if not public.is_admin() then
    raise exception 'Only admins can change feature flags' using errcode = '42501';
  end if;
  if p_key is null or p_enabled is null then
    raise exception 'Feature key and state are required' using errcode = '22023';
  end if;

  select f.enabled into v_old
    from public.feature_flags f
   where f.key = p_key
   for update;
  if not found then
    raise exception 'Unknown feature flag' using errcode = 'P0002';
  end if;

  update public.feature_flags
     set enabled = p_enabled,
         updated_by = auth.uid(),
         updated_at = now()
   where key = p_key;

  perform phase1_private.write_admin_audit(
    'feature_flag_toggled',
    'feature_flag',
    p_key,
    jsonb_build_object('key', p_key, 'previous', v_old, 'enabled', p_enabled)
  );

  return jsonb_build_object('key', p_key, 'enabled', p_enabled, 'previous', v_old);
end;
$$;

revoke all on function public.admin_set_feature_flag(text, boolean) from public, anon, authenticated;
grant execute on function public.admin_set_feature_flag(text, boolean) to authenticated;

-- -----------------------------------------------------------------------------
-- 5. Audit log read RPC + automatic logging of existing admin write paths
-- -----------------------------------------------------------------------------
create or replace function public.admin_list_audit_log(p_limit integer default 100)
returns table (
  id bigint,
  actor_id uuid,
  actor_name text,
  actor_role text,
  action text,
  target_type text,
  target_id text,
  details jsonb,
  created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_limit integer := least(greatest(coalesce(p_limit, 100), 1), 200);
begin
  if not public.is_admin() then
    raise exception 'Only admins can read the audit log' using errcode = '42501';
  end if;

  return query
    select l.id, l.actor_id,
           coalesce(nullif(btrim(p.full_name), ''), 'System'),
           coalesce(p.role, 'system'),
           l.action, l.target_type, l.target_id, l.details, l.created_at
      from public.admin_audit_log l
      left join public.profiles p on p.id = l.actor_id
     order by l.created_at desc, l.id desc
     limit v_limit;
end;
$$;

revoke all on function public.admin_list_audit_log(integer) from public, anon, authenticated;
grant execute on function public.admin_list_audit_log(integer) to authenticated;

-- Profiles: status, role, department, level and alumni lifecycle changes made
-- through approve/reject, set_role, administrative_decision, admin_set_department,
-- admin_set_alumni_exempt, admin_expire_user and the block RPC all pass here.
create or replace function phase1_private.audit_profile_admin_changes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_action text;
begin
  if v_actor is null then
    return new;
  end if;

  if old.status is distinct from new.status then
    v_action := case
      when new.status = 'suspended' then 'account_blocked'
      when new.status = 'approved' and old.status in ('pending', 'rejected') then 'signup_approved'
      when new.status = 'rejected' then 'signup_rejected'
      when new.status = 'approved' and old.status = 'suspended' then 'account_unblocked'
      else 'user_status_changed'
    end;
    perform phase1_private.write_admin_audit(
      v_action, 'user', new.id::text,
      jsonb_strip_nulls(jsonb_build_object(
        'from', old.status, 'to', new.status, 'reason', new.rejection_reason
      )),
      v_actor
    );
  end if;

  if old.role is distinct from new.role then
    perform phase1_private.write_admin_audit(
      'role_changed', 'user', new.id::text,
      jsonb_build_object('from', old.role, 'to', new.role),
      v_actor
    );
  end if;

  if old.department is distinct from new.department then
    perform phase1_private.write_admin_audit(
      'department_changed', 'user', new.id::text,
      jsonb_build_object('from', old.department, 'to', new.department),
      v_actor
    );
  end if;

  if old.level is distinct from new.level then
    perform phase1_private.write_admin_audit(
      'level_confirmed', 'user', new.id::text,
      jsonb_build_object('from', old.level, 'to', new.level),
      v_actor
    );
  end if;

  if old.is_exempt is distinct from new.is_exempt then
    perform phase1_private.write_admin_audit(
      'alumni_exempt_toggled', 'user', new.id::text,
      jsonb_build_object('from', old.is_exempt, 'to', new.is_exempt),
      v_actor
    );
  end if;

  if old.expires_at is distinct from new.expires_at then
    perform phase1_private.write_admin_audit(
      case when new.expires_at is not null then 'account_expired' else 'expiration_cleared' end,
      'user', new.id::text,
      jsonb_build_object('from', old.expires_at, 'to', new.expires_at),
      v_actor
    );
  end if;

  if old.last_reminder_at is distinct from new.last_reminder_at then
    perform phase1_private.write_admin_audit(
      'user_nudged', 'user', new.id::text,
      jsonb_build_object('last_reminder_at', new.last_reminder_at),
      v_actor
    );
  end if;

  return new;
end;
$$;

revoke all on function phase1_private.audit_profile_admin_changes() from public, anon, authenticated;
drop trigger if exists audit_profile_admin_changes on public.profiles;
create trigger audit_profile_admin_changes
  after update on public.profiles
  for each row execute function phase1_private.audit_profile_admin_changes();

-- Role grants: insert = granted, revoked_at set = revoked.
create or replace function phase1_private.audit_role_grant_changes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
begin
  if v_actor is null then
    return coalesce(new, old);
  end if;

  if TG_OP = 'INSERT' then
    perform phase1_private.write_admin_audit(
      'role_granted', 'role_grant', new.id::text,
      jsonb_build_object(
        'user_id', new.user_id, 'role', new.role, 'scope_tier', new.scope_tier,
        'scope_value', new.scope_value, 'expires_at', new.expires_at, 'reason', new.reason
      ),
      v_actor
    );
  elsif TG_OP = 'UPDATE' and old.revoked_at is null and new.revoked_at is not null then
    perform phase1_private.write_admin_audit(
      'role_grant_revoked', 'role_grant', new.id::text,
      jsonb_build_object(
        'user_id', new.user_id, 'role', new.role, 'reason', new.revoke_reason
      ),
      v_actor
    );
  end if;
  return coalesce(new, old);
end;
$$;

revoke all on function phase1_private.audit_role_grant_changes() from public, anon, authenticated;
drop trigger if exists audit_role_grant_changes on public.role_grants;
create trigger audit_role_grant_changes
  after insert or update on public.role_grants
  for each row execute function phase1_private.audit_role_grant_changes();

-- Department directory changes (including direct admin table writes).
create or replace function phase1_private.audit_department_changes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_id text;
  v_action text;
  v_details jsonb;
begin
  if v_actor is null then
    return coalesce(new, old);
  end if;

  if TG_OP = 'INSERT' then
    v_action := 'department_created';
    v_id := new.id::text;
    v_details := jsonb_build_object('name', new.name, 'faculty', new.faculty);
  elsif TG_OP = 'UPDATE' then
    if old.name is not distinct from new.name and old.faculty is not distinct from new.faculty then
      return new;
    end if;
    v_action := 'department_updated';
    v_id := new.id::text;
    v_details := jsonb_build_object(
      'from', jsonb_build_object('name', old.name, 'faculty', old.faculty),
      'to', jsonb_build_object('name', new.name, 'faculty', new.faculty)
    );
  else
    v_action := 'department_deleted';
    v_id := old.id::text;
    v_details := jsonb_build_object('name', old.name, 'faculty', old.faculty);
  end if;

  perform phase1_private.write_admin_audit(v_action, 'department', v_id, v_details, v_actor);
  return coalesce(new, old);
end;
$$;

revoke all on function phase1_private.audit_department_changes() from public, anon, authenticated;
drop trigger if exists audit_department_changes on public.departments;
create trigger audit_department_changes
  after insert or update or delete on public.departments
  for each row execute function phase1_private.audit_department_changes();

-- Deployment settings changes (email domain, session year, ...).
create or replace function phase1_private.audit_app_setting_changes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_key text;
  v_details jsonb;
begin
  if v_actor is null then
    return coalesce(new, old);
  end if;

  if TG_OP = 'INSERT' then
    v_key := new.key;
    v_details := jsonb_build_object('value', new.value);
  elsif TG_OP = 'UPDATE' then
    if old.value is not distinct from new.value then
      return new;
    end if;
    v_key := new.key;
    v_details := jsonb_build_object('from', old.value, 'to', new.value);
  else
    v_key := old.key;
    v_details := jsonb_build_object('from', old.value);
  end if;

  perform phase1_private.write_admin_audit(
    'setting_changed', 'setting', v_key, v_details, v_actor
  );
  return coalesce(new, old);
end;
$$;

revoke all on function phase1_private.audit_app_setting_changes() from public, anon, authenticated;
drop trigger if exists audit_app_setting_changes on public.app_settings;
create trigger audit_app_setting_changes
  after insert or update or delete on public.app_settings
  for each row execute function phase1_private.audit_app_setting_changes();

-- Moderation report resolutions (dismiss, message deleted, user blocked).
create or replace function phase1_private.audit_report_changes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
begin
  if v_actor is null or old.status is not distinct from new.status then
    return new;
  end if;

  perform phase1_private.write_admin_audit(
    case
      when new.status = 'dismissed' then 'report_dismissed'
      when new.status = 'resolved' then 'report_resolved'
      else 'report_updated'
    end,
    'report',
    new.id::text,
    jsonb_strip_nulls(jsonb_build_object(
      'from', old.status,
      'to', new.status,
      'resolution_action', new.resolution_action,
      'reported_user_id', new.reported_user_id,
      'message_id', new.message_id
    )),
    v_actor
  );
  return new;
end;
$$;

revoke all on function phase1_private.audit_report_changes() from public, anon, authenticated;
drop trigger if exists audit_report_changes on public.message_reports;
create trigger audit_report_changes
  after update on public.message_reports
  for each row execute function phase1_private.audit_report_changes();

-- Admin replacement of a class rep's department invite.
create or replace function phase1_private.audit_rep_invite_changes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
begin
  if v_actor is null or not coalesce(public.is_admin(), false) then
    return new;
  end if;
  perform phase1_private.write_admin_audit(
    'rep_invite_replaced', 'user', new.rep::text,
    jsonb_build_object('department', new.dept, 'expires_at', new.expires),
    v_actor
  );
  return new;
end;
$$;

revoke all on function phase1_private.audit_rep_invite_changes() from public, anon, authenticated;
drop trigger if exists audit_rep_invite_changes on phase1_private.rep_invites;
create trigger audit_rep_invite_changes
  after insert or update on phase1_private.rep_invites
  for each row execute function phase1_private.audit_rep_invite_changes();

notify pgrst, 'reload schema';
