-- Closes the Phase 0 gaps left open after the 2026-11 hardening work.
-- Applied to production on 2026-11-24.

-- 1. Approval must actually join the user to their department and level groups.
create or replace function public.ensure_dept_chat()
 returns trigger
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare v_dept text; v_level text; v_chat uuid; v_level_chat uuid;
begin
  if new.status <> 'approved' then return new; end if;
  v_dept := nullif(btrim(coalesce(new.department, '')), '');
  if v_dept is null then return new; end if;

  insert into public.chats (name, is_group, group_type, department)
  select v_dept, true, 'department', v_dept
  where not exists (select 1 from public.chats c where c.group_type = 'department'
                    and lower(btrim(coalesce(c.department, ''))) = lower(v_dept))
  on conflict do nothing;

  select c.id into v_chat from public.chats c
   where c.group_type = 'department'
     and lower(btrim(coalesce(c.department, ''))) = lower(v_dept)
   order by c.created_at limit 1;

  v_level := nullif(btrim(coalesce(new.level, '')), '');
  if new.grad_year is not null and v_level is not null and lower(v_level) <> 'staff' then
    insert into public.chats (name, is_group, group_type, department, level, grad_year)
    values (v_dept || ' · ' || v_level || case when v_level ~ '^[0-9]+$' then 'L' else '' end,
            true, 'level', v_dept, v_level, new.grad_year)
    on conflict (lower(btrim(department)), grad_year) where group_type = 'level' do nothing;

    select c.id into v_level_chat from public.chats c
     where c.group_type = 'level'
       and lower(btrim(coalesce(c.department, ''))) = lower(v_dept)
       and c.grad_year = new.grad_year
     order by c.created_at limit 1;
  end if;

  begin
    if v_chat is not null then
      insert into public.chat_members (chat_id, user_id) values (v_chat, new.id) on conflict do nothing;
    end if;
    if v_level_chat is not null then
      insert into public.chat_members (chat_id, user_id) values (v_level_chat, new.id) on conflict do nothing;
    end if;
  exception when others then
    raise warning 'ensure_dept_chat membership skipped for %: %', new.id, sqlerrm;
  end;
  return new;
end;
$function$;

-- 2. Live updates for the tables the plan names.
alter publication supabase_realtime add table public.chats, public.confessions, public.events, public.resources;

-- 3. public_profiles must not hand out exemption, deadline or expiry flags to other students.
create or replace view public.public_profiles with (security_barrier=true) as
 select id, full_name, role, status,
   case when id = auth.uid() or can_review(id) or is_admin() then matric_no else null::text end as matric_no,
   case when id = auth.uid() or can_review(id) or is_admin() then staff_id else null::text end as staff_id,
   department, level, photo_url, avatar_id, last_seen, study_courses, study_bio, is_alumni,
   case when id = auth.uid() or is_admin() then is_exempt else null::boolean end as is_exempt,
   case when id = auth.uid() or is_admin() then verify_deadline else null::timestamptz end as verify_deadline,
   case when id = auth.uid() or is_admin() then alumni_verified_at else null::timestamptz end as alumni_verified_at,
   case when id = auth.uid() or is_admin() then expires_at else null::timestamptz end as expires_at,
   created_at
 from profiles p
 where (id = auth.uid() and active_app_session()) or can_review(id) or (is_approved() and status = 'approved') or (is_admin() and status = any (array['rejected','suspended']));

-- 4. A signed-in user must not be able to swap the proof-file path on their own profile.
create or replace function public.guard_profile_update()
 returns trigger
 language plpgsql
 set search_path to ''
as $function$
begin
  if current_user in ('authenticated', 'anon') then
    if new.id is distinct from old.id or new.role is distinct from old.role or new.status is distinct from old.status
       or new.matric_no is distinct from old.matric_no or new.staff_id is distinct from old.staff_id
       or new.email is distinct from old.email or new.assigned_reviewer_id is distinct from old.assigned_reviewer_id
       or new.rejection_reason is distinct from old.rejection_reason
       or new.last_reminder_at is distinct from old.last_reminder_at
       or new.created_at is distinct from old.created_at
       or new.department is distinct from old.department
       or new.level is distinct from old.level
       or new.grad_year is distinct from old.grad_year
       or new.is_alumni is distinct from old.is_alumni
       or new.is_exempt is distinct from old.is_exempt
       or new.verify_deadline is distinct from old.verify_deadline
       or new.alumni_verified_at is distinct from old.alumni_verified_at
       or new.expires_at is distinct from old.expires_at
       or new.id_card_path is distinct from old.id_card_path
       or new.anonymized_at is distinct from old.anonymized_at then
      raise exception 'You cannot change protected profile fields';
    end if;
    if old.status = 'approved' and new.full_name is distinct from old.full_name and not public.is_admin() then
      raise exception 'You cannot change your name after approval';
    end if;
  end if;
  return new;
end;
$function$;

-- 5. Every content table sits behind the approved-workspace gate.
drop policy if exists workspace_gate on public.announcements;
drop policy if exists workspace_gate on public.statuses;
drop policy if exists workspace_gate on public.message_reports;
drop policy if exists workspace_gate on public.confessions;
create policy workspace_gate on public.announcements for all to authenticated using ((select is_approved())) with check ((select is_approved()));
create policy workspace_gate on public.statuses for all to authenticated using ((select is_approved())) with check ((select is_approved()));
create policy workspace_gate on public.message_reports for all to authenticated using ((select is_approved())) with check ((select is_approved()));
create policy workspace_gate on public.confessions for all to authenticated using ((select is_approved())) with check ((select is_approved()));
