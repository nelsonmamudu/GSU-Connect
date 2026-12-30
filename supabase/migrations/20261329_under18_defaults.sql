-- Under-18 defaults: date of birth, age band and safer server-side guards.
--
-- 1. public.profiles gains date_of_birth (date, nullable for existing accounts)
--    and age_band ('under16', '16-17', '18-24', '25+'). age_band is always
--    computed by trigger from date_of_birth. date_of_birth is not readable by
--    signed-in students at the column-privilege level.
-- 2. public.age_band_for(date) is the single band definition and
--    public.is_minor(uuid) is the shared minor predicate.
-- 3. Anonymous confessions refuse minors ('Anonymous posting is for adults only.').
-- 4. Marketplace listing create/update refuses minors through a reusable helper
--    (phase1_private.require_adult_for_money) for future money features.
-- 5. Direct 1:1 chats: a minor can only create or join a direct chat with a
--    classmate in the same department and level. Group chats are unchanged.
--    Enforced in phase1_private.start_dm and on chat_members inserts.
-- 6. handle_new_user stores a validated date_of_birth and refuses under-16
--    signups with 'You must be 16 or older to join.' when an account type is
--    requested. The existing terms/policy_version and consent checks stay as
--    they are. Existing fixtures or the deletion sentinel without
--    date_of_birth metadata keep a NULL date_of_birth and age_band.
--
-- No profile visibility/audience column exists on public.profiles, so the
-- "private by default" default is not applied by this migration.

-- ---------------------------------------------------------------------------
-- 1. Columns and age band
-- ---------------------------------------------------------------------------
alter table public.profiles
  add column if not exists date_of_birth date,
  add column if not exists age_band text;

alter table public.profiles drop constraint if exists profiles_age_band_check;
alter table public.profiles
  add constraint profiles_age_band_check
  check (age_band is null or age_band in ('under16', '16-17', '18-24', '25+'));

create or replace function public.age_band_for(dob date)
returns text
language sql
immutable
security invoker
set search_path = ''
as $fn$
  select case
    when dob is null then null
    when extract(year from age(current_date, dob)) < 16 then 'under16'
    when extract(year from age(current_date, dob)) < 18 then '16-17'
    when extract(year from age(current_date, dob)) < 25 then '18-24'
    else '25+'
  end
$fn$;

revoke all on function public.age_band_for(date) from public, anon, authenticated;

create or replace function public.is_minor(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $fn$
  select coalesce(
    (select p.age_band in ('under16', '16-17') from public.profiles p where p.id = uid),
    false
  )
$fn$;

revoke all on function public.is_minor(uuid) from public, anon, authenticated;

create or replace function phase1_private.set_age_band()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
begin
  new.age_band := public.age_band_for(new.date_of_birth);
  return new;
end
$fn$;

revoke all on function phase1_private.set_age_band() from public, anon, authenticated;

drop trigger if exists profiles_set_age_band_insert on public.profiles;
create trigger profiles_set_age_band_insert
  before insert on public.profiles
  for each row execute function phase1_private.set_age_band();

drop trigger if exists profiles_set_age_band_update on public.profiles;
create trigger profiles_set_age_band_update
  before update of date_of_birth on public.profiles
  for each row execute function phase1_private.set_age_band();

-- date_of_birth is never readable by other students, or by any signed-in
-- client. Keep SELECT on every other profile column so existing queries keep
-- working; service_role keeps its table-wide grant.
revoke select on public.profiles from anon, authenticated;
do $fn$
declare
  cols text;
begin
  select string_agg(quote_ident(attname), ',')
    into cols
    from pg_attribute
   where attrelid = 'public.profiles'::regclass
     and attnum > 0
     and not attisdropped
     and attname <> 'date_of_birth';
  execute format('grant select (%s) on public.profiles to authenticated', cols);
end
$fn$;

-- ---------------------------------------------------------------------------
-- 2. Sign-up trigger: store date_of_birth, refuse under 16
-- ---------------------------------------------------------------------------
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
  v_policy text := nullif(btrim(m->>'policy_version'), '');
  v_current_policy text;
  v_dob_text text := nullif(btrim(m->>'date_of_birth'), '');
  v_dob date;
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

  insert into public.profiles (id, full_name, role, status, matric_no, staff_id, department, level, email, phone, date_of_birth)
  values (new.id, coalesce(nullif(btrim(m->>'full_name'), ''), 'New user'), v_role, 'pending', v_matric, v_staff,
          nullif(btrim(m->>'department'), ''), v_level, new.email, v_phone, v_dob);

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

-- ---------------------------------------------------------------------------
-- 3. Anonymous posts are for adults only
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
    if public.is_minor(new.author_id) then
      raise exception 'Anonymous posting is for adults only.' using errcode = 'P0001';
    end if;
    if new.media_url is not null then
      raise exception 'Anonymous posts can''t include a photo. Remove the photo and post again.'
        using errcode = 'check_violation';
    end if;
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

-- ---------------------------------------------------------------------------
-- 4. Money features are for adults only (reusable refusal helper)
-- ---------------------------------------------------------------------------
create or replace function phase1_private.require_adult_for_money(
  p_user uuid,
  p_message text default 'This feature is for adults only.'
)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $fn$
begin
  if p_user is not null and public.is_minor(p_user) then
    raise exception '%', coalesce(nullif(btrim(p_message), ''), 'This feature is for adults only.')
      using errcode = 'P0001';
  end if;
end
$fn$;

revoke all on function phase1_private.require_adult_for_money(uuid, text) from public, anon, authenticated;

create or replace function phase1_private.guard_adult_marketplace()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
begin
  if tg_op in ('INSERT', 'UPDATE') then
    perform phase1_private.require_adult_for_money(auth.uid(), 'Marketplace listings are for adults only.');
  end if;
  return coalesce(new, old);
end
$fn$;

revoke all on function phase1_private.guard_adult_marketplace() from public, anon, authenticated;

drop trigger if exists guard_adult_marketplace on public.marketplace_listings;
create trigger guard_adult_marketplace
  before insert or update on public.marketplace_listings
  for each row execute function phase1_private.guard_adult_marketplace();

-- ---------------------------------------------------------------------------
-- 5. Direct 1:1 chats: minors only with same department and level
-- ---------------------------------------------------------------------------
create or replace function phase1_private.same_class(a uuid, b uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $fn$
  select exists (
    select 1
      from public.profiles p
      join public.profiles q on q.id = b
     where p.id = a
       and nullif(btrim(p.department), '') is not null
       and nullif(btrim(p.level), '') is not null
       and nullif(btrim(q.department), '') is not null
       and nullif(btrim(q.level), '') is not null
       and lower(btrim(p.department)) = lower(btrim(q.department))
       and lower(btrim(p.level)) = lower(btrim(q.level))
  )
$fn$;

revoke all on function phase1_private.same_class(uuid, uuid) from public, anon, authenticated;

create or replace function phase1_private.start_dm(other uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare cid uuid; me uuid := auth.uid();
begin
  if not public.is_approved() then raise exception 'Your account is not approved'; end if;
  if other = me then raise exception 'You cannot message yourself'; end if;
  if not exists (select 1 from public.profiles where id = other and status = 'approved') then
    raise exception 'Person not found';
  end if;
  if exists (select 1 from public.profiles a, public.profiles b
             where a.id = me and b.id = other and (other = any(a.blocked_users) or me = any(b.blocked_users))) then
    raise exception 'You cannot message this person';
  end if;
  if (public.is_minor(me) or public.is_minor(other))
     and not phase1_private.same_class(me, other) then
    raise exception 'Minors can only have direct chats with classmates in the same department and level.'
      using errcode = 'P0001';
  end if;
  select c.id into cid from public.chats c
    join public.chat_members a on a.chat_id = c.id and a.user_id = me
    join public.chat_members b on b.chat_id = c.id and b.user_id = other
    where c.is_group = false limit 1;
  if cid is null then
    insert into public.chats (is_group, created_by) values (false, me) returning id into cid;
    insert into public.chat_members (chat_id, user_id) values (cid, me), (cid, other) on conflict do nothing;
  end if;
  return cid;
end;
$function$;

-- Direct chat membership path: adding any participant to a non-group chat
-- checks every minor already there and the new participant. Groups return
-- immediately, so group chats keep working unchanged.
create or replace function phase1_private.guard_minor_direct_chat()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_is_group boolean;
  v_minor uuid;
  v_other uuid;
begin
  select c.is_group into v_is_group from public.chats c where c.id = new.chat_id;
  if coalesce(v_is_group, false) then
    return new;
  end if;

  for v_minor in
    select distinct uid from (
      select new.user_id as uid
      union
      select m.user_id from public.chat_members m where m.chat_id = new.chat_id
    ) participants
    where public.is_minor(uid)
  loop
    for v_other in
      select distinct uid from (
        select new.user_id as uid
        union
        select m.user_id from public.chat_members m where m.chat_id = new.chat_id
      ) participants
      where uid <> v_minor
    loop
      if not phase1_private.same_class(v_minor, v_other) then
        raise exception 'Minors can only have direct chats with classmates in the same department and level.'
          using errcode = 'P0001';
      end if;
    end loop;
  end loop;
  return new;
end
$fn$;

revoke all on function phase1_private.guard_minor_direct_chat() from public, anon, authenticated;

drop trigger if exists chat_members_minor_dm_guard on public.chat_members;
create trigger chat_members_minor_dm_guard
  before insert on public.chat_members
  for each row execute function phase1_private.guard_minor_direct_chat();

notify pgrst, 'reload schema';
