-- Rollback for 20261220_capability_grants.sql.
-- Restores the five can_*() functions to the bodies they had before the
-- migration, then removes the catalog, the grants and every helper.

-- 1. Restore pre-migration functions -----------------------------------------

create or replace function public.can_submit_notice()
returns boolean
language sql stable security definer
set search_path = ''
as $function$
  select public.is_approved() and exists (
    select 1 from public.profiles p
     where p.id = auth.uid()
       and p.status = 'approved'
       and p.role in ('founder', 'faculty_admin', 'lecturer', 'dept_admin', 'class_rep')
  )
$function$;

create or replace function public.scoped_publish_instant(
  p_actor uuid, p_tier text, p_faculty text, p_department text, p_level text
) returns boolean language sql stable security definer set search_path = '' as $function$
  select case
    when p_actor is null or p_tier is null then false
    else exists (
      select 1 from public.profiles a
       where a.id = p_actor and a.status = 'approved'
         and case a.role
               when 'founder' then p_tier in ('global','faculty','department','level')
               when 'faculty_admin' then
                 p_tier in ('faculty','department','level')
                 and nullif(btrim(a.faculty), '') is not null
                 and lower(btrim(a.faculty)) = lower(btrim(coalesce(p_faculty, '')))
               when 'dept_admin' then
                 p_tier in ('department','level')
                 and nullif(btrim(a.department), '') is not null
                 and lower(btrim(a.department)) = lower(btrim(coalesce(p_department, '')))
               when 'lecturer' then
                 p_tier in ('department','level')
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
  select public.scoped_publish_instant(auth.uid(), p_tier, p_faculty, p_department, p_level)
$function$;

create or replace function public.can_review_notice(p_kind text, p_value text, p_author_department text)
returns boolean language plpgsql stable security definer set search_path = public as $function$
declare me record;
begin
  if not public.is_approved() then return false; end if;
  select role, department, level into me from public.profiles where id = auth.uid();
  if me.role in ('admin', 'lecturer', 'staff') then return true; end if;
  if me.role = 'dept_helper' then
    if coalesce(p_kind, '') = 'department' then return p_value = me.department; end if;
    if coalesce(p_kind, '') = 'level' then return p_author_department = me.department; end if;
    return false;
  end if;
  if me.role = 'class_rep' then
    return coalesce(p_kind, '') = 'level'
      and p_value = me.level
      and p_author_department = me.department;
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
$function$;

-- 2. Drop the grant machinery ------------------------------------------------
-- Order matters. The two RPCs return public.role_grants, so they must go before
-- the table; the grants policy calls has_capability(), so the helper can only go
-- once the table that owns the policy is gone.

drop function if exists public.revoke_role_grant(uuid, text);
drop function if exists public.grant_role(uuid, text, text, text, timestamptz, text);
drop table if exists public.role_grants;
drop table if exists public.role_capabilities;
drop table if exists public.capability_roles;
drop table if exists public.capabilities;
drop trigger if exists guard_role_grant on public.role_grants;
drop function if exists public.guard_role_grant();
drop function if exists public.has_any_capability(text[], text, text, uuid);
drop function if exists public.has_capability(text, text, text, uuid);
drop function if exists public.effective_roles(uuid);
drop function if exists public.actor_scope(uuid);
drop function if exists public.scope_covers(text, text, text, text);
drop function if exists public.department_faculty(text);
