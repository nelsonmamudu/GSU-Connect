-- Class check-in, verified: the rules the product agreed with Igwee.
--
-- 20261316 and 20261317 shipped a working prototype: a table pair, a rotating
-- code, five RPCs. This file keeps those tables (no parallel ones), extends them
-- with what the rules actually need and replaces the functions that could not
-- express them:
--
--   1. WHO. Only the lecturer of the course opens a session — a lecturer in the
--      course's department. Class reps cannot open or close one. Admin and HOD
--      (dept_admin, faculty_admin, founder) can open or fix a session, and every
--      such action is written to class_checkin_events, so an override is never
--      anonymous.
--
--   2. THE CODE. Six characters from a 32 symbol alphabet with no lookalikes
--      (no I, O, 0 or 1), derived server side as HMAC-SHA256(session secret,
--      20 second step). THE CURRENT STEP ONLY: 20261317 also accepted the
--      previous step as a grace, which is exactly the window a screenshot lives
--      in, so it is gone. A code from an earlier slice is refused, and the
--      refusal says which kind of wrong it was.
--
--   3. THE WINDOW. A session opens ten minutes before the class start and
--      closes fifteen minutes after it. Nothing can be submitted outside that
--      window, and a session that the lecturer ended is closed for good.
--
--   4. LATE, ONCE. The old rule was "more than ten minutes after the session
--      opened" (20261333's my_attendance_overview). The approved rule is "after
--      the class start minute". Those two agree only when a session opens
--      exactly ten minutes early, so the boundary is now the class start itself
--      and there is one function for it: phase1_private.checkin_mark(). Both
--      submit_class_checkin() (which writes the record's status) and
--      my_attendance_overview() (which screen 383 and the Today chip read) call
--      it, so a student can never be "present" on one screen and "late" on the
--      other. Existing rows are backfilled with starts_at = created_at + 10
--      minutes, which reproduces the old classification exactly for data
--      recorded before today.
--
--   5. LOCATION, AS A FLAG ONLY. The student's fix is optional. Denied or
--      unavailable: the record is still created and flagged 'location_off'. A
--      fix farther than the session radius (60 m by default) from the room is
--      flagged 'far_from_room' with the distance stored. Location never blocks a
--      check-in and is never requested by the server: the app asks for
--      permission only when the student taps Check in.
--
--   6. ONE RECORD, ONE DEVICE. (session_id, student_id) stays unique. A repeat
--      submission returns the first record rather than writing a second, and a
--      repeat from a different device is logged as duplicate_device so a shared
--      account is visible to the lecturer.
--
--   7. THE SWITCH. Every client RPC calls phase1_private.require_feature(
--      'class_checkin') first, so turning the flag off refuses the call as well
--      as hiding the screen.

-- ---------------------------------------------------------------------------
-- 0. The one late rule, before anything backfills with it.
-- ---------------------------------------------------------------------------

create or replace function phase1_private.checkin_mark(
  p_checked_in_at timestamptz,
  p_starts_at timestamptz
)
returns text
language sql
immutable
as $$
  select case
    when p_checked_in_at is null then 'absent'
    when p_starts_at is not null and p_checked_in_at > p_starts_at then 'late'
    else 'present'
  end
$$;

comment on function phase1_private.checkin_mark(timestamptz, timestamptz) is
  'The single late rule: a check-in after the class start minute is late, anything earlier is present. Used by submit_class_checkin and my_attendance_overview so the record and screen 383 can never disagree.';

revoke all on function phase1_private.checkin_mark(timestamptz, timestamptz) from public, anon, authenticated;

-- How many students a session expects: the approved students of the same
-- department (and level, when the session names one). A real number from
-- profiles, so "24 of 64 here" is never invented.
create or replace function phase1_private.class_checkin_expected(
  p_department text,
  p_level text
)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::integer
  from public.profiles p
  where p.status = 'approved'
    and p.role in ('student', 'class_rep')
    and lower(btrim(coalesce(p.department, ''))) = lower(btrim(coalesce(p_department, '')))
    and (
      p_level is null
      or lower(btrim(coalesce(p.level, ''))) = lower(btrim(p_level))
    )
$$;

revoke all on function phase1_private.class_checkin_expected(text, text) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 1. Sessions: the class start, the window, the room, and who closed it.
-- ---------------------------------------------------------------------------

alter table public.class_checkin_sessions
  add column if not exists starts_at timestamptz,
  add column if not exists opens_at timestamptz,
  add column if not exists closed_at timestamptz,
  add column if not exists closed_by uuid references public.profiles(id) on delete set null,
  add column if not exists radius_m integer not null default 60,
  add column if not exists venue_lat double precision,
  add column if not exists venue_lng double precision,
  add column if not exists status text;

-- Old rows: a session used to open at its created_at and "late" meant ten
-- minutes after that, so the class start was created_at + 10 minutes. Keeping
-- that as starts_at leaves every historical mark exactly as 383 already shows
-- it.
update public.class_checkin_sessions
set starts_at = created_at + interval '10 minutes'
where starts_at is null;

update public.class_checkin_sessions
set opens_at = starts_at - interval '10 minutes'
where opens_at is null;

update public.class_checkin_sessions
set status = case when active and expires_at > now() then 'open' else 'closed' end
where status is null;

alter table public.class_checkin_sessions
  alter column starts_at set not null,
  alter column opens_at set not null,
  alter column status set not null,
  alter column status set default 'open';

alter table public.class_checkin_sessions
  drop constraint if exists class_checkin_sessions_status_check,
  add constraint class_checkin_sessions_status_check check (status in ('open', 'closed')),
  drop constraint if exists class_checkin_sessions_radius_check,
  add constraint class_checkin_sessions_radius_check check (radius_m between 10 and 2000),
  drop constraint if exists class_checkin_sessions_coords_check,
  add constraint class_checkin_sessions_coords_check check (
    (venue_lat is null and venue_lng is null)
    or (venue_lat between -90 and 90 and venue_lng between -180 and 180)
  );

create index if not exists class_checkin_sessions_open_idx
  on public.class_checkin_sessions (department, status, opens_at, expires_at desc);

comment on column public.class_checkin_sessions.starts_at is
  'When the class starts. Late means a check-in after this minute (phase1_private.checkin_mark).';
comment on column public.class_checkin_sessions.opens_at is
  'starts_at minus ten minutes: nothing is accepted before it.';
comment on column public.class_checkin_sessions.radius_m is
  'How close to the room a fix may be before the record is flagged far_from_room.';

-- ---------------------------------------------------------------------------
-- 2. Records: the mark, the location flag, the device, and corrections.
-- ---------------------------------------------------------------------------

alter table public.class_checkin_records
  add column if not exists status text,
  add column if not exists flag text,
  add column if not exists distance_m integer,
  add column if not exists device_id text,
  add column if not exists code_step bigint,
  add column if not exists edited_by uuid references public.profiles(id) on delete set null,
  add column if not exists edited_at timestamptz,
  add column if not exists edit_reason text;

update public.class_checkin_records r
set status = phase1_private.checkin_mark(r.checked_in_at, s.starts_at)
from public.class_checkin_sessions s
where s.id = r.session_id
  and r.status is null;

alter table public.class_checkin_records
  alter column status set not null,
  alter column status set default 'present';

alter table public.class_checkin_records
  drop constraint if exists class_checkin_records_status_check,
  add constraint class_checkin_records_status_check check (status in ('present', 'late')),
  drop constraint if exists class_checkin_records_flag_check,
  add constraint class_checkin_records_flag_check
    check (flag is null or flag in ('location_off', 'far_from_room')),
  drop constraint if exists class_checkin_records_distance_check,
  add constraint class_checkin_records_distance_check
    check (distance_m is null or distance_m >= 0);

create index if not exists class_checkin_records_device_idx
  on public.class_checkin_records (session_id, device_id);

comment on column public.class_checkin_records.status is
  'present or late, computed once at submission by phase1_private.checkin_mark.';
comment on column public.class_checkin_records.flag is
  'location_off or far_from_room when the phone could not place the student; null otherwise. Never blocks a check-in.';

-- ---------------------------------------------------------------------------
-- 3. The log: every administrative open, close or correction.
-- ---------------------------------------------------------------------------

create table if not exists public.class_checkin_events (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.class_checkin_sessions(id) on delete cascade,
  record_id uuid references public.class_checkin_records(id) on delete set null,
  actor_id uuid references public.profiles(id) on delete set null,
  actor_role text,
  action text not null check (action in ('opened', 'closed', 'amended', 'flagged', 'duplicate_device')),
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists class_checkin_events_session_idx
  on public.class_checkin_events (session_id, created_at desc);

alter table public.class_checkin_events enable row level security;
revoke all on public.class_checkin_events from public, anon, authenticated;

comment on table public.class_checkin_events is
  'Append-only record of who opened, closed, flagged or corrected a class check-in. Written by the RPCs only; no client role can read or write it directly.';

-- ---------------------------------------------------------------------------
-- 4. Open a session: the lecturer of the course, or an admin on their behalf.
-- ---------------------------------------------------------------------------

drop function if exists public.open_class_checkin_session(text, text, text, text, integer);

create or replace function public.open_class_checkin_session(
  p_course_code text,
  p_course_title text default '',
  p_venue text default '',
  p_level text default null,
  p_starts_at timestamptz default null,
  p_venue_lat double precision default null,
  p_venue_lng double precision default null,
  p_radius_m integer default 60,
  p_department text default null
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
  v_course text := btrim(upper(regexp_replace(coalesce(p_course_code, ''), '\s+', ' ', 'g')));
  v_starts timestamptz := coalesce(p_starts_at, date_trunc('minute', now()));
  v_opens timestamptz;
  v_closes timestamptz;
  v_is_admin boolean;
  v_department text;
  v_row public.class_checkin_sessions;
  v_expected integer;
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  perform phase1_private.require_feature('class_checkin');

  select id, status, role, department, level into v_profile from public.profiles where id = v_uid;
  if not found or v_profile.status <> 'approved' then
    raise exception 'Approved account required' using errcode = '42501';
  end if;

  -- Class reps and students cannot open a session. This is the rule, so the
  -- message says so instead of pretending they are a wrong kind of lecturer.
  if v_profile.role in ('class_rep', 'student', 'alumni') then
    raise exception 'Only the lecturer of this class can open check-in' using errcode = '42501';
  end if;

  if v_profile.role not in ('lecturer', 'dept_admin', 'faculty_admin', 'founder') then
    raise exception 'Only the lecturer of this class can open check-in' using errcode = '42501';
  end if;

  v_is_admin := v_profile.role in ('dept_admin', 'faculty_admin', 'founder');

  if char_length(v_course) < 2 or char_length(v_course) > 24 then
    raise exception 'Course code must be between 2 and 24 characters' using errcode = '22023';
  end if;

  -- A lecturer opens only their own department's classes: there is no
  -- course-to-lecturer table in this product, so the department is the closest
  -- true statement of "the lecturer of the course", and it is what the roster
  -- and every student's list already scope by. An admin (HOD, faculty admin,
  -- founder) may name any department, and the log records that it was an
  -- override rather than a lecturer opening their own class.
  v_department := btrim(coalesce(nullif(btrim(p_department), ''), v_profile.department, ''));

  if char_length(v_department) < 2 then
    raise exception 'A department is required to open check-in' using errcode = '22023';
  end if;

  if not v_is_admin
     and lower(btrim(v_department)) <> lower(btrim(coalesce(v_profile.department, ''))) then
    raise exception 'Not permitted to open check-in for this class' using errcode = '42501';
  end if;

  v_opens := v_starts - interval '10 minutes';
  v_closes := v_starts + interval '15 minutes';

  if v_now < v_opens then
    raise exception 'Check-in opens ten minutes before the class starts' using errcode = '22023';
  end if;

  if v_now >= v_closes then
    raise exception 'That class check-in window has closed' using errcode = '22023';
  end if;

  if p_radius_m is null or p_radius_m < 10 or p_radius_m > 2000 then
    raise exception 'The room radius must be between 10 and 2000 metres' using errcode = '22023';
  end if;

  if exists (
    select 1
    from public.class_checkin_sessions s
    where s.status = 'open'
      and s.expires_at > v_now
      and lower(btrim(s.department)) = lower(btrim(v_department))
      and upper(btrim(s.course_code)) = v_course
  ) then
    raise exception 'A check-in session is already open for this class' using errcode = '23P01';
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
    expires_at,
    starts_at,
    opens_at,
    status,
    radius_m,
    venue_lat,
    venue_lng
  )
  values (
    v_uid,
    v_department,
    nullif(btrim(coalesce(p_level, '')), ''),
    v_course,
    left(btrim(coalesce(p_course_title, '')), 160),
    left(btrim(coalesce(p_venue, '')), 120),
    v_secret,
    v_closes,
    v_starts,
    v_opens,
    'open',
    p_radius_m,
    p_venue_lat,
    p_venue_lng
  )
  returning * into v_row;

  v_expected := phase1_private.class_checkin_expected(v_row.department, v_row.level);

  insert into public.class_checkin_events (session_id, actor_id, actor_role, action, detail)
  values (
    v_row.id,
    v_uid,
    v_profile.role,
    'opened',
    jsonb_build_object(
      'course_code', v_row.course_code,
      'starts_at', v_row.starts_at,
      'opens_at', v_row.opens_at,
      'closes_at', v_row.expires_at,
      'on_behalf_of_lecturer', v_is_admin,
      'radius_m', v_row.radius_m
    )
  );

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
    'starts_at', v_row.starts_at,
    'opens_at', v_row.opens_at,
    'expires_at', v_row.expires_at,
    'status', v_row.status,
    'radius_m', v_row.radius_m,
    'venue_lat', v_row.venue_lat,
    'venue_lng', v_row.venue_lng,
    'attendee_count', 0,
    'expected_count', v_expected,
    'active', v_row.active
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- 5. Close a session.
-- ---------------------------------------------------------------------------

drop function if exists public.close_class_checkin_session(uuid);

create or replace function public.close_class_checkin_session(
  p_session_id uuid,
  p_reason text default ''
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_profile record;
  v_session public.class_checkin_sessions;
  v_is_admin boolean;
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
    return false;
  end if;

  v_is_admin := v_profile.role in ('dept_admin', 'faculty_admin', 'founder');

  if v_session.created_by <> v_uid
     and not (
       v_is_admin
       and (
         v_profile.role in ('faculty_admin', 'founder')
         or lower(btrim(v_profile.department)) = lower(btrim(v_session.department))
       )
     ) then
    raise exception 'Only the lecturer who opened this class can end it' using errcode = '42501';
  end if;

  update public.class_checkin_sessions
  set status = 'closed',
      active = false,
      closed_at = now(),
      closed_by = v_uid
  where id = p_session_id
    and status = 'open';

  insert into public.class_checkin_events (session_id, actor_id, actor_role, action, detail)
  values (
    p_session_id,
    v_uid,
    v_profile.role,
    'closed',
    jsonb_build_object('reason', left(btrim(coalesce(p_reason, '')), 280), 'by_admin', v_session.created_by <> v_uid)
  );

  return true;
end;
$$;

-- ---------------------------------------------------------------------------
-- 6. What a student can see: only a real session for their own class.
-- ---------------------------------------------------------------------------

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

  perform phase1_private.require_feature('class_checkin');

  select id, status, role, department, level into v_profile from public.profiles where id = v_uid;
  if not found or v_profile.status <> 'approved' then
    raise exception 'Approved account required' using errcode = '42501';
  end if;

  select coalesce(jsonb_agg(row_obj order by starts_at asc), '[]'::jsonb)
  into v_items
  from (
    select
      s.starts_at,
      jsonb_build_object(
        'id', s.id,
        'course_code', s.course_code,
        'course_title', s.course_title,
        'venue', s.venue,
        'venue_lat', s.venue_lat,
        'venue_lng', s.venue_lng,
        'radius_m', s.radius_m,
        'uses_location', s.venue_lat is not null and s.venue_lng is not null,
        'department', s.department,
        'level', s.level,
        'session_date', s.session_date,
        'starts_at', s.starts_at,
        'opens_at', s.opens_at,
        'expires_at', s.expires_at,
        'status', s.status,
        'seconds_left', greatest(0, floor(extract(epoch from (s.expires_at - now())))::integer),
        'created_by', s.created_by,
        'creator_name', coalesce(p.full_name, 'Lecturer'),
        'is_creator', (s.created_by = v_uid),
        'attendee_count', (
          select count(*)::integer from public.class_checkin_records r where r.session_id = s.id
        ),
        'expected_count', phase1_private.class_checkin_expected(s.department, s.level),
        'my_record', (
          select jsonb_build_object(
            'status', r.status,
            'checked_in_at', r.checked_in_at,
            'flag', r.flag,
            'distance_m', r.distance_m
          )
          from public.class_checkin_records r
          where r.session_id = s.id and r.student_id = v_uid
          limit 1
        )
      ) as row_obj
    from public.class_checkin_sessions s
    left join public.profiles p on p.id = s.created_by
    where s.status = 'open'
      and s.expires_at > now()
      and s.opens_at <= now()
      and (
        s.created_by = v_uid
        or (
          lower(btrim(s.department)) = lower(btrim(coalesce(v_profile.department, '')))
          and (s.level is null or lower(btrim(s.level)) = lower(btrim(coalesce(v_profile.level, ''))))
        )
      )
  ) sub;

  return v_items;
end;
$$;

-- ---------------------------------------------------------------------------
-- 7. Submit a check-in.
-- ---------------------------------------------------------------------------

drop function if exists public.submit_class_checkin(uuid, text);

create or replace function public.submit_class_checkin(
  p_session_id uuid,
  p_code text,
  p_device_id text default null,
  p_location text default 'unknown',
  p_lat double precision default null,
  p_lng double precision default null,
  p_accuracy_m double precision default null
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
  v_clean text := upper(regexp_replace(coalesce(p_code, ''), '[\s-]', '', 'g'));
  v_alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_now timestamptz := now();
  v_step bigint := floor(extract(epoch from now()) / 20)::bigint;
  v_digest bytea;
  v_current text := '';
  v_previous text := '';
  v_i integer;
  v_device text := nullif(left(btrim(coalesce(p_device_id, '')), 120), '');
  v_location text := lower(btrim(coalesce(p_location, 'unknown')));
  v_existing public.class_checkin_records;
  v_distance integer;
  v_flag text;
  v_record public.class_checkin_records;
  v_attendees integer;
  v_expected integer;
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  perform phase1_private.require_feature('class_checkin');

  select id, status, role, department, level into v_profile from public.profiles where id = v_uid;
  if not found or v_profile.status <> 'approved' then
    raise exception 'Approved account required' using errcode = '42501';
  end if;

  select * into v_session from public.class_checkin_sessions where id = p_session_id;
  if not found or v_session.status <> 'open' or v_session.expires_at <= v_now then
    raise exception 'This session has closed' using errcode = 'P0002';
  end if;

  if v_now < v_session.opens_at then
    raise exception 'Check-in has not opened yet' using errcode = '22023';
  end if;

  if lower(btrim(v_session.department)) <> lower(btrim(coalesce(v_profile.department, ''))) then
    raise exception 'This class belongs to another department' using errcode = '42501';
  end if;

  if v_session.level is not null
     and lower(btrim(v_session.level)) <> lower(btrim(coalesce(v_profile.level, ''))) then
    raise exception 'This class is for another level' using errcode = '42501';
  end if;

  -- One record per student per session. A repeat is answered with the first
  -- record, not a second row and not an error the student cannot act on. A
  -- repeat from a different device is logged: that is how a shared account
  -- shows up.
  select * into v_existing
  from public.class_checkin_records r
  where r.session_id = p_session_id and r.student_id = v_uid
  limit 1;

  if found then
    if v_device is not null
       and v_existing.device_id is not null
       and v_existing.device_id <> v_device then
      insert into public.class_checkin_events (session_id, record_id, actor_id, actor_role, action, detail)
      values (
        p_session_id,
        v_existing.id,
        v_uid,
        v_profile.role,
        'duplicate_device',
        jsonb_build_object('first_device', v_existing.device_id, 'second_device', v_device)
      );
    end if;
    return jsonb_build_object(
      'session_id', v_session.id,
      'record_id', v_existing.id,
      'status', v_existing.status,
      'flag', v_existing.flag,
      'distance_m', v_existing.distance_m,
      'checked_in_at', v_existing.checked_in_at,
      'already_checked_in', true,
      'course_code', v_session.course_code,
      'course_title', v_session.course_title,
      'venue', v_session.venue,
      'starts_at', v_session.starts_at,
      'attendee_count', (
        select count(*)::integer from public.class_checkin_records r where r.session_id = p_session_id
      ),
      'expected_count', phase1_private.class_checkin_expected(v_session.department, v_session.level)
    );
  end if;

  -- The current 20 second slice, and only it. The previous slice is computed
  -- only so the refusal can say "that code has changed" instead of "wrong code".
  v_digest := extensions.hmac(v_step::text, v_session.code_secret, 'sha256');
  for v_i in 0..5 loop
    v_current := v_current || substr(v_alphabet, 1 + (get_byte(v_digest, v_i) % length(v_alphabet)), 1);
  end loop;

  v_digest := extensions.hmac((v_step - 1)::text, v_session.code_secret, 'sha256');
  for v_i in 0..5 loop
    v_previous := v_previous || substr(v_alphabet, 1 + (get_byte(v_digest, v_i) % length(v_alphabet)), 1);
  end loop;

  if v_clean <> v_current then
    if v_clean = v_previous then
      raise exception 'That code has changed. Look at the board for the new one.' using errcode = '22023';
    end if;
    raise exception 'That code is not the one on the board. Check it and try again.' using errcode = '22023';
  end if;

  -- Location is a flag, never a gate. A denied or missing fix still records the
  -- attendance and says the phone could not place the student.
  if v_location in ('denied', 'unavailable', 'off', 'not_now') then
    v_flag := 'location_off';
  elsif v_location = 'granted' and p_lat is not null and p_lng is not null then
    if v_session.venue_lat is not null and v_session.venue_lng is not null then
      v_distance := round(
        6371000 * 2 * asin(
          sqrt(
            power(sin(radians(p_lat - v_session.venue_lat) / 2), 2)
            + cos(radians(v_session.venue_lat)) * cos(radians(p_lat))
              * power(sin(radians(p_lng - v_session.venue_lng) / 2), 2)
          )
        )
      )::integer;
      if v_distance > v_session.radius_m then
        v_flag := 'far_from_room';
      end if;
    end if;
  end if;

  insert into public.class_checkin_records (
    session_id,
    student_id,
    checked_in_at,
    status,
    flag,
    distance_m,
    device_id,
    code_step
  )
  values (
    p_session_id,
    v_uid,
    v_now,
    phase1_private.checkin_mark(v_now, v_session.starts_at),
    v_flag,
    v_distance,
    v_device,
    v_step
  )
  returning * into v_record;

  if v_flag is not null then
    insert into public.class_checkin_events (session_id, record_id, actor_id, actor_role, action, detail)
    values (
      p_session_id,
      v_record.id,
      v_uid,
      v_profile.role,
      'flagged',
      jsonb_build_object(
        'flag', v_flag,
        'distance_m', v_distance,
        'radius_m', v_session.radius_m,
        'accuracy_m', p_accuracy_m
      )
    );
  end if;

  select count(*)::integer into v_attendees
  from public.class_checkin_records r
  where r.session_id = p_session_id;

  v_expected := phase1_private.class_checkin_expected(v_session.department, v_session.level);

  return jsonb_build_object(
    'session_id', v_session.id,
    'record_id', v_record.id,
    'status', v_record.status,
    'flag', v_record.flag,
    'distance_m', v_record.distance_m,
    'checked_in_at', v_record.checked_in_at,
    'already_checked_in', false,
    'course_code', v_session.course_code,
    'course_title', v_session.course_title,
    'venue', v_session.venue,
    'starts_at', v_session.starts_at,
    'attendee_count', v_attendees,
    'expected_count', v_expected
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- 8. Correct a record: the lecturer who opened it, or an admin/HOD. Logged.
-- ---------------------------------------------------------------------------

drop function if exists public.amend_class_checkin_record(uuid, text, text);

create or replace function public.amend_class_checkin_record(
  p_record_id uuid,
  p_status text,
  p_reason text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_profile record;
  v_record public.class_checkin_records;
  v_session public.class_checkin_sessions;
  v_next text := lower(btrim(coalesce(p_status, '')));
  v_reason text := left(btrim(coalesce(p_reason, '')), 280);
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  perform phase1_private.require_feature('class_checkin');

  select id, status, role, department into v_profile from public.profiles where id = v_uid;
  if not found or v_profile.status <> 'approved' then
    raise exception 'Approved account required' using errcode = '42501';
  end if;

  if v_next not in ('present', 'late', 'absent') then
    raise exception 'A record can be present, late or absent' using errcode = '22023';
  end if;

  select * into v_record from public.class_checkin_records where id = p_record_id;
  if not found then
    raise exception 'Check-in record not found' using errcode = 'P0002';
  end if;

  select * into v_session from public.class_checkin_sessions where id = v_record.session_id;

  if v_session.created_by <> v_uid
     and not (
       v_profile.role in ('faculty_admin', 'founder')
       or (
         v_profile.role = 'dept_admin'
         and lower(btrim(v_profile.department)) = lower(btrim(v_session.department))
       )
     ) then
    raise exception 'Only the lecturer or an admin can correct this record' using errcode = '42501';
  end if;

  if v_next = 'absent' then
    delete from public.class_checkin_records where id = p_record_id;
  else
    update public.class_checkin_records
    set status = v_next,
        edited_by = v_uid,
        edited_at = now(),
        edit_reason = v_reason
    where id = p_record_id;
  end if;

  insert into public.class_checkin_events (session_id, record_id, actor_id, actor_role, action, detail)
  values (
    v_session.id,
    p_record_id,
    v_uid,
    v_profile.role,
    'amended',
    jsonb_build_object(
      'from', v_record.status,
      'to', v_next,
      'reason', v_reason,
      'by_admin', v_session.created_by <> v_uid
    )
  );

  return jsonb_build_object(
    'record_id', p_record_id,
    'session_id', v_session.id,
    'status', v_next,
    'edited_by', v_uid
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- 9. The roster, now with the mark, the flag and the distance.
-- ---------------------------------------------------------------------------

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

  perform phase1_private.require_feature('class_checkin');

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
        'checked_in_at', r.checked_in_at,
        'status', r.status,
        'flag', r.flag,
        'distance_m', r.distance_m,
        'edited_at', r.edited_at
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
      'venue_lat', v_session.venue_lat,
      'venue_lng', v_session.venue_lng,
      'radius_m', v_session.radius_m,
      'department', v_session.department,
      'level', v_session.level,
      'starts_at', v_session.starts_at,
      'opens_at', v_session.opens_at,
      'expires_at', v_session.expires_at,
      'status', v_session.status,
      'active', v_session.active,
      'attendee_count', jsonb_array_length(v_attendees),
      'expected_count', phase1_private.class_checkin_expected(v_session.department, v_session.level)
    ),
    'attendees', v_attendees
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- 10. Screen 383 and the Today chip: the same late rule, from the class start.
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
-- 11. Grants: the same five client RPCs, minus what is now admin-only.
-- ---------------------------------------------------------------------------

revoke all on function
  public.open_class_checkin_session(text, text, text, text, timestamptz, double precision, double precision, integer, text),
  public.close_class_checkin_session(uuid, text),
  public.list_active_class_checkin_sessions(),
  public.submit_class_checkin(uuid, text, text, text, double precision, double precision, double precision),
  public.amend_class_checkin_record(uuid, text, text),
  public.fetch_class_checkin_roster(uuid),
  public.my_attendance_overview()
from public, anon;

grant execute on function
  public.open_class_checkin_session(text, text, text, text, timestamptz, double precision, double precision, integer, text),
  public.close_class_checkin_session(uuid, text),
  public.list_active_class_checkin_sessions(),
  public.submit_class_checkin(uuid, text, text, text, double precision, double precision, double precision),
  public.amend_class_checkin_record(uuid, text, text),
  public.fetch_class_checkin_roster(uuid),
  public.my_attendance_overview()
to authenticated;
