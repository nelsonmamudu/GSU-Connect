-- Follow-up fixes from Android founder-account testing.
--
-- 1. The shared scope trigger must never dereference a column that is absent
--    from the table that fired it (`author_id` belongs to announcements while
--    `uploaded_by` belongs to resources).
-- 2. Profile photos and notice attachments use Supabase Storage directly. The
--    native app already proves that path works, while browser-to-B2 PUTs can be
--    blocked before they reach storage. Both object classes are intentionally
--    public media, matching their previous CDN visibility.

-- ---------------------------------------------------------------------------
-- Table-safe shared announcement/resource scope trigger
-- ---------------------------------------------------------------------------
create or replace function public.apply_scoped_approval()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_actor uuid;
  v_role text;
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

  select p.role into v_role
    from public.profiles p
   where p.id = v_actor;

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

-- ---------------------------------------------------------------------------
-- Reliable public avatar and notice-attachment uploads through Supabase
-- ---------------------------------------------------------------------------
update storage.buckets
   set public = true,
       file_size_limit = 2097152,
       allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']
 where id = 'avatars';

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'notice-attachments',
  'notice-attachments',
  true,
  8388608,
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
on conflict (id) do update
set name = excluded.name,
    public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "approved read notice attachments" on storage.objects;
create policy "approved read notice attachments"
on storage.objects for select to authenticated
using (
  bucket_id = 'notice-attachments'
  and public.is_approved()
);

drop policy if exists "upload own notice attachments" on storage.objects;
create policy "upload own notice attachments"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'notice-attachments'
  and public.is_approved()
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "replace own notice attachments" on storage.objects;
create policy "replace own notice attachments"
on storage.objects for update to authenticated
using (
  bucket_id = 'notice-attachments'
  and (storage.foldername(name))[1] = (select auth.uid())::text
)
with check (
  bucket_id = 'notice-attachments'
  and public.is_approved()
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

drop policy if exists "delete own notice attachments" on storage.objects;
create policy "delete own notice attachments"
on storage.objects for delete to authenticated
using (
  bucket_id = 'notice-attachments'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);
