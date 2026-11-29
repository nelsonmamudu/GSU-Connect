-- Notice approval (build spec 5.1/5.2), applied to production on 2026-11-23.
-- Anything posted above a role's own scope waits for a reviewer instead of
-- publishing straight away. Rollback: supabase/rollbacks/20261203_notice_approval_down.sql

alter table public.announcements
  add column if not exists status text not null default 'approved',
  add column if not exists submitted_at timestamptz not null default now(),
  add column if not exists decided_by uuid,
  add column if not exists decided_by_name text,
  add column if not exists decided_by_role text,
  add column if not exists decided_at timestamptz,
  add column if not exists decline_reason text;

alter table public.announcements drop constraint if exists announcements_status_check;
alter table public.announcements
  add constraint announcements_status_check check (status in ('pending', 'approved', 'declined'));

-- Who must wait: class reps above their level, dept helpers above their department.
create or replace function public.notice_needs_review(p_role text, p_kind text)
returns boolean language sql immutable as $$
  select case
    when p_role in ('admin', 'lecturer', 'staff') then false
    when p_role = 'dept_helper' then coalesce(p_kind, '') in ('faculty', 'school')
    when p_role = 'class_rep' then coalesce(p_kind, '') in ('department', 'faculty', 'school')
    else true
  end;
$$;

create or replace function public.notice_author_department(p_author uuid)
returns text language sql stable security definer set search_path = public as $$
  select coalesce((select department from public.profiles where id = p_author), '');
$$;

-- Reviewers only see what belongs to them: class rep -> own level, dept helper -> own department,
-- lecturers and admins -> everywhere.
create or replace function public.can_review_notice(p_kind text, p_value text, p_author_department text)
returns boolean language plpgsql stable security definer set search_path = public as $$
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
$$;

create or replace function public.prepare_announcement()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if public.notice_needs_review(new.author_role, new.audience_kind) then
    new.status := 'pending';
    new.submitted_at := coalesce(new.submitted_at, now());
    new.decided_by := null;
    new.decided_by_name := null;
    new.decided_by_role := null;
    new.decided_at := null;
    new.decline_reason := null;
  else
    new.status := 'approved';
    new.decided_at := coalesce(new.decided_at, now());
  end if;
  return new;
end;
$$;

drop trigger if exists announcements_prepare on public.announcements;
create trigger announcements_prepare before insert on public.announcements
  for each row execute function public.prepare_announcement();

create or replace function public.review_announcement(p_id uuid, p_decision text, p_note text default null)
returns public.announcements language plpgsql security definer set search_path = public as $$
declare n public.announcements; me record;
begin
  if p_decision not in ('approve', 'decline') then raise exception 'Invalid decision'; end if;
  select * into n from public.announcements where id = p_id for update;
  if not found then raise exception 'Notice not found'; end if;
  if n.status <> 'pending' then raise exception 'This notice is not awaiting review'; end if;
  if not public.can_review_notice(n.audience_kind, n.audience_value, public.notice_author_department(n.author_id)) then
    raise exception 'You cannot review this notice';
  end if;
  select full_name, role into me from public.profiles where id = auth.uid();
  update public.announcements set
    status = case when p_decision = 'approve' then 'approved' else 'declined' end,
    decided_by = auth.uid(),
    decided_by_name = me.full_name,
    decided_by_role = me.role,
    decided_at = now(),
    decline_reason = case when p_decision = 'decline' then left(coalesce(p_note, ''), 280) else null end
  where id = p_id
  returning * into n;
  return n;
end;
$$;

grant execute on function public.review_announcement(uuid, text, text) to authenticated;

-- Readers see approved notices, their own requests, or the queue they may review.
drop policy if exists "Approved users can read announcements" on public.announcements;
create policy "Read approved notices, own requests or review queue" on public.announcements
  for select to authenticated using (
    (public.is_approved() and status = 'approved')
    or author_id = auth.uid()
    or (
      public.is_approved()
      and status = 'pending'
      and public.can_review_notice(audience_kind, audience_value, public.notice_author_department(author_id))
    )
  );

-- Audiences a role may request. Above its own scope the row stays pending.
create or replace function public.guard_announcement_audience()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_role text; v_dept text; v_level text; v_faculty text;
begin
  select p.role, p.department, p.level into v_role, v_dept, v_level
  from public.profiles p where p.id = auth.uid();
  if public.is_founder() or v_role = 'admin' then return new; end if;
  if v_role in ('lecturer', 'staff') then
    if new.audience_kind = 'school' then new.audience_value := null;
    elsif new.audience_kind = 'department' then new.audience_value := v_dept;
    elsif new.audience_kind = 'faculty' then
      select d.faculty into v_faculty from public.departments d where d.name = v_dept;
      new.audience_value := v_faculty;
    end if;
    return new;
  end if;
  if v_role in ('class_rep', 'classRep') then
    if new.audience_kind = 'level' then new.audience_value := v_level;
    elsif new.audience_kind = 'department' then new.audience_value := v_dept;
    elsif new.audience_kind = 'faculty' then
      select d.faculty into v_faculty from public.departments d where d.name = v_dept;
      new.audience_value := v_faculty;
    elsif new.audience_kind = 'school' then new.audience_value := null;
    else raise exception 'Choose a valid audience';
    end if;
    return new;
  end if;
  if v_role in ('dept_helper', 'deptHelper') then
    if new.audience_kind = 'level' then new.audience_value := coalesce(nullif(new.audience_value, ''), v_level);
    elsif new.audience_kind = 'department' then new.audience_value := v_dept;
    elsif new.audience_kind = 'faculty' then
      select d.faculty into v_faculty from public.departments d where d.name = v_dept;
      new.audience_value := v_faculty;
    elsif new.audience_kind = 'school' then new.audience_value := null;
    else raise exception 'Choose a valid audience';
    end if;
    return new;
  end if;
  raise exception 'Your account cannot post notices';
end;
$$;
