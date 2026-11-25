-- Clean role/scope hierarchy for a fresh deployment.
-- Applied to wctkyqydjoepgmlhfsiw via the Supabase migration API.
-- The seven canonical roles are: founder, faculty_admin, lecturer, dept_admin,
-- class_rep, student, alumni. Legacy test-account roles are mapped forward.
-- public.handle_new_user()'s graduation-year validation is preserved verbatim.

-- 1. Scope columns, defaults and faculty backfill ------------------------------
alter table public.profiles add column if not exists faculty text;
alter table public.profiles alter column role set default 'student';
alter table public.profiles alter column status set default 'pending';

update public.profiles p
   set faculty = d.faculty
  from public.departments d
 where p.faculty is null
   and nullif(btrim(p.department), '') is not null
   and lower(btrim(p.department)) = lower(btrim(d.name))
   and nullif(btrim(d.faculty), '') is not null;

-- 2. Map legacy test roles forward ---------------------------------------------
-- Drop the legacy constraints first: they still reject the new role values.
alter table public.profiles drop constraint if exists no_public_owner_role;
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles drop constraint if exists profiles_status_check;

-- The old guards reject any role change on the owner row, so they are paused
-- for the duration of this single transaction and re-enabled below. The
-- replacement definitions are installed before the updates.
create or replace function phase1_private.protect_owner()
returns trigger language plpgsql security definer set search_path = '' as $function$
begin
  if exists (select from phase1_private.app_owner where account = old.id)
     and (new.id <> old.id
          or new.role is distinct from 'founder'
          or new.status is distinct from 'approved'
          or new.expires_at is not null
          or new.verify_deadline is distinct from old.verify_deadline
          or (to_jsonb(new)->>'anonymized_at') is distinct from (to_jsonb(old)->>'anonymized_at')) then
    raise exception 'Protected administrative account';
  end if;
  return new;
end
$function$;

create or replace function public.protect_founder_account()
returns trigger language plpgsql security definer set search_path = '' as $function$
begin
  if exists (select 1 from phase1_private.app_owner where account = old.id) then
    if (old.role = 'founder' and new.role is distinct from 'founder')
       or new.status is distinct from 'approved' then
      raise exception 'The founder account cannot be demoted, suspended or removed';
    end if;
  end if;
  return new;
end
$function$;

alter table public.profiles disable trigger protect_owner;
alter table public.profiles disable trigger protect_founder_account;

update public.profiles set role = 'faculty_admin' where role = 'admin';
update public.profiles set role = 'lecturer'       where role = 'staff';
update public.profiles set role = 'dept_admin'     where role = 'dept_helper';
update public.profiles set role = 'alumni'         where role = 'student' and coalesce(is_alumni, false);

update public.profiles p
   set role = 'founder'
 where exists (select 1 from phase1_private.app_owner o where o.account = p.id)
   and p.role is distinct from 'founder';

alter table public.profiles enable trigger protect_owner;
alter table public.profiles enable trigger protect_founder_account;

-- 3. Canonical constraints -----------------------------------------------------
alter table public.profiles add constraint profiles_role_check
  check (role in ('founder','faculty_admin','lecturer','dept_admin','class_rep','student','alumni'));
alter table public.profiles add constraint profiles_status_check
  check (status in ('pending','approved','rejected','suspended'));

-- 4. Signup mapping. Only self-service roles are accepted from client metadata;
--    the original graduate/alumni validation block is unchanged.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $function$
declare
  m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_req text := lower(coalesce(nullif(btrim(m->>'requested_role'), ''), nullif(btrim(m->>'role'), ''), 'student'));
  v_role text := case
    when v_req in ('student', 'alumni') then v_req
    when v_req in ('staff', 'lecturer') then 'lecturer'
    else 'student'
  end;
  v_matric text := nullif(btrim(m->>'matric_no'), '');
  v_staff text := nullif(btrim(m->>'staff_id'), '');
  v_phone text := nullif(public.norm_phone(m->>'phone'), '');
  v_recovery text := lower(nullif(btrim(m->>'recovery_email'), ''));
  v_level text := nullif(btrim(m->>'level'), '');
  v_is_grad boolean := coalesce(nullif(btrim(m->>'is_graduate'), '')::boolean, false);
  v_grad_year_text text := nullif(btrim(m->>'graduation_class_year'), '');
  v_grad_year int := case when v_grad_year_text ~ '^[0-9]{4}$' then v_grad_year_text::int else null end;
begin
  if v_recovery is null or v_recovery !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' or length(v_recovery) > 120 then
    raise exception 'A valid email address is required';
  end if;

  -- Graduates: validate the fixed previous-session class year and store the
  -- cohort label ("Class of YYYY") so sync_profile_cohort locks in grad_year.
  if v_is_grad then
    if v_grad_year is null then
      raise exception 'Graduation year is required for graduate accounts';
    end if;
    if v_grad_year <> public.graduation_class_year() or v_role <> 'student' then
      raise exception 'Invalid graduation year';
    end if;
    v_level := 'Class of ' || v_grad_year;
  end if;

  if v_role = 'alumni' and not v_is_grad then
    raise exception 'Graduation year is required for graduate accounts';
  end if;

  insert into public.profiles (id, full_name, role, status, matric_no, staff_id, department, level, email, phone)
  values (new.id, coalesce(nullif(btrim(m->>'full_name'), ''), 'New user'), v_role, 'pending', v_matric, v_staff,
          nullif(btrim(m->>'department'), ''), v_level, new.email, v_phone);

  insert into public.account_recovery (user_id, email) values (new.id, v_recovery);

  insert into public.public_lookups (hash_id, lookup_type, auth_email, owner_id)
    values (public.norm_hash(new.email), 'email', new.email, new.id) on conflict do nothing;
  if v_matric is not null then
    insert into public.public_lookups (hash_id, lookup_type, auth_email, owner_id)
      values (public.norm_hash(v_matric), 'matric', new.email, new.id) on conflict do nothing;
  end if;
  if v_staff is not null then
    insert into public.public_lookups (hash_id, lookup_type, auth_email, owner_id)
      values (public.norm_hash(v_staff), 'staff_id', new.email, new.id) on conflict do nothing;
  end if;
  if v_phone is not null then
    insert into public.public_lookups (hash_id, lookup_type, auth_email, owner_id)
      values (public.norm_hash(v_phone), 'phone', new.email, new.id) on conflict do nothing;
  end if;
  return new;
end;
$function$;

-- 5. Scoped hierarchy helpers -------------------------------------------------
create or replace function public.can_manage_user(actor_id uuid, target_id uuid)
returns boolean language sql stable security definer set search_path = '' as $function$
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
               else false
             end
    )
  end
$function$;

-- class_rep has no profile-approval power; this helper is for chat/timetable
-- moderation in the same department and level only.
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

create or replace function public.can_assign_role(actor_id uuid, target_id uuid, new_role text)
returns boolean language sql stable security definer set search_path = '' as $function$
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
$function$;

-- 6. Role-aware core functions ------------------------------------------------
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $function$
  select (public.is_approved()
          and exists (select 1 from public.profiles
                       where id = auth.uid()
                         and status = 'approved'
                         and role in ('founder','faculty_admin','dept_admin')))
         or public.is_founder()
$function$;

create or replace function phase1_private.is_privileged()
returns boolean language sql stable security definer set search_path = '' as $function$
  select exists (
    select 1 from public.profiles
     where id = auth.uid()
       and status = 'approved'
       and role in ('founder','faculty_admin','lecturer','dept_admin','class_rep')
  )
$function$;

-- Used by public_profiles and entry_review_queue; REPLACE keeps both views
-- valid and automatically scopes their rows to the hierarchy above.
create or replace function public.can_review(target uuid)
returns boolean language sql stable security definer set search_path = '' as $function$
  select target is not null and target <> auth.uid() and public.can_manage_user(auth.uid(), target)
$function$;

create or replace function phase1_private.set_role(target uuid, new_role text)
returns void language plpgsql security definer set search_path = '' as $function$
begin
  if not public.can_assign_role(auth.uid(), target, new_role) then
    raise exception 'Not allowed to assign this role';
  end if;
  if target = auth.uid() then
    raise exception 'You cannot change your own role';
  end if;
  update public.profiles set role = new_role where id = target;
end
$function$;

create or replace function public.set_role(target uuid, new_role text)
returns void language plpgsql security definer set search_path = '' as $function$
begin
  if not public.can_assign_role(auth.uid(), target, new_role) then
    raise exception 'Not allowed to assign this role';
  end if;
  perform phase1_private.set_role(target, new_role);
end
$function$;

-- Keep faculty out of self-service reach, alongside the existing protected
-- identity and scope fields.
create or replace function public.guard_profile_update()
returns trigger language plpgsql set search_path = '' as $function$
begin
  if current_user in ('authenticated', 'anon') then
    if new.id is distinct from old.id or new.role is distinct from old.role or new.status is distinct from old.status
       or new.matric_no is distinct from old.matric_no or new.staff_id is distinct from old.staff_id
       or new.email is distinct from old.email or new.assigned_reviewer_id is distinct from old.assigned_reviewer_id
       or new.rejection_reason is distinct from old.rejection_reason
       or new.last_reminder_at is distinct from old.last_reminder_at
       or new.created_at is distinct from old.created_at
       or new.department is distinct from old.department or new.faculty is distinct from old.faculty
       or new.level is distinct from old.level or new.grad_year is distinct from old.grad_year
       or new.is_alumni is distinct from old.is_alumni or new.is_exempt is distinct from old.is_exempt
       or new.verify_deadline is distinct from old.verify_deadline
       or new.alumni_verified_at is distinct from old.alumni_verified_at
       or new.expires_at is distinct from old.expires_at
       or new.anonymized_at is distinct from old.anonymized_at then
      raise exception 'You cannot change protected profile fields';
    end if;
    if old.status = 'approved' and new.full_name is distinct from old.full_name and not public.is_admin() then
      raise exception 'You cannot change your name after approval';
    end if;
  end if;
  return new;
end
$function$;

-- 7. RLS: only own rows or rows inside the actor's authority may be updated.
--    Direct role/status edits are still blocked by guard_profile_update;
--    privileged assignments must go through set_role().
drop policy if exists profiles_scoped_management on public.profiles;
create policy profiles_scoped_management on public.profiles
  as restrictive for update to authenticated
  using (id = auth.uid() or public.can_manage_user(auth.uid(), id))
  with check (id = auth.uid() or public.can_manage_user(auth.uid(), id));

comment on view public.entry_review_queue is
  'Pending approvals are scoped by public.can_review(), which delegates to public.can_manage_user().';

-- 8. Realtime: publish DELETEs on chat invites as well as chat members.
alter table public.chat_invites replica identity full;
