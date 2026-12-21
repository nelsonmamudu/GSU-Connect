-- Class check-in sessions and verified student attendance records.
-- NOTE: Unapplied locally until reviewed and pushed to production.

create table if not exists public.class_checkin_sessions (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references public.profiles(id) on delete cascade,
  department text not null check (char_length(btrim(department)) between 2 and 120),
  level text check (level is null or char_length(btrim(level)) between 1 and 40),
  course_code text not null check (char_length(btrim(course_code)) between 2 and 24),
  course_title text not null default '' check (char_length(course_title) <= 160),
  venue text not null default '' check (char_length(venue) <= 120),
  session_date date not null default current_date,
  code_secret text not null check (char_length(code_secret) between 4 and 12),
  active boolean not null default true,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists class_checkin_sessions_dept_active_idx
  on public.class_checkin_sessions (department, active, expires_at desc);

create table if not exists public.class_checkin_records (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.class_checkin_sessions(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  checked_in_at timestamptz not null default now(),
  unique (session_id, student_id)
);

create index if not exists class_checkin_records_session_idx
  on public.class_checkin_records (session_id, checked_in_at asc);

alter table public.class_checkin_sessions enable row level security;
alter table public.class_checkin_records enable row level security;

revoke all on public.class_checkin_sessions, public.class_checkin_records from public, anon, authenticated;

create or replace function public.open_class_checkin_session(
  p_course_code text,
  p_course_title text default '',
  p_venue text default '',
  p_level text default null,
  p_duration_minutes integer default 60
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_profile record;
  v_code text := '';
  v_alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_i integer;
  v_minutes integer := greatest(15, least(coalesce(p_duration_minutes, 60), 240));
  v_clean_code text := upper(regexp_replace(coalesce(p_course_code, ''), '\s+', ' ', 'g'));
  v_row public.class_checkin_sessions;
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select id, status, role, department, level
  into v_profile
  from public.profiles
  where id = v_uid;

  if not found or v_profile.status <> 'approved' then
    raise exception 'Approved account required' using errcode = '42501';
  end if;

  if v_profile.role not in ('lecturer', 'class_rep', 'dept_admin', 'faculty_admin', 'founder') then
    raise exception 'Only lecturers, class reps, or admins can open class check-in' using errcode = '42501';
  end if;

  v_clean_code := btrim(v_clean_code);
  if char_length(v_clean_code) < 2 or char_length(v_clean_code) > 24 then
    raise exception 'Course code must be between 2 and 24 characters' using errcode = '22023';
  end if;

  for v_i in 1..6 loop
    v_code := v_code || substr(v_alphabet, 1 + floor(random() * length(v_alphabet))::integer, 1);
  end loop;

  insert into public.class_checkin_sessions (
    created_by,
    department,
    level,
    course_code,
    course_title,
    venue,
    code_secret,
    expires_at
  )
  values (
    v_uid,
    v_profile.department,
    nullif(btrim(coalesce(p_level, '')), ''),
    v_clean_code,
    left(btrim(coalesce(p_course_title, '')), 160),
    left(btrim(coalesce(p_venue, '')), 120),
    v_code,
    now() + make_interval(mins => v_minutes)
  )
  returning * into v_row;

  return jsonb_build_object(
    'id', v_row.id,
    'code', v_row.code_secret,
    'course_code', v_row.course_code,
    'course_title', v_row.course_title,
    'venue', v_row.venue,
    'department', v_row.department,
    'level', v_row.level,
    'session_date', v_row.session_date,
    'expires_at', v_row.expires_at,
    'active', v_row.active
  );
end;
$$;

create or replace function public.close_class_checkin_session(p_session_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_profile record;
  v_session public.class_checkin_sessions;
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select id, status, role, department into v_profile from public.profiles where id = v_uid;
  if not found or v_profile.status <> 'approved' then
    raise exception 'Approved account required' using errcode = '42501';
  end if;

  select * into v_session from public.class_checkin_sessions where id = p_session_id;
  if not found then
    return false;
  end if;

  if v_session.created_by <> v_uid
     and not (
       v_profile.role in ('founder', 'faculty_admin')
       or (v_profile.role in ('dept_admin', 'lecturer') and v_profile.department = v_session.department)
     ) then
    raise exception 'Not permitted to close this check-in session' using errcode = '42501';
  end if;

  update public.class_checkin_sessions
  set active = false
  where id = p_session_id;

  return true;
end;
$$;

create or replace function public.list_active_class_checkin_sessions()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_profile record;
  v_items jsonb;
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select id, status, role, department, level into v_profile from public.profiles where id = v_uid;
  if not found or v_profile.status <> 'approved' then
    raise exception 'Approved account required' using errcode = '42501';
  end if;

  select coalesce(jsonb_agg(row_obj order by created_at desc), '[]'::jsonb)
  into v_items
  from (
    select
      s.created_at,
      jsonb_build_object(
        'id', s.id,
        'course_code', s.course_code,
        'course_title', s.course_title,
        'venue', s.venue,
        'department', s.department,
        'level', s.level,
        'session_date', s.session_date,
        'expires_at', s.expires_at,
        'created_by', s.created_by,
        'creator_name', coalesce(p.full_name, 'Lecturer'),
        'is_creator', (s.created_by = v_uid),
        'attendee_count', (
          select count(*)::integer from public.class_checkin_records r where r.session_id = s.id
        ),
        'checked_in_at', (
          select r.checked_in_at from public.class_checkin_records r
          where r.session_id = s.id and r.student_id = v_uid
          limit 1
        )
      ) as row_obj
    from public.class_checkin_sessions s
    left join public.profiles p on p.id = s.created_by
    where s.active = true
      and s.expires_at > now()
      and (
        s.created_by = v_uid
        or (
          lower(btrim(s.department)) = lower(btrim(v_profile.department))
          and (s.level is null or lower(btrim(s.level)) = lower(btrim(coalesce(v_profile.level, ''))))
        )
      )
  ) sub;

  return v_items;
end;
$$;

create or replace function public.submit_class_checkin(p_session_id uuid, p_code text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_profile record;
  v_session public.class_checkin_sessions;
  v_clean text := upper(btrim(coalesce(p_code, '')));
  v_record public.class_checkin_records;
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select id, status, department, level into v_profile from public.profiles where id = v_uid;
  if not found or v_profile.status <> 'approved' then
    raise exception 'Approved account required' using errcode = '42501';
  end if;

  select * into v_session from public.class_checkin_sessions where id = p_session_id;
  if not found or not v_session.active or v_session.expires_at <= now() then
    raise exception 'This check-in session has ended' using errcode = 'P0002';
  end if;

  if lower(btrim(v_session.department)) <> lower(btrim(v_profile.department)) then
    raise exception 'This check-in session belongs to another department' using errcode = '42501';
  end if;

  if v_session.level is not null
     and lower(btrim(v_session.level)) <> lower(btrim(coalesce(v_profile.level, ''))) then
    raise exception 'This check-in session is for another level' using errcode = '42501';
  end if;

  if v_clean <> upper(v_session.code_secret) then
    raise exception 'Incorrect check-in code' using errcode = '22023';
  end if;

  insert into public.class_checkin_records (session_id, student_id)
  values (p_session_id, v_uid)
  on conflict (session_id, student_id) do update
    set session_id = excluded.session_id
  returning * into v_record;

  return jsonb_build_object(
    'session_id', v_session.id,
    'checked_in_at', v_record.checked_in_at,
    'course_code', v_session.course_code,
    'course_title', v_session.course_title,
    'venue', v_session.venue
  );
end;
$$;

create or replace function public.fetch_class_checkin_roster(p_session_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_profile record;
  v_session public.class_checkin_sessions;
  v_attendees jsonb;
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select id, status, role, department into v_profile from public.profiles where id = v_uid;
  if not found or v_profile.status <> 'approved' then
    raise exception 'Approved account required' using errcode = '42501';
  end if;

  select * into v_session from public.class_checkin_sessions where id = p_session_id;
  if not found then
    raise exception 'Check-in session not found' using errcode = 'P0002';
  end if;

  if v_session.created_by <> v_uid
     and not (
       v_profile.role in ('founder', 'faculty_admin')
       or (v_profile.role in ('dept_admin', 'lecturer', 'class_rep') and lower(btrim(v_profile.department)) = lower(btrim(v_session.department)))
     ) then
    raise exception 'Not permitted to view this roster' using errcode = '42501';
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'student_id', r.student_id,
        'full_name', coalesce(p.full_name, 'GSU Member'),
        'id_number', coalesce(p.id_number, ''),
        'level', coalesce(p.level, ''),
        'checked_in_at', r.checked_in_at
      )
      order by r.checked_in_at asc
    ),
    '[]'::jsonb
  )
  into v_attendees
  from public.class_checkin_records r
  left join public.profiles p on p.id = r.student_id
  where r.session_id = p_session_id;

  return jsonb_build_object(
    'session', jsonb_build_object(
      'id', v_session.id,
      'code', v_session.code_secret,
      'course_code', v_session.course_code,
      'course_title', v_session.course_title,
      'venue', v_session.venue,
      'department', v_session.department,
      'level', v_session.level,
      'expires_at', v_session.expires_at,
      'active', v_session.active
    ),
    'attendees', v_attendees
  );
end;
$$;

revoke all on function
  public.open_class_checkin_session(text, text, text, text, integer),
  public.close_class_checkin_session(uuid),
  public.list_active_class_checkin_sessions(),
  public.submit_class_checkin(uuid, text),
  public.fetch_class_checkin_roster(uuid)
from public, anon;

grant execute on function
  public.open_class_checkin_session(text, text, text, text, integer),
  public.close_class_checkin_session(uuid),
  public.list_active_class_checkin_sessions(),
  public.submit_class_checkin(uuid, text),
  public.fetch_class_checkin_roster(uuid)
to authenticated;
