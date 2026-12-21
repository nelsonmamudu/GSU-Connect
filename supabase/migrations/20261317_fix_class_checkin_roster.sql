-- Fix the class check-in roster identity number and rotate the check-in code.
--
-- Bug 1: 20261316 read an id_number column from public.profiles. It does not
-- exist, so fetch_class_checkin_roster failed at runtime. The real columns
-- are matric_no (students) and staff_id (staff). This file replaces the
-- roster function with the same signature and the same JSON shape, filling
-- id_number from matric_no, or staff_id when matric_no is empty.
-- Every other profiles column read by 20261316 was checked against the real
-- table: id, status, role, department, level and full_name all exist.
--
-- Bug 2: 20261316 stored one fixed 6 character code for the whole session.
-- Now the server stores a random secret per session and derives a 6 character
-- code from HMAC-SHA256(secret, 20 second time step). submit_class_checkin
-- accepts the current step and the step just before it (grace for a code read
-- just before the turn), reports the step before that as just expired, and
-- rejects every other code, including future steps. The alphabet has no
-- lookalike characters (no I, O, 0 or 1) and its length, 32, divides 256, so
-- mapping digest bytes with modulo 32 does not bias the code.
--
-- pgcrypto is already enabled on this project in the extensions schema:
-- extensions.hmac and extensions.gen_random_bytes are used by earlier
-- migrations (for example 20261214). No extension is created here.
--
-- The roster and open responses keep the existing keys. They also return
-- code_step, code_step_seconds, code_window_ends_at and server_now_ms so the
-- lecturer device can show the current code and countdown locally.
-- code_secret is returned by open_class_checkin_session to the account that
-- opened the session, and by fetch_class_checkin_roster only when the caller
-- is the session creator. list_active_class_checkin_sessions is unchanged and
-- still returns no code and no secret, so a student device receives nothing
-- it can use to derive a future code. It only submits a typed code.
--
-- Staging already has 20261315 and 20261316 applied. Production has neither,
-- so production applies 20261315, 20261316 and then this file in that order.
-- Do not edit 20261316 in place.

alter table public.class_checkin_sessions
  drop constraint if exists class_checkin_sessions_code_secret_check;

-- Sessions opened before this migration hold the old fixed code. Replace
-- those short values with a real secret so no session keeps the old code.
update public.class_checkin_sessions
set code_secret = encode(extensions.gen_random_bytes(32), 'hex')
where char_length(code_secret) < 32;

alter table public.class_checkin_sessions
  add constraint class_checkin_sessions_code_secret_check
  check (char_length(code_secret) between 32 and 64);

comment on column public.class_checkin_sessions.code_secret is
  'Per-session secret used server side to derive the rotating 6 character check-in code. Never returned to students.';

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
  v_secret text := encode(extensions.gen_random_bytes(32), 'hex');
  v_alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_now timestamptz := now();
  v_step bigint := floor(extract(epoch from now()) / 20)::bigint;
  v_digest bytea;
  v_code text := '';
  v_i integer;
  v_minutes integer := greatest(15, least(coalesce(p_duration_minutes, 60), 240));
  v_clean_course text := btrim(upper(regexp_replace(coalesce(p_course_code, ''), '\s+', ' ', 'g')));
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

  if char_length(v_clean_course) < 2 or char_length(v_clean_course) > 24 then
    raise exception 'Course code must be between 2 and 24 characters' using errcode = '22023';
  end if;

  v_digest := extensions.hmac(v_step::text, v_secret, 'sha256');
  for v_i in 0..5 loop
    v_code := v_code || substr(v_alphabet, 1 + (get_byte(v_digest, v_i) % length(v_alphabet)), 1);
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
    v_clean_course,
    left(btrim(coalesce(p_course_title, '')), 160),
    left(btrim(coalesce(p_venue, '')), 120),
    v_secret,
    v_now + make_interval(mins => v_minutes)
  )
  returning * into v_row;

  return jsonb_build_object(
    'id', v_row.id,
    'code', v_code,
    'code_secret', v_secret,
    'code_step', v_step,
    'code_step_seconds', 20,
    'code_window_ends_at', to_timestamp(((v_step + 1) * 20)::double precision),
    'server_now_ms', (extract(epoch from v_now) * 1000)::bigint,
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
  v_clean text := upper(regexp_replace(coalesce(p_code, ''), '[\s-]', '', 'g'));
  v_record public.class_checkin_records;
  v_alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_step bigint := floor(extract(epoch from now()) / 20)::bigint;
  v_digest bytea;
  v_candidate text;
  v_current text := '';
  v_previous text := '';
  v_expired text := '';
  v_offset integer;
  v_i integer;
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

  for v_offset in 0..2 loop
    v_digest := extensions.hmac((v_step - v_offset)::text, v_session.code_secret, 'sha256');
    v_candidate := '';
    for v_i in 0..5 loop
      v_candidate := v_candidate || substr(v_alphabet, 1 + (get_byte(v_digest, v_i) % length(v_alphabet)), 1);
    end loop;
    if v_offset = 0 then
      v_current := v_candidate;
    elsif v_offset = 1 then
      v_previous := v_candidate;
    else
      v_expired := v_candidate;
    end if;
  end loop;

  if v_clean <> v_current and v_clean <> v_previous then
    if v_clean = v_expired then
      raise exception 'That code has just expired. Enter the new code shown on screen.' using errcode = '22023';
    end if;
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
  v_alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_now timestamptz := now();
  v_step bigint := floor(extract(epoch from v_now) / 20)::bigint;
  v_digest bytea;
  v_current_code text := '';
  v_i integer;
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

  v_digest := extensions.hmac(v_step::text, v_session.code_secret, 'sha256');
  for v_i in 0..5 loop
    v_current_code := v_current_code || substr(v_alphabet, 1 + (get_byte(v_digest, v_i) % length(v_alphabet)), 1);
  end loop;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'student_id', r.student_id,
        'full_name', coalesce(p.full_name, 'GSU Member'),
        'id_number', coalesce(
          nullif(btrim(coalesce(p.matric_no, '')), ''),
          nullif(btrim(coalesce(p.staff_id, '')), ''),
          ''
        ),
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
      'code', v_current_code,
      'code_secret', case when v_session.created_by = v_uid then v_session.code_secret end,
      'code_step', v_step,
      'code_step_seconds', 20,
      'code_window_ends_at', to_timestamp(((v_step + 1) * 20)::double precision),
      'server_now_ms', (extract(epoch from v_now) * 1000)::bigint,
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
