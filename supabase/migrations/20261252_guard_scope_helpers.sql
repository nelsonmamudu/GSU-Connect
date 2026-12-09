-- 20261252_guard_scope_helpers.sql
--
-- Carries the 20261250 guards forward under a number that has not been applied
-- to the live project yet.
--
-- Why this file exists: main merged an earlier cut of
-- 20261250_revoke_recovery_and_staff_rpcs.sql first, and the live project has
-- recorded that filename. A migration is recorded by name, so the newer
-- statements added to that file after the merge never run against a database
-- that already has it. Renaming the old file would not fix that either — it
-- would re-run it. This file adds the missing statements under a free number:
--
--   * the four review-decision queue / expiry-worker revokes,
--   * the effective_roles(p_user) and actor_scope(p_user) account checks,
--   * the can_manage_user(actor, target) account check, and the two helpers
--     that take an actor id and delegate to it (can_moderate_user,
--     can_assign_role).
--
-- Every statement here is idempotent: revoke/grant are safe to repeat, and
-- `create or replace` re-asserts the same body. Where the live project was
-- fixed by hand, or by the earlier 20261250 cut, this is a no-op.
--
-- can_manage_user(actor_id, target_id) took the actor from its argument and
-- read public.profiles for whatever id it was handed. A signed-in account
-- could pass another person's id and learn whether that person is a founder, a
-- faculty or department admin, or a class rep. It is called by RLS policies
-- (profiles_scoped_management) and by can_review(), so it keeps its client
-- grant; it gains the account check instead: own id or service_role passes,
-- anything else raises 42501.
--
-- can_moderate_user(actor_id, target_id) and can_assign_role(actor_id,
-- target_id, new_role) have the same hole: they read the actor from the
-- argument and return a decision about it. Both get the same check.
--
-- Not changed, because they are safe:
--   * can_review(target) calls can_manage_user(auth.uid(), target) — the actor
--     is always the caller, so the caller learns only about their own reach.
--   * can_submit_notice() takes no actor id and reads auth.uid().
--   * can_review_notice(kind, value, author_department) and
--     can_review_scoped_item(tier, faculty, department, level) take no actor id
--     and read auth.uid().
--
-- ROLLBACK: restore can_manage_user, can_moderate_user and can_assign_role from
-- 20261125_clean_role_scope_hierarchy_v3.sql (can_moderate_user from
-- 20261220_capability_grants.sql), and effective_roles/actor_scope from
-- 20261220_capability_grants.sql. Then, only deliberately:
--   grant execute on function public.claim_review_decision_emails(integer) to authenticated;
--   grant execute on function public.complete_review_decision_email(bigint, text, text) to authenticated;
--   grant execute on function public.review_decision_email_stats() to authenticated;
--   grant execute on function public.anonymize_expired_accounts() to authenticated;
-- The grant alone re-creates the disclosure, so do not roll back the guards
-- without the grant on purpose.

begin;

-- ---------------------------------------------------------------------------
-- 1. Review-decision-email queue and expiry worker — service_role only.
--    Same statements as 20261250, repeated because live has the earlier cut
--    of that file and will not run them from it.
-- ---------------------------------------------------------------------------
revoke all on function public.claim_review_decision_emails(integer)
  from public, anon, authenticated;
revoke all on function public.complete_review_decision_email(bigint, text, text)
  from public, anon, authenticated;
revoke all on function public.review_decision_email_stats()
  from public, anon, authenticated;
revoke all on function public.anonymize_expired_accounts()
  from public, anon, authenticated;

grant execute on function public.claim_review_decision_emails(integer)
  to service_role;
grant execute on function public.complete_review_decision_email(bigint, text, text)
  to service_role;
grant execute on function public.review_decision_email_stats()
  to service_role;
grant execute on function public.anonymize_expired_accounts()
  to service_role;

-- ---------------------------------------------------------------------------
-- 2. effective_roles / actor_scope — guarded, not revoked. Same bodies as the
--    final 20261250 cut. RLS policies and the capability predicates call them,
--    so `authenticated` keeps its grant; another account's id raises 42501.
-- ---------------------------------------------------------------------------
create or replace function public.effective_roles(p_user uuid default null)
returns table (role text, scope_tier text, scope_value text, grant_id uuid, expires_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $fn$
declare
  target uuid := coalesce(p_user, (select auth.uid()));
begin
  if coalesce(auth.jwt() ->> 'role', '') <> 'service_role'
     and target is distinct from (select auth.uid()) then
    raise exception 'You can only read your own roles' using errcode = '42501';
  end if;
  return query
  with me as (
    select p.id, p.role, p.status
      from public.profiles p
     where p.id = target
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
     and (g.expires_at is null or g.expires_at > now());
end $fn$;

create or replace function public.actor_scope(p_user uuid default null)
returns table (tier text, value text)
language plpgsql
stable
security definer
set search_path = ''
as $fn$
declare
  target uuid := coalesce(p_user, (select auth.uid()));
begin
  if coalesce(auth.jwt() ->> 'role', '') <> 'service_role'
     and target is distinct from (select auth.uid()) then
    raise exception 'You can only read your own scope' using errcode = '42501';
  end if;
  return query
  select r.scope_tier,
         case r.scope_tier
           when 'faculty' then lower(btrim(coalesce(p.faculty, '')))
           when 'department' then lower(btrim(coalesce(p.department, '')))
           when 'level' then lower(btrim(coalesce(p.level, '')))
           else null
         end
    from public.profiles p
    join public.capability_roles r on r.role = p.role
   where p.id = target
     and p.status = 'approved'
   limit 1;
end $fn$;

-- ---------------------------------------------------------------------------
-- 3. can_manage_user / can_moderate_user / can_assign_role — same logic, one
--    guard in front. The actor must be the caller, unless the caller is
--    service_role (server jobs and Edge Functions).
-- ---------------------------------------------------------------------------
create or replace function public.can_manage_user(actor_id uuid, target_id uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $function$
begin
  if coalesce(auth.jwt() ->> 'role', '') <> 'service_role'
     and actor_id is distinct from (select auth.uid()) then
    raise exception 'You can only check your own access' using errcode = '42501';
  end if;
  return (
    select case
      when actor_id is null or target_id is null or actor_id = target_id then false
      else exists (
        select 1
          from public.profiles actor
          join public.profiles target on target.id = target_id
         where actor.id = actor_id
           and actor.status = 'approved'
           and case actor.role
                 when 'founder' then true
                 when 'faculty_admin' then
                   target.role in ('lecturer','dept_admin','class_rep','student','alumni')
                   and nullif(btrim(actor.faculty), '') is not null
                   and lower(btrim(actor.faculty)) = lower(btrim(coalesce(target.faculty, '')))
                 when 'dept_admin' then
                   target.role in ('class_rep','student','alumni')
                   and nullif(btrim(actor.department), '') is not null
                   and lower(btrim(actor.department)) = lower(btrim(coalesce(target.department, '')))
                 when 'class_rep' then
                   target.role = 'student'
                   and target.status = 'pending'
                   and nullif(btrim(actor.department), '') is not null
                   and nullif(btrim(actor.level), '') is not null
                   and lower(btrim(actor.department)) = lower(btrim(coalesce(target.department, '')))
                   and lower(btrim(actor.level)) = lower(btrim(coalesce(target.level, '')))
                 else false
               end
      )
    end
  );
end
$function$;

create or replace function public.can_moderate_user(actor_id uuid, target_id uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $function$
begin
  if coalesce(auth.jwt() ->> 'role', '') <> 'service_role'
     and actor_id is distinct from (select auth.uid()) then
    raise exception 'You can only check your own access' using errcode = '42501';
  end if;
  return (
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
             and target.role in ('student', 'alumni', 'class_rep')
             and public.has_capability('chat.moderate', 'department', target.department, actor_id)
             and public.has_capability('chat.moderate', 'level', target.level, actor_id)
        )
  );
end
$function$;

create or replace function public.can_assign_role(actor_id uuid, target_id uuid, new_role text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $function$
begin
  if coalesce(auth.jwt() ->> 'role', '') <> 'service_role'
     and actor_id is distinct from (select auth.uid()) then
    raise exception 'You can only check your own access' using errcode = '42501';
  end if;
  return (
    select public.can_manage_user(actor_id, target_id)
       and exists (select 1 from public.profiles target where target.id = target_id)
       and case (select role from public.profiles where id = actor_id)
             when 'founder' then
               new_role in ('founder','faculty_admin','lecturer','dept_admin','class_rep','student','alumni')
             when 'faculty_admin' then
               new_role in ('lecturer','dept_admin','class_rep','student','alumni')
             when 'dept_admin' then
               new_role in ('class_rep','student','alumni')
             else false
           end
  );
end
$function$;

comment on function public.can_manage_user(uuid, uuid) is
  'Whether the actor may manage the target. Refuses an actor id other than the caller''s unless the caller is service_role.';
comment on function public.can_moderate_user(uuid, uuid) is
  'Whether the actor may moderate the target. Refuses an actor id other than the caller''s unless the caller is service_role.';
comment on function public.can_assign_role(uuid, uuid, text) is
  'Whether the actor may assign the role. Refuses an actor id other than the caller''s unless the caller is service_role.';

notify pgrst, 'reload schema';

commit;
