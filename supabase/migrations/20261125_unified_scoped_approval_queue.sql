-- Unified hierarchical scope + approval queue for announcements and resources.
-- Also grants class reps level-scoped verification of pending student accounts.

-- 1. A class rep may review only pending students in their own department and
--    level. can_review(), the entry queue and the profiles UPDATE policy all
--    delegate to can_manage_user(), so no separate queue rules are needed.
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
$function$;

-- A class rep knows the student's level first-hand, so their scoped approval
-- does not need the central cohort pre-check. Every other guard stays intact.
create or replace function public.review_signup(target uuid, new_status text, reason text default null::text)
returns void language plpgsql security definer set search_path = '' as $function$
declare old_status text;
begin
  select status into strict old_status from public.profiles where id = target for update;
  if new_status = 'suspended' then
    if not coalesce(public.is_admin(), false) or target = auth.uid() then
      raise exception 'Admin verification required';
    end if;
  elsif old_status = 'suspended' and new_status = 'approved' and public.is_admin() and target <> auth.uid() then
    if not exists (select from phase1_private.pre_suspension where user_id = target and was_approved) then
      new_status := 'pending';
    end if;
  elsif new_status = 'pending' and old_status in ('rejected', 'suspended') and public.is_admin() and target <> auth.uid() then
    null;
  elsif new_status is null or new_status not in ('approved','rejected') or not public.can_review(target) then
    raise exception 'Review not permitted';
  end if;

  if new_status = 'approved' and old_status = 'pending'
     and not public.elevated_workspace_access()
     and not exists (
       select 1 from public.profiles actor
       where actor.id = auth.uid() and actor.role = 'class_rep'
         and public.can_manage_user(actor.id, target)
     )
     and exists (
       select 1 from public.profiles p
       where p.id = target and p.role = 'student'
         and nullif(trim(p.staff_id), '') is null
         and not exists (
           select 1 from phase1_private.cohorts c
           where c.user_id = p.id and c.level = p.level
             and c.department = lower(trim(p.department))
         )
     ) then
    raise exception 'Confirm the student level before approval';
  end if;

  if new_status = 'rejected' and nullif(trim(reason), '') is null then
    raise exception 'Give the applicant a rejection reason';
  end if;

  update public.profiles
     set status = new_status,
         rejection_reason = case when new_status in ('rejected','suspended') then left(trim(reason), 500) end,
         assigned_reviewer_id = auth.uid(),
         updated_at = now()
   where id = target;
end $function$;

-- 2. Identical scope + review columns on both content tables.
do $ddl$
declare tbl text;
begin
  foreach tbl in array array['public.announcements', 'public.resources'] loop
    execute format('alter table %s add column if not exists scope_tier text not null default ''department''', tbl);
    execute format('alter table %s add column if not exists target_faculty text', tbl);
    execute format('alter table %s add column if not exists target_department text', tbl);
    execute format('alter table %s add column if not exists target_level text', tbl);
    execute format('alter table %s add column if not exists approval_status text not null default ''pending''', tbl);
    execute format('alter table %s add column if not exists reviewed_by uuid', tbl);
    execute format('alter table %s add column if not exists reviewed_at timestamptz', tbl);
    execute format('alter table %s add column if not exists rejection_reason text', tbl);
  end loop;
end $ddl$;

do $ddl$
declare tbl text;
begin
  foreach tbl in array array['public.announcements', 'public.resources'] loop
    if not exists (select 1 from pg_constraint where conname = split_part(tbl, '.', 2) || '_scope_tier_check') then
      execute format('alter table %s add constraint %I check (scope_tier in (''global'',''faculty'',''department'',''level''))',
        tbl, split_part(tbl, '.', 2) || '_scope_tier_check');
    end if;
    if not exists (select 1 from pg_constraint where conname = split_part(tbl, '.', 2) || '_approval_status_check') then
      execute format('alter table %s add constraint %I check (approval_status in (''approved'',''pending'',''rejected''))',
        tbl, split_part(tbl, '.', 2) || '_approval_status_check');
    end if;
  end loop;
end $ddl$;

-- Backfill existing content as approved so this change never hides history.
update public.announcements a
   set scope_tier = case a.audience_kind when 'school' then 'global' when 'faculty' then 'faculty' when 'department' then 'department' when 'level' then 'level' else 'department' end,
       target_faculty = case when a.audience_kind = 'faculty' then nullif(btrim(coalesce(a.audience_value, '')), '') end,
       target_department = case when a.audience_kind in ('department','level') then nullif(btrim(coalesce(a.audience_value, '')), '') end,
       target_level = case when a.audience_kind = 'level' then nullif(btrim(coalesce(a.audience_value, '')), '') end,
       approval_status = case when a.status = 'declined' then 'rejected' else 'approved' end,
       reviewed_by = a.decided_by,
       reviewed_at = a.decided_at,
       rejection_reason = a.decline_reason
 where a.scope_tier = 'department' and a.approval_status = 'pending';

update public.resources r
   set target_faculty = d.faculty,
       target_department = nullif(btrim(coalesce(r.department, '')), ''),
       target_level = nullif(btrim(coalesce(r.level, '')), ''),
       approval_status = 'approved',
       reviewed_at = r.created_at
  from public.departments d
 where lower(btrim(d.name)) = lower(btrim(coalesce(r.department, '')))
   and r.approval_status = 'pending';

update public.resources r
   set target_department = nullif(btrim(coalesce(r.department, '')), ''),
       target_level = nullif(btrim(coalesce(r.level, '')), ''),
       approval_status = 'approved',
       reviewed_at = r.created_at
 where r.approval_status = 'pending';

-- 3. Shared authority rules. Instant publish set and review set are identical.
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

-- One trigger for both tables: resolve targets, then publish instantly when
-- the author's authority covers the tier; otherwise put the item in the queue.
create or replace function public.apply_scoped_approval()
returns trigger language plpgsql security definer set search_path = '' as $function$
declare
  v_actor uuid;
  v_role text;
  v_scope_changed boolean;
begin
  v_actor := coalesce(new.author_id, new.uploaded_by);

  select role into v_role from public.profiles where id = v_actor;

  new.scope_tier := coalesce(nullif(btrim(new.scope_tier), ''), 'department');
  if new.scope_tier not in ('global','faculty','department','level') then
    raise exception 'Choose a valid scope tier';
  end if;

  if new.scope_tier = 'global' then
    new.target_faculty := null;
    new.target_department := null;
    new.target_level := null;
  elsif new.scope_tier = 'faculty' then
    new.target_faculty := nullif(btrim(coalesce(new.target_faculty, new.audience_value, '')), '');
    if new.target_faculty is null and v_role is not null then
      select d.faculty into new.target_faculty from public.departments d
       where lower(btrim(d.name)) = lower(btrim(coalesce((select department from public.profiles where id = v_actor), '')));
    end if;
    new.target_department := null;
    new.target_level := null;
  elsif new.scope_tier = 'department' then
    new.target_faculty := nullif(btrim(coalesce(new.target_faculty, '')), '');
    new.target_department := nullif(btrim(coalesce(new.target_department, new.audience_value, (select department from public.profiles where id = v_actor), '')), '');
    new.target_level := null;
    if new.target_faculty is null then
      select d.faculty into new.target_faculty from public.departments d
       where lower(btrim(d.name)) = lower(btrim(coalesce(new.target_department, '')));
    end if;
  else
    new.target_department := nullif(btrim(coalesce(new.target_department, (select department from public.profiles where id = v_actor), '')), '');
    new.target_level := nullif(btrim(coalesce(new.target_level, new.audience_value, (select level from public.profiles where id = v_actor), '')), '');
    if new.target_department is null or new.target_level is null then
      raise exception 'Choose a department and level for this item';
    end if;
    select d.faculty into new.target_faculty from public.departments d
     where lower(btrim(d.name)) = lower(btrim(new.target_department));
  end if;

  if new.scope_tier <> 'global' and new.target_faculty is null
     and new.scope_tier = 'faculty' then
    raise exception 'Choose a faculty for this item';
  end if;
  if new.scope_tier = 'department' and new.target_department is null then
    raise exception 'Choose a department for this item';
  end if;

  -- Keep the legacy notice columns aligned with the shared scope fields.
  if tg_table_name = 'announcements' then
    new.audience_kind := case new.scope_tier
      when 'global' then 'school' else new.scope_tier end;
    new.audience_value := case new.scope_tier
      when 'global' then null
      when 'faculty' then new.target_faculty
      when 'department' then new.target_department
      else new.target_level end;
    new.author_role := coalesce(v_role, new.author_role);
  end if;

  v_scope_changed := tg_op = 'INSERT';
  if tg_op = 'UPDATE' then
    v_scope_changed := new.scope_tier is distinct from old.scope_tier
      or new.target_faculty is distinct from old.target_faculty
      or new.target_department is distinct from old.target_department
      or new.target_level is distinct from old.target_level;
  end if;

  if v_scope_changed then
    if public.scoped_publish_instant(v_actor, new.scope_tier, new.target_faculty, new.target_department, new.target_level) then
      new.approval_status := 'approved';
    else
      new.approval_status := 'pending';
    end if;
    new.reviewed_by := null;
    new.reviewed_at := null;
    new.rejection_reason := null;
    if tg_table_name = 'announcements' then
      new.status := new.approval_status;
    end if;
  end if;
  return new;
end $function$;

drop trigger if exists zz_scoped_approval on public.announcements;
create trigger zz_scoped_approval before insert or update on public.announcements
  for each row execute function public.apply_scoped_approval();
drop trigger if exists zz_scoped_approval on public.resources;
create trigger zz_scoped_approval before insert or update on public.resources
  for each row execute function public.apply_scoped_approval();

-- 4. Any approved account may submit; approval is decided by the trigger.
create or replace function public.guard_announcement_audience()
returns trigger language plpgsql security definer set search_path = '' as $function$
declare v_profile record; v_faculty text;
begin
  select role, department, level, status into v_profile
    from public.profiles where id = auth.uid();
  if v_profile is null or v_profile.status <> 'approved' then
    raise exception 'An approved account is required to post notices';
  end if;
  if new.audience_kind is null or new.audience_kind not in ('school','faculty','department','level') then
    raise exception 'Choose a valid audience';
  end if;
  if v_profile.role in ('founder','faculty_admin','dept_admin','lecturer') then
    return new;
  end if;
  if new.audience_kind = 'school' then
    new.audience_value := null;
  elsif new.audience_kind = 'level' then
    new.audience_value := v_profile.level;
  elsif new.audience_kind = 'department' then
    new.audience_value := v_profile.department;
  else
    select d.faculty into v_faculty from public.departments d
     where lower(btrim(d.name)) = lower(btrim(v_profile.department));
    new.audience_value := v_faculty;
  end if;
  return new;
end $function$;

-- 5. One review endpoint for both tables, with stamped reviewer details.
create or replace function public.review_scoped_item(
  p_kind text, p_id uuid, p_decision text, p_note text default null::text
) returns void language plpgsql security definer set search_path = '' as $function$
declare
  v_tier text; v_faculty text; v_department text; v_level text;
  v_status text; v_name text; v_role text; v_rejected text;
begin
  if p_kind not in ('announcement','resource') then
    raise exception 'Unknown item type';
  end if;
  if p_decision not in ('approve','reject') then
    raise exception 'Invalid decision';
  end if;
  v_rejected := case when p_decision = 'reject' then 'rejected' else 'approved' end;

  if p_kind = 'announcement' then
    select scope_tier, target_faculty, target_department, target_level, approval_status
      into v_tier, v_faculty, v_department, v_level, v_status
      from public.announcements where id = p_id for update;
  else
    select scope_tier, target_faculty, target_department, target_level, approval_status
      into v_tier, v_faculty, v_department, v_level, v_status
      from public.resources where id = p_id for update;
  end if;

  if not found then raise exception 'Item not found'; end if;
  if v_status <> 'pending' then raise exception 'This item is not awaiting review'; end if;
  if not public.can_review_scoped_item(v_tier, v_faculty, v_department, v_level) then
    raise exception 'You cannot review this item';
  end if;
  select full_name, role into v_name, v_role from public.profiles where id = auth.uid();

  if p_kind = 'announcement' then
    update public.announcements
       set approval_status = v_rejected,
           status = case when p_decision = 'approve' then 'approved' else 'declined' end,
           reviewed_by = auth.uid(), reviewed_at = now(),
           rejection_reason = case when p_decision = 'reject' then left(coalesce(p_note, ''), 280) end,
           decided_by = auth.uid(), decided_by_name = v_name, decided_by_role = v_role,
           decided_at = now(),
           decline_reason = case when p_decision = 'reject' then left(coalesce(p_note, ''), 280) end
     where id = p_id;
  else
    update public.resources
       set approval_status = v_rejected,
           reviewed_by = auth.uid(), reviewed_at = now(),
           rejection_reason = case when p_decision = 'reject' then left(coalesce(p_note, ''), 280) end
     where id = p_id;
  end if;
end $function$;

-- Backwards-compatible wrapper used by older clients and tests.
create or replace function public.review_announcement(
  p_id uuid, p_decision text, p_note text default null::text
) returns public.announcements language plpgsql security definer set search_path = '' as $function$
declare n public.announcements;
begin
  perform public.review_scoped_item('announcement', p_id,
    case when p_decision = 'decline' then 'reject' else p_decision end, p_note);
  select * into n from public.announcements where id = p_id;
  return n;
end $function$;

create or replace function public.can_review_notice(
  p_kind text, p_value text, p_author_department text
) returns boolean language plpgsql stable security definer set search_path = '' as $function$
declare v_tier text;
begin
  v_tier := case when coalesce(p_kind, '') = 'school' then 'global' else coalesce(p_kind, 'department') end;
  return public.can_review_scoped_item(
    v_tier,
    case when v_tier = 'faculty' then p_value end,
    case when v_tier in ('department','level') then coalesce(p_author_department, p_value) end,
    case when v_tier = 'level' then p_value end
  );
end $function$;

-- 6. RLS: public feeds show approved items, authors see their own submissions,
--    and reviewers see only the pending items inside their authority.
drop policy if exists "Read approved notices, own requests or review queue" on public.announcements;
create policy "Read approved notices, own requests or review queue" on public.announcements
  for select to authenticated using (
    public.is_approved() and (
      approval_status = 'approved'
      or author_id = auth.uid()
      or (approval_status = 'pending' and public.can_review_scoped_item(
           scope_tier, target_faculty, target_department, target_level))
    )
  );

drop policy if exists "Privileged users can post announcements" on public.announcements;
create policy "Verified users can submit announcements" on public.announcements
  for insert to authenticated with check (
    public.is_approved() and author_id = auth.uid()
  );

drop policy if exists "resources read" on public.resources;
create policy "resources read" on public.resources
  for select to authenticated using (
    public.is_approved() and (
      approval_status = 'approved'
      or uploaded_by = auth.uid()
      or (approval_status = 'pending' and public.can_review_scoped_item(
           scope_tier, target_faculty, target_department, target_level))
    )
  );

grant execute on function public.scoped_publish_instant(uuid,text,text,text,text) to authenticated;
grant execute on function public.can_review_scoped_item(text,text,text,text) to authenticated;
grant execute on function public.review_scoped_item(text,uuid,text,text) to authenticated;

comment on view public.entry_review_queue is
  'Pending approvals are scoped by can_review(); class reps see only pending students in their department and level.';
