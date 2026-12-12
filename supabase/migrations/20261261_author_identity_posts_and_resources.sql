-- Author identity for Pulse posts and repository files
--
-- The pinned notice fix (20261260) took the author name from the request body
-- for announcements only. The same gap existed on two more paths:
--
--   1. Named Pulse posts (public.confessions, post_as = 'named') stored the
--      author_name the client sent. The feed looks a name up in the staff
--      directory for the photo and role badge, so a forged name could borrow a
--      lecturer's identity.
--   2. Repository files keep the uploader's display name inside the JSON
--      envelope stored in public.resources.title. The reader prefers the joined
--      profile, but falls back to that stored copy.
--
-- Both now take the name from public.profiles on every write. Anonymous posts
-- still store a NULL name. Rows with no profile (system seed data, deleted
-- accounts) keep their stored name.

-- ---------------------------------------------------------------------------
-- Named Pulse posts: derive the stored name from the profile
-- ---------------------------------------------------------------------------
create or replace function public.prepare_confession_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_department text;
  v_name text;
begin
  if new.post_as = 'named' then
    -- Signed posts stay on Pulse and on the author's profile.
    new.expires_at := null;
    select nullif(btrim(p.full_name), ''), nullif(btrim(p.department), '')
      into v_name, v_department
      from public.profiles p
      where p.id = new.author_id;
    if found then
      -- Attribution comes from the profile, never from the request body.
      new.author_name := coalesce(v_name, 'GSU Member');
    end if;
    new.author_department := left(v_department, 120);
  else
    new.post_as := 'anonymous';
    new.author_name := null;
    new.author_department := null;
    new.expires_at := coalesce(new.expires_at, now() + interval '7 days');
  end if;

  if new.poll_options is not null then
    new.poll_question := btrim(new.poll_question);
    new.poll_ends_at := coalesce(new.poll_ends_at, now() + interval '72 hours');
  else
    new.poll_question := null;
    new.poll_ends_at := null;
  end if;
  return new;
end
$function$;

revoke all on function public.prepare_confession_insert() from public, anon, authenticated;

drop trigger if exists confessions_prepare_insert on public.confessions;
create trigger confessions_prepare_insert
  before insert on public.confessions
  for each row execute function public.prepare_confession_insert();

-- Repair named posts stored before this rule.
update public.confessions c
   set author_name = coalesce(nullif(btrim(p.full_name), ''), 'GSU Member')
  from public.profiles p
 where p.id = c.author_id
   and c.post_as = 'named'
   and c.author_name is distinct from coalesce(nullif(btrim(p.full_name), ''), 'GSU Member');

-- ---------------------------------------------------------------------------
-- Repository files: rewrite the author name inside the stored envelope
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
  elsif tg_table_name = 'resources' then
    -- The uploader name lives inside the JSON envelope in title. Replace the
    -- stored copy so a reader that cannot join the profile sees the real name.
    -- The client can send two framings: the `__GSU_META__:` prefix and the
    -- legacy bare JSON object that starts with `{"__gsu":1`. Both are handled,
    -- otherwise the caller could hide the name in the bare form.
    if v_profile_found then
      begin
        if left(new.title, 13) = '__GSU_META__:' then
          new.title := '__GSU_META__:' || (
            substr(new.title, 14)::jsonb
            || jsonb_build_object(
                 'authorName', coalesce(nullif(btrim(v_profile_name), ''), 'GSU Member'),
                 'authorRole', v_role
               )
          )::text;
        elsif left(new.title, 1) = '{'
              and (new.title::jsonb) ? '__gsu' then
          new.title := (
            new.title::jsonb
            || jsonb_build_object(
                 'authorName', coalesce(nullif(btrim(v_profile_name), ''), 'GSU Member'),
                 'authorRole', v_role
               )
          )::text;
        end if;
      exception when others then
        -- A legacy non-JSON title is left as it is.
        null;
      end;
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

drop trigger if exists zz_scoped_approval on public.announcements;
create trigger zz_scoped_approval
before insert or update on public.announcements
for each row execute function public.apply_scoped_approval();

drop trigger if exists zz_scoped_approval on public.resources;
create trigger zz_scoped_approval
before insert or update on public.resources
for each row execute function public.apply_scoped_approval();

-- Repair stored envelopes that still carry a caller-chosen author name. The
-- no-op update fires the trigger, which rewrites the name from the profile.
update public.resources
   set title = title
 where uploaded_by is not null
   and title like '%"authorName"%';
