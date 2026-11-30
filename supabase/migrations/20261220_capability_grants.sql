-- Capability model on the server: one catalog of capabilities and roles, plus a
-- grants table that carries scope and expiry.
--
-- Re-runnable. Rollback: supabase/rollbacks/20261220_capability_grants_down.sql
--
--   1. catalog tables + the matrix seeded from src/config/capabilities.ts
--   2. role_grants: grant-only roles, bounded by scope and by time
--   3. scope_covers / effective_roles / has_capability
--   4. the can_*() functions gain a capability path, and keep their stored-role
--      branch until grants have run in production for a term
--
-- A grant never changes a stored role. It adds a bundle of capabilities for a
-- window: a lecturer who moderates for a semester, an office clerk who answers
-- the bursary desk, a society lead who runs one page.

-- 1. Catalog -----------------------------------------------------------------

create table if not exists public.capabilities (
  id text primary key,
  grouping text not null,
  label text not null
);

create table if not exists public.capability_roles (
  role text primary key,
  label text not null,
  scope_tier text not null
    check (scope_tier in ('self', 'level', 'department', 'faculty', 'institution', 'global')),
  grant_only boolean not null default false,
  summary text not null
);

create table if not exists public.role_capabilities (
  role text not null references public.capability_roles(role) on delete cascade,
  capability text not null references public.capabilities(id) on delete cascade,
  primary key (role, capability)
);

-- 2. Grants ------------------------------------------------------------------

create table if not exists public.role_grants (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null references public.capability_roles(role),
  scope_tier text not null default 'self'
    check (scope_tier in ('self', 'level', 'department', 'faculty', 'institution', 'global')),
  scope_value text,
  granted_by uuid references public.profiles(id) on delete set null,
  granted_at timestamptz not null default now(),
  expires_at timestamptz,
  reason text,
  revoked_at timestamptz,
  revoked_by uuid references public.profiles(id) on delete set null,
  revoke_reason text,
  -- self and global carry no value; every narrower tier must name its cohort.
  constraint role_grants_scope_value_check check (
    case
      when scope_tier in ('self', 'global') then scope_value is null
      else nullif(btrim(coalesce(scope_value, '')), '') is not null
    end
  ),
  constraint role_grants_window_check check (expires_at is null or expires_at > granted_at)
);

create unique index if not exists role_grants_one_active_per_scope
  on public.role_grants (user_id, role, scope_tier, coalesce(lower(btrim(scope_value)), ''))
  where revoked_at is null;

create index if not exists role_grants_live_lookup
  on public.role_grants (user_id, expires_at)
  where revoked_at is null;

create or replace function public.guard_role_grant()
returns trigger language plpgsql security definer set search_path = '' as $function$
begin
  if not exists (
    select 1 from public.capability_roles r where r.role = new.role and r.grant_only
  ) then
    raise exception 'Only grant-only roles can be granted (got %)', new.role;
  end if;
  if new.granted_by is null then
    new.granted_by := (select auth.uid());
  end if;
  return new;
end;
$function$;

drop trigger if exists guard_role_grant on public.role_grants;
create trigger guard_role_grant
  before insert or update on public.role_grants
  for each row execute function public.guard_role_grant();

-- 3. Scope and capability resolution -----------------------------------------

create or replace function public.department_faculty(p_department text)
returns text language sql stable security definer set search_path = '' as $function$
  select lower(btrim(d.faculty))
    from public.departments d
   where nullif(btrim(coalesce(p_department, '')), '') is not null
     and lower(btrim(d.name)) = lower(btrim(p_department))
   limit 1
$function$;

-- Does a holder at (a_tier, a_value) cover a request at (t_tier, t_value)?
-- A null target tier means "does this actor hold the capability at all".
create or replace function public.scope_covers(
  a_tier text, a_value text, t_tier text, t_value text
) returns boolean language sql stable security definer set search_path = '' as $function$
  select case
    when t_tier is null then true
    when coalesce(a_tier, 'self') = 'global' then true
    when coalesce(a_tier, 'self') = 'self' then t_tier = 'self'
    when t_tier = 'global' then false
    when t_tier = 'self' then true
    when t_tier = 'level' then
      case when a_tier = 'level'
        then lower(btrim(coalesce(a_value, ''))) = lower(btrim(coalesce(t_value, '')))
        else true
      end
    when t_tier = 'department' then
      case a_tier
        when 'level' then false
        when 'department' then
          lower(btrim(coalesce(a_value, ''))) = lower(btrim(coalesce(t_value, '')))
        when 'faculty' then
          public.department_faculty(t_value) is not distinct from lower(btrim(coalesce(a_value, '')))
        else true
      end
    when t_tier = 'faculty' then
      case a_tier
        when 'faculty' then
          lower(btrim(coalesce(a_value, ''))) = lower(btrim(coalesce(t_value, '')))
        when 'level' then false
        when 'department' then false
        else true
      end
    when t_tier = 'institution' then coalesce(a_tier, 'self') = 'institution'
    else false
  end
$function$;

-- A stored role, plus every live grant. Unapproved accounts resolve to nothing,
-- so an applicant holds no capability whatever role sits on the row.
create or replace function public.effective_roles(p_user uuid default null)
returns table (role text, scope_tier text, scope_value text, grant_id uuid, expires_at timestamptz)
language sql stable security definer set search_path = '' as $function$
  with me as (
    select p.id, p.role, p.status
      from public.profiles p
     where p.id = coalesce(p_user, (select auth.uid()))
  )
  select r.role, r.scope_tier, null::text, null::uuid, null::timestamptz
    from me
    join public.capability_roles r on r.role = me.role
   where me.status = 'approved'
  union all
  select g.role, g.scope_tier,
         nullif(lower(btrim(coalesce(g.scope_value, ''))), ''),
         g.id, g.expires_at
    from me
    join public.role_grants g on g.user_id = me.id
   where me.status = 'approved'
     and g.revoked_at is null
     and (g.expires_at is null or g.expires_at > now())
$function$;

create or replace function public.has_capability(
  p_capability text,
  p_scope_tier text default null,
  p_scope_value text default null,
  p_user uuid default null
) returns boolean language sql stable security definer set search_path = '' as $function$
  select exists (
    select 1
      from public.effective_roles(coalesce(p_user, (select auth.uid()))) e
      join public.role_capabilities rc on rc.role = e.role
     where rc.capability = p_capability
       and public.scope_covers(e.scope_tier, e.scope_value, p_scope_tier, p_scope_value)
  )
$function$;

create or replace function public.has_any_capability(
  p_capabilities text[],
  p_scope_tier text default null,
  p_scope_value text default null,
  p_user uuid default null
) returns boolean language sql stable security definer set search_path = '' as $function$
  select exists (
    select 1
      from unnest(coalesce(p_capabilities, array[]::text[])) as wanted(capability)
     where public.has_capability(wanted.capability, p_scope_tier, p_scope_value, p_user)
  )
$function$;

-- The actor's own reach, used to stop a grant wider than the granter.
create or replace function public.actor_scope(p_user uuid default null)
returns table (tier text, value text)
language sql stable security definer set search_path = '' as $function$
  select r.scope_tier,
         case r.scope_tier
           when 'faculty' then lower(btrim(coalesce(p.faculty, '')))
           when 'department' then lower(btrim(coalesce(p.department, '')))
           when 'level' then lower(btrim(coalesce(p.level, '')))
           else null
         end
    from public.profiles p
    join public.capability_roles r on r.role = p.role
   where p.id = coalesce(p_user, (select auth.uid()))
     and p.status = 'approved'
   limit 1
$function$;

-- BEGIN GENERATED MATRIX (scripts/emit-capability-seed.mjs) — do not edit by hand
insert into public.capability_roles (role, label, scope_tier, grant_only, summary) values
  ('founder', 'Founder', 'global', false, 'Owns the platform: every queue, every scope, every setting.'),
  ('institution_admin', 'Institution admin', 'institution', true, 'Runs one institution end to end, including staff approvals.'),
  ('faculty_admin', 'Faculty admin', 'faculty', false, 'Approves people and publishes inside one faculty.'),
  ('dept_admin', 'Department admin', 'department', false, 'Runs a department: approvals, timetable and notices.'),
  ('lecturer', 'Lecturer', 'department', false, 'Teaches: publishes materials and moves the timetable.'),
  ('class_rep', 'Class rep', 'level', false, 'Speaks for one class and verifies its members.'),
  ('student', 'Student', 'self', false, 'Reads, talks and posts to Gist. Nothing official.'),
  ('alumni', 'Alumni', 'self', false, 'Keeps the community and the alumni lane, no campus authority.'),
  ('moderator', 'Moderator', 'faculty', true, 'Trust and safety: works reports, hides harm, never edits roles.'),
  ('office_staff', 'Office / unit staff', 'department', true, 'Answers the desk and speaks for one office page.'),
  ('org_lead', 'Society lead', 'department', true, 'Runs a society page and its group chat.'),
  ('applicant', 'Applicant', 'self', false, 'Signed up but not approved yet: can read, cannot post.')
on conflict (role) do update
  set label = excluded.label,
      scope_tier = excluded.scope_tier,
      grant_only = excluded.grant_only,
      summary = excluded.summary;

insert into public.capabilities (id, grouping, label) values
  ('admin.panel.access', 'access', 'Open the admin panel'),
  ('roles.view', 'access', 'Read the capability matrix'),
  ('users.approve.student', 'access', 'Approve students and alumni'),
  ('users.approve.staff', 'access', 'Approve staff'),
  ('users.assign_role', 'access', 'Assign roles'),
  ('users.suspend', 'access', 'Suspend an account'),
  ('users.verify.class', 'access', 'Verify own class'),
  ('insights.view', 'access', 'See management insights'),
  ('notice.publish.global', 'notice', 'Publish campus-wide notices'),
  ('notice.publish.faculty', 'notice', 'Publish faculty notices'),
  ('notice.publish.department', 'notice', 'Publish department notices'),
  ('notice.publish.level', 'notice', 'Publish class notices'),
  ('notice.review', 'notice', 'Review notice submissions'),
  ('notice.acknowledge.stats', 'notice', 'Read acknowledge rates'),
  ('timetable.edit', 'academics', 'Edit the timetable'),
  ('materials.publish', 'academics', 'Publish study materials'),
  ('materials.review', 'academics', 'Review materials'),
  ('gpa.export', 'academics', 'Export results'),
  ('radar.update', 'community', 'Update class radar'),
  ('gist.post', 'community', 'Post to Gist'),
  ('gist.moderate', 'community', 'Moderate Gist'),
  ('chat.create.group', 'community', 'Create a group chat'),
  ('chat.moderate', 'community', 'Moderate chats'),
  ('reports.review', 'community', 'Work the report queue'),
  ('page.publish', 'community', 'Publish to a page'),
  ('desk.answer', 'community', 'Answer the service desk'),
  ('market.list', 'community', 'List in the marketplace'),
  ('account.export', 'account', 'Export own data'),
  ('account.delete', 'account', 'Delete own account')
on conflict (id) do update
  set grouping = excluded.grouping,
      label = excluded.label;

insert into public.role_capabilities (role, capability) values
  ('founder', 'admin.panel.access'),
  ('founder', 'roles.view'),
  ('founder', 'users.approve.student'),
  ('founder', 'users.approve.staff'),
  ('founder', 'users.assign_role'),
  ('founder', 'users.suspend'),
  ('founder', 'users.verify.class'),
  ('founder', 'insights.view'),
  ('founder', 'notice.publish.global'),
  ('founder', 'notice.publish.faculty'),
  ('founder', 'notice.publish.department'),
  ('founder', 'notice.publish.level'),
  ('founder', 'notice.review'),
  ('founder', 'notice.acknowledge.stats'),
  ('founder', 'timetable.edit'),
  ('founder', 'materials.publish'),
  ('founder', 'materials.review'),
  ('founder', 'gpa.export'),
  ('founder', 'radar.update'),
  ('founder', 'gist.post'),
  ('founder', 'gist.moderate'),
  ('founder', 'chat.create.group'),
  ('founder', 'chat.moderate'),
  ('founder', 'reports.review'),
  ('founder', 'page.publish'),
  ('founder', 'desk.answer'),
  ('founder', 'market.list'),
  ('founder', 'account.export'),
  ('founder', 'account.delete'),
  ('institution_admin', 'admin.panel.access'),
  ('institution_admin', 'roles.view'),
  ('institution_admin', 'users.approve.student'),
  ('institution_admin', 'users.approve.staff'),
  ('institution_admin', 'users.assign_role'),
  ('institution_admin', 'users.suspend'),
  ('institution_admin', 'users.verify.class'),
  ('institution_admin', 'insights.view'),
  ('institution_admin', 'notice.publish.faculty'),
  ('institution_admin', 'notice.publish.department'),
  ('institution_admin', 'notice.publish.level'),
  ('institution_admin', 'notice.review'),
  ('institution_admin', 'notice.acknowledge.stats'),
  ('institution_admin', 'timetable.edit'),
  ('institution_admin', 'materials.publish'),
  ('institution_admin', 'materials.review'),
  ('institution_admin', 'gpa.export'),
  ('institution_admin', 'radar.update'),
  ('institution_admin', 'gist.post'),
  ('institution_admin', 'gist.moderate'),
  ('institution_admin', 'chat.create.group'),
  ('institution_admin', 'chat.moderate'),
  ('institution_admin', 'reports.review'),
  ('institution_admin', 'page.publish'),
  ('institution_admin', 'desk.answer'),
  ('institution_admin', 'market.list'),
  ('institution_admin', 'account.export'),
  ('institution_admin', 'account.delete'),
  ('faculty_admin', 'gist.post'),
  ('faculty_admin', 'chat.create.group'),
  ('faculty_admin', 'account.export'),
  ('faculty_admin', 'account.delete'),
  ('faculty_admin', 'notice.publish.department'),
  ('faculty_admin', 'notice.publish.level'),
  ('faculty_admin', 'notice.review'),
  ('faculty_admin', 'notice.acknowledge.stats'),
  ('faculty_admin', 'timetable.edit'),
  ('faculty_admin', 'materials.publish'),
  ('faculty_admin', 'materials.review'),
  ('faculty_admin', 'gist.moderate'),
  ('faculty_admin', 'chat.moderate'),
  ('faculty_admin', 'admin.panel.access'),
  ('faculty_admin', 'roles.view'),
  ('faculty_admin', 'insights.view'),
  ('faculty_admin', 'users.approve.student'),
  ('faculty_admin', 'users.approve.staff'),
  ('faculty_admin', 'users.assign_role'),
  ('faculty_admin', 'users.suspend'),
  ('faculty_admin', 'notice.publish.faculty'),
  ('faculty_admin', 'reports.review'),
  ('faculty_admin', 'page.publish'),
  ('dept_admin', 'gist.post'),
  ('dept_admin', 'chat.create.group'),
  ('dept_admin', 'account.export'),
  ('dept_admin', 'account.delete'),
  ('dept_admin', 'notice.publish.department'),
  ('dept_admin', 'notice.publish.level'),
  ('dept_admin', 'notice.review'),
  ('dept_admin', 'notice.acknowledge.stats'),
  ('dept_admin', 'timetable.edit'),
  ('dept_admin', 'materials.publish'),
  ('dept_admin', 'materials.review'),
  ('dept_admin', 'gist.moderate'),
  ('dept_admin', 'chat.moderate'),
  ('dept_admin', 'admin.panel.access'),
  ('dept_admin', 'roles.view'),
  ('dept_admin', 'insights.view'),
  ('dept_admin', 'users.approve.student'),
  ('dept_admin', 'users.assign_role'),
  ('dept_admin', 'users.suspend'),
  ('dept_admin', 'reports.review'),
  ('dept_admin', 'page.publish'),
  ('lecturer', 'gist.post'),
  ('lecturer', 'chat.create.group'),
  ('lecturer', 'account.export'),
  ('lecturer', 'account.delete'),
  ('lecturer', 'notice.publish.department'),
  ('lecturer', 'notice.publish.level'),
  ('lecturer', 'notice.review'),
  ('lecturer', 'notice.acknowledge.stats'),
  ('lecturer', 'timetable.edit'),
  ('lecturer', 'materials.publish'),
  ('lecturer', 'materials.review'),
  ('lecturer', 'gist.moderate'),
  ('lecturer', 'chat.moderate'),
  ('class_rep', 'gist.post'),
  ('class_rep', 'chat.create.group'),
  ('class_rep', 'account.export'),
  ('class_rep', 'account.delete'),
  ('class_rep', 'notice.publish.level'),
  ('class_rep', 'notice.review'),
  ('class_rep', 'notice.acknowledge.stats'),
  ('class_rep', 'timetable.edit'),
  ('class_rep', 'materials.publish'),
  ('class_rep', 'users.verify.class'),
  ('class_rep', 'radar.update'),
  ('class_rep', 'market.list'),
  ('class_rep', 'gist.moderate'),
  ('class_rep', 'chat.moderate'),
  ('student', 'gist.post'),
  ('student', 'chat.create.group'),
  ('student', 'account.export'),
  ('student', 'account.delete'),
  ('student', 'market.list'),
  ('student', 'gpa.export'),
  ('alumni', 'gist.post'),
  ('alumni', 'chat.create.group'),
  ('alumni', 'account.export'),
  ('alumni', 'account.delete'),
  ('alumni', 'market.list'),
  ('alumni', 'gpa.export'),
  ('moderator', 'gist.post'),
  ('moderator', 'chat.create.group'),
  ('moderator', 'account.export'),
  ('moderator', 'account.delete'),
  ('moderator', 'reports.review'),
  ('moderator', 'gist.moderate'),
  ('moderator', 'chat.moderate'),
  ('moderator', 'notice.review'),
  ('office_staff', 'gist.post'),
  ('office_staff', 'chat.create.group'),
  ('office_staff', 'account.export'),
  ('office_staff', 'account.delete'),
  ('office_staff', 'page.publish'),
  ('office_staff', 'desk.answer'),
  ('office_staff', 'notice.publish.department'),
  ('office_staff', 'notice.acknowledge.stats'),
  ('org_lead', 'gist.post'),
  ('org_lead', 'chat.create.group'),
  ('org_lead', 'account.export'),
  ('org_lead', 'account.delete'),
  ('org_lead', 'page.publish'),
  ('org_lead', 'market.list')
on conflict (role, capability) do nothing;
-- END GENERATED MATRIX
-- 4. Grant and revoke --------------------------------------------------------

create or replace function public.grant_role(
  p_user uuid,
  p_role text,
  p_scope_tier text default 'self',
  p_scope_value text default null,
  p_expires_at timestamptz default null,
  p_reason text default null
) returns public.role_grants language plpgsql security definer set search_path = '' as $function$
declare
  v_scope record;
  v_row public.role_grants;
begin
  if not public.has_capability('users.assign_role') then
    raise exception 'You cannot grant roles';
  end if;
  if p_user is null or p_user = (select auth.uid()) then
    raise exception 'You cannot grant a role to yourself';
  end if;
  if not exists (select 1 from public.profiles t where t.id = p_user) then
    raise exception 'No such account';
  end if;

  select * into v_scope from public.actor_scope() limit 1;
  if v_scope.tier is null then
    raise exception 'Your account has no scope to grant from';
  end if;
  if not public.scope_covers(v_scope.tier, v_scope.value, p_scope_tier, p_scope_value) then
    raise exception 'That scope is wider than your own';
  end if;
  if p_expires_at is not null and p_expires_at <= now() then
    raise exception 'Expiry must be in the future';
  end if;

  insert into public.role_grants (user_id, role, scope_tier, scope_value, granted_by, expires_at, reason)
  values (p_user, p_role, coalesce(p_scope_tier, 'self'), p_scope_value, (select auth.uid()), p_expires_at, p_reason)
  returning * into v_row;

  return v_row;
end;
$function$;

create or replace function public.revoke_role_grant(p_id uuid, p_reason text default null)
returns public.role_grants language plpgsql security definer set search_path = '' as $function$
declare v_row public.role_grants;
begin
  if not public.has_capability('users.assign_role') then
    raise exception 'You cannot revoke grants';
  end if;

  update public.role_grants
     set revoked_at = now(),
         revoked_by = (select auth.uid()),
         revoke_reason = coalesce(nullif(btrim(coalesce(p_reason, '')), ''), revoke_reason)
   where id = p_id
     and revoked_at is null
  returning * into v_row;

  if v_row.id is null then
    raise exception 'Grant not found or already revoked';
  end if;
  return v_row;
end;
$function$;

-- 5. RLS ---------------------------------------------------------------------

alter table public.capabilities enable row level security;
alter table public.capability_roles enable row level security;
alter table public.role_capabilities enable row level security;
alter table public.role_grants enable row level security;

drop policy if exists "Capability catalog is readable" on public.capabilities;
create policy "Capability catalog is readable" on public.capabilities
  for select to authenticated using (true);

drop policy if exists "Capability roles are readable" on public.capability_roles;
create policy "Capability roles are readable" on public.capability_roles
  for select to authenticated using (true);

drop policy if exists "Role capabilities are readable" on public.role_capabilities;
create policy "Role capabilities are readable" on public.role_capabilities
  for select to authenticated using (true);

-- A person sees their own grants; people who hand them out see all of them.
-- Writes go through grant_role()/revoke_role_grant() only, never the table.
drop policy if exists "Read own grants or all grants as a granter" on public.role_grants;
create policy "Read own grants or all grants as a granter" on public.role_grants
  for select to authenticated using (
    user_id = (select auth.uid())
    or public.has_capability('users.assign_role')
    or public.has_capability('roles.view')
  );

revoke all on table public.capabilities from anon, authenticated;
revoke all on table public.capability_roles from anon, authenticated;
revoke all on table public.role_capabilities from anon, authenticated;
revoke all on table public.role_grants from anon, authenticated;
grant select on table public.capabilities to authenticated;
grant select on table public.capability_roles to authenticated;
grant select on table public.role_capabilities to authenticated;
grant select on table public.role_grants to authenticated;

-- 6. Capability paths in the can_*() functions -------------------------------
-- Each keeps a stored-role branch, so nothing that works today stops working,
-- while a grant-only role can act inside its scope and window. can_review_notice
-- is the one branch that changes rather than being copied: the old body keyed on
-- 'admin'/'staff'/'dept_helper', roles profiles no longer permits, so every real
-- admin was refused. It now follows the same scope ladder as
-- scoped_publish_instant(): founder anywhere, faculty admin in their faculty,
-- department admin and lecturer in their department, class rep in their level.

create or replace function public.can_submit_notice()
returns boolean language sql stable security definer set search_path = '' as $function$
  select public.is_approved() and (
    public.has_any_capability(array[
      'notice.publish.global',
      'notice.publish.faculty',
      'notice.publish.department',
      'notice.publish.level'
    ])
    or exists (
      select 1 from public.profiles p
       where p.id = (select auth.uid())
         and p.status = 'approved'
         and p.role in ('founder', 'faculty_admin', 'lecturer', 'dept_admin', 'class_rep')
    )
  )
$function$;

create or replace function public.scoped_publish_instant(
  p_actor uuid, p_tier text, p_faculty text, p_department text, p_level text
) returns boolean language sql stable security definer set search_path = '' as $function$
  select case
    when p_actor is null or p_tier is null then false
    else
      public.has_capability(
        'notice.publish.' || p_tier,
        p_tier,
        case p_tier
          when 'faculty' then p_faculty
          when 'department' then p_department
          when 'level' then p_level
        end,
        p_actor
      )
      or exists (
        select 1 from public.profiles a
         where a.id = p_actor and a.status = 'approved'
           and case a.role
                 when 'founder' then p_tier in ('global', 'faculty', 'department', 'level')
                 when 'faculty_admin' then
                   p_tier in ('faculty', 'department', 'level')
                   and nullif(btrim(a.faculty), '') is not null
                   and lower(btrim(a.faculty)) = lower(btrim(coalesce(p_faculty, '')))
                 when 'dept_admin' then
                   p_tier in ('department', 'level')
                   and nullif(btrim(a.department), '') is not null
                   and lower(btrim(a.department)) = lower(btrim(coalesce(p_department, '')))
                 when 'lecturer' then
                   p_tier in ('department', 'level')
                   and nullif(btrim(a.department), '') is not null
                   and lower(btrim(a.department)) = lower(btrim(coalesce(p_department, '')))
                 when 'class_rep' then
                   p_tier = 'level'
                   and nullif(btrim(a.department), '') is not null
                   and nullif(btrim(a.level), '') is not null
                   and lower(btrim(a.department)) = lower(btrim(coalesce(p_department, '')))
                   and lower(btrim(a.level)) = lower(btrim(coalesce(p_level, '')))
                 else false
               end
      )
  end
$function$;

create or replace function public.can_review_scoped_item(
  p_tier text, p_faculty text, p_department text, p_level text
) returns boolean language sql stable security definer set search_path = '' as $function$
  select public.has_any_capability(
           array['notice.review', 'materials.review'],
           p_tier,
           case p_tier
             when 'faculty' then p_faculty
             when 'department' then p_department
             when 'level' then p_level
           end
         )
         or public.scoped_publish_instant((select auth.uid()), p_tier, p_faculty, p_department, p_level)
$function$;

create or replace function public.can_review_notice(
  p_kind text, p_value text, p_author_department text
) returns boolean language plpgsql stable security definer set search_path = '' as $function$
declare
  me record;
  v_tier text;
begin
  if not public.is_approved() then
    return false;
  end if;

  v_tier := case
    when coalesce(p_kind, '') = 'school' then 'global'
    when coalesce(p_kind, '') in ('global', 'faculty', 'department', 'level') then p_kind
    else 'department'
  end;

  if public.has_any_capability(
       array['notice.review', 'materials.review'],
       v_tier,
       case v_tier
         when 'faculty' then p_value
         when 'department' then coalesce(p_author_department, p_value)
         when 'level' then p_value
       end
     ) then
    return true;
  end if;

  -- The stored-role ladder mirrors scoped_publish_instant(): an admin reviews
  -- inside the scope they may publish to, never above it. The old body named
  -- 'admin'/'staff'/'dept_helper', none of which exist on profiles any more, so
  -- it let a lecturer review a campus notice while refusing every real admin.
  select role, faculty, department, level into me from public.profiles where id = (select auth.uid());

  if me.role = 'founder' then
    return true;
  end if;

  if me.role = 'faculty_admin' then
    return nullif(btrim(coalesce(me.faculty, '')), '') is not null
      and case v_tier
        when 'faculty' then lower(btrim(coalesce(p_value, ''))) = lower(btrim(me.faculty))
        when 'department' then
          public.department_faculty(p_value) is not distinct from lower(btrim(me.faculty))
        when 'level' then
          public.department_faculty(coalesce(p_author_department, p_value))
            is not distinct from lower(btrim(me.faculty))
        else false
      end;
  end if;

  if me.role in ('dept_admin', 'lecturer') then
    return nullif(btrim(coalesce(me.department, '')), '') is not null
      and case v_tier
        when 'department' then lower(btrim(coalesce(p_value, ''))) = lower(btrim(me.department))
        when 'level' then
          lower(btrim(coalesce(p_author_department, ''))) = lower(btrim(me.department))
        else false
      end;
  end if;

  if me.role = 'class_rep' then
    return v_tier = 'level'
      and lower(btrim(coalesce(p_value, ''))) = lower(btrim(coalesce(me.level, '')))
      and lower(btrim(coalesce(p_author_department, ''))) = lower(btrim(coalesce(me.department, '')));
  end if;

  return false;
end;
$function$;

create or replace function public.can_moderate_user(actor_id uuid, target_id uuid)
returns boolean language sql stable security definer set search_path = '' as $function$
  select public.can_manage_user(actor_id, target_id)
      or exists (
        select 1
          from public.profiles actor
          join public.profiles target on target.id = target_id
         where actor.id = actor_id
           and actor.status = 'approved'
           and actor.role = 'class_rep'
           and nullif(btrim(actor.department), '') is not null
           and lower(btrim(actor.department)) = lower(btrim(coalesce(target.department, '')))
           and nullif(btrim(actor.level), '') is not null
           and lower(btrim(actor.level)) = lower(btrim(coalesce(target.level, '')))
      )
      or exists (
        select 1
          from public.profiles target
         where target.id = target_id
           -- A moderator may action students, alumni and class reps, but never
           -- another moderator or anyone admin-ranked.
           and target.role in ('student', 'alumni', 'class_rep')
           and public.has_capability('chat.moderate', 'department', target.department, actor_id)
           and public.has_capability('chat.moderate', 'level', target.level, actor_id)
      )
$function$;

-- 7. Execute rights ----------------------------------------------------------

revoke all on function public.has_capability(text, text, text, uuid) from public, anon;
revoke all on function public.has_any_capability(text[], text, text, uuid) from public, anon;
revoke all on function public.effective_roles(uuid) from public, anon;
revoke all on function public.actor_scope(uuid) from public, anon;
revoke all on function public.scope_covers(text, text, text, text) from public, anon;
revoke all on function public.department_faculty(text) from public, anon;
revoke all on function public.grant_role(uuid, text, text, text, timestamptz, text) from public, anon;
revoke all on function public.revoke_role_grant(uuid, text) from public, anon;

grant execute on function public.has_capability(text, text, text, uuid) to authenticated;
grant execute on function public.has_any_capability(text[], text, text, uuid) to authenticated;
grant execute on function public.effective_roles(uuid) to authenticated;
grant execute on function public.actor_scope(uuid) to authenticated;
grant execute on function public.scope_covers(text, text, text, text) to authenticated;
grant execute on function public.department_faculty(text) to authenticated;
grant execute on function public.grant_role(uuid, text, text, text, timestamptz, text) to authenticated;
grant execute on function public.revoke_role_grant(uuid, text) to authenticated;

grant execute on function public.can_submit_notice() to authenticated;
grant execute on function public.scoped_publish_instant(uuid, text, text, text, text) to authenticated;
grant execute on function public.can_review_scoped_item(text, text, text, text) to authenticated;
grant execute on function public.can_review_notice(text, text, text) to authenticated;
grant execute on function public.can_moderate_user(uuid, uuid) to authenticated;

comment on table public.role_grants is
  'Time-boxed, scoped capability bundles for grant-only roles. Expiry is read-time: a grant stops counting the moment expires_at passes, whatever the cleanup does.';
comment on function public.has_capability(text, text, text, uuid) is
  'The one authority check: does this account hold this capability at this scope, now?';
