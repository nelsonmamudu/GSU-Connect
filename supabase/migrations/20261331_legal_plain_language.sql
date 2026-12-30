-- Bump the policy version for the 2026-12-24 plain-language Terms, Privacy
-- Policy and Community Guidelines, and align the sign-up age error copy.
--
-- handle_new_user() is replaced from the 20261330_invite_codes.sql body. Only
-- the user-facing age-confirmation message changes.

insert into public.app_settings (key, value)
values ('policy_version', '2026-12-24')
on conflict (key) do update
  set value = excluded.value;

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
    raise exception 'Confirm that you are 16 or older to create an account';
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
