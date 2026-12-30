-- Invite codes from class reps and admins for student sign-up (Phase 1 D3).
--
-- 1. public.invite_codes holds limited-use, crypto-random 8-character codes
--    (alphabet excludes 0/O/1/I). A class rep or admin creates a code for their
--    own department and level; the founder may set any.
-- 2. RLS: creators can read and revoke only their own codes. Insert is limited
--    to approved class_rep/dept_admin/faculty_admin/founder accounts scoped to
--    their own department and level (founder unrestricted). anon has no access.
-- 3. public.redeem_invite_code(text) checks the exact 8-character code, is not
--    revoked/expired/used up, increments uses atomically, and returns the
--    department, level and inviter name.
-- 4. handle_new_user redeems an invite_code from sign-up metadata through the
--    same rules, overrides client department/level with the code's values, and
--    records the redemption in phase1_private.invite_code_redemptions.

-- ------------------------------------------------------------------- table ---
create table if not exists public.invite_codes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique
    check (code ~ '^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{8}$'),
  created_by uuid not null references public.profiles(id) on delete cascade,
  department text not null check (char_length(btrim(department)) between 1 and 120),
  level text not null check (char_length(btrim(level)) between 1 and 40),
  role text not null default 'student' check (role = 'student'),
  max_uses integer not null default 1 check (max_uses > 0),
  uses integer not null default 0 check (uses >= 0),
  expires_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  school_id text not null default 'gsu'
);

create index if not exists invite_codes_school_id_idx
  on public.invite_codes (school_id);

create table if not exists phase1_private.invite_code_redemptions (
  id bigint generated always as identity primary key,
  code_id uuid not null references public.invite_codes(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  inviter_id uuid references public.profiles(id) on delete set null,
  redeemed_at timestamptz not null default now(),
  school_id text not null default 'gsu'
);

create index if not exists invite_code_redemptions_school_id_idx
  on phase1_private.invite_code_redemptions (school_id);

alter table public.invite_codes enable row level security;
alter table phase1_private.invite_code_redemptions enable row level security;

revoke all on public.invite_codes from public, anon, authenticated;
grant select on public.invite_codes to authenticated;
grant insert (code, created_by, department, level, max_uses, expires_at)
  on public.invite_codes to authenticated;
grant update (revoked_at) on public.invite_codes to authenticated;

revoke all on phase1_private.invite_code_redemptions
  from public, anon, authenticated;

-- ----------------------------------------------------------------- policies ---
create policy "approved leaders create invite codes"
  on public.invite_codes for insert to authenticated
  with check (
    created_by = auth.uid()
    and role = 'student'
    and school_id = public.current_school_id()
    and public.is_approved()
    and exists (
      select 1 from public.profiles p
       where p.id = auth.uid()
         and p.status = 'approved'
         and (
           p.role = 'founder'
           or (
             p.role in ('class_rep', 'dept_admin', 'faculty_admin')
             and nullif(btrim(p.department), '') is not null
             and nullif(btrim(p.level), '') is not null
             and lower(btrim(p.department)) = lower(btrim(department))
             and lower(btrim(p.level)) = lower(btrim(level))
           )
         )
    )
  );

create policy "creators read own invite codes"
  on public.invite_codes for select to authenticated
  using (
    created_by = auth.uid()
    and school_id = public.current_school_id()
  );

create policy "creators revoke own invite codes"
  on public.invite_codes for update to authenticated
  using (
    created_by = auth.uid()
    and school_id = public.current_school_id()
  )
  with check (
    created_by = auth.uid()
    and school_id = public.current_school_id()
    and revoked_at is not null
  );

-- ----------------------------------------------------------------- rate limit ---
insert into phase1_private.rate_limit_config (bucket, max_hits, window_seconds) values
  ('redeem_invite_code', 10, 600),
  ('redeem_invite_code_ip', 300, 600)
on conflict (bucket) do update
  set max_hits = excluded.max_hits,
      window_seconds = excluded.window_seconds;

-- ------------------------------------------------------------------ redeem ---
create or replace function phase1_private.redeem_invite_code(p_code text)
returns table (
  department text,
  level text,
  inviter_name text,
  code_id uuid,
  inviter_id uuid
)
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_code text := upper(btrim(coalesce(p_code, '')));
  v_row public.invite_codes;
  v_name text;
begin
  -- Exact 8-character code from the confusable-free alphabet only.
  if v_code !~ '^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{8}$' then
    raise exception 'This invite code is invalid or has already been used up.'
      using errcode = 'P0001';
  end if;

  perform phase1_private.hit_rate_limit('redeem_invite_code', v_code);

  update public.invite_codes c
     set uses = c.uses + 1
   where c.code = v_code
     and c.role = 'student'
     and c.revoked_at is null
     and (c.expires_at is null or c.expires_at > now())
     and c.uses < c.max_uses
   returning c.* into v_row;

  if not found then
    raise exception 'This invite code is invalid or has already been used up.'
      using errcode = 'P0001';
  end if;

  select nullif(btrim(p.full_name), '')
    into v_name
    from public.profiles p
   where p.id = v_row.created_by;

  return query
    select v_row.department, v_row.level,
           coalesce(v_name, 'GSU member'), v_row.id, v_row.created_by;
end
$fn$;

revoke all on function phase1_private.redeem_invite_code(text)
  from public, anon, authenticated;

create or replace function public.redeem_invite_code(p_code text)
returns table (department text, level text, inviter_name text)
language sql
security definer
set search_path = ''
as $fn$
  select r.department, r.level, r.inviter_name
    from phase1_private.redeem_invite_code(p_code) r
$fn$;

revoke all on function public.redeem_invite_code(text) from public, anon, authenticated;
grant execute on function public.redeem_invite_code(text) to anon, authenticated;

-- ------------------------------------------------------------- signup trigger ---
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $function$
declare
  m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_req text := lower(coalesce(nullif(btrim(m->>'requested_role'), ''), nullif(btrim(m->>'role'), ''), 'student'));
  v_role text := case
    when v_req = 'alumni' then 'student'
    when v_req in ('staff', 'lecturer') then 'lecturer'
    else 'student'
  end;
  v_matric text := nullif(btrim(m->>'matric_no'), '');
  v_staff text := nullif(btrim(m->>'staff_id'), '');
  v_phone text := nullif(public.norm_phone(m->>'phone'), '');
  v_recovery text := lower(nullif(btrim(m->>'recovery_email'), ''));
  v_department text := nullif(btrim(m->>'department'), '');
  v_level text := nullif(btrim(m->>'level'), '');
  v_is_grad boolean := coalesce(nullif(btrim(m->>'is_graduate'), '')::boolean, false);
  v_grad_year_text text := nullif(btrim(m->>'graduation_class_year'), '');
  v_grad_year int := case when v_grad_year_text ~ '^[0-9]{4}$' then v_grad_year_text::int else null end;
  v_policy text := nullif(btrim(m->>'policy_version'), '');
  v_current_policy text;
  v_dob_text text := nullif(btrim(m->>'date_of_birth'), '');
  v_dob date;
  v_invite_code text := nullif(btrim(m->>'invite_code'), '');
  v_invite_department text;
  v_invite_level text;
  v_invite_code_id uuid;
  v_invite_inviter_id uuid;
begin
  select nullif(btrim(value),'') into v_current_policy from public.app_settings where key='policy_version';
  if v_current_policy is null or v_policy is distinct from v_current_policy then
    raise exception 'Current policy version is required; refresh and accept the current Terms and Privacy Policy';
  end if;
  -- Consent first: no profile, lookup or recovery row may exist without it.
  if lower(coalesce(btrim(m->>'age_confirmed'), '')) <> 'true' then
    raise exception 'Age confirmation (18+) is required to create an account';
  end if;
  if lower(coalesce(btrim(m->>'terms_accepted'), '')) <> 'true' then
    raise exception 'Accepting the Terms of Use and Privacy Policy is required to create an account';
  end if;

  -- A current client sends account_type and date_of_birth together. Older
  -- fixtures and the deleted-account sentinel do not send account_type.
  if v_dob_text is null and m ? 'account_type' then
    raise exception 'Enter a valid date of birth.';
  end if;
  if v_dob_text is not null then
    if v_dob_text !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then
      raise exception 'Enter a valid date of birth.';
    end if;
    begin
      v_dob := v_dob_text::date;
    exception when others then
      raise exception 'Enter a valid date of birth.';
    end;
    if v_dob > current_date then
      raise exception 'Enter a valid date of birth.';
    end if;
    if public.age_band_for(v_dob) = 'under16' then
      raise exception 'You must be 16 or older to join.';
    end if;
  end if;

  if v_recovery is null or v_recovery !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' or length(v_recovery) > 120 then
    raise exception 'A valid email address is required';
  end if;

  -- Graduates: validate the configured previous-session class year and store the
  -- cohort label ("Class of YYYY") so sync_profile_cohort locks in grad_year.
  if v_is_grad then
    if v_grad_year is null then
      raise exception 'Graduation year is required for graduate accounts';
    end if;
    if v_grad_year <> public.graduation_class_year() or v_role <> 'student' then
      raise exception 'Invalid graduation year';
    end if;
    v_level := 'Class of ' || v_grad_year;
  end if;

  -- Only now that the original check has passed, honour an alumni request.
  if v_is_grad and v_req = 'alumni' then
    v_role := 'alumni';
  end if;

  -- Invite code: redeem through the same rules as the public RPC. Client-sent
  -- department and level are ignored when a code is present.
  if v_invite_code is not null then
    select r.department, r.level, r.code_id, r.inviter_id
      into v_invite_department, v_invite_level, v_invite_code_id, v_invite_inviter_id
      from phase1_private.redeem_invite_code(v_invite_code) r;
    if v_invite_department is null or v_invite_level is null then
      raise exception 'This invite code is invalid or has already been used up.';
    end if;
    v_department := v_invite_department;
    v_level := v_invite_level;
  end if;

  insert into public.profiles (id, full_name, role, status, matric_no, staff_id, department, level, email, phone, date_of_birth)
  values (new.id, coalesce(nullif(btrim(m->>'full_name'), ''), 'New user'), v_role, 'pending', v_matric, v_staff,
          v_department, v_level, new.email, v_phone, v_dob);

  -- The written record of what the client claimed, kept with the account. No
  -- client can read or write this table; the trigger is the only writer.
  insert into phase1_private.signup_consent (user_id, age_confirmed_at, terms_accepted_at, policy_version)
  values (new.id, now(), now(), v_policy)
  on conflict (user_id) do nothing;

  insert into public.account_recovery (user_id, email) values (new.id, v_recovery);

  insert into public.public_lookups (hash_id, lookup_type, auth_email, owner_id)
    values (public.norm_hash(new.email), 'email', new.email, new.id) on conflict do nothing;
  if v_matric is not null then
    insert into public.public_lookups (hash_id, lookup_type, auth_email, owner_id)
      values (public.norm_hash(v_matric), 'matric', new.email, new.id) on conflict do nothing;
  end if;
  if v_staff is not null then
    insert into public.public_lookups (hash_id, lookup_type, auth_email, owner_id)
      values (public.norm_hash(v_staff), 'staff_id', new.email, new.id) on conflict do nothing;
  end if;
  if v_phone is not null then
    insert into public.public_lookups (hash_id, lookup_type, auth_email, owner_id)
      values (public.norm_hash(v_phone), 'phone', new.email, new.id) on conflict do nothing;
  end if;

  if v_invite_code_id is not null then
    insert into phase1_private.invite_code_redemptions (code_id, user_id, inviter_id)
    values (v_invite_code_id, new.id, v_invite_inviter_id);
  end if;

  return new;
end;
$function$;

notify pgrst, 'reload schema';
