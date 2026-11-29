-- 20261129_signup_consent_enforce.sql
--
-- Enforcement half of 20261128_auth_consent_additive: a self-service signup may
-- only create a profile if the client says both consents were given, and the
-- acceptance is recorded in phase1_private.signup_consent in the same
-- transaction as the profile.
--
-- Ordering note (unchanged from the additive migration): apply only after the
-- app build that sends age_confirmed / terms_accepted is live. A stale client
-- that omits them is refused at signup rather than stored without consent —
-- which is the point of the check.
--
-- handle_new_user() is reproduced in full below, identical to the version left
-- by 20261125_fix_alumni_signup_role + 20261128_graduation_class_config,
-- with only the consent check, policy variable and consent insert added. In
-- particular, an alumni request stays a student until graduation is validated.

begin;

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
  v_level text := nullif(btrim(m->>'level'), '');
  v_is_grad boolean := coalesce(nullif(btrim(m->>'is_graduate'), '')::boolean, false);
  v_grad_year_text text := nullif(btrim(m->>'graduation_class_year'), '');
  v_grad_year int := case when v_grad_year_text ~ '^[0-9]{4}$' then v_grad_year_text::int else null end;
  v_policy text := coalesce(nullif(btrim(m->>'policy_version'), ''), '2026-11-22');
begin
  -- Consent first: no profile, lookup or recovery row may exist without it.
  if lower(coalesce(btrim(m->>'age_confirmed'), '')) <> 'true' then
    raise exception 'Age confirmation (18+) is required to create an account';
  end if;
  if lower(coalesce(btrim(m->>'terms_accepted'), '')) <> 'true' then
    raise exception 'Accepting the Terms of Use and Privacy Policy is required to create an account';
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

  insert into public.profiles (id, full_name, role, status, matric_no, staff_id, department, level, email, phone)
  values (new.id, coalesce(nullif(btrim(m->>'full_name'), ''), 'New user'), v_role, 'pending', v_matric, v_staff,
          nullif(btrim(m->>'department'), ''), v_level, new.email, v_phone);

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
  return new;
end;
$function$;

comment on function public.handle_new_user() is
  'Creates the profile, recovery row and public lookups for a self-service signup. Refuses the signup unless auth metadata carries age_confirmed=true and terms_accepted=true, and records both acceptances in phase1_private.signup_consent.';

commit;
