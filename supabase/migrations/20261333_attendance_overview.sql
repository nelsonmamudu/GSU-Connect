-- My attendance: one student's record, per course and per class.
--
-- Screen 383 ("My attendance") and the Today card's streak chip both read this
-- one function, so the percentage, the streak and the per-class marks can never
-- disagree with each other.
--
-- The rules, all derived from data the app already writes:
--
--   * A session belongs to a student when it was opened for their department
--     and (its level is null or matches theirs) — the same predicate
--     list_active_class_checkin_sessions uses to show a student a check-in.
--   * A session counts toward the total once it is over (expires_at <= now()),
--     or straight away if this student is already in it. An open session the
--     student has not joined is not a missed class yet.
--   * present / late / absent come from the check-in record. Late means the
--     student checked in more than ten minutes after the session opened; the
--     grace is a constant here, reported to the client so the screen can
--     explain it instead of hard-coding a second copy.
--   * percentage counts late as attended (the student was there), rounded to a
--     whole number. total_sessions is never zero for a row that exists.
--   * current_streak is the number of most recent sessions, walking backwards,
--     that the student checked in to — it stops at the first absent. Zero when
--     the last session was missed, which is what hides the Today chip.
--
-- security definer because class_checkin_records has RLS on and no policy: a
-- student reads their own rows and nothing else, through auth.uid() only.
-- No arguments: a caller cannot ask about anyone but themselves.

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
  v_late_grace_minutes constant integer := 10;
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
      case
        when candidate.checked_in_at is null then 'absent'
        when candidate.checked_in_at
             <= candidate.created_at + make_interval(mins => v_late_grace_minutes) then 'present'
        else 'late'
      end as status
    from candidate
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
          'checked_in_at', ranked.checked_in_at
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

  -- The same figures across every course, for the screen's summary card. The
  -- streak here is the longest run of the most recent session among all the
  -- student's classes: a streak is per class, so the overview reports the best
  -- current one rather than inventing a combined run.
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
    'late_grace_minutes', v_late_grace_minutes,
    'overall', v_overall,
    'courses', v_courses
  );
end;
$$;

comment on function public.my_attendance_overview() is
  'The signed-in student''s own attendance: per course percentage and current streak, and every class marked present, late or absent. Never accepts an account id.';

revoke all on function public.my_attendance_overview() from public, anon;

grant execute on function public.my_attendance_overview() to authenticated;
