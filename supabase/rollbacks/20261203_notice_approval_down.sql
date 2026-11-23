-- Rollback for 20261203_notice_approval.sql
-- Restores the pre-approval audience guard and read policy, then drops the review layer.

create or replace function public.guard_announcement_audience()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_role text; v_dept text; v_level text; v_faculty text;
begin
  select p.role, p.department, p.level into v_role, v_dept, v_level
  from public.profiles p where p.id = auth.uid();
  if public.is_founder() or v_role = 'admin' then return new; end if;
  if v_role = 'lecturer' then
    if new.audience_kind = 'school' then
      new.audience_kind := 'department';
      new.audience_value := v_dept;
    end if;
    if new.audience_kind = 'department' and new.audience_value is distinct from v_dept then
      raise exception 'Lecturers can only post to their own department';
    end if;
    if new.audience_kind = 'level' and new.audience_value is distinct from v_level then
      raise exception 'Lecturers can only post to their own level';
    end if;
    if new.audience_kind = 'faculty' then
      select d.faculty into v_faculty from public.departments d where d.name = v_dept;
      if new.audience_value is distinct from v_faculty then
        raise exception 'Lecturers can only post to their own faculty';
      end if;
    end if;
    return new;
  end if;
  if v_role in ('class_rep', 'classRep') then
    if new.audience_kind <> 'level' or new.audience_value is distinct from v_level then
      new.audience_kind := 'level';
      new.audience_value := v_level;
    end if;
    return new;
  end if;
  if v_role in ('dept_helper', 'deptHelper') then
    if new.audience_kind <> 'department' or new.audience_value is distinct from v_dept then
      new.audience_kind := 'department';
      new.audience_value := v_dept;
    end if;
    return new;
  end if;
  raise exception 'Your account cannot post notices';
end;
$$;

drop trigger if exists announcements_prepare on public.announcements;
drop function if exists public.review_announcement(uuid, text, text);
drop function if exists public.prepare_announcement();
drop function if exists public.can_review_notice(text, text, text);
drop function if exists public.notice_author_department(uuid);
drop function if exists public.notice_needs_review(text, text);

drop policy if exists "Read approved notices, own requests or review queue" on public.announcements;
create policy "Approved users can read announcements" on public.announcements
  for select to authenticated using (public.is_approved());

alter table public.announcements drop constraint if exists announcements_status_check;
alter table public.announcements
  drop column if exists decline_reason,
  drop column if exists decided_at,
  drop column if exists decided_by_role,
  drop column if exists decided_by_name,
  drop column if exists decided_by,
  drop column if exists submitted_at,
  drop column if exists status;
