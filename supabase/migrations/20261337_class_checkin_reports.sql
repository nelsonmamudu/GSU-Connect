-- Chapter 13, third part: what a lecturer keeps after the class.
--
-- 386 the list of past sessions, 395 one course's report, and the one write
-- here — the warning that goes to the students who did not come. Everything
-- else reads records that 20261335/36 already write, and every read is limited
-- to the people who manage that class (phase1_private.checkin_manages).
--
-- Rollback: supabase/rollbacks/20261337_class_checkin_reports_down.sql

-- ---------------------------------------------------------------------------
-- 1. The log learns one more action.
-- ---------------------------------------------------------------------------

alter table public.class_checkin_events
  drop constraint if exists class_checkin_events_action_check,
  add constraint class_checkin_events_action_check check (
    action in (
      'opened', 'closed', 'amended', 'flagged', 'duplicate_device',
      'accepted', 'refused', 'added', 'assignment', 'warned'
    )
  );

-- ---------------------------------------------------------------------------
-- 2. The class row needs the course title (384: "CSC 301 / Operating Systems").
--
-- 20261336's version returns the code, the venue and the time but not the
-- title it already had its hands on, so it is replaced here with one extra
-- field and nothing else changed.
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
        -- The timetable title with the code taken off the front: the row shows
        -- the code as its title, so repeating it would read twice.
        'course_title', coalesce(
          nullif(
            btrim(regexp_replace(coalesce(e.title, ''), '^\s*' || upper(btrim(c.course_code)) || '\s*[·:\-–—]*\s*', '', 'i')),
            ''
          ),
          ''
        ),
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
    left join lateral (
      select e.start_time, e.end_time, e.venue, e.title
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
-- 3. 386: the sessions this lecturer can report on, newest first.
-- ---------------------------------------------------------------------------

create or replace function public.list_my_checkin_reports(p_limit integer default 40)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_profile record;
  v_limit integer := greatest(1, least(coalesce(p_limit, 40), 200));
  v_rows jsonb;
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  perform phase1_private.require_feature('class_checkin');

  select id, status, role, department into v_profile from public.profiles where id = v_uid;
  if not found or v_profile.status <> 'approved' then
    raise exception 'Approved account required' using errcode = '42501';
  end if;

  if v_profile.role not in ('lecturer', 'dept_admin', 'faculty_admin', 'founder') then
    raise exception 'Only the lecturer or an admin can read attendance reports' using errcode = '42501';
  end if;

  -- A class that has not started has nothing to report, and the scope is the
  -- same one the session gate uses: their own, the course they are assigned,
  -- their department (HOD) or everything (faculty admin, founder).
  select coalesce(jsonb_agg(row_obj order by sort_at desc), '[]'::jsonb)
  into v_rows
  from (
    select
      s.starts_at as sort_at,
      jsonb_build_object(
        'session_id', s.id,
        'session_date', s.session_date,
        'starts_at', s.starts_at,
        'course_code', s.course_code,
        'course_title', s.course_title,
        'venue', s.venue,
        'level', coalesce(s.level, ''),
        'status', s.status,
        'present', (
          select count(*) from public.class_checkin_records r
          where r.session_id = s.id and r.status = 'present'
        ),
        'late', (
          select count(*) from public.class_checkin_records r
          where r.session_id = s.id and r.status = 'late'
        ),
        'absent', (
          select count(*)
          from public.profiles p
          where p.status = 'approved'
            and p.role in ('student', 'class_rep')
            and lower(btrim(coalesce(p.department, ''))) = lower(btrim(s.department))
            and (
              nullif(btrim(coalesce(s.level, '')), '') is null
              or lower(btrim(coalesce(p.level, ''))) = lower(btrim(s.level))
            )
            and not exists (
              select 1 from public.class_checkin_records r
              where r.session_id = s.id and r.student_id = p.id
            )
        ),
        'expected', phase1_private.class_checkin_expected(s.department, s.level)
      ) as row_obj
    from public.class_checkin_sessions s
    where s.starts_at <= now()
      and (
        s.created_by = v_uid
        or v_profile.role in ('faculty_admin', 'founder')
        or (
          v_profile.role = 'dept_admin'
          and lower(btrim(s.department)) = lower(btrim(coalesce(v_profile.department, '')))
        )
        or (
          v_profile.role = 'lecturer'
          and exists (
            select 1 from public.course_lecturers c
            where c.lecturer_id = v_uid
              and lower(btrim(c.department)) = lower(btrim(s.department))
              and upper(btrim(c.course_code)) = upper(btrim(s.course_code))
              and (
                btrim(c.level) = ''
                or lower(btrim(c.level)) = lower(btrim(coalesce(s.level, '')))
              )
          )
        )
      )
    order by s.starts_at desc
    limit v_limit
  ) rows;

  return v_rows;
end;
$$;

comment on function public.list_my_checkin_reports(integer) is
  '386: past sessions with present / late / absent counts, for the lecturer of that course, an HOD, a faculty admin or the founder.';

-- ---------------------------------------------------------------------------
-- 4. 395: one course, every session it has had, and who is under 75%.
-- ---------------------------------------------------------------------------

create or replace function phase1_private.checkin_course_sessions(
  p_department text,
  p_course_code text,
  p_level text
)
returns setof public.class_checkin_sessions
language sql
stable
security definer
set search_path = ''
as $$
  -- Every session of that course in that department, at that level when the
  -- starting session names one, that has already begun. The 395 report and its
  -- student counts are both built from this one set.
  select s.*
  from public.class_checkin_sessions s
  where lower(btrim(s.department)) = lower(btrim(coalesce(p_department, '')))
    and upper(btrim(s.course_code)) = upper(btrim(coalesce(p_course_code, '')))
    and (
      nullif(btrim(coalesce(p_level, '')), '') is null
      or lower(btrim(coalesce(s.level, ''))) = lower(btrim(p_level))
    )
    and s.starts_at <= now()
$$;

create or replace function public.course_attendance_report(p_session_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_profile record;
  v_session public.class_checkin_sessions;
  v_sessions jsonb;
  v_attention jsonb;
  v_count integer;
  v_average integer;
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
    raise exception 'Not permitted to read this report' using errcode = '42501';
  end if;

  select coalesce(jsonb_agg(row_obj order by sort_at), '[]'::jsonb)
  into v_sessions
  from (
    select
      c.starts_at as sort_at,
      jsonb_build_object(
        'session_id', c.id,
        'session_date', c.session_date,
        'starts_at', c.starts_at,
        'present', (
          select count(*) from public.class_checkin_records r
          where r.session_id = c.id and r.status = 'present'
        ),
        'late', (
          select count(*) from public.class_checkin_records r
          where r.session_id = c.id and r.status = 'late'
        ),
        'absent', (
          select count(*)
          from public.profiles s2
          where s2.status = 'approved'
            and s2.role in ('student', 'class_rep')
            and lower(btrim(coalesce(s2.department, ''))) = lower(btrim(c.department))
            and (
              nullif(btrim(coalesce(c.level, '')), '') is null
              or lower(btrim(coalesce(s2.level, ''))) = lower(btrim(c.level))
            )
            and not exists (
              select 1 from public.class_checkin_records r
              where r.session_id = c.id and r.student_id = s2.id
            )
        ),
        'expected', phase1_private.class_checkin_expected(c.department, c.level),
        'percentage', round(
          100.0 * (
            select count(*) from public.class_checkin_records r
            where r.session_id = c.id
          ) / greatest(phase1_private.class_checkin_expected(c.department, c.level), 1)
        )::integer
      ) as row_obj
    from phase1_private.checkin_course_sessions(
      v_session.department, v_session.course_code, v_session.level
    ) c
  ) rows;

  v_count := coalesce(jsonb_array_length(v_sessions), 0);

  select case when v_count = 0 then 0
              else round(avg((item ->> 'percentage')::numeric))::integer end
  into v_average
  from jsonb_array_elements(v_sessions) item;

  -- A student is under watch when they came to fewer than three in four of the
  -- sessions that have happened. The row shows what it counted: attended of
  -- total, and the percentage.
  select coalesce(jsonb_agg(row_obj order by pct asc, sort_name asc), '[]'::jsonb)
  into v_attention
  from (
    select
      score.pct,
      coalesce(st.full_name, 'GSU Member') as sort_name,
      jsonb_build_object(
        'student_id', st.id,
        'full_name', coalesce(st.full_name, 'GSU Member'),
        'id_number', coalesce(nullif(btrim(coalesce(st.matric_no, '')), ''), ''),
        'level', coalesce(st.level, ''),
        'attended', st.attended,
        'total', v_count,
        'percentage', score.pct
      ) as row_obj
    from (
      select
        p.id,
        p.full_name,
        p.matric_no,
        p.level,
        (
          select count(*)
          from phase1_private.checkin_course_sessions(
            v_session.department, v_session.course_code, v_session.level
          ) c
          join public.class_checkin_records r on r.session_id = c.id and r.student_id = p.id
        ) as attended
      from public.profiles p
      where p.status = 'approved'
        and p.role in ('student', 'class_rep')
        and lower(btrim(coalesce(p.department, ''))) = lower(btrim(v_session.department))
        and (
          nullif(btrim(coalesce(v_session.level, '')), '') is null
          or lower(btrim(coalesce(p.level, ''))) = lower(btrim(v_session.level))
        )
    ) st
    cross join lateral (
      select round(100.0 * st.attended / greatest(v_count, 1))::integer as pct
    ) score
    where score.pct < 75
    limit 50
  ) attention;

  return jsonb_build_object(
    'course_code', v_session.course_code,
    'course_title', v_session.course_title,
    'department', v_session.department,
    'level', coalesce(v_session.level, ''),
    'session_count', v_count,
    'average_percentage', v_average,
    'sessions', v_sessions,
    'needs_attention', v_attention
  );
end;
$$;

comment on function public.course_attendance_report(uuid) is
  '395: every session of that course with its counts, the average, and the students under 75 percent.';

-- ---------------------------------------------------------------------------
-- 5. The warning: to the students who were not there, only when tapped.
-- ---------------------------------------------------------------------------

create or replace function public.notify_class_checkin_absentees(p_session_id uuid, p_message text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_profile record;
  v_session public.class_checkin_sessions;
  v_message text := btrim(coalesce(p_message, ''));
  v_sent integer := 0;
  v_student record;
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
    raise exception 'Not permitted to warn this class' using errcode = '42501';
  end if;

  if char_length(v_message) < 3 or char_length(v_message) > 280 then
    raise exception 'Write a short message for the students who missed it' using errcode = '22023';
  end if;

  -- The same people the absent tab shows: approved students and class reps of
  -- that department and level with no record on this session.
  for v_student in
    select p.id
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
  loop
    perform public.notify_user(
      v_student.id,
      'system',
      'Missed ' || v_session.course_code,
      v_message,
      '?attendance',
      v_session.id
    );
    v_sent := v_sent + 1;
  end loop;

  insert into public.class_checkin_events (session_id, record_id, actor_id, actor_role, action, detail)
  values (
    v_session.id, null, v_uid, v_profile.role, 'warned',
    jsonb_build_object('students', v_sent, 'message', left(v_message, 280))
  );

  return jsonb_build_object('session_id', v_session.id, 'sent', v_sent);
end;
$$;

comment on function public.notify_class_checkin_absentees(uuid, text) is
  '386: sends the lecturer''s short message to the students with no record on that session. Never called without a tap, and logged as warned.';

-- ---------------------------------------------------------------------------
-- 6. Grants: the three reads/writes, authenticated only.
-- ---------------------------------------------------------------------------

revoke all on function public.list_my_checkin_reports(integer) from public, anon;
revoke all on function public.course_attendance_report(uuid) from public, anon;
revoke all on function public.notify_class_checkin_absentees(uuid, text) from public, anon;

revoke all on function phase1_private.checkin_course_sessions(text, text, text) from public, anon, authenticated;

grant execute on function public.list_my_checkin_reports(integer) to authenticated;
grant execute on function public.course_attendance_report(uuid) to authenticated;
grant execute on function public.notify_class_checkin_absentees(uuid, text) to authenticated;
