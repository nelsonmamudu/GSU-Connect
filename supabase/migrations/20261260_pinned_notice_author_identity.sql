-- Pinned official notice identity
--
-- The pinned Official card used to trust the author name the client sent on
-- insert. A class representative could therefore publish an auto-approved
-- notice that named a lecturer or a dean as its author. The shared scope
-- trigger already derives author_role from public.profiles; it now also
-- derives author_name from the same profile, so the stored name cannot be
-- chosen by the caller. Accounts with no profile (system rows) and the
-- "Deleted account" sentinel written after a profile is removed keep their
-- existing name because the profile lookup returns null.
--
-- Client inserts still send author_name, but the value is overwritten here
-- before the row is stored. The UI now also keeps the profile-derived role
-- label next to the name on the pinned card.

create or replace function public.apply_scoped_approval()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor uuid;
  v_role text;
  v_profile_name text;
  v_profile_found boolean := false;
  v_audience_value text;
  v_scope_changed boolean;
  v_row jsonb := to_jsonb(new);
begin
  -- Trigger records only expose the columns on their own table. Reading both
  -- NEW.author_id and NEW.uploaded_by through COALESCE still dereferences the
  -- missing field and raises `record "new" has no field ...`. JSON extraction
  -- is table-safe and the explicit table check fails closed on accidental use.
  if tg_table_schema <> 'public' then
    raise exception 'Scoped approval trigger is attached to an unsupported table';
  elsif tg_table_name = 'announcements' then
    v_actor := nullif(v_row ->> 'author_id', '')::uuid;
    v_audience_value := nullif(v_row ->> 'audience_value', '');
  elsif tg_table_name = 'resources' then
    v_actor := nullif(v_row ->> 'uploaded_by', '')::uuid;
    v_audience_value := null;
  else
    raise exception 'Scoped approval trigger is attached to an unsupported table';
  end if;

  select p.role, p.full_name into v_role, v_profile_name
    from public.profiles p
   where p.id = v_actor;
  v_profile_found := found;

  new.scope_tier := coalesce(nullif(btrim(new.scope_tier), ''), 'department');
  if new.scope_tier not in ('global', 'faculty', 'department', 'level') then
    raise exception 'Choose a valid scope tier';
  end if;

  if new.scope_tier = 'global' then
    new.target_faculty := null;
    new.target_department := null;
    new.target_level := null;
  elsif new.scope_tier = 'faculty' then
    new.target_faculty := nullif(btrim(coalesce(new.target_faculty, v_audience_value, '')), '');
    if new.target_faculty is null and v_role is not null then
      select d.faculty into new.target_faculty
        from public.departments d
       where lower(btrim(d.name)) = lower(btrim(coalesce(
         (select p.department from public.profiles p where p.id = v_actor),
         ''
       )));
    end if;
    new.target_department := null;
    new.target_level := null;
  elsif new.scope_tier = 'department' then
    new.target_faculty := nullif(btrim(coalesce(new.target_faculty, '')), '');
    new.target_department := nullif(btrim(coalesce(
      new.target_department,
      v_audience_value,
      (select p.department from public.profiles p where p.id = v_actor),
      ''
    )), '');
    new.target_level := null;
    if new.target_faculty is null then
      select d.faculty into new.target_faculty
        from public.departments d
       where lower(btrim(d.name)) = lower(btrim(coalesce(new.target_department, '')));
    end if;
  else
    new.target_department := nullif(btrim(coalesce(
      new.target_department,
      (select p.department from public.profiles p where p.id = v_actor),
      ''
    )), '');
    new.target_level := nullif(btrim(coalesce(
      new.target_level,
      v_audience_value,
      (select p.level from public.profiles p where p.id = v_actor),
      ''
    )), '');
    if new.target_department is null or new.target_level is null then
      raise exception 'Choose a department and level for this item';
    end if;
    select d.faculty into new.target_faculty
      from public.departments d
     where lower(btrim(d.name)) = lower(btrim(new.target_department));
  end if;

  if new.scope_tier = 'faculty' and new.target_faculty is null then
    raise exception 'Choose a faculty for this item';
  end if;
  if new.scope_tier = 'department' and new.target_department is null then
    raise exception 'Choose a department for this item';
  end if;

  if tg_table_name = 'announcements' then
    new.audience_kind := case new.scope_tier
      when 'global' then 'school' else new.scope_tier end;
    new.audience_value := case new.scope_tier
      when 'global' then null
      when 'faculty' then new.target_faculty
      when 'department' then new.target_department
      else new.target_level end;
    new.author_role := coalesce(v_role, new.author_role);
    -- Attribution comes from the profile, never from the request body. Only
    -- INSERT derives it: account deletion updates the copied name to the
    -- "Deleted account" sentinel while the profile row still exists, and an
    -- UPDATE rule would put the real name back.
    if tg_op = 'INSERT' and v_profile_found then
      new.author_name := coalesce(
        nullif(btrim(v_profile_name), ''),
        'GSU Member'
      );
    end if;
  end if;

  v_scope_changed := tg_op = 'INSERT';
  if tg_op = 'UPDATE' then
    v_scope_changed := new.scope_tier is distinct from old.scope_tier
      or new.target_faculty is distinct from old.target_faculty
      or new.target_department is distinct from old.target_department
      or new.target_level is distinct from old.target_level;
  end if;

  if v_scope_changed then
    if public.scoped_publish_instant(
      v_actor,
      new.scope_tier,
      new.target_faculty,
      new.target_department,
      new.target_level
    ) then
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
end
$function$;

-- Keep these explicit so a drifted deployment cannot retain a trigger attached
-- to the wrong function.
drop trigger if exists zz_scoped_approval on public.announcements;
create trigger zz_scoped_approval
before insert or update on public.announcements
for each row execute function public.apply_scoped_approval();

drop trigger if exists zz_scoped_approval on public.resources;
create trigger zz_scoped_approval
before insert or update on public.resources
for each row execute function public.apply_scoped_approval();

-- Repair notices stored before this rule: a caller-chosen name is replaced by
-- the profile name wherever the author still has a profile. Rows whose author
-- is gone (including the deletion sentinel) are left alone.
update public.announcements a
   set author_name = coalesce(nullif(btrim(p.full_name), ''), 'GSU Member')
  from public.profiles p
 where p.id = a.author_id
   and a.author_name is distinct from coalesce(nullif(btrim(p.full_name), ''), 'GSU Member');
