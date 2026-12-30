-- Chapter 13, second part: who may open a session, and the lecturer's own tools.
--
-- 20261335 gave the check-in its rules. This file adds the one fact it could not
-- answer — which lecturer teaches which course — and the reads and writes the
-- lecturer screens need. Nothing here edits 20261335; the two functions that had
-- to change are replaced, and the rest are new.
--
-- Ending a session already exists (`close_class_checkin_session`): a closed
-- session refuses to open again and refuses every further submit, which is the
-- freeze the end-confirm screen promises. What is new is everything around that
-- moment: the board a lecturer reads, accepting or refusing a flag, adding a
-- student by hand, and the admin screen that assigns courses to lecturers.
--
-- Every one of those actions is written to public.class_checkin_events.

-- ---------------------------------------------------------------------------
-- 1. Courses and lecturers.
-- ---------------------------------------------------------------------------

create table if not exists public.course_lecturers (
  id uuid primary key default gen_random_uuid(),
  department text not null,
  -- '' for a course that is not tied to one level, which is why it is not null.
  level text not null default '',
  course_code text not null,
  lecturer_id uuid not null references public.profiles(id) on delete cascade,
  assigned_by uuid references public.profiles(id) on delete set null,
  assigned_at timestamptz not null default now(),
  constraint course_lecturers_scope_check check (
    char_length(btrim(department)) between 2 and 80
    and char_length(btrim(course_code)) between 2 and 24
  )
);

create unique index if not exists course_lecturers_one_per_class_idx
  on public.course_lecturers (lower(btrim(department)), lower(btrim(level)), upper(btrim(course_code)));

create index if not exists course_lecturers_lecturer_idx
  on public.course_lecturers (lecturer_id);

alter table public.course_lecturers enable row level security;

-- No client reads the table: the two screens that show assignments read them
-- through the functions below, which scope by department and role.
revoke all on public.course_lecturers from public, anon, authenticated;

comment on table public.course_lecturers is
  'Which lecturer teaches which course. One row per department + level + course code. Assigned from the admin screen "Courses and lecturers"; only this lecturer (or an admin/HOD on their behalf) may open check-in for that course.';

-- The audit table now also carries actions that are not about one session (a
-- course being assigned), so its session is optional and its vocabulary grows.
alter table public.class_checkin_events
  alter column session_id drop not null;

alter table public.class_checkin_events
  drop constraint if exists class_checkin_events_action_check,
  add constraint class_checkin_events_action_check check (
    action in (
      'opened', 'closed', 'amended', 'flagged', 'duplicate_device',
      'accepted', 'refused', 'added', 'assignment'
    )
  );

-- ---------------------------------------------------------------------------
-- 2. The rule, as a trigger so no path can skip it.
-- ---------------------------------------------------------------------------

create or replace function phase1_private.enforce_checkin_assignment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role text;
begin
  if new.status is distinct from 'open' then
    return new;
  end if;

  -- The lecturer assigned to this exact class, at this level or for all levels.
  if exists (
    select 1
    from public.course_lecturers c
    where lower(btrim(c.department)) = lower(btrim(new.department))
      and upper(btrim(c.course_code)) = upper(btrim(new.course_code))
      and (btrim(c.level) = '' or lower(btrim(c.level)) = lower(btrim(coalesce(new.level, ''))))
      and c.lecturer_id = new.created_by
  ) then
    return new;
  end if;

  -- Anyone else has to be an admin or HOD, and their session is logged as an
  -- override by open_class_checkin_session(). A course with no lecturer assigned
  -- lands here too: only admin or HOD can open it.
  select role into v_role from public.profiles where id = new.created_by;
  if v_role in ('dept_admin', 'faculty_admin', 'founder') then
    return new;
  end if;

  raise exception 'Only the lecturer assigned to this course can open check-in'
    using errcode = '42501';
end;
$$;

drop trigger if exists enforce_checkin_assignment on public.class_checkin_sessions;
create trigger enforce_checkin_assignment
  before insert on public.class_checkin_sessions
  for each row execute function phase1_private.enforce_checkin_assignment();

-- The design's radius. The column default is what any path that does not name a
-- radius gets; the start sheet always sends the number it is showing.
alter table public.class_checkin_sessions
  alter column radius_m set default 150;

-- ---------------------------------------------------------------------------
-- 3. The classes a lecturer may start today (screen 384).
-- ---------------------------------------------------------------------------

create or replace function public.list_my_course_assignments(p_day date default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_profile record;
  v_day date := coalesce(p_day, current_date);
  v_is_admin boolean;
  v_items jsonb;
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  perform phase1_private.require_feature('class_checkin');

  select id, status, role, department, level into v_profile from public.profiles where id = v_uid;
  if not found or v_profile.status <> 'approved' then
    raise exception 'Approved account required' using errcode = '42501';
  end if;

  if v_profile.role in ('student', 'class_rep', 'alumni') then
    raise exception 'Only a lecturer can start attendance' using errcode = '42501';
  end if;

  v_is_admin := v_profile.role in ('dept_admin', 'faculty_admin', 'founder');

  select coalesce(
    jsonb_agg(row_obj order by sort_starts nulls last, sort_course),
    '[]'::jsonb
  )
  into v_items
  from (
    select
      c.course_code as sort_course,
      e.start_time as sort_starts,
      jsonb_build_object(
        'course_id', c.id,
        'course_code', upper(btrim(c.course_code)),
        'level', nullif(btrim(c.level), ''),
        'department', btrim(c.department),
        'lecturer_id', c.lecturer_id,
        'lecturer_name', coalesce(lecturer.full_name, 'Lecturer'),
        'is_mine', c.lecturer_id = v_uid,
        'starts_at', e.start_time,
        'ends_at', e.end_time,
        'venue', coalesce(nullif(btrim(e.venue), ''), ''),
        'open_session_id', (
          select s.id from public.class_checkin_sessions s
          where s.status = 'open'
            and s.expires_at > now()
            and lower(btrim(s.department)) = lower(btrim(c.department))
            and upper(btrim(s.course_code)) = upper(btrim(c.course_code))
          order by s.created_at desc
          limit 1
        )
      ) as row_obj
    from public.course_lecturers c
    left join public.profiles lecturer on lecturer.id = c.lecturer_id
    -- The timetable row for this course on that day, if there is one. A course
    -- is identified in an event either by meta.courseCode (what the timetable
    -- writes) or by the code appearing in the title; the first match wins, so a
    -- course listed twice in a day still yields one row per assignment.
    left join lateral (
      select e.start_time, e.end_time, e.venue
      from public.events e
      where lower(btrim(coalesce(e.department, ''))) = lower(btrim(c.department))
        and (e.start_time at time zone 'Africa/Lagos')::date = v_day
        and (
          upper(btrim(coalesce(to_jsonb(e) -> 'meta' ->> 'courseCode', ''))) = upper(btrim(c.course_code))
          or upper(coalesce(e.title, '')) like '%' || upper(btrim(c.course_code)) || '%'
        )
      order by e.start_time
      limit 1
    ) e on true
    where (
        c.lecturer_id = v_uid
        or (v_is_admin and lower(btrim(c.department)) = lower(btrim(coalesce(v_profile.department, ''))))
        or v_profile.role in ('faculty_admin', 'founder')
      )
  ) rows;

  return v_items;
end;
$$;

-- ---------------------------------------------------------------------------
-- 4. The lecturer's board: present, flagged, absent (screen 393).
-- ---------------------------------------------------------------------------

create or replace function phase1_private.checkin_manages(p_session public.class_checkin_sessions)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  -- Who may see and correct the records of one session: the lecturer who opened
  -- it, the lecturer assigned to that course, an HOD of that department, or a
  -- faculty admin / founder. A colleague who merely shares the department does
  -- not — that is the difference the assignment table makes.
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.status = 'approved'
      and (
        p_session.created_by = p.id
        or p.role in ('faculty_admin', 'founder')
        or (
          p.role = 'dept_admin'
          and lower(btrim(coalesce(p.department, ''))) = lower(btrim(p_session.department))
        )
        or (
          p.role = 'lecturer'
          and exists (
            select 1 from public.course_lecturers c
            where c.lecturer_id = p.id
              and lower(btrim(c.department)) = lower(btrim(p_session.department))
              and upper(btrim(c.course_code)) = upper(btrim(p_session.course_code))
              and (btrim(c.level) = '' or lower(btrim(c.level)) = lower(btrim(coalesce(p_session.level, ''))))
          )
        )
      )
  );
$$;

create or replace function public.fetch_class_checkin_board(p_session_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_profile record;
  v_session public.class_checkin_sessions;
  v_alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_now timestamptz := now();
  v_step bigint := floor(extract(epoch from now()) / 20)::bigint;
  v_digest bytea;
  v_code text := '';
  v_i integer;
  v_present jsonb;
  v_flagged jsonb;
  v_absent jsonb;
  v_expected integer;
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  perform phase1_private.require_feature('class_checkin');

  select id, status, role, department into v_profile from public.profiles where id = v_uid;
  if not found or v_profile.status <> 'approved' then
    raise exception 'Approved account required' using errcode = '42501';
  end if;

  select * into v_session from public.class_checkin_sessions where id = p_session_id;
  if not found then
    raise exception 'Check-in session not found' using errcode = 'P0002';
  end if;

  if not phase1_private.checkin_manages(v_session) then
    raise exception 'Not permitted to view this roster' using errcode = '42501';
  end if;

  -- The current code, so the lecturer's screen can show what is on the board
  -- even after a reload. The secret still only travels to the creator.
  v_digest := extensions.hmac(v_step::text, v_session.code_secret, 'sha256');
  for v_i in 0..5 loop
    v_code := v_code || substr(v_alphabet, 1 + (get_byte(v_digest, v_i) % length(v_alphabet)), 1);
  end loop;

  select coalesce(jsonb_agg(row_obj order by sort_at), '[]'::jsonb)
  into v_present
  from (
    select r.checked_in_at as sort_at, jsonb_build_object(
      'record_id', r.id,
      'student_id', r.student_id,
      'full_name', coalesce(p.full_name, 'GSU Member'),
      'id_number', coalesce(nullif(btrim(coalesce(p.matric_no, '')), ''), nullif(btrim(coalesce(p.staff_id, '')), ''), ''),
      'level', coalesce(p.level, ''),
      'checked_in_at', r.checked_in_at,
      'status', r.status,
      'flag', r.flag,
      'distance_m', r.distance_m,
      'edited_at', r.edited_at,
      'duplicate_device', exists (
        select 1 from public.class_checkin_events ev
        where ev.session_id = r.session_id and ev.record_id = r.id and ev.action = 'duplicate_device'
      )
    ) as row_obj
    from public.class_checkin_records r
    left join public.profiles p on p.id = r.student_id
    where r.session_id = p_session_id and r.flag is null
  ) present_rows;

  select coalesce(jsonb_agg(row_obj order by sort_at), '[]'::jsonb)
  into v_flagged
  from (
    select r.checked_in_at as sort_at, jsonb_build_object(
      'record_id', r.id,
      'student_id', r.student_id,
      'full_name', coalesce(p.full_name, 'GSU Member'),
      'id_number', coalesce(nullif(btrim(coalesce(p.matric_no, '')), ''), nullif(btrim(coalesce(p.staff_id, '')), ''), ''),
      'level', coalesce(p.level, ''),
      'checked_in_at', r.checked_in_at,
      'status', r.status,
      'flag', r.flag,
      'distance_m', r.distance_m,
      'edited_at', r.edited_at,
      'duplicate_device', exists (
        select 1 from public.class_checkin_events ev
        where ev.session_id = r.session_id and ev.record_id = r.id and ev.action = 'duplicate_device'
      )
    ) as row_obj
    from public.class_checkin_records r
    left join public.profiles p on p.id = r.student_id
    where r.session_id = p_session_id and r.flag is not null
  ) flagged_rows;

  -- Everyone the roster expects who has no record: the same rule the class size
  -- uses (approved students and class reps of that department, that level when
  -- the session names one).
  select coalesce(jsonb_agg(row_obj order by sort_name), '[]'::jsonb)
  into v_absent
  from (
    select coalesce(p.full_name, 'GSU Member') as sort_name, jsonb_build_object(
      'student_id', p.id,
      'full_name', coalesce(p.full_name, 'GSU Member'),
      'id_number', coalesce(nullif(btrim(coalesce(p.matric_no, '')), ''), ''),
      'level', coalesce(p.level, '')
    ) as row_obj
    from public.profiles p
    where p.status = 'approved'
      and p.role in ('student', 'class_rep')
      and lower(btrim(coalesce(p.department, ''))) = lower(btrim(v_session.department))
      and (
        nullif(btrim(coalesce(v_session.level, '')), '') is null
        or lower(btrim(coalesce(p.level, ''))) = lower(btrim(v_session.level))
      )
      and not exists (
        select 1 from public.class_checkin_records r
        where r.session_id = p_session_id and r.student_id = p.id
      )
  ) absent_rows;

  v_expected := phase1_private.class_checkin_expected(v_session.department, v_session.level);

  return jsonb_build_object(
    'session', jsonb_build_object(
      'id', v_session.id,
      'code', v_code,
      'code_secret', case when v_session.created_by = v_uid then v_session.code_secret end,
      'code_step', v_step,
      'code_step_seconds', 20,
      'code_window_ends_at', to_timestamp(((v_step + 1) * 20)::double precision),
      'server_now_ms', (extract(epoch from v_now) * 1000)::bigint,
      'course_code', v_session.course_code,
      'course_title', v_session.course_title,
      'venue', v_session.venue,
      'venue_lat', v_session.venue_lat,
      'venue_lng', v_session.venue_lng,
      'radius_m', v_session.radius_m,
      'department', v_session.department,
      'level', v_session.level,
      'starts_at', v_session.starts_at,
      'opens_at', v_session.opens_at,
      'expires_at', v_session.expires_at,
      'closed_at', v_session.closed_at,
      'status', v_session.status,
      'active', v_session.active,
      'created_by', v_session.created_by,
      'creator_name', coalesce((select full_name from public.profiles where id = v_session.created_by), 'Lecturer'),
      'attendee_count', jsonb_array_length(v_present) + jsonb_array_length(v_flagged),
      'flagged_count', jsonb_array_length(v_flagged),
      'absent_count', jsonb_array_length(v_absent),
      'expected_count', v_expected
    ),
    'present', v_present,
    'flagged', v_flagged,
    'absent', v_absent
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- 5. Accept or refuse a flag, and add a student by hand.
-- ---------------------------------------------------------------------------

create or replace function phase1_private.checkin_record_actor(p_record_id uuid)
returns public.class_checkin_records
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_profile record;
  v_record public.class_checkin_records;
  v_session public.class_checkin_sessions;
begin
  select id, status, role, department into v_profile from public.profiles where id = v_uid;
  if not found or v_profile.status <> 'approved' then
    raise exception 'Approved account required' using errcode = '42501';
  end if;

  select * into v_record from public.class_checkin_records where id = p_record_id;
  if not found then
    raise exception 'That record no longer exists' using errcode = 'P0002';
  end if;

  select * into v_session from public.class_checkin_sessions where id = v_record.session_id;

  if v_session.status <> 'open' then
    raise exception 'This session has ended, so its records are frozen' using errcode = '22023';
  end if;

  if not phase1_private.checkin_manages(v_session) then
    raise exception 'Not permitted to correct this record' using errcode = '42501';
  end if;

  return v_record;
end;
$$;

create or replace function public.accept_class_checkin_flag(p_record_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_profile record;
  v_record public.class_checkin_records;
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  perform phase1_private.require_feature('class_checkin');

  v_record := phase1_private.checkin_record_actor(p_record_id);

  select role into v_profile from public.profiles where id = v_uid;

  if v_record.flag is null then
    raise exception 'That record is not flagged' using errcode = '22023';
  end if;

  update public.class_checkin_records
     set flag = null,
         edited_by = v_uid,
         edited_at = now(),
         edit_reason = 'Flag accepted'
   where id = p_record_id;

  insert into public.class_checkin_events (session_id, record_id, actor_id, actor_role, action, detail)
  values (
    v_record.session_id, p_record_id, v_uid, v_profile.role, 'accepted',
    jsonb_build_object('flag', v_record.flag, 'distance_m', v_record.distance_m)
  );

  return jsonb_build_object(
    'record_id', p_record_id,
    'session_id', v_record.session_id,
    'flag', null,
    'status', v_record.status
  );
end;
$$;

create or replace function public.refuse_class_checkin_record(p_record_id uuid, p_reason text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_profile record;
  v_record public.class_checkin_records;
  v_reason text := left(btrim(coalesce(p_reason, '')), 280);
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  perform phase1_private.require_feature('class_checkin');

  v_record := phase1_private.checkin_record_actor(p_record_id);

  select role into v_profile from public.profiles where id = v_uid;

  -- The record is removed, not marked: a refused check-in is not attendance, so
  -- it leaves the student's 383 too (my_attendance_overview reads the records).
  delete from public.class_checkin_records where id = p_record_id;

  insert into public.class_checkin_events (session_id, record_id, actor_id, actor_role, action, detail)
  values (
    v_record.session_id, null, v_uid, v_profile.role, 'refused',
    jsonb_build_object(
      'student_id', v_record.student_id,
      'reason', v_reason,
      'flag', v_record.flag,
      'distance_m', v_record.distance_m
    )
  );

  return jsonb_build_object(
    'record_id', p_record_id,
    'session_id', v_record.session_id,
    'removed', true,
    'student_id', v_record.student_id
  );
end;
$$;

create or replace function public.add_class_checkin_by_hand(
  p_session_id uuid,
  p_student_id uuid,
  p_status text default 'present',
  p_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_profile record;
  v_session public.class_checkin_sessions;
  v_student record;
  v_status text := lower(btrim(coalesce(p_status, 'present')));
  v_mark text;
  v_record public.class_checkin_records;
  v_note text := left(btrim(coalesce(p_note, 'Added by hand')), 280);
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  perform phase1_private.require_feature('class_checkin');

  select id, status, role, department into v_profile from public.profiles where id = v_uid;
  if not found or v_profile.status <> 'approved' then
    raise exception 'Approved account required' using errcode = '42501';
  end if;

  if v_status not in ('present', 'late') then
    raise exception 'A hand-added record is present or late' using errcode = '22023';
  end if;

  select * into v_session from public.class_checkin_sessions where id = p_session_id;
  if not found then
    raise exception 'Check-in session not found' using errcode = 'P0002';
  end if;

  if v_session.status <> 'open' then
    raise exception 'This session has ended, so its records are frozen' using errcode = '22023';
  end if;

  if not phase1_private.checkin_manages(v_session) then
    raise exception 'Not permitted to add to this roster' using errcode = '42501';
  end if;

  select id, full_name, role, department, level into v_student from public.profiles where id = p_student_id;
  if not found or v_student.role not in ('student', 'class_rep') then
    raise exception 'That person is not a student in this class' using errcode = '22023';
  end if;

  if lower(btrim(coalesce(v_student.department, ''))) <> lower(btrim(v_session.department)) then
    raise exception 'That student is in another department' using errcode = '22023';
  end if;

  if nullif(btrim(coalesce(v_session.level, '')), '') is not null
     and lower(btrim(coalesce(v_student.level, ''))) <> lower(btrim(v_session.level)) then
    raise exception 'That student is in another level' using errcode = '22023';
  end if;

  v_mark := phase1_private.checkin_mark(now(), v_session.starts_at);

  insert into public.class_checkin_records (
    session_id, student_id, status, flag, device_id, checked_in_at, edited_by, edited_at, edit_reason
  )
  values (
    p_session_id, p_student_id, coalesce(nullif(v_mark, 'absent'), v_status), null, null, now(), v_uid, now(), v_note
  )
  on conflict (session_id, student_id) do update
    set status = excluded.status,
        flag = null,
        edited_by = excluded.edited_by,
        edited_at = now(),
        edit_reason = excluded.edit_reason
  returning * into v_record;

  insert into public.class_checkin_events (session_id, record_id, actor_id, actor_role, action, detail)
  values (
    p_session_id, v_record.id, v_uid, v_profile.role, 'added',
    jsonb_build_object('student_id', p_student_id, 'status', v_record.status, 'note', v_note)
  );

  return jsonb_build_object(
    'session_id', p_session_id,
    'record_id', v_record.id,
    'student_id', p_student_id,
    'status', v_record.status,
    'checked_in_at', v_record.checked_in_at
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- 6. Courses and lecturers, for the admin screen.
-- ---------------------------------------------------------------------------

create or replace function phase1_private.course_admin_scope(p_department text default null)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_profile record;
  v_department text := btrim(coalesce(p_department, ''));
begin
  select id, status, role, department into v_profile from public.profiles where id = v_uid;
  if not found or v_profile.status <> 'approved' then
    raise exception 'Approved account required' using errcode = '42501';
  end if;

  if v_profile.role in ('faculty_admin', 'founder') then
    if char_length(v_department) < 2 then
      raise exception 'Choose a department' using errcode = '22023';
    end if;
    return v_department;
  end if;

  if v_profile.role = 'dept_admin' then
    if char_length(v_department) = 0 then
      return btrim(coalesce(v_profile.department, ''));
    end if;
    if lower(v_department) <> lower(btrim(coalesce(v_profile.department, ''))) then
      raise exception 'You can only assign courses in your own department' using errcode = '42501';
    end if;
    return v_department;
  end if;

  raise exception 'Only an admin or HOD can assign courses' using errcode = '42501';
end;
$$;

create or replace function public.list_course_lecturers(p_department text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_department text;
  v_assignments jsonb;
  v_staff jsonb;
begin
  perform phase1_private.require_feature('class_checkin');

  v_department := phase1_private.course_admin_scope(p_department);

  select coalesce(jsonb_agg(row_obj order by sort_level, sort_course), '[]'::jsonb)
  into v_assignments
  from (
    select
      lower(btrim(c.level)) as sort_level,
      upper(btrim(c.course_code)) as sort_course,
      jsonb_build_object(
        'id', c.id,
        'department', btrim(c.department),
        'level', nullif(btrim(c.level), ''),
        'course_code', upper(btrim(c.course_code)),
        'lecturer_id', c.lecturer_id,
        'lecturer_name', coalesce(p.full_name, 'Lecturer'),
        'lecturer_email', coalesce(p.email, ''),
        'assigned_at', c.assigned_at
      ) as row_obj
    from public.course_lecturers c
    left join public.profiles p on p.id = c.lecturer_id
    where lower(btrim(c.department)) = lower(v_department)
  ) rows;

  -- The picker: staff actually in that department, so an assignment can always
  -- be opened by the lecturer it names.
  select coalesce(jsonb_agg(row_obj order by sort_name), '[]'::jsonb)
  into v_staff
  from (
    select coalesce(p.full_name, 'Lecturer') as sort_name, jsonb_build_object(
      'id', p.id,
      'full_name', coalesce(p.full_name, 'Lecturer'),
      'staff_id', coalesce(p.staff_id, ''),
      'level', coalesce(p.level, '')
    ) as row_obj
    from public.profiles p
    where p.status = 'approved'
      and p.role = 'lecturer'
      and lower(btrim(coalesce(p.department, ''))) = lower(v_department)
  ) staff_rows;

  return jsonb_build_object(
    'department', v_department,
    'assignments', v_assignments,
    'staff', v_staff,
    'can_assign', true
  );
end;
$$;

create or replace function public.assign_course_lecturer(
  p_department text,
  p_level text,
  p_course_code text,
  p_lecturer_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_profile record;
  v_department text;
  v_level text;
  v_course text := upper(btrim(coalesce(p_course_code, '')));
  v_row public.course_lecturers;
begin
  perform phase1_private.require_feature('class_checkin');

  v_department := phase1_private.course_admin_scope(p_department);
  v_level := btrim(coalesce(p_level, ''));

  if char_length(v_course) < 2 or char_length(v_course) > 24 then
    raise exception 'Course code must be between 2 and 24 characters' using errcode = '22023';
  end if;

  if v_level <> '' and v_level !~ '^[0-9]{3}$' then
    raise exception 'Level must be three digits, or left empty' using errcode = '22023';
  end if;

  if not exists (
    select 1 from public.profiles p
    where p.id = p_lecturer_id
      and p.status = 'approved'
      and p.role = 'lecturer'
      and lower(btrim(coalesce(p.department, ''))) = lower(v_department)
  ) then
    raise exception 'Choose a lecturer in this department' using errcode = '22023';
  end if;

  select role into v_profile from public.profiles where id = auth.uid();

  insert into public.course_lecturers (department, level, course_code, lecturer_id, assigned_by)
  values (v_department, v_level, v_course, p_lecturer_id, auth.uid())
  on conflict (lower(btrim(department)), lower(btrim(level)), upper(btrim(course_code)))
  do update set lecturer_id = excluded.lecturer_id,
                assigned_by = excluded.assigned_by,
                assigned_at = now()
  returning * into v_row;

  insert into public.class_checkin_events (session_id, record_id, actor_id, actor_role, action, detail)
  values (
    null, null, auth.uid(), v_profile.role, 'assignment',
    jsonb_build_object(
      'action', 'assigned',
      'department', v_row.department,
      'level', v_row.level,
      'course_code', v_row.course_code,
      'lecturer_id', v_row.lecturer_id
    )
  );

  return jsonb_build_object(
    'id', v_row.id,
    'department', v_row.department,
    'level', nullif(v_row.level, ''),
    'course_code', v_row.course_code,
    'lecturer_id', v_row.lecturer_id
  );
end;
$$;

create or replace function public.remove_course_lecturer(p_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profile record;
  v_row public.course_lecturers;
begin
  perform phase1_private.require_feature('class_checkin');

  select * into v_row from public.course_lecturers where id = p_id;
  if not found then
    return false;
  end if;

  perform phase1_private.course_admin_scope(v_row.department);

  select role into v_profile from public.profiles where id = auth.uid();

  delete from public.course_lecturers where id = p_id;

  insert into public.class_checkin_events (session_id, record_id, actor_id, actor_role, action, detail)
  values (
    null, null, auth.uid(), v_profile.role, 'assignment',
    jsonb_build_object(
      'action', 'removed',
      'department', v_row.department,
      'level', v_row.level,
      'course_code', v_row.course_code,
      'lecturer_id', v_row.lecturer_id
    )
  );

  return true;
end;
$$;

-- ---------------------------------------------------------------------------
-- 7. Screen 383 carries the flag, and only on the row that has one.
-- ---------------------------------------------------------------------------

create or replace function public.my_attendance_overview()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_profile record;
  v_courses jsonb;
  v_overall jsonb;
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select id, status, department, level
  into v_profile
  from public.profiles
  where id = v_uid;

  if not found or v_profile.status <> 'approved' then
    raise exception 'Approved account required' using errcode = '42501';
  end if;

  with candidate as (
    select
      s.id,
      upper(btrim(s.course_code)) as course_code,
      coalesce(nullif(btrim(s.course_title), ''), '') as course_title,
      s.session_date,
      s.created_at,
      coalesce(nullif(btrim(s.venue), ''), '') as venue,
      s.expires_at,
      r.checked_in_at,
      -- The flag the lecturer will review, so 383 can tag that one class row.
      r.flag,
      -- Counted once the session is over, or as soon as this student is in it.
      (s.expires_at <= now() or r.student_id is not null) as counts
    from public.class_checkin_sessions s
    left join public.class_checkin_records r
      on r.session_id = s.id
     and r.student_id = v_uid
    where lower(btrim(s.department)) = lower(btrim(coalesce(v_profile.department, '')))
      and (
        s.level is null
        or lower(btrim(s.level)) = lower(btrim(coalesce(v_profile.level, '')))
      )
  ),
  marked as (
    select
      candidate.*,
      -- The one late rule, the same function the check-in record uses.
      phase1_private.checkin_mark(candidate.checked_in_at, starts.starts_at) as status
    from candidate
    join public.class_checkin_sessions starts on starts.id = candidate.id
    where candidate.counts
  ),
  ranked as (
    select
      marked.*,
      row_number() over (
        partition by marked.course_code
        order by marked.session_date desc, marked.created_at desc, marked.id desc
      ) as recency
    from marked
  ),
  gaps as (
    select ranked.course_code, min(ranked.recency) as first_gap
    from ranked
    where ranked.status = 'absent'
    group by ranked.course_code
  ),
  per_course as (
    select
      ranked.course_code,
      max(ranked.course_title) as course_title,
      count(*)::integer as total_sessions,
      count(*) filter (where ranked.status = 'present')::integer as attended,
      count(*) filter (where ranked.status = 'late')::integer as late,
      count(*) filter (where ranked.status = 'absent')::integer as absent,
      count(*) filter (where ranked.status <> 'absent')::integer as present,
      round(100.0 * count(*) filter (where ranked.status <> 'absent') / count(*))::integer as percentage,
      coalesce(min(gaps.first_gap) - 1, count(*))::integer as current_streak,
      jsonb_agg(
        jsonb_build_object(
          'session_id', ranked.id,
          'session_date', ranked.session_date,
          'venue', ranked.venue,
          'status', ranked.status,
          'checked_in_at', ranked.checked_in_at,
          'flagged', ranked.flag is not null,
          'flag', ranked.flag
        )
        order by ranked.session_date desc, ranked.created_at desc, ranked.id desc
      ) as classes
    from ranked
    left join gaps on gaps.course_code = ranked.course_code
    group by ranked.course_code
  )
  select
    coalesce(
      jsonb_agg(
        jsonb_build_object(
          'course_code', per_course.course_code,
          'course_title', per_course.course_title,
          'total_sessions', per_course.total_sessions,
          'attended', per_course.attended,
          'late', per_course.late,
          'absent', per_course.absent,
          'present', per_course.present,
          'percentage', per_course.percentage,
          'current_streak', per_course.current_streak,
          'classes', per_course.classes
        )
        order by per_course.course_code
      ),
      '[]'::jsonb
    )
  into v_courses
  from per_course;

  select jsonb_build_object(
    'total_sessions', coalesce(sum((course->>'total_sessions')::integer), 0),
    'attended', coalesce(sum((course->>'attended')::integer), 0),
    'late', coalesce(sum((course->>'late')::integer), 0),
    'absent', coalesce(sum((course->>'absent')::integer), 0),
    'present', coalesce(sum((course->>'present')::integer), 0),
    'percentage',
      case
        when coalesce(sum((course->>'total_sessions')::integer), 0) = 0 then 0
        else round(
          100.0 * coalesce(sum((course->>'present')::integer), 0)
          / sum((course->>'total_sessions')::integer)
        )::integer
      end,
    'current_streak', coalesce(max((course->>'current_streak')::integer), 0)
  )
  into v_overall
  from jsonb_array_elements(v_courses) as course;

  return jsonb_build_object(
    -- The class start minute is the boundary, so there is no grace to explain.
    'late_after_start_minutes', 0,
    'overall', v_overall,
    'courses', v_courses
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- 8. Grants: the same rule as 20261335 — authenticated only, never anon.
-- ---------------------------------------------------------------------------

revoke all on function
  public.list_my_course_assignments(date),
  public.fetch_class_checkin_board(uuid),
  public.accept_class_checkin_flag(uuid),
  public.refuse_class_checkin_record(uuid, text),
  public.add_class_checkin_by_hand(uuid, uuid, text, text),
  public.list_course_lecturers(text),
  public.assign_course_lecturer(text, text, text, uuid),
  public.remove_course_lecturer(uuid)
from public, anon;

grant execute on function
  public.list_my_course_assignments(date),
  public.fetch_class_checkin_board(uuid),
  public.accept_class_checkin_flag(uuid),
  public.refuse_class_checkin_record(uuid, text),
  public.add_class_checkin_by_hand(uuid, uuid, text, text),
  public.list_course_lecturers(text),
  public.assign_course_lecturer(text, text, text, uuid),
  public.remove_course_lecturer(uuid)
to authenticated;

comment on function public.fetch_class_checkin_board(uuid) is
  'The lecturer roster: present, flagged and absent for one session, with the current code for whoever may manage it. Absent is everyone the roster expects who has no record.';
comment on function public.refuse_class_checkin_record(uuid, text) is
  'Removes a record the lecturer refuses, so it is not attendance and leaves the student''s 383. Logged as refused.';
comment on function public.accept_class_checkin_flag(uuid) is
  'Clears a location flag the lecturer has accepted. The record stays, unflagged. Logged as accepted.';
