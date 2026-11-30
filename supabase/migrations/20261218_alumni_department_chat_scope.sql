-- Alumni leave the department-wide room.
--
-- The department room is the current students' operational space: timetables,
-- exam venues, lab slots, class-rep coordination. Membership should follow
-- "studying here now", not "graduated from here", so alumni are excluded from
-- it. They keep their cohort room (keyed by grad_year) and gain a per
-- department alumni room, stored as group_type='level' with level='Alumni' and
-- a NULL grad_year so it can never collide with a real cohort in
-- chats_level_cohort_idx (Postgres treats NULLs as distinct in unique indexes).
--
-- Announcements are untouched: can_access_chat still admits every approved
-- account to group_type in ('general','announcement'), so alumni keep receiving
-- department notices without a seat in the chat room.

create or replace function phase1_private.can_access_chat(cid uuid)
returns boolean
language sql
stable security definer
set search_path to ''
as $function$
  select exists (
    select 1 from public.chats c
    join public.profiles me on me.id = auth.uid() and me.status = 'approved'
    where c.id = cid and (
      (c.is_group and c.group_type in ('general','announcement'))
      -- Current students only.
      or (c.is_group and c.group_type = 'department'
          and not coalesce(me.is_alumni, false)
          and lower(btrim(c.department)) = lower(btrim(me.department)))
      -- The cohort room for one graduation year.
      or (c.is_group and c.group_type = 'level' and c.grad_year is not null
          and c.grad_year = me.grad_year
          and (c.department is null or lower(btrim(c.department)) = lower(btrim(me.department))))
      -- The department's alumni room: level 'Alumni', no grad_year.
      or (c.is_group and c.group_type = 'level' and c.grad_year is null
          and lower(btrim(coalesce(c.level, ''))) = 'alumni'
          and coalesce(me.is_alumni, false)
          and (c.department is null or lower(btrim(c.department)) = lower(btrim(me.department))))
      -- Direct membership still opens custom, invited and DM threads. A stale
      -- membership must not keep an alumnus in a department room, though, so
      -- that one case is carved out rather than dropping membership wholesale.
      or exists (select 1 from public.chat_members m
                  where m.chat_id = c.id
                    and m.user_id = me.id
                    and not (c.group_type = 'department' and coalesce(me.is_alumni, false)))
    )
  );
$function$;

create or replace function public.ensure_dept_chat()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
declare v_dept text; v_level text; v_chat uuid; v_level_chat uuid; v_alumni_room uuid;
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

  if coalesce(new.is_alumni, false) then
    insert into public.chats (name, is_group, group_type, department, level)
    select v_dept || ' Alumni', true, 'level', v_dept, 'Alumni'
    where not exists (select 1 from public.chats c
                      where c.group_type = 'level' and c.grad_year is null
                        and lower(btrim(coalesce(c.level, ''))) = 'alumni'
                        and lower(btrim(coalesce(c.department, ''))) = lower(v_dept));

    select c.id into v_alumni_room from public.chats c
     where c.group_type = 'level' and c.grad_year is null
       and lower(btrim(coalesce(c.level, ''))) = 'alumni'
       and lower(btrim(coalesce(c.department, ''))) = lower(v_dept)
     order by c.created_at limit 1;

    -- Alumni join the alumni room instead of the department-wide one.
    v_chat := v_alumni_room;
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

-- Clear alumni out of any department room they were provisioned into before
-- this rule existed.
delete from public.chat_members m
using public.chats c, public.profiles p
where m.chat_id = c.id
  and p.id = m.user_id
  and c.group_type = 'department'
  and coalesce(p.is_alumni, false);
