--
-- PostgreSQL database dump
--

\restrict UhPVHVY9IcxV3X2jYkaKcMeSh5BmUMkZS4XpKZazFzfgJgapdm1kxJBensdF0Fk

-- Dumped from database version 17.11
-- Dumped by pg_dump version 17.12 (Ubuntu 17.12-1.pgdg26.04+1)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: auth; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA auth;


--
-- Name: public; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA public;


--
-- Name: SCHEMA public; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON SCHEMA public IS 'Client-callable functions are authenticated-only except the six sign-in/sign-up helpers. See 20261225_anon_execute_lockdown.sql.';


--
-- Name: phase1_private; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA phase1_private;


--
-- Name: storage; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA storage;


--
-- Name: supabase_migrations; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA supabase_migrations;


--
-- Name: aal_level; Type: TYPE; Schema: auth; Owner: -
--

CREATE TYPE auth.aal_level AS ENUM (
    'aal1',
    'aal2',
    'aal3'
);


--
-- Name: code_challenge_method; Type: TYPE; Schema: auth; Owner: -
--

CREATE TYPE auth.code_challenge_method AS ENUM (
    's256',
    'plain'
);


--
-- Name: factor_status; Type: TYPE; Schema: auth; Owner: -
--

CREATE TYPE auth.factor_status AS ENUM (
    'unverified',
    'verified'
);


--
-- Name: factor_type; Type: TYPE; Schema: auth; Owner: -
--

CREATE TYPE auth.factor_type AS ENUM (
    'totp',
    'webauthn',
    'phone',
    'recovery_code'
);


--
-- Name: oauth_authorization_status; Type: TYPE; Schema: auth; Owner: -
--

CREATE TYPE auth.oauth_authorization_status AS ENUM (
    'pending',
    'approved',
    'denied',
    'expired'
);


--
-- Name: oauth_client_type; Type: TYPE; Schema: auth; Owner: -
--

CREATE TYPE auth.oauth_client_type AS ENUM (
    'public',
    'confidential'
);


--
-- Name: oauth_registration_type; Type: TYPE; Schema: auth; Owner: -
--

CREATE TYPE auth.oauth_registration_type AS ENUM (
    'dynamic',
    'manual'
);


--
-- Name: oauth_response_type; Type: TYPE; Schema: auth; Owner: -
--

CREATE TYPE auth.oauth_response_type AS ENUM (
    'code'
);


--
-- Name: one_time_token_type; Type: TYPE; Schema: auth; Owner: -
--

CREATE TYPE auth.one_time_token_type AS ENUM (
    'confirmation_token',
    'reauthentication_token',
    'recovery_token',
    'email_change_token_new',
    'email_change_token_current',
    'phone_change_token'
);


--
-- Name: buckettype; Type: TYPE; Schema: storage; Owner: -
--

CREATE TYPE storage.buckettype AS ENUM (
    'STANDARD',
    'ANALYTICS',
    'VECTOR'
);


--
-- Name: email(); Type: FUNCTION; Schema: auth; Owner: -
--

CREATE FUNCTION auth.email() RETURNS text
    LANGUAGE sql STABLE
    AS $$
  select 
  coalesce(
    nullif(current_setting('request.jwt.claim.email', true), ''),
    (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'email')
  )::text
$$;


--
-- Name: FUNCTION email(); Type: COMMENT; Schema: auth; Owner: -
--

COMMENT ON FUNCTION auth.email() IS 'Deprecated. Use auth.jwt() -> ''email'' instead.';


--
-- Name: jwt(); Type: FUNCTION; Schema: auth; Owner: -
--

CREATE FUNCTION auth.jwt() RETURNS jsonb
    LANGUAGE sql STABLE
    AS $$
  select 
    coalesce(
        nullif(current_setting('request.jwt.claim', true), ''),
        nullif(current_setting('request.jwt.claims', true), '')
    )::jsonb
$$;


--
-- Name: role(); Type: FUNCTION; Schema: auth; Owner: -
--

CREATE FUNCTION auth.role() RETURNS text
    LANGUAGE sql STABLE
    AS $$
  select 
  coalesce(
    nullif(current_setting('request.jwt.claim.role', true), ''),
    (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role')
  )::text
$$;


--
-- Name: FUNCTION role(); Type: COMMENT; Schema: auth; Owner: -
--

COMMENT ON FUNCTION auth.role() IS 'Deprecated. Use auth.jwt() -> ''role'' instead.';


--
-- Name: uid(); Type: FUNCTION; Schema: auth; Owner: -
--

CREATE FUNCTION auth.uid() RETURNS uuid
    LANGUAGE sql STABLE
    AS $$
  select 
  coalesce(
    nullif(current_setting('request.jwt.claim.sub', true), ''),
    (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')
  )::uuid
$$;


--
-- Name: FUNCTION uid(); Type: COMMENT; Schema: auth; Owner: -
--

COMMENT ON FUNCTION auth.uid() IS 'Deprecated. Use auth.jwt() -> ''sub'' instead.';


--
-- Name: admin_expire_user(uuid); Type: FUNCTION; Schema: phase1_private; Owner: -
--

CREATE FUNCTION phase1_private.admin_expire_user(p_user_id uuid) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
begin
  if not public.is_admin() then raise exception 'Only admins can do this'; end if;
  update public.profiles set expires_at = now() where id = p_user_id;
  return jsonb_build_object('user_id', p_user_id, 'expired', true);
end;
$$;


--
-- Name: admin_set_alumni_exempt(uuid, boolean); Type: FUNCTION; Schema: phase1_private; Owner: -
--

CREATE FUNCTION phase1_private.admin_set_alumni_exempt(p_user_id uuid, p_exempt boolean) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
begin
  if not public.is_admin() then raise exception 'Only admins can do this'; end if;
  update public.profiles
     set is_exempt = p_exempt,
         verify_deadline = case when p_exempt then null else verify_deadline end,
         expires_at = case when p_exempt then null else expires_at end
   where id = p_user_id;
  return jsonb_build_object('user_id', p_user_id, 'is_exempt', p_exempt);
end;
$$;


--
-- Name: admin_set_department(uuid, text); Type: FUNCTION; Schema: phase1_private; Owner: -
--

CREATE FUNCTION phase1_private.admin_set_department(target uuid, new_department text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_dept text;
begin
  if not public.is_admin() then
    raise exception 'Only admins can change a member''s department';
  end if;

  v_dept := trim(coalesce(new_department, ''));
  if char_length(v_dept) < 2 or char_length(v_dept) > 80 then
    raise exception 'Department name must be between 2 and 80 characters';
  end if;

  update public.profiles
     set department = v_dept,
         updated_at = now()
   where id = target;

  if not found then
    raise exception 'Target profile not found';
  end if;
end;
$$;


--
-- Name: admin_set_session(integer); Type: FUNCTION; Schema: phase1_private; Owner: -
--

CREATE FUNCTION phase1_private.admin_set_session(new_end_year integer) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $_$
declare cur integer; n_prof integer; n_chat integer; n_alumni integer;
begin
  if not public.is_admin() then raise exception 'Only admins can change the session'; end if;
  cur := public.session_end_year();
  if new_end_year is null or abs(new_end_year - cur) > 1 then
    raise exception 'The session can only move one year at a time (current end year is %)', cur;
  end if;
  if new_end_year = cur then
    return jsonb_build_object('session_end_year', cur, 'profiles_updated', 0, 'chats_updated', 0, 'alumni_migrated', 0);
  end if;

  perform set_config('gsu.cohort_sync', '1', true);
  update public.app_settings set value = new_end_year::text, updated_at = now()
   where key = 'current_session_end_year';

  update public.chats c
     set level = x.lbl,
         name = c.department || ' · ' || x.lbl || case when x.lbl ~ '^[0-9]+$' then 'L' else '' end
    from (select id, public.level_label(grad_year, public.dept_duration(department), new_end_year) as lbl
            from public.chats where group_type = 'level' and grad_year is not null) x
   where x.id = c.id;
  get diagnostics n_chat = row_count;

  update public.profiles p
     set level = public.level_label(p.grad_year, public.dept_duration(p.department), new_end_year)
   where p.grad_year is not null;
  get diagnostics n_prof = row_count;

  -- Alumni migration (STUDENTS ONLY): graduates from the session before last
  -- become alumni candidates; existing alumni must re-verify. 30-day window.
  update public.profiles
     set is_alumni = true,
         verify_deadline = now() + interval '30 days',
         alumni_verified_at = null
   where status = 'approved'
     and role = 'student'
     and is_exempt = false
     and expires_at is null
     and (
       (is_alumni = false and grad_year = new_end_year - 2)
       or is_alumni = true
     );
  get diagnostics n_alumni = row_count;

  perform set_config('gsu.cohort_sync', '', true);
  return jsonb_build_object('session_end_year', new_end_year, 'profiles_updated', n_prof, 'chats_updated', n_chat, 'alumni_migrated', n_alumni);
end;
$_$;


--
-- Name: can_access_chat(uuid); Type: FUNCTION; Schema: phase1_private; Owner: -
--

CREATE FUNCTION phase1_private.can_access_chat(cid uuid) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select exists (
    select 1 from public.chats c
    join public.profiles me on me.id = auth.uid() and me.status = 'approved'
    where c.id = cid and (
      (c.is_group and c.group_type in ('general','announcement'))
      or (c.is_group and c.group_type = 'department'
          and not coalesce(me.is_alumni, false)
          and lower(btrim(c.department)) = lower(btrim(me.department)))
      or (c.is_group and c.group_type = 'level' and c.grad_year is not null
          and c.grad_year = me.grad_year
          and (c.department is null or lower(btrim(c.department)) = lower(btrim(me.department))))
      or (c.is_group and c.group_type = 'level' and c.grad_year is null
          and lower(btrim(coalesce(c.level, ''))) = 'alumni'
          and coalesce(me.is_alumni, false)
          and (c.department is null or lower(btrim(c.department)) = lower(btrim(me.department))))
      or exists (select 1 from public.chat_members m
                  where m.chat_id = c.id
                    and m.user_id = me.id
                    and not (c.group_type = 'department' and coalesce(me.is_alumni, false)))
    )
  );
$$;


--
-- Name: can_post_chat(uuid); Type: FUNCTION; Schema: phase1_private; Owner: -
--

CREATE FUNCTION phase1_private.can_post_chat(cid uuid) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select public.can_access_chat(cid)
    and ((select group_type from public.chats where id = cid) is distinct from 'announcement' or public.is_privileged())
    and not exists (
      select 1 from public.chats c
      join public.chat_members m on m.chat_id = c.id and m.user_id <> auth.uid()
      join public.profiles other on other.id = m.user_id
      join public.profiles me on me.id = auth.uid()
      where c.id = cid and c.is_group = false
        and (me.id = any(other.blocked_users) or other.id = any(me.blocked_users))
    );
$$;


--
-- Name: clear_referral(); Type: FUNCTION; Schema: phase1_private; Owner: -
--

CREATE FUNCTION phase1_private.clear_referral() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$begin if old.department is distinct from new.department then delete from phase1_private.entry_referrals where applicant=new.id; end if;return new;end $$;


--
-- Name: confession_author(uuid); Type: FUNCTION; Schema: phase1_private; Owner: -
--

CREATE FUNCTION phase1_private.confession_author(cid uuid) RETURNS uuid
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare a uuid;
begin
  if not public.is_admin() then raise exception 'Only admins can do this'; end if;
  select author_id into a from public.confessions where id = cid;
  return a;
end;
$$;


--
-- Name: delete_message_for_everyone(uuid); Type: FUNCTION; Schema: phase1_private; Owner: -
--

CREATE FUNCTION phase1_private.delete_message_for_everyone(p_message_id uuid) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_uid uuid := auth.uid();
  m public.messages%rowtype;
  v_meta jsonb;
  v_name text;
  v_now text;
begin
  if v_uid is null then
    raise exception 'Not signed in';
  end if;
  if not public.is_approved() then
    raise exception 'Account not approved';
  end if;
  select * into m from public.messages where id = p_message_id for update;
  if not found then
    raise exception 'Message not found';
  end if;

  if v_uid <> m.sender_id and not public.is_admin() then
    raise exception 'You cannot delete this message';
  end if;

  begin
    v_meta := m.content::jsonb;
    if jsonb_typeof(v_meta) is distinct from 'object' then
      v_meta := '{}'::jsonb;
    end if;
  exception when others then
    v_meta := '{}'::jsonb;
  end;

  select full_name into v_name from public.profiles where id = v_uid;
  v_now := to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
  v_meta := v_meta || jsonb_build_object(
    '__gsu', 1,
    'text', 'This message was deleted',
    'messageType', 'text',
    'deletedAt', v_now,
    'deletedBy', v_uid::text,
    'deletedByName', left(coalesce(v_name, 'A member'), 50)
  );

  update public.messages
     set content = v_meta::text,
         is_deleted = true,
         reactions = '{}'::jsonb,
         media_url = null,
         file_name = null,
         is_view_once = false
   where id = p_message_id;
end;
$$;


--
-- Name: delete_own_account(); Type: FUNCTION; Schema: phase1_private; Owner: -
--

CREATE FUNCTION phase1_private.delete_own_account() RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_id uuid := auth.uid();
  v_role text;
  v_idcard text;
  v_admin_count int;
begin
  select role, id_card_path into v_role, v_idcard from public.profiles where id = v_id;
  if not found then raise exception 'Profile not found'; end if;

  if v_role = 'admin' then
    select count(*) into v_admin_count from public.profiles where role='admin' and status='approved';
    if v_admin_count <= 1 then raise exception 'You cannot delete the last admin account'; end if;
  end if;

  if v_idcard is not null then
    delete from storage.objects where bucket_id='id-cards' and name=v_idcard;
  end if;

  delete from public.account_recovery where user_id = v_id;
  update public.profiles
     set full_name='Former student', phone=null, anonymized_at=now(), expires_at=now(),
         is_alumni=false, verify_deadline=null, alumni_verified_at=null
   where id = v_id;

  return jsonb_build_object('deleted', true);
end;
$$;


--
-- Name: dispatch_proof_cleanup(); Type: FUNCTION; Schema: phase1_private; Owner: -
--

CREATE FUNCTION phase1_private.dispatch_proof_cleanup() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare endpoint text; token text;begin
 if exists(select from inserted_jobs) then
 select decrypted_secret into strict endpoint from vault.decrypted_secrets where name='entry_cleanup_url';
 select decrypted_secret into strict token from vault.decrypted_secrets where name='entry_cleanup_token';
 perform net.http_post(url:=endpoint,headers:=jsonb_build_object('Authorization','Bearer '||token),body:='{}'::jsonb);
 end if;return null;
exception when others then
 -- Never roll back the approval or its durable queue if the notifier is down.
 raise warning 'Proof cleanup dispatch failed; retry through scheduled worker';return null;
end $$;


--
-- Name: entry_changed(); Type: FUNCTION; Schema: phase1_private; Owner: -
--

CREATE FUNCTION phase1_private.entry_changed() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
begin
  insert into public.entry_changes values(new.id, clock_timestamp())
  on conflict(user_id) do update set changed_at = excluded.changed_at;

  if new.status = 'approved' and old.status <> 'approved' then
    insert into phase1_private.proof_cleanup(path)
    select name
    from storage.objects
    where bucket_id = 'id-cards'
      and split_part(name, '/', 1) = new.id::text
    on conflict do nothing;
  end if;

  if new.status is distinct from old.status
     and new.status in ('approved', 'rejected') then
    begin
      insert into phase1_private.review_decision_email_outbox(user_id, decision)
      values (new.id, new.status);
    exception when others then
      -- Email infrastructure must never roll back the review decision. Do not
      -- include the account, reviewer, destination or database error in logs.
      raise warning 'review decision email could not be queued';
    end;
  end if;

  return new;
end
$$;


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: profiles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.profiles (
    id uuid NOT NULL,
    full_name text NOT NULL,
    role text DEFAULT 'student'::text NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    matric_no text,
    staff_id text,
    department text,
    level text,
    email text NOT NULL,
    phone text,
    photo_url text,
    avatar_id text,
    id_card_path text,
    rejection_reason text,
    assigned_reviewer_id uuid,
    last_reminder_at timestamp with time zone,
    is_online boolean DEFAULT false,
    last_seen timestamp with time zone DEFAULT now(),
    blocked_users uuid[] DEFAULT '{}'::uuid[],
    study_courses text[] DEFAULT '{}'::text[],
    study_bio text,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    grad_year integer,
    is_alumni boolean DEFAULT false NOT NULL,
    is_exempt boolean DEFAULT false NOT NULL,
    verify_deadline timestamp with time zone,
    alumni_verified_at timestamp with time zone,
    expires_at timestamp with time zone,
    anonymized_at timestamp with time zone,
    faculty text,
    CONSTRAINT profiles_role_check CHECK ((role = ANY (ARRAY['founder'::text, 'faculty_admin'::text, 'lecturer'::text, 'dept_admin'::text, 'class_rep'::text, 'student'::text, 'alumni'::text]))),
    CONSTRAINT profiles_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'approved'::text, 'rejected'::text, 'suspended'::text])))
);


--
-- Name: evidence(public.profiles); Type: FUNCTION; Schema: phase1_private; Owner: -
--

CREATE FUNCTION phase1_private.evidence(p public.profiles) RETURNS text
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $_$select case
 when phase1_private.staff(p) and exists(select from phase1_private.staff_email e where e.account=p.id and e.department=lower(trim(p.department)) and e.confirmed) then 'Verified GSU staff email'
 when split_part(p.id_card_path,'/',1)=p.id::text and exists(select from storage.objects o where o.bucket_id='id-cards' and o.name=p.id_card_path and (not phase1_private.staff(p) or (case when o.metadata->>'size' ~ '^[0-9]{1,12}$' then (o.metadata->>'size')::bigint between 1 and 3145728 else false end and o.metadata->>'mimetype' in ('image/jpeg','image/png','image/webp','application/pdf') and (p.id_card_path not like '%\_staff-id.%' or o.metadata->>'mimetype' like 'image/%')))) then case when p.id_card_path like '%\_staff-id.%' then 'Staff ID photo' else 'Uploaded document' end
 when phase1_private.staff(p) and exists(select from phase1_private.staff_vouches v where v.applicant=p.id and v.department=lower(trim(p.department)) and v.decision='confirmed' and phase1_private.witness_ok(v.witness,v.department)) then 'Confirmed departmental vouch' end$_$;


--
-- Name: get_confession_upvote_counts(uuid[]); Type: FUNCTION; Schema: phase1_private; Owner: -
--

CREATE FUNCTION phase1_private.get_confession_upvote_counts(p_confession_ids uuid[] DEFAULT NULL::uuid[]) RETURNS TABLE(confession_id uuid, upvote_count bigint)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select u.confession_id, count(*)::bigint as upvote_count
  from public.confession_upvotes u
  join public.confessions c
    on c.id = u.confession_id
   and c.status = 'approved'
  where public.is_approved()
    and (p_confession_ids is null or u.confession_id = any(p_confession_ids))
  group by u.confession_id;
$$;


--
-- Name: guard_rejected_edit(); Type: FUNCTION; Schema: phase1_private; Owner: -
--

CREATE FUNCTION phase1_private.guard_rejected_edit() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$ begin if current_user in ('authenticated','anon') and old.status='rejected' and old.role='student' then if (to_jsonb(new)-'id_card_path'-'updated_at') is distinct from (to_jsonb(old)-'id_card_path'-'updated_at') then raise exception 'Use the resubmission form';end if;new.updated_at:=now();end if;return new;end $$;


--
-- Name: guard_staff_approval(); Type: FUNCTION; Schema: phase1_private; Owner: -
--

CREATE FUNCTION phase1_private.guard_staff_approval() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$declare m text;begin
 if old.status in ('pending','rejected') and phase1_private.staff(old) and not phase1_private.staff(new) then raise exception 'Staff request cannot be reclassified';end if;
 if new.status='approved' and phase1_private.staff(new) and (old.status<>'approved' or not phase1_private.staff(old)) then
 if not public.is_admin() or old.department is distinct from new.department or old.staff_id is distinct from new.staff_id then raise exception 'Administrative review of current staff identity required';end if;
 m:=phase1_private.evidence(old);
 if old.status='suspended' and m is null then select method into m from phase1_private.staff_verified where account=old.id and department=lower(trim(new.department));end if;
 if m is null or not phase1_private.staff(old) then raise exception 'Proof of Staff Status required';end if;
 insert into phase1_private.staff_verified(account,department,method,approved_by,vouched_by) values(new.id,lower(trim(new.department)),m,auth.uid(),case when m='Confirmed departmental vouch' then (select witness from phase1_private.staff_vouches where applicant=new.id) end) on conflict(account) do update set department=excluded.department,method=excluded.method,approved_by=excluded.approved_by,vouched_by=excluded.vouched_by,verified_at=now();end if;
 return new;end$$;


--
-- Name: hit_rate_limit(text, text); Type: FUNCTION; Schema: phase1_private; Owner: -
--

CREATE FUNCTION phase1_private.hit_rate_limit(p_bucket text, p_subject text DEFAULT NULL::text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_max          integer;
  v_window       integer;
  v_ceil_bucket  text := p_bucket || '_ip';
  v_ceil_max     integer;
  v_ceil_window  integer;
  v_subject      text := nullif(lower(btrim(coalesce(p_subject, ''))), '');
  v_ip           text;
  v_fwd          text;
  v_parts        text[];
  v_salt         text;
  v_key          text;
  v_hits         integer;
begin
  select c.max_hits, c.window_seconds
    into v_max, v_window
  from phase1_private.rate_limit_config c
  where c.bucket = p_bucket;

  -- Unknown bucket: fail open rather than silently blocking a caller.
  if v_max is null then
    return;
  end if;

  select c.max_hits, c.window_seconds
    into v_ceil_max, v_ceil_window
  from phase1_private.rate_limit_config c
  where c.bucket = v_ceil_bucket;

  if v_ceil_max is null then
    v_ceil_bucket := null;
  end if;

  begin
    v_ip := btrim(coalesce(
      (current_setting('request.headers', true))::jsonb ->> 'cf-connecting-ip',
      ''));
  exception when others then
    v_ip := '';
  end;

  if v_ip = '' then
    begin
      v_fwd := coalesce(
        (current_setting('request.headers', true))::jsonb ->> 'x-forwarded-for',
        '');
    exception when others then
      v_fwd := '';
    end;

    if v_fwd <> '' then
      v_parts := string_to_array(v_fwd, ',');
      v_ip := btrim(v_parts[array_length(v_parts, 1)]);
    end if;
  end if;

  if v_ip = '' then
    v_ip := 'unknown';
  end if;

  select s.salt into v_salt from phase1_private.rate_limit_secret s where s.id;

  -- (a) the pair: this IP and this identifier, both hashed into one key.
  if v_subject is null then
    -- Single per-IP bucket (support_requests_insert).
    v_key := encode(sha256(convert_to(coalesce(v_salt, '') || '|' || v_ip, 'UTF8')), 'hex');
  else
    v_key := encode(sha256(convert_to(
      coalesce(v_salt, '') || '|' || v_ip || '|' || v_subject, 'UTF8')), 'hex');
  end if;

  v_hits := phase1_private.rate_limit_bump(p_bucket, v_key, v_window);

  if v_hits > v_max then
    raise exception 'RATE_LIMITED' using errcode = 'P0001';
  end if;

  -- (b) the per-IP ceiling, when this bucket has one configured.
  if v_ceil_bucket is not null then
    v_key := encode(sha256(convert_to(coalesce(v_salt, '') || '|' || v_ip, 'UTF8')), 'hex');
    v_hits := phase1_private.rate_limit_bump(v_ceil_bucket, v_key, v_ceil_window);

    if v_hits > v_ceil_max then
      raise exception 'RATE_LIMITED' using errcode = 'P0001';
    end if;
  end if;

  -- Opportunistic retention: drop counters older than a day a small
  -- percentage of the time, so no separate cron job is needed.
  if random() < 0.01 then
    delete from phase1_private.rate_limits rlx
     where rlx.window_start < now() - interval '1 day';
  end if;
end;
$$;


--
-- Name: immutable_owner(); Type: FUNCTION; Schema: phase1_private; Owner: -
--

CREATE FUNCTION phase1_private.immutable_owner() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$begin raise exception 'Protected account binding';end$$;


--
-- Name: increment_downloads(uuid); Type: FUNCTION; Schema: phase1_private; Owner: -
--

CREATE FUNCTION phase1_private.increment_downloads(rid uuid) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
begin
  if not public.is_approved() then raise exception 'Your account is not approved'; end if;
  update public.resources set downloads = coalesce(downloads, 0) + 1 where id = rid;
end;
$$;


--
-- Name: invalidate_confirmation(); Type: FUNCTION; Schema: phase1_private; Owner: -
--

CREATE FUNCTION phase1_private.invalidate_confirmation() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
begin
 if new.department is distinct from old.department or new.level is distinct from old.level
    or (new.status='pending' and (new.id_card_path is distinct from old.id_card_path or old.status<>'pending')) then
   delete from phase1_private.cohorts where user_id=new.id;
 end if; return new;
end $$;


--
-- Name: invalidate_identity_confirmation(); Type: FUNCTION; Schema: phase1_private; Owner: -
--

CREATE FUNCTION phase1_private.invalidate_identity_confirmation() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$begin
 delete from phase1_private.cohorts where user_id=new.id;return new;
end $$;


--
-- Name: is_blocked_between(uuid, uuid); Type: FUNCTION; Schema: phase1_private; Owner: -
--

CREATE FUNCTION phase1_private.is_blocked_between(p_a uuid, p_b uuid) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select exists (
    select 1
      from public.profiles a
      join public.profiles b on b.id = p_b
     where a.id = p_a
       and (
         p_b = any(coalesce(a.blocked_users, '{}'::uuid[]))
         or p_a = any(coalesce(b.blocked_users, '{}'::uuid[]))
       )
  );
$$;


--
-- Name: is_chat_member(uuid); Type: FUNCTION; Schema: phase1_private; Owner: -
--

CREATE FUNCTION phase1_private.is_chat_member(cid uuid) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select exists (select 1 from public.chat_members where chat_id = cid and user_id = auth.uid());
$$;


--
-- Name: is_chat_owner(uuid); Type: FUNCTION; Schema: phase1_private; Owner: -
--

CREATE FUNCTION phase1_private.is_chat_owner(cid uuid) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select exists (select 1 from public.chats where id = cid and is_group and created_by = auth.uid());
$$;


--
-- Name: is_privileged(); Type: FUNCTION; Schema: phase1_private; Owner: -
--

CREATE FUNCTION phase1_private.is_privileged() RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select exists (
    select 1 from public.profiles
     where id = auth.uid()
       and status = 'approved'
       and role in ('founder','faculty_admin','lecturer','dept_admin','class_rep')
  )
$$;


--
-- Name: mask_recovery_email(text); Type: FUNCTION; Schema: phase1_private; Owner: -
--

CREATE FUNCTION phase1_private.mask_recovery_email(mail text) RETURNS text
    LANGUAGE plpgsql IMMUTABLE
    SET search_path TO ''
    AS $$
declare
  m text := lower(btrim(coalesce(mail, '')));
  at_pos int;
  local_part text;
  domain text;
  labels text[];
  host text;
  tld text;
begin
  at_pos := position('@' in m);
  if at_pos < 2 then
    return '***';
  end if;
  local_part := substring(m from 1 for at_pos - 1);
  domain := substring(m from at_pos + 1);
  labels := string_to_array(domain, '.');
  if labels is not null and array_length(labels, 1) > 1 then
    tld := '.' || labels[array_length(labels, 1)];
    host := array_to_string(labels[1:array_length(labels, 1) - 1], '.');
  else
    tld := '';
    host := domain;
  end if;
  return phase1_private.stub_recovery_part(local_part)
      || '@' || phase1_private.stub_recovery_part(host) || tld;
end $$;


--
-- Name: my_confessions(); Type: FUNCTION; Schema: phase1_private; Owner: -
--

CREATE FUNCTION phase1_private.my_confessions() RETURNS TABLE(id uuid, content text, status text, created_at timestamp with time zone)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select c.id, c.content, c.status, c.created_at
  from public.confessions c
  where c.author_id = (select auth.uid()) and public.is_approved()
  order by c.created_at desc;
$$;


--
-- Name: my_dms(); Type: FUNCTION; Schema: phase1_private; Owner: -
--

CREATE FUNCTION phase1_private.my_dms() RETURNS TABLE(chat_id uuid, other_id uuid, other_name text, other_role text, last_at timestamp with time zone)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select c.id, o.user_id, p.full_name, p.role, c.last_message_at
  from public.chats c
  join public.chat_members mine on mine.chat_id = c.id and mine.user_id = auth.uid()
  join public.chat_members o on o.chat_id = c.id and o.user_id <> auth.uid()
  join public.profiles p on p.id = o.user_id
  where c.is_group = false and public.is_approved()
  order by c.last_message_at desc nulls last;
$$;


--
-- Name: normalize_recovery_email(text); Type: FUNCTION; Schema: phase1_private; Owner: -
--

CREATE FUNCTION phase1_private.normalize_recovery_email(mail text) RETURNS text
    LANGUAGE sql IMMUTABLE
    SET search_path TO ''
    AS $$
  select lower(btrim(coalesce(mail, '')))
$$;


--
-- Name: open_view_once_message(uuid); Type: FUNCTION; Schema: phase1_private; Owner: -
--

CREATE FUNCTION phase1_private.open_view_once_message(p_message_id uuid) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_uid uuid := auth.uid();
  m public.messages%rowtype;
  v_meta jsonb;
  v_now text;
begin
  if v_uid is null then
    raise exception 'Not signed in';
  end if;
  select * into m from public.messages where id = p_message_id for update;
  if not found then
    raise exception 'Message not found';
  end if;
  if not public.can_access_chat(m.chat_id) then
    raise exception 'You do not have access to this chat';
  end if;
  if not m.is_view_once then
    raise exception 'Not a view-once message';
  end if;
  if v_uid = m.sender_id then
    raise exception 'The sender cannot open a view-once message';
  end if;

  begin
    v_meta := m.content::jsonb;
    if jsonb_typeof(v_meta) is distinct from 'object' then
      v_meta := '{}'::jsonb;
    end if;
  exception when others then
    v_meta := '{}'::jsonb;
  end;

  v_now := to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
  v_meta := v_meta || jsonb_build_object(
    '__gsu', 1,
    'text', 'Opened',
    'viewOnceOpenedAt', v_now,
    'viewOnceOpenedBy', v_uid::text
  );

  update public.messages
     set content = v_meta::text,
         media_url = null,
         file_name = null,
         viewed_by = case
           when v_uid = any(coalesce(viewed_by, '{}'::uuid[])) then viewed_by
           else array_append(coalesce(viewed_by, '{}'::uuid[]), v_uid)
         end
   where id = p_message_id;
end;
$$;


--
-- Name: protect_owner(); Type: FUNCTION; Schema: phase1_private; Owner: -
--

CREATE FUNCTION phase1_private.protect_owner() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
begin
  if exists (select from phase1_private.app_owner where account = old.id)
     and (new.id <> old.id
          or new.role is distinct from 'founder'
          or new.status is distinct from 'approved'
          or new.expires_at is not null
          or new.verify_deadline is distinct from old.verify_deadline
          or (to_jsonb(new)->>'anonymized_at') is distinct from (to_jsonb(old)->>'anonymized_at')) then
    raise exception 'Protected administrative account';
  end if;
  return new;
end
$$;


--
-- Name: rate_limit_bump(text, text, integer); Type: FUNCTION; Schema: phase1_private; Owner: -
--

CREATE FUNCTION phase1_private.rate_limit_bump(p_bucket text, p_key text, p_window integer) RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_hits integer;
  v_now  timestamptz := now();
begin
  insert into phase1_private.rate_limits as rl (bucket, key, window_start, hits)
  values (p_bucket, p_key, v_now, 1)
  -- Constraint name, not a column list: a column list would be ambiguous with
  -- the `bucket` column inside plpgsql.
  on conflict on constraint rate_limits_pkey do update
    set hits = case
                 when rl.window_start + make_interval(secs => p_window) <= v_now then 1
                 else rl.hits + 1
               end,
        window_start = case
                         when rl.window_start + make_interval(secs => p_window) <= v_now then v_now
                         else rl.window_start
                       end
  returning rl.hits into v_hits;

  return v_hits;
end;
$$;


--
-- Name: record_proof_audit(); Type: FUNCTION; Schema: phase1_private; Owner: -
--

CREATE FUNCTION phase1_private.record_proof_audit() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_type text;
begin
  -- Runs AFTER the status change; OLD still holds the path that
  -- clear_id_card_on_approval (BEFORE trigger) blanks for the new row.
  if old.id_card_path is not null and split_part(old.id_card_path,'/',1)=old.id::text then
    v_type := case when phase1_private.staff(old) then 'staff_id' else 'uploaded_document' end;
  elsif phase1_private.staff(old) then
    v_type := case when exists (
        select 1 from phase1_private.staff_email e
        where e.account = old.id
          and e.department = lower(trim(old.department))
          and e.confirmed
      ) then 'staff_email' else 'vouch' end;
  else
    return null; -- nothing was on file; no audit row
  end if;

  insert into phase1_private.proof_audit (profile_id, proof_type, approved_by)
  values (old.id, v_type, auth.uid());
  return null;
exception when others then
  raise warning 'proof audit insert failed for %', old.id;
  return null;
end $$;


--
-- Name: recovery_email_key(text); Type: FUNCTION; Schema: phase1_private; Owner: -
--

CREATE FUNCTION phase1_private.recovery_email_key(mail text) RETURNS text
    LANGUAGE plpgsql IMMUTABLE
    SET search_path TO ''
    AS $$
declare
  m text := lower(btrim(coalesce(mail, '')));
  at_pos int;
  local_part text;
  domain text;
  plus_pos int;
begin
  at_pos := position('@' in m);
  if at_pos < 2 then
    return m;
  end if;
  local_part := substring(m from 1 for at_pos - 1);
  domain := substring(m from at_pos + 1);
  if domain in ('gmail.com', 'googlemail.com') then
    plus_pos := position('+' in local_part);
    if plus_pos > 0 then
      local_part := substring(local_part from 1 for plus_pos - 1);
    end if;
    local_part := replace(local_part, '.', '');
    if local_part = '' then
      return m;
    end if;
    return local_part || '@gmail.com';
  end if;
  return local_part || '@' || domain;
end $$;


--
-- Name: recovery_email_lookup_hmac(text); Type: FUNCTION; Schema: phase1_private; Owner: -
--

CREATE FUNCTION phase1_private.recovery_email_lookup_hmac(mail text) RETURNS text
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select encode(
    extensions.hmac(
      convert_to('verified-recovery-login:' || phase1_private.recovery_email_key(mail), 'UTF8'),
      s.secret,
      'sha256'
    ),
    'hex'
  )
  from phase1_private.recovery_email_lookup_secret s
  where s.id
$$;


--
-- Name: reject_phone_auth_lookup(); Type: FUNCTION; Schema: phase1_private; Owner: -
--

CREATE FUNCTION phase1_private.reject_phone_auth_lookup() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
begin
  if new.lookup_type = 'phone' then
    return null;
  end if;
  return new;
end;
$$;


--
-- Name: reset_staff(); Type: FUNCTION; Schema: phase1_private; Owner: -
--

CREATE FUNCTION phase1_private.reset_staff() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$begin
 if old.department is distinct from new.department or old.staff_id is distinct from new.staff_id or (new.status='pending' and old.full_name is distinct from new.full_name) or (new.status='rejected' and old.status<>new.status) then
 delete from phase1_private.staff_email where account=new.id;delete from phase1_private.staff_vouches where applicant=new.id;delete from phase1_private.staff_verified where account=new.id;end if;return new;end$$;


--
-- Name: resubmit_signup(); Type: FUNCTION; Schema: phase1_private; Owner: -
--

CREATE FUNCTION phase1_private.resubmit_signup() RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
begin
  update public.profiles set status = 'pending', rejection_reason = null
  where id = auth.uid() and status = 'rejected' and id_card_path is not null;
end;
$$;


--
-- Name: revoke_suspended_sessions(); Type: FUNCTION; Schema: phase1_private; Owner: -
--

CREATE FUNCTION phase1_private.revoke_suspended_sessions() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$begin if new.status='suspended' and old.status is distinct from new.status then
 insert into phase1_private.pre_suspension values(new.id,old.status='approved') on conflict(user_id) do update set was_approved=excluded.was_approved;
 delete from auth.sessions where user_id=new.id;
 elsif old.status='suspended' and new.status<>'suspended' then delete from phase1_private.pre_suspension where user_id=new.id; end if; return new; end $$;


--
-- Name: search_people(text); Type: FUNCTION; Schema: phase1_private; Owner: -
--

CREATE FUNCTION phase1_private.search_people(q text) RETURNS TABLE(id uuid, full_name text, department text, level text, role text, photo_url text)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select p.id, p.full_name, p.department, p.level, p.role, p.photo_url
  from public.profiles p
  where public.is_approved() and p.status = 'approved' and p.id <> auth.uid()
    and char_length(btrim(q)) >= 2
    and p.full_name ilike '%' || replace(replace(btrim(q), '%', ''), '_', '') || '%'
  order by p.full_name limit 20;
$$;


--
-- Name: set_recovery_email(text); Type: FUNCTION; Schema: phase1_private; Owner: -
--

CREATE FUNCTION phase1_private.set_recovery_email(new_email text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $_$
declare v text := lower(nullif(btrim(new_email), ''));
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  if v is null or v !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' or length(v) > 120 then
    raise exception 'Please enter a valid email address';
  end if;
  insert into public.account_recovery (user_id, email) values (auth.uid(), v)
  on conflict (user_id) do update set email = excluded.email, updated_at = now();
end;
$_$;


--
-- Name: set_role(uuid, text); Type: FUNCTION; Schema: phase1_private; Owner: -
--

CREATE FUNCTION phase1_private.set_role(target uuid, new_role text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
begin
  if not public.can_assign_role(auth.uid(), target, new_role) then
    raise exception 'Not allowed to assign this role';
  end if;
  if target = auth.uid() then
    raise exception 'You cannot change your own role';
  end if;
  update public.profiles set role = new_role where id = target;
end
$$;


--
-- Name: set_verified_recovery_hmac(); Type: FUNCTION; Schema: phase1_private; Owner: -
--

CREATE FUNCTION phase1_private.set_verified_recovery_hmac() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
begin
  new.email := phase1_private.normalize_recovery_email(new.email);
  new.email_key := phase1_private.recovery_email_key(new.email);
  new.email_hmac := phase1_private.recovery_email_lookup_hmac(new.email);
  return new;
end;
$$;


--
-- Name: staff(public.profiles); Type: FUNCTION; Schema: phase1_private; Owner: -
--

CREATE FUNCTION phase1_private.staff(p public.profiles) RETURNS boolean
    LANGUAGE sql IMMUTABLE
    SET search_path TO ''
    AS $$
  select coalesce(
    p.role in ('staff', 'lecturer')
    or lower(p.level) = 'staff'
    or nullif(btrim(p.staff_id), '') is not null,
    false)
$$;


--
-- Name: staff_applicant(uuid); Type: FUNCTION; Schema: phase1_private; Owner: -
--

CREATE FUNCTION phase1_private.staff_applicant(u uuid) RETURNS text
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$declare d text;begin select lower(trim(department)) into d from public.profiles p where id=u and status in ('pending','rejected') and phase1_private.staff(p) for update;if nullif(d,'') is null then raise exception 'Pending staff account required';end if;return d;end$$;


--
-- Name: staff_starts_pending(); Type: FUNCTION; Schema: phase1_private; Owner: -
--

CREATE FUNCTION phase1_private.staff_starts_pending() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$begin if phase1_private.staff(new) and new.status='approved' then raise exception 'Staff applications must be reviewed';end if;return new;end$$;


--
-- Name: start_dm(uuid); Type: FUNCTION; Schema: phase1_private; Owner: -
--

CREATE FUNCTION phase1_private.start_dm(other uuid) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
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
$$;


--
-- Name: stub_recovery_part(text); Type: FUNCTION; Schema: phase1_private; Owner: -
--

CREATE FUNCTION phase1_private.stub_recovery_part(part text) RETURNS text
    LANGUAGE sql IMMUTABLE
    SET search_path TO ''
    AS $$
  select case
    when part is null or part = '' then '***'
    when length(part) <= 2 then left(part, 1) || '***'
    else left(part, 2) || '***'
  end
$$;


--
-- Name: support_requests_rate_limit(); Type: FUNCTION; Schema: phase1_private; Owner: -
--

CREATE FUNCTION phase1_private.support_requests_rate_limit() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
begin
  perform phase1_private.hit_rate_limit('support_requests_insert');
  return null;
end;
$$;


--
-- Name: FUNCTION support_requests_rate_limit(); Type: COMMENT; Schema: phase1_private; Owner: -
--

COMMENT ON FUNCTION phase1_private.support_requests_rate_limit() IS 'TEMPORARY - drop when the support-request Edge Function replaces anon insert';


--
-- Name: tag_invited_applicant(); Type: FUNCTION; Schema: phase1_private; Owner: -
--

CREATE FUNCTION phase1_private.tag_invited_applicant() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $_$
declare value text;begin
 if new.status='pending' and new.role='student' and nullif(new.staff_id,'') is null then
 select raw_user_meta_data->>'entry_invite' into value from auth.users where id=new.id;
 if value ~* '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' then
 insert into phase1_private.entry_referrals select new.id,i.rep,i.dept from phase1_private.rep_invites i where i.token=value::uuid and public.entry_invite_department(i.token)=new.department on conflict(applicant) do nothing;
 end if;end if;return new;
end $_$;


--
-- Name: toggle_confession_upvote(uuid); Type: FUNCTION; Schema: phase1_private; Owner: -
--

CREATE FUNCTION phase1_private.toggle_confession_upvote(p_confession_id uuid) RETURNS TABLE(upvoted boolean, upvote_count bigint)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_uid uuid := auth.uid();
  v_voted boolean;
  v_count bigint;
begin
  if v_uid is null then
    raise exception 'Not signed in';
  end if;
  if not public.is_approved() then
    raise exception 'Account not approved';
  end if;
  perform 1 from public.confessions c
   where c.id = p_confession_id and c.status = 'approved'
     for update;
  if not found then
    raise exception 'Confession not found';
  end if;

  delete from public.confession_upvotes u
  where u.confession_id = p_confession_id and u.user_id = v_uid;
  if found then
    v_voted := false;
  else
    insert into public.confession_upvotes (confession_id, user_id)
    values (p_confession_id, v_uid);
    v_voted := true;
  end if;

  select count(*) into v_count
  from public.confession_upvotes
  where confession_id = p_confession_id;
  return query select v_voted, v_count;
end;
$$;


--
-- Name: toggle_message_reaction(uuid, text); Type: FUNCTION; Schema: phase1_private; Owner: -
--

CREATE FUNCTION phase1_private.toggle_message_reaction(p_message_id uuid, p_emoji text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_uid uuid := auth.uid();
  m public.messages%rowtype;
  v_current jsonb;
  v_next jsonb;
begin
  if v_uid is null then
    raise exception 'Not signed in';
  end if;
  if p_emoji is null or char_length(p_emoji) < 1 or char_length(p_emoji) > 16 then
    raise exception 'Invalid reaction';
  end if;
  select * into m from public.messages where id = p_message_id for update;
  if not found then
    raise exception 'Message not found';
  end if;
  if not public.can_access_chat(m.chat_id) then
    raise exception 'You do not have access to this chat';
  end if;

  v_current := case
    when m.reactions is null or jsonb_typeof(m.reactions) <> 'object' then '{}'::jsonb
    else m.reactions
  end;
  if v_current ->> v_uid::text = p_emoji then
    v_next := v_current - v_uid::text;
  else
    v_next := jsonb_set(v_current, array[v_uid::text], to_jsonb(p_emoji), true);
  end if;
  update public.messages set reactions = v_next where id = p_message_id;
  return v_next;
end;
$$;


--
-- Name: toggle_message_star(uuid); Type: FUNCTION; Schema: phase1_private; Owner: -
--

CREATE FUNCTION phase1_private.toggle_message_star(p_message_id uuid) RETURNS boolean
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_uid uuid := auth.uid();
  m public.messages%rowtype;
begin
  if v_uid is null then
    raise exception 'Not signed in';
  end if;
  select * into m from public.messages where id = p_message_id for update;
  if not found then
    raise exception 'Message not found';
  end if;
  if not public.can_access_chat(m.chat_id) then
    raise exception 'You do not have access to this chat';
  end if;

  if v_uid = any(coalesce(m.starred_by, '{}'::uuid[])) then
    update public.messages
       set starred_by = array_remove(starred_by, v_uid)
     where id = p_message_id;
    return false;
  end if;
  update public.messages
     set starred_by = array_append(coalesce(starred_by, '{}'::uuid[]), v_uid)
   where id = p_message_id;
  return true;
end;
$$;


--
-- Name: update_own_pending_details(text, text); Type: FUNCTION; Schema: phase1_private; Owner: -
--

CREATE FUNCTION phase1_private.update_own_pending_details(p_department text, p_level text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_dept text := nullif(btrim(coalesce(p_department, '')), '');
  v_level text := nullif(btrim(coalesce(p_level, '')), '');
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  if v_dept is null or length(v_dept) < 2 then raise exception 'Please select your department'; end if;
  if v_level is null then raise exception 'Please select your level'; end if;
  update public.profiles
  set department = v_dept, level = v_level, updated_at = now()
  where id = auth.uid() and status = 'pending';
  if not found then
    raise exception 'Only pending accounts can be edited here';
  end if;
end;
$$;


--
-- Name: validate_proof_link(); Type: FUNCTION; Schema: phase1_private; Owner: -
--

CREATE FUNCTION phase1_private.validate_proof_link() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
begin
 if new.id_card_path is distinct from old.id_card_path and new.id_card_path is not null and
 (new.status not in ('pending','rejected') or split_part(new.id_card_path,'/',1)<>new.id::text or not exists(select from storage.objects where bucket_id='id-cards' and name=new.id_card_path)) then raise exception 'Proof not available for this submission'; end if;
 return new;
end $$;


--
-- Name: verify_alumni_account(); Type: FUNCTION; Schema: phase1_private; Owner: -
--

CREATE FUNCTION phase1_private.verify_alumni_account() RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare v_deadline timestamptz;
begin
  select verify_deadline into v_deadline
    from public.profiles
   where id = auth.uid() and is_alumni = true and expires_at is null;

  if v_deadline is null then
    raise exception 'No pending verification for this account';
  end if;
  if v_deadline < now() then
    raise exception 'Verification window has closed';
  end if;

  update public.profiles
     set alumni_verified_at = now(),
         verify_deadline = null
   where id = auth.uid();

  return jsonb_build_object('verified', true, 'verified_at', now());
end;
$$;


--
-- Name: vote_on_poll(uuid, integer); Type: FUNCTION; Schema: phase1_private; Owner: -
--

CREATE FUNCTION phase1_private.vote_on_poll(p_message_id uuid, p_option_index integer) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_uid uuid := auth.uid();
  m public.messages%rowtype;
  v_meta jsonb;
  v_votes jsonb;
begin
  if v_uid is null then
    raise exception 'Not signed in';
  end if;
  select * into m from public.messages where id = p_message_id for update;
  if not found then
    raise exception 'Message not found';
  end if;
  if not public.can_access_chat(m.chat_id) then
    raise exception 'You do not have access to this chat';
  end if;

  begin
    v_meta := m.content::jsonb;
    if jsonb_typeof(v_meta) is distinct from 'object' then
      raise exception 'poll';
    end if;
  exception when others then
    raise exception 'This message is not a poll';
  end;
  if jsonb_typeof(v_meta -> 'pollOptions') <> 'array'
     or jsonb_array_length(v_meta -> 'pollOptions') = 0 then
    raise exception 'This message is not a poll';
  end if;
  if p_option_index < 0 or p_option_index >= jsonb_array_length(v_meta -> 'pollOptions') then
    raise exception 'Invalid poll option';
  end if;

  v_votes := case
    when jsonb_typeof(v_meta -> 'pollVotes') <> 'object' then '{}'::jsonb
    else v_meta -> 'pollVotes'
  end;
  v_votes := v_votes || jsonb_build_object(v_uid::text, p_option_index);
  v_meta := v_meta || jsonb_build_object('__gsu', 1, 'pollVotes', v_votes);
  update public.messages set content = v_meta::text where id = p_message_id;
end;
$$;


--
-- Name: wake_review_decision_email(); Type: FUNCTION; Schema: phase1_private; Owner: -
--

CREATE FUNCTION phase1_private.wake_review_decision_email() RETURNS bigint
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'pg_catalog', 'phase1_private'
    AS $$
declare
  worker_url text;
  worker_token text;
  request_id bigint;
begin
  select decrypted_secret
    into worker_url
    from vault.decrypted_secrets
   where name = 'review_decision_worker_url'
   order by created_at desc
   limit 1;

  select decrypted_secret
    into worker_token
    from vault.decrypted_secrets
   where name = 'review_decision_worker_token'
   order by created_at desc
   limit 1;

  if nullif(worker_url, '') is null or nullif(worker_token, '') is null then
    raise exception using
      errcode = '55000',
      message = 'Review decision email worker Vault configuration is missing.';
  end if;

  select net.http_post(
    url := worker_url,
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' || worker_token,
      'Content-Type', 'application/json'
    ),
    body := '{"source":"cron"}'::jsonb,
    timeout_milliseconds := 10000
  ) into request_id;

  return request_id;
end;
$$;


--
-- Name: witness_ok(uuid, text); Type: FUNCTION; Schema: phase1_private; Owner: -
--

CREATE FUNCTION phase1_private.witness_ok(w uuid, d text) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$select exists(select from public.profiles p join phase1_private.staff_verified v on v.account=p.id where p.id=w and phase1_private.staff(p) and p.role not in ('class_rep','dept_helper') and p.status='approved' and (p.expires_at is null or p.expires_at>now()) and lower(trim(p.department))=d and v.department=d)$$;


--
-- Name: accept_chat_invite(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.accept_chat_invite(p_invite uuid) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_invite public.chat_invites%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Sign in to respond to invitations.';
  end if;

  select * into v_invite
  from public.chat_invites
  where id = p_invite and user_id = auth.uid()
  for update;

  if v_invite.id is null then
    raise exception 'That invitation is no longer available.';
  end if;
  if v_invite.status <> 'pending' then
    raise exception 'You have already responded to this invitation.';
  end if;
  if not exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.status = 'approved'
  ) then
    raise exception 'Your account needs to be approved before you can join a group.';
  end if;

  insert into public.chat_members (chat_id, user_id)
  values (v_invite.chat_id, auth.uid())
  on conflict do nothing;

  update public.chat_invites
  set status = 'accepted', responded_at = now()
  where id = v_invite.id;

  return v_invite.chat_id;
end;
$$;


--
-- Name: acknowledge_notice(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.acknowledge_notice(p_notice uuid) RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_approved boolean;
  v_expires timestamptz;
  v_count integer;
begin
  if not coalesce(public.is_approved(), false) then
    raise exception 'Only approved accounts can acknowledge a notice' using errcode = '42501';
  end if;

  select a.approval_status = 'approved', a.expires_at
    into v_approved, v_expires
    from public.announcements a
   where a.id = p_notice;

  if v_approved is null then
    raise exception 'That notice does not exist' using errcode = 'P0002';
  end if;

  if not v_approved or v_expires is null or v_expires <= now() then
    raise exception 'That notice is not open for acknowledgement' using errcode = '22023';
  end if;

  insert into public.notice_acknowledgements (notice_id, user_id)
  values (p_notice, auth.uid())
  on conflict (notice_id, user_id) do nothing;

  select count(*)::int into v_count
    from public.notice_acknowledgements
   where notice_id = p_notice;

  return v_count;
end
$$;


--
-- Name: active_app_session(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.active_app_session() RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
 select exists(select from auth.sessions s where s.user_id=auth.uid() and s.id=nullif(auth.jwt()->>'session_id','')::uuid)
$$;


--
-- Name: actor_scope(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.actor_scope(p_user uuid DEFAULT NULL::uuid) RETURNS TABLE(tier text, value text)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select r.scope_tier,
         case r.scope_tier
           when 'faculty' then lower(btrim(coalesce(p.faculty, '')))
           when 'department' then lower(btrim(coalesce(p.department, '')))
           when 'level' then lower(btrim(coalesce(p.level, '')))
           else null
         end
    from public.profiles p
    join public.capability_roles r on r.role = p.role
   where p.id = coalesce(p_user, (select auth.uid()))
     and p.status = 'approved'
   limit 1
$$;


--
-- Name: add_creator_as_member(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.add_creator_as_member() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
begin
  if new.created_by is not null then
    insert into public.chat_members (chat_id, user_id) values (new.id, new.created_by) on conflict do nothing;
  end if;
  return new;
end;
$$;


--
-- Name: admin_expire_user(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.admin_expire_user(p_user_id uuid) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $_$begin if not public.is_admin() then raise exception 'Approved account required'; end if; return phase1_private.admin_expire_user($1); end$_$;


--
-- Name: admin_set_alumni_exempt(uuid, boolean); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.admin_set_alumni_exempt(p_user_id uuid, p_exempt boolean) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $_$begin if not public.is_admin() then raise exception 'Approved account required'; end if; return phase1_private.admin_set_alumni_exempt($1,$2); end$_$;


--
-- Name: admin_set_department(uuid, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.admin_set_department(target uuid, new_department text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $_$begin if not public.is_admin() then raise exception 'Approved account required'; end if; perform phase1_private.admin_set_department($1,$2); end$_$;


--
-- Name: admin_set_session(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.admin_set_session(new_end_year integer) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $_$begin if not public.is_admin() then raise exception 'Approved account required'; end if; return phase1_private.admin_set_session($1); end$_$;


--
-- Name: administrative_decision(uuid, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.administrative_decision(target uuid, decision text, reason text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$declare p public.profiles;begin
 if not public.elevated_workspace_access() or target=auth.uid() then raise exception 'Not authorized';end if;
 if decision is null or decision not in ('approved','rejected','pending','suspended') or reason is null or length(trim(reason)) not between 1 and 500 then raise exception 'Decision and reason required';end if;
 select * into strict p from public.profiles where id=target for update;
 update public.profiles set status=decision,rejection_reason=case when decision in ('rejected','suspended') then trim(reason) end,assigned_reviewer_id=auth.uid(),updated_at=now() where id=target;
 insert into phase1_private.account_overrides(actor,target,prior,decision,reason) values(auth.uid(),target,p.status,decision,trim(reason));end$$;


--
-- Name: anonymize_expired_accounts(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.anonymize_expired_accounts() RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare n int;
begin
  delete from public.account_recovery
   where user_id in (
     select id from public.profiles
      where expires_at is not null
        and expires_at < now() - interval '90 days'
        and anonymized_at is null
   );

  update public.profiles
     set full_name = 'Former student',
         phone = null,
         anonymized_at = now()
   where expires_at is not null
     and expires_at < now() - interval '90 days'
     and anonymized_at is null;
  get diagnostics n = row_count;
  return n;
end;
$$;


--
-- Name: answer_staff_vouch(uuid, boolean); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.answer_staff_vouch(request uuid, confirm boolean) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$declare u uuid; d text;begin
 if not public.is_approved() or confirm is null then raise exception 'Not authorized';end if;
 select applicant into strict u from phase1_private.staff_vouches where request_id=request and witness=auth.uid();d:=phase1_private.staff_applicant(u);
 update phase1_private.staff_vouches set decision=case when confirm then 'confirmed' else 'declined' end where request_id=request and witness=auth.uid() and decision='requested' and department=d and phase1_private.witness_ok(auth.uid(),d);if not found then raise exception 'Request no longer available';end if;
 if confirm then update public.profiles set status='pending',rejection_reason=null where id=u and status='rejected';end if;
 insert into public.entry_changes values(u,clock_timestamp()) on conflict(user_id) do update set changed_at=excluded.changed_at;end$$;


--
-- Name: apply_scoped_approval(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.apply_scoped_approval() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_actor uuid;
  v_role text;
  v_audience_value text;
  v_scope_changed boolean;
  v_row jsonb := to_jsonb(new);
begin
  -- Trigger records only expose the columns on their own table. Reading both
  -- NEW.author_id and NEW.uploaded_by through COALESCE still dereferences the
  -- missing field and raises `record "new" has no field ...`. JSON extraction
  -- is table-safe and the explicit table check fails closed on accidental use.
  if tg_table_schema <> 'public' then
    raise exception 'Scoped approval trigger is attached to an unsupported table';
  elsif tg_table_name = 'announcements' then
    v_actor := nullif(v_row ->> 'author_id', '')::uuid;
    v_audience_value := nullif(v_row ->> 'audience_value', '');
  elsif tg_table_name = 'resources' then
    v_actor := nullif(v_row ->> 'uploaded_by', '')::uuid;
    v_audience_value := null;
  else
    raise exception 'Scoped approval trigger is attached to an unsupported table';
  end if;

  select p.role into v_role
    from public.profiles p
   where p.id = v_actor;

  new.scope_tier := coalesce(nullif(btrim(new.scope_tier), ''), 'department');
  if new.scope_tier not in ('global', 'faculty', 'department', 'level') then
    raise exception 'Choose a valid scope tier';
  end if;

  if new.scope_tier = 'global' then
    new.target_faculty := null;
    new.target_department := null;
    new.target_level := null;
  elsif new.scope_tier = 'faculty' then
    new.target_faculty := nullif(btrim(coalesce(new.target_faculty, v_audience_value, '')), '');
    if new.target_faculty is null and v_role is not null then
      select d.faculty into new.target_faculty
        from public.departments d
       where lower(btrim(d.name)) = lower(btrim(coalesce(
         (select p.department from public.profiles p where p.id = v_actor),
         ''
       )));
    end if;
    new.target_department := null;
    new.target_level := null;
  elsif new.scope_tier = 'department' then
    new.target_faculty := nullif(btrim(coalesce(new.target_faculty, '')), '');
    new.target_department := nullif(btrim(coalesce(
      new.target_department,
      v_audience_value,
      (select p.department from public.profiles p where p.id = v_actor),
      ''
    )), '');
    new.target_level := null;
    if new.target_faculty is null then
      select d.faculty into new.target_faculty
        from public.departments d
       where lower(btrim(d.name)) = lower(btrim(coalesce(new.target_department, '')));
    end if;
  else
    new.target_department := nullif(btrim(coalesce(
      new.target_department,
      (select p.department from public.profiles p where p.id = v_actor),
      ''
    )), '');
    new.target_level := nullif(btrim(coalesce(
      new.target_level,
      v_audience_value,
      (select p.level from public.profiles p where p.id = v_actor),
      ''
    )), '');
    if new.target_department is null or new.target_level is null then
      raise exception 'Choose a department and level for this item';
    end if;
    select d.faculty into new.target_faculty
      from public.departments d
     where lower(btrim(d.name)) = lower(btrim(new.target_department));
  end if;

  if new.scope_tier = 'faculty' and new.target_faculty is null then
    raise exception 'Choose a faculty for this item';
  end if;
  if new.scope_tier = 'department' and new.target_department is null then
    raise exception 'Choose a department for this item';
  end if;

  if tg_table_name = 'announcements' then
    new.audience_kind := case new.scope_tier
      when 'global' then 'school' else new.scope_tier end;
    new.audience_value := case new.scope_tier
      when 'global' then null
      when 'faculty' then new.target_faculty
      when 'department' then new.target_department
      else new.target_level end;
    new.author_role := coalesce(v_role, new.author_role);
  end if;

  v_scope_changed := tg_op = 'INSERT';
  if tg_op = 'UPDATE' then
    v_scope_changed := new.scope_tier is distinct from old.scope_tier
      or new.target_faculty is distinct from old.target_faculty
      or new.target_department is distinct from old.target_department
      or new.target_level is distinct from old.target_level;
  end if;

  if v_scope_changed then
    if public.scoped_publish_instant(
      v_actor,
      new.scope_tier,
      new.target_faculty,
      new.target_department,
      new.target_level
    ) then
      new.approval_status := 'approved';
    else
      new.approval_status := 'pending';
    end if;
    new.reviewed_by := null;
    new.reviewed_at := null;
    new.rejection_reason := null;
    if tg_table_name = 'announcements' then
      new.status := new.approval_status;
    end if;
  end if;

  return new;
end
$$;


--
-- Name: can_access_chat(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.can_access_chat(cid uuid) RETURNS boolean
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $_$begin if public.elevated_workspace_access() then return true; end if; if not public.is_approved() then return false; end if; return phase1_private.can_access_chat($1); end$_$;


--
-- Name: can_assign_role(uuid, uuid, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.can_assign_role(actor_id uuid, target_id uuid, new_role text) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select public.can_manage_user(actor_id, target_id)
     and exists (select 1 from public.profiles target where target.id = target_id)
     and case (select role from public.profiles where id = actor_id)
           when 'founder' then
             new_role in ('founder','faculty_admin','lecturer','dept_admin','class_rep','student','alumni')
           when 'faculty_admin' then
             new_role in ('lecturer','dept_admin','class_rep','student','alumni')
           when 'dept_admin' then
             new_role in ('class_rep','student','alumni')
           else false
         end
$$;


--
-- Name: can_invite_to_chat(uuid, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.can_invite_to_chat(p_chat uuid, p_user uuid) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select exists (
    select 1 from public.chats c
    where c.id = p_chat and c.created_by = auth.uid()
  ) and exists (
    select 1 from public.profiles p
    where p.id = p_user and p.status = 'approved'
  )
$$;


--
-- Name: can_manage_user(uuid, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.can_manage_user(actor_id uuid, target_id uuid) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select case
    when actor_id is null or target_id is null or actor_id = target_id then false
    else exists (
      select 1
        from public.profiles actor
        join public.profiles target on target.id = target_id
       where actor.id = actor_id
         and actor.status = 'approved'
         and case actor.role
               when 'founder' then true
               when 'faculty_admin' then
                 target.role in ('lecturer','dept_admin','class_rep','student','alumni')
                 and nullif(btrim(actor.faculty), '') is not null
                 and lower(btrim(actor.faculty)) = lower(btrim(coalesce(target.faculty, '')))
               when 'dept_admin' then
                 target.role in ('class_rep','student','alumni')
                 and nullif(btrim(actor.department), '') is not null
                 and lower(btrim(actor.department)) = lower(btrim(coalesce(target.department, '')))
               when 'class_rep' then
                 target.role = 'student'
                 and target.status = 'pending'
                 and nullif(btrim(actor.department), '') is not null
                 and nullif(btrim(actor.level), '') is not null
                 and lower(btrim(actor.department)) = lower(btrim(coalesce(target.department, '')))
                 and lower(btrim(actor.level)) = lower(btrim(coalesce(target.level, '')))
               else false
             end
    )
  end
$$;


--
-- Name: can_moderate_user(uuid, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.can_moderate_user(actor_id uuid, target_id uuid) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select public.can_manage_user(actor_id, target_id)
      or exists (
        select 1
          from public.profiles actor
          join public.profiles target on target.id = target_id
         where actor.id = actor_id
           and actor.status = 'approved'
           and actor.role = 'class_rep'
           and nullif(btrim(actor.department), '') is not null
           and lower(btrim(actor.department)) = lower(btrim(coalesce(target.department, '')))
           and nullif(btrim(actor.level), '') is not null
           and lower(btrim(actor.level)) = lower(btrim(coalesce(target.level, '')))
      )
      or exists (
        select 1
          from public.profiles target
         where target.id = target_id
           and target.role in ('student', 'alumni', 'class_rep')
           and public.has_capability('chat.moderate', 'department', target.department, actor_id)
           and public.has_capability('chat.moderate', 'level', target.level, actor_id)
      )
$$;


--
-- Name: can_post_chat(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.can_post_chat(cid uuid) RETURNS boolean
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $_$begin if public.elevated_workspace_access() then return true; end if; if not public.is_approved() then return false; end if; return phase1_private.can_post_chat($1); end$_$;


--
-- Name: can_review(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.can_review(target uuid) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$select public.is_approved() and exists(select from public.profiles p join public.profiles me on me.id=auth.uid() where p.id=target and p.id<>me.id and p.status='pending' and (public.elevated_workspace_access() or phase1_private.evidence(p) is not null) and (public.is_admin() or (not phase1_private.staff(p) and p.role='student' and p.matric_no is not null and nullif(lower(trim(me.department)),'')=lower(trim(p.department)) and (me.role='dept_helper' or (me.role='class_rep' and exists(select from phase1_private.cohorts a join phase1_private.cohorts b on a.department=b.department and a.level=b.level where a.user_id=me.id and b.user_id=p.id and a.department=lower(trim(p.department))))))))$$;


--
-- Name: can_review_notice(text, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.can_review_notice(p_kind text, p_value text, p_author_department text) RETURNS boolean
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  me record;
  v_tier text;
begin
  if not public.is_approved() then
    return false;
  end if;

  v_tier := case
    when coalesce(p_kind, '') = 'school' then 'global'
    when coalesce(p_kind, '') in ('global', 'faculty', 'department', 'level') then p_kind
    else 'department'
  end;

  if public.has_any_capability(
       array['notice.review', 'materials.review'],
       v_tier,
       case v_tier
         when 'faculty' then p_value
         when 'department' then coalesce(p_author_department, p_value)
         when 'level' then p_value
       end
     ) then
    return true;
  end if;

  -- The stored-role ladder mirrors scoped_publish_instant(): an admin reviews
  -- inside the scope they may publish to, never above it. The old body named
  -- 'admin'/'staff'/'dept_helper', none of which exist on profiles any more, so
  -- it let a lecturer review a campus notice while refusing every real admin.
  select role, faculty, department, level into me from public.profiles where id = (select auth.uid());

  if me.role = 'founder' then
    return true;
  end if;

  if me.role = 'faculty_admin' then
    return nullif(btrim(coalesce(me.faculty, '')), '') is not null
      and case v_tier
        when 'faculty' then lower(btrim(coalesce(p_value, ''))) = lower(btrim(me.faculty))
        when 'department' then
          public.department_faculty(p_value) is not distinct from lower(btrim(me.faculty))
        when 'level' then
          public.department_faculty(coalesce(p_author_department, p_value))
            is not distinct from lower(btrim(me.faculty))
        else false
      end;
  end if;

  if me.role in ('dept_admin', 'lecturer') then
    return nullif(btrim(coalesce(me.department, '')), '') is not null
      and case v_tier
        when 'department' then lower(btrim(coalesce(p_value, ''))) = lower(btrim(me.department))
        when 'level' then
          lower(btrim(coalesce(p_author_department, ''))) = lower(btrim(me.department))
        else false
      end;
  end if;

  if me.role = 'class_rep' then
    return v_tier = 'level'
      and lower(btrim(coalesce(p_value, ''))) = lower(btrim(coalesce(me.level, '')))
      and lower(btrim(coalesce(p_author_department, ''))) = lower(btrim(coalesce(me.department, '')));
  end if;

  return false;
end;
$$;


--
-- Name: can_review_scoped_item(text, text, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.can_review_scoped_item(p_tier text, p_faculty text, p_department text, p_level text) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select public.has_any_capability(
           array['notice.review', 'materials.review'],
           p_tier,
           case p_tier
             when 'faculty' then p_faculty
             when 'department' then p_department
             when 'level' then p_level
           end
         )
         or public.scoped_publish_instant((select auth.uid()), p_tier, p_faculty, p_department, p_level)
$$;


--
-- Name: can_submit_notice(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.can_submit_notice() RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select public.is_approved() and (
    public.has_any_capability(array[
      'notice.publish.global',
      'notice.publish.faculty',
      'notice.publish.department',
      'notice.publish.level'
    ])
    or exists (
      select 1 from public.profiles p
       where p.id = (select auth.uid())
         and p.status = 'approved'
         and p.role in ('founder', 'faculty_admin', 'lecturer', 'dept_admin', 'class_rep')
    )
  )
$$;


--
-- Name: can_use_anonymous_pilot(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.can_use_anonymous_pilot() RETURNS boolean
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
begin
  return public.is_approved();
end $$;


--
-- Name: check_own_entry(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.check_own_entry() RETURNS jsonb
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$select to_jsonb(p)||jsonb_build_object('proof_method',phase1_private.evidence(p),'vouch_state',(select decision from phase1_private.staff_vouches where applicant=p.id),'id_card_path',case when exists(select from storage.objects where bucket_id='id-cards' and name=p.id_card_path and split_part(name,'/',1)=p.id::text) then p.id_card_path end) from public.profiles p where p.id=auth.uid() and public.active_app_session()$$;


--
-- Name: claim_review_decision_emails(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.claim_review_decision_emails(p_limit integer DEFAULT 25) RETURNS TABLE(job_id bigint, event_key uuid, decision text, recovery_email text, first_name text, login_label text, attempt_no integer)
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO ''
    AS $$
  with expired as (
    update phase1_private.review_decision_email_outbox q
    set failed_at = clock_timestamp(),
        claimed_at = null,
        next_attempt_at = 'infinity'::timestamptz,
        last_failure_code = 'idempotency_window_expired'
    where q.sent_at is null
      and q.skipped_at is null
      and q.failed_at is null
      and q.first_attempt_at is not null
      and q.first_attempt_at <= clock_timestamp() - interval '25 minutes'
    returning q.id
  ), due as (
    select q.id
    from phase1_private.review_decision_email_outbox q
    where q.sent_at is null
      and q.skipped_at is null
      and q.failed_at is null
      and q.next_attempt_at <= clock_timestamp()
      and q.attempt_count < 4
      and (q.claimed_at is null or q.claimed_at < clock_timestamp() - interval '5 minutes')
      and not exists (select 1 from expired e where e.id = q.id)
    order by q.next_attempt_at, q.id
    for update skip locked
    limit least(greatest(coalesce(p_limit, 25), 1), 50)
  ), claimed as (
    update phase1_private.review_decision_email_outbox q
    set claimed_at = clock_timestamp(),
        first_attempt_at = coalesce(q.first_attempt_at, clock_timestamp()),
        attempt_count = q.attempt_count + 1
    from due
    where q.id = due.id
    returning q.id, q.event_key, q.user_id, q.decision, q.attempt_count
  )
  select
    c.id,
    c.event_key,
    c.decision,
    v.email,
    coalesce(nullif(split_part(btrim(p.full_name), ' ', 1), ''), 'there'),
    case when nullif(btrim(p.staff_id), '') is not null then 'staff ID' else 'matric number' end,
    c.attempt_count
  from claimed c
  join public.profiles p on p.id = c.user_id
  left join phase1_private.verified_recovery v on v.user_id = c.user_id
  order by c.id
$$;


--
-- Name: FUNCTION claim_review_decision_emails(p_limit integer); Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON FUNCTION public.claim_review_decision_emails(p_limit integer) IS 'Service-role worker claim. Resolves the current private verified recovery inbox only after claiming; never exposes rejection reasons, proof, or reviewer data.';


--
-- Name: clear_id_card_on_approval(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.clear_id_card_on_approval() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$ begin if new.status = 'approved' and old.status is distinct from 'approved' then new.id_card_path := null; end if; return new; end; $$;


--
-- Name: client_errors_recent(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.client_errors_recent(p_limit integer DEFAULT 50) RETURNS TABLE(id bigint, created_at timestamp with time zone, kind text, message text, stack text, route text, release text, user_agent text)
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$ begin if not coalesce(public.is_founder(), false) then raise exception 'Not authorized to read crash reports' using errcode = '42501'; end if; return query select e.id, e.created_at, e.kind, e.message, e.stack, e.route, e.release, e.user_agent from public.client_errors e order by e.created_at desc, e.id desc limit least(greatest(coalesce(p_limit, 50), 1), 200); end $$;


--
-- Name: complete_review_decision_email(bigint, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.complete_review_decision_email(p_job_id bigint, p_outcome text, p_failure_code text DEFAULT NULL::text) RETURNS text
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $_$
declare
  v_state text;
  v_code text := lower(coalesce(p_failure_code, 'provider_error'));
begin
  if p_outcome = 'sent' then
    update phase1_private.review_decision_email_outbox q
    set sent_at = clock_timestamp(),
        claimed_at = null,
        next_attempt_at = 'infinity'::timestamptz,
        last_failure_code = null
    where q.id = p_job_id
      and q.claimed_at is not null
      and q.sent_at is null and q.skipped_at is null and q.failed_at is null;
    if found then return 'sent'; end if;
  elsif p_outcome = 'skipped' then
    update phase1_private.review_decision_email_outbox q
    set skipped_at = clock_timestamp(),
        claimed_at = null,
        next_attempt_at = 'infinity'::timestamptz,
        last_failure_code = null
    where q.id = p_job_id
      and q.claimed_at is not null
      and q.sent_at is null and q.skipped_at is null and q.failed_at is null;
    if found then return 'skipped'; end if;
  elsif p_outcome = 'failed' then
    if v_code !~ '^[a-z0-9_-]{1,40}$' then
      v_code := 'provider_error';
    end if;
    update phase1_private.review_decision_email_outbox q
    set failure_count = q.failure_count + 1,
        last_failure_code = v_code,
        claimed_at = null,
        failed_at = case when q.attempt_count >= 4 then clock_timestamp() end,
        next_attempt_at = case q.attempt_count
          when 1 then clock_timestamp() + interval '2 minutes'
          when 2 then clock_timestamp() + interval '5 minutes'
          when 3 then clock_timestamp() + interval '10 minutes'
          else 'infinity'::timestamptz
        end
    where q.id = p_job_id
      and q.claimed_at is not null
      and q.sent_at is null and q.skipped_at is null and q.failed_at is null
    returning case when q.failed_at is null then 'retry' else 'failed' end
    into v_state;
    return v_state;
  else
    raise exception 'Invalid review email outcome';
  end if;

  return null;
end
$_$;


--
-- Name: confession_author(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.confession_author(cid uuid) RETURNS uuid
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $_$begin if not public.is_approved() then raise exception 'Approved account required'; end if; return phase1_private.confession_author($1); end$_$;


--
-- Name: confession_comment_counts(uuid[]); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.confession_comment_counts(p_posts uuid[]) RETURNS TABLE(post_id uuid, approved_count bigint)
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
begin
  if not public.is_approved() then raise exception 'Approved account required'; end if;
  return query
    select c.post_id, count(*)::bigint
    from phase1_private.confession_comments c
    where c.post_id = any(p_posts) and c.status = 'approved'
    group by c.post_id;
end $$;


--
-- Name: confirm_recovery_email(uuid, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.confirm_recovery_email(u uuid, token_hash text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $_$
declare c phase1_private.recovery_challenges; prev text; k text;
begin
  if token_hash is null or token_hash !~ '^[a-f0-9]{64}$' then
    raise exception 'Link invalid or expired';
  end if;
  select * into c from phase1_private.recovery_challenges
   where user_id = u and token_digest = token_hash
   for update;
  if not found or c.consumed_at is not null or c.expires_at <= now() then
    raise exception 'Link invalid or expired';
  end if;
  k := phase1_private.recovery_email_key(c.email);
  perform pg_advisory_xact_lock(hashtext('recovery-bind:' || k));
  if exists(select 1 from phase1_private.verified_recovery
              where email_key = k and user_id <> u) then
    raise exception 'Address already linked to another account';
  end if;
  select email into prev from phase1_private.verified_recovery where user_id = u;
  insert into phase1_private.verified_recovery (user_id, email, email_key, challenge_id)
    values (u, c.email, k, c.id)
    on conflict (user_id) do update
      set email = excluded.email, email_key = excluded.email_key,
          verified_at = now(), challenge_id = excluded.challenge_id;
  update phase1_private.recovery_challenges set consumed_at = now()
    where user_id = u and consumed_at is null;
  return jsonb_build_object('previous', prev, 'current', c.email);
end $_$;


--
-- Name: confirm_review_level(uuid, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.confirm_review_level(target uuid, confirmed_level text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $_$
declare t public.profiles; begin
 select * into strict t from public.profiles where id=target for update;
 if target=auth.uid() or confirmed_level is null or (confirmed_level <> public.graduate_level_label() and confirmed_level !~ '^[1-6]00$') then raise exception 'Invalid cohort'; end if;
 if (confirmed_level=public.graduate_level_label()) <> (t.level=public.graduate_level_label()) then raise exception 'Applicant must select their actual graduate status';end if;
 if not (public.is_admin() or (public.can_review(target) and exists(select from public.profiles where id=auth.uid() and (role='dept_helper' or (role='class_rep' and level=confirmed_level and level=t.level))))) then raise exception 'Not authorized'; end if;
 update public.profiles set level=confirmed_level where id=target;
 insert into phase1_private.cohorts values(target,lower(trim(t.department)),confirmed_level) on conflict(user_id) do update set department=excluded.department,level=excluded.level;
end $_$;


--
-- Name: consume_password_reset_rate_limit(text, text, integer, integer, integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.consume_password_reset_rate_limit(p_ip_hash text, p_identifier_hash text, p_window_seconds integer DEFAULT 900, p_ip_max integer DEFAULT 10, p_identifier_max integer DEFAULT 3) RETURNS boolean
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_now timestamptz := now();
  v_window interval := make_interval(secs => greatest(60, least(86400, coalesce(p_window_seconds, 900))));
  v_ip_count integer;
  v_id_count integer;
begin
  delete from public.password_reset_rate_limits
   where window_start < v_now - interval '1 day';

  if nullif(btrim(coalesce(p_ip_hash, '')), '') is not null then
    insert into public.password_reset_rate_limits (key, request_count, window_start, updated_at)
    values ('ip:' || p_ip_hash, 1, v_now, v_now)
    on conflict (key) do update
      set request_count = case
            when public.password_reset_rate_limits.window_start + v_window <= v_now then 1
            else public.password_reset_rate_limits.request_count + 1
          end,
          window_start = case
            when public.password_reset_rate_limits.window_start + v_window <= v_now then v_now
            else public.password_reset_rate_limits.window_start
          end,
          updated_at = v_now
    returning request_count into v_ip_count;

    if v_ip_count > greatest(1, coalesce(p_ip_max, 10)) then
      return false;
    end if;
  end if;

  if nullif(btrim(coalesce(p_identifier_hash, '')), '') is not null then
    insert into public.password_reset_rate_limits (key, request_count, window_start, updated_at)
    values ('id:' || p_identifier_hash, 1, v_now, v_now)
    on conflict (key) do update
      set request_count = case
            when public.password_reset_rate_limits.window_start + v_window <= v_now then 1
            else public.password_reset_rate_limits.request_count + 1
          end,
          window_start = case
            when public.password_reset_rate_limits.window_start + v_window <= v_now then v_now
            else public.password_reset_rate_limits.window_start
          end,
          updated_at = v_now
    returning request_count into v_id_count;

    if v_id_count > greatest(1, coalesce(p_identifier_max, 3)) then
      return false;
    end if;
  end if;

  return true;
end;
$$;


--
-- Name: consume_staff_email(uuid, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.consume_staff_email(u uuid, token_hash text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$declare d text;begin d:=phase1_private.staff_applicant(u);
 update phase1_private.staff_email set confirmed=true,digest=null where account=u and department=d and digest=token_hash and not confirmed and expires>now();if not found then raise exception 'Link expired or invalid';end if;
 update public.profiles set status='pending',rejection_reason=null where id=u and status='rejected';insert into public.entry_changes values(u,clock_timestamp()) on conflict(user_id) do update set changed_at=excluded.changed_at;end$$;


--
-- Name: decline_chat_invite(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.decline_chat_invite(p_invite uuid) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_invite public.chat_invites%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Sign in to respond to invitations.';
  end if;

  select * into v_invite
  from public.chat_invites
  where id = p_invite and user_id = auth.uid()
  for update;

  if v_invite.id is null then
    raise exception 'That invitation is no longer available.';
  end if;
  if v_invite.status <> 'pending' then
    raise exception 'You have already responded to this invitation.';
  end if;

  update public.chat_invites
  set status = 'declined', responded_at = now()
  where id = v_invite.id;
end;
$$;


--
-- Name: delete_message_for_everyone(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.delete_message_for_everyone(p_message_id uuid) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $_$begin if not public.is_approved() then raise exception 'Approved account required'; end if; perform phase1_private.delete_message_for_everyone($1); end$_$;


--
-- Name: delete_own_account(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.delete_own_account() RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$begin if not public.active_app_session() then raise exception 'Approved account required'; end if; return phase1_private.delete_own_account(); end$$;


--
-- Name: department_faculty(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.department_faculty(p_department text) RETURNS text
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select lower(btrim(d.faculty))
    from public.departments d
   where nullif(btrim(coalesce(p_department, '')), '') is not null
     and lower(btrim(d.name)) = lower(btrim(p_department))
   limit 1
$$;


--
-- Name: dept_duration(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.dept_duration(p_dept text) RETURNS integer
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select coalesce((select d.duration_years from public.departments d
                   where lower(btrim(d.name)) = lower(btrim(coalesce(p_dept, ''))) limit 1), 4);
$$;


--
-- Name: disable_push_device(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.disable_push_device(p_token text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$ begin if auth.uid() is null then raise exception 'Sign in to change push devices' using errcode = '42501'; end if; update public.push_devices set enabled = false, last_seen_at = now() where token = p_token and user_id = auth.uid(); end $$;


--
-- Name: effective_roles(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.effective_roles(p_user uuid DEFAULT NULL::uuid) RETURNS TABLE(role text, scope_tier text, scope_value text, grant_id uuid, expires_at timestamp with time zone)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  with me as (
    select p.id, p.role, p.status
      from public.profiles p
     where p.id = coalesce(p_user, (select auth.uid()))
  )
  select r.role, r.scope_tier, null::text, null::uuid, null::timestamptz
    from me
    join public.capability_roles r on r.role = me.role
   where me.status = 'approved'
  union all
  select g.role, g.scope_tier,
         nullif(lower(btrim(coalesce(g.scope_value, ''))), ''),
         g.id, g.expires_at
    from me
    join public.role_grants g on g.user_id = me.id
   where me.status = 'approved'
     and g.revoked_at is null
     and (g.expires_at is null or g.expires_at > now())
$$;


--
-- Name: elevated_workspace_access(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.elevated_workspace_access() RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$select public.is_admin() and exists(select from phase1_private.app_owner where account=auth.uid())$$;


--
-- Name: ensure_dept_chat(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.ensure_dept_chat() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $_$
declare v_dept text; v_level text; v_chat uuid; v_level_chat uuid; v_alumni_room uuid;
begin
  if new.status <> 'approved' then return new; end if;
  v_dept := nullif(btrim(coalesce(new.department, '')), '');
  if v_dept is null then return new; end if;

  insert into public.chats (name, is_group, group_type, department)
  select v_dept, true, 'department', v_dept
  where not exists (select 1 from public.chats c where c.group_type = 'department'
                    and lower(btrim(coalesce(c.department, ''))) = lower(v_dept))
  on conflict do nothing;

  select c.id into v_chat from public.chats c
   where c.group_type = 'department'
     and lower(btrim(coalesce(c.department, ''))) = lower(v_dept)
   order by c.created_at limit 1;

  v_level := nullif(btrim(coalesce(new.level, '')), '');
  if new.grad_year is not null and v_level is not null and lower(v_level) <> 'staff' then
    insert into public.chats (name, is_group, group_type, department, level, grad_year)
    values (v_dept || ' · ' || v_level || case when v_level ~ '^[0-9]+$' then 'L' else '' end,
            true, 'level', v_dept, v_level, new.grad_year)
    on conflict (lower(btrim(department)), grad_year) where group_type = 'level' do nothing;

    select c.id into v_level_chat from public.chats c
     where c.group_type = 'level'
       and lower(btrim(coalesce(c.department, ''))) = lower(v_dept)
       and c.grad_year = new.grad_year
     order by c.created_at limit 1;
  end if;

  if coalesce(new.is_alumni, false) then
    insert into public.chats (name, is_group, group_type, department, level)
    select v_dept || ' Alumni', true, 'level', v_dept, 'Alumni'
    where not exists (select 1 from public.chats c
                      where c.group_type = 'level' and c.grad_year is null
                        and lower(btrim(coalesce(c.level, ''))) = 'alumni'
                        and lower(btrim(coalesce(c.department, ''))) = lower(v_dept));

    select c.id into v_alumni_room from public.chats c
     where c.group_type = 'level' and c.grad_year is null
       and lower(btrim(coalesce(c.level, ''))) = 'alumni'
       and lower(btrim(coalesce(c.department, ''))) = lower(v_dept)
     order by c.created_at limit 1;

    v_chat := v_alumni_room;
  end if;

  begin
    if v_chat is not null then
      insert into public.chat_members (chat_id, user_id) values (v_chat, new.id) on conflict do nothing;
    end if;
    if v_level_chat is not null then
      insert into public.chat_members (chat_id, user_id) values (v_level_chat, new.id) on conflict do nothing;
    end if;
  exception when others then
    raise warning 'ensure_dept_chat membership skipped for %: %', new.id, sqlerrm;
  end;
  return new;
end;
$_$;


--
-- Name: entry_can_upload(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.entry_can_upload(object_name text) RETURNS boolean
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
begin
 if not public.active_app_session() or split_part(object_name,'/',1)<>auth.uid()::text then return false; end if;
 perform 1 from public.profiles where id=auth.uid() and status in ('pending','rejected') for share;
 return found;
end $$;


--
-- Name: entry_cleanup_ack(text[]); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.entry_cleanup_ack(paths text[]) RETURNS boolean
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$begin
 delete from phase1_private.proof_cleanup q where q.path=any(paths) and not exists(select from storage.objects where bucket_id='id-cards' and name=q.path);
 return not exists(select from phase1_private.proof_cleanup where path=any(paths));
end $$;


--
-- Name: entry_cleanup_batch(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.entry_cleanup_batch() RETURNS TABLE(path text)
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO ''
    AS $$select path from phase1_private.proof_cleanup order by queued_at,path limit 100$$;


--
-- Name: entry_cleanup_batch_approved(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.entry_cleanup_batch_approved(p_limit integer DEFAULT 100) RETURNS TABLE(path text)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select q.path
  from phase1_private.proof_cleanup q
  join public.profiles p on p.id::text = split_part(q.path, '/', 1)
  where p.status = 'approved'
  order by q.queued_at, q.path
  limit greatest(1, least(coalesce(p_limit, 100), 500));
$$;


--
-- Name: entry_config(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.entry_config() RETURNS jsonb
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  class_year int := public.graduation_class_year();
  end_year int;
begin
  if to_regprocedure('public.session_end_year()') is not null then
    end_year := public.session_end_year();
  else
    end_year := class_year + 1;
  end if;
  return jsonb_build_object(
    'graduationClassYear', class_year,
    'sessionEndYear', end_year,
    'sessionLabel', (end_year - 1)||'/'||end_year
  );
end $$;


--
-- Name: FUNCTION entry_config(); Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON FUNCTION public.entry_config() IS 'Public deployment config (graduation class year, session end year, session label). Callable by anon and authenticated so signed-out signup screens read the live cohort; reads public.app_settings, which is never granted to clients directly.';


--
-- Name: entry_invite_department(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.entry_invite_department(token uuid) RETURNS text
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $_$
 select i.dept from phase1_private.rep_invites i join public.profiles p on p.id=i.rep where i.token=$1 and i.expires>now() and p.status='approved' and p.role='class_rep' and p.department=i.dept and (p.expires_at is null or p.expires_at>now())
$_$;


--
-- Name: entry_orphan_batch(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.entry_orphan_batch(p_limit integer DEFAULT 100) RETURNS text[]
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $_$
  select coalesce(array_agg(o.name order by o.name), '{}'::text[])
  from (
    select name
    from storage.objects
    where bucket_id = 'id-cards'
      and (
        split_part(name,'/',1) !~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
        or not exists (select 1 from public.profiles p where p.id::text = split_part(name,'/',1))
      )
    order by name
    limit greatest(1, least(coalesce(p_limit, 100), 500))
  ) o;
$_$;


--
-- Name: expire_stale_notices(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.expire_stale_notices() RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare v_count integer;
begin
  if not public.is_approved() then return 0; end if;
  update public.announcements
  set status = 'declined',
      decided_at = now(),
      decline_reason = 'No reviewer decision within 7 days, so it expired. Send it again if it still matters.'
  where status = 'pending'
    and submitted_at < now() - interval '7 days';
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;


--
-- Name: founder_account(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.founder_account() RETURNS uuid
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select a.account
  from phase1_private.app_owner a
  join public.profiles p on p.id = a.account
  where p.role = 'admin'
    and p.status = 'approved'
    and p.expires_at is null
$$;


--
-- Name: get_confession_upvote_counts(uuid[]); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.get_confession_upvote_counts(p_confession_ids uuid[] DEFAULT NULL::uuid[]) RETURNS TABLE(confession_id uuid, upvote_count bigint)
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $_$begin if not public.is_approved() then raise exception 'Approved account required'; end if; return query select * from phase1_private.get_confession_upvote_counts($1); end$_$;


--
-- Name: get_my_account_status(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.get_my_account_status() RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_is_alumni boolean;
  v_deadline timestamptz;
  v_verified timestamptz;
  v_expires timestamptz;
  v_exempt boolean;
  v_status text;
begin
  select is_alumni, verify_deadline, alumni_verified_at, expires_at, is_exempt
    into v_is_alumni, v_deadline, v_verified, v_expires, v_exempt
    from public.profiles where id = auth.uid();

  if not found then
    return jsonb_build_object('status', 'no_profile');
  end if;

  -- Lazy expiry: verify window passed without verification
  if v_expires is null and v_deadline is not null and v_deadline < now() and v_verified is null then
    update public.profiles set expires_at = v_deadline where id = auth.uid();
    v_expires := v_deadline;
  end if;

  if v_expires is not null and v_expires < now() then
    v_status := 'expired';
  elsif v_is_alumni and v_deadline is not null then
    v_status := 'verify_pending';
  elsif v_is_alumni then
    v_status := 'alumni';
  else
    v_status := 'active';
  end if;

  return jsonb_build_object(
    'status', v_status,
    'is_alumni', v_is_alumni,
    'is_exempt', v_exempt,
    'verify_deadline', v_deadline,
    'alumni_verified_at', v_verified,
    'expires_at', v_expires
  );
end;
$$;


--
-- Name: gist_unmask_log(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.gist_unmask_log(p_limit integer DEFAULT 50) RETURNS TABLE(id bigint, confession_id uuid, reviewer_id uuid, reviewer_name text, reviewer_role text, reviewer_department text, reason text, accessed_at timestamp with time zone)
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
begin
  if not (
    coalesce(public.is_founder(), false)
    or public.has_capability('gist.moderate')
    or public.has_capability('admin.panel.access')
  ) then
    raise exception 'Not authorized to read the unmask log' using errcode = '42501';
  end if;

  return query
    select l.id,
           l.confession_id,
           l.reviewer_id,
           coalesce(nullif(btrim(p.full_name), ''), 'Deleted account') as reviewer_name,
           coalesce(p.role, 'unknown') as reviewer_role,
           coalesce(p.department, '') as reviewer_department,
           l.reason,
           l.accessed_at
      from phase1_private.confession_author_access_log l
      left join public.profiles p on p.id = l.reviewer_id
     order by l.accessed_at desc, l.id desc
     limit least(greatest(coalesce(p_limit, 50), 1), 200);
end
$$;


--
-- Name: FUNCTION gist_unmask_log(p_limit integer); Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON FUNCTION public.gist_unmask_log(p_limit integer) IS 'Read-only view of phase1_private.confession_author_access_log for the founder, admin-panel holders and gist.moderate holders. Never returns the anonymous author.';


--
-- Name: grad_year_for(text, integer, integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.grad_year_for(p_level text, p_dur integer, p_session integer) RETURNS integer
    LANGUAGE plpgsql IMMUTABLE
    SET search_path TO ''
    AS $_$
declare v integer;
begin
  if p_level ~* '^class of [0-9]{4}$' then
    v := substring(p_level from '[0-9]{4}')::int;
    if v >= 2005 and v < p_session then return v; end if;
    return null;
  elsif p_level ~ '^[0-9]{1,3}$' then
    v := p_level::int;
    if v % 100 = 0 and v between 100 and p_dur * 100 then
      return p_session + p_dur - v / 100;
    end if;
  end if;
  return null;
end;
$_$;


--
-- Name: graduate_level_label(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.graduate_level_label() RETURNS text
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select 'Class of '||public.graduation_class_year()
$$;


--
-- Name: graduation_class_year(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.graduation_class_year() RETURNS integer
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select coalesce(
    nullif(current_setting('gsu.graduation_class_year', true), '')::int,
    (select value::int from public.app_settings where key = 'graduation_class_year'),
    2026
  )
$$;


--
-- Name: role_grants; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.role_grants (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    role text NOT NULL,
    scope_tier text DEFAULT 'self'::text NOT NULL,
    scope_value text,
    granted_by uuid,
    granted_at timestamp with time zone DEFAULT now() NOT NULL,
    expires_at timestamp with time zone,
    reason text,
    revoked_at timestamp with time zone,
    revoked_by uuid,
    revoke_reason text,
    CONSTRAINT role_grants_scope_tier_check CHECK ((scope_tier = ANY (ARRAY['self'::text, 'level'::text, 'department'::text, 'faculty'::text, 'institution'::text, 'global'::text]))),
    CONSTRAINT role_grants_scope_value_check CHECK (
CASE
    WHEN (scope_tier = ANY (ARRAY['self'::text, 'global'::text])) THEN (scope_value IS NULL)
    ELSE (NULLIF(btrim(COALESCE(scope_value, ''::text)), ''::text) IS NOT NULL)
END),
    CONSTRAINT role_grants_window_check CHECK (((expires_at IS NULL) OR (expires_at > granted_at)))
);


--
-- Name: TABLE role_grants; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.role_grants IS 'Time-boxed, scoped capability bundles for grant-only roles. Expiry is read-time: a grant stops counting the moment expires_at passes, whatever the cleanup does.';


--
-- Name: grant_role(uuid, text, text, text, timestamp with time zone, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.grant_role(p_user uuid, p_role text, p_scope_tier text DEFAULT 'self'::text, p_scope_value text DEFAULT NULL::text, p_expires_at timestamp with time zone DEFAULT NULL::timestamp with time zone, p_reason text DEFAULT NULL::text) RETURNS public.role_grants
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_scope record;
  v_row public.role_grants;
begin
  if not public.has_capability('users.assign_role') then
    raise exception 'You cannot grant roles';
  end if;
  if p_user is null or p_user = (select auth.uid()) then
    raise exception 'You cannot grant a role to yourself';
  end if;
  if not exists (select 1 from public.profiles t where t.id = p_user) then
    raise exception 'No such account';
  end if;

  select * into v_scope from public.actor_scope() limit 1;
  if v_scope.tier is null then
    raise exception 'Your account has no scope to grant from';
  end if;
  if not public.scope_covers(v_scope.tier, v_scope.value, p_scope_tier, p_scope_value) then
    raise exception 'That scope is wider than your own';
  end if;
  if p_expires_at is not null and p_expires_at <= now() then
    raise exception 'Expiry must be in the future';
  end if;

  insert into public.role_grants (user_id, role, scope_tier, scope_value, granted_by, expires_at, reason)
  values (p_user, p_role, coalesce(p_scope_tier, 'self'), p_scope_value, (select auth.uid()), p_expires_at, p_reason)
  returning * into v_row;

  return v_row;
end;
$$;


--
-- Name: guard_announcement_audience(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.guard_announcement_audience() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare v_role text; v_dept text; v_level text; v_faculty text;
begin
  select p.role, p.department, p.level into v_role, v_dept, v_level
  from public.profiles p where p.id = auth.uid();
  if public.is_founder() or v_role = 'admin' then return new; end if;
  if v_role in ('lecturer', 'staff') then
    if new.audience_kind = 'school' then new.audience_value := null;
    elsif new.audience_kind = 'department' then new.audience_value := v_dept;
    elsif new.audience_kind = 'faculty' then
      select d.faculty into v_faculty from public.departments d where d.name = v_dept;
      new.audience_value := v_faculty;
    end if;
    return new;
  end if;
  if v_role in ('class_rep', 'classRep') then
    if new.audience_kind = 'level' then new.audience_value := v_level;
    elsif new.audience_kind = 'department' then new.audience_value := v_dept;
    elsif new.audience_kind = 'faculty' then
      select d.faculty into v_faculty from public.departments d where d.name = v_dept;
      new.audience_value := v_faculty;
    elsif new.audience_kind = 'school' then new.audience_value := null;
    else raise exception 'Choose a valid audience';
    end if;
    return new;
  end if;
  if v_role in ('dept_helper', 'deptHelper') then
    if new.audience_kind = 'level' then new.audience_value := coalesce(nullif(new.audience_value, ''), v_level);
    elsif new.audience_kind = 'department' then new.audience_value := v_dept;
    elsif new.audience_kind = 'faculty' then
      select d.faculty into v_faculty from public.departments d where d.name = v_dept;
      new.audience_value := v_faculty;
    elsif new.audience_kind = 'school' then new.audience_value := null;
    else raise exception 'Choose a valid audience';
    end if;
    return new;
  end if;
  raise exception 'Your account cannot post notices';
end;
$$;


--
-- Name: guard_announcement_scope(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.guard_announcement_scope() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare r text;
begin
  select p.role into r from public.profiles p where p.id = new.author_id;
  if new.scope = 'All GSU' and coalesce(r,'') not in ('admin','lecturer') then
    raise exception 'Only admins and lecturers can post to All GSU';
  end if;
  return new;
end $$;


--
-- Name: guard_call_update(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.guard_call_update() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$
begin
  if current_user in ('authenticated','anon') then
    if new.id is distinct from old.id or new.caller_id is distinct from old.caller_id
       or new.receiver_id is distinct from old.receiver_id or new.created_at is distinct from old.created_at then
      raise exception 'You cannot change these call fields';
    end if;
  end if;
  return new;
end;
$$;


--
-- Name: guard_confession_update(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.guard_confession_update() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$
begin
  if current_user in ('authenticated','anon') and not public.is_admin() then
    if new.id is distinct from old.id or new.content is distinct from old.content or new.status is distinct from old.status
       or new.author_id is distinct from old.author_id or new.created_at is distinct from old.created_at then
      raise exception 'You can only upvote confessions';
    end if;
  end if;
  return new;
end;
$$;


--
-- Name: guard_custom_group_creation(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.guard_custom_group_creation() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $_$
declare
  v_role text;
  v_recent integer;
  v_name text;
begin
  if not coalesce(new.is_group, false) then return new; end if;
  if coalesce(new.group_type, '') <> 'custom' then return new; end if;

  select role into v_role from public.profiles where id = new.created_by;
  if v_role = 'admin' or public.is_founder() then return new; end if;

  v_name := lower(btrim(coalesce(new.name, '')));
  if v_name ~ '(gsu[[:space:]]*connect|gsu[[:space:]]*official|official[[:space:]]*gsu|(^|[^a-z])admin([^a-z]|$)|moderator|support|security)' then
    raise exception 'That name looks official. Choose a name clearly tied to your own group.';
  end if;

  select count(*) into v_recent
  from public.chats
  where created_by = new.created_by
    and is_group
    and group_type = 'custom'
    and created_at > now() - interval '24 hours';

  if v_recent >= 2 then
    raise exception 'You can create 2 groups a day. Try again tomorrow.';
  end if;

  return new;
end;
$_$;


--
-- Name: guard_event_department(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.guard_event_department() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$
begin
  if new.department is not null and lower(btrim(new.department)) = 'all gsu' then
    new.department := null;
  end if;
  if current_user in ('authenticated', 'anon') and not public.is_admin() then
    if new.department is null then
      return new;
    end if;
    if new.department is distinct from (
      select p.department from public.profiles p where p.id = auth.uid()
    ) then
      raise exception 'You can only post events for your own department or for all of GSU';
    end if;
  end if;
  return new;
end;
$$;


--
-- Name: guard_group_capacity(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.guard_group_capacity() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_group boolean;
  v_type text;
  v_meta text;
  v_count integer;
begin
  select c.is_group, c.group_type, coalesce(c.last_message, '')
    into v_group, v_type, v_meta
  from public.chats c
  where c.id = new.chat_id;

  if not coalesce(v_group, false) then return new; end if;
  if coalesce(v_type, '') <> 'custom' then return new; end if;
  if v_meta !~ '"accessKey"[[:space:]]*:[[:space:]]*"invited"' then return new; end if;

  -- Re-saving an existing member (pin or unread upsert) does not take a new seat.
  if exists (
    select 1 from public.chat_members m
    where m.chat_id = new.chat_id and m.user_id = new.user_id
  ) then
    return new;
  end if;

  select count(*) into v_count from public.chat_members where chat_id = new.chat_id;

  if v_count >= 256 then
    raise exception 'This group is full. A group holds up to 256 members.';
  end if;

  return new;
end;
$$;


--
-- Name: guard_id_card_path(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.guard_id_card_path() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$
begin
  if current_user in ('authenticated', 'anon')
     and new.id_card_path is distinct from old.id_card_path
     and new.id_card_path is not null then

    -- Must be inside the writer's own folder.
    if split_part(new.id_card_path, '/', 1) is distinct from (select auth.uid())::text then
      raise exception 'Proof must be uploaded to your own folder';
    end if;

    -- No traversal, no absolute paths, no empty segments.
    if new.id_card_path like '%..%'
       or new.id_card_path like '/%'
       or new.id_card_path like '%//%'
       or new.id_card_path like '%\%'
       or length(new.id_card_path) > 200 then
      raise exception 'Invalid proof path';
    end if;

    -- The object must exist and be in the private bucket.
    if not exists (
      select from storage.objects o
      where o.bucket_id = 'id-cards' and o.name = new.id_card_path
    ) then
      raise exception 'Upload the proof file before attaching it';
    end if;

    -- Only an account still in review can attach proof.
    if coalesce(old.status, '') not in ('pending', 'rejected') then
      raise exception 'Proof can only be attached while your account is under review';
    end if;
  end if;

  return new;
end;
$$;


--
-- Name: guard_id_card_path_insert(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.guard_id_card_path_insert() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$
begin
  if current_user in ('authenticated', 'anon') and new.id_card_path is not null then
    if split_part(new.id_card_path, '/', 1) is distinct from (select auth.uid())::text
       or new.id_card_path like '%..%' then
      raise exception 'Invalid proof path';
    end if;
  end if;
  return new;
end;
$$;


--
-- Name: guard_message_update(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.guard_message_update() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$
declare
  v_old jsonb := '{}'::jsonb;
  v_new jsonb := '{}'::jsonb;
begin
  if current_user in ('authenticated', 'anon') then
    begin
      v_old := old.content::jsonb;
      if jsonb_typeof(v_old) is distinct from 'object' then v_old := '{}'::jsonb; end if;
    exception when others then
      v_old := '{}'::jsonb;
    end;
    begin
      v_new := new.content::jsonb;
      if jsonb_typeof(v_new) is distinct from 'object' then v_new := '{}'::jsonb; end if;
    exception when others then
      v_new := '{}'::jsonb;
    end;

    if (v_old -> 'pollOptions') is distinct from (v_new -> 'pollOptions')
       or (v_old -> 'pollVotes') is distinct from (v_new -> 'pollVotes') then
      raise exception 'Poll choices and votes can only change through vote_on_poll'
        using errcode = '42501';
    end if;

    if not public.is_admin() then
      if new.id is distinct from old.id
         or new.chat_id is distinct from old.chat_id
         or new.sender_id is distinct from old.sender_id
         or new.created_at is distinct from old.created_at
         or new.media_url is distinct from old.media_url
         or new.media_type is distinct from old.media_type
         or new.file_name is distinct from old.file_name
         or new.is_view_once is distinct from old.is_view_once
         or new.viewed_by is distinct from old.viewed_by
         or new.reply_to_id is distinct from old.reply_to_id
         or new.starred_by is distinct from old.starred_by
         or new.reactions is distinct from old.reactions
         or new.is_deleted is distinct from old.is_deleted then
        raise exception 'Direct message updates are limited to editing the text of your own message';
      end if;
    end if;
  end if;
  return new;
end
$$;


--
-- Name: guard_moment_insert(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.guard_moment_insert() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$
begin
  if new.duration_seconds > 60 then
    raise exception 'Moments can be at most 60 seconds long';
  end if;
  new.expires_at := now() + interval '24 hours';
  return new;
end;
$$;


--
-- Name: guard_poll_update(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.guard_poll_update() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$
begin
  if current_user in ('authenticated', 'anon') then
    -- to_jsonb keeps this guard compatible with deployments that also have a
    -- dedicated votes column, while the baseline stores tallies in options.
    if (to_jsonb(new) -> 'options') is distinct from (to_jsonb(old) -> 'options')
       or (to_jsonb(new) -> 'votes') is distinct from (to_jsonb(old) -> 'votes') then
      raise exception 'Poll choices and votes can only change through an authorized poll RPC'
        using errcode = '42501';
    end if;
    if new.id is distinct from old.id
       or new.chat_id is distinct from old.chat_id
       or new.created_by is distinct from old.created_by
       or new.created_at is distinct from old.created_at then
      raise exception 'You cannot change these poll fields' using errcode = '42501';
    end if;
    if old.created_by is distinct from auth.uid()
       and (new.question is distinct from old.question
            or new.message_id is distinct from old.message_id) then
      raise exception 'Only the poll author can edit poll metadata' using errcode = '42501';
    end if;
  end if;
  return new;
end
$$;


--
-- Name: guard_profile_update(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.guard_profile_update() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$
begin
  if current_user in ('authenticated', 'anon') then
    if new.id is distinct from old.id or new.role is distinct from old.role or new.status is distinct from old.status
       or new.matric_no is distinct from old.matric_no or new.staff_id is distinct from old.staff_id
       or new.email is distinct from old.email or new.assigned_reviewer_id is distinct from old.assigned_reviewer_id
       or new.rejection_reason is distinct from old.rejection_reason
       or new.last_reminder_at is distinct from old.last_reminder_at
       or new.created_at is distinct from old.created_at
       or new.department is distinct from old.department or new.faculty is distinct from old.faculty
       or new.level is distinct from old.level or new.grad_year is distinct from old.grad_year
       or new.is_alumni is distinct from old.is_alumni or new.is_exempt is distinct from old.is_exempt
       or new.verify_deadline is distinct from old.verify_deadline
       or new.alumni_verified_at is distinct from old.alumni_verified_at
       or new.expires_at is distinct from old.expires_at
       or new.anonymized_at is distinct from old.anonymized_at then
      raise exception 'You cannot change protected profile fields';
    end if;
    if old.status = 'approved' and new.full_name is distinct from old.full_name and not public.is_admin() then
      raise exception 'You cannot change your name after approval';
    end if;
  end if;
  return new;
end
$$;


--
-- Name: guard_resource_approval_transition(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.guard_resource_approval_transition() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$
begin
  -- apply_scoped_approval runs first (zz_scoped_approval), so an INSERT has
  -- already been resolved to pending/approved from the uploader's real scope.
  -- A direct reviewer UPDATE is also allowed; review_scoped_item executes as
  -- its definer and therefore reaches this trigger as a trusted server flow.
  if current_user in ('authenticated', 'anon')
     and new.approval_status = 'approved'
     and (tg_op = 'INSERT' or old.approval_status is distinct from 'approved')
     and not coalesce(public.can_review_scoped_item(
       new.scope_tier,
       new.target_faculty,
       new.target_department,
       new.target_level
     ), false) then
    raise exception 'Only a scoped reviewer can approve this material'
      using errcode = '42501';
  end if;
  return new;
end
$$;


--
-- Name: guard_role_grant(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.guard_role_grant() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
begin
  if not exists (
    select 1 from public.capability_roles r where r.role = new.role and r.grant_only
  ) then
    raise exception 'Only grant-only roles can be granted (got %)', new.role;
  end if;
  if new.granted_by is null then
    new.granted_by := (select auth.uid());
  end if;
  return new;
end;
$$;


--
-- Name: guard_status_update(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.guard_status_update() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$
begin
  if current_user in ('authenticated','anon') then
    if new.id is distinct from old.id or new.user_id is distinct from old.user_id or new.created_at is distinct from old.created_at then
      raise exception 'You cannot change these status fields';
    end if;
    if old.user_id is distinct from auth.uid()
       and (new.content is distinct from old.content or new.media_url is distinct from old.media_url
            or new.bg_color is distinct from old.bg_color or new.expires_at is distinct from old.expires_at) then
      raise exception 'You can only mark this status as viewed';
    end if;
  end if;
  return new;
end;
$$;


--
-- Name: handle_new_user(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.handle_new_user() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $_$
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
$_$;


--
-- Name: FUNCTION handle_new_user(); Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON FUNCTION public.handle_new_user() IS 'Creates the profile, recovery row and public lookups for a self-service signup. Refuses the signup unless auth metadata carries age_confirmed=true and terms_accepted=true, and records both acceptances in phase1_private.signup_consent.';


--
-- Name: has_any_capability(text[], text, text, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.has_any_capability(p_capabilities text[], p_scope_tier text DEFAULT NULL::text, p_scope_value text DEFAULT NULL::text, p_user uuid DEFAULT NULL::uuid) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select exists (
    select 1
      from unnest(coalesce(p_capabilities, array[]::text[])) as wanted(capability)
     where public.has_capability(wanted.capability, p_scope_tier, p_scope_value, p_user)
  )
$$;


--
-- Name: has_capability(text, text, text, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.has_capability(p_capability text, p_scope_tier text DEFAULT NULL::text, p_scope_value text DEFAULT NULL::text, p_user uuid DEFAULT NULL::uuid) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select exists (
    select 1
      from public.effective_roles(coalesce(p_user, (select auth.uid()))) e
      join public.role_capabilities rc on rc.role = e.role
     where rc.capability = p_capability
       and public.scope_covers(e.scope_tier, e.scope_value, p_scope_tier, p_scope_value)
  )
$$;


--
-- Name: FUNCTION has_capability(p_capability text, p_scope_tier text, p_scope_value text, p_user uuid); Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON FUNCTION public.has_capability(p_capability text, p_scope_tier text, p_scope_value text, p_user uuid) IS 'The one authority check: does this account hold this capability at this scope, now?';


--
-- Name: has_verified_recovery(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.has_verified_recovery(u uuid) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select exists (select 1 from phase1_private.verified_recovery where user_id = u)
$$;


--
-- Name: identifier_available(text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.identifier_available(lookup_type text, value text) RETURNS boolean
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_clean text := btrim(coalesce(identifier_available.value, ''));
begin
  perform phase1_private.hit_rate_limit('identifier_available');

  if identifier_available.lookup_type not in ('matric', 'staff_id') then
    raise exception 'Invalid lookup type';
  end if;

  if char_length(v_clean) < 3 or char_length(v_clean) > 120 then
    return false;
  end if;

  return not exists (
    select 1
    from public.public_lookups l
    where l.hash_id = public.norm_hash(v_clean)
      and l.lookup_type = identifier_available.lookup_type
  );
end;
$$;


--
-- Name: FUNCTION identifier_available(lookup_type text, value text); Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON FUNCTION public.identifier_available(lookup_type text, value text) IS 'Public signup lookup: is this matric/staff id free? Rate limited per client IP only (30 per 10 min), because many students share one campus/carrier IP. Throttled calls raise RATE_LIMITED; the app maps that to its own copy.';


--
-- Name: increment_downloads(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.increment_downloads(rid uuid) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $_$begin if not public.is_approved() then raise exception 'Approved account required'; end if; perform phase1_private.increment_downloads($1); end$_$;


--
-- Name: is_admin(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.is_admin() RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select public.is_approved()
    and exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'admin'
    )
    or public.is_founder()
$$;


--
-- Name: is_approved(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.is_approved() RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
 select public.active_app_session() and exists(select from public.profiles where id=auth.uid() and status='approved' and (expires_at is null or expires_at>now()))
$$;


--
-- Name: is_blocked_between(uuid, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.is_blocked_between(p_a uuid, p_b uuid) RETURNS boolean
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $_$begin if not public.is_approved() then return false; end if; return phase1_private.is_blocked_between($1,$2); end$_$;


--
-- Name: is_chat_member(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.is_chat_member(cid uuid) RETURNS boolean
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $_$begin if public.elevated_workspace_access() then return true; end if; if not public.is_approved() then return false; end if; return phase1_private.is_chat_member($1); end$_$;


--
-- Name: is_chat_owner(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.is_chat_owner(cid uuid) RETURNS boolean
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $_$begin if public.elevated_workspace_access() then return true; end if; if not public.is_approved() then return false; end if; return phase1_private.is_chat_owner($1); end$_$;


--
-- Name: is_founder(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.is_founder() RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select public.is_approved()
    and exists (select 1 from phase1_private.app_owner where account = auth.uid())
$$;


--
-- Name: is_privileged(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.is_privileged() RETURNS boolean
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$begin if public.elevated_workspace_access() then return true; end if; if not public.is_approved() then return false; end if; return phase1_private.is_privileged(); end$$;


--
-- Name: issue_entry_invite(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.issue_entry_invite() RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare d text;t uuid:=gen_random_uuid();begin
 select department into d from public.profiles where id=auth.uid() and role='class_rep' and public.is_approved();
 if nullif(btrim(d),'') is null then raise exception 'Approved class rep required'; end if;
 insert into phase1_private.rep_invites values(auth.uid(),t,d,now()+interval '7 days') on conflict(rep) do update set token=t,dept=d,expires=excluded.expires;return t;
end $$;


--
-- Name: issue_staff_email(uuid, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.issue_staff_email(u uuid, mail text, token_hash text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $_$declare d text;begin
 d:=phase1_private.staff_applicant(u);mail:=lower(trim(mail));if mail is null or length(mail)>120 or mail !~ '^[a-z0-9][a-z0-9._+-]*@gsu[.]edu[.]ng$' or token_hash is null or token_hash !~ '^[a-f0-9]{64}$' then raise exception 'Invalid staff address';end if;
 if exists(select from phase1_private.staff_email where account=u and confirmed) then raise exception 'Staff email already confirmed';end if;
 perform pg_advisory_xact_lock(hashtext(mail));delete from phase1_private.staff_mail_limits where sent<now()-interval '1 day';
 if exists(select from phase1_private.staff_mail_limits where (account=u or address=mail) and sent>now()-interval '1 minute') or (select count(*) from phase1_private.staff_mail_limits where account=u)>=4 or (select count(*) from phase1_private.staff_mail_limits where address=mail)>=4 then raise exception 'Email request limit reached';end if;
 insert into phase1_private.staff_mail_limits values(u,mail,now());insert into phase1_private.staff_email values(u,mail,d,token_hash,now()+interval '20 minutes',false) on conflict(account) do update set address=mail,department=d,digest=token_hash,expires=excluded.expires,confirmed=false;end$_$;


--
-- Name: level_label(integer, integer, integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.level_label(p_grad integer, p_dur integer, p_session integer) RETURNS text
    LANGUAGE sql IMMUTABLE
    SET search_path TO ''
    AS $$
  select case when p_grad < p_session then 'Class of ' || p_grad
              else greatest(100, (p_dur - (p_grad - p_session)) * 100)::text end;
$$;


--
-- Name: list_anonymous_comment_review(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.list_anonymous_comment_review(p_post uuid DEFAULT NULL::uuid) RETURNS TABLE(id uuid, post_id uuid, body text, status text, created_at timestamp with time zone, open_reports bigint, report_reasons text[])
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
begin
  if not public.is_admin() then raise exception 'Admin account required'; end if;
  return query
    with reports as (
      select rep.comment_id as comment_id, count(*) as open_reports, array_agg(distinct rep.reason) as reasons
      from phase1_private.confession_comment_reports rep
      group by rep.comment_id
    )
    select c.id, c.post_id, c.body, c.status, c.created_at,
           coalesce(reports.open_reports, 0)::bigint,
           coalesce(reports.reasons, '{}'::text[])
    from phase1_private.confession_comments c
    left join reports on reports.comment_id = c.id
    where (p_post is null or c.post_id = p_post)
      and (c.status <> 'approved' or reports.comment_id is not null)
    order by c.created_at asc
    limit 100;
end $$;


--
-- Name: list_anonymous_comments(uuid, timestamp with time zone, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.list_anonymous_comments(p_post uuid, p_before_time timestamp with time zone DEFAULT NULL::timestamp with time zone, p_before_id uuid DEFAULT NULL::uuid) RETURNS TABLE(id uuid, body text, status text, created_at timestamp with time zone, alias text, parent_id uuid, parent_alias text, mine boolean)
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
begin
  if not public.is_approved() then raise exception 'Approved account required'; end if;
  return query
    with base as (
      select c.id, c.body, c.status, c.created_at, c.author_id, c.parent_id
      from phase1_private.confession_comments c
      where c.post_id = p_post and c.status = 'approved'
    ), firsts as (
      select b.author_id, min(b.created_at) as first_at from base b group by b.author_id
    ), ranked as (
      select f.author_id, row_number() over (order by f.first_at, f.author_id) as n from firsts f
    )
    select b.id, b.body, b.status, b.created_at, 'Anonymous ' || r.n::text,
           b.parent_id,
           case when pb.id is null then null else 'Anonymous ' || pr.n::text end,
           b.author_id = auth.uid()
    from base b
    join ranked r on r.author_id = b.author_id
    left join base pb on pb.id = b.parent_id
    left join ranked pr on pr.author_id = pb.author_id
    where (p_before_time is null or (b.created_at, b.id) < (p_before_time, coalesce(p_before_id, '00000000-0000-0000-0000-000000000000'::uuid)))
    order by b.created_at desc, b.id desc
    limit 50;
end $$;


--
-- Name: list_confession_reports(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.list_confession_reports() RETURNS TABLE(id uuid, post_id uuid, reason text, details text, status text, created_at timestamp with time zone, report_count bigint, post_text text, post_status text, post_author uuid)
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
begin
  if not public.is_admin() then raise exception 'Moderator access required'; end if;
  return query
  select r.id, r.post_id, r.reason, r.details, r.status, r.created_at,
         count(*) over (partition by r.post_id) as report_count,
         c.content, c.status, c.author_id
  from phase1_private.confession_reports r
  join public.confessions c on c.id = r.post_id
  where r.status = 'open'
  order by r.created_at desc;
end;
$$;


--
-- Name: list_departments(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.list_departments() RETURNS TABLE(name text, faculty text, duration_years integer)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select d.name, d.faculty, d.duration_years from public.departments d order by d.faculty, d.name;
$$;


--
-- Name: manage_rep_invite(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.manage_rep_invite(rep_id uuid) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$declare d text;t uuid:=gen_random_uuid();begin
 if not public.elevated_workspace_access() then raise exception 'Not authorized';end if;
 select department into strict d from public.profiles where id=rep_id and role='class_rep' and status='approved' and (expires_at is null or expires_at>now()) and nullif(trim(department),'') is not null;
 insert into phase1_private.rep_invites values(rep_id,t,d,now()+interval '7 days') on conflict(rep) do update set token=t,dept=d,expires=excluded.expires;
 insert into phase1_private.account_overrides(actor,target,prior,decision,reason) values(auth.uid(),rep_id,'approved','replace_invite','Department invite replaced');return t;end$$;


--
-- Name: mark_notifications_read(uuid[]); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.mark_notifications_read(p_ids uuid[] DEFAULT NULL::uuid[]) RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$ declare v_count integer; begin update public.notifications n set read_at = now() where n.user_id = auth.uid() and n.read_at is null and (p_ids is null or n.id = any (p_ids)); get diagnostics v_count = row_count; return v_count; end $$;


--
-- Name: my_chat_invites(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.my_chat_invites() RETURNS TABLE(id uuid, chat_id uuid, chat_name text, inviter_name text, created_at timestamp with time zone)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select ci.id, ci.chat_id, coalesce(c.name, ''), coalesce(p.full_name, ''), ci.created_at
  from public.chat_invites ci
  left join public.chats c on c.id = ci.chat_id
  left join public.profiles p on p.id = ci.invited_by
  where ci.user_id = auth.uid() and ci.status = 'pending'
  order by ci.created_at desc
  limit 20
$$;


--
-- Name: my_confessions(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.my_confessions() RETURNS TABLE(id uuid, content text, status text, created_at timestamp with time zone, post_as text, media_url text, media_type text, expires_at timestamp with time zone)
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
begin
  if not public.is_approved() then raise exception 'Approved account required'; end if;
  return query
    select c.id, c.content, c.status, c.created_at, c.post_as,
           c.media_url, c.media_type, c.expires_at
    from public.confessions c
    where c.author_id = auth.uid()
    order by c.created_at desc;
end;
$$;


--
-- Name: my_dms(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.my_dms() RETURNS TABLE(chat_id uuid, other_id uuid, other_name text, other_role text, last_at timestamp with time zone)
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$begin if not public.is_approved() then raise exception 'Approved account required'; end if; return query select * from phase1_private.my_dms(); end$$;


--
-- Name: notification_preferences; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.notification_preferences (
    user_id uuid NOT NULL,
    push_enabled boolean DEFAULT true NOT NULL,
    notices boolean DEFAULT true NOT NULL,
    chats boolean DEFAULT true NOT NULL,
    moderation boolean DEFAULT true NOT NULL,
    quiet_hours_start time without time zone,
    quiet_hours_end time without time zone,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: my_notification_preferences(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.my_notification_preferences() RETURNS public.notification_preferences
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$ select coalesce((select np from public.notification_preferences np where np.user_id = auth.uid()), row(auth.uid(), true, true, true, true, null::time, null::time, now())::public.notification_preferences); $$;


--
-- Name: my_recovery_status(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.my_recovery_status() RETURNS jsonb
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select coalesce(
    (
      select jsonb_build_object(
        'verified', true,
        'masked_email', phase1_private.mask_recovery_email(v.email)
      )
      from phase1_private.verified_recovery v
      where v.user_id = (select auth.uid())
    ),
    jsonb_build_object('verified', false, 'masked_email', null)
  )
$$;


--
-- Name: my_role(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.my_role() RETURNS text
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select role from public.profiles where id = auth.uid() and status = 'approved';
$$;


--
-- Name: my_staff_vouches(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.my_staff_vouches() RETURNS TABLE(request_id uuid, applicant_name text, department text)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$select v.request_id,p.full_name,p.department from phase1_private.staff_vouches v join public.profiles p on p.id=v.applicant where public.is_approved() and v.witness=auth.uid() and v.decision='requested' and p.status in ('pending','rejected') and v.department=lower(trim(p.department)) and phase1_private.witness_ok(auth.uid(),v.department) order by v.requested_at$$;


--
-- Name: norm_hash(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.norm_hash(txt text) RETURNS text
    LANGUAGE sql IMMUTABLE
    SET search_path TO ''
    AS $$
  select encode(sha256(convert_to(lower(btrim(txt)), 'UTF8')), 'hex');
$$;


--
-- Name: norm_phone(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.norm_phone(txt text) RETURNS text
    LANGUAGE sql IMMUTABLE
    SET search_path TO ''
    AS $$
  select case
    when digits ~ '^0' then '234' || substr(digits, 2)
    else digits
  end
  from (select regexp_replace(coalesce(btrim(txt), ''), '\D', '', 'g') as digits) s;
$$;


--
-- Name: notice_ack_state(uuid[]); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.notice_ack_state(p_notices uuid[]) RETURNS TABLE(notice_id uuid, acknowledged_count integer, acknowledged_by_me boolean)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select a.id as notice_id,
         count(na.user_id)::int as acknowledged_count,
         coalesce(bool_or(na.user_id = auth.uid()), false) as acknowledged_by_me
    from public.announcements a
    left join public.notice_acknowledgements na on na.notice_id = a.id
   where a.id = any (p_notices)
     and coalesce(public.is_approved(), false)
   group by a.id;
$$;


--
-- Name: notice_acknowledgers(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.notice_acknowledgers(p_notice uuid) RETURNS TABLE(user_id uuid, full_name text, role text, department text, acknowledged_at timestamp with time zone)
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
begin
  if not coalesce(public.is_approved(), false) then
    raise exception 'Only approved accounts can read acknowledgements' using errcode = '42501';
  end if;

  if not exists (
    select 1
      from public.announcements a
     where a.id = p_notice
       and public.can_review_scoped_item(
             a.scope_tier, a.target_faculty, a.target_department, a.target_level
           )
  ) then
    raise exception 'Not authorized to read these acknowledgements' using errcode = '42501';
  end if;

  return query
    select na.user_id,
           coalesce(nullif(btrim(p.full_name), ''), 'Deleted account') as full_name,
           coalesce(p.role, 'unknown') as role,
           coalesce(p.department, '') as department,
           na.acknowledged_at
      from public.notice_acknowledgements na
      left join public.profiles p on p.id = na.user_id
     where na.notice_id = p_notice
     order by na.acknowledged_at desc;
end
$$;


--
-- Name: notice_author_department(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.notice_author_department(p_author uuid) RETURNS text
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select coalesce((select department from public.profiles where id = p_author), '');
$$;


--
-- Name: notice_needs_review(text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.notice_needs_review(p_role text, p_kind text) RETURNS boolean
    LANGUAGE sql IMMUTABLE
    AS $$
  select case
    when p_role in ('admin', 'lecturer', 'staff') then false
    when p_role = 'dept_helper' then coalesce(p_kind, '') in ('faculty', 'school')
    when p_role = 'class_rep' then coalesce(p_kind, '') in ('department', 'faculty', 'school')
    else true
  end;
$$;


--
-- Name: notification_pref_allows(uuid, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.notification_pref_allows(p_user uuid, p_kind text) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$ select coalesce((select case p_kind when 'notice' then np.notices when 'chat' then np.chats when 'moderation' then np.moderation else true end from public.notification_preferences np where np.user_id = p_user), true); $$;


--
-- Name: notification_quiet_now(time without time zone, time without time zone); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.notification_quiet_now(p_start time without time zone, p_end time without time zone) RETURNS boolean
    LANGUAGE sql STABLE
    SET search_path TO ''
    AS $$ select case when p_start is null or p_end is null or p_start = p_end then false when p_start < p_end then local_time >= p_start and local_time < p_end else local_time >= p_start or local_time < p_end end from (select (now() at time zone 'Africa/Lagos')::time as local_time) clock; $$;


--
-- Name: notifications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.notifications (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    kind text NOT NULL,
    title text NOT NULL,
    body text,
    link text,
    entity_id uuid,
    read_at timestamp with time zone,
    pushed_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT notifications_kind_check CHECK ((kind = ANY (ARRAY['notice'::text, 'chat'::text, 'moderation'::text, 'system'::text])))
);


--
-- Name: notifications_page(integer, timestamp with time zone); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.notifications_page(p_limit integer DEFAULT 30, p_before timestamp with time zone DEFAULT NULL::timestamp with time zone) RETURNS SETOF public.notifications
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$ select n.* from public.notifications n where n.user_id = auth.uid() and (p_before is null or n.created_at < p_before) order by n.created_at desc limit greatest(1, least(coalesce(p_limit, 30), 100)); $$;


--
-- Name: notifications_unread_count(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.notifications_unread_count() RETURNS integer
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$ select count(*)::int from public.notifications n where n.user_id = auth.uid() and n.read_at is null; $$;


--
-- Name: notify_approved_notice(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.notify_approved_notice() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$ declare tier text; begin if new.approval_status <> 'approved' then return new; end if; if tg_op = 'UPDATE' and old.approval_status = 'approved' then return new; end if; tier := coalesce(new.scope_tier, new.audience_kind, 'global'); insert into public.notifications (user_id, kind, title, body, link, entity_id) select p.id, 'notice', 'New notice: ' || left(coalesce(new.title, 'Notice'), 120), left(coalesce(new.body, ''), 200), '?notice=' || new.id, new.id from public.profiles p where p.status = 'approved' and p.id <> coalesce(new.author_id, '00000000-0000-0000-0000-000000000000'::uuid) and case tier when 'faculty' then p.faculty = new.target_faculty when 'department' then p.department = new.target_department when 'level' then p.department = new.target_department and p.level = new.target_level else true end and public.notification_pref_allows(p.id, 'notice'); return new; end $$;


--
-- Name: notify_chat_message(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.notify_chat_message() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$ declare sender_name text; preview text; begin if coalesce(new.is_deleted, false) then return new; end if; select coalesce(nullif(btrim(p.full_name), ''), 'Someone') into sender_name from public.profiles p where p.id = new.sender_id; preview := coalesce(nullif(btrim(new.content), ''), case when new.media_url is not null then 'Sent an attachment' else 'New message' end); insert into public.notifications (user_id, kind, title, body, link, entity_id) select m.user_id, 'chat', coalesce(sender_name, 'New message'), left(preview, 140), '?chat=' || new.chat_id, new.chat_id from public.chat_members m where m.chat_id = new.chat_id and m.user_id <> new.sender_id and not coalesce(m.muted, false) and public.notification_pref_allows(m.user_id, 'chat'); return new; end $$;


--
-- Name: notify_user(uuid, text, text, text, text, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.notify_user(p_user uuid, p_kind text, p_title text, p_body text, p_link text, p_entity uuid) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$ begin if p_user is null then return; end if; if not public.notification_pref_allows(p_user, p_kind) then return; end if; insert into public.notifications (user_id, kind, title, body, link, entity_id) values (p_user, p_kind, left(p_title, 160), left(coalesce(p_body, ''), 400), p_link, p_entity); end $$;


--
-- Name: nudge_pending_signup(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.nudge_pending_signup(target uuid) RETURNS timestamp with time zone
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare last timestamptz;
begin
  if not public.can_review(target) then
    raise exception 'You cannot review this applicant' using errcode = '42501';
  end if;
  select last_reminder_at into last from public.profiles
   where id = target and status = 'pending';
  if not found then
    raise exception 'That applicant is no longer pending';
  end if;
  if last is not null and last > now() - interval '20 hours' then
    raise exception 'Already reminded in the last 20 hours';
  end if;
  update public.profiles set last_reminder_at = now(), updated_at = now()
   where id = target and status = 'pending'
   returning last_reminder_at into last;
  return last;
end $$;


--
-- Name: on_message_insert(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.on_message_insert() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  existing text;
  merged text;
  preview text;
begin
  if new.content like '__GSU_META__:%' then
    begin
      preview := substring(new.content from 14)::jsonb->>'text';
    exception when others then
      preview := null;
    end;
    preview := coalesce(nullif(preview, ''), 'New message');
  else
    preview := coalesce(nullif(new.content, ''), '[' || coalesce(new.media_type, 'file') || ']');
  end if;
  preview := left(preview, 200);

  select last_message into existing from public.chats where id = new.chat_id;

  if existing is not null and (existing like '__GSU_META__:%' or existing like '{"__gsu":1%') then
    -- Keep every stored key (accessKey, type, pinned fields) and only move the preview forward.
    merged := jsonb_set(
      coalesce(nullif(regexp_replace(existing, '^__GSU_META__:', ''), '')::jsonb, '{}'::jsonb),
      '{lastMessageText}',
      to_jsonb(preview),
      true
    )::text;
    merged := '__GSU_META__:' || merged;
  else
    merged := preview;
  end if;

  update public.chats
    set last_message = merged,
        last_message_at = new.created_at
    where id = new.chat_id;

  update public.chat_members set unread_count = coalesce(unread_count, 0) + 1
    where chat_id = new.chat_id and user_id <> new.sender_id;

  return new;
end;
$$;


--
-- Name: open_view_once_message(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.open_view_once_message(p_message_id uuid) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $_$begin if not public.is_approved() then raise exception 'Approved account required'; end if; perform phase1_private.open_view_once_message($1); end$_$;


--
-- Name: prepare_announcement(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.prepare_announcement() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  if public.notice_needs_review(new.author_role, new.audience_kind) then
    new.status := 'pending';
    new.submitted_at := coalesce(new.submitted_at, now());
    new.decided_by := null;
    new.decided_by_name := null;
    new.decided_by_role := null;
    new.decided_at := null;
    new.decline_reason := null;
  else
    new.status := 'approved';
    new.decided_at := coalesce(new.decided_at, now());
  end if;
  return new;
end;
$$;


--
-- Name: prepare_message(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.prepare_message() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
begin
  if auth.uid() is not null then new.sender_id := auth.uid(); end if;
  if (select count(*) from public.messages where sender_id = new.sender_id and created_at > now() - interval '1 minute') >= 20 then
    raise exception 'You are sending too fast. Wait a moment.';
  end if;
  return new;
end;
$$;


--
-- Name: protect_founder_account(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.protect_founder_account() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
begin
  if exists (select 1 from phase1_private.app_owner where account = old.id) then
    if (old.role = 'founder' and new.role is distinct from 'founder')
       or new.status is distinct from 'approved' then
      raise exception 'The founder account cannot be demoted, suspended or removed';
    end if;
  end if;
  return new;
end
$$;


--
-- Name: push_dispatch(integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.push_dispatch(p_limit integer DEFAULT 100) RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$ declare v_url text; v_token text; v_ids uuid[]; begin begin select decrypted_secret into v_url from vault.decrypted_secrets where name = 'push_function_url' limit 1; select decrypted_secret into v_token from vault.decrypted_secrets where name = 'push_function_token' limit 1; exception when undefined_table or invalid_schema_name then return 0; end; if v_url is null or length(v_url) = 0 then return 0; end if; select array_agg(s.id) into v_ids from (select n.id from public.notifications n left join public.notification_preferences np on np.user_id = n.user_id where n.pushed_at is null and n.created_at > now() - interval '20 minutes' and coalesce(np.push_enabled, true) and not public.notification_quiet_now(np.quiet_hours_start, np.quiet_hours_end) order by n.created_at limit greatest(1, least(coalesce(p_limit, 100), 500))) s; if v_ids is null or cardinality(v_ids) = 0 then return 0; end if; perform net.http_post(url := v_url, headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || coalesce(v_token, '')), body := jsonb_build_object('notification_ids', to_jsonb(v_ids)), timeout_milliseconds := 10000); update public.notifications set pushed_at = now() where id = any (v_ids); return cardinality(v_ids); end $$;


--
-- Name: record_funnel_events(jsonb); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.record_funnel_events(events jsonb) RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$ declare inserted integer; begin if events is null or jsonb_typeof(events) <> 'array' then return 0; end if; with incoming as (select (e->>'event') as event, nullif(e->>'user_id','')::uuid as user_id, nullif(e->>'session_id','') as session_id, coalesce(e->'meta','{}'::jsonb) as meta from jsonb_array_elements(events) as e), written as (insert into public.funnel_events (event, user_id, session_id, meta) select event, user_id, session_id, meta from incoming where event is not null on conflict (dedupe_key) do nothing returning 1) select count(*) into inserted from written; return coalesce(inserted, 0); end; $$;


--
-- Name: register_push_device(text, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.register_push_device(p_token text, p_platform text DEFAULT 'web'::text, p_user_agent text DEFAULT NULL::text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$ declare v_user uuid := auth.uid(); begin if v_user is null then raise exception 'Sign in to enable push' using errcode = '42501'; end if; if p_token is null or length(btrim(p_token)) < 20 then raise exception 'A push token is required' using errcode = '22023'; end if; insert into public.push_devices (token, user_id, platform, user_agent, enabled, last_seen_at) values (btrim(p_token), v_user, coalesce(nullif(btrim(p_platform), ''), 'web'), left(p_user_agent, 400), true, now()) on conflict (token) do update set user_id = v_user, platform = excluded.platform, user_agent = excluded.user_agent, enabled = true, last_seen_at = now(); end $$;


--
-- Name: report_anonymous_comment(uuid, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.report_anonymous_comment(p_comment uuid, p_reason text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
begin
  if not public.is_approved() then raise exception 'Approved account required'; end if;
  if p_reason not in ('harassment','doxxing','threat','other') then
    raise exception 'Unknown report reason';
  end if;
  if not exists (
    select 1 from phase1_private.confession_comments c
    where c.id = p_comment and c.status = 'approved' and c.author_id <> auth.uid()
  ) then
    raise exception 'This comment cannot be reported';
  end if;
  insert into phase1_private.confession_comment_reports (comment_id, reporter_id, reason)
  values (p_comment, auth.uid(), p_reason)
  on conflict (comment_id, reporter_id) do nothing;
end $$;


--
-- Name: report_confession(uuid, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.report_confession(p_post uuid, p_reason text DEFAULT 'other'::text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_count int;
begin
  if not public.is_approved() then raise exception 'Approved account required'; end if;
  if not exists (select 1 from public.confessions c where c.id = p_post) then
    raise exception 'That post no longer exists';
  end if;
  insert into phase1_private.confession_reports (post_id, reporter_id, reason, details)
  values (p_post, auth.uid(), left(coalesce(p_reason, 'other'), 40), null)
  on conflict (post_id, reporter_id) do nothing;

  select count(*) into v_count
  from phase1_private.confession_reports
  where post_id = p_post and status = 'open';

  -- Three separate reports hide a post until a moderator looks at it.
  if v_count >= 3 then
    update public.confessions set status = 'hidden' where id = p_post and status = 'approved';
  end if;
end;
$$;


--
-- Name: request_recovery_email(uuid, text, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.request_recovery_email(u uuid, mail text, token_hash text, ip_hash text DEFAULT ''::text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $_$
declare m text; k text; ip text;
begin
  m := phase1_private.normalize_recovery_email(mail);
  if length(m) > 254 or m !~ '^[a-z0-9][a-z0-9._+-]*@[a-z0-9][a-z0-9.-]*\.[a-z]{2,}$' then
    raise exception 'Invalid email address';
  end if;
  if token_hash is null or token_hash !~ '^[a-f0-9]{64}$' then
    raise exception 'Invalid token';
  end if;
  k := phase1_private.recovery_email_key(m);
  ip := lower(btrim(coalesce(ip_hash, '')));
  if length(ip) > 64 then
    raise exception 'Invalid request';
  end if;
  perform pg_advisory_xact_lock(hashtext('recovery-global'));
  perform pg_advisory_xact_lock(hashtext('recovery-user:' || u::text));
  perform pg_advisory_xact_lock(hashtext('recovery-mail:' || k));
  delete from phase1_private.recovery_mail_limits where sent_at < now() - interval '1 day';
  if (select count(*) from phase1_private.recovery_mail_limits
        where sent_at > now() - interval '1 day') >= 100 then
    raise exception 'Verification mail limit reached';
  end if;
  if (select count(*) from phase1_private.recovery_mail_limits
        where destination = k and sent_at > now() - interval '1 day') >= 3 then
    raise exception 'Too many verification requests for this address';
  end if;
  if ip <> '' and (select count(*) from phase1_private.recovery_mail_limits l
                     where l.ip_hash = ip and l.sent_at > now() - interval '1 day') >= 20 then
    raise exception 'Too many verification requests from this network';
  end if;
  if exists(select from phase1_private.recovery_mail_limits
              where user_id = u and sent_at > now() - interval '1 minute')
     or (select count(*) from phase1_private.recovery_mail_limits
           where user_id = u and sent_at > now() - interval '1 day') >= 4 then
    raise exception 'Email request limit reached';
  end if;
  insert into phase1_private.recovery_mail_limits (user_id, destination, ip_hash) values (u, k, ip);
  update phase1_private.recovery_challenges set consumed_at = now()
    where user_id = u and consumed_at is null;
  insert into phase1_private.recovery_challenges (user_id, email, token_digest, expires_at)
    values (u, m, token_hash, now() + interval '60 minutes');
end $_$;


--
-- Name: request_staff_vouch(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.request_staff_vouch(w uuid) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$declare d text;begin if not public.active_app_session() then raise exception 'Sign in required';end if;d:=phase1_private.staff_applicant(auth.uid());if w=auth.uid() or not phase1_private.witness_ok(w,d) then raise exception 'Choose verified staff in your department';end if;
 perform pg_advisory_xact_lock(hashtext(w::text));delete from phase1_private.vouch_limits where sent<now()-interval '1 day';
 if exists(select from phase1_private.vouch_limits where applicant=auth.uid()) or (select count(*) from phase1_private.vouch_limits where witness=w)>=10 then raise exception 'Request limit reached. Try another verification method.';end if;
 insert into phase1_private.vouch_limits(applicant,witness) values(auth.uid(),w);
 insert into phase1_private.staff_vouches(applicant,witness,department) values(auth.uid(),w,d) on conflict(applicant) do update set request_id=gen_random_uuid(),witness=w,department=d,decision='requested',requested_at=now();end$$;


--
-- Name: resolve_login(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.resolve_login(identifier text) RETURNS text
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_clean text := btrim(coalesce(resolve_login.identifier, ''));
  v_owner uuid;
  v_auth_email text;
begin
  perform phase1_private.hit_rate_limit('resolve_login', v_clean);

  if char_length(v_clean) < 3 or char_length(v_clean) > 120 then
    return null;
  end if;

  if position('@' in v_clean) > 0 then
    select v.user_id
      into v_owner
    from phase1_private.verified_recovery v
    where v.email_hmac = phase1_private.recovery_email_lookup_hmac(v_clean)
    limit 1;
  else
    select l.owner_id
      into v_owner
    from public.public_lookups l
    where l.lookup_type in ('matric', 'staff_id')
      and l.hash_id = public.norm_hash(v_clean)
    limit 1;
  end if;

  if v_owner is null then
    return null;
  end if;

  select u.email into v_auth_email
  from auth.users u
  where u.id = v_owner;

  return v_auth_email;
end;
$$;


--
-- Name: FUNCTION resolve_login(identifier text); Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON FUNCTION public.resolve_login(identifier text) IS 'Rate-limited pre-auth resolver for matric number, staff ID, or a verified recovery email. Email equality uses a private keyed HMAC. Phone is not an authentication identifier.';


--
-- Name: resolve_password_reset_account(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.resolve_password_reset_account(identifier text) RETURNS TABLE(auth_email text, owner_id uuid, recovery_email text)
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_clean text := btrim(coalesce(resolve_password_reset_account.identifier, ''));
  v_owner uuid;
begin
  if char_length(v_clean) < 3 or char_length(v_clean) > 120 then
    return;
  end if;

  if position('@' in v_clean) > 0 then
    select v.user_id
      into v_owner
    from phase1_private.verified_recovery v
    where v.email_hmac = phase1_private.recovery_email_lookup_hmac(v_clean)
    limit 1;
  else
    select l.owner_id
      into v_owner
    from public.public_lookups l
    where l.lookup_type in ('matric', 'staff_id')
      and l.hash_id = public.norm_hash(v_clean)
    limit 1;
  end if;

  if v_owner is null then
    return;
  end if;

  return query
  select u.email::text, v.user_id, v.email
  from auth.users u
  join phase1_private.verified_recovery v on v.user_id = u.id
  where u.id = v_owner;
end;
$$;


--
-- Name: FUNCTION resolve_password_reset_account(identifier text); Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON FUNCTION public.resolve_password_reset_account(identifier text) IS 'Service-role-only password-reset resolver. Accepts matric number, staff ID, or verified recovery email; returns only the matched account and its currently verified recovery destination. Phone is never searched.';


--
-- Name: resolve_password_reset_recovery_email(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.resolve_password_reset_recovery_email(p_email text) RETURNS TABLE(auth_email text, recovery_email text)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  with matches as (
    select a.user_id, a.email
      from public.account_recovery a
     where lower(btrim(a.email)) = lower(btrim(p_email))
       and char_length(btrim(p_email)) between 5 and 120
     limit 2
  )
  select u.email::text, btrim(m.email)
    from matches m
    join auth.users u on u.id = m.user_id
   where (select count(*) from matches) = 1
     and nullif(btrim(u.email), '') is not null;
$$;


--
-- Name: resubmit_signup(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.resubmit_signup() RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$begin if not public.active_app_session() then raise exception 'Approved account required'; end if; perform phase1_private.resubmit_signup(); end$$;


--
-- Name: reveal_anonymous_comment_author(uuid, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.reveal_anonymous_comment_author(p_comment uuid, p_reason text) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare v_author uuid;
begin
  if not public.is_founder() then raise exception 'Admin account required'; end if;
  if p_reason not in ('credible_threat','harassment_or_doxxing','minor_safety','other_serious_safety','other') then
    raise exception 'A safety reason is required';
  end if;
  select c.author_id into v_author from phase1_private.confession_comments c where c.id = p_comment;
  if v_author is null then raise exception 'Comment not found'; end if;
  insert into phase1_private.confession_comment_reveals (comment_id, admin_id, reason)
  values (p_comment, auth.uid(), p_reason);
  return v_author;
end $$;


--
-- Name: reveal_confession_author(uuid, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.reveal_confession_author(cid uuid, safety_reason text) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare author uuid;
begin
  if not (coalesce(public.is_founder(), false) or public.has_capability('gist.moderate')) then
    raise exception 'Moderator authorization required' using errcode = '42501';
  end if;
  if safety_reason is null or safety_reason not in (
    'credible_threat', 'harassment_or_doxxing', 'minor_safety', 'other_serious_safety'
  ) then
    raise exception 'Select a serious safety reason' using errcode = '22023';
  end if;
  select c.author_id into author from public.confessions c where c.id = cid;
  if not found or author is null then return null; end if;
  insert into phase1_private.confession_author_access_log
    (confession_id, reviewer_id, reason)
  values (cid, auth.uid(), safety_reason);
  return author;
end
$$;


--
-- Name: FUNCTION reveal_confession_author(cid uuid, safety_reason text); Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON FUNCTION public.reveal_confession_author(cid uuid, safety_reason text) IS 'Identifies an anonymous Gist author for a logged serious-safety reason. Held by the founder and by anyone granted gist.moderate; every use is written to phase1_private.confession_author_access_log.';


--
-- Name: announcements; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.announcements (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    title text NOT NULL,
    body text NOT NULL,
    scope text DEFAULT 'All GSU'::text NOT NULL,
    author_id uuid DEFAULT auth.uid() NOT NULL,
    author_name text DEFAULT ''::text NOT NULL,
    author_role text DEFAULT 'admin'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    expires_at timestamp with time zone DEFAULT (now() + '14 days'::interval) NOT NULL,
    audience_kind text DEFAULT 'school'::text NOT NULL,
    audience_value text,
    media_url text,
    media_type text,
    status text DEFAULT 'approved'::text NOT NULL,
    submitted_at timestamp with time zone DEFAULT now() NOT NULL,
    decided_by uuid,
    decided_by_name text,
    decided_by_role text,
    decided_at timestamp with time zone,
    decline_reason text,
    scope_tier text DEFAULT 'department'::text NOT NULL,
    target_faculty text,
    target_department text,
    target_level text,
    approval_status text DEFAULT 'pending'::text NOT NULL,
    reviewed_by uuid,
    reviewed_at timestamp with time zone,
    rejection_reason text,
    CONSTRAINT announcements_approval_status_check CHECK ((approval_status = ANY (ARRAY['approved'::text, 'pending'::text, 'rejected'::text]))),
    CONSTRAINT announcements_audience_kind_check CHECK ((audience_kind = ANY (ARRAY['school'::text, 'faculty'::text, 'department'::text, 'level'::text]))),
    CONSTRAINT announcements_media_pair_check CHECK (((media_url IS NULL) = (media_type IS NULL))),
    CONSTRAINT announcements_media_type_check CHECK (((media_type IS NULL) OR (media_type = ANY (ARRAY['image'::text, 'pdf'::text])))),
    CONSTRAINT announcements_scope_tier_check CHECK ((scope_tier = ANY (ARRAY['global'::text, 'faculty'::text, 'department'::text, 'level'::text]))),
    CONSTRAINT announcements_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'approved'::text, 'declined'::text])))
);


--
-- Name: review_announcement(uuid, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.review_announcement(p_id uuid, p_decision text, p_note text DEFAULT NULL::text) RETURNS public.announcements
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare n public.announcements; me record;
begin
  if p_decision not in ('approve', 'decline') then raise exception 'Invalid decision'; end if;
  select * into n from public.announcements where id = p_id for update;
  if not found then raise exception 'Notice not found'; end if;
  if n.status <> 'pending' then raise exception 'This notice is not awaiting review'; end if;
  if not public.can_review_notice(n.audience_kind, n.audience_value, public.notice_author_department(n.author_id)) then
    raise exception 'You cannot review this notice';
  end if;
  select full_name, role into me from public.profiles where id = auth.uid();
  update public.announcements set
    status = case when p_decision = 'approve' then 'approved' else 'declined' end,
    decided_by = auth.uid(),
    decided_by_name = me.full_name,
    decided_by_role = me.role,
    decided_at = now(),
    decline_reason = case when p_decision = 'decline' then left(coalesce(p_note, ''), 280) else null end
  where id = p_id
  returning * into n;
  return n;
end;
$$;


--
-- Name: review_anonymous_comment(uuid, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.review_anonymous_comment(p_comment uuid, p_decision text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
begin
  if not public.is_founder() then raise exception 'Admin account required'; end if;
  if p_decision not in ('approve','reject','remove','dismiss_reports') then
    raise exception 'Unknown decision';
  end if;
  if p_decision = 'dismiss_reports' then
    delete from phase1_private.confession_comment_reports r where r.comment_id = p_comment;
    return;
  end if;
  update phase1_private.confession_comments c
     set status = case p_decision when 'approve' then 'approved' else 'rejected' end,
         reviewed_by = auth.uid(),
         reviewed_at = now()
   where c.id = p_comment;
  if p_decision in ('reject','remove') then
    delete from phase1_private.confession_comment_reports r where r.comment_id = p_comment;
  end if;
end $$;


--
-- Name: review_confession(uuid, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.review_confession(p_post uuid, p_decision text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
begin
  if not public.is_admin() then raise exception 'Moderator access required'; end if;
  if p_decision not in ('approve', 'remove') then raise exception 'Unknown decision'; end if;

  update public.confessions
  set status = case when p_decision = 'approve' then 'approved' else 'removed' end
  where id = p_post;

  update phase1_private.confession_reports
  set status = 'resolved'
  where post_id = p_post and status = 'open';
end;
$$;


--
-- Name: review_decision_email_stats(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.review_decision_email_stats() RETURNS TABLE(pending bigint, sent bigint, skipped bigint, failed bigint, failures bigint)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select
    count(*) filter (where sent_at is null and skipped_at is null and failed_at is null),
    count(*) filter (where sent_at is not null),
    count(*) filter (where skipped_at is not null),
    count(*) filter (where failed_at is not null),
    coalesce(sum(failure_count), 0)
  from phase1_private.review_decision_email_outbox
$$;


--
-- Name: review_proof_path(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.review_proof_path(target uuid) RETURNS text
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
 select id_card_path from public.profiles where id=target and public.can_review(target)
$$;


--
-- Name: review_scoped_item(text, uuid, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.review_scoped_item(p_kind text, p_id uuid, p_decision text, p_note text DEFAULT NULL::text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_tier text; v_faculty text; v_department text; v_level text;
  v_status text; v_name text; v_role text; v_rejected text;
begin
  if p_kind not in ('announcement','resource') then
    raise exception 'Unknown item type';
  end if;
  if p_decision not in ('approve','reject') then
    raise exception 'Invalid decision';
  end if;
  v_rejected := case when p_decision = 'reject' then 'rejected' else 'approved' end;

  if p_kind = 'announcement' then
    select scope_tier, target_faculty, target_department, target_level, approval_status
      into v_tier, v_faculty, v_department, v_level, v_status
      from public.announcements where id = p_id for update;
  else
    select scope_tier, target_faculty, target_department, target_level, approval_status
      into v_tier, v_faculty, v_department, v_level, v_status
      from public.resources where id = p_id for update;
  end if;

  if not found then raise exception 'Item not found'; end if;
  if v_status <> 'pending' then raise exception 'This item is not awaiting review'; end if;
  if not public.can_review_scoped_item(v_tier, v_faculty, v_department, v_level) then
    raise exception 'You cannot review this item';
  end if;
  select full_name, role into v_name, v_role from public.profiles where id = auth.uid();

  if p_kind = 'announcement' then
    update public.announcements
       set approval_status = v_rejected,
           status = case when p_decision = 'approve' then 'approved' else 'declined' end,
           reviewed_by = auth.uid(), reviewed_at = now(),
           rejection_reason = case when p_decision = 'reject' then left(coalesce(p_note, ''), 280) end,
           decided_by = auth.uid(), decided_by_name = v_name, decided_by_role = v_role,
           decided_at = now(),
           decline_reason = case when p_decision = 'reject' then left(coalesce(p_note, ''), 280) end
     where id = p_id;
  else
    update public.resources
       set approval_status = v_rejected,
           reviewed_by = auth.uid(), reviewed_at = now(),
           rejection_reason = case when p_decision = 'reject' then left(coalesce(p_note, ''), 280) end
     where id = p_id;
  end if;
end $$;


--
-- Name: review_signup(uuid, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.review_signup(target uuid, new_status text, reason text DEFAULT NULL::text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare old_status text;
begin
  select status into strict old_status from public.profiles where id = target for update;
  if new_status = 'suspended' then
    if not coalesce(public.is_admin(), false) or target = auth.uid() then
      raise exception 'Admin verification required';
    end if;
  elsif old_status = 'suspended' and new_status = 'approved' and public.is_admin() and target <> auth.uid() then
    if not exists (select from phase1_private.pre_suspension where user_id = target and was_approved) then
      new_status := 'pending';
    end if;
  elsif new_status = 'pending' and old_status in ('rejected', 'suspended') and public.is_admin() and target <> auth.uid() then
    null;
  elsif new_status is null or new_status not in ('approved','rejected') or not public.can_review(target) then
    raise exception 'Review not permitted';
  end if;

  if new_status = 'approved' and old_status = 'pending'
     and not public.elevated_workspace_access()
     and not exists (
       select 1 from public.profiles actor
       where actor.id = auth.uid() and actor.role = 'class_rep'
         and public.can_manage_user(actor.id, target)
     )
     and exists (
       select 1 from public.profiles p
       where p.id = target and p.role = 'student'
         and nullif(trim(p.staff_id), '') is null
         and not exists (
           select 1 from phase1_private.cohorts c
           where c.user_id = p.id and c.level = p.level
             and c.department = lower(trim(p.department))
         )
     ) then
    raise exception 'Confirm the student level before approval';
  end if;

  if new_status = 'rejected' and nullif(trim(reason), '') is null then
    raise exception 'Give the applicant a rejection reason';
  end if;

  update public.profiles
     set status = new_status,
         rejection_reason = case when new_status in ('rejected','suspended') then left(trim(reason), 500) end,
         assigned_reviewer_id = auth.uid(),
         updated_at = now()
   where id = target;
end $$;


--
-- Name: revoke_role_grant(uuid, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.revoke_role_grant(p_id uuid, p_reason text DEFAULT NULL::text) RETURNS public.role_grants
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare v_row public.role_grants;
begin
  if not public.has_capability('users.assign_role') then
    raise exception 'You cannot revoke grants';
  end if;

  update public.role_grants
     set revoked_at = now(),
         revoked_by = (select auth.uid()),
         revoke_reason = coalesce(nullif(btrim(coalesce(p_reason, '')), ''), revoke_reason)
   where id = p_id
     and revoked_at is null
  returning * into v_row;

  if v_row.id is null then
    raise exception 'Grant not found or already revoked';
  end if;
  return v_row;
end;
$$;


--
-- Name: rls_auto_enable(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.rls_auto_enable() RETURNS event_trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'pg_catalog'
    AS $$
DECLARE
  cmd record;
  tbl name;
BEGIN
  FOR cmd IN
    SELECT *
    FROM pg_event_trigger_ddl_commands()
    WHERE command_tag IN ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO')
      AND object_type IN ('table','partitioned table')
  LOOP
     IF cmd.schema_name IS NOT NULL AND cmd.schema_name IN ('public') AND cmd.schema_name NOT IN ('pg_catalog','information_schema') AND cmd.schema_name NOT LIKE 'pg_toast%' AND cmd.schema_name NOT LIKE 'pg_temp%' THEN
      BEGIN
        SELECT c.relname INTO tbl FROM pg_catalog.pg_class c WHERE c.oid = cmd.objid;
        EXECUTE format('alter table if exists %I.%I enable row level security', cmd.schema_name, tbl);
        RAISE LOG 'rls_auto_enable: enabled RLS on %', cmd.object_identity;
      EXCEPTION
        WHEN OTHERS THEN
          RAISE LOG 'rls_auto_enable: failed to enable RLS on %', cmd.object_identity;
      END;
     ELSE
        RAISE LOG 'rls_auto_enable: skip % (either system schema or not in enforced list: %.)', cmd.object_identity, cmd.schema_name;
     END IF;
  END LOOP;
END;
$$;


--
-- Name: scope_covers(text, text, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.scope_covers(a_tier text, a_value text, t_tier text, t_value text) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select case
    when t_tier is null then true
    when coalesce(a_tier, 'self') = 'global' then true
    when coalesce(a_tier, 'self') = 'self' then t_tier = 'self'
    when t_tier = 'global' then false
    when t_tier = 'self' then true
    when t_tier = 'level' then
      case when a_tier = 'level'
        then lower(btrim(coalesce(a_value, ''))) = lower(btrim(coalesce(t_value, '')))
        else true
      end
    when t_tier = 'department' then
      case a_tier
        when 'level' then false
        when 'department' then
          lower(btrim(coalesce(a_value, ''))) = lower(btrim(coalesce(t_value, '')))
        when 'faculty' then
          public.department_faculty(t_value) is not distinct from lower(btrim(coalesce(a_value, '')))
        else true
      end
    when t_tier = 'faculty' then
      case a_tier
        when 'faculty' then
          lower(btrim(coalesce(a_value, ''))) = lower(btrim(coalesce(t_value, '')))
        when 'level' then false
        when 'department' then false
        else true
      end
    when t_tier = 'institution' then coalesce(a_tier, 'self') = 'institution'
    else false
  end
$$;


--
-- Name: scoped_publish_instant(uuid, text, text, text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.scoped_publish_instant(p_actor uuid, p_tier text, p_faculty text, p_department text, p_level text) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select case
    when p_actor is null or p_tier is null then false
    else
      public.has_capability(
        'notice.publish.' || p_tier,
        p_tier,
        case p_tier
          when 'faculty' then p_faculty
          when 'department' then p_department
          when 'level' then p_level
        end,
        p_actor
      )
      or exists (
        select 1 from public.profiles a
         where a.id = p_actor and a.status = 'approved'
           and case a.role
                 when 'founder' then p_tier in ('global', 'faculty', 'department', 'level')
                 when 'faculty_admin' then
                   p_tier in ('faculty', 'department', 'level')
                   and nullif(btrim(a.faculty), '') is not null
                   and lower(btrim(a.faculty)) = lower(btrim(coalesce(p_faculty, '')))
                 when 'dept_admin' then
                   p_tier in ('department', 'level')
                   and nullif(btrim(a.department), '') is not null
                   and lower(btrim(a.department)) = lower(btrim(coalesce(p_department, '')))
                 when 'lecturer' then
                   p_tier in ('department', 'level')
                   and nullif(btrim(a.department), '') is not null
                   and lower(btrim(a.department)) = lower(btrim(coalesce(p_department, '')))
                 when 'class_rep' then
                   p_tier = 'level'
                   and nullif(btrim(a.department), '') is not null
                   and nullif(btrim(a.level), '') is not null
                   and lower(btrim(a.department)) = lower(btrim(coalesce(p_department, '')))
                   and lower(btrim(a.level)) = lower(btrim(coalesce(p_level, '')))
                 else false
               end
      )
  end
$$;


--
-- Name: search_people(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.search_people(q text) RETURNS TABLE(id uuid, full_name text, department text, level text, role text, photo_url text)
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $_$begin if not public.is_approved() then raise exception 'Approved account required'; end if; return query select * from phase1_private.search_people($1); end$_$;


--
-- Name: session_end_year(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.session_end_year() RETURNS integer
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select coalesce((select nullif(btrim(value), '')::int from public.app_settings where key = 'current_session_end_year'),
                  extract(year from now())::int);
$$;


--
-- Name: set_notification_preferences(boolean, boolean, boolean, boolean, time without time zone, time without time zone, boolean); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.set_notification_preferences(p_push_enabled boolean DEFAULT NULL::boolean, p_notices boolean DEFAULT NULL::boolean, p_chats boolean DEFAULT NULL::boolean, p_moderation boolean DEFAULT NULL::boolean, p_quiet_hours_start time without time zone DEFAULT NULL::time without time zone, p_quiet_hours_end time without time zone DEFAULT NULL::time without time zone, p_clear_quiet_hours boolean DEFAULT false) RETURNS public.notification_preferences
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$ declare v_user uuid := auth.uid(); v_row public.notification_preferences; begin if v_user is null then raise exception 'Sign in to change notification settings' using errcode = '42501'; end if; insert into public.notification_preferences (user_id) values (v_user) on conflict (user_id) do nothing; update public.notification_preferences np set push_enabled = coalesce(p_push_enabled, np.push_enabled), notices = coalesce(p_notices, np.notices), chats = coalesce(p_chats, np.chats), moderation = coalesce(p_moderation, np.moderation), quiet_hours_start = case when p_clear_quiet_hours then null else coalesce(p_quiet_hours_start, np.quiet_hours_start) end, quiet_hours_end = case when p_clear_quiet_hours then null else coalesce(p_quiet_hours_end, np.quiet_hours_end) end, updated_at = now() where np.user_id = v_user returning * into v_row; return v_row; end $$;


--
-- Name: set_recovery_email(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.set_recovery_email(new_email text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $_$begin if not public.active_app_session() then raise exception 'Approved account required'; end if; perform phase1_private.set_recovery_email($1); end$_$;


--
-- Name: set_role(uuid, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.set_role(target uuid, new_role text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
begin
  if not public.can_assign_role(auth.uid(), target, new_role) then
    raise exception 'Not allowed to assign this role';
  end if;
  perform phase1_private.set_role(target, new_role);
end
$$;


--
-- Name: staff_review_detail(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.staff_review_detail(target uuid) RETURNS text
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$select case phase1_private.evidence(p)
 when 'Verified GSU staff email' then (select address from phase1_private.staff_email where account=p.id and confirmed)
 when 'Confirmed departmental vouch' then (select witness.full_name from phase1_private.staff_vouches v join public.profiles witness on witness.id=v.witness where v.applicant=p.id and decision='confirmed') end
 from public.profiles p where p.id=target and public.is_admin() and public.can_review(target)$$;


--
-- Name: staff_review_method(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.staff_review_method(target uuid) RETURNS text
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$select phase1_private.evidence(p) from public.profiles p where id=target and public.can_review(target)$$;


--
-- Name: staff_vouch_candidates(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.staff_vouch_candidates() RETURNS TABLE(id uuid, full_name text)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$declare d text;begin if not public.active_app_session() then raise exception 'Sign in required';end if;d:=phase1_private.staff_applicant(auth.uid());return query select p.id,p.full_name from public.profiles p where p.id<>auth.uid() and phase1_private.witness_ok(p.id,d) order by p.full_name;end$$;


--
-- Name: start_dm(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.start_dm(other uuid) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $_$begin if not public.is_approved() then raise exception 'Approved account required'; end if; return phase1_private.start_dm($1); end$_$;


--
-- Name: submit_anonymous_comment(uuid, text, uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.submit_anonymous_comment(p_post uuid, p_body text, p_parent uuid DEFAULT NULL::uuid) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_id uuid;
  v_body text := btrim(coalesce(p_body, ''));
  v_parent uuid;
begin
  if not public.is_approved() then raise exception 'Approved account required'; end if;
  if char_length(v_body) < 1 or char_length(v_body) > 500 then
    raise exception 'Comment must be between 1 and 500 characters';
  end if;
  if not exists (select 1 from public.confessions c where c.id = p_post and c.status = 'approved') then
    raise exception 'This post is not open for comments';
  end if;
  if p_parent is not null then
    select coalesce(c.parent_id, c.id) into v_parent
    from phase1_private.confession_comments c
    where c.id = p_parent and c.post_id = p_post and c.status = 'approved';
    if v_parent is null then raise exception 'That comment is no longer available'; end if;
  end if;
  insert into phase1_private.confession_comments (post_id, author_id, body, status, parent_id)
  values (p_post, auth.uid(), v_body, 'approved', v_parent)
  returning id into v_id;
  return v_id;
end $$;


--
-- Name: sync_profile_cohort(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.sync_profile_cohort() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare v_dept text; v_level text; v_dur integer; v_sess integer; v_gy integer;
begin
  if coalesce(current_setting('gsu.cohort_sync', true), '') = '1' then return new; end if;
  if new.role in ('staff', 'lecturer') then new.grad_year := null; return new; end if;
  v_level := nullif(btrim(coalesce(new.level, '')), '');
  if v_level is null or lower(v_level) = 'staff' then new.grad_year := null; return new; end if;
  if tg_op = 'UPDATE'
     and new.level is not distinct from old.level
     and new.department is not distinct from old.department
     and new.role is not distinct from old.role then
    return new;
  end if;
  v_dept := nullif(btrim(coalesce(new.department, '')), '');
  if v_dept is null then raise exception 'Select your department and level'; end if;
  if v_level = public.graduate_level_label() then new.grad_year := public.graduation_class_year(); return new; end if; v_dur := public.dept_duration(v_dept);
  v_sess := public.session_end_year();
  v_gy := public.grad_year_for(v_level, v_dur, v_sess);
  if v_gy is null then
    raise exception 'Level % is not valid for % (course length % years)', v_level, v_dept, v_dur;
  end if;
  new.grad_year := v_gy;
  new.level := public.level_label(v_gy, v_dur, v_sess);
  return new;
end;
$$;


--
-- Name: toggle_confession_upvote(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.toggle_confession_upvote(p_confession_id uuid) RETURNS TABLE(upvoted boolean, upvote_count bigint)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $_$begin if not public.is_approved() then raise exception 'Approved account required'; end if; return query select * from phase1_private.toggle_confession_upvote($1); end$_$;


--
-- Name: toggle_message_reaction(uuid, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.toggle_message_reaction(p_message_id uuid, p_emoji text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $_$begin if not public.is_approved() then raise exception 'Approved account required'; end if; return phase1_private.toggle_message_reaction($1,$2); end$_$;


--
-- Name: toggle_message_star(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.toggle_message_star(p_message_id uuid) RETURNS boolean
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $_$begin if not public.is_approved() then return false; end if; return phase1_private.toggle_message_star($1); end$_$;


--
-- Name: touch_updated_at(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.touch_updated_at() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$
begin new.updated_at := now(); return new; end;
$$;


--
-- Name: update_own_pending_details(text, text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.update_own_pending_details(p_department text, p_level text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $_$
declare d text:=btrim(p_department); duration integer;
begin
 if not public.active_app_session() or d is null or length(d) not between 2 and 80 or d ~ '[[:cntrl:]]' then raise exception 'Invalid department'; end if;
 -- The picker permits custom departments (four years by default).
 if p_level is distinct from public.graduate_level_label() then
 select duration_years into duration from public.departments where lower(btrim(name))=lower(d) limit 1;
 if p_level is null or p_level !~ '^[1-6]00$' then raise exception 'Invalid level'; end if;
 if p_level::int>100*greatest(1,least(6,coalesce(nullif(duration,0),4))) then raise exception 'Level exceeds programme duration'; end if;
 end if;
 update public.profiles set department=d,level=p_level,updated_at=now() where id=auth.uid() and status in ('pending','rejected') and role='student' and not phase1_private.staff(profiles) and nullif(staff_id,'') is null ;
 if not found then raise exception 'Only a pending or rejected student can edit these details'; end if;
 -- phase1_invalidate discards prior cohort confirmation on a real change.
end $_$;


--
-- Name: verify_alumni_account(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.verify_alumni_account() RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$begin if not public.active_app_session() then raise exception 'Approved account required'; end if; return phase1_private.verify_alumni_account(); end$$;


--
-- Name: vote_on_poll(uuid, integer); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.vote_on_poll(p_message_id uuid, p_option_index integer) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $_$begin if not public.is_approved() then raise exception 'Approved account required'; end if; perform phase1_private.vote_on_poll($1,$2); end$_$;


--
-- Name: allow_any_operation(text[]); Type: FUNCTION; Schema: storage; Owner: -
--

CREATE FUNCTION storage.allow_any_operation(expected_operations text[]) RETURNS boolean
    LANGUAGE sql STABLE
    AS $$
  WITH current_operation AS (
    SELECT storage.operation() AS raw_operation
  ),
  normalized AS (
    SELECT CASE
      WHEN raw_operation LIKE 'storage.%' THEN substr(raw_operation, 9)
      ELSE raw_operation
    END AS current_operation
    FROM current_operation
  )
  SELECT EXISTS (
    SELECT 1
    FROM normalized n
    CROSS JOIN LATERAL unnest(expected_operations) AS expected_operation
    WHERE expected_operation IS NOT NULL
      AND expected_operation <> ''
      AND n.current_operation = CASE
        WHEN expected_operation LIKE 'storage.%' THEN substr(expected_operation, 9)
        ELSE expected_operation
      END
  );
$$;


--
-- Name: allow_only_operation(text); Type: FUNCTION; Schema: storage; Owner: -
--

CREATE FUNCTION storage.allow_only_operation(expected_operation text) RETURNS boolean
    LANGUAGE sql STABLE
    AS $$
  WITH current_operation AS (
    SELECT storage.operation() AS raw_operation
  ),
  normalized AS (
    SELECT
      CASE
        WHEN raw_operation LIKE 'storage.%' THEN substr(raw_operation, 9)
        ELSE raw_operation
      END AS current_operation,
      CASE
        WHEN expected_operation LIKE 'storage.%' THEN substr(expected_operation, 9)
        ELSE expected_operation
      END AS requested_operation
    FROM current_operation
  )
  SELECT CASE
    WHEN requested_operation IS NULL OR requested_operation = '' THEN FALSE
    ELSE COALESCE(current_operation = requested_operation, FALSE)
  END
  FROM normalized;
$$;


--
-- Name: can_insert_object(text, text, uuid, jsonb); Type: FUNCTION; Schema: storage; Owner: -
--

CREATE FUNCTION storage.can_insert_object(bucketid text, name text, owner uuid, metadata jsonb) RETURNS void
    LANGUAGE plpgsql
    AS $$
BEGIN
  INSERT INTO "storage"."objects" ("bucket_id", "name", "owner", "metadata") VALUES (bucketid, name, owner, metadata);
  -- hack to rollback the successful insert
  RAISE sqlstate 'PT200' using
  message = 'ROLLBACK',
  detail = 'rollback successful insert';
END
$$;


--
-- Name: delete_lifecycle_objects(uuid[]); Type: FUNCTION; Schema: storage; Owner: -
--

CREATE FUNCTION storage.delete_lifecycle_objects(object_ids uuid[]) RETURNS TABLE(id uuid, is_delete_marker boolean, metadata jsonb)
    LANGUAGE plpgsql
    AS $$
DECLARE
    object_id uuid;
    deleted_row storage.objects%ROWTYPE;
    deleted_ids uuid[];
    deleted_markers boolean[];
    deleted_metadata jsonb[];
    bulk_deleted boolean := false;
BEGIN
    -- Surface pre-existing deferred violations instead of treating them as blocked rows.
    SET CONSTRAINTS ALL IMMEDIATE;
    PERFORM set_config('storage.allow_delete_query', 'true', true);

    -- One subxact keeps the subxid cache from overflowing; rows return only once it commits.
    BEGIN
        WITH deleted AS (
            DELETE FROM storage.objects AS object_row
              WHERE object_row.id = ANY(object_ids) AND object_row.archived_at IS NOT NULL
              RETURNING object_row.id, object_row.is_delete_marker, object_row.metadata
        )
        SELECT array_agg(deleted.id), array_agg(deleted.is_delete_marker), array_agg(deleted.metadata)
          INTO deleted_ids, deleted_markers, deleted_metadata
          FROM deleted;
        bulk_deleted := true;
    EXCEPTION
        WHEN OTHERS THEN
            -- User triggers may use insufficient_privilege to block a row.
            IF SQLSTATE <> '42501' AND left(SQLSTATE, 2) IN ('08', '40', '42', '53', '55', '57', '58', 'XX') THEN
                RAISE;
            END IF;
    END;
    IF bulk_deleted THEN
        RETURN QUERY SELECT * FROM unnest(deleted_ids, deleted_markers, deleted_metadata);
        RETURN;
    END IF;

    FOREACH object_id IN ARRAY object_ids LOOP
        BEGIN
            DELETE FROM storage.objects AS object_row
              WHERE object_row.id = object_id AND object_row.archived_at IS NOT NULL
              RETURNING object_row.* INTO deleted_row;
            IF FOUND THEN
                id := deleted_row.id;
                is_delete_marker := deleted_row.is_delete_marker;
                metadata := deleted_row.metadata;
                RETURN NEXT;
            END IF;
        EXCEPTION
            WHEN OTHERS THEN
                IF SQLSTATE <> '42501' AND left(SQLSTATE, 2) IN ('08', '40', '42', '53', '55', '57', '58', 'XX') THEN
                    RAISE;
                END IF;
        END;
    END LOOP;
END;
$$;


--
-- Name: enforce_bucket_lifecycle_service_role(); Type: FUNCTION; Schema: storage; Owner: -
--

CREATE FUNCTION storage.enforce_bucket_lifecycle_service_role() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'pg_catalog'
    AS $$
BEGIN
  IF current_user::text IS DISTINCT FROM TG_ARGV[0] THEN
    -- Keep this check AFTER caller RLS accepts the proposed row. The API
    -- recognizes this exact signal after rolling back its permission probe.
    RAISE EXCEPTION 'bucket control columns may only be changed by the configured storage service role'
      USING ERRCODE = 'PST01',
            SCHEMA = TG_TABLE_SCHEMA,
            TABLE = TG_TABLE_NAME,
            CONSTRAINT = TG_NAME;
  END IF;

  RETURN NULL;
END;
$$;


--
-- Name: enforce_bucket_name_length(); Type: FUNCTION; Schema: storage; Owner: -
--

CREATE FUNCTION storage.enforce_bucket_name_length() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
begin
    if length(new.name) > 100 then
        raise exception 'bucket name "%" is too long (% characters). Max is 100.', new.name, length(new.name);
    end if;
    return new;
end;
$$;


--
-- Name: enforce_versioning_status_transition(); Type: FUNCTION; Schema: storage; Owner: -
--

CREATE FUNCTION storage.enforce_versioning_status_transition() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    IF NEW.versioning_status = OLD.versioning_status THEN
        RETURN NEW;
    END IF;

    IF NEW.versioning_status = 'DISABLED' OR
       (OLD.versioning_status = 'DISABLED' AND NEW.versioning_status = 'SUSPENDED') THEN
        RAISE EXCEPTION 'Cannot transition bucket versioning status from % to %',
            OLD.versioning_status, NEW.versioning_status;
    END IF;

    RETURN NEW;
END;
$$;


--
-- Name: extension(text); Type: FUNCTION; Schema: storage; Owner: -
--

CREATE FUNCTION storage.extension(name text) RETURNS text
    LANGUAGE plpgsql IMMUTABLE
    AS $$
DECLARE
    _parts text[];
    _filename text;
BEGIN
    -- Split on "/" to get path segments
    SELECT string_to_array(name, '/') INTO _parts;
    -- Get the last path segment (the actual filename)
    SELECT _parts[array_length(_parts, 1)] INTO _filename;
    -- Extract extension: reverse, split on '.', then reverse again
    RETURN reverse(split_part(reverse(_filename), '.', 1));
END
$$;


--
-- Name: filename(text); Type: FUNCTION; Schema: storage; Owner: -
--

CREATE FUNCTION storage.filename(name text) RETURNS text
    LANGUAGE plpgsql IMMUTABLE
    AS $$
DECLARE
    _parts text[];
BEGIN
    SELECT string_to_array(name, '/') INTO _parts;
    RETURN _parts[array_length(_parts, 1)];
END
$$;


--
-- Name: foldername(text); Type: FUNCTION; Schema: storage; Owner: -
--

CREATE FUNCTION storage.foldername(name text) RETURNS text[]
    LANGUAGE plpgsql IMMUTABLE
    AS $$
DECLARE
    _parts text[];
BEGIN
    -- Split on "/" to get path segments
    SELECT string_to_array(name, '/') INTO _parts;
    -- Return everything except the last segment
    RETURN _parts[1 : array_length(_parts,1) - 1];
END
$$;


--
-- Name: get_common_prefix(text, text, text); Type: FUNCTION; Schema: storage; Owner: -
--

CREATE FUNCTION storage.get_common_prefix(p_key text, p_prefix text, p_delimiter text) RETURNS text
    LANGUAGE sql IMMUTABLE
    AS $$
SELECT CASE
    WHEN p_delimiter <> ''
         AND position(p_delimiter IN substring(p_key FROM length(p_prefix) + 1)) > 0
    THEN left(
        p_key,
        length(p_prefix)
            + position(p_delimiter IN substring(p_key FROM length(p_prefix) + 1))
            + length(p_delimiter) - 1
    )
    ELSE NULL
END;
$$;


--
-- Name: get_size_by_bucket(text, text); Type: FUNCTION; Schema: storage; Owner: -
--

CREATE FUNCTION storage.get_size_by_bucket(noncurrent_versions text DEFAULT 'include'::text, delete_markers text DEFAULT 'include'::text) RETURNS TABLE(size bigint, bucket_id text)
    LANGUAGE plpgsql STABLE
    AS $$
BEGIN
    -- COALESCE first: NULL NOT IN (...) evaluates to NULL (not TRUE), so a
    -- bare NOT IN check silently leaves an explicit NULL argument unreset.
    noncurrent_versions := COALESCE(noncurrent_versions, 'include');
    delete_markers := COALESCE(delete_markers, 'include');
    IF noncurrent_versions NOT IN ('exclude', 'only', 'include') THEN
        noncurrent_versions := 'include';
    END IF;
    IF delete_markers NOT IN ('exclude', 'only', 'include') THEN
        delete_markers := 'include';
    END IF;

    return query
        select sum((metadata->>'size')::bigint)::bigint as size, obj.bucket_id
        from "storage".objects as obj
        where (noncurrent_versions != 'exclude' OR obj.archived_at IS NULL)
          and (noncurrent_versions != 'only' OR obj.archived_at IS NOT NULL)
          and (delete_markers != 'exclude' OR NOT obj.is_delete_marker)
          and (delete_markers != 'only' OR obj.is_delete_marker)
        group by obj.bucket_id;
END
$$;


--
-- Name: list_multipart_uploads_with_delimiter(text, text, text, integer, text, text, text); Type: FUNCTION; Schema: storage; Owner: -
--

CREATE FUNCTION storage.list_multipart_uploads_with_delimiter(bucket_id text, prefix_param text, delimiter_param text, max_keys integer DEFAULT 100, next_key_token text DEFAULT ''::text, next_upload_token text DEFAULT ''::text, raw_prefix_param text DEFAULT NULL::text) RETURNS TABLE(key text, id text, created_at timestamp with time zone)
    LANGUAGE sql STABLE
    AS $_$
WITH candidates AS (
    SELECT
        upload.key AS object_key,
        CASE
            WHEN position($3 IN substring(upload.key FROM length(coalesce($7, $2)) + 1)) > 0
            THEN left(
                upload.key,
                length(coalesce($7, $2))
                    + position($3 IN substring(upload.key FROM length(coalesce($7, $2)) + 1))
                    + length($3) - 1
            )
            ELSE upload.key
        END AS result_key,
        upload.id,
        upload.created_at,
        position($3 IN substring(upload.key FROM length(coalesce($7, $2)) + 1)) > 0 AS is_common_prefix
    FROM storage.s3_multipart_uploads AS upload
    WHERE upload.bucket_id = $1
      AND upload.key COLLATE "C" LIKE $2 || '%'
), filtered AS (
    SELECT candidate.*
    FROM candidates AS candidate
    WHERE $5 = ''
       OR candidate.result_key COLLATE "C" > $5
       OR (
           candidate.result_key COLLATE "C" = $5
           AND NOT candidate.is_common_prefix
           AND $6 <> ''
           -- A completed or aborted marker repeats the remaining same-key uploads.
           AND COALESCE(
               (candidate.created_at, candidate.id COLLATE "C") > (
                   SELECT marker.created_at, marker.id COLLATE "C"
                   FROM storage.s3_multipart_uploads AS marker
                   WHERE marker.bucket_id = $1
                     AND marker.key COLLATE "C" = $5
                     AND marker.id = $6
               ),
               TRUE
           )
       )
), ranked AS (
    SELECT
        filtered.*,
        row_number() OVER (
            PARTITION BY filtered.result_key COLLATE "C"
            ORDER BY filtered.created_at, filtered.id COLLATE "C"
        ) AS prefix_rank
    FROM filtered
)
SELECT ranked.result_key, ranked.id, ranked.created_at
FROM ranked
WHERE NOT ranked.is_common_prefix OR ranked.prefix_rank = 1
ORDER BY ranked.result_key COLLATE "C", ranked.created_at, ranked.id COLLATE "C"
LIMIT $4;
$_$;


--
-- Name: list_objects_with_delimiter(text, text, text, integer, text, text, text, text, text, timestamp with time zone, text); Type: FUNCTION; Schema: storage; Owner: -
--

CREATE FUNCTION storage.list_objects_with_delimiter(_bucket_id text, prefix_param text, delimiter_param text, max_keys integer DEFAULT 100, start_after text DEFAULT ''::text, next_token text DEFAULT ''::text, sort_order text DEFAULT 'asc'::text, noncurrent_versions text DEFAULT 'exclude'::text, delete_markers text DEFAULT 'exclude'::text, next_token_archived_at timestamp with time zone DEFAULT NULL::timestamp with time zone, next_token_version text DEFAULT ''::text) RETURNS TABLE(name text, id uuid, metadata jsonb, updated_at timestamp with time zone, created_at timestamp with time zone, last_accessed_at timestamp with time zone, version text, archived_at timestamp with time zone, is_delete_marker boolean, is_versioned boolean)
    LANGUAGE plpgsql STABLE
    AS $_$
DECLARE
    v_peek_name TEXT;
    v_current RECORD;
    v_common_prefix TEXT;

    -- Configuration
    v_is_asc BOOLEAN;
    v_prefix TEXT;
    v_start TEXT;
    v_start_relative TEXT;
    v_upper_bound TEXT;
    v_file_batch_size INT;
    v_version_filter TEXT;

    -- true when noncurrent_versions can return >1 row per name; keeps them
    -- ordered most-recent-first and lets pagination resume mid-key
    v_multi_row BOOLEAN;
    v_name_order TEXT;
    v_exact_range_predicate TEXT;
    v_strict_range_predicate TEXT;
    v_inclusive_range_predicate TEXT;

    -- Seek state for the current name. archived_at is normalized to JavaScript's
    -- millisecond precision and version breaks ties within the same millisecond.
    -- Current rows use 'infinity'; NULL means no tiebreak has been established.
    v_next_seek TEXT;
    v_next_seek_at TIMESTAMPTZ;
    v_next_seek_version TEXT;
    v_next_seek_strict BOOLEAN := false;
    v_cursor_is_folder BOOLEAN;
    v_count INT := 0;
    v_previous_seek TEXT;
    v_previous_seek_at TIMESTAMPTZ;
    v_previous_seek_version TEXT;
    v_previous_count INT;

    -- Dynamic SQL for batch query only
    v_batch_query TEXT;
    v_batch_query_strict TEXT;
    v_delete_marker_peek_query TEXT;
    v_delete_marker_peek_query_strict TEXT;

BEGIN
    -- ========================================================================
    -- INITIALIZATION
    -- ========================================================================
    v_is_asc := lower(coalesce(sort_order, 'asc')) = 'asc';
    v_prefix := coalesce(prefix_param, '');
    v_start := CASE WHEN coalesce(next_token, '') <> '' THEN next_token ELSE coalesce(start_after, '') END;
    v_file_batch_size := LEAST(GREATEST(max_keys * 2, 100), 1000);
    v_next_seek_at := NULL;
    v_next_seek_version := '';

    -- COALESCE first: NULL NOT IN (...) evaluates to NULL (not TRUE), so a
    -- bare NOT IN check silently leaves an explicit NULL argument unreset.
    noncurrent_versions := COALESCE(noncurrent_versions, 'exclude');
    delete_markers := COALESCE(delete_markers, 'exclude');
    IF noncurrent_versions NOT IN ('exclude', 'only', 'include') THEN
        noncurrent_versions := 'exclude';
    END IF;
    IF delete_markers NOT IN ('exclude', 'only', 'include') THEN
        delete_markers := 'exclude';
    END IF;

    v_multi_row := noncurrent_versions IN ('only', 'include');
    v_name_order := CASE WHEN v_is_asc THEN 'ASC' ELSE 'DESC' END;

    v_version_filter := '';
    IF noncurrent_versions = 'exclude' THEN
        v_version_filter := v_version_filter || ' AND o.archived_at IS NULL';
    ELSIF noncurrent_versions = 'only' THEN
        v_version_filter := v_version_filter || ' AND o.archived_at IS NOT NULL';
    END IF;
    IF delete_markers = 'exclude' THEN
        v_version_filter := v_version_filter || ' AND NOT o.is_delete_marker';
    ELSIF delete_markers = 'only' THEN
        v_version_filter := v_version_filter || ' AND o.is_delete_marker';
    END IF;

    -- Calculate upper bound for prefix filtering (bytewise, using COLLATE "C")
    IF v_prefix = '' THEN
        v_upper_bound := NULL;
    ELSE
        v_upper_bound := left(v_prefix, -1) || chr(ascii(right(v_prefix, 1)) + 1);
    END IF;

    -- Keep caller-provided cursors inside the requested prefix range.
    IF v_start <> '' AND v_upper_bound IS NOT NULL THEN
        IF v_is_asc THEN
            IF v_start COLLATE "C" < v_prefix COLLATE "C" THEN
                v_start := '';
            ELSIF v_start COLLATE "C" >= v_upper_bound COLLATE "C" THEN
                RETURN;
            END IF;
        ELSE
            IF v_start COLLATE "C" < v_prefix COLLATE "C" THEN
                RETURN;
            ELSIF v_start COLLATE "C" >= v_upper_bound COLLATE "C" THEN
                v_start := '';
            END IF;
        END IF;
    END IF;

    v_start_relative := substring(v_start FROM length(v_prefix) + 1);

    -- Direction affects only the indexed name range and its ordering. Cursor
    -- state transitions and within-key version ordering stay shared.
    IF v_is_asc THEN
        v_exact_range_predicate := 'TRUE';
        v_strict_range_predicate := 'o.name COLLATE "C" > $2';
        v_inclusive_range_predicate := 'o.name COLLATE "C" >= $2';
        IF v_upper_bound IS NOT NULL THEN
            v_exact_range_predicate := 'o.name COLLATE "C" < $3';
            v_strict_range_predicate := v_strict_range_predicate || ' AND o.name COLLATE "C" < $3';
            v_inclusive_range_predicate := v_inclusive_range_predicate || ' AND o.name COLLATE "C" < $3';
        END IF;
    ELSE
        v_exact_range_predicate := 'TRUE';
        v_strict_range_predicate := 'o.name COLLATE "C" < $2';
        v_inclusive_range_predicate := 'o.name COLLATE "C" < $2';
        IF v_prefix <> '' THEN
            v_exact_range_predicate := 'o.name COLLATE "C" >= $3';
            v_strict_range_predicate := v_strict_range_predicate || ' AND o.name COLLATE "C" >= $3';
            v_inclusive_range_predicate := v_inclusive_range_predicate || ' AND o.name COLLATE "C" >= $3';
        END IF;
    END IF;

    -- Build batch query (dynamic SQL - called infrequently, amortized over many rows)
    -- The multi-row order matches the externally serialized cursor exactly:
    -- archived_at at millisecond precision, then version as the final tiebreak.
    --
    -- When v_multi_row, the seek is a keyset tuple comparison ("name > $2 OR
    -- (name = $2 AND tiebreak)") - Postgres won't split that OR into indexable
    -- form (confirmed even with fully literal values), so as one WHERE clause
    -- it forces a full bucket scan filtered row-by-row. Splitting it into two
    -- independently-indexable branches (exact name match with the tiebreak
    -- filter, vs. strictly-past names) combined with UNION ALL lets each
    -- branch keep name as a real index condition; the outer ORDER BY/LIMIT
    -- re-merges them into the same page the single query used to produce.
    IF v_multi_row THEN
        v_batch_query := format(
            $sql$
            SELECT *
            FROM (
                (
                    SELECT o.name, o.id, o.updated_at, o.created_at,
                           o.last_accessed_at, o.metadata, o.version,
                           o.archived_at, o.is_delete_marker, o.is_versioned
                    FROM storage.objects o
                    WHERE o.bucket_id = $1
                      AND o.name COLLATE "C" = $2
                      AND %s
                      AND NOT $7::boolean
                      AND (
                          $5::timestamptz IS NULL
                          OR COALESCE(date_trunc('milliseconds', o.archived_at), 'infinity'::timestamptz) < $5
                          OR (
                              COALESCE(date_trunc('milliseconds', o.archived_at), 'infinity'::timestamptz) = $5
                              AND COALESCE(o.version, '') > $6
                          )
                      )
                      %s
                    ORDER BY
                        COALESCE(date_trunc('milliseconds', o.archived_at), 'infinity'::timestamptz) DESC,
                        COALESCE(o.version, '') ASC
                    LIMIT $4
                )
                UNION ALL
                (
                    SELECT o.name, o.id, o.updated_at, o.created_at,
                           o.last_accessed_at, o.metadata, o.version,
                           o.archived_at, o.is_delete_marker, o.is_versioned
                    FROM storage.objects o
                    WHERE o.bucket_id = $1
                      AND %s
                      %s
                    ORDER BY
                        o.name COLLATE "C" %s,
                        COALESCE(date_trunc('milliseconds', o.archived_at), 'infinity'::timestamptz) DESC,
                        COALESCE(o.version, '') ASC
                    LIMIT $4
                )
            ) sub
            ORDER BY
                sub.name COLLATE "C" %s,
                COALESCE(date_trunc('milliseconds', sub.archived_at), 'infinity'::timestamptz) DESC,
                COALESCE(sub.version, '') ASC
            LIMIT $4
            $sql$,
            v_exact_range_predicate,
            v_version_filter,
            v_strict_range_predicate,
            v_version_filter,
            v_name_order,
            v_name_order
        );
    ELSE
        v_batch_query := format(
            $sql$
            SELECT o.name, o.id, o.updated_at, o.created_at,
                   o.last_accessed_at, o.metadata, o.version,
                   o.archived_at, o.is_delete_marker, o.is_versioned
            FROM storage.objects o
            WHERE o.bucket_id = $1
              AND %s
              %s
            ORDER BY o.name COLLATE "C" %s, o.archived_at DESC
            LIMIT $4
            $sql$,
            v_inclusive_range_predicate,
            v_version_filter,
            v_name_order
        );

        -- Strict counterpart of the query above: used once the single-row
        -- ASC batch advance (below) has left v_next_seek pointing at the
        -- last row already emitted, so an inclusive predicate would
        -- re-match it forever. Only single-row mode ever sets strict mode,
        -- so this variant is never needed when v_multi_row.
        v_batch_query_strict := format(
            $sql$
            SELECT o.name, o.id, o.updated_at, o.created_at,
                   o.last_accessed_at, o.metadata, o.version,
                   o.archived_at, o.is_delete_marker, o.is_versioned
            FROM storage.objects o
            WHERE o.bucket_id = $1
              AND %s
              %s
            ORDER BY o.name COLLATE "C" %s, o.archived_at DESC
            LIMIT $4
            $sql$,
            v_strict_range_predicate,
            v_version_filter,
            v_name_order
        );
    END IF;

    -- The static peek predicates cannot use the partial delete-marker index
    -- once PL/pgSQL switches to a generic plan because whether
    -- is_delete_marker is required remains parameter-dependent. Reuse the
    -- already-specialized batch query with a one-row limit for this sparse
    -- filter so the plan sees a literal `o.is_delete_marker` predicate.
    IF delete_markers = 'only' THEN
        v_delete_marker_peek_query :=
            'SELECT marker_page.name FROM (' || v_batch_query || ') marker_page LIMIT 1';
        IF NOT v_multi_row THEN
            v_delete_marker_peek_query_strict :=
                'SELECT marker_page.name FROM (' || v_batch_query_strict || ') marker_page LIMIT 1';
        END IF;
    END IF;

    -- ========================================================================
    -- SEEK INITIALIZATION: Determine starting position
    -- ========================================================================
    IF v_start = '' THEN
        IF v_is_asc THEN
            v_next_seek := v_prefix;
        ELSE
            -- DESC without cursor performs one specialized initial seek so
            -- partial current-version and delete-marker indexes remain available.
            EXECUTE format(
                'SELECT o.name FROM storage.objects o WHERE o.bucket_id = $1%s%s ORDER BY o.name COLLATE "C" DESC LIMIT 1',
                CASE WHEN v_upper_bound IS NOT NULL
                    THEN ' AND o.name COLLATE "C" >= $2 AND o.name COLLATE "C" < $3'
                    ELSE ''
                END,
                v_version_filter
            )
            INTO v_next_seek
            USING _bucket_id, v_prefix, v_upper_bound;

            IF v_next_seek IS NOT NULL THEN
                v_next_seek := v_next_seek || delimiter_param;
            ELSE
                RETURN;
            END IF;
        END IF;
    ELSE
        -- Folder continuation tokens retain their trailing delimiter. A
        -- delimiter-less startAfter is always a literal key boundary.
        v_cursor_is_folder := delimiter_param <> ''
            AND v_start_relative <> ''
            AND right(v_start_relative, length(delimiter_param)) = delimiter_param;

        IF v_cursor_is_folder THEN
            v_next_seek := CASE
                WHEN right(v_start, length(delimiter_param)) = delimiter_param
                    THEN v_start
                ELSE v_start || delimiter_param
            END;
            IF v_is_asc THEN
                v_next_seek := left(v_next_seek, -1)
                    || chr(ascii(right(v_next_seek, 1)) + 1);
            END IF;
            v_next_seek_strict := NOT v_is_asc;
        ELSE
            -- leaf object: when v_multi_row, stay on v_start with the
            -- caller-supplied tiebreak so a page boundary mid-key resumes
            -- that key's remaining rows instead of skipping them. Truncate
            -- to milliseconds like every other v_next_seek_at assignment -
            -- harmless today since object.ts's cursor always round-trips
            -- through JS Date first, but this shouldn't rely on that.
            IF v_multi_row THEN
                v_next_seek := v_start;
                v_next_seek_at := date_trunc('milliseconds', next_token_archived_at);
                v_next_seek_version := coalesce(next_token_version, '');
                v_next_seek_strict := coalesce(next_token, '') = '';
            ELSIF v_is_asc THEN
                v_next_seek := v_start;
                v_next_seek_strict := true;
            ELSE
                v_next_seek := v_start;
            END IF;
        END IF;
    END IF;

    -- ========================================================================
    -- MAIN LOOP: Hybrid peek-then-batch algorithm
    -- Uses STATIC SQL for peek (hot path) and DYNAMIC SQL for batch
    -- ========================================================================
    LOOP
        EXIT WHEN v_count >= max_keys;

        v_previous_seek := v_next_seek;
        v_previous_seek_at := v_next_seek_at;
        v_previous_seek_version := v_next_seek_version;
        v_previous_count := v_count;

        -- STEP 1: PEEK using STATIC SQL (plan cached, very fast)
        -- v_multi_row is branched here (rather than folded into the WHERE
        -- clause as a bound parameter) so each concrete query keeps an
        -- unconditional seek predicate - once PL/pgSQL switches to its
        -- cached generic plan (after 5 calls), a parameter-gated
        -- "(NOT v_multi_row AND name >= $x) OR (v_multi_row AND ...)"
        -- predicate stops the planner from using name as an index
        -- condition at all, degrading every subsequent peek to a full
        -- index scan filtered row-by-row instead of a bounded range scan.
        -- v_multi_row's seek predicate is a keyset tuple comparison
        -- ("name > x OR (name = x AND tiebreak)") - Postgres does not
        -- split this OR into indexable form even with fully literal
        -- values, so it falls back to a full scan filtered row-by-row.
        -- Splitting it into two independently-indexable branches (exact
        -- name match with the tiebreak filter, vs. strictly-past name)
        -- combined with UNION ALL lets each branch keep name as a real
        -- index condition; the outer ORDER BY/LIMIT picks whichever of
        -- the (at most 2) rows sorts first.
        IF delete_markers = 'only' THEN
            EXECUTE CASE WHEN v_next_seek_strict AND NOT v_multi_row
                THEN v_delete_marker_peek_query_strict
                ELSE v_delete_marker_peek_query
            END
                INTO v_peek_name
                USING _bucket_id, v_next_seek,
                    CASE WHEN v_is_asc THEN COALESCE(v_upper_bound, v_prefix) ELSE v_prefix END,
                    1, v_next_seek_at, v_next_seek_version, v_next_seek_strict;
        ELSIF v_multi_row THEN
            IF v_is_asc THEN
                IF v_upper_bound IS NOT NULL THEN
                    SELECT sub.name INTO v_peek_name FROM (
                        (SELECT o.name FROM storage.objects o
                         WHERE o.bucket_id = _bucket_id AND o.name COLLATE "C" = v_next_seek
                           AND o.name COLLATE "C" < v_upper_bound
                           AND NOT v_next_seek_strict
                           AND (v_next_seek_at IS NULL
                                OR COALESCE(date_trunc('milliseconds', o.archived_at), 'infinity'::timestamptz) < v_next_seek_at
                                OR (COALESCE(date_trunc('milliseconds', o.archived_at), 'infinity'::timestamptz) = v_next_seek_at
                                    AND COALESCE(o.version, '') > v_next_seek_version))
                           AND (noncurrent_versions != 'exclude' OR o.archived_at IS NULL)
                           AND (noncurrent_versions != 'only' OR o.archived_at IS NOT NULL)
                           AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                           AND (delete_markers != 'only' OR o.is_delete_marker)
                         ORDER BY COALESCE(date_trunc('milliseconds', o.archived_at), 'infinity'::timestamptz) DESC, COALESCE(o.version, '') ASC LIMIT 1)
                        UNION ALL
                        (SELECT o.name FROM storage.objects o
                         WHERE o.bucket_id = _bucket_id AND o.name COLLATE "C" > v_next_seek AND o.name COLLATE "C" < v_upper_bound
                           AND (noncurrent_versions != 'exclude' OR o.archived_at IS NULL)
                           AND (noncurrent_versions != 'only' OR o.archived_at IS NOT NULL)
                           AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                           AND (delete_markers != 'only' OR o.is_delete_marker)
                         ORDER BY o.name COLLATE "C" ASC LIMIT 1)
                    ) sub ORDER BY sub.name COLLATE "C" ASC LIMIT 1;
                ELSE
                    SELECT sub.name INTO v_peek_name FROM (
                        (SELECT o.name FROM storage.objects o
                         WHERE o.bucket_id = _bucket_id AND o.name COLLATE "C" = v_next_seek
                           AND NOT v_next_seek_strict
                           AND (v_next_seek_at IS NULL
                                OR COALESCE(date_trunc('milliseconds', o.archived_at), 'infinity'::timestamptz) < v_next_seek_at
                                OR (COALESCE(date_trunc('milliseconds', o.archived_at), 'infinity'::timestamptz) = v_next_seek_at
                                    AND COALESCE(o.version, '') > v_next_seek_version))
                           AND (noncurrent_versions != 'exclude' OR o.archived_at IS NULL)
                           AND (noncurrent_versions != 'only' OR o.archived_at IS NOT NULL)
                           AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                           AND (delete_markers != 'only' OR o.is_delete_marker)
                         ORDER BY COALESCE(date_trunc('milliseconds', o.archived_at), 'infinity'::timestamptz) DESC, COALESCE(o.version, '') ASC LIMIT 1)
                        UNION ALL
                        (SELECT o.name FROM storage.objects o
                         WHERE o.bucket_id = _bucket_id AND o.name COLLATE "C" > v_next_seek
                           AND (noncurrent_versions != 'exclude' OR o.archived_at IS NULL)
                           AND (noncurrent_versions != 'only' OR o.archived_at IS NOT NULL)
                           AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                           AND (delete_markers != 'only' OR o.is_delete_marker)
                         ORDER BY o.name COLLATE "C" ASC LIMIT 1)
                    ) sub ORDER BY sub.name COLLATE "C" ASC LIMIT 1;
                END IF;
            ELSE
                IF v_upper_bound IS NOT NULL THEN
                    SELECT sub.name INTO v_peek_name FROM (
                        (SELECT o.name FROM storage.objects o
                         WHERE o.bucket_id = _bucket_id AND o.name COLLATE "C" = v_next_seek
                           AND o.name COLLATE "C" >= v_prefix
                           AND NOT v_next_seek_strict
                           AND (v_next_seek_at IS NULL
                                OR COALESCE(date_trunc('milliseconds', o.archived_at), 'infinity'::timestamptz) < v_next_seek_at
                                OR (COALESCE(date_trunc('milliseconds', o.archived_at), 'infinity'::timestamptz) = v_next_seek_at
                                    AND COALESCE(o.version, '') > v_next_seek_version))
                           AND (noncurrent_versions != 'exclude' OR o.archived_at IS NULL)
                           AND (noncurrent_versions != 'only' OR o.archived_at IS NOT NULL)
                           AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                           AND (delete_markers != 'only' OR o.is_delete_marker)
                         ORDER BY COALESCE(date_trunc('milliseconds', o.archived_at), 'infinity'::timestamptz) DESC, COALESCE(o.version, '') ASC LIMIT 1)
                        UNION ALL
                        (SELECT o.name FROM storage.objects o
                         WHERE o.bucket_id = _bucket_id AND o.name COLLATE "C" < v_next_seek AND o.name COLLATE "C" >= v_prefix
                           AND (noncurrent_versions != 'exclude' OR o.archived_at IS NULL)
                           AND (noncurrent_versions != 'only' OR o.archived_at IS NOT NULL)
                           AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                           AND (delete_markers != 'only' OR o.is_delete_marker)
                         ORDER BY o.name COLLATE "C" DESC LIMIT 1)
                    ) sub ORDER BY sub.name COLLATE "C" DESC LIMIT 1;
                ELSE
                    SELECT sub.name INTO v_peek_name FROM (
                        (SELECT o.name FROM storage.objects o
                         WHERE o.bucket_id = _bucket_id AND o.name COLLATE "C" = v_next_seek
                           AND NOT v_next_seek_strict
                           AND (v_next_seek_at IS NULL
                                OR COALESCE(date_trunc('milliseconds', o.archived_at), 'infinity'::timestamptz) < v_next_seek_at
                                OR (COALESCE(date_trunc('milliseconds', o.archived_at), 'infinity'::timestamptz) = v_next_seek_at
                                    AND COALESCE(o.version, '') > v_next_seek_version))
                           AND (noncurrent_versions != 'exclude' OR o.archived_at IS NULL)
                           AND (noncurrent_versions != 'only' OR o.archived_at IS NOT NULL)
                           AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                           AND (delete_markers != 'only' OR o.is_delete_marker)
                         ORDER BY COALESCE(date_trunc('milliseconds', o.archived_at), 'infinity'::timestamptz) DESC, COALESCE(o.version, '') ASC LIMIT 1)
                        UNION ALL
                        (SELECT o.name FROM storage.objects o
                         WHERE o.bucket_id = _bucket_id AND o.name COLLATE "C" < v_next_seek
                           AND (noncurrent_versions != 'exclude' OR o.archived_at IS NULL)
                           AND (noncurrent_versions != 'only' OR o.archived_at IS NOT NULL)
                           AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                           AND (delete_markers != 'only' OR o.is_delete_marker)
                         ORDER BY o.name COLLATE "C" DESC LIMIT 1)
                    ) sub ORDER BY sub.name COLLATE "C" DESC LIMIT 1;
                END IF;
            END IF;
        ELSE
            -- Single-row mode is always noncurrent_versions='exclude'. Keep
            -- this predicate literal so generic plans use the current index.
            IF v_is_asc THEN
                IF v_next_seek_strict AND v_upper_bound IS NOT NULL THEN
                    SELECT o.name INTO v_peek_name FROM storage.objects o
                    WHERE o.bucket_id = _bucket_id
                      AND o.name COLLATE "C" > v_next_seek
                      AND o.name COLLATE "C" < v_upper_bound
                      AND o.archived_at IS NULL
                      AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                      AND (delete_markers != 'only' OR o.is_delete_marker)
                    ORDER BY o.name COLLATE "C" ASC LIMIT 1;
                ELSIF v_next_seek_strict THEN
                    SELECT o.name INTO v_peek_name FROM storage.objects o
                    WHERE o.bucket_id = _bucket_id
                      AND o.name COLLATE "C" > v_next_seek
                      AND o.archived_at IS NULL
                      AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                      AND (delete_markers != 'only' OR o.is_delete_marker)
                    ORDER BY o.name COLLATE "C" ASC LIMIT 1;
                ELSIF v_upper_bound IS NOT NULL THEN
                    SELECT o.name INTO v_peek_name FROM storage.objects o
                    WHERE o.bucket_id = _bucket_id
                      AND o.name COLLATE "C" >= v_next_seek
                      AND o.name COLLATE "C" < v_upper_bound
                      AND o.archived_at IS NULL
                      AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                      AND (delete_markers != 'only' OR o.is_delete_marker)
                    ORDER BY o.name COLLATE "C" ASC LIMIT 1;
                ELSE
                    SELECT o.name INTO v_peek_name FROM storage.objects o
                    WHERE o.bucket_id = _bucket_id
                      AND o.name COLLATE "C" >= v_next_seek
                      AND o.archived_at IS NULL
                      AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                      AND (delete_markers != 'only' OR o.is_delete_marker)
                    ORDER BY o.name COLLATE "C" ASC LIMIT 1;
                END IF;
            ELSE
                IF v_upper_bound IS NOT NULL THEN
                    SELECT o.name INTO v_peek_name FROM storage.objects o
                    WHERE o.bucket_id = _bucket_id
                      AND o.name COLLATE "C" < v_next_seek
                      AND o.name COLLATE "C" >= v_prefix
                      AND o.archived_at IS NULL
                      AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                      AND (delete_markers != 'only' OR o.is_delete_marker)
                    ORDER BY o.name COLLATE "C" DESC LIMIT 1;
                ELSE
                    SELECT o.name INTO v_peek_name FROM storage.objects o
                    WHERE o.bucket_id = _bucket_id
                      AND o.name COLLATE "C" < v_next_seek
                      AND o.archived_at IS NULL
                      AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                      AND (delete_markers != 'only' OR o.is_delete_marker)
                    ORDER BY o.name COLLATE "C" DESC LIMIT 1;
                END IF;
            END IF;
        END IF;

        EXIT WHEN v_peek_name IS NULL;

        -- STEP 2: Check if this is a FOLDER or FILE
        v_common_prefix := storage.get_common_prefix(v_peek_name, v_prefix, delimiter_param);

        IF v_common_prefix IS NOT NULL THEN
            -- FOLDER: Emit and skip to next folder (no heap access needed)
            name := v_common_prefix;
            id := NULL;
            updated_at := NULL;
            created_at := NULL;
            last_accessed_at := NULL;
            metadata := NULL;
            version := NULL;
            archived_at := NULL;
            is_delete_marker := NULL;
            is_versioned := NULL;
            RETURN NEXT;
            v_count := v_count + 1;

            -- Advance seek past the folder range
            IF v_is_asc THEN
                v_next_seek := left(v_common_prefix, -1)
                    || chr(ascii(right(v_common_prefix, 1)) + 1);
            ELSE
                v_next_seek := v_common_prefix;
            END IF;
            v_next_seek_at := NULL;
            v_next_seek_version := '';
            v_next_seek_strict := NOT v_is_asc;
        ELSE
            -- FILE: Batch fetch using DYNAMIC SQL (overhead amortized over many rows)
            -- For ASC: upper_bound is the exclusive upper limit (< condition)
            -- For DESC: prefix is the inclusive lower limit (>= condition)
            FOR v_current IN EXECUTE CASE WHEN v_next_seek_strict AND NOT v_multi_row THEN v_batch_query_strict ELSE v_batch_query END
                USING _bucket_id, v_next_seek,
                CASE WHEN v_is_asc THEN COALESCE(v_upper_bound, v_prefix) ELSE v_prefix END, v_file_batch_size, v_next_seek_at, v_next_seek_version,
                v_next_seek_strict
            LOOP
                v_common_prefix := storage.get_common_prefix(v_current.name, v_prefix, delimiter_param);

                IF v_common_prefix IS NOT NULL THEN
                    -- Hit a folder: exit batch, let peek handle it. Reset
                    -- strict mode too it may have been set by an earlier
                    -- row in this same batch (see the single-row ASC advance
                    -- below), and v_next_seek here is the folder-triggering
                    -- row's own name, which the next peek must find inclusively.
                    v_next_seek := CASE
                        WHEN v_is_asc THEN v_current.name
                        ELSE v_current.name || delimiter_param
                    END;
                    v_next_seek_at := NULL;
                    v_next_seek_version := '';
                    v_next_seek_strict := false;
                    EXIT;
                END IF;

                -- Emit file
                name := v_current.name;
                id := v_current.id;
                updated_at := v_current.updated_at;
                created_at := v_current.created_at;
                last_accessed_at := v_current.last_accessed_at;
                metadata := v_current.metadata;
                version := v_current.version;
                archived_at := v_current.archived_at;
                is_delete_marker := v_current.is_delete_marker;
                is_versioned := v_current.is_versioned;
                RETURN NEXT;
                v_count := v_count + 1;

                -- when v_multi_row, stay on this name and record its
                -- archived_at as the new tiebreak so remaining rows for the
                -- same key are picked up before moving to the next name
                IF v_multi_row THEN
                    v_next_seek := v_current.name;
                    v_next_seek_at := COALESCE(date_trunc('milliseconds', v_current.archived_at), 'infinity'::timestamptz);
                    v_next_seek_version := COALESCE(v_current.version, '');
                    v_next_seek_strict := false;
                ELSIF v_is_asc THEN
                    -- Appending the delimiter as a fake lexical successor
                    -- would skip a real key like `name || '!'` (or any
                    -- character sorting below the delimiter), which sorts
                    -- between `name` and `name || delimiter`. Track the real
                    -- name and mark the next comparison strict instead.
                    v_next_seek := v_current.name;
                    v_next_seek_strict := true;
                ELSE
                    v_next_seek := v_current.name;
                END IF;

                EXIT WHEN v_count >= max_keys;
            END LOOP;
        END IF;

        IF v_count = v_previous_count
           AND v_next_seek IS NOT DISTINCT FROM v_previous_seek
           AND v_next_seek_at IS NOT DISTINCT FROM v_previous_seek_at
           AND v_next_seek_version IS NOT DISTINCT FROM v_previous_seek_version THEN
            RAISE EXCEPTION 'storage.list_objects_with_delimiter made no progress at seek (%, %, %)',
                v_next_seek, v_next_seek_at, v_next_seek_version;
        END IF;
    END LOOP;
END;
$_$;


--
-- Name: operation(); Type: FUNCTION; Schema: storage; Owner: -
--

CREATE FUNCTION storage.operation() RETURNS text
    LANGUAGE plpgsql STABLE
    AS $$
BEGIN
    RETURN current_setting('storage.operation', true);
END;
$$;


--
-- Name: protect_active_lifecycle_states(); Type: FUNCTION; Schema: storage; Owner: -
--

CREATE FUNCTION storage.protect_active_lifecycle_states() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'pg_catalog'
    AS $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM storage.bucket_lifecycle_states
        WHERE bucket_id = OLD.id
          AND NOT (
              continuation IS NULL
              OR (continuation @> '{"continuationVersion": 1}' AND continuation #> '{batch,inFlight}' IS NULL)
          )
    ) THEN
        RAISE EXCEPTION 'update or delete on table "buckets" violates foreign key constraint "bucket_lifecycle_states_bucket_id_fkey" on table "bucket_lifecycle_states"'
            USING ERRCODE = 'foreign_key_violation',
                  DETAIL = format('Key (id)=(%s) is still referenced from table "bucket_lifecycle_states".', OLD.id),
                  SCHEMA = 'storage',
                  TABLE = 'bucket_lifecycle_states',
                  CONSTRAINT = 'bucket_lifecycle_states_bucket_id_fkey';
    END IF;
    RETURN OLD;
END;
$$;


--
-- Name: protect_bucket_control_columns(); Type: FUNCTION; Schema: storage; Owner: -
--

CREATE FUNCTION storage.protect_bucket_control_columns() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'pg_catalog'
    AS $$
DECLARE
  configuration_changed boolean;
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.lifecycle_configuration IS NOT NULL
       OR NEW.lifecycle_configuration_generation IS NOT NULL THEN
      IF NOT pg_has_role(current_user, TG_ARGV[0], 'MEMBER') THEN
        RAISE EXCEPTION 'only members of the configured storage service role may insert lifecycle policy state'
          USING ERRCODE = '42501',
                HINT = format(
                  'Insert with both lifecycle columns NULL and configure lifecycle through the Storage API afterward, or insert as a member of %I.',
                  TG_ARGV[0]
                );
      END IF;
    END IF;

    RETURN NEW;
  END IF;

  configuration_changed =
    OLD.lifecycle_configuration IS DISTINCT FROM NEW.lifecycle_configuration
    OR OLD.lifecycle_configuration_generation IS DISTINCT FROM NEW.lifecycle_configuration_generation;

  IF NOT configuration_changed THEN
    RETURN NEW;
  END IF;

  IF NEW.type IS DISTINCT FROM 'STANDARD' THEN
    RAISE EXCEPTION 'bucket versioning and lifecycle controls require a Standard bucket'
      USING ERRCODE = '0A000';
  END IF;

  IF NEW.lifecycle_configuration IS NULL
     AND NEW.lifecycle_configuration_generation IS NULL THEN
    RETURN NEW;
  END IF;

  IF NEW.lifecycle_configuration IS NULL
     OR NEW.lifecycle_configuration_generation IS NULL
     OR OLD.lifecycle_configuration IS NOT DISTINCT FROM NEW.lifecycle_configuration
     OR OLD.lifecycle_configuration_generation IS NOT DISTINCT FROM NEW.lifecycle_configuration_generation THEN
    RAISE EXCEPTION 'a changed lifecycle policy requires a new non-null generation'
      USING ERRCODE = '22023';
  END IF;

  RETURN NEW;
END;
$$;


--
-- Name: protect_delete(); Type: FUNCTION; Schema: storage; Owner: -
--

CREATE FUNCTION storage.protect_delete() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    -- Check if storage.allow_delete_query is set to 'true'
    IF COALESCE(current_setting('storage.allow_delete_query', true), 'false') != 'true' THEN
        RAISE EXCEPTION 'Direct deletion from storage tables is not allowed. Use the Storage API instead.'
            USING HINT = 'This prevents accidental data loss from orphaned objects.',
                  ERRCODE = '42501';
    END IF;
    RETURN NULL;
END;
$$;


--
-- Name: reconcile_lifecycle_state(text, boolean); Type: FUNCTION; Schema: storage; Owner: -
--

CREATE FUNCTION storage.reconcile_lifecycle_state(target_bucket_id text, policy_changed boolean) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'pg_catalog'
    AS $$
DECLARE
    bucket storage.buckets%ROWTYPE;
    active boolean;
    idle boolean;
    state_generation uuid;
BEGIN
    SELECT * INTO bucket FROM storage.buckets WHERE id = target_bucket_id FOR NO KEY UPDATE;
    IF NOT FOUND THEN
        RETURN;
    END IF;

    SELECT continuation IS NULL OR (
               continuation @> '{"continuationVersion": 1}'
               AND continuation #> '{batch,inFlight}' IS NULL
           ), generation
    INTO idle, state_generation
    FROM storage.bucket_lifecycle_states
    WHERE bucket_id = target_bucket_id
    FOR UPDATE;

    IF bucket.lifecycle_configuration IS NULL THEN
        DELETE FROM storage.bucket_lifecycle_states
        WHERE bucket_id = target_bucket_id
          AND idle IS TRUE;

        UPDATE storage.bucket_lifecycle_states
        SET next_run_at = clock_timestamp(), updated_at = clock_timestamp()
        WHERE bucket_id = target_bucket_id
          AND idle IS NOT TRUE;
        RETURN;
    END IF;

    active := bucket.versioning_status <> 'DISABLED'
        AND bucket.lifecycle_configuration @> '{"rules":[{"status":"Enabled"}]}'::jsonb;

    -- The state row records the generation it was reconciled with so callers need not detect
    -- policy changes. Rows without a recorded generation keep their work.
    policy_changed := policy_changed OR (
        state_generation IS NOT NULL AND state_generation <> bucket.lifecycle_configuration_generation
    );

    INSERT INTO storage.bucket_lifecycle_states AS state (bucket_id, generation, next_run_at)
    VALUES (bucket.id, bucket.lifecycle_configuration_generation, CASE WHEN active THEN clock_timestamp() END)
    ON CONFLICT (bucket_id) DO UPDATE
    SET next_run_at = CASE
            WHEN policy_changed THEN
                CASE WHEN active OR idle IS NOT TRUE THEN clock_timestamp() END
            ELSE EXCLUDED.next_run_at
        END,
        generation = EXCLUDED.generation,
        claim_id = CASE WHEN policy_changed AND idle IS TRUE
                        THEN NULL ELSE state.claim_id END,
        claim_until = CASE WHEN policy_changed AND idle IS TRUE
                           THEN NULL ELSE state.claim_until END,
        continuation = CASE WHEN policy_changed AND idle IS TRUE
                            THEN NULL ELSE state.continuation END,
        failure_count = CASE WHEN policy_changed AND idle IS TRUE
                             THEN 0 ELSE state.failure_count END,
        last_error = CASE WHEN policy_changed AND idle IS TRUE
                          THEN NULL ELSE state.last_error END,
        updated_at = clock_timestamp()
    WHERE policy_changed OR (state.next_run_at IS NULL AND EXCLUDED.next_run_at IS NOT NULL);
END;
$$;


--
-- Name: search(text, text, integer, integer, integer, text, text, text, text, text); Type: FUNCTION; Schema: storage; Owner: -
--

CREATE FUNCTION storage.search(prefix text, bucketname text, limits integer DEFAULT 100, levels integer DEFAULT 1, offsets integer DEFAULT 0, search text DEFAULT ''::text, sortcolumn text DEFAULT 'name'::text, sortorder text DEFAULT 'asc'::text, noncurrent_versions text DEFAULT 'exclude'::text, delete_markers text DEFAULT 'exclude'::text) RETURNS TABLE(name text, id uuid, updated_at timestamp with time zone, created_at timestamp with time zone, last_accessed_at timestamp with time zone, metadata jsonb, version text, archived_at timestamp with time zone, is_delete_marker boolean, is_versioned boolean)
    LANGUAGE plpgsql STABLE
    AS $_$
DECLARE
    v_peek_name TEXT;
    v_current RECORD;
    v_common_prefix TEXT;
    v_delimiter CONSTANT TEXT := '/';

    -- Configuration
    v_limit INT;
    v_prefix TEXT;
    v_prefix_lower TEXT;
    v_prefix_len INT;
    v_prefix_start INT;
    v_combined_levels INT;
    v_is_asc BOOLEAN;
    v_order_by TEXT;
    v_sort_order TEXT;
    v_upper_bound TEXT;
    v_file_batch_size INT;
    v_version_filter TEXT;
    v_multi_row BOOLEAN;

    -- Dynamic SQL for batch query only
    v_batch_query TEXT;
    v_delete_marker_peek_query TEXT;
    v_delete_marker_peek_query_strict TEXT;

    -- Seek state
    v_next_seek TEXT;
    v_next_seek_at TIMESTAMPTZ;
    v_next_seek_version TEXT;
    v_next_seek_strict BOOLEAN := false;
    v_count INT := 0;
    v_skipped INT := 0;
    v_previous_seek TEXT;
    v_previous_seek_at TIMESTAMPTZ;
    v_previous_seek_version TEXT;
    v_previous_count INT;
    v_previous_skipped INT;
BEGIN
    -- ========================================================================
    -- INITIALIZATION
    -- ========================================================================
    v_limit := LEAST(coalesce(limits, 100), 1500);
    v_prefix := coalesce(prefix, '') || coalesce(search, '');
    v_prefix_lower := lower(v_prefix);
    v_prefix_len := length(coalesce(prefix, ''));
    v_prefix_start := coalesce(array_length(string_to_array(coalesce(prefix, ''), v_delimiter), 1), 1);
    v_combined_levels := coalesce(array_length(string_to_array(v_prefix, v_delimiter), 1), 1);
    v_is_asc := lower(coalesce(sortorder, 'asc')) = 'asc';
    v_file_batch_size := LEAST(GREATEST(v_limit * 2, 100), 1000);
    v_next_seek_at := NULL;
    v_next_seek_version := '';

    -- COALESCE first: NULL NOT IN (...) evaluates to NULL (not TRUE), so a
    -- bare NOT IN check silently leaves an explicit NULL argument unreset.
    noncurrent_versions := COALESCE(noncurrent_versions, 'exclude');
    delete_markers := COALESCE(delete_markers, 'exclude');
    IF noncurrent_versions NOT IN ('exclude', 'only', 'include') THEN
        noncurrent_versions := 'exclude';
    END IF;
    IF delete_markers NOT IN ('exclude', 'only', 'include') THEN
        delete_markers := 'exclude';
    END IF;

    v_multi_row := noncurrent_versions IN ('only', 'include');

    v_version_filter := '';
    IF noncurrent_versions = 'exclude' THEN
        v_version_filter := v_version_filter || ' AND o.archived_at IS NULL';
    ELSIF noncurrent_versions = 'only' THEN
        v_version_filter := v_version_filter || ' AND o.archived_at IS NOT NULL';
    END IF;
    IF delete_markers = 'exclude' THEN
        v_version_filter := v_version_filter || ' AND NOT o.is_delete_marker';
    ELSIF delete_markers = 'only' THEN
        v_version_filter := v_version_filter || ' AND o.is_delete_marker';
    END IF;

    -- Validate sort column
    CASE lower(coalesce(sortcolumn, 'name'))
        WHEN 'name' THEN v_order_by := 'name';
        WHEN 'updated_at' THEN v_order_by := 'updated_at';
        WHEN 'created_at' THEN v_order_by := 'created_at';
        WHEN 'last_accessed_at' THEN v_order_by := 'last_accessed_at';
        ELSE v_order_by := 'name';
    END CASE;

    v_sort_order := CASE WHEN v_is_asc THEN 'asc' ELSE 'desc' END;

    -- ========================================================================
    -- NON-NAME SORTING: Use path_tokens approach
    -- ========================================================================
    IF v_order_by != 'name' THEN
        RETURN QUERY EXECUTE format(
            $sql$
            WITH folders AS (
                SELECT array_to_string(path_tokens[$1:$2], '/') AS folder
                FROM storage.objects
                WHERE objects.name ILIKE $3 || '%%'
                  AND bucket_id = $4
                  AND array_length(objects.path_tokens, 1) <> $2
                  AND ($7 != 'exclude' OR objects.archived_at IS NULL)
                  AND ($7 != 'only' OR objects.archived_at IS NOT NULL)
                  AND ($8 != 'exclude' OR NOT objects.is_delete_marker)
                  AND ($8 != 'only' OR objects.is_delete_marker)
                GROUP BY folder
                ORDER BY folder %s
            )
            (SELECT folder AS "name",
                   NULL::uuid AS id,
                   NULL::timestamptz AS updated_at,
                   NULL::timestamptz AS created_at,
                   NULL::timestamptz AS last_accessed_at,
                   NULL::jsonb AS metadata,
                   NULL::text AS version,
                   NULL::timestamptz AS archived_at,
                   NULL::boolean AS is_delete_marker,
                   NULL::boolean AS is_versioned FROM folders)
            UNION ALL
            (SELECT array_to_string(path_tokens[$1:$2], '/') AS "name",
                   id, updated_at, created_at, last_accessed_at, metadata,
                   version, archived_at, is_delete_marker, is_versioned
             FROM storage.objects
             WHERE objects.name ILIKE $3 || '%%'
               AND bucket_id = $4
               AND array_length(objects.path_tokens, 1) = $2
               AND ($7 != 'exclude' OR objects.archived_at IS NULL)
               AND ($7 != 'only' OR objects.archived_at IS NOT NULL)
               AND ($8 != 'exclude' OR NOT objects.is_delete_marker)
               AND ($8 != 'only' OR objects.is_delete_marker)
             -- name, then version, as tiebreaks so two versions of the same
             -- key tying on the sort column still sort deterministically
             ORDER BY %I %s, name COLLATE "C" %s, COALESCE(version, '') %s)
            LIMIT $5 OFFSET $6
            $sql$, v_sort_order, v_order_by, v_sort_order, v_sort_order, v_sort_order
        ) USING v_prefix_start, v_combined_levels, v_prefix, bucketname, v_limit, offsets, noncurrent_versions, delete_markers;
        RETURN;
    END IF;

    -- ========================================================================
    -- NAME SORTING: Hybrid skip-scan with batch optimization
    -- ========================================================================

    -- Calculate upper bound for prefix filtering
    IF v_prefix_lower = '' THEN
        v_upper_bound := NULL;
    ELSIF right(v_prefix_lower, 1) = v_delimiter THEN
        v_upper_bound := left(v_prefix_lower, -1) || chr(ascii(v_delimiter) + 1);
    ELSE
        v_upper_bound := left(v_prefix_lower, -1) || chr(ascii(right(v_prefix_lower, 1)) + 1);
    END IF;

    -- Build a resume-safe batch query. The exact-name branch returns remaining
    -- versions after the current (archived_at, version) boundary; the strict
    -- name branch returns subsequent keys. UNION ALL keeps both predicates
    -- independently indexable.
    IF v_is_asc THEN
        IF v_upper_bound IS NOT NULL THEN
            v_batch_query := 'SELECT * FROM (' ||
                '(SELECT o.name, o.id, o.updated_at, o.created_at, o.last_accessed_at, o.metadata, o.version, o.archived_at, o.is_delete_marker, o.is_versioned FROM storage.objects o ' ||
                'WHERE o.bucket_id = $1 AND lower(o.name) COLLATE "C" = $2 AND ($5::timestamptz IS NULL OR COALESCE(o.archived_at, ''infinity''::timestamptz) < $5 OR (COALESCE(o.archived_at, ''infinity''::timestamptz) = $5 AND COALESCE(o.version, '''') > $6))' ||
                v_version_filter || ' ORDER BY COALESCE(o.archived_at, ''infinity''::timestamptz) DESC, COALESCE(o.version, '''') ASC LIMIT $4) UNION ALL ' ||
                '(SELECT o.name, o.id, o.updated_at, o.created_at, o.last_accessed_at, o.metadata, o.version, o.archived_at, o.is_delete_marker, o.is_versioned FROM storage.objects o ' ||
                'WHERE o.bucket_id = $1 AND lower(o.name) COLLATE "C" > $2 AND lower(o.name) COLLATE "C" < $3' || v_version_filter ||
                ' ORDER BY lower(o.name) COLLATE "C" ASC, COALESCE(o.archived_at, ''infinity''::timestamptz) DESC, COALESCE(o.version, '''') ASC LIMIT $4)' ||
                ') sub ORDER BY lower(sub.name) COLLATE "C" ASC, COALESCE(sub.archived_at, ''infinity''::timestamptz) DESC, COALESCE(sub.version, '''') ASC LIMIT $4';
        ELSE
            v_batch_query := 'SELECT * FROM (' ||
                '(SELECT o.name, o.id, o.updated_at, o.created_at, o.last_accessed_at, o.metadata, o.version, o.archived_at, o.is_delete_marker, o.is_versioned FROM storage.objects o ' ||
                'WHERE o.bucket_id = $1 AND lower(o.name) COLLATE "C" = $2 AND ($5::timestamptz IS NULL OR COALESCE(o.archived_at, ''infinity''::timestamptz) < $5 OR (COALESCE(o.archived_at, ''infinity''::timestamptz) = $5 AND COALESCE(o.version, '''') > $6))' ||
                v_version_filter || ' ORDER BY COALESCE(o.archived_at, ''infinity''::timestamptz) DESC, COALESCE(o.version, '''') ASC LIMIT $4) UNION ALL ' ||
                '(SELECT o.name, o.id, o.updated_at, o.created_at, o.last_accessed_at, o.metadata, o.version, o.archived_at, o.is_delete_marker, o.is_versioned FROM storage.objects o ' ||
                'WHERE o.bucket_id = $1 AND lower(o.name) COLLATE "C" > $2' || v_version_filter ||
                ' ORDER BY lower(o.name) COLLATE "C" ASC, COALESCE(o.archived_at, ''infinity''::timestamptz) DESC, COALESCE(o.version, '''') ASC LIMIT $4)' ||
                ') sub ORDER BY lower(sub.name) COLLATE "C" ASC, COALESCE(sub.archived_at, ''infinity''::timestamptz) DESC, COALESCE(sub.version, '''') ASC LIMIT $4';
        END IF;
    ELSE
        IF v_upper_bound IS NOT NULL THEN
            v_batch_query := 'SELECT * FROM (' ||
                '(SELECT o.name, o.id, o.updated_at, o.created_at, o.last_accessed_at, o.metadata, o.version, o.archived_at, o.is_delete_marker, o.is_versioned FROM storage.objects o ' ||
                'WHERE o.bucket_id = $1 AND lower(o.name) COLLATE "C" = $2 AND ($5::timestamptz IS NULL OR COALESCE(o.archived_at, ''infinity''::timestamptz) < $5 OR (COALESCE(o.archived_at, ''infinity''::timestamptz) = $5 AND COALESCE(o.version, '''') > $6))' ||
                v_version_filter || ' ORDER BY COALESCE(o.archived_at, ''infinity''::timestamptz) DESC, COALESCE(o.version, '''') ASC LIMIT $4) UNION ALL ' ||
                '(SELECT o.name, o.id, o.updated_at, o.created_at, o.last_accessed_at, o.metadata, o.version, o.archived_at, o.is_delete_marker, o.is_versioned FROM storage.objects o ' ||
                'WHERE o.bucket_id = $1 AND lower(o.name) COLLATE "C" < $2 AND lower(o.name) COLLATE "C" >= $3' || v_version_filter ||
                ' ORDER BY lower(o.name) COLLATE "C" DESC, COALESCE(o.archived_at, ''infinity''::timestamptz) DESC, COALESCE(o.version, '''') ASC LIMIT $4)' ||
                ') sub ORDER BY lower(sub.name) COLLATE "C" DESC, COALESCE(sub.archived_at, ''infinity''::timestamptz) DESC, COALESCE(sub.version, '''') ASC LIMIT $4';
        ELSE
            v_batch_query := 'SELECT * FROM (' ||
                '(SELECT o.name, o.id, o.updated_at, o.created_at, o.last_accessed_at, o.metadata, o.version, o.archived_at, o.is_delete_marker, o.is_versioned FROM storage.objects o ' ||
                'WHERE o.bucket_id = $1 AND lower(o.name) COLLATE "C" = $2 AND ($5::timestamptz IS NULL OR COALESCE(o.archived_at, ''infinity''::timestamptz) < $5 OR (COALESCE(o.archived_at, ''infinity''::timestamptz) = $5 AND COALESCE(o.version, '''') > $6))' ||
                v_version_filter || ' ORDER BY COALESCE(o.archived_at, ''infinity''::timestamptz) DESC, COALESCE(o.version, '''') ASC LIMIT $4) UNION ALL ' ||
                '(SELECT o.name, o.id, o.updated_at, o.created_at, o.last_accessed_at, o.metadata, o.version, o.archived_at, o.is_delete_marker, o.is_versioned FROM storage.objects o ' ||
                'WHERE o.bucket_id = $1 AND lower(o.name) COLLATE "C" < $2' || v_version_filter ||
                ' ORDER BY lower(o.name) COLLATE "C" DESC, COALESCE(o.archived_at, ''infinity''::timestamptz) DESC, COALESCE(o.version, '''') ASC LIMIT $4)' ||
                ') sub ORDER BY lower(sub.name) COLLATE "C" DESC, COALESCE(sub.archived_at, ''infinity''::timestamptz) DESC, COALESCE(sub.version, '''') ASC LIMIT $4';
        END IF;
    END IF;

    -- Keep the delete-marker predicate literal so the cached generic
    -- plan can use idx_objects_delete_markers during the main-loop peek.
    IF delete_markers = 'only' THEN
        IF v_multi_row THEN
            v_delete_marker_peek_query :=
                'SELECT marker_page.name FROM (' || v_batch_query || ') marker_page LIMIT 1';
        ELSIF v_is_asc THEN
            -- Two separate literal query strings, not one gated by a bound
            -- boolean: folding "$n AND op1 OR NOT $n AND op2" into a single
            -- query defeats the generic plan's ability to push either
            -- comparison into the index. Branching in PL/pgSQL control flow
            -- instead keeps each query's index condition intact.
            v_delete_marker_peek_query :=
                'SELECT o.name FROM storage.objects o WHERE o.bucket_id = $1 ' ||
                'AND lower(o.name) COLLATE "C" >= $2' ||
                CASE WHEN v_upper_bound IS NOT NULL
                    THEN ' AND lower(o.name) COLLATE "C" < $3'
                    ELSE ''
                END ||
                v_version_filter ||
                ' ORDER BY lower(o.name) COLLATE "C" ASC LIMIT 1';
            -- Strict variant: used once the single-row ASC batch advance
            -- (below) has left v_next_seek pointing at the last row already
            -- emitted, so a plain >= would re-match it forever.
            v_delete_marker_peek_query_strict :=
                'SELECT o.name FROM storage.objects o WHERE o.bucket_id = $1 ' ||
                'AND lower(o.name) COLLATE "C" > $2' ||
                CASE WHEN v_upper_bound IS NOT NULL
                    THEN ' AND lower(o.name) COLLATE "C" < $3'
                    ELSE ''
                END ||
                v_version_filter ||
                ' ORDER BY lower(o.name) COLLATE "C" ASC LIMIT 1';
        ELSE
            v_delete_marker_peek_query :=
                'SELECT o.name FROM storage.objects o WHERE o.bucket_id = $1 ' ||
                'AND lower(o.name) COLLATE "C" < $2' ||
                CASE WHEN v_upper_bound IS NOT NULL
                    THEN ' AND lower(o.name) COLLATE "C" >= $3'
                    ELSE ''
                END ||
                v_version_filter ||
                ' ORDER BY lower(o.name) COLLATE "C" DESC LIMIT 1';
        END IF;
    END IF;

    -- Initialize seek position
    IF v_is_asc THEN
        v_next_seek := v_prefix_lower;
    ELSE
        -- DESC performs one specialized initial seek so partial current-version
        -- and delete-marker indexes remain available.
        EXECUTE format(
            'SELECT o.name FROM storage.objects o WHERE o.bucket_id = $1%s%s ORDER BY lower(o.name) COLLATE "C" DESC LIMIT 1',
            CASE WHEN v_upper_bound IS NOT NULL
                THEN ' AND lower(o.name) COLLATE "C" >= $2 AND lower(o.name) COLLATE "C" < $3'
                ELSE ''
            END,
            v_version_filter
        )
        INTO v_peek_name
        USING bucketname, v_prefix_lower, v_upper_bound;

        IF v_peek_name IS NOT NULL THEN
            v_next_seek := lower(v_peek_name) || v_delimiter;
        ELSE
            RETURN;
        END IF;
    END IF;

    -- ========================================================================
    -- MAIN LOOP: Hybrid peek-then-batch algorithm
    -- Uses STATIC SQL for peek (hot path) and DYNAMIC SQL for batch and
    -- the delete-marker-only path
    -- ========================================================================
    LOOP
        EXIT WHEN v_count >= v_limit;

        v_previous_seek := v_next_seek;
        v_previous_seek_at := v_next_seek_at;
        v_previous_seek_version := v_next_seek_version;
        v_previous_count := v_count;
        v_previous_skipped := v_skipped;

        -- STEP 1: PEEK
        v_peek_name := NULL;
        IF delete_markers = 'only' THEN
            EXECUTE CASE WHEN v_next_seek_strict
                THEN v_delete_marker_peek_query_strict
                ELSE v_delete_marker_peek_query
            END
                INTO v_peek_name
                USING bucketname, v_next_seek,
                    CASE WHEN v_is_asc THEN COALESCE(v_upper_bound, v_prefix_lower) ELSE v_prefix_lower END,
                    1, v_next_seek_at, v_next_seek_version;
        ELSIF v_multi_row AND v_next_seek_at IS NOT NULL THEN
            SELECT o.name INTO v_peek_name
            FROM storage.objects o
            WHERE o.bucket_id = bucketname
              AND lower(o.name) COLLATE "C" = v_next_seek
              AND (COALESCE(o.archived_at, 'infinity'::timestamptz) < v_next_seek_at
                   OR (COALESCE(o.archived_at, 'infinity'::timestamptz) = v_next_seek_at
                       AND COALESCE(o.version, '') > v_next_seek_version))
              AND (noncurrent_versions != 'exclude' OR o.archived_at IS NULL)
              AND (noncurrent_versions != 'only' OR o.archived_at IS NOT NULL)
              AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
              AND (delete_markers != 'only' OR o.is_delete_marker)
            ORDER BY COALESCE(o.archived_at, 'infinity'::timestamptz) DESC,
                     COALESCE(o.version, '') ASC
            LIMIT 1;

            -- The current key is exhausted. Clear its version boundary and
            -- make the following ASC name peek strict. Appending '/' is not a
            -- valid lexical successor because keys ending in characters such
            -- as '!' sort between the exhausted name and name || '/'.
            IF v_peek_name IS NULL THEN
                IF v_is_asc THEN
                    v_next_seek_strict := true;
                END IF;
                v_next_seek_at := NULL;
                v_next_seek_version := '';
            END IF;
        END IF;

        -- Single-row mode is always noncurrent_versions='exclude'. Keep the
        -- current-row predicate literal so generic plans use the current index.
        IF delete_markers != 'only' AND v_peek_name IS NULL AND NOT v_multi_row THEN
            IF v_is_asc THEN
                IF v_next_seek_strict AND v_upper_bound IS NOT NULL THEN
                    SELECT o.name INTO v_peek_name FROM storage.objects o
                    WHERE o.bucket_id = bucketname AND lower(o.name) COLLATE "C" > v_next_seek AND lower(o.name) COLLATE "C" < v_upper_bound
                      AND o.archived_at IS NULL
                      AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                    ORDER BY lower(o.name) COLLATE "C" ASC LIMIT 1;
                ELSIF v_next_seek_strict THEN
                    SELECT o.name INTO v_peek_name FROM storage.objects o
                    WHERE o.bucket_id = bucketname AND lower(o.name) COLLATE "C" > v_next_seek
                      AND o.archived_at IS NULL
                      AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                    ORDER BY lower(o.name) COLLATE "C" ASC LIMIT 1;
                ELSIF v_upper_bound IS NOT NULL THEN
                    SELECT o.name INTO v_peek_name FROM storage.objects o
                    WHERE o.bucket_id = bucketname AND lower(o.name) COLLATE "C" >= v_next_seek AND lower(o.name) COLLATE "C" < v_upper_bound
                      AND o.archived_at IS NULL
                      AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                    ORDER BY lower(o.name) COLLATE "C" ASC LIMIT 1;
                ELSE
                    SELECT o.name INTO v_peek_name FROM storage.objects o
                    WHERE o.bucket_id = bucketname AND lower(o.name) COLLATE "C" >= v_next_seek
                      AND o.archived_at IS NULL
                      AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                    ORDER BY lower(o.name) COLLATE "C" ASC LIMIT 1;
                END IF;
            ELSIF v_upper_bound IS NOT NULL THEN
                SELECT o.name INTO v_peek_name FROM storage.objects o
                WHERE o.bucket_id = bucketname AND lower(o.name) COLLATE "C" < v_next_seek AND lower(o.name) COLLATE "C" >= v_prefix_lower
                  AND o.archived_at IS NULL
                  AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                ORDER BY lower(o.name) COLLATE "C" DESC LIMIT 1;
            ELSE
                SELECT o.name INTO v_peek_name FROM storage.objects o
                WHERE o.bucket_id = bucketname AND lower(o.name) COLLATE "C" < v_next_seek
                  AND o.archived_at IS NULL
                  AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                ORDER BY lower(o.name) COLLATE "C" DESC LIMIT 1;
            END IF;
        ELSIF delete_markers != 'only' AND v_peek_name IS NULL AND v_is_asc THEN
            IF v_next_seek_strict AND v_upper_bound IS NOT NULL THEN
                SELECT o.name INTO v_peek_name FROM storage.objects o
                WHERE o.bucket_id = bucketname AND lower(o.name) COLLATE "C" > v_next_seek AND lower(o.name) COLLATE "C" < v_upper_bound
                  AND (noncurrent_versions != 'exclude' OR o.archived_at IS NULL)
                  AND (noncurrent_versions != 'only' OR o.archived_at IS NOT NULL)
                  AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                  AND (delete_markers != 'only' OR o.is_delete_marker)
                ORDER BY lower(o.name) COLLATE "C" ASC LIMIT 1;
            ELSIF v_next_seek_strict THEN
                SELECT o.name INTO v_peek_name FROM storage.objects o
                WHERE o.bucket_id = bucketname AND lower(o.name) COLLATE "C" > v_next_seek
                  AND (noncurrent_versions != 'exclude' OR o.archived_at IS NULL)
                  AND (noncurrent_versions != 'only' OR o.archived_at IS NOT NULL)
                  AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                  AND (delete_markers != 'only' OR o.is_delete_marker)
                ORDER BY lower(o.name) COLLATE "C" ASC LIMIT 1;
            ELSIF v_upper_bound IS NOT NULL THEN
                SELECT o.name INTO v_peek_name FROM storage.objects o
                WHERE o.bucket_id = bucketname AND lower(o.name) COLLATE "C" >= v_next_seek AND lower(o.name) COLLATE "C" < v_upper_bound
                  AND (noncurrent_versions != 'exclude' OR o.archived_at IS NULL)
                  AND (noncurrent_versions != 'only' OR o.archived_at IS NOT NULL)
                  AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                  AND (delete_markers != 'only' OR o.is_delete_marker)
                ORDER BY lower(o.name) COLLATE "C" ASC LIMIT 1;
            ELSE
                SELECT o.name INTO v_peek_name FROM storage.objects o
                WHERE o.bucket_id = bucketname AND lower(o.name) COLLATE "C" >= v_next_seek
                  AND (noncurrent_versions != 'exclude' OR o.archived_at IS NULL)
                  AND (noncurrent_versions != 'only' OR o.archived_at IS NOT NULL)
                  AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                  AND (delete_markers != 'only' OR o.is_delete_marker)
                ORDER BY lower(o.name) COLLATE "C" ASC LIMIT 1;
            END IF;
        ELSIF delete_markers != 'only' AND v_peek_name IS NULL THEN
            IF v_upper_bound IS NOT NULL THEN
                SELECT o.name INTO v_peek_name FROM storage.objects o
                WHERE o.bucket_id = bucketname AND lower(o.name) COLLATE "C" < v_next_seek AND lower(o.name) COLLATE "C" >= v_prefix_lower
                  AND (noncurrent_versions != 'exclude' OR o.archived_at IS NULL)
                  AND (noncurrent_versions != 'only' OR o.archived_at IS NOT NULL)
                  AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                  AND (delete_markers != 'only' OR o.is_delete_marker)
                ORDER BY lower(o.name) COLLATE "C" DESC LIMIT 1;
            ELSE
                SELECT o.name INTO v_peek_name FROM storage.objects o
                WHERE o.bucket_id = bucketname AND lower(o.name) COLLATE "C" < v_next_seek
                  AND (noncurrent_versions != 'exclude' OR o.archived_at IS NULL)
                  AND (noncurrent_versions != 'only' OR o.archived_at IS NOT NULL)
                  AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                  AND (delete_markers != 'only' OR o.is_delete_marker)
                ORDER BY lower(o.name) COLLATE "C" DESC LIMIT 1;
            END IF;
        END IF;

        EXIT WHEN v_peek_name IS NULL;

        -- If the peek landed on a different key than we were tracking, any
        -- version boundary belongs to the OLD key and must not leak into the
        -- new one - e.g. the deleteMarkers='only' peek doesn't know or care
        -- whether it's continuing the same key or jumping to a new one, so
        -- it never clears these itself.
        IF lower(v_peek_name) IS DISTINCT FROM v_next_seek THEN
            v_next_seek_at := NULL;
            v_next_seek_version := '';
        END IF;

        -- The peek is authoritative for the next key to process. This is
        -- especially important after exhausting a multi-version key: the
        -- version boundary has been cleared, so executing the batch against
        -- a stale v_next_seek would replay every version of that old key.
        v_next_seek := lower(v_peek_name);
        v_next_seek_strict := false;

        -- STEP 2: Check if this is a FOLDER or FILE
        v_common_prefix := storage.get_common_prefix(lower(v_peek_name), v_prefix_lower, v_delimiter);

        IF v_common_prefix IS NOT NULL THEN
            -- FOLDER: Handle offset, emit if needed, skip to next folder
            IF v_skipped < offsets THEN
                v_skipped := v_skipped + 1;
            ELSE
                name := substring(rtrim(storage.get_common_prefix(v_peek_name, v_prefix, v_delimiter), v_delimiter) from v_prefix_len + 1);
                id := NULL;
                updated_at := NULL;
                created_at := NULL;
                last_accessed_at := NULL;
                metadata := NULL;
                version := NULL;
                archived_at := NULL;
                is_delete_marker := NULL;
                is_versioned := NULL;
                RETURN NEXT;
                v_count := v_count + 1;
            END IF;

            -- Advance seek past the folder range
            IF v_is_asc THEN
                v_next_seek := lower(left(v_common_prefix, -1)) || chr(ascii(v_delimiter) + 1);
            ELSE
                v_next_seek := lower(v_common_prefix);
            END IF;
            v_next_seek_at := NULL;
            v_next_seek_version := '';
        ELSE
            -- FILE: Batch fetch using DYNAMIC SQL (overhead amortized over many rows)
            -- For ASC: upper_bound is the exclusive upper limit (< condition)
            -- For DESC: prefix_lower is the inclusive lower limit (>= condition)
            FOR v_current IN EXECUTE v_batch_query
                USING bucketname, v_next_seek,
                    CASE WHEN v_is_asc THEN COALESCE(v_upper_bound, v_prefix_lower) ELSE v_prefix_lower END, v_file_batch_size,
                    v_next_seek_at, v_next_seek_version
            LOOP
                v_common_prefix := storage.get_common_prefix(lower(v_current.name), v_prefix_lower, v_delimiter);

                IF v_common_prefix IS NOT NULL THEN
                    -- Hit a folder: exit batch, let peek handle it. Reset
                    -- strict mode too - it may have been set by an earlier
                    -- row in this same batch (see the single-row ASC advance
                    -- below), and v_next_seek here is the folder-triggering
                    -- row's own name, which the next peek must find inclusively.
                    v_next_seek := CASE
                        WHEN v_is_asc THEN lower(v_current.name)
                        ELSE lower(v_current.name) || v_delimiter
                    END;
                    v_next_seek_at := NULL;
                    v_next_seek_version := '';
                    v_next_seek_strict := false;
                    EXIT;
                END IF;

                -- Handle offset skipping
                IF v_skipped < offsets THEN
                    v_skipped := v_skipped + 1;
                ELSE
                    -- Emit file
                    name := substring(v_current.name from v_prefix_len + 1);
                    id := v_current.id;
                    updated_at := v_current.updated_at;
                    created_at := v_current.created_at;
                    last_accessed_at := v_current.last_accessed_at;
                    metadata := v_current.metadata;
                    version := v_current.version;
                    archived_at := v_current.archived_at;
                    is_delete_marker := v_current.is_delete_marker;
                    is_versioned := v_current.is_versioned;
                    RETURN NEXT;
                    v_count := v_count + 1;
                END IF;

                -- Multi-row mode must remain on this key until all of its
                -- versions have crossed the internal batch boundary.
                IF v_multi_row THEN
                    v_next_seek := lower(v_current.name);
                    v_next_seek_at := COALESCE(v_current.archived_at, 'infinity'::timestamptz);
                    v_next_seek_version := COALESCE(v_current.version, '');
                ELSIF v_is_asc THEN
                    -- Appending the delimiter as a fake lexical successor would
                    -- skip a real key like `name || '!'` (or any character
                    -- sorting below the delimiter), which sorts between `name`
                    -- and `name || delimiter`. Track the real name and mark the
                    -- next comparison strict instead - same fix as the
                    -- exhausted-key case above.
                    v_next_seek := lower(v_current.name);
                    v_next_seek_strict := true;
                ELSE
                    v_next_seek := lower(v_current.name);
                END IF;

                EXIT WHEN v_count >= v_limit;
            END LOOP;
        END IF;

        IF v_count = v_previous_count
           AND v_skipped = v_previous_skipped
           AND v_next_seek IS NOT DISTINCT FROM v_previous_seek
           AND v_next_seek_at IS NOT DISTINCT FROM v_previous_seek_at
           AND v_next_seek_version IS NOT DISTINCT FROM v_previous_seek_version THEN
            RAISE EXCEPTION 'storage.search made no progress at seek (%, %, %)',
                v_next_seek, v_next_seek_at, v_next_seek_version;
        END IF;
    END LOOP;
END;
$_$;


--
-- Name: search_by_timestamp(text, text, integer, integer, text, text, text, text, text, text, text); Type: FUNCTION; Schema: storage; Owner: -
--

CREATE FUNCTION storage.search_by_timestamp(p_prefix text, p_bucket_id text, p_limit integer, p_level integer, p_start_after text, p_sort_order text, p_sort_column text, p_sort_column_after text, noncurrent_versions text DEFAULT 'exclude'::text, delete_markers text DEFAULT 'exclude'::text, p_start_after_version text DEFAULT ''::text) RETURNS TABLE(key text, name text, id uuid, updated_at timestamp with time zone, created_at timestamp with time zone, last_accessed_at timestamp with time zone, metadata jsonb, version text, archived_at timestamp with time zone, is_delete_marker boolean, is_versioned boolean)
    LANGUAGE plpgsql STABLE
    AS $_$
DECLARE
    v_cursor_op text;
    v_query text;
    v_prefix text;
    v_prefix_pattern text;
    v_sort_order text;
    v_sort_column text;
    v_version_tiebreak text;
BEGIN
    v_prefix := coalesce(p_prefix, '');
    -- Keep the raw prefix for common-prefix calculations and escape only LIKE metacharacters.
    v_prefix_pattern := replace(v_prefix, chr(92), chr(92) || chr(92));
    v_prefix_pattern := replace(v_prefix_pattern, '%', chr(92) || '%');
    v_prefix_pattern := replace(v_prefix_pattern, '_', chr(92) || '_');

    -- COALESCE first: NULL NOT IN (...) evaluates to NULL (not TRUE), so a
    -- bare NOT IN check silently leaves an explicit NULL argument unreset.
    noncurrent_versions := COALESCE(noncurrent_versions, 'exclude');
    delete_markers := COALESCE(delete_markers, 'exclude');
    IF noncurrent_versions NOT IN ('exclude', 'only', 'include') THEN
        noncurrent_versions := 'exclude';
    END IF;
    IF delete_markers NOT IN ('exclude', 'only', 'include') THEN
        delete_markers := 'exclude';
    END IF;

    -- $9 is only populated in multi-row mode; it's always '' otherwise, so
    -- only use each row's real version as a tiebreak in multi-row mode.
    v_version_tiebreak := CASE WHEN noncurrent_versions IN ('only', 'include') THEN 'COALESCE(version, '''')' ELSE '''''' END;

    -- Defense-in-depth: this function is independently reachable and must
    -- not trust p_sort_order/p_sort_column to already be validated by a
    -- caller. Normalize to the same strict allow-list storage.search_v2
    -- uses before interpolating anything into dynamic SQL below.
    v_sort_order := lower(coalesce(p_sort_order, 'asc'));
    IF v_sort_order NOT IN ('asc', 'desc') THEN
        v_sort_order := 'asc';
    END IF;

    v_sort_column := lower(coalesce(p_sort_column, 'updated_at'));
    IF v_sort_column NOT IN ('updated_at', 'created_at') THEN
        v_sort_column := 'updated_at';
    END IF;

    IF v_sort_order = 'asc' THEN
        v_cursor_op := '>';
    ELSE
        v_cursor_op := '<';
    END IF;

    v_query := format($sql$
        WITH raw_objects AS (
            SELECT
                o.name AS obj_name,
                o.id AS obj_id,
                o.updated_at AS obj_updated_at,
                o.created_at AS obj_created_at,
                o.last_accessed_at AS obj_last_accessed_at,
                o.metadata AS obj_metadata,
                o.version AS obj_version,
                o.archived_at AS obj_archived_at,
                o.is_delete_marker AS obj_is_delete_marker,
                o.is_versioned AS obj_is_versioned,
                storage.get_common_prefix(o.name, $1, '/') AS common_prefix
            FROM storage.objects o
            WHERE o.bucket_id = $2
              AND o.name COLLATE "C" LIKE $10 || '%%'
              AND ($7 != 'exclude' OR o.archived_at IS NULL)
              AND ($7 != 'only' OR o.archived_at IS NOT NULL)
              AND ($8 != 'exclude' OR NOT o.is_delete_marker)
              AND ($8 != 'only' OR o.is_delete_marker)
        ),
        -- Aggregate common prefixes (folders)
        -- Both created_at and updated_at use MIN(obj_created_at) to match the old prefixes table behavior
        aggregated_prefixes AS (
            SELECT
                common_prefix AS name,
                NULL::uuid AS id,
                MIN(obj_created_at) AS updated_at,
                MIN(obj_created_at) AS created_at,
                NULL::timestamptz AS last_accessed_at,
                NULL::jsonb AS metadata,
                NULL::text AS version,
                NULL::timestamptz AS archived_at,
                NULL::boolean AS is_delete_marker,
                NULL::boolean AS is_versioned,
                TRUE AS is_prefix
            FROM raw_objects
            WHERE common_prefix IS NOT NULL
            GROUP BY common_prefix
        ),
        leaf_objects AS (
            SELECT
                obj_name AS name,
                obj_id AS id,
                obj_updated_at AS updated_at,
                obj_created_at AS created_at,
                obj_last_accessed_at AS last_accessed_at,
                obj_metadata AS metadata,
                obj_version AS version,
                obj_archived_at AS archived_at,
                obj_is_delete_marker AS is_delete_marker,
                obj_is_versioned AS is_versioned,
                FALSE AS is_prefix
            FROM raw_objects
            WHERE common_prefix IS NULL
        ),
        combined AS (
            SELECT * FROM aggregated_prefixes
            UNION ALL
            SELECT * FROM leaf_objects
        ),
        filtered AS (
            SELECT *
            FROM combined
            WHERE (
                $5 = ''
                OR ROW(
                    COALESCE(date_trunc('milliseconds', %I), 'epoch'::timestamptz),
                    name COLLATE "C",
                    %s
                ) %s ROW(
                    -- truncated the same way as the stored value above
                    date_trunc('milliseconds', COALESCE(NULLIF($6, '')::timestamptz, 'epoch'::timestamptz)),
                    $5,
                    $9
                )
            )
        )
        SELECT
            split_part(name, '/', $3) AS key,
            name,
            id,
            updated_at,
            created_at,
            last_accessed_at,
            metadata,
            version,
            archived_at,
            is_delete_marker,
            is_versioned
        FROM filtered
        ORDER BY
            COALESCE(date_trunc('milliseconds', %I), 'epoch'::timestamptz) %s,
            name COLLATE "C" %s,
            COALESCE(version, '') %s
        LIMIT $4
    $sql$,
        v_sort_column,
        v_version_tiebreak,
        v_cursor_op,
        v_sort_column,
        v_sort_order,
        v_sort_order,
        v_sort_order
    );

    -- version is the third tiebreak component for two versions of the same
    -- key tying on both timestamp and name (see filtered CTE / ORDER BY above)
    RETURN QUERY EXECUTE v_query
    USING v_prefix, p_bucket_id, p_level, p_limit, p_start_after, p_sort_column_after, noncurrent_versions, delete_markers, coalesce(p_start_after_version, ''), v_prefix_pattern;
END;
$_$;


--
-- Name: search_v2(text, text, integer, integer, text, text, text, text, text, text, timestamp with time zone, text, boolean); Type: FUNCTION; Schema: storage; Owner: -
--

CREATE FUNCTION storage.search_v2(prefix text, bucket_name text, limits integer DEFAULT 100, levels integer DEFAULT 1, start_after text DEFAULT ''::text, sort_order text DEFAULT 'asc'::text, sort_column text DEFAULT 'name'::text, sort_column_after text DEFAULT ''::text, noncurrent_versions text DEFAULT 'exclude'::text, delete_markers text DEFAULT 'exclude'::text, start_after_archived_at timestamp with time zone DEFAULT NULL::timestamp with time zone, start_after_version text DEFAULT ''::text, start_after_is_continuation boolean DEFAULT false) RETURNS TABLE(key text, name text, id uuid, updated_at timestamp with time zone, created_at timestamp with time zone, last_accessed_at timestamp with time zone, metadata jsonb, version text, archived_at timestamp with time zone, is_delete_marker boolean, is_versioned boolean)
    LANGUAGE plpgsql STABLE
    AS $$
DECLARE
    v_sort_col text;
    v_sort_ord text;
    v_limit int;
BEGIN
    -- Cap limit to maximum of 1500 records
    v_limit := LEAST(coalesce(limits, 100), 1500);

    -- Validate and normalize sort_order
    v_sort_ord := lower(coalesce(sort_order, 'asc'));
    IF v_sort_ord NOT IN ('asc', 'desc') THEN
        v_sort_ord := 'asc';
    END IF;

    -- Validate and normalize sort_column
    v_sort_col := lower(coalesce(sort_column, 'name'));
    IF v_sort_col NOT IN ('name', 'updated_at', 'created_at') THEN
        v_sort_col := 'name';
    END IF;

    -- Route to appropriate implementation
    IF v_sort_col = 'name' THEN
        -- Use list_objects_with_delimiter for name sorting (most efficient: O(k * log n))
        RETURN QUERY
        SELECT
            split_part(l.name, '/', levels) AS key,
            l.name AS name,
            l.id,
            l.updated_at,
            l.created_at,
            l.last_accessed_at,
            l.metadata,
            l.version,
            l.archived_at,
            l.is_delete_marker,
            l.is_versioned
        FROM storage.list_objects_with_delimiter(
            bucket_name,
            coalesce(prefix, ''),
            '/',
            v_limit,
            CASE WHEN start_after_is_continuation THEN '' ELSE start_after END,
            CASE WHEN start_after_is_continuation THEN start_after ELSE '' END,
            v_sort_ord,
            noncurrent_versions,
            delete_markers,
            start_after_archived_at,
            start_after_version
        ) l;
    ELSE
        -- Use aggregation approach for timestamp sorting
        -- Not efficient for large datasets but supports correct pagination
        RETURN QUERY SELECT * FROM storage.search_by_timestamp(
            prefix, bucket_name, v_limit, levels, start_after,
            v_sort_ord, v_sort_col, sort_column_after,
            noncurrent_versions, delete_markers, start_after_version
        );
    END IF;
END;
$$;


--
-- Name: update_updated_at_column(); Type: FUNCTION; Schema: storage; Owner: -
--

CREATE FUNCTION storage.update_updated_at_column() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW; 
END;
$$;


--
-- Name: wake_lifecycle_state(); Type: FUNCTION; Schema: storage; Owner: -
--

CREATE FUNCTION storage.wake_lifecycle_state() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'pg_catalog'
    AS $$
BEGIN
    IF TG_OP = 'INSERT' AND NEW.lifecycle_configuration IS NULL THEN
        RETURN NEW;
    END IF;

    PERFORM storage.reconcile_lifecycle_state(NEW.id, false);
    RETURN NEW;
END;
$$;


--
-- Name: audit_log_entries; Type: TABLE; Schema: auth; Owner: -
--

CREATE TABLE auth.audit_log_entries (
    instance_id uuid,
    id uuid NOT NULL,
    payload json,
    created_at timestamp with time zone,
    ip_address character varying(64) DEFAULT ''::character varying NOT NULL
);


--
-- Name: TABLE audit_log_entries; Type: COMMENT; Schema: auth; Owner: -
--

COMMENT ON TABLE auth.audit_log_entries IS 'Auth: Audit trail for user actions.';


--
-- Name: custom_oauth_providers; Type: TABLE; Schema: auth; Owner: -
--

CREATE TABLE auth.custom_oauth_providers (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    provider_type text NOT NULL,
    identifier text NOT NULL,
    name text NOT NULL,
    client_id text NOT NULL,
    client_secret text NOT NULL,
    acceptable_client_ids text[] DEFAULT '{}'::text[] NOT NULL,
    scopes text[] DEFAULT '{}'::text[] NOT NULL,
    pkce_enabled boolean DEFAULT true NOT NULL,
    attribute_mapping jsonb DEFAULT '{}'::jsonb NOT NULL,
    authorization_params jsonb DEFAULT '{}'::jsonb NOT NULL,
    enabled boolean DEFAULT true NOT NULL,
    email_optional boolean DEFAULT false NOT NULL,
    issuer text,
    discovery_url text,
    skip_nonce_check boolean DEFAULT false NOT NULL,
    cached_discovery jsonb,
    discovery_cached_at timestamp with time zone,
    authorization_url text,
    token_url text,
    userinfo_url text,
    jwks_uri text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    custom_claims_allowlist text[] DEFAULT '{}'::text[] NOT NULL,
    client_auth_method text DEFAULT 'client_secret'::text NOT NULL,
    client_assertion_audience text,
    CONSTRAINT custom_oauth_providers_authorization_url_https CHECK (((authorization_url IS NULL) OR (authorization_url ~~ 'https://%'::text))),
    CONSTRAINT custom_oauth_providers_authorization_url_length CHECK (((authorization_url IS NULL) OR (char_length(authorization_url) <= 2048))),
    CONSTRAINT custom_oauth_providers_client_id_length CHECK (((char_length(client_id) >= 1) AND (char_length(client_id) <= 512))),
    CONSTRAINT custom_oauth_providers_discovery_url_length CHECK (((discovery_url IS NULL) OR (char_length(discovery_url) <= 2048))),
    CONSTRAINT custom_oauth_providers_identifier_format CHECK ((identifier ~ '^[a-z0-9][a-z0-9:-]{0,48}[a-z0-9]$'::text)),
    CONSTRAINT custom_oauth_providers_issuer_length CHECK (((issuer IS NULL) OR ((char_length(issuer) >= 1) AND (char_length(issuer) <= 2048)))),
    CONSTRAINT custom_oauth_providers_jwks_uri_https CHECK (((jwks_uri IS NULL) OR (jwks_uri ~~ 'https://%'::text))),
    CONSTRAINT custom_oauth_providers_jwks_uri_length CHECK (((jwks_uri IS NULL) OR (char_length(jwks_uri) <= 2048))),
    CONSTRAINT custom_oauth_providers_name_length CHECK (((char_length(name) >= 1) AND (char_length(name) <= 100))),
    CONSTRAINT custom_oauth_providers_oauth2_requires_endpoints CHECK (((provider_type <> 'oauth2'::text) OR ((authorization_url IS NOT NULL) AND (token_url IS NOT NULL) AND (userinfo_url IS NOT NULL)))),
    CONSTRAINT custom_oauth_providers_oidc_discovery_url_https CHECK (((provider_type <> 'oidc'::text) OR (discovery_url IS NULL) OR (discovery_url ~~ 'https://%'::text))),
    CONSTRAINT custom_oauth_providers_oidc_issuer_https CHECK (((provider_type <> 'oidc'::text) OR (issuer IS NULL) OR (issuer ~~ 'https://%'::text))),
    CONSTRAINT custom_oauth_providers_oidc_requires_issuer CHECK (((provider_type <> 'oidc'::text) OR (issuer IS NOT NULL))),
    CONSTRAINT custom_oauth_providers_provider_type_check CHECK ((provider_type = ANY (ARRAY['oauth2'::text, 'oidc'::text]))),
    CONSTRAINT custom_oauth_providers_token_url_https CHECK (((token_url IS NULL) OR (token_url ~~ 'https://%'::text))),
    CONSTRAINT custom_oauth_providers_token_url_length CHECK (((token_url IS NULL) OR (char_length(token_url) <= 2048))),
    CONSTRAINT custom_oauth_providers_userinfo_url_https CHECK (((userinfo_url IS NULL) OR (userinfo_url ~~ 'https://%'::text))),
    CONSTRAINT custom_oauth_providers_userinfo_url_length CHECK (((userinfo_url IS NULL) OR (char_length(userinfo_url) <= 2048)))
);


--
-- Name: flow_state; Type: TABLE; Schema: auth; Owner: -
--

CREATE TABLE auth.flow_state (
    id uuid NOT NULL,
    user_id uuid,
    auth_code text,
    code_challenge_method auth.code_challenge_method,
    code_challenge text,
    provider_type text NOT NULL,
    provider_access_token text,
    provider_refresh_token text,
    created_at timestamp with time zone,
    updated_at timestamp with time zone,
    authentication_method text NOT NULL,
    auth_code_issued_at timestamp with time zone,
    invite_token text,
    referrer text,
    oauth_client_state_id uuid,
    linking_target_id uuid,
    email_optional boolean DEFAULT false NOT NULL
);


--
-- Name: TABLE flow_state; Type: COMMENT; Schema: auth; Owner: -
--

COMMENT ON TABLE auth.flow_state IS 'Stores metadata for all OAuth/SSO login flows';


--
-- Name: identities; Type: TABLE; Schema: auth; Owner: -
--

CREATE TABLE auth.identities (
    provider_id text NOT NULL,
    user_id uuid NOT NULL,
    identity_data jsonb NOT NULL,
    provider text NOT NULL,
    last_sign_in_at timestamp with time zone,
    created_at timestamp with time zone,
    updated_at timestamp with time zone,
    email text GENERATED ALWAYS AS (lower((identity_data ->> 'email'::text))) STORED,
    id uuid DEFAULT gen_random_uuid() NOT NULL
);


--
-- Name: TABLE identities; Type: COMMENT; Schema: auth; Owner: -
--

COMMENT ON TABLE auth.identities IS 'Auth: Stores identities associated to a user.';


--
-- Name: COLUMN identities.email; Type: COMMENT; Schema: auth; Owner: -
--

COMMENT ON COLUMN auth.identities.email IS 'Auth: Email is a generated column that references the optional email property in the identity_data';


--
-- Name: instances; Type: TABLE; Schema: auth; Owner: -
--

CREATE TABLE auth.instances (
    id uuid NOT NULL,
    uuid uuid,
    raw_base_config text,
    created_at timestamp with time zone,
    updated_at timestamp with time zone
);


--
-- Name: TABLE instances; Type: COMMENT; Schema: auth; Owner: -
--

COMMENT ON TABLE auth.instances IS 'Auth: Manages users across multiple sites.';


--
-- Name: mfa_amr_claims; Type: TABLE; Schema: auth; Owner: -
--

CREATE TABLE auth.mfa_amr_claims (
    session_id uuid NOT NULL,
    created_at timestamp with time zone NOT NULL,
    updated_at timestamp with time zone NOT NULL,
    authentication_method text NOT NULL,
    id uuid NOT NULL
);


--
-- Name: TABLE mfa_amr_claims; Type: COMMENT; Schema: auth; Owner: -
--

COMMENT ON TABLE auth.mfa_amr_claims IS 'auth: stores authenticator method reference claims for multi factor authentication';


--
-- Name: mfa_challenges; Type: TABLE; Schema: auth; Owner: -
--

CREATE TABLE auth.mfa_challenges (
    id uuid NOT NULL,
    factor_id uuid NOT NULL,
    created_at timestamp with time zone NOT NULL,
    verified_at timestamp with time zone,
    ip_address inet NOT NULL,
    otp_code text,
    web_authn_session_data jsonb
);


--
-- Name: TABLE mfa_challenges; Type: COMMENT; Schema: auth; Owner: -
--

COMMENT ON TABLE auth.mfa_challenges IS 'auth: stores metadata about challenge requests made';


--
-- Name: mfa_factors; Type: TABLE; Schema: auth; Owner: -
--

CREATE TABLE auth.mfa_factors (
    id uuid NOT NULL,
    user_id uuid NOT NULL,
    friendly_name text,
    factor_type auth.factor_type NOT NULL,
    status auth.factor_status NOT NULL,
    created_at timestamp with time zone NOT NULL,
    updated_at timestamp with time zone NOT NULL,
    secret text,
    phone text,
    last_challenged_at timestamp with time zone,
    web_authn_credential jsonb,
    web_authn_aaguid uuid,
    last_webauthn_challenge_data jsonb
);


--
-- Name: TABLE mfa_factors; Type: COMMENT; Schema: auth; Owner: -
--

COMMENT ON TABLE auth.mfa_factors IS 'auth: stores metadata about factors';


--
-- Name: COLUMN mfa_factors.last_webauthn_challenge_data; Type: COMMENT; Schema: auth; Owner: -
--

COMMENT ON COLUMN auth.mfa_factors.last_webauthn_challenge_data IS 'Stores the latest WebAuthn challenge data including attestation/assertion for customer verification';


--
-- Name: mfa_recovery_code_sets; Type: TABLE; Schema: auth; Owner: -
--

CREATE TABLE auth.mfa_recovery_code_sets (
    id uuid NOT NULL,
    user_id uuid NOT NULL,
    mfa_factor_id uuid NOT NULL,
    failed_verification_count integer DEFAULT 0 NOT NULL,
    verification_locked_until timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT mfa_recovery_code_sets_failed_verification_count_check CHECK ((failed_verification_count >= 0))
);


--
-- Name: mfa_recovery_codes; Type: TABLE; Schema: auth; Owner: -
--

CREATE TABLE auth.mfa_recovery_codes (
    id uuid NOT NULL,
    mfa_recovery_code_set_id uuid NOT NULL,
    code_hash text NOT NULL,
    consumed_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: oauth_authorizations; Type: TABLE; Schema: auth; Owner: -
--

CREATE TABLE auth.oauth_authorizations (
    id uuid NOT NULL,
    authorization_id text NOT NULL,
    client_id uuid NOT NULL,
    user_id uuid,
    redirect_uri text NOT NULL,
    scope text NOT NULL,
    state text,
    resource text,
    code_challenge text,
    code_challenge_method auth.code_challenge_method,
    response_type auth.oauth_response_type DEFAULT 'code'::auth.oauth_response_type NOT NULL,
    status auth.oauth_authorization_status DEFAULT 'pending'::auth.oauth_authorization_status NOT NULL,
    authorization_code text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    expires_at timestamp with time zone DEFAULT (now() + '00:03:00'::interval) NOT NULL,
    approved_at timestamp with time zone,
    nonce text,
    CONSTRAINT oauth_authorizations_authorization_code_length CHECK ((char_length(authorization_code) <= 255)),
    CONSTRAINT oauth_authorizations_code_challenge_length CHECK ((char_length(code_challenge) <= 128)),
    CONSTRAINT oauth_authorizations_expires_at_future CHECK ((expires_at > created_at)),
    CONSTRAINT oauth_authorizations_nonce_length CHECK ((char_length(nonce) <= 255)),
    CONSTRAINT oauth_authorizations_redirect_uri_length CHECK ((char_length(redirect_uri) <= 2048)),
    CONSTRAINT oauth_authorizations_resource_length CHECK ((char_length(resource) <= 2048)),
    CONSTRAINT oauth_authorizations_scope_length CHECK ((char_length(scope) <= 4096)),
    CONSTRAINT oauth_authorizations_state_length CHECK ((char_length(state) <= 4096))
);


--
-- Name: oauth_client_states; Type: TABLE; Schema: auth; Owner: -
--

CREATE TABLE auth.oauth_client_states (
    id uuid NOT NULL,
    provider_type text NOT NULL,
    code_verifier text,
    created_at timestamp with time zone NOT NULL
);


--
-- Name: TABLE oauth_client_states; Type: COMMENT; Schema: auth; Owner: -
--

COMMENT ON TABLE auth.oauth_client_states IS 'Stores OAuth states for third-party provider authentication flows where Supabase acts as the OAuth client.';


--
-- Name: oauth_clients; Type: TABLE; Schema: auth; Owner: -
--

CREATE TABLE auth.oauth_clients (
    id uuid NOT NULL,
    client_secret_hash text,
    registration_type auth.oauth_registration_type NOT NULL,
    redirect_uris text NOT NULL,
    grant_types text NOT NULL,
    client_name text,
    client_uri text,
    logo_uri text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone,
    client_type auth.oauth_client_type DEFAULT 'confidential'::auth.oauth_client_type NOT NULL,
    token_endpoint_auth_method text NOT NULL,
    CONSTRAINT oauth_clients_client_name_length CHECK ((char_length(client_name) <= 1024)),
    CONSTRAINT oauth_clients_client_uri_length CHECK ((char_length(client_uri) <= 2048)),
    CONSTRAINT oauth_clients_logo_uri_length CHECK ((char_length(logo_uri) <= 2048)),
    CONSTRAINT oauth_clients_token_endpoint_auth_method_check CHECK ((token_endpoint_auth_method = ANY (ARRAY['client_secret_basic'::text, 'client_secret_post'::text, 'none'::text])))
);


--
-- Name: oauth_consents; Type: TABLE; Schema: auth; Owner: -
--

CREATE TABLE auth.oauth_consents (
    id uuid NOT NULL,
    user_id uuid NOT NULL,
    client_id uuid NOT NULL,
    scopes text NOT NULL,
    granted_at timestamp with time zone DEFAULT now() NOT NULL,
    revoked_at timestamp with time zone,
    CONSTRAINT oauth_consents_revoked_after_granted CHECK (((revoked_at IS NULL) OR (revoked_at >= granted_at))),
    CONSTRAINT oauth_consents_scopes_length CHECK ((char_length(scopes) <= 2048)),
    CONSTRAINT oauth_consents_scopes_not_empty CHECK ((char_length(TRIM(BOTH FROM scopes)) > 0))
);


--
-- Name: one_time_tokens; Type: TABLE; Schema: auth; Owner: -
--

CREATE TABLE auth.one_time_tokens (
    id uuid NOT NULL,
    user_id uuid NOT NULL,
    token_type auth.one_time_token_type NOT NULL,
    token_hash text NOT NULL,
    relates_to text NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    expires_at timestamp with time zone,
    link_token_hash text,
    CONSTRAINT one_time_tokens_token_hash_check CHECK ((char_length(token_hash) > 0))
);


--
-- Name: refresh_tokens; Type: TABLE; Schema: auth; Owner: -
--

CREATE TABLE auth.refresh_tokens (
    instance_id uuid,
    id bigint NOT NULL,
    token character varying(255),
    user_id character varying(255),
    revoked boolean,
    created_at timestamp with time zone,
    updated_at timestamp with time zone,
    parent character varying(255),
    session_id uuid
);


--
-- Name: TABLE refresh_tokens; Type: COMMENT; Schema: auth; Owner: -
--

COMMENT ON TABLE auth.refresh_tokens IS 'Auth: Store of tokens used to refresh JWT tokens once they expire.';


--
-- Name: refresh_tokens_id_seq; Type: SEQUENCE; Schema: auth; Owner: -
--

CREATE SEQUENCE auth.refresh_tokens_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: refresh_tokens_id_seq; Type: SEQUENCE OWNED BY; Schema: auth; Owner: -
--

ALTER SEQUENCE auth.refresh_tokens_id_seq OWNED BY auth.refresh_tokens.id;


--
-- Name: saml_providers; Type: TABLE; Schema: auth; Owner: -
--

CREATE TABLE auth.saml_providers (
    id uuid NOT NULL,
    sso_provider_id uuid NOT NULL,
    entity_id text NOT NULL,
    metadata_xml text NOT NULL,
    metadata_url text,
    attribute_mapping jsonb,
    created_at timestamp with time zone,
    updated_at timestamp with time zone,
    name_id_format text,
    dedicated_scope boolean,
    CONSTRAINT "entity_id not empty" CHECK ((char_length(entity_id) > 0)),
    CONSTRAINT "metadata_url not empty" CHECK (((metadata_url = NULL::text) OR (char_length(metadata_url) > 0))),
    CONSTRAINT "metadata_xml not empty" CHECK ((char_length(metadata_xml) > 0))
);


--
-- Name: TABLE saml_providers; Type: COMMENT; Schema: auth; Owner: -
--

COMMENT ON TABLE auth.saml_providers IS 'Auth: Manages SAML Identity Provider connections.';


--
-- Name: saml_relay_states; Type: TABLE; Schema: auth; Owner: -
--

CREATE TABLE auth.saml_relay_states (
    id uuid NOT NULL,
    sso_provider_id uuid NOT NULL,
    request_id text NOT NULL,
    for_email text,
    redirect_to text,
    created_at timestamp with time zone,
    updated_at timestamp with time zone,
    flow_state_id uuid,
    CONSTRAINT "request_id not empty" CHECK ((char_length(request_id) > 0))
);


--
-- Name: TABLE saml_relay_states; Type: COMMENT; Schema: auth; Owner: -
--

COMMENT ON TABLE auth.saml_relay_states IS 'Auth: Contains SAML Relay State information for each Service Provider initiated login.';


--
-- Name: schema_migrations; Type: TABLE; Schema: auth; Owner: -
--

CREATE TABLE auth.schema_migrations (
    version character varying(255) NOT NULL
);


--
-- Name: TABLE schema_migrations; Type: COMMENT; Schema: auth; Owner: -
--

COMMENT ON TABLE auth.schema_migrations IS 'Auth: Manages updates to the auth system.';


--
-- Name: scim_tokens; Type: TABLE; Schema: auth; Owner: -
--

CREATE TABLE auth.scim_tokens (
    id uuid NOT NULL,
    sso_provider_id uuid NOT NULL,
    token_hash text NOT NULL,
    prefix text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    expires_at timestamp with time zone,
    revoked_at timestamp with time zone,
    last_used_at timestamp with time zone,
    CONSTRAINT scim_tokens_expires_at_future CHECK (((expires_at IS NULL) OR (expires_at > created_at))),
    CONSTRAINT scim_tokens_revoked_after_created CHECK (((revoked_at IS NULL) OR (revoked_at >= created_at))),
    CONSTRAINT scim_tokens_token_hash_check CHECK ((token_hash ~ '^[0-9a-f]{64}$'::text))
);


--
-- Name: scim_users; Type: TABLE; Schema: auth; Owner: -
--

CREATE TABLE auth.scim_users (
    id uuid NOT NULL,
    sso_provider_id uuid NOT NULL,
    user_id uuid,
    resource jsonb NOT NULL,
    user_name text GENERATED ALWAYS AS (lower((resource ->> 'userName'::text))) STORED NOT NULL,
    external_id text GENERATED ALWAYS AS ((resource ->> 'externalId'::text)) STORED,
    active boolean GENERATED ALWAYS AS (COALESCE(((resource ->> 'active'::text))::boolean, true)) STORED NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone
);


--
-- Name: sessions; Type: TABLE; Schema: auth; Owner: -
--

CREATE TABLE auth.sessions (
    id uuid NOT NULL,
    user_id uuid NOT NULL,
    created_at timestamp with time zone,
    updated_at timestamp with time zone,
    factor_id uuid,
    aal auth.aal_level,
    not_after timestamp with time zone,
    refreshed_at timestamp without time zone,
    user_agent text,
    ip inet,
    tag text,
    oauth_client_id uuid,
    refresh_token_hmac_key text,
    refresh_token_counter bigint,
    scopes text,
    CONSTRAINT sessions_scopes_length CHECK ((char_length(scopes) <= 4096))
);


--
-- Name: TABLE sessions; Type: COMMENT; Schema: auth; Owner: -
--

COMMENT ON TABLE auth.sessions IS 'Auth: Stores session data associated to a user.';


--
-- Name: COLUMN sessions.not_after; Type: COMMENT; Schema: auth; Owner: -
--

COMMENT ON COLUMN auth.sessions.not_after IS 'Auth: Not after is a nullable column that contains a timestamp after which the session should be regarded as expired.';


--
-- Name: COLUMN sessions.refresh_token_hmac_key; Type: COMMENT; Schema: auth; Owner: -
--

COMMENT ON COLUMN auth.sessions.refresh_token_hmac_key IS 'Holds a HMAC-SHA256 key used to sign refresh tokens for this session.';


--
-- Name: COLUMN sessions.refresh_token_counter; Type: COMMENT; Schema: auth; Owner: -
--

COMMENT ON COLUMN auth.sessions.refresh_token_counter IS 'Holds the ID (counter) of the last issued refresh token.';


--
-- Name: sso_domains; Type: TABLE; Schema: auth; Owner: -
--

CREATE TABLE auth.sso_domains (
    id uuid NOT NULL,
    sso_provider_id uuid NOT NULL,
    domain text NOT NULL,
    created_at timestamp with time zone,
    updated_at timestamp with time zone,
    CONSTRAINT "domain not empty" CHECK ((char_length(domain) > 0))
);


--
-- Name: TABLE sso_domains; Type: COMMENT; Schema: auth; Owner: -
--

COMMENT ON TABLE auth.sso_domains IS 'Auth: Manages SSO email address domain mapping to an SSO Identity Provider.';


--
-- Name: sso_providers; Type: TABLE; Schema: auth; Owner: -
--

CREATE TABLE auth.sso_providers (
    id uuid NOT NULL,
    resource_id text,
    created_at timestamp with time zone,
    updated_at timestamp with time zone,
    disabled boolean,
    CONSTRAINT "resource_id not empty" CHECK (((resource_id = NULL::text) OR (char_length(resource_id) > 0)))
);


--
-- Name: TABLE sso_providers; Type: COMMENT; Schema: auth; Owner: -
--

COMMENT ON TABLE auth.sso_providers IS 'Auth: Manages SSO identity provider information; see saml_providers for SAML.';


--
-- Name: COLUMN sso_providers.resource_id; Type: COMMENT; Schema: auth; Owner: -
--

COMMENT ON COLUMN auth.sso_providers.resource_id IS 'Auth: Uniquely identifies a SSO provider according to a user-chosen resource ID (case insensitive), useful in infrastructure as code.';


--
-- Name: users; Type: TABLE; Schema: auth; Owner: -
--

CREATE TABLE auth.users (
    instance_id uuid,
    id uuid NOT NULL,
    aud character varying(255),
    role character varying(255),
    email character varying(255),
    encrypted_password character varying(255),
    email_confirmed_at timestamp with time zone,
    invited_at timestamp with time zone,
    confirmation_token character varying(255),
    confirmation_sent_at timestamp with time zone,
    recovery_token character varying(255),
    recovery_sent_at timestamp with time zone,
    email_change_token_new character varying(255),
    email_change character varying(255),
    email_change_sent_at timestamp with time zone,
    last_sign_in_at timestamp with time zone,
    raw_app_meta_data jsonb,
    raw_user_meta_data jsonb,
    is_super_admin boolean,
    created_at timestamp with time zone,
    updated_at timestamp with time zone,
    phone text DEFAULT NULL::character varying,
    phone_confirmed_at timestamp with time zone,
    phone_change text DEFAULT ''::character varying,
    phone_change_token character varying(255) DEFAULT ''::character varying,
    phone_change_sent_at timestamp with time zone,
    confirmed_at timestamp with time zone GENERATED ALWAYS AS (LEAST(email_confirmed_at, phone_confirmed_at)) STORED,
    email_change_token_current character varying(255) DEFAULT ''::character varying,
    email_change_confirm_status smallint DEFAULT 0,
    banned_until timestamp with time zone,
    reauthentication_token character varying(255) DEFAULT ''::character varying,
    reauthentication_sent_at timestamp with time zone,
    is_sso_user boolean DEFAULT false NOT NULL,
    deleted_at timestamp with time zone,
    is_anonymous boolean DEFAULT false NOT NULL,
    CONSTRAINT users_email_change_confirm_status_check CHECK (((email_change_confirm_status >= 0) AND (email_change_confirm_status <= 2)))
);


--
-- Name: TABLE users; Type: COMMENT; Schema: auth; Owner: -
--

COMMENT ON TABLE auth.users IS 'Auth: Stores user login data within a secure schema.';


--
-- Name: COLUMN users.is_sso_user; Type: COMMENT; Schema: auth; Owner: -
--

COMMENT ON COLUMN auth.users.is_sso_user IS 'Auth: Set this column to true when the account comes from SSO. These accounts can have duplicate emails.';


--
-- Name: webauthn_challenges; Type: TABLE; Schema: auth; Owner: -
--

CREATE TABLE auth.webauthn_challenges (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid,
    challenge_type text NOT NULL,
    session_data jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    CONSTRAINT webauthn_challenges_challenge_type_check CHECK ((challenge_type = ANY (ARRAY['signup'::text, 'registration'::text, 'authentication'::text])))
);


--
-- Name: webauthn_credentials; Type: TABLE; Schema: auth; Owner: -
--

CREATE TABLE auth.webauthn_credentials (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    credential_id bytea NOT NULL,
    public_key bytea NOT NULL,
    attestation_type text DEFAULT ''::text NOT NULL,
    aaguid uuid,
    sign_count bigint DEFAULT 0 NOT NULL,
    transports jsonb DEFAULT '[]'::jsonb NOT NULL,
    backup_eligible boolean DEFAULT false NOT NULL,
    backed_up boolean DEFAULT false NOT NULL,
    friendly_name text DEFAULT ''::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    last_used_at timestamp with time zone
);


--
-- Name: account_overrides; Type: TABLE; Schema: phase1_private; Owner: -
--

CREATE TABLE phase1_private.account_overrides (
    id bigint NOT NULL,
    actor uuid NOT NULL,
    target uuid NOT NULL,
    prior text NOT NULL,
    decision text NOT NULL,
    reason text NOT NULL,
    at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: account_overrides_id_seq; Type: SEQUENCE; Schema: phase1_private; Owner: -
--

CREATE SEQUENCE phase1_private.account_overrides_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: app_owner; Type: TABLE; Schema: phase1_private; Owner: -
--

CREATE TABLE phase1_private.app_owner (
    singleton boolean DEFAULT true NOT NULL,
    account uuid NOT NULL,
    CONSTRAINT app_owner_singleton_check CHECK (singleton)
);


--
-- Name: cohorts; Type: TABLE; Schema: phase1_private; Owner: -
--

CREATE TABLE phase1_private.cohorts (
    user_id uuid NOT NULL,
    department text NOT NULL,
    level text NOT NULL
);


--
-- Name: confession_author_access_log; Type: TABLE; Schema: phase1_private; Owner: -
--

CREATE TABLE phase1_private.confession_author_access_log (
    id bigint NOT NULL,
    confession_id uuid NOT NULL,
    reviewer_id uuid NOT NULL,
    reason text NOT NULL,
    accessed_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT confession_author_access_log_reason_check CHECK ((reason = ANY (ARRAY['credible_threat'::text, 'harassment_or_doxxing'::text, 'minor_safety'::text, 'other_serious_safety'::text])))
);


--
-- Name: confession_author_access_log_id_seq; Type: SEQUENCE; Schema: phase1_private; Owner: -
--

CREATE SEQUENCE phase1_private.confession_author_access_log_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: confession_comment_reports; Type: TABLE; Schema: phase1_private; Owner: -
--

CREATE TABLE phase1_private.confession_comment_reports (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    comment_id uuid NOT NULL,
    reporter_id uuid NOT NULL,
    reason text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT confession_comment_reports_reason_check CHECK ((reason = ANY (ARRAY['harassment'::text, 'doxxing'::text, 'threat'::text, 'other'::text])))
);


--
-- Name: confession_comment_reveals; Type: TABLE; Schema: phase1_private; Owner: -
--

CREATE TABLE phase1_private.confession_comment_reveals (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    comment_id uuid NOT NULL,
    admin_id uuid NOT NULL,
    reason text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: confession_comments; Type: TABLE; Schema: phase1_private; Owner: -
--

CREATE TABLE phase1_private.confession_comments (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    post_id uuid NOT NULL,
    author_id uuid NOT NULL,
    parent_id uuid,
    body text NOT NULL,
    status text DEFAULT 'approved'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    reviewed_by uuid,
    reviewed_at timestamp with time zone,
    CONSTRAINT confession_comments_body_check CHECK (((char_length(btrim(body)) >= 1) AND (char_length(btrim(body)) <= 500))),
    CONSTRAINT confession_comments_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'approved'::text, 'rejected'::text, 'removed'::text])))
);


--
-- Name: confession_reports; Type: TABLE; Schema: phase1_private; Owner: -
--

CREATE TABLE phase1_private.confession_reports (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    post_id uuid NOT NULL,
    reporter_id uuid NOT NULL,
    reason text DEFAULT 'other'::text NOT NULL,
    details text,
    status text DEFAULT 'open'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: entry_referrals; Type: TABLE; Schema: phase1_private; Owner: -
--

CREATE TABLE phase1_private.entry_referrals (
    applicant uuid NOT NULL,
    rep uuid,
    dept text NOT NULL
);


--
-- Name: pre_suspension; Type: TABLE; Schema: phase1_private; Owner: -
--

CREATE TABLE phase1_private.pre_suspension (
    user_id uuid NOT NULL,
    was_approved boolean NOT NULL
);


--
-- Name: proof_audit_id_seq; Type: SEQUENCE; Schema: phase1_private; Owner: -
--

CREATE SEQUENCE phase1_private.proof_audit_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: proof_audit; Type: TABLE; Schema: phase1_private; Owner: -
--

CREATE TABLE phase1_private.proof_audit (
    id bigint DEFAULT nextval('phase1_private.proof_audit_id_seq'::regclass) NOT NULL,
    profile_id uuid,
    proof_type text NOT NULL,
    approved_by uuid,
    approved_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT proof_audit_proof_type_check CHECK ((proof_type = ANY (ARRAY['uploaded_document'::text, 'staff_id'::text, 'staff_email'::text, 'vouch'::text])))
);


--
-- Name: proof_cleanup; Type: TABLE; Schema: phase1_private; Owner: -
--

CREATE TABLE phase1_private.proof_cleanup (
    path text NOT NULL,
    queued_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: rate_limit_config; Type: TABLE; Schema: phase1_private; Owner: -
--

CREATE TABLE phase1_private.rate_limit_config (
    bucket text NOT NULL,
    max_hits integer NOT NULL,
    window_seconds integer NOT NULL,
    CONSTRAINT rate_limit_config_max_hits_check CHECK ((max_hits > 0)),
    CONSTRAINT rate_limit_config_window_seconds_check CHECK ((window_seconds > 0))
);


--
-- Name: TABLE rate_limit_config; Type: COMMENT; Schema: phase1_private; Owner: -
--

COMMENT ON TABLE phase1_private.rate_limit_config IS 'Single source of truth for public rate limits. Numbers live here only, never in function bodies. RLS on with no policy: reachable only through phase1_private.hit_rate_limit(). A bucket named <name>_ip is the per-IP ceiling checked after the <name> bucket (which is per IP + identifier).';


--
-- Name: rate_limit_secret; Type: TABLE; Schema: phase1_private; Owner: -
--

CREATE TABLE phase1_private.rate_limit_secret (
    id boolean DEFAULT true NOT NULL,
    salt text NOT NULL,
    CONSTRAINT rate_limit_secret_id_check CHECK (id)
);


--
-- Name: TABLE rate_limit_secret; Type: COMMENT; Schema: phase1_private; Owner: -
--

COMMENT ON TABLE phase1_private.rate_limit_secret IS 'Secret salt for hashing client IPs in rate-limit keys. RLS on with no policy. Rotating it resets every counter, which is harmless.';


--
-- Name: rate_limits; Type: TABLE; Schema: phase1_private; Owner: -
--

CREATE TABLE phase1_private.rate_limits (
    bucket text NOT NULL,
    key text NOT NULL,
    window_start timestamp with time zone DEFAULT now() NOT NULL,
    hits integer DEFAULT 1 NOT NULL
);


--
-- Name: TABLE rate_limits; Type: COMMENT; Schema: phase1_private; Owner: -
--

COMMENT ON TABLE phase1_private.rate_limits IS 'Fixed-window counters. key is a salted SHA-256 of the client IP, or of IP + the identifier being checked; the raw IP and identifier are never stored. RLS on with no policy: written only by phase1_private.rate_limit_bump().';


--
-- Name: recovery_challenges; Type: TABLE; Schema: phase1_private; Owner: -
--

CREATE TABLE phase1_private.recovery_challenges (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    email text NOT NULL,
    token_digest text NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    consumed_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT recovery_challenges_token_digest_check CHECK ((token_digest ~ '^[a-f0-9]{64}$'::text))
);


--
-- Name: TABLE recovery_challenges; Type: COMMENT; Schema: phase1_private; Owner: -
--

COMMENT ON TABLE phase1_private.recovery_challenges IS 'Intentional: RLS enabled with no policy and no client grants. Private schema, reached only through SECURITY DEFINER helpers.';


--
-- Name: recovery_email_lookup_secret; Type: TABLE; Schema: phase1_private; Owner: -
--

CREATE TABLE phase1_private.recovery_email_lookup_secret (
    id boolean DEFAULT true NOT NULL,
    secret bytea NOT NULL,
    CONSTRAINT recovery_email_lookup_secret_id_check CHECK (id),
    CONSTRAINT recovery_email_lookup_secret_secret_check CHECK ((octet_length(secret) = 32))
);


--
-- Name: TABLE recovery_email_lookup_secret; Type: COMMENT; Schema: phase1_private; Owner: -
--

COMMENT ON TABLE phase1_private.recovery_email_lookup_secret IS 'Private 256-bit HMAC key for verified recovery-email equality lookups. Never exposed to API roles and never reused as a raw digest salt.';


--
-- Name: recovery_mail_limits; Type: TABLE; Schema: phase1_private; Owner: -
--

CREATE TABLE phase1_private.recovery_mail_limits (
    user_id uuid NOT NULL,
    destination text NOT NULL,
    ip_hash text DEFAULT ''::text NOT NULL,
    sent_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: TABLE recovery_mail_limits; Type: COMMENT; Schema: phase1_private; Owner: -
--

COMMENT ON TABLE phase1_private.recovery_mail_limits IS 'Intentional: RLS enabled with no policy and no client grants. Private schema, reached only through SECURITY DEFINER helpers.';


--
-- Name: COLUMN recovery_mail_limits.destination; Type: COMMENT; Schema: phase1_private; Owner: -
--

COMMENT ON COLUMN phase1_private.recovery_mail_limits.destination IS 'The recovery_email_key() of the requested address — NOT the raw address. Gmail variants of one inbox share a key.';


--
-- Name: COLUMN recovery_mail_limits.ip_hash; Type: COMMENT; Schema: phase1_private; Owner: -
--

COMMENT ON COLUMN phase1_private.recovery_mail_limits.ip_hash IS 'HMAC-SHA256 hex of the client IP (domain separation: "recovery-ip:" || ip), keyed by the TURNSTILE_SECRET_KEY function secret. Equality-count only; never logged, displayed or exposed. Not a bare SHA-256 of the IP.';


--
-- Name: rep_invites; Type: TABLE; Schema: phase1_private; Owner: -
--

CREATE TABLE phase1_private.rep_invites (
    rep uuid NOT NULL,
    token uuid NOT NULL,
    dept text NOT NULL,
    expires timestamp with time zone NOT NULL
);


--
-- Name: review_decision_email_outbox; Type: TABLE; Schema: phase1_private; Owner: -
--

CREATE TABLE phase1_private.review_decision_email_outbox (
    id bigint NOT NULL,
    event_key uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    decision text NOT NULL,
    queued_at timestamp with time zone DEFAULT clock_timestamp() NOT NULL,
    next_attempt_at timestamp with time zone DEFAULT clock_timestamp() NOT NULL,
    claimed_at timestamp with time zone,
    first_attempt_at timestamp with time zone,
    attempt_count integer DEFAULT 0 NOT NULL,
    failure_count integer DEFAULT 0 NOT NULL,
    last_failure_code text,
    sent_at timestamp with time zone,
    skipped_at timestamp with time zone,
    failed_at timestamp with time zone,
    CONSTRAINT review_decision_email_outbox_attempt_count_check CHECK (((attempt_count >= 0) AND (attempt_count <= 4))),
    CONSTRAINT review_decision_email_outbox_check CHECK ((num_nonnulls(sent_at, skipped_at, failed_at) <= 1)),
    CONSTRAINT review_decision_email_outbox_decision_check CHECK ((decision = ANY (ARRAY['approved'::text, 'rejected'::text]))),
    CONSTRAINT review_decision_email_outbox_failure_count_check CHECK (((failure_count >= 0) AND (failure_count <= 4))),
    CONSTRAINT review_decision_email_outbox_last_failure_code_check CHECK (((last_failure_code IS NULL) OR (last_failure_code ~ '^[a-z0-9_-]{1,40}$'::text)))
);


--
-- Name: TABLE review_decision_email_outbox; Type: COMMENT; Schema: phase1_private; Owner: -
--

COMMENT ON TABLE phase1_private.review_decision_email_outbox IS 'Private transactional outbox: one row for each approved/rejected status transition. Stores no destination, rejection reason, proof metadata, or reviewer data.';


--
-- Name: COLUMN review_decision_email_outbox.event_key; Type: COMMENT; Schema: phase1_private; Owner: -
--

COMMENT ON COLUMN phase1_private.review_decision_email_outbox.event_key IS 'Stable Brevo idempotency key reused on every retry of this decision.';


--
-- Name: review_decision_email_outbox_id_seq; Type: SEQUENCE; Schema: phase1_private; Owner: -
--

ALTER TABLE phase1_private.review_decision_email_outbox ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME phase1_private.review_decision_email_outbox_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: signup_consent; Type: TABLE; Schema: phase1_private; Owner: -
--

CREATE TABLE phase1_private.signup_consent (
    user_id uuid NOT NULL,
    age_confirmed_at timestamp with time zone NOT NULL,
    terms_accepted_at timestamp with time zone NOT NULL,
    policy_version text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT signup_consent_policy_version_check CHECK (((char_length(policy_version) >= 1) AND (char_length(policy_version) <= 40)))
);


--
-- Name: TABLE signup_consent; Type: COMMENT; Schema: phase1_private; Owner: -
--

COMMENT ON TABLE phase1_private.signup_consent IS 'Age (18+) and Terms/Privacy acceptance captured at sign-up. No date of birth is collected. RLS on with no policy and no client grants: written only by public.handle_new_user() from auth metadata, readable only through the service role. Existing accounts are deliberately not backfilled.';


--
-- Name: staff_email; Type: TABLE; Schema: phase1_private; Owner: -
--

CREATE TABLE phase1_private.staff_email (
    account uuid NOT NULL,
    address text NOT NULL,
    department text NOT NULL,
    digest text,
    expires timestamp with time zone NOT NULL,
    confirmed boolean DEFAULT false NOT NULL
);


--
-- Name: staff_mail_limits; Type: TABLE; Schema: phase1_private; Owner: -
--

CREATE TABLE phase1_private.staff_mail_limits (
    account uuid,
    address text NOT NULL,
    sent timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: staff_verified; Type: TABLE; Schema: phase1_private; Owner: -
--

CREATE TABLE phase1_private.staff_verified (
    account uuid NOT NULL,
    department text NOT NULL,
    method text NOT NULL,
    approved_by uuid NOT NULL,
    vouched_by uuid,
    verified_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: staff_vouches; Type: TABLE; Schema: phase1_private; Owner: -
--

CREATE TABLE phase1_private.staff_vouches (
    applicant uuid NOT NULL,
    request_id uuid DEFAULT gen_random_uuid() NOT NULL,
    witness uuid NOT NULL,
    department text NOT NULL,
    decision text DEFAULT 'requested'::text NOT NULL,
    requested_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT staff_vouches_check CHECK ((applicant <> witness)),
    CONSTRAINT staff_vouches_decision_check CHECK ((decision = ANY (ARRAY['requested'::text, 'confirmed'::text, 'declined'::text])))
);


--
-- Name: support_request_log; Type: TABLE; Schema: phase1_private; Owner: -
--

CREATE TABLE phase1_private.support_request_log (
    id bigint NOT NULL,
    requester_hash text NOT NULL,
    identifier_hash text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: TABLE support_request_log; Type: COMMENT; Schema: phase1_private; Owner: -
--

COMMENT ON TABLE phase1_private.support_request_log IS 'One row per accepted support request. requester_hash is a salted SHA-256 of the client IP, identifier_hash a SHA-256 of the normalised identifier; neither raw value is stored. Used for the 5-per-IP-per-hour and once-per-24h-per-identifier rules. RLS on with no policy and no client grants: written only by the support-request Edge Function through the service role.';


--
-- Name: support_request_log_id_seq; Type: SEQUENCE; Schema: phase1_private; Owner: -
--

ALTER TABLE phase1_private.support_request_log ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME phase1_private.support_request_log_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: verified_recovery; Type: TABLE; Schema: phase1_private; Owner: -
--

CREATE TABLE phase1_private.verified_recovery (
    user_id uuid NOT NULL,
    email text NOT NULL,
    email_key text NOT NULL,
    challenge_id uuid,
    verified_at timestamp with time zone DEFAULT now() NOT NULL,
    email_hmac text NOT NULL,
    CONSTRAINT verified_recovery_email_hmac_format CHECK ((email_hmac ~ '^[a-f0-9]{64}$'::text))
);


--
-- Name: TABLE verified_recovery; Type: COMMENT; Schema: phase1_private; Owner: -
--

COMMENT ON TABLE phase1_private.verified_recovery IS 'Intentional: RLS enabled with no policy and no client grants. Private schema, reached only through SECURITY DEFINER helpers.';


--
-- Name: COLUMN verified_recovery.email_hmac; Type: COMMENT; Schema: phase1_private; Owner: -
--

COMMENT ON COLUMN phase1_private.verified_recovery.email_hmac IS 'Keyed HMAC-SHA256 of the normalized recovery-email key. Used for login/reset equality; never an unkeyed email digest.';


--
-- Name: vouch_limits; Type: TABLE; Schema: phase1_private; Owner: -
--

CREATE TABLE phase1_private.vouch_limits (
    applicant uuid NOT NULL,
    witness uuid NOT NULL,
    sent timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: account_recovery; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.account_recovery (
    user_id uuid NOT NULL,
    email text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT account_recovery_email_format CHECK (((email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'::text) AND (length(email) <= 120)))
);


--
-- Name: app_settings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.app_settings (
    key text NOT NULL,
    value text NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: TABLE app_settings; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.app_settings IS 'Service-role only deployment settings. No anon/authenticated grants; clients read derived RPCs instead. policy_version is the Terms/Privacy version shown at sign-up and stored with each consent record.';


--
-- Name: calls; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.calls (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    caller_id uuid NOT NULL,
    receiver_id uuid NOT NULL,
    status text DEFAULT 'ringing'::text NOT NULL,
    offer jsonb,
    answer jsonb,
    caller_candidates jsonb DEFAULT '[]'::jsonb,
    receiver_candidates jsonb DEFAULT '[]'::jsonb,
    started_at timestamp with time zone,
    ended_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now(),
    CONSTRAINT calls_status_check CHECK ((status = ANY (ARRAY['ringing'::text, 'accepted'::text, 'declined'::text, 'ended'::text, 'missed'::text])))
);


--
-- Name: capabilities; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.capabilities (
    id text NOT NULL,
    "grouping" text NOT NULL,
    label text NOT NULL
);


--
-- Name: capability_roles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.capability_roles (
    role text NOT NULL,
    label text NOT NULL,
    scope_tier text NOT NULL,
    grant_only boolean DEFAULT false NOT NULL,
    summary text NOT NULL,
    CONSTRAINT capability_roles_scope_tier_check CHECK ((scope_tier = ANY (ARRAY['self'::text, 'level'::text, 'department'::text, 'faculty'::text, 'institution'::text, 'global'::text])))
);


--
-- Name: chat_invites; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.chat_invites (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    chat_id uuid NOT NULL,
    user_id uuid NOT NULL,
    invited_by uuid,
    status text DEFAULT 'pending'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    responded_at timestamp with time zone,
    CONSTRAINT chat_invites_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'accepted'::text, 'declined'::text])))
);

ALTER TABLE ONLY public.chat_invites REPLICA IDENTITY FULL;


--
-- Name: TABLE chat_invites; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.chat_invites IS 'Pending/accepted/declined invitations to private groups. Only the invitee and the inviter can see a row. Realtime: published with replica identity full so declines and withdrawals reach the invitee.';


--
-- Name: chat_members; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.chat_members (
    chat_id uuid NOT NULL,
    user_id uuid NOT NULL,
    is_pinned boolean DEFAULT false,
    unread_count integer DEFAULT 0,
    joined_at timestamp with time zone DEFAULT now(),
    muted boolean DEFAULT false NOT NULL
);

ALTER TABLE ONLY public.chat_members REPLICA IDENTITY FULL;


--
-- Name: TABLE chat_members; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.chat_members IS 'Chat membership. Realtime: published with replica identity full so departures reach other members.';


--
-- Name: chats; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.chats (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text,
    is_group boolean DEFAULT false,
    group_type text,
    department text,
    level text,
    pinned_message_id uuid,
    last_message text,
    last_message_at timestamp with time zone DEFAULT now(),
    created_by uuid,
    created_at timestamp with time zone DEFAULT now(),
    grad_year integer
);


--
-- Name: client_errors; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.client_errors (
    id bigint NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    kind text,
    message text NOT NULL,
    stack text,
    route text,
    release text,
    user_agent text
);


--
-- Name: client_errors_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.client_errors_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: client_errors_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.client_errors_id_seq OWNED BY public.client_errors.id;


--
-- Name: confession_upvotes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.confession_upvotes (
    confession_id uuid NOT NULL,
    user_id uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: confessions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.confessions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    content text NOT NULL,
    status text DEFAULT 'approved'::text NOT NULL,
    author_id uuid,
    created_at timestamp with time zone DEFAULT now(),
    post_as text DEFAULT 'anonymous'::text NOT NULL,
    author_name text,
    expires_at timestamp with time zone DEFAULT (now() + '7 days'::interval) NOT NULL,
    media_url text,
    media_type text,
    CONSTRAINT confessions_anonymous_has_no_name CHECK (((post_as <> 'anonymous'::text) OR (author_name IS NULL))),
    CONSTRAINT confessions_content_check CHECK ((char_length(content) <= 2000)),
    CONSTRAINT confessions_media_type_check CHECK (((media_type IS NULL) OR (media_type = 'image'::text))),
    CONSTRAINT confessions_post_as_valid CHECK ((post_as = ANY (ARRAY['anonymous'::text, 'named'::text]))),
    CONSTRAINT confessions_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'approved'::text, 'rejected'::text])))
);


--
-- Name: confession_upvote_counts; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.confession_upvote_counts AS
 SELECT u.confession_id,
    count(*) AS upvote_count
   FROM (public.confession_upvotes u
     JOIN public.confessions c ON (((c.id = u.confession_id) AND (c.status = 'approved'::text))))
  GROUP BY u.confession_id;


--
-- Name: departments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.departments (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    faculty text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    duration_years integer DEFAULT 4 NOT NULL,
    CONSTRAINT departments_duration_years_check CHECK (((duration_years >= 3) AND (duration_years <= 7)))
);


--
-- Name: entry_changes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.entry_changes (
    user_id uuid NOT NULL,
    changed_at timestamp with time zone NOT NULL
);


--
-- Name: public_profiles; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.public_profiles WITH (security_barrier='true') AS
 SELECT id,
    full_name,
    role,
    status,
        CASE
            WHEN ((id = auth.uid()) OR public.can_review(id) OR public.is_admin()) THEN matric_no
            ELSE NULL::text
        END AS matric_no,
        CASE
            WHEN ((id = auth.uid()) OR public.can_review(id) OR public.is_admin()) THEN staff_id
            ELSE NULL::text
        END AS staff_id,
    department,
    level,
    photo_url,
    avatar_id,
    last_seen,
    study_courses,
    study_bio,
    is_alumni,
    is_exempt,
    verify_deadline,
    alumni_verified_at,
    expires_at,
    created_at
   FROM public.profiles p
  WHERE ((id = auth.uid()) OR public.can_review(id) OR (public.is_approved() AND (status = 'approved'::text)) OR (public.is_admin() AND (status = ANY (ARRAY['rejected'::text, 'suspended'::text]))));


--
-- Name: entry_review_queue; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.entry_review_queue WITH (security_barrier='true') AS
 SELECT id,
    full_name,
    role,
    status,
    matric_no,
    staff_id,
    department,
    level,
    photo_url,
    avatar_id,
    last_seen,
    study_courses,
    study_bio,
    is_alumni,
    is_exempt,
    verify_deadline,
    alumni_verified_at,
    expires_at,
    created_at,
    (EXISTS ( SELECT
           FROM (phase1_private.entry_referrals r
             JOIN public.profiles rep ON ((rep.id = r.rep)))
          WHERE ((r.applicant = p.id) AND (r.dept = p.department) AND (rep.role = 'class_rep'::text) AND (rep.status = 'approved'::text) AND (rep.department = r.dept) AND ((rep.expires_at IS NULL) OR (rep.expires_at > now()))))) AS invited,
    public.staff_review_method(id) AS proof_method,
    public.staff_review_detail(id) AS proof_detail,
    ( SELECT pr.last_reminder_at
           FROM public.profiles pr
          WHERE (pr.id = p.id)) AS last_reminder_at
   FROM public.public_profiles p
  WHERE ((status = 'pending'::text) AND public.can_review(id) AND (public.staff_review_method(id) IS NOT NULL));


--
-- Name: events; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.events (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    title text NOT NULL,
    description text,
    venue text,
    department text,
    start_time timestamp with time zone NOT NULL,
    end_time timestamp with time zone NOT NULL,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now()
);


--
-- Name: funnel_events; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.funnel_events (
    id bigint NOT NULL,
    event text NOT NULL,
    user_id uuid,
    session_id text,
    meta jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    dedupe_key text GENERATED ALWAYS AS (
CASE
    WHEN (session_id IS NULL) THEN NULL::text
    ELSE ((((event || ':'::text) || session_id) || ':'::text) || COALESCE((meta ->> 'step'::text), ''::text))
END) STORED
);


--
-- Name: funnel_events_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.funnel_events_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: funnel_events_id_seq1; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.funnel_events ALTER COLUMN id ADD GENERATED BY DEFAULT AS IDENTITY (
    SEQUENCE NAME public.funnel_events_id_seq1
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: gpa_states; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.gpa_states (
    user_id uuid NOT NULL,
    courses jsonb DEFAULT '[]'::jsonb NOT NULL,
    prior_units text DEFAULT ''::text NOT NULL,
    prior_cgpa text DEFAULT ''::text NOT NULL,
    target_cgpa numeric(3,2) DEFAULT 4.50 NOT NULL,
    upcoming_units text DEFAULT ''::text NOT NULL,
    saved_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: TABLE gpa_states; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.gpa_states IS 'Private GPA calculator state, one row per account. Only the owner can read or write their row.';


--
-- Name: lecturer_radars; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.lecturer_radars (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    chat_id uuid,
    department text NOT NULL,
    level text,
    course_code text NOT NULL,
    status_text text NOT NULL,
    venue text,
    exam_time timestamp with time zone,
    updated_by uuid,
    expires_at timestamp with time zone NOT NULL,
    created_at timestamp with time zone DEFAULT now()
);


--
-- Name: marketplace_listings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.marketplace_listings (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    title text NOT NULL,
    description text,
    price numeric DEFAULT 0 NOT NULL,
    listing_type text DEFAULT 'Sell'::text NOT NULL,
    category text,
    condition text,
    location text NOT NULL,
    images text[] DEFAULT '{}'::text[],
    seller_id uuid NOT NULL,
    is_sold boolean DEFAULT false,
    created_at timestamp with time zone DEFAULT now(),
    CONSTRAINT marketplace_listings_listing_type_check CHECK ((listing_type = ANY (ARRAY['Sell'::text, 'Swap'::text, 'Vacancy'::text])))
);


--
-- Name: media_assets; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.media_assets (
    key text NOT NULL,
    owner uuid DEFAULT auth.uid() NOT NULL,
    bucket text NOT NULL,
    width integer NOT NULL,
    height integer NOT NULL,
    bytes integer DEFAULT 0 NOT NULL,
    blur text,
    thumb_key text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT media_assets_bytes_check CHECK ((bytes >= 0)),
    CONSTRAINT media_assets_height_check CHECK ((height > 0)),
    CONSTRAINT media_assets_width_check CHECK ((width > 0))
);


--
-- Name: message_reports; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.message_reports (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    chat_id uuid NOT NULL,
    message_id uuid NOT NULL,
    message_text text DEFAULT ''::text NOT NULL,
    reported_user_id uuid NOT NULL,
    reporter_id uuid DEFAULT auth.uid() NOT NULL,
    reason text NOT NULL,
    details text DEFAULT ''::text NOT NULL,
    status text DEFAULT 'open'::text NOT NULL,
    resolution_action text DEFAULT ''::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT message_reports_status_check CHECK ((status = ANY (ARRAY['open'::text, 'resolved'::text, 'dismissed'::text])))
);


--
-- Name: messages; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.messages (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    chat_id uuid NOT NULL,
    sender_id uuid NOT NULL,
    content text,
    media_url text,
    media_type text,
    file_name text,
    is_view_once boolean DEFAULT false,
    viewed_by uuid[] DEFAULT '{}'::uuid[],
    reply_to_id uuid,
    starred_by uuid[] DEFAULT '{}'::uuid[],
    reactions jsonb DEFAULT '{}'::jsonb,
    is_edited boolean DEFAULT false,
    is_deleted boolean DEFAULT false,
    created_at timestamp with time zone DEFAULT now(),
    CONSTRAINT messages_content_check CHECK ((char_length(content) <= 2000)),
    CONSTRAINT private_media_path CHECK (((media_url IS NULL) OR ((split_part(media_url, '/'::text, 1) = (chat_id)::text) AND (media_url !~ '(^|/)\.\.(/|$)'::text))))
);


--
-- Name: moments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.moments (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    author_id uuid DEFAULT auth.uid() NOT NULL,
    media_url text NOT NULL,
    poster_url text,
    duration_seconds integer DEFAULT 0 NOT NULL,
    status text DEFAULT 'approved'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    expires_at timestamp with time zone DEFAULT (now() + '24:00:00'::interval) NOT NULL,
    CONSTRAINT moments_duration_check CHECK (((duration_seconds >= 0) AND (duration_seconds <= 60)))
);


--
-- Name: notice_acknowledgements; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.notice_acknowledgements (
    notice_id uuid NOT NULL,
    user_id uuid NOT NULL,
    acknowledged_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: TABLE notice_acknowledgements; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.notice_acknowledgements IS 'One row per person who acknowledged an approved notice. Written only by acknowledge_notice().';


--
-- Name: password_reset_rate_limits; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.password_reset_rate_limits (
    key text NOT NULL,
    request_count integer DEFAULT 1 NOT NULL,
    window_start timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: TABLE password_reset_rate_limits; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.password_reset_rate_limits IS 'Intentional: RLS enabled with no policy and no client grants. Reached only through the service-role password-reset helpers.';


--
-- Name: polls; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.polls (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    chat_id uuid NOT NULL,
    message_id uuid,
    question text NOT NULL,
    options jsonb DEFAULT '[]'::jsonb NOT NULL,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now()
);


--
-- Name: public_lookups; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.public_lookups (
    hash_id text NOT NULL,
    lookup_type text NOT NULL,
    auth_email text NOT NULL,
    owner_id uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now(),
    CONSTRAINT public_lookups_lookup_type_check CHECK ((lookup_type = ANY (ARRAY['matric'::text, 'staff_id'::text, 'email'::text, 'phone'::text])))
);


--
-- Name: TABLE public_lookups; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TABLE public.public_lookups IS 'Intentional: RLS enabled with no policy and no client grants. Hashed identifier lookup, read only through resolve_login() and identifier_available().';


--
-- Name: push_devices; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.push_devices (
    token text NOT NULL,
    user_id uuid NOT NULL,
    platform text DEFAULT 'web'::text NOT NULL,
    user_agent text,
    enabled boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    last_seen_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: resources; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.resources (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    title text NOT NULL,
    course_code text NOT NULL,
    department text NOT NULL,
    level text NOT NULL,
    file_url text NOT NULL,
    file_type text,
    downloads integer DEFAULT 0,
    uploaded_by uuid,
    created_at timestamp with time zone DEFAULT now(),
    scope_tier text DEFAULT 'department'::text NOT NULL,
    target_faculty text,
    target_department text,
    target_level text,
    approval_status text DEFAULT 'pending'::text NOT NULL,
    reviewed_by uuid,
    reviewed_at timestamp with time zone,
    rejection_reason text,
    CONSTRAINT resources_approval_status_check CHECK ((approval_status = ANY (ARRAY['approved'::text, 'pending'::text, 'rejected'::text]))),
    CONSTRAINT resources_scope_tier_check CHECK ((scope_tier = ANY (ARRAY['global'::text, 'faculty'::text, 'department'::text, 'level'::text])))
);


--
-- Name: rides_errands; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.rides_errands (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    post_type text NOT NULL,
    origin text NOT NULL,
    destination text NOT NULL,
    departure_time text,
    seats_available integer DEFAULT 1,
    note text,
    posted_by uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now(),
    CONSTRAINT rides_errands_post_type_check CHECK ((post_type = ANY (ARRAY['Ride Share'::text, 'Errand'::text])))
);


--
-- Name: role_capabilities; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.role_capabilities (
    role text NOT NULL,
    capability text NOT NULL
);


--
-- Name: statuses; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.statuses (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    content text,
    media_url text,
    bg_color text DEFAULT '#00a884'::text,
    viewed_by uuid[] DEFAULT '{}'::uuid[],
    expires_at timestamp with time zone DEFAULT (now() + '24:00:00'::interval) NOT NULL,
    created_at timestamp with time zone DEFAULT now()
);


--
-- Name: support_requests; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.support_requests (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    full_name text NOT NULL,
    identifier text NOT NULL,
    phone text NOT NULL,
    resolved boolean DEFAULT false,
    created_at timestamp with time zone DEFAULT now()
);


--
-- Name: bucket_lifecycle_states; Type: TABLE; Schema: storage; Owner: -
--

CREATE TABLE storage.bucket_lifecycle_states (
    bucket_id text NOT NULL,
    generation uuid,
    next_run_at timestamp with time zone,
    claim_id uuid,
    claim_until timestamp with time zone,
    continuation jsonb,
    last_started_at timestamp with time zone,
    last_completed_at timestamp with time zone,
    last_success_at timestamp with time zone,
    last_result jsonb,
    failure_count integer DEFAULT 0 NOT NULL,
    last_error jsonb,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT bucket_lifecycle_continuation_object_check CHECK (((continuation IS NULL) OR (jsonb_typeof(continuation) = 'object'::text))),
    CONSTRAINT bucket_lifecycle_failure_count_check CHECK ((failure_count >= 0)),
    CONSTRAINT bucket_lifecycle_last_result_object_check CHECK (((last_result IS NULL) OR (jsonb_typeof(last_result) = 'object'::text))),
    CONSTRAINT bucket_lifecycle_recovery_due_check CHECK (((next_run_at IS NOT NULL) OR (NOT jsonb_path_exists(COALESCE(continuation, '{}'::jsonb), '$."batch"."inFlight"'::jsonpath))))
);


--
-- Name: buckets; Type: TABLE; Schema: storage; Owner: -
--

CREATE TABLE storage.buckets (
    id text NOT NULL,
    name text NOT NULL,
    owner uuid,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    public boolean DEFAULT false,
    avif_autodetection boolean DEFAULT false,
    file_size_limit bigint,
    allowed_mime_types text[],
    owner_id text,
    type storage.buckettype DEFAULT 'STANDARD'::storage.buckettype NOT NULL,
    versioning_status text DEFAULT 'DISABLED'::text NOT NULL,
    lifecycle_configuration jsonb,
    lifecycle_configuration_generation uuid,
    CONSTRAINT buckets_lifecycle_configuration_pair_check CHECK (((lifecycle_configuration IS NULL) = (lifecycle_configuration_generation IS NULL))),
    CONSTRAINT buckets_lifecycle_configuration_shape_check CHECK (((lifecycle_configuration IS NULL) OR ((jsonb_typeof(lifecycle_configuration) = 'object'::text) AND (lifecycle_configuration ? 'rules'::text) AND
CASE
    WHEN (jsonb_typeof((lifecycle_configuration -> 'rules'::text)) = 'array'::text) THEN ((jsonb_array_length((lifecycle_configuration -> 'rules'::text)) >= 1) AND (jsonb_array_length((lifecycle_configuration -> 'rules'::text)) <= 1000))
    ELSE false
END))),
    CONSTRAINT buckets_lifecycle_configuration_standard_only_check CHECK (((type = 'STANDARD'::storage.buckettype) OR ((lifecycle_configuration IS NULL) AND (lifecycle_configuration_generation IS NULL)))),
    CONSTRAINT buckets_versioning_standard_only_check CHECK (((type = 'STANDARD'::storage.buckettype) OR (versioning_status = 'DISABLED'::text))),
    CONSTRAINT buckets_versioning_status_check CHECK ((versioning_status = ANY (ARRAY['DISABLED'::text, 'ENABLED'::text, 'SUSPENDED'::text])))
);


--
-- Name: COLUMN buckets.owner; Type: COMMENT; Schema: storage; Owner: -
--

COMMENT ON COLUMN storage.buckets.owner IS 'Field is deprecated, use owner_id instead';


--
-- Name: buckets_analytics; Type: TABLE; Schema: storage; Owner: -
--

CREATE TABLE storage.buckets_analytics (
    name text NOT NULL,
    type storage.buckettype DEFAULT 'ANALYTICS'::storage.buckettype NOT NULL,
    format text DEFAULT 'ICEBERG'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    deleted_at timestamp with time zone
);


--
-- Name: buckets_vectors; Type: TABLE; Schema: storage; Owner: -
--

CREATE TABLE storage.buckets_vectors (
    id text NOT NULL,
    type storage.buckettype DEFAULT 'VECTOR'::storage.buckettype NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: lifecycle_abandoned_artifacts; Type: TABLE; Schema: storage; Owner: -
--

CREATE TABLE storage.lifecycle_abandoned_artifacts (
    bucket_id text NOT NULL,
    key text NOT NULL,
    name text NOT NULL,
    version text,
    attempted_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: migrations; Type: TABLE; Schema: storage; Owner: -
--

CREATE TABLE storage.migrations (
    id integer NOT NULL,
    name character varying(100) NOT NULL,
    hash character varying(40) NOT NULL,
    executed_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


--
-- Name: objects; Type: TABLE; Schema: storage; Owner: -
--

CREATE TABLE storage.objects (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    bucket_id text,
    name text,
    owner uuid,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    last_accessed_at timestamp with time zone DEFAULT now(),
    metadata jsonb,
    path_tokens text[] GENERATED ALWAYS AS (string_to_array(name, '/'::text)) STORED,
    version text,
    owner_id text,
    user_metadata jsonb,
    archived_at timestamp with time zone,
    is_delete_marker boolean DEFAULT false NOT NULL,
    is_versioned boolean DEFAULT false NOT NULL
);


--
-- Name: COLUMN objects.owner; Type: COMMENT; Schema: storage; Owner: -
--

COMMENT ON COLUMN storage.objects.owner IS 'Field is deprecated, use owner_id instead';


--
-- Name: s3_multipart_uploads; Type: TABLE; Schema: storage; Owner: -
--

CREATE TABLE storage.s3_multipart_uploads (
    id text NOT NULL,
    in_progress_size bigint DEFAULT 0 NOT NULL,
    upload_signature text NOT NULL,
    bucket_id text NOT NULL,
    key text NOT NULL COLLATE pg_catalog."C",
    version text NOT NULL,
    owner_id text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    user_metadata jsonb,
    metadata jsonb
);


--
-- Name: s3_multipart_uploads_parts; Type: TABLE; Schema: storage; Owner: -
--

CREATE TABLE storage.s3_multipart_uploads_parts (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    upload_id text NOT NULL,
    size bigint DEFAULT 0 NOT NULL,
    part_number integer NOT NULL,
    bucket_id text NOT NULL,
    key text NOT NULL COLLATE pg_catalog."C",
    etag text NOT NULL,
    owner_id text,
    version text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: vector_indexes; Type: TABLE; Schema: storage; Owner: -
--

CREATE TABLE storage.vector_indexes (
    id text DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL COLLATE pg_catalog."C",
    bucket_id text NOT NULL,
    data_type text NOT NULL,
    dimension integer NOT NULL,
    distance_metric text NOT NULL,
    metadata_configuration jsonb,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: schema_migrations; Type: TABLE; Schema: supabase_migrations; Owner: -
--

CREATE TABLE supabase_migrations.schema_migrations (
    version text NOT NULL,
    statements text[],
    name text,
    created_by text,
    idempotency_key text,
    rollback text[]
);


--
-- Name: refresh_tokens id; Type: DEFAULT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.refresh_tokens ALTER COLUMN id SET DEFAULT nextval('auth.refresh_tokens_id_seq'::regclass);


--
-- Name: client_errors id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.client_errors ALTER COLUMN id SET DEFAULT nextval('public.client_errors_id_seq'::regclass);


--
-- Name: mfa_amr_claims amr_id_pk; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.mfa_amr_claims
    ADD CONSTRAINT amr_id_pk PRIMARY KEY (id);


--
-- Name: audit_log_entries audit_log_entries_pkey; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.audit_log_entries
    ADD CONSTRAINT audit_log_entries_pkey PRIMARY KEY (id);


--
-- Name: custom_oauth_providers custom_oauth_providers_identifier_key; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.custom_oauth_providers
    ADD CONSTRAINT custom_oauth_providers_identifier_key UNIQUE (identifier);


--
-- Name: custom_oauth_providers custom_oauth_providers_pkey; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.custom_oauth_providers
    ADD CONSTRAINT custom_oauth_providers_pkey PRIMARY KEY (id);


--
-- Name: flow_state flow_state_pkey; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.flow_state
    ADD CONSTRAINT flow_state_pkey PRIMARY KEY (id);


--
-- Name: identities identities_pkey; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.identities
    ADD CONSTRAINT identities_pkey PRIMARY KEY (id);


--
-- Name: identities identities_provider_id_provider_unique; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.identities
    ADD CONSTRAINT identities_provider_id_provider_unique UNIQUE (provider_id, provider);


--
-- Name: instances instances_pkey; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.instances
    ADD CONSTRAINT instances_pkey PRIMARY KEY (id);


--
-- Name: mfa_amr_claims mfa_amr_claims_session_id_authentication_method_pkey; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.mfa_amr_claims
    ADD CONSTRAINT mfa_amr_claims_session_id_authentication_method_pkey UNIQUE (session_id, authentication_method);


--
-- Name: mfa_challenges mfa_challenges_pkey; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.mfa_challenges
    ADD CONSTRAINT mfa_challenges_pkey PRIMARY KEY (id);


--
-- Name: mfa_factors mfa_factors_last_challenged_at_key; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.mfa_factors
    ADD CONSTRAINT mfa_factors_last_challenged_at_key UNIQUE (last_challenged_at);


--
-- Name: mfa_factors mfa_factors_pkey; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.mfa_factors
    ADD CONSTRAINT mfa_factors_pkey PRIMARY KEY (id);


--
-- Name: mfa_recovery_code_sets mfa_recovery_code_sets_mfa_factor_id_key; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.mfa_recovery_code_sets
    ADD CONSTRAINT mfa_recovery_code_sets_mfa_factor_id_key UNIQUE (mfa_factor_id);


--
-- Name: mfa_recovery_code_sets mfa_recovery_code_sets_pkey; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.mfa_recovery_code_sets
    ADD CONSTRAINT mfa_recovery_code_sets_pkey PRIMARY KEY (id);


--
-- Name: mfa_recovery_code_sets mfa_recovery_code_sets_user_id_key; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.mfa_recovery_code_sets
    ADD CONSTRAINT mfa_recovery_code_sets_user_id_key UNIQUE (user_id);


--
-- Name: mfa_recovery_codes mfa_recovery_codes_pkey; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.mfa_recovery_codes
    ADD CONSTRAINT mfa_recovery_codes_pkey PRIMARY KEY (id);


--
-- Name: oauth_authorizations oauth_authorizations_authorization_code_key; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.oauth_authorizations
    ADD CONSTRAINT oauth_authorizations_authorization_code_key UNIQUE (authorization_code);


--
-- Name: oauth_authorizations oauth_authorizations_authorization_id_key; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.oauth_authorizations
    ADD CONSTRAINT oauth_authorizations_authorization_id_key UNIQUE (authorization_id);


--
-- Name: oauth_authorizations oauth_authorizations_pkey; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.oauth_authorizations
    ADD CONSTRAINT oauth_authorizations_pkey PRIMARY KEY (id);


--
-- Name: oauth_client_states oauth_client_states_pkey; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.oauth_client_states
    ADD CONSTRAINT oauth_client_states_pkey PRIMARY KEY (id);


--
-- Name: oauth_clients oauth_clients_pkey; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.oauth_clients
    ADD CONSTRAINT oauth_clients_pkey PRIMARY KEY (id);


--
-- Name: oauth_consents oauth_consents_pkey; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.oauth_consents
    ADD CONSTRAINT oauth_consents_pkey PRIMARY KEY (id);


--
-- Name: oauth_consents oauth_consents_user_client_unique; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.oauth_consents
    ADD CONSTRAINT oauth_consents_user_client_unique UNIQUE (user_id, client_id);


--
-- Name: one_time_tokens one_time_tokens_pkey; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.one_time_tokens
    ADD CONSTRAINT one_time_tokens_pkey PRIMARY KEY (id);


--
-- Name: refresh_tokens refresh_tokens_pkey; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.refresh_tokens
    ADD CONSTRAINT refresh_tokens_pkey PRIMARY KEY (id);


--
-- Name: refresh_tokens refresh_tokens_token_unique; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.refresh_tokens
    ADD CONSTRAINT refresh_tokens_token_unique UNIQUE (token);


--
-- Name: saml_providers saml_providers_entity_id_key; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.saml_providers
    ADD CONSTRAINT saml_providers_entity_id_key UNIQUE (entity_id);


--
-- Name: saml_providers saml_providers_pkey; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.saml_providers
    ADD CONSTRAINT saml_providers_pkey PRIMARY KEY (id);


--
-- Name: saml_relay_states saml_relay_states_pkey; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.saml_relay_states
    ADD CONSTRAINT saml_relay_states_pkey PRIMARY KEY (id);


--
-- Name: schema_migrations schema_migrations_pkey; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.schema_migrations
    ADD CONSTRAINT schema_migrations_pkey PRIMARY KEY (version);


--
-- Name: scim_tokens scim_tokens_pkey; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.scim_tokens
    ADD CONSTRAINT scim_tokens_pkey PRIMARY KEY (id);


--
-- Name: scim_users scim_users_pkey; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.scim_users
    ADD CONSTRAINT scim_users_pkey PRIMARY KEY (id);


--
-- Name: sessions sessions_pkey; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.sessions
    ADD CONSTRAINT sessions_pkey PRIMARY KEY (id);


--
-- Name: sso_domains sso_domains_pkey; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.sso_domains
    ADD CONSTRAINT sso_domains_pkey PRIMARY KEY (id);


--
-- Name: sso_providers sso_providers_pkey; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.sso_providers
    ADD CONSTRAINT sso_providers_pkey PRIMARY KEY (id);


--
-- Name: users users_phone_key; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.users
    ADD CONSTRAINT users_phone_key UNIQUE (phone);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: webauthn_challenges webauthn_challenges_pkey; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.webauthn_challenges
    ADD CONSTRAINT webauthn_challenges_pkey PRIMARY KEY (id);


--
-- Name: webauthn_credentials webauthn_credentials_pkey; Type: CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.webauthn_credentials
    ADD CONSTRAINT webauthn_credentials_pkey PRIMARY KEY (id);


--
-- Name: account_overrides account_overrides_pkey; Type: CONSTRAINT; Schema: phase1_private; Owner: -
--

ALTER TABLE ONLY phase1_private.account_overrides
    ADD CONSTRAINT account_overrides_pkey PRIMARY KEY (id);


--
-- Name: app_owner app_owner_account_key; Type: CONSTRAINT; Schema: phase1_private; Owner: -
--

ALTER TABLE ONLY phase1_private.app_owner
    ADD CONSTRAINT app_owner_account_key UNIQUE (account);


--
-- Name: app_owner app_owner_pkey; Type: CONSTRAINT; Schema: phase1_private; Owner: -
--

ALTER TABLE ONLY phase1_private.app_owner
    ADD CONSTRAINT app_owner_pkey PRIMARY KEY (singleton);


--
-- Name: cohorts cohorts_pkey; Type: CONSTRAINT; Schema: phase1_private; Owner: -
--

ALTER TABLE ONLY phase1_private.cohorts
    ADD CONSTRAINT cohorts_pkey PRIMARY KEY (user_id);


--
-- Name: confession_author_access_log confession_author_access_log_pkey; Type: CONSTRAINT; Schema: phase1_private; Owner: -
--

ALTER TABLE ONLY phase1_private.confession_author_access_log
    ADD CONSTRAINT confession_author_access_log_pkey PRIMARY KEY (id);


--
-- Name: confession_comment_reports confession_comment_reports_comment_id_reporter_id_key; Type: CONSTRAINT; Schema: phase1_private; Owner: -
--

ALTER TABLE ONLY phase1_private.confession_comment_reports
    ADD CONSTRAINT confession_comment_reports_comment_id_reporter_id_key UNIQUE (comment_id, reporter_id);


--
-- Name: confession_comment_reports confession_comment_reports_pkey; Type: CONSTRAINT; Schema: phase1_private; Owner: -
--

ALTER TABLE ONLY phase1_private.confession_comment_reports
    ADD CONSTRAINT confession_comment_reports_pkey PRIMARY KEY (id);


--
-- Name: confession_comment_reveals confession_comment_reveals_pkey; Type: CONSTRAINT; Schema: phase1_private; Owner: -
--

ALTER TABLE ONLY phase1_private.confession_comment_reveals
    ADD CONSTRAINT confession_comment_reveals_pkey PRIMARY KEY (id);


--
-- Name: confession_comments confession_comments_pkey; Type: CONSTRAINT; Schema: phase1_private; Owner: -
--

ALTER TABLE ONLY phase1_private.confession_comments
    ADD CONSTRAINT confession_comments_pkey PRIMARY KEY (id);


--
-- Name: confession_reports confession_reports_pkey; Type: CONSTRAINT; Schema: phase1_private; Owner: -
--

ALTER TABLE ONLY phase1_private.confession_reports
    ADD CONSTRAINT confession_reports_pkey PRIMARY KEY (id);


--
-- Name: confession_reports confession_reports_post_id_reporter_id_key; Type: CONSTRAINT; Schema: phase1_private; Owner: -
--

ALTER TABLE ONLY phase1_private.confession_reports
    ADD CONSTRAINT confession_reports_post_id_reporter_id_key UNIQUE (post_id, reporter_id);


--
-- Name: entry_referrals entry_referrals_pkey; Type: CONSTRAINT; Schema: phase1_private; Owner: -
--

ALTER TABLE ONLY phase1_private.entry_referrals
    ADD CONSTRAINT entry_referrals_pkey PRIMARY KEY (applicant);


--
-- Name: pre_suspension pre_suspension_pkey; Type: CONSTRAINT; Schema: phase1_private; Owner: -
--

ALTER TABLE ONLY phase1_private.pre_suspension
    ADD CONSTRAINT pre_suspension_pkey PRIMARY KEY (user_id);


--
-- Name: proof_audit proof_audit_pkey; Type: CONSTRAINT; Schema: phase1_private; Owner: -
--

ALTER TABLE ONLY phase1_private.proof_audit
    ADD CONSTRAINT proof_audit_pkey PRIMARY KEY (id);


--
-- Name: proof_cleanup proof_cleanup_pkey; Type: CONSTRAINT; Schema: phase1_private; Owner: -
--

ALTER TABLE ONLY phase1_private.proof_cleanup
    ADD CONSTRAINT proof_cleanup_pkey PRIMARY KEY (path);


--
-- Name: rate_limit_config rate_limit_config_pkey; Type: CONSTRAINT; Schema: phase1_private; Owner: -
--

ALTER TABLE ONLY phase1_private.rate_limit_config
    ADD CONSTRAINT rate_limit_config_pkey PRIMARY KEY (bucket);


--
-- Name: rate_limit_secret rate_limit_secret_pkey; Type: CONSTRAINT; Schema: phase1_private; Owner: -
--

ALTER TABLE ONLY phase1_private.rate_limit_secret
    ADD CONSTRAINT rate_limit_secret_pkey PRIMARY KEY (id);


--
-- Name: rate_limits rate_limits_pkey; Type: CONSTRAINT; Schema: phase1_private; Owner: -
--

ALTER TABLE ONLY phase1_private.rate_limits
    ADD CONSTRAINT rate_limits_pkey PRIMARY KEY (bucket, key);


--
-- Name: recovery_challenges recovery_challenges_pkey; Type: CONSTRAINT; Schema: phase1_private; Owner: -
--

ALTER TABLE ONLY phase1_private.recovery_challenges
    ADD CONSTRAINT recovery_challenges_pkey PRIMARY KEY (id);


--
-- Name: recovery_email_lookup_secret recovery_email_lookup_secret_pkey; Type: CONSTRAINT; Schema: phase1_private; Owner: -
--

ALTER TABLE ONLY phase1_private.recovery_email_lookup_secret
    ADD CONSTRAINT recovery_email_lookup_secret_pkey PRIMARY KEY (id);


--
-- Name: rep_invites rep_invites_pkey; Type: CONSTRAINT; Schema: phase1_private; Owner: -
--

ALTER TABLE ONLY phase1_private.rep_invites
    ADD CONSTRAINT rep_invites_pkey PRIMARY KEY (rep);


--
-- Name: rep_invites rep_invites_token_key; Type: CONSTRAINT; Schema: phase1_private; Owner: -
--

ALTER TABLE ONLY phase1_private.rep_invites
    ADD CONSTRAINT rep_invites_token_key UNIQUE (token);


--
-- Name: review_decision_email_outbox review_decision_email_outbox_event_key_key; Type: CONSTRAINT; Schema: phase1_private; Owner: -
--

ALTER TABLE ONLY phase1_private.review_decision_email_outbox
    ADD CONSTRAINT review_decision_email_outbox_event_key_key UNIQUE (event_key);


--
-- Name: review_decision_email_outbox review_decision_email_outbox_pkey; Type: CONSTRAINT; Schema: phase1_private; Owner: -
--

ALTER TABLE ONLY phase1_private.review_decision_email_outbox
    ADD CONSTRAINT review_decision_email_outbox_pkey PRIMARY KEY (id);


--
-- Name: signup_consent signup_consent_pkey; Type: CONSTRAINT; Schema: phase1_private; Owner: -
--

ALTER TABLE ONLY phase1_private.signup_consent
    ADD CONSTRAINT signup_consent_pkey PRIMARY KEY (user_id);


--
-- Name: staff_email staff_email_pkey; Type: CONSTRAINT; Schema: phase1_private; Owner: -
--

ALTER TABLE ONLY phase1_private.staff_email
    ADD CONSTRAINT staff_email_pkey PRIMARY KEY (account);


--
-- Name: staff_verified staff_verified_pkey; Type: CONSTRAINT; Schema: phase1_private; Owner: -
--

ALTER TABLE ONLY phase1_private.staff_verified
    ADD CONSTRAINT staff_verified_pkey PRIMARY KEY (account);


--
-- Name: staff_vouches staff_vouches_pkey; Type: CONSTRAINT; Schema: phase1_private; Owner: -
--

ALTER TABLE ONLY phase1_private.staff_vouches
    ADD CONSTRAINT staff_vouches_pkey PRIMARY KEY (applicant);


--
-- Name: staff_vouches staff_vouches_request_id_key; Type: CONSTRAINT; Schema: phase1_private; Owner: -
--

ALTER TABLE ONLY phase1_private.staff_vouches
    ADD CONSTRAINT staff_vouches_request_id_key UNIQUE (request_id);


--
-- Name: support_request_log support_request_log_pkey; Type: CONSTRAINT; Schema: phase1_private; Owner: -
--

ALTER TABLE ONLY phase1_private.support_request_log
    ADD CONSTRAINT support_request_log_pkey PRIMARY KEY (id);


--
-- Name: verified_recovery verified_recovery_email_key; Type: CONSTRAINT; Schema: phase1_private; Owner: -
--

ALTER TABLE ONLY phase1_private.verified_recovery
    ADD CONSTRAINT verified_recovery_email_key UNIQUE (email);


--
-- Name: verified_recovery verified_recovery_email_key_key; Type: CONSTRAINT; Schema: phase1_private; Owner: -
--

ALTER TABLE ONLY phase1_private.verified_recovery
    ADD CONSTRAINT verified_recovery_email_key_key UNIQUE (email_key);


--
-- Name: verified_recovery verified_recovery_pkey; Type: CONSTRAINT; Schema: phase1_private; Owner: -
--

ALTER TABLE ONLY phase1_private.verified_recovery
    ADD CONSTRAINT verified_recovery_pkey PRIMARY KEY (user_id);


--
-- Name: account_recovery account_recovery_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.account_recovery
    ADD CONSTRAINT account_recovery_pkey PRIMARY KEY (user_id);


--
-- Name: announcements announcements_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.announcements
    ADD CONSTRAINT announcements_pkey PRIMARY KEY (id);


--
-- Name: app_settings app_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.app_settings
    ADD CONSTRAINT app_settings_pkey PRIMARY KEY (key);


--
-- Name: calls calls_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.calls
    ADD CONSTRAINT calls_pkey PRIMARY KEY (id);


--
-- Name: capabilities capabilities_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.capabilities
    ADD CONSTRAINT capabilities_pkey PRIMARY KEY (id);


--
-- Name: capability_roles capability_roles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.capability_roles
    ADD CONSTRAINT capability_roles_pkey PRIMARY KEY (role);


--
-- Name: chat_invites chat_invites_chat_id_user_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chat_invites
    ADD CONSTRAINT chat_invites_chat_id_user_id_key UNIQUE (chat_id, user_id);


--
-- Name: chat_invites chat_invites_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chat_invites
    ADD CONSTRAINT chat_invites_pkey PRIMARY KEY (id);


--
-- Name: chat_members chat_members_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chat_members
    ADD CONSTRAINT chat_members_pkey PRIMARY KEY (chat_id, user_id);


--
-- Name: chats chats_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chats
    ADD CONSTRAINT chats_pkey PRIMARY KEY (id);


--
-- Name: client_errors client_errors_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.client_errors
    ADD CONSTRAINT client_errors_pkey PRIMARY KEY (id);


--
-- Name: confession_upvotes confession_upvotes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.confession_upvotes
    ADD CONSTRAINT confession_upvotes_pkey PRIMARY KEY (confession_id, user_id);


--
-- Name: confessions confessions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.confessions
    ADD CONSTRAINT confessions_pkey PRIMARY KEY (id);


--
-- Name: departments departments_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.departments
    ADD CONSTRAINT departments_name_key UNIQUE (name);


--
-- Name: departments departments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.departments
    ADD CONSTRAINT departments_pkey PRIMARY KEY (id);


--
-- Name: entry_changes entry_changes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.entry_changes
    ADD CONSTRAINT entry_changes_pkey PRIMARY KEY (user_id);


--
-- Name: events events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.events
    ADD CONSTRAINT events_pkey PRIMARY KEY (id);


--
-- Name: funnel_events funnel_events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.funnel_events
    ADD CONSTRAINT funnel_events_pkey PRIMARY KEY (id);


--
-- Name: gpa_states gpa_states_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gpa_states
    ADD CONSTRAINT gpa_states_pkey PRIMARY KEY (user_id);


--
-- Name: lecturer_radars lecturer_radars_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lecturer_radars
    ADD CONSTRAINT lecturer_radars_pkey PRIMARY KEY (id);


--
-- Name: marketplace_listings marketplace_listings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.marketplace_listings
    ADD CONSTRAINT marketplace_listings_pkey PRIMARY KEY (id);


--
-- Name: media_assets media_assets_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.media_assets
    ADD CONSTRAINT media_assets_pkey PRIMARY KEY (key);


--
-- Name: message_reports message_reports_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.message_reports
    ADD CONSTRAINT message_reports_pkey PRIMARY KEY (id);


--
-- Name: messages messages_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.messages
    ADD CONSTRAINT messages_pkey PRIMARY KEY (id);


--
-- Name: moments moments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.moments
    ADD CONSTRAINT moments_pkey PRIMARY KEY (id);


--
-- Name: notice_acknowledgements notice_acknowledgements_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notice_acknowledgements
    ADD CONSTRAINT notice_acknowledgements_pkey PRIMARY KEY (notice_id, user_id);


--
-- Name: notification_preferences notification_preferences_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notification_preferences
    ADD CONSTRAINT notification_preferences_pkey PRIMARY KEY (user_id);


--
-- Name: notifications notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_pkey PRIMARY KEY (id);


--
-- Name: password_reset_rate_limits password_reset_rate_limits_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.password_reset_rate_limits
    ADD CONSTRAINT password_reset_rate_limits_pkey PRIMARY KEY (key);


--
-- Name: polls polls_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.polls
    ADD CONSTRAINT polls_pkey PRIMARY KEY (id);


--
-- Name: profiles profiles_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.profiles
    ADD CONSTRAINT profiles_email_key UNIQUE (email);


--
-- Name: profiles profiles_matric_no_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.profiles
    ADD CONSTRAINT profiles_matric_no_key UNIQUE (matric_no);


--
-- Name: profiles profiles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.profiles
    ADD CONSTRAINT profiles_pkey PRIMARY KEY (id);


--
-- Name: profiles profiles_staff_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.profiles
    ADD CONSTRAINT profiles_staff_id_key UNIQUE (staff_id);


--
-- Name: public_lookups public_lookups_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.public_lookups
    ADD CONSTRAINT public_lookups_pkey PRIMARY KEY (hash_id);


--
-- Name: push_devices push_devices_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.push_devices
    ADD CONSTRAINT push_devices_pkey PRIMARY KEY (token);


--
-- Name: resources resources_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.resources
    ADD CONSTRAINT resources_pkey PRIMARY KEY (id);


--
-- Name: rides_errands rides_errands_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rides_errands
    ADD CONSTRAINT rides_errands_pkey PRIMARY KEY (id);


--
-- Name: role_capabilities role_capabilities_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.role_capabilities
    ADD CONSTRAINT role_capabilities_pkey PRIMARY KEY (role, capability);


--
-- Name: role_grants role_grants_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.role_grants
    ADD CONSTRAINT role_grants_pkey PRIMARY KEY (id);


--
-- Name: statuses statuses_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.statuses
    ADD CONSTRAINT statuses_pkey PRIMARY KEY (id);


--
-- Name: support_requests support_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.support_requests
    ADD CONSTRAINT support_requests_pkey PRIMARY KEY (id);


--
-- Name: bucket_lifecycle_states bucket_lifecycle_states_pkey; Type: CONSTRAINT; Schema: storage; Owner: -
--

ALTER TABLE ONLY storage.bucket_lifecycle_states
    ADD CONSTRAINT bucket_lifecycle_states_pkey PRIMARY KEY (bucket_id);


--
-- Name: buckets_analytics buckets_analytics_pkey; Type: CONSTRAINT; Schema: storage; Owner: -
--

ALTER TABLE ONLY storage.buckets_analytics
    ADD CONSTRAINT buckets_analytics_pkey PRIMARY KEY (id);


--
-- Name: buckets buckets_pkey; Type: CONSTRAINT; Schema: storage; Owner: -
--

ALTER TABLE ONLY storage.buckets
    ADD CONSTRAINT buckets_pkey PRIMARY KEY (id);


--
-- Name: buckets_vectors buckets_vectors_pkey; Type: CONSTRAINT; Schema: storage; Owner: -
--

ALTER TABLE ONLY storage.buckets_vectors
    ADD CONSTRAINT buckets_vectors_pkey PRIMARY KEY (id);


--
-- Name: lifecycle_abandoned_artifacts lifecycle_abandoned_artifacts_pkey; Type: CONSTRAINT; Schema: storage; Owner: -
--

ALTER TABLE ONLY storage.lifecycle_abandoned_artifacts
    ADD CONSTRAINT lifecycle_abandoned_artifacts_pkey PRIMARY KEY (bucket_id, key);


--
-- Name: migrations migrations_name_key; Type: CONSTRAINT; Schema: storage; Owner: -
--

ALTER TABLE ONLY storage.migrations
    ADD CONSTRAINT migrations_name_key UNIQUE (name);


--
-- Name: migrations migrations_pkey; Type: CONSTRAINT; Schema: storage; Owner: -
--

ALTER TABLE ONLY storage.migrations
    ADD CONSTRAINT migrations_pkey PRIMARY KEY (id);


--
-- Name: objects objects_pkey; Type: CONSTRAINT; Schema: storage; Owner: -
--

ALTER TABLE ONLY storage.objects
    ADD CONSTRAINT objects_pkey PRIMARY KEY (id);


--
-- Name: s3_multipart_uploads_parts s3_multipart_uploads_parts_pkey; Type: CONSTRAINT; Schema: storage; Owner: -
--

ALTER TABLE ONLY storage.s3_multipart_uploads_parts
    ADD CONSTRAINT s3_multipart_uploads_parts_pkey PRIMARY KEY (id);


--
-- Name: s3_multipart_uploads s3_multipart_uploads_pkey; Type: CONSTRAINT; Schema: storage; Owner: -
--

ALTER TABLE ONLY storage.s3_multipart_uploads
    ADD CONSTRAINT s3_multipart_uploads_pkey PRIMARY KEY (id);


--
-- Name: vector_indexes vector_indexes_pkey; Type: CONSTRAINT; Schema: storage; Owner: -
--

ALTER TABLE ONLY storage.vector_indexes
    ADD CONSTRAINT vector_indexes_pkey PRIMARY KEY (id);


--
-- Name: schema_migrations schema_migrations_idempotency_key_key; Type: CONSTRAINT; Schema: supabase_migrations; Owner: -
--

ALTER TABLE ONLY supabase_migrations.schema_migrations
    ADD CONSTRAINT schema_migrations_idempotency_key_key UNIQUE (idempotency_key);


--
-- Name: schema_migrations schema_migrations_pkey; Type: CONSTRAINT; Schema: supabase_migrations; Owner: -
--

ALTER TABLE ONLY supabase_migrations.schema_migrations
    ADD CONSTRAINT schema_migrations_pkey PRIMARY KEY (version);


--
-- Name: audit_logs_instance_id_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX audit_logs_instance_id_idx ON auth.audit_log_entries USING btree (instance_id);


--
-- Name: confirmation_token_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE UNIQUE INDEX confirmation_token_idx ON auth.users USING btree (confirmation_token) WHERE ((confirmation_token)::text !~ '^[0-9 ]*$'::text);


--
-- Name: custom_oauth_providers_created_at_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX custom_oauth_providers_created_at_idx ON auth.custom_oauth_providers USING btree (created_at);


--
-- Name: custom_oauth_providers_enabled_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX custom_oauth_providers_enabled_idx ON auth.custom_oauth_providers USING btree (enabled);


--
-- Name: custom_oauth_providers_identifier_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX custom_oauth_providers_identifier_idx ON auth.custom_oauth_providers USING btree (identifier);


--
-- Name: custom_oauth_providers_provider_type_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX custom_oauth_providers_provider_type_idx ON auth.custom_oauth_providers USING btree (provider_type);


--
-- Name: email_change_token_current_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE UNIQUE INDEX email_change_token_current_idx ON auth.users USING btree (email_change_token_current) WHERE ((email_change_token_current)::text !~ '^[0-9 ]*$'::text);


--
-- Name: email_change_token_new_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE UNIQUE INDEX email_change_token_new_idx ON auth.users USING btree (email_change_token_new) WHERE ((email_change_token_new)::text !~ '^[0-9 ]*$'::text);


--
-- Name: factor_id_created_at_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX factor_id_created_at_idx ON auth.mfa_factors USING btree (user_id, created_at);


--
-- Name: flow_state_created_at_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX flow_state_created_at_idx ON auth.flow_state USING btree (created_at DESC);


--
-- Name: identities_email_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX identities_email_idx ON auth.identities USING btree (email text_pattern_ops);


--
-- Name: INDEX identities_email_idx; Type: COMMENT; Schema: auth; Owner: -
--

COMMENT ON INDEX auth.identities_email_idx IS 'Auth: Ensures indexed queries on the email column';


--
-- Name: identities_user_id_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX identities_user_id_idx ON auth.identities USING btree (user_id);


--
-- Name: idx_auth_code; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX idx_auth_code ON auth.flow_state USING btree (auth_code);


--
-- Name: idx_oauth_client_states_created_at; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX idx_oauth_client_states_created_at ON auth.oauth_client_states USING btree (created_at);


--
-- Name: idx_user_id_auth_method; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX idx_user_id_auth_method ON auth.flow_state USING btree (user_id, authentication_method);


--
-- Name: idx_users_created_at_desc; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX idx_users_created_at_desc ON auth.users USING btree (created_at DESC);


--
-- Name: idx_users_email; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX idx_users_email ON auth.users USING btree (email);


--
-- Name: idx_users_last_sign_in_at_desc; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX idx_users_last_sign_in_at_desc ON auth.users USING btree (last_sign_in_at DESC);


--
-- Name: idx_users_name; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX idx_users_name ON auth.users USING btree (((raw_user_meta_data ->> 'name'::text))) WHERE ((raw_user_meta_data ->> 'name'::text) IS NOT NULL);


--
-- Name: mfa_challenge_created_at_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX mfa_challenge_created_at_idx ON auth.mfa_challenges USING btree (created_at DESC);


--
-- Name: mfa_factors_user_friendly_name_unique; Type: INDEX; Schema: auth; Owner: -
--

CREATE UNIQUE INDEX mfa_factors_user_friendly_name_unique ON auth.mfa_factors USING btree (friendly_name, user_id) WHERE (TRIM(BOTH FROM friendly_name) <> ''::text);


--
-- Name: mfa_factors_user_id_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX mfa_factors_user_id_idx ON auth.mfa_factors USING btree (user_id);


--
-- Name: mfa_recovery_codes_set_id_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX mfa_recovery_codes_set_id_idx ON auth.mfa_recovery_codes USING btree (mfa_recovery_code_set_id);


--
-- Name: oauth_auth_pending_exp_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX oauth_auth_pending_exp_idx ON auth.oauth_authorizations USING btree (expires_at) WHERE (status = 'pending'::auth.oauth_authorization_status);


--
-- Name: oauth_clients_deleted_at_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX oauth_clients_deleted_at_idx ON auth.oauth_clients USING btree (deleted_at);


--
-- Name: oauth_consents_active_client_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX oauth_consents_active_client_idx ON auth.oauth_consents USING btree (client_id) WHERE (revoked_at IS NULL);


--
-- Name: oauth_consents_active_user_client_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX oauth_consents_active_user_client_idx ON auth.oauth_consents USING btree (user_id, client_id) WHERE (revoked_at IS NULL);


--
-- Name: oauth_consents_user_order_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX oauth_consents_user_order_idx ON auth.oauth_consents USING btree (user_id, granted_at DESC);


--
-- Name: one_time_tokens_link_token_hash_hash_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX one_time_tokens_link_token_hash_hash_idx ON auth.one_time_tokens USING hash (link_token_hash);


--
-- Name: one_time_tokens_relates_to_hash_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX one_time_tokens_relates_to_hash_idx ON auth.one_time_tokens USING hash (relates_to);


--
-- Name: one_time_tokens_token_hash_hash_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX one_time_tokens_token_hash_hash_idx ON auth.one_time_tokens USING hash (token_hash);


--
-- Name: one_time_tokens_user_id_token_type_key; Type: INDEX; Schema: auth; Owner: -
--

CREATE UNIQUE INDEX one_time_tokens_user_id_token_type_key ON auth.one_time_tokens USING btree (user_id, token_type);


--
-- Name: reauthentication_token_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE UNIQUE INDEX reauthentication_token_idx ON auth.users USING btree (reauthentication_token) WHERE ((reauthentication_token)::text !~ '^[0-9 ]*$'::text);


--
-- Name: recovery_token_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE UNIQUE INDEX recovery_token_idx ON auth.users USING btree (recovery_token) WHERE ((recovery_token)::text !~ '^[0-9 ]*$'::text);


--
-- Name: refresh_tokens_instance_id_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX refresh_tokens_instance_id_idx ON auth.refresh_tokens USING btree (instance_id);


--
-- Name: refresh_tokens_instance_id_user_id_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX refresh_tokens_instance_id_user_id_idx ON auth.refresh_tokens USING btree (instance_id, user_id);


--
-- Name: refresh_tokens_parent_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX refresh_tokens_parent_idx ON auth.refresh_tokens USING btree (parent);


--
-- Name: refresh_tokens_session_id_revoked_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX refresh_tokens_session_id_revoked_idx ON auth.refresh_tokens USING btree (session_id, revoked);


--
-- Name: refresh_tokens_updated_at_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX refresh_tokens_updated_at_idx ON auth.refresh_tokens USING btree (updated_at DESC);


--
-- Name: saml_providers_sso_provider_id_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX saml_providers_sso_provider_id_idx ON auth.saml_providers USING btree (sso_provider_id);


--
-- Name: saml_relay_states_created_at_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX saml_relay_states_created_at_idx ON auth.saml_relay_states USING btree (created_at DESC);


--
-- Name: saml_relay_states_for_email_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX saml_relay_states_for_email_idx ON auth.saml_relay_states USING btree (for_email);


--
-- Name: saml_relay_states_sso_provider_id_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX saml_relay_states_sso_provider_id_idx ON auth.saml_relay_states USING btree (sso_provider_id);


--
-- Name: scim_tokens_expires_at_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX scim_tokens_expires_at_idx ON auth.scim_tokens USING btree (expires_at);


--
-- Name: scim_tokens_revoked_at_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX scim_tokens_revoked_at_idx ON auth.scim_tokens USING btree (revoked_at);


--
-- Name: scim_tokens_sso_provider_id_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX scim_tokens_sso_provider_id_idx ON auth.scim_tokens USING btree (sso_provider_id);


--
-- Name: scim_tokens_token_hash_key; Type: INDEX; Schema: auth; Owner: -
--

CREATE UNIQUE INDEX scim_tokens_token_hash_key ON auth.scim_tokens USING btree (token_hash);


--
-- Name: scim_users_created_at_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX scim_users_created_at_idx ON auth.scim_users USING btree (sso_provider_id, created_at, id) WHERE (deleted_at IS NULL);


--
-- Name: scim_users_deleted_at_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX scim_users_deleted_at_idx ON auth.scim_users USING btree (deleted_at);


--
-- Name: scim_users_external_id_key; Type: INDEX; Schema: auth; Owner: -
--

CREATE UNIQUE INDEX scim_users_external_id_key ON auth.scim_users USING btree (sso_provider_id, external_id) WHERE ((external_id IS NOT NULL) AND (deleted_at IS NULL));


--
-- Name: scim_users_id_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX scim_users_id_idx ON auth.scim_users USING btree (sso_provider_id, id) WHERE (deleted_at IS NULL);


--
-- Name: scim_users_sso_provider_id_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX scim_users_sso_provider_id_idx ON auth.scim_users USING btree (sso_provider_id);


--
-- Name: scim_users_updated_at_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX scim_users_updated_at_idx ON auth.scim_users USING btree (sso_provider_id, updated_at, id) WHERE (deleted_at IS NULL);


--
-- Name: scim_users_user_id_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX scim_users_user_id_idx ON auth.scim_users USING btree (user_id);


--
-- Name: scim_users_user_name_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX scim_users_user_name_idx ON auth.scim_users USING btree (sso_provider_id, user_name COLLATE "C", id) WHERE (deleted_at IS NULL);


--
-- Name: scim_users_user_name_key; Type: INDEX; Schema: auth; Owner: -
--

CREATE UNIQUE INDEX scim_users_user_name_key ON auth.scim_users USING btree (sso_provider_id, user_name) WHERE (deleted_at IS NULL);


--
-- Name: sessions_not_after_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX sessions_not_after_idx ON auth.sessions USING btree (not_after DESC);


--
-- Name: sessions_oauth_client_id_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX sessions_oauth_client_id_idx ON auth.sessions USING btree (oauth_client_id);


--
-- Name: sessions_user_id_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX sessions_user_id_idx ON auth.sessions USING btree (user_id);


--
-- Name: sso_domains_domain_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE UNIQUE INDEX sso_domains_domain_idx ON auth.sso_domains USING btree (lower(domain));


--
-- Name: sso_domains_sso_provider_id_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX sso_domains_sso_provider_id_idx ON auth.sso_domains USING btree (sso_provider_id);


--
-- Name: sso_providers_resource_id_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE UNIQUE INDEX sso_providers_resource_id_idx ON auth.sso_providers USING btree (lower(resource_id));


--
-- Name: sso_providers_resource_id_pattern_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX sso_providers_resource_id_pattern_idx ON auth.sso_providers USING btree (resource_id text_pattern_ops);


--
-- Name: unique_phone_factor_per_user; Type: INDEX; Schema: auth; Owner: -
--

CREATE UNIQUE INDEX unique_phone_factor_per_user ON auth.mfa_factors USING btree (user_id, phone);


--
-- Name: user_id_created_at_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX user_id_created_at_idx ON auth.sessions USING btree (user_id, created_at);


--
-- Name: users_email_partial_key; Type: INDEX; Schema: auth; Owner: -
--

CREATE UNIQUE INDEX users_email_partial_key ON auth.users USING btree (email) WHERE (is_sso_user = false);


--
-- Name: INDEX users_email_partial_key; Type: COMMENT; Schema: auth; Owner: -
--

COMMENT ON INDEX auth.users_email_partial_key IS 'Auth: A partial unique index that applies only when is_sso_user is false';


--
-- Name: users_instance_id_email_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX users_instance_id_email_idx ON auth.users USING btree (instance_id, lower((email)::text));


--
-- Name: users_instance_id_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX users_instance_id_idx ON auth.users USING btree (instance_id);


--
-- Name: users_is_anonymous_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX users_is_anonymous_idx ON auth.users USING btree (is_anonymous);


--
-- Name: webauthn_challenges_expires_at_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX webauthn_challenges_expires_at_idx ON auth.webauthn_challenges USING btree (expires_at);


--
-- Name: webauthn_challenges_user_id_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX webauthn_challenges_user_id_idx ON auth.webauthn_challenges USING btree (user_id);


--
-- Name: webauthn_credentials_credential_id_key; Type: INDEX; Schema: auth; Owner: -
--

CREATE UNIQUE INDEX webauthn_credentials_credential_id_key ON auth.webauthn_credentials USING btree (credential_id);


--
-- Name: webauthn_credentials_user_id_idx; Type: INDEX; Schema: auth; Owner: -
--

CREATE INDEX webauthn_credentials_user_id_idx ON auth.webauthn_credentials USING btree (user_id);


--
-- Name: confession_comments_post_idx; Type: INDEX; Schema: phase1_private; Owner: -
--

CREATE INDEX confession_comments_post_idx ON phase1_private.confession_comments USING btree (post_id, created_at DESC, id DESC);


--
-- Name: proof_audit_profile_idx; Type: INDEX; Schema: phase1_private; Owner: -
--

CREATE INDEX proof_audit_profile_idx ON phase1_private.proof_audit USING btree (profile_id, approved_at DESC);


--
-- Name: recovery_challenges_user_idx; Type: INDEX; Schema: phase1_private; Owner: -
--

CREATE INDEX recovery_challenges_user_idx ON phase1_private.recovery_challenges USING btree (user_id, consumed_at);


--
-- Name: recovery_mail_limits_destination_idx; Type: INDEX; Schema: phase1_private; Owner: -
--

CREATE INDEX recovery_mail_limits_destination_idx ON phase1_private.recovery_mail_limits USING btree (destination, sent_at);


--
-- Name: recovery_mail_limits_ip_idx; Type: INDEX; Schema: phase1_private; Owner: -
--

CREATE INDEX recovery_mail_limits_ip_idx ON phase1_private.recovery_mail_limits USING btree (ip_hash, sent_at);


--
-- Name: recovery_mail_limits_sent_idx; Type: INDEX; Schema: phase1_private; Owner: -
--

CREATE INDEX recovery_mail_limits_sent_idx ON phase1_private.recovery_mail_limits USING btree (sent_at);


--
-- Name: recovery_mail_limits_user_idx; Type: INDEX; Schema: phase1_private; Owner: -
--

CREATE INDEX recovery_mail_limits_user_idx ON phase1_private.recovery_mail_limits USING btree (user_id, sent_at);


--
-- Name: review_decision_email_due_idx; Type: INDEX; Schema: phase1_private; Owner: -
--

CREATE INDEX review_decision_email_due_idx ON phase1_private.review_decision_email_outbox USING btree (next_attempt_at, id) WHERE ((sent_at IS NULL) AND (skipped_at IS NULL) AND (failed_at IS NULL));


--
-- Name: staff_mail_limits_sent; Type: INDEX; Schema: phase1_private; Owner: -
--

CREATE INDEX staff_mail_limits_sent ON phase1_private.staff_mail_limits USING btree (sent);


--
-- Name: staff_one_confirmed_address; Type: INDEX; Schema: phase1_private; Owner: -
--

CREATE UNIQUE INDEX staff_one_confirmed_address ON phase1_private.staff_email USING btree (address) WHERE confirmed;


--
-- Name: support_request_log_created_idx; Type: INDEX; Schema: phase1_private; Owner: -
--

CREATE INDEX support_request_log_created_idx ON phase1_private.support_request_log USING btree (created_at);


--
-- Name: support_request_log_identifier_idx; Type: INDEX; Schema: phase1_private; Owner: -
--

CREATE INDEX support_request_log_identifier_idx ON phase1_private.support_request_log USING btree (identifier_hash, created_at DESC);


--
-- Name: verified_recovery_email_hmac_idx; Type: INDEX; Schema: phase1_private; Owner: -
--

CREATE UNIQUE INDEX verified_recovery_email_hmac_idx ON phase1_private.verified_recovery USING btree (email_hmac);


--
-- Name: verified_recovery_email_idx; Type: INDEX; Schema: phase1_private; Owner: -
--

CREATE INDEX verified_recovery_email_idx ON phase1_private.verified_recovery USING btree (email);


--
-- Name: verified_recovery_email_key_idx; Type: INDEX; Schema: phase1_private; Owner: -
--

CREATE INDEX verified_recovery_email_key_idx ON phase1_private.verified_recovery USING btree (email_key);


--
-- Name: vouch_limit_window; Type: INDEX; Schema: phase1_private; Owner: -
--

CREATE INDEX vouch_limit_window ON phase1_private.vouch_limits USING btree (sent);


--
-- Name: account_recovery_normalized_email_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX account_recovery_normalized_email_idx ON public.account_recovery USING btree (lower(btrim(email)));


--
-- Name: chats_dept_unique; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX chats_dept_unique ON public.chats USING btree (lower(btrim(department))) WHERE (group_type = 'department'::text);


--
-- Name: chats_level_cohort_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX chats_level_cohort_idx ON public.chats USING btree (lower(btrim(department)), grad_year) WHERE (group_type = 'level'::text);


--
-- Name: client_errors_created_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX client_errors_created_at_idx ON public.client_errors USING btree (created_at DESC);


--
-- Name: funnel_events_created_at_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX funnel_events_created_at_idx ON public.funnel_events USING btree (created_at DESC);


--
-- Name: funnel_events_dedupe_key_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX funnel_events_dedupe_key_idx ON public.funnel_events USING btree (dedupe_key);


--
-- Name: funnel_events_event_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX funnel_events_event_idx ON public.funnel_events USING btree (event);


--
-- Name: idx_calls_caller_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_calls_caller_id ON public.calls USING btree (caller_id);


--
-- Name: idx_calls_receiver_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_calls_receiver_id ON public.calls USING btree (receiver_id);


--
-- Name: idx_chat_invites_user_pending; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_chat_invites_user_pending ON public.chat_invites USING btree (user_id, status);


--
-- Name: idx_chat_members_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_chat_members_user_id ON public.chat_members USING btree (user_id);


--
-- Name: idx_chats_created_by; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_chats_created_by ON public.chats USING btree (created_by);


--
-- Name: idx_confession_upvotes_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_confession_upvotes_user_id ON public.confession_upvotes USING btree (user_id);


--
-- Name: idx_confessions_author_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_confessions_author_id ON public.confessions USING btree (author_id);


--
-- Name: idx_events_created_by; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_events_created_by ON public.events USING btree (created_by);


--
-- Name: idx_lecturer_radars_chat_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lecturer_radars_chat_id ON public.lecturer_radars USING btree (chat_id);


--
-- Name: idx_lecturer_radars_updated_by; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lecturer_radars_updated_by ON public.lecturer_radars USING btree (updated_by);


--
-- Name: idx_marketplace_listings_seller_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_marketplace_listings_seller_id ON public.marketplace_listings USING btree (seller_id);


--
-- Name: idx_messages_chat_id_created_at_desc; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_messages_chat_id_created_at_desc ON public.messages USING btree (chat_id, created_at DESC);


--
-- Name: idx_messages_reply_to_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_messages_reply_to_id ON public.messages USING btree (reply_to_id);


--
-- Name: idx_messages_sender_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_messages_sender_id ON public.messages USING btree (sender_id);


--
-- Name: idx_polls_chat_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_polls_chat_id ON public.polls USING btree (chat_id);


--
-- Name: idx_polls_created_by; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_polls_created_by ON public.polls USING btree (created_by);


--
-- Name: idx_polls_message_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_polls_message_id ON public.polls USING btree (message_id);


--
-- Name: idx_profiles_assigned_reviewer_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_profiles_assigned_reviewer_id ON public.profiles USING btree (assigned_reviewer_id);


--
-- Name: idx_public_lookups_owner_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_public_lookups_owner_id ON public.public_lookups USING btree (owner_id);


--
-- Name: idx_resources_uploaded_by; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_resources_uploaded_by ON public.resources USING btree (uploaded_by);


--
-- Name: idx_rides_errands_posted_by; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_rides_errands_posted_by ON public.rides_errands USING btree (posted_by);


--
-- Name: idx_statuses_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_statuses_user_id ON public.statuses USING btree (user_id);


--
-- Name: media_assets_owner_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX media_assets_owner_idx ON public.media_assets USING btree (owner, created_at DESC);


--
-- Name: notice_acknowledgements_notice_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX notice_acknowledgements_notice_idx ON public.notice_acknowledgements USING btree (notice_id);


--
-- Name: notifications_pending_push_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX notifications_pending_push_idx ON public.notifications USING btree (created_at) WHERE (pushed_at IS NULL);


--
-- Name: notifications_unread_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX notifications_unread_idx ON public.notifications USING btree (user_id) WHERE (read_at IS NULL);


--
-- Name: notifications_user_created_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX notifications_user_created_idx ON public.notifications USING btree (user_id, created_at DESC);


--
-- Name: push_devices_user_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX push_devices_user_idx ON public.push_devices USING btree (user_id) WHERE enabled;


--
-- Name: role_grants_live_lookup; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX role_grants_live_lookup ON public.role_grants USING btree (user_id, expires_at) WHERE (revoked_at IS NULL);


--
-- Name: role_grants_one_active_per_scope; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX role_grants_one_active_per_scope ON public.role_grants USING btree (user_id, role, scope_tier, COALESCE(lower(btrim(scope_value)), ''::text)) WHERE (revoked_at IS NULL);


--
-- Name: bname; Type: INDEX; Schema: storage; Owner: -
--

CREATE UNIQUE INDEX bname ON storage.buckets USING btree (name);


--
-- Name: bucket_lifecycle_states_due_idx; Type: INDEX; Schema: storage; Owner: -
--

CREATE INDEX bucket_lifecycle_states_due_idx ON storage.bucket_lifecycle_states USING btree (next_run_at, bucket_id) WHERE (next_run_at IS NOT NULL);


--
-- Name: buckets_analytics_unique_name_idx; Type: INDEX; Schema: storage; Owner: -
--

CREATE UNIQUE INDEX buckets_analytics_unique_name_idx ON storage.buckets_analytics USING btree (name) WHERE (deleted_at IS NULL);


--
-- Name: idx_multipart_uploads_list; Type: INDEX; Schema: storage; Owner: -
--

CREATE INDEX idx_multipart_uploads_list ON storage.s3_multipart_uploads USING btree (bucket_id, key, created_at);


--
-- Name: idx_multipart_uploads_parts_upload_part; Type: INDEX; Schema: storage; Owner: -
--

CREATE INDEX idx_multipart_uploads_parts_upload_part ON storage.s3_multipart_uploads_parts USING btree (upload_id, part_number);


--
-- Name: idx_objects_bucket_id_name; Type: INDEX; Schema: storage; Owner: -
--

CREATE INDEX idx_objects_bucket_id_name ON storage.objects USING btree (bucket_id, name COLLATE "C");


--
-- Name: idx_objects_bucket_id_name_lower; Type: INDEX; Schema: storage; Owner: -
--

CREATE INDEX idx_objects_bucket_id_name_lower ON storage.objects USING btree (bucket_id, lower(name) COLLATE "C");


--
-- Name: idx_objects_current_version; Type: INDEX; Schema: storage; Owner: -
--

CREATE UNIQUE INDEX idx_objects_current_version ON storage.objects USING btree (bucket_id, name COLLATE "C") WHERE (archived_at IS NULL);


--
-- Name: idx_objects_delete_markers; Type: INDEX; Schema: storage; Owner: -
--

CREATE INDEX idx_objects_delete_markers ON storage.objects USING btree (bucket_id, name COLLATE "C") WHERE is_delete_marker;


--
-- Name: idx_objects_null_version; Type: INDEX; Schema: storage; Owner: -
--

CREATE UNIQUE INDEX idx_objects_null_version ON storage.objects USING btree (bucket_id, name COLLATE "C") WHERE (NOT is_versioned);


--
-- Name: lifecycle_abandoned_artifacts_attempted_at_idx; Type: INDEX; Schema: storage; Owner: -
--

CREATE INDEX lifecycle_abandoned_artifacts_attempted_at_idx ON storage.lifecycle_abandoned_artifacts USING btree (attempted_at);


--
-- Name: name_prefix_search; Type: INDEX; Schema: storage; Owner: -
--

CREATE INDEX name_prefix_search ON storage.objects USING btree (name text_pattern_ops);


--
-- Name: objects_archived_due_idx; Type: INDEX; Schema: storage; Owner: -
--

CREATE INDEX objects_archived_due_idx ON storage.objects USING btree (bucket_id, archived_at, name COLLATE "C") INCLUDE (id, version, is_delete_marker) WHERE (archived_at IS NOT NULL);


--
-- Name: objects_archived_order_uq; Type: INDEX; Schema: storage; Owner: -
--

CREATE UNIQUE INDEX objects_archived_order_uq ON storage.objects USING btree (bucket_id, name COLLATE "C", archived_at) WHERE (archived_at IS NOT NULL);


--
-- Name: objects_bucket_id_name_version_key; Type: INDEX; Schema: storage; Owner: -
--

CREATE UNIQUE INDEX objects_bucket_id_name_version_key ON storage.objects USING btree (bucket_id, name COLLATE "C", version) NULLS NOT DISTINCT;


--
-- Name: vector_indexes_name_bucket_id_idx; Type: INDEX; Schema: storage; Owner: -
--

CREATE UNIQUE INDEX vector_indexes_name_bucket_id_idx ON storage.vector_indexes USING btree (name, bucket_id);


--
-- Name: users on_auth_user_created; Type: TRIGGER; Schema: auth; Owner: -
--

CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();


--
-- Name: app_owner immutable_owner; Type: TRIGGER; Schema: phase1_private; Owner: -
--

CREATE TRIGGER immutable_owner BEFORE DELETE OR UPDATE OR TRUNCATE ON phase1_private.app_owner FOR EACH STATEMENT EXECUTE FUNCTION phase1_private.immutable_owner();


--
-- Name: proof_cleanup notify_proof_worker; Type: TRIGGER; Schema: phase1_private; Owner: -
--

CREATE TRIGGER notify_proof_worker AFTER INSERT ON phase1_private.proof_cleanup REFERENCING NEW TABLE AS inserted_jobs FOR EACH STATEMENT EXECUTE FUNCTION phase1_private.dispatch_proof_cleanup();

ALTER TABLE phase1_private.proof_cleanup DISABLE TRIGGER notify_proof_worker;


--
-- Name: verified_recovery verified_recovery_hmac; Type: TRIGGER; Schema: phase1_private; Owner: -
--

CREATE TRIGGER verified_recovery_hmac BEFORE INSERT OR UPDATE OF email, email_key ON phase1_private.verified_recovery FOR EACH ROW EXECUTE FUNCTION phase1_private.set_verified_recovery_hmac();


--
-- Name: announcements announcements_audience_guard; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER announcements_audience_guard BEFORE INSERT OR UPDATE ON public.announcements FOR EACH ROW EXECUTE FUNCTION public.guard_announcement_audience();


--
-- Name: announcements announcements_notify_approved; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER announcements_notify_approved AFTER INSERT OR UPDATE OF approval_status ON public.announcements FOR EACH ROW EXECUTE FUNCTION public.notify_approved_notice();


--
-- Name: announcements announcements_prepare; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER announcements_prepare BEFORE INSERT ON public.announcements FOR EACH ROW EXECUTE FUNCTION public.prepare_announcement();


--
-- Name: profiles batch2_rejected_edit; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER batch2_rejected_edit BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION phase1_private.guard_rejected_edit();


--
-- Name: calls calls_guard; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER calls_guard BEFORE UPDATE ON public.calls FOR EACH ROW EXECUTE FUNCTION public.guard_call_update();


--
-- Name: chats chats_add_creator; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER chats_add_creator AFTER INSERT ON public.chats FOR EACH ROW EXECUTE FUNCTION public.add_creator_as_member();


--
-- Name: confessions confessions_guard; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER confessions_guard BEFORE UPDATE ON public.confessions FOR EACH ROW EXECUTE FUNCTION public.guard_confession_update();


--
-- Name: profiles entry_changed; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER entry_changed AFTER UPDATE OF status, id_card_path, department, level ON public.profiles FOR EACH ROW EXECUTE FUNCTION phase1_private.entry_changed();


--
-- Name: profiles entry_dept_changed; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER entry_dept_changed AFTER UPDATE OF department ON public.profiles FOR EACH ROW EXECUTE FUNCTION phase1_private.clear_referral();


--
-- Name: profiles entry_identity_edit; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER entry_identity_edit AFTER UPDATE OF full_name, matric_no, staff_id ON public.profiles FOR EACH ROW WHEN (((new.status = 'pending'::text) AND ((old.full_name IS DISTINCT FROM new.full_name) OR (old.matric_no IS DISTINCT FROM new.matric_no) OR (old.staff_id IS DISTINCT FROM new.staff_id)))) EXECUTE FUNCTION phase1_private.invalidate_identity_confirmation();


--
-- Name: profiles entry_invited; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER entry_invited AFTER INSERT ON public.profiles FOR EACH ROW EXECUTE FUNCTION phase1_private.tag_invited_applicant();


--
-- Name: profiles entry_proof_link; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER entry_proof_link BEFORE UPDATE OF id_card_path ON public.profiles FOR EACH ROW EXECUTE FUNCTION phase1_private.validate_proof_link();


--
-- Name: events events_department_guard; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER events_department_guard BEFORE INSERT OR UPDATE ON public.events FOR EACH ROW EXECUTE FUNCTION public.guard_event_department();


--
-- Name: chats guard_custom_group_creation; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER guard_custom_group_creation BEFORE INSERT ON public.chats FOR EACH ROW EXECUTE FUNCTION public.guard_custom_group_creation();


--
-- Name: chat_members guard_group_capacity; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER guard_group_capacity BEFORE INSERT ON public.chat_members FOR EACH ROW EXECUTE FUNCTION public.guard_group_capacity();


--
-- Name: role_grants guard_role_grant; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER guard_role_grant BEFORE INSERT OR UPDATE ON public.role_grants FOR EACH ROW EXECUTE FUNCTION public.guard_role_grant();


--
-- Name: messages messages_after_insert; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER messages_after_insert AFTER INSERT ON public.messages FOR EACH ROW EXECUTE FUNCTION public.on_message_insert();


--
-- Name: messages messages_guard; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER messages_guard BEFORE UPDATE ON public.messages FOR EACH ROW EXECUTE FUNCTION public.guard_message_update();


--
-- Name: messages messages_notify_members; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER messages_notify_members AFTER INSERT ON public.messages FOR EACH ROW EXECUTE FUNCTION public.notify_chat_message();


--
-- Name: messages messages_prepare; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER messages_prepare BEFORE INSERT ON public.messages FOR EACH ROW EXECUTE FUNCTION public.prepare_message();


--
-- Name: moments moments_guard; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER moments_guard BEFORE INSERT ON public.moments FOR EACH ROW EXECUTE FUNCTION public.guard_moment_insert();


--
-- Name: profiles phase1_invalidate; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER phase1_invalidate AFTER UPDATE OF level, department, id_card_path, status ON public.profiles FOR EACH ROW EXECUTE FUNCTION phase1_private.invalidate_confirmation();


--
-- Name: profiles phase1_suspend; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER phase1_suspend AFTER UPDATE OF status ON public.profiles FOR EACH ROW EXECUTE FUNCTION phase1_private.revoke_suspended_sessions();


--
-- Name: polls polls_guard; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER polls_guard BEFORE UPDATE ON public.polls FOR EACH ROW EXECUTE FUNCTION public.guard_poll_update();


--
-- Name: profiles profiles_clear_id_card_on_approval; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER profiles_clear_id_card_on_approval BEFORE UPDATE OF status ON public.profiles FOR EACH ROW WHEN (((new.status = 'approved'::text) AND (old.status IS DISTINCT FROM 'approved'::text))) EXECUTE FUNCTION public.clear_id_card_on_approval();


--
-- Name: profiles profiles_dept_chat; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER profiles_dept_chat AFTER INSERT OR UPDATE OF status, department, level ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.ensure_dept_chat();


--
-- Name: profiles profiles_guard; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER profiles_guard BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.guard_profile_update();


--
-- Name: profiles profiles_id_card_guard; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER profiles_id_card_guard BEFORE UPDATE OF id_card_path ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.guard_id_card_path();


--
-- Name: profiles profiles_id_card_guard_insert; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER profiles_id_card_guard_insert BEFORE INSERT ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.guard_id_card_path_insert();


--
-- Name: profiles profiles_sync_cohort; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER profiles_sync_cohort BEFORE INSERT OR UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.sync_profile_cohort();


--
-- Name: profiles profiles_touch; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER profiles_touch BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();


--
-- Name: profiles protect_founder_account; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER protect_founder_account BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.protect_founder_account();


--
-- Name: profiles protect_owner; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER protect_owner BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION phase1_private.protect_owner();


--
-- Name: profiles record_proof_audit; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER record_proof_audit AFTER UPDATE OF status ON public.profiles FOR EACH ROW WHEN (((new.status = 'approved'::text) AND (old.status IS DISTINCT FROM 'approved'::text))) EXECUTE FUNCTION phase1_private.record_proof_audit();


--
-- Name: public_lookups reject_phone_auth_lookup; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER reject_phone_auth_lookup BEFORE INSERT OR UPDATE OF lookup_type ON public.public_lookups FOR EACH ROW EXECUTE FUNCTION phase1_private.reject_phone_auth_lookup();


--
-- Name: profiles staff_approval; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER staff_approval BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION phase1_private.guard_staff_approval();


--
-- Name: profiles staff_identity_change; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER staff_identity_change AFTER UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION phase1_private.reset_staff();


--
-- Name: profiles staff_starts_pending; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER staff_starts_pending BEFORE INSERT ON public.profiles FOR EACH ROW EXECUTE FUNCTION phase1_private.staff_starts_pending();


--
-- Name: statuses statuses_guard; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER statuses_guard BEFORE UPDATE ON public.statuses FOR EACH ROW EXECUTE FUNCTION public.guard_status_update();


--
-- Name: support_requests support_requests_rate_limit; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER support_requests_rate_limit BEFORE INSERT ON public.support_requests FOR EACH STATEMENT EXECUTE FUNCTION phase1_private.support_requests_rate_limit();


--
-- Name: TRIGGER support_requests_rate_limit ON support_requests; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON TRIGGER support_requests_rate_limit ON public.support_requests IS 'TEMPORARY - drop when the support-request Edge Function replaces anon insert';


--
-- Name: announcements zz_scoped_approval; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER zz_scoped_approval BEFORE INSERT OR UPDATE ON public.announcements FOR EACH ROW EXECUTE FUNCTION public.apply_scoped_approval();


--
-- Name: resources zz_scoped_approval; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER zz_scoped_approval BEFORE INSERT OR UPDATE ON public.resources FOR EACH ROW EXECUTE FUNCTION public.apply_scoped_approval();


--
-- Name: resources zzz_resources_approval_guard; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER zzz_resources_approval_guard BEFORE INSERT OR UPDATE OF approval_status, scope_tier, target_faculty, target_department, target_level ON public.resources FOR EACH ROW EXECUTE FUNCTION public.guard_resource_approval_transition();


--
-- Name: buckets enforce_bucket_name_length_trigger; Type: TRIGGER; Schema: storage; Owner: -
--

CREATE TRIGGER enforce_bucket_name_length_trigger BEFORE INSERT OR UPDATE OF name ON storage.buckets FOR EACH ROW EXECUTE FUNCTION storage.enforce_bucket_name_length();


--
-- Name: buckets enforce_versioning_status_transition; Type: TRIGGER; Schema: storage; Owner: -
--

CREATE TRIGGER enforce_versioning_status_transition BEFORE UPDATE OF versioning_status ON storage.buckets FOR EACH ROW EXECUTE FUNCTION storage.enforce_versioning_status_transition();


--
-- Name: buckets protect_active_lifecycle_states; Type: TRIGGER; Schema: storage; Owner: -
--

CREATE TRIGGER protect_active_lifecycle_states BEFORE DELETE ON storage.buckets FOR EACH ROW EXECUTE FUNCTION storage.protect_active_lifecycle_states();


--
-- Name: buckets protect_bucket_control_insert; Type: TRIGGER; Schema: storage; Owner: -
--

CREATE TRIGGER protect_bucket_control_insert BEFORE INSERT ON storage.buckets FOR EACH ROW EXECUTE FUNCTION storage.protect_bucket_control_columns('service_role');


--
-- Name: buckets protect_bucket_control_update; Type: TRIGGER; Schema: storage; Owner: -
--

CREATE TRIGGER protect_bucket_control_update BEFORE UPDATE OF lifecycle_configuration, lifecycle_configuration_generation ON storage.buckets FOR EACH ROW EXECUTE FUNCTION storage.protect_bucket_control_columns();


--
-- Name: buckets protect_bucket_control_update_role; Type: TRIGGER; Schema: storage; Owner: -
--

CREATE TRIGGER protect_bucket_control_update_role AFTER UPDATE OF lifecycle_configuration, lifecycle_configuration_generation ON storage.buckets FOR EACH ROW EXECUTE FUNCTION storage.enforce_bucket_lifecycle_service_role('service_role');


--
-- Name: buckets protect_buckets_delete; Type: TRIGGER; Schema: storage; Owner: -
--

CREATE TRIGGER protect_buckets_delete BEFORE DELETE ON storage.buckets FOR EACH STATEMENT EXECUTE FUNCTION storage.protect_delete();


--
-- Name: objects protect_objects_delete; Type: TRIGGER; Schema: storage; Owner: -
--

CREATE TRIGGER protect_objects_delete BEFORE DELETE ON storage.objects FOR EACH STATEMENT EXECUTE FUNCTION storage.protect_delete();


--
-- Name: objects update_objects_updated_at; Type: TRIGGER; Schema: storage; Owner: -
--

CREATE TRIGGER update_objects_updated_at BEFORE UPDATE ON storage.objects FOR EACH ROW EXECUTE FUNCTION storage.update_updated_at_column();


--
-- Name: buckets wake_lifecycle_on_policy_write; Type: TRIGGER; Schema: storage; Owner: -
--

CREATE TRIGGER wake_lifecycle_on_policy_write AFTER INSERT OR UPDATE OF lifecycle_configuration_generation ON storage.buckets FOR EACH ROW EXECUTE FUNCTION storage.wake_lifecycle_state();


--
-- Name: buckets wake_lifecycle_on_versioning_enable; Type: TRIGGER; Schema: storage; Owner: -
--

CREATE TRIGGER wake_lifecycle_on_versioning_enable AFTER UPDATE OF versioning_status ON storage.buckets FOR EACH ROW WHEN ((new.lifecycle_configuration IS NOT NULL)) EXECUTE FUNCTION storage.wake_lifecycle_state();


--
-- Name: identities identities_user_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.identities
    ADD CONSTRAINT identities_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: mfa_amr_claims mfa_amr_claims_session_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.mfa_amr_claims
    ADD CONSTRAINT mfa_amr_claims_session_id_fkey FOREIGN KEY (session_id) REFERENCES auth.sessions(id) ON DELETE CASCADE;


--
-- Name: mfa_challenges mfa_challenges_auth_factor_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.mfa_challenges
    ADD CONSTRAINT mfa_challenges_auth_factor_id_fkey FOREIGN KEY (factor_id) REFERENCES auth.mfa_factors(id) ON DELETE CASCADE;


--
-- Name: mfa_factors mfa_factors_user_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.mfa_factors
    ADD CONSTRAINT mfa_factors_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: mfa_recovery_code_sets mfa_recovery_code_sets_mfa_factor_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.mfa_recovery_code_sets
    ADD CONSTRAINT mfa_recovery_code_sets_mfa_factor_id_fkey FOREIGN KEY (mfa_factor_id) REFERENCES auth.mfa_factors(id) ON DELETE CASCADE;


--
-- Name: mfa_recovery_code_sets mfa_recovery_code_sets_user_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.mfa_recovery_code_sets
    ADD CONSTRAINT mfa_recovery_code_sets_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: mfa_recovery_codes mfa_recovery_codes_mfa_recovery_code_set_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.mfa_recovery_codes
    ADD CONSTRAINT mfa_recovery_codes_mfa_recovery_code_set_id_fkey FOREIGN KEY (mfa_recovery_code_set_id) REFERENCES auth.mfa_recovery_code_sets(id) ON DELETE CASCADE;


--
-- Name: oauth_authorizations oauth_authorizations_client_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.oauth_authorizations
    ADD CONSTRAINT oauth_authorizations_client_id_fkey FOREIGN KEY (client_id) REFERENCES auth.oauth_clients(id) ON DELETE CASCADE;


--
-- Name: oauth_authorizations oauth_authorizations_user_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.oauth_authorizations
    ADD CONSTRAINT oauth_authorizations_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: oauth_consents oauth_consents_client_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.oauth_consents
    ADD CONSTRAINT oauth_consents_client_id_fkey FOREIGN KEY (client_id) REFERENCES auth.oauth_clients(id) ON DELETE CASCADE;


--
-- Name: oauth_consents oauth_consents_user_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.oauth_consents
    ADD CONSTRAINT oauth_consents_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: one_time_tokens one_time_tokens_user_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.one_time_tokens
    ADD CONSTRAINT one_time_tokens_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: refresh_tokens refresh_tokens_session_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.refresh_tokens
    ADD CONSTRAINT refresh_tokens_session_id_fkey FOREIGN KEY (session_id) REFERENCES auth.sessions(id) ON DELETE CASCADE;


--
-- Name: saml_providers saml_providers_sso_provider_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.saml_providers
    ADD CONSTRAINT saml_providers_sso_provider_id_fkey FOREIGN KEY (sso_provider_id) REFERENCES auth.sso_providers(id) ON DELETE CASCADE;


--
-- Name: saml_relay_states saml_relay_states_flow_state_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.saml_relay_states
    ADD CONSTRAINT saml_relay_states_flow_state_id_fkey FOREIGN KEY (flow_state_id) REFERENCES auth.flow_state(id) ON DELETE CASCADE;


--
-- Name: saml_relay_states saml_relay_states_sso_provider_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.saml_relay_states
    ADD CONSTRAINT saml_relay_states_sso_provider_id_fkey FOREIGN KEY (sso_provider_id) REFERENCES auth.sso_providers(id) ON DELETE CASCADE;


--
-- Name: scim_tokens scim_tokens_sso_provider_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.scim_tokens
    ADD CONSTRAINT scim_tokens_sso_provider_id_fkey FOREIGN KEY (sso_provider_id) REFERENCES auth.sso_providers(id) ON DELETE CASCADE;


--
-- Name: scim_users scim_users_sso_provider_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.scim_users
    ADD CONSTRAINT scim_users_sso_provider_id_fkey FOREIGN KEY (sso_provider_id) REFERENCES auth.sso_providers(id) ON DELETE CASCADE;


--
-- Name: scim_users scim_users_user_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.scim_users
    ADD CONSTRAINT scim_users_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE SET NULL;


--
-- Name: sessions sessions_oauth_client_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.sessions
    ADD CONSTRAINT sessions_oauth_client_id_fkey FOREIGN KEY (oauth_client_id) REFERENCES auth.oauth_clients(id) ON DELETE CASCADE;


--
-- Name: sessions sessions_user_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.sessions
    ADD CONSTRAINT sessions_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: sso_domains sso_domains_sso_provider_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.sso_domains
    ADD CONSTRAINT sso_domains_sso_provider_id_fkey FOREIGN KEY (sso_provider_id) REFERENCES auth.sso_providers(id) ON DELETE CASCADE;


--
-- Name: webauthn_challenges webauthn_challenges_user_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.webauthn_challenges
    ADD CONSTRAINT webauthn_challenges_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: webauthn_credentials webauthn_credentials_user_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: -
--

ALTER TABLE ONLY auth.webauthn_credentials
    ADD CONSTRAINT webauthn_credentials_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: app_owner app_owner_account_fkey; Type: FK CONSTRAINT; Schema: phase1_private; Owner: -
--

ALTER TABLE ONLY phase1_private.app_owner
    ADD CONSTRAINT app_owner_account_fkey FOREIGN KEY (account) REFERENCES public.profiles(id) ON DELETE RESTRICT;


--
-- Name: app_owner app_owner_account_fkey1; Type: FK CONSTRAINT; Schema: phase1_private; Owner: -
--

ALTER TABLE ONLY phase1_private.app_owner
    ADD CONSTRAINT app_owner_account_fkey1 FOREIGN KEY (account) REFERENCES auth.users(id) ON DELETE RESTRICT;


--
-- Name: cohorts cohorts_user_id_fkey; Type: FK CONSTRAINT; Schema: phase1_private; Owner: -
--

ALTER TABLE ONLY phase1_private.cohorts
    ADD CONSTRAINT cohorts_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;


--
-- Name: confession_comment_reports confession_comment_reports_comment_id_fkey; Type: FK CONSTRAINT; Schema: phase1_private; Owner: -
--

ALTER TABLE ONLY phase1_private.confession_comment_reports
    ADD CONSTRAINT confession_comment_reports_comment_id_fkey FOREIGN KEY (comment_id) REFERENCES phase1_private.confession_comments(id) ON DELETE CASCADE;


--
-- Name: confession_comments confession_comments_parent_id_fkey; Type: FK CONSTRAINT; Schema: phase1_private; Owner: -
--

ALTER TABLE ONLY phase1_private.confession_comments
    ADD CONSTRAINT confession_comments_parent_id_fkey FOREIGN KEY (parent_id) REFERENCES phase1_private.confession_comments(id) ON DELETE CASCADE;


--
-- Name: confession_comments confession_comments_post_id_fkey; Type: FK CONSTRAINT; Schema: phase1_private; Owner: -
--

ALTER TABLE ONLY phase1_private.confession_comments
    ADD CONSTRAINT confession_comments_post_id_fkey FOREIGN KEY (post_id) REFERENCES public.confessions(id) ON DELETE CASCADE;


--
-- Name: confession_reports confession_reports_post_id_fkey; Type: FK CONSTRAINT; Schema: phase1_private; Owner: -
--

ALTER TABLE ONLY phase1_private.confession_reports
    ADD CONSTRAINT confession_reports_post_id_fkey FOREIGN KEY (post_id) REFERENCES public.confessions(id) ON DELETE CASCADE;


--
-- Name: entry_referrals entry_referrals_applicant_fkey; Type: FK CONSTRAINT; Schema: phase1_private; Owner: -
--

ALTER TABLE ONLY phase1_private.entry_referrals
    ADD CONSTRAINT entry_referrals_applicant_fkey FOREIGN KEY (applicant) REFERENCES public.profiles(id) ON DELETE CASCADE;


--
-- Name: entry_referrals entry_referrals_rep_fkey; Type: FK CONSTRAINT; Schema: phase1_private; Owner: -
--

ALTER TABLE ONLY phase1_private.entry_referrals
    ADD CONSTRAINT entry_referrals_rep_fkey FOREIGN KEY (rep) REFERENCES public.profiles(id) ON DELETE CASCADE;


--
-- Name: pre_suspension pre_suspension_user_id_fkey; Type: FK CONSTRAINT; Schema: phase1_private; Owner: -
--

ALTER TABLE ONLY phase1_private.pre_suspension
    ADD CONSTRAINT pre_suspension_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;


--
-- Name: proof_audit proof_audit_profile_id_fkey; Type: FK CONSTRAINT; Schema: phase1_private; Owner: -
--

ALTER TABLE ONLY phase1_private.proof_audit
    ADD CONSTRAINT proof_audit_profile_id_fkey FOREIGN KEY (profile_id) REFERENCES public.profiles(id) ON DELETE SET NULL;


--
-- Name: recovery_challenges recovery_challenges_user_id_fkey; Type: FK CONSTRAINT; Schema: phase1_private; Owner: -
--

ALTER TABLE ONLY phase1_private.recovery_challenges
    ADD CONSTRAINT recovery_challenges_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: recovery_mail_limits recovery_mail_limits_user_id_fkey; Type: FK CONSTRAINT; Schema: phase1_private; Owner: -
--

ALTER TABLE ONLY phase1_private.recovery_mail_limits
    ADD CONSTRAINT recovery_mail_limits_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: rep_invites rep_invites_rep_fkey; Type: FK CONSTRAINT; Schema: phase1_private; Owner: -
--

ALTER TABLE ONLY phase1_private.rep_invites
    ADD CONSTRAINT rep_invites_rep_fkey FOREIGN KEY (rep) REFERENCES public.profiles(id) ON DELETE CASCADE;


--
-- Name: review_decision_email_outbox review_decision_email_outbox_user_id_fkey; Type: FK CONSTRAINT; Schema: phase1_private; Owner: -
--

ALTER TABLE ONLY phase1_private.review_decision_email_outbox
    ADD CONSTRAINT review_decision_email_outbox_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;


--
-- Name: signup_consent signup_consent_user_id_fkey; Type: FK CONSTRAINT; Schema: phase1_private; Owner: -
--

ALTER TABLE ONLY phase1_private.signup_consent
    ADD CONSTRAINT signup_consent_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: staff_email staff_email_account_fkey; Type: FK CONSTRAINT; Schema: phase1_private; Owner: -
--

ALTER TABLE ONLY phase1_private.staff_email
    ADD CONSTRAINT staff_email_account_fkey FOREIGN KEY (account) REFERENCES public.profiles(id) ON DELETE CASCADE;


--
-- Name: staff_mail_limits staff_mail_limits_account_fkey; Type: FK CONSTRAINT; Schema: phase1_private; Owner: -
--

ALTER TABLE ONLY phase1_private.staff_mail_limits
    ADD CONSTRAINT staff_mail_limits_account_fkey FOREIGN KEY (account) REFERENCES public.profiles(id) ON DELETE CASCADE;


--
-- Name: staff_verified staff_verified_account_fkey; Type: FK CONSTRAINT; Schema: phase1_private; Owner: -
--

ALTER TABLE ONLY phase1_private.staff_verified
    ADD CONSTRAINT staff_verified_account_fkey FOREIGN KEY (account) REFERENCES public.profiles(id) ON DELETE CASCADE;


--
-- Name: staff_vouches staff_vouches_applicant_fkey; Type: FK CONSTRAINT; Schema: phase1_private; Owner: -
--

ALTER TABLE ONLY phase1_private.staff_vouches
    ADD CONSTRAINT staff_vouches_applicant_fkey FOREIGN KEY (applicant) REFERENCES public.profiles(id) ON DELETE CASCADE;


--
-- Name: staff_vouches staff_vouches_witness_fkey; Type: FK CONSTRAINT; Schema: phase1_private; Owner: -
--

ALTER TABLE ONLY phase1_private.staff_vouches
    ADD CONSTRAINT staff_vouches_witness_fkey FOREIGN KEY (witness) REFERENCES public.profiles(id) ON DELETE CASCADE;


--
-- Name: verified_recovery verified_recovery_challenge_id_fkey; Type: FK CONSTRAINT; Schema: phase1_private; Owner: -
--

ALTER TABLE ONLY phase1_private.verified_recovery
    ADD CONSTRAINT verified_recovery_challenge_id_fkey FOREIGN KEY (challenge_id) REFERENCES phase1_private.recovery_challenges(id) ON DELETE SET NULL;


--
-- Name: verified_recovery verified_recovery_user_id_fkey; Type: FK CONSTRAINT; Schema: phase1_private; Owner: -
--

ALTER TABLE ONLY phase1_private.verified_recovery
    ADD CONSTRAINT verified_recovery_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: account_recovery account_recovery_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.account_recovery
    ADD CONSTRAINT account_recovery_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: calls calls_caller_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.calls
    ADD CONSTRAINT calls_caller_id_fkey FOREIGN KEY (caller_id) REFERENCES public.profiles(id) ON DELETE CASCADE;


--
-- Name: calls calls_receiver_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.calls
    ADD CONSTRAINT calls_receiver_id_fkey FOREIGN KEY (receiver_id) REFERENCES public.profiles(id) ON DELETE CASCADE;


--
-- Name: chat_invites chat_invites_chat_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chat_invites
    ADD CONSTRAINT chat_invites_chat_id_fkey FOREIGN KEY (chat_id) REFERENCES public.chats(id) ON DELETE CASCADE;


--
-- Name: chat_invites chat_invites_invited_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chat_invites
    ADD CONSTRAINT chat_invites_invited_by_fkey FOREIGN KEY (invited_by) REFERENCES public.profiles(id) ON DELETE SET NULL;


--
-- Name: chat_invites chat_invites_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chat_invites
    ADD CONSTRAINT chat_invites_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;


--
-- Name: chat_members chat_members_chat_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chat_members
    ADD CONSTRAINT chat_members_chat_id_fkey FOREIGN KEY (chat_id) REFERENCES public.chats(id) ON DELETE CASCADE;


--
-- Name: chat_members chat_members_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chat_members
    ADD CONSTRAINT chat_members_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;


--
-- Name: chats chats_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.chats
    ADD CONSTRAINT chats_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.profiles(id);


--
-- Name: confession_upvotes confession_upvotes_confession_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.confession_upvotes
    ADD CONSTRAINT confession_upvotes_confession_id_fkey FOREIGN KEY (confession_id) REFERENCES public.confessions(id) ON DELETE CASCADE;


--
-- Name: confession_upvotes confession_upvotes_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.confession_upvotes
    ADD CONSTRAINT confession_upvotes_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;


--
-- Name: confessions confessions_author_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.confessions
    ADD CONSTRAINT confessions_author_id_fkey FOREIGN KEY (author_id) REFERENCES public.profiles(id) ON DELETE SET NULL;


--
-- Name: entry_changes entry_changes_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.entry_changes
    ADD CONSTRAINT entry_changes_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;


--
-- Name: events events_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.events
    ADD CONSTRAINT events_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.profiles(id) ON DELETE SET NULL;


--
-- Name: gpa_states gpa_states_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.gpa_states
    ADD CONSTRAINT gpa_states_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;


--
-- Name: lecturer_radars lecturer_radars_chat_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lecturer_radars
    ADD CONSTRAINT lecturer_radars_chat_id_fkey FOREIGN KEY (chat_id) REFERENCES public.chats(id) ON DELETE CASCADE;


--
-- Name: lecturer_radars lecturer_radars_updated_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lecturer_radars
    ADD CONSTRAINT lecturer_radars_updated_by_fkey FOREIGN KEY (updated_by) REFERENCES public.profiles(id);


--
-- Name: marketplace_listings marketplace_listings_seller_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.marketplace_listings
    ADD CONSTRAINT marketplace_listings_seller_id_fkey FOREIGN KEY (seller_id) REFERENCES public.profiles(id) ON DELETE CASCADE;


--
-- Name: media_assets media_assets_owner_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.media_assets
    ADD CONSTRAINT media_assets_owner_fkey FOREIGN KEY (owner) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: messages messages_chat_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.messages
    ADD CONSTRAINT messages_chat_id_fkey FOREIGN KEY (chat_id) REFERENCES public.chats(id) ON DELETE CASCADE;


--
-- Name: messages messages_reply_to_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.messages
    ADD CONSTRAINT messages_reply_to_id_fkey FOREIGN KEY (reply_to_id) REFERENCES public.messages(id) ON DELETE SET NULL;


--
-- Name: messages messages_sender_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.messages
    ADD CONSTRAINT messages_sender_id_fkey FOREIGN KEY (sender_id) REFERENCES public.profiles(id) ON DELETE CASCADE;


--
-- Name: notice_acknowledgements notice_acknowledgements_notice_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notice_acknowledgements
    ADD CONSTRAINT notice_acknowledgements_notice_id_fkey FOREIGN KEY (notice_id) REFERENCES public.announcements(id) ON DELETE CASCADE;


--
-- Name: notice_acknowledgements notice_acknowledgements_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notice_acknowledgements
    ADD CONSTRAINT notice_acknowledgements_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: notification_preferences notification_preferences_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notification_preferences
    ADD CONSTRAINT notification_preferences_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: notifications notifications_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: polls polls_chat_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.polls
    ADD CONSTRAINT polls_chat_id_fkey FOREIGN KEY (chat_id) REFERENCES public.chats(id) ON DELETE CASCADE;


--
-- Name: polls polls_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.polls
    ADD CONSTRAINT polls_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.profiles(id);


--
-- Name: polls polls_message_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.polls
    ADD CONSTRAINT polls_message_id_fkey FOREIGN KEY (message_id) REFERENCES public.messages(id) ON DELETE CASCADE;


--
-- Name: profiles profiles_assigned_reviewer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.profiles
    ADD CONSTRAINT profiles_assigned_reviewer_id_fkey FOREIGN KEY (assigned_reviewer_id) REFERENCES auth.users(id);


--
-- Name: profiles profiles_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.profiles
    ADD CONSTRAINT profiles_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: public_lookups public_lookups_owner_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.public_lookups
    ADD CONSTRAINT public_lookups_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: push_devices push_devices_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.push_devices
    ADD CONSTRAINT push_devices_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: resources resources_uploaded_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.resources
    ADD CONSTRAINT resources_uploaded_by_fkey FOREIGN KEY (uploaded_by) REFERENCES public.profiles(id) ON DELETE SET NULL;


--
-- Name: rides_errands rides_errands_posted_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.rides_errands
    ADD CONSTRAINT rides_errands_posted_by_fkey FOREIGN KEY (posted_by) REFERENCES public.profiles(id) ON DELETE CASCADE;


--
-- Name: role_capabilities role_capabilities_capability_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.role_capabilities
    ADD CONSTRAINT role_capabilities_capability_fkey FOREIGN KEY (capability) REFERENCES public.capabilities(id) ON DELETE CASCADE;


--
-- Name: role_capabilities role_capabilities_role_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.role_capabilities
    ADD CONSTRAINT role_capabilities_role_fkey FOREIGN KEY (role) REFERENCES public.capability_roles(role) ON DELETE CASCADE;


--
-- Name: role_grants role_grants_granted_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.role_grants
    ADD CONSTRAINT role_grants_granted_by_fkey FOREIGN KEY (granted_by) REFERENCES public.profiles(id) ON DELETE SET NULL;


--
-- Name: role_grants role_grants_revoked_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.role_grants
    ADD CONSTRAINT role_grants_revoked_by_fkey FOREIGN KEY (revoked_by) REFERENCES public.profiles(id) ON DELETE SET NULL;


--
-- Name: role_grants role_grants_role_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.role_grants
    ADD CONSTRAINT role_grants_role_fkey FOREIGN KEY (role) REFERENCES public.capability_roles(role);


--
-- Name: role_grants role_grants_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.role_grants
    ADD CONSTRAINT role_grants_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;


--
-- Name: statuses statuses_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.statuses
    ADD CONSTRAINT statuses_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;


--
-- Name: bucket_lifecycle_states bucket_lifecycle_states_bucket_id_fkey; Type: FK CONSTRAINT; Schema: storage; Owner: -
--

ALTER TABLE ONLY storage.bucket_lifecycle_states
    ADD CONSTRAINT bucket_lifecycle_states_bucket_id_fkey FOREIGN KEY (bucket_id) REFERENCES storage.buckets(id) ON DELETE CASCADE;


--
-- Name: objects objects_bucketId_fkey; Type: FK CONSTRAINT; Schema: storage; Owner: -
--

ALTER TABLE ONLY storage.objects
    ADD CONSTRAINT "objects_bucketId_fkey" FOREIGN KEY (bucket_id) REFERENCES storage.buckets(id);


--
-- Name: s3_multipart_uploads s3_multipart_uploads_bucket_id_fkey; Type: FK CONSTRAINT; Schema: storage; Owner: -
--

ALTER TABLE ONLY storage.s3_multipart_uploads
    ADD CONSTRAINT s3_multipart_uploads_bucket_id_fkey FOREIGN KEY (bucket_id) REFERENCES storage.buckets(id);


--
-- Name: s3_multipart_uploads_parts s3_multipart_uploads_parts_bucket_id_fkey; Type: FK CONSTRAINT; Schema: storage; Owner: -
--

ALTER TABLE ONLY storage.s3_multipart_uploads_parts
    ADD CONSTRAINT s3_multipart_uploads_parts_bucket_id_fkey FOREIGN KEY (bucket_id) REFERENCES storage.buckets(id);


--
-- Name: s3_multipart_uploads_parts s3_multipart_uploads_parts_upload_id_fkey; Type: FK CONSTRAINT; Schema: storage; Owner: -
--

ALTER TABLE ONLY storage.s3_multipart_uploads_parts
    ADD CONSTRAINT s3_multipart_uploads_parts_upload_id_fkey FOREIGN KEY (upload_id) REFERENCES storage.s3_multipart_uploads(id) ON DELETE CASCADE;


--
-- Name: vector_indexes vector_indexes_bucket_id_fkey; Type: FK CONSTRAINT; Schema: storage; Owner: -
--

ALTER TABLE ONLY storage.vector_indexes
    ADD CONSTRAINT vector_indexes_bucket_id_fkey FOREIGN KEY (bucket_id) REFERENCES storage.buckets_vectors(id);


--
-- Name: audit_log_entries; Type: ROW SECURITY; Schema: auth; Owner: -
--

ALTER TABLE auth.audit_log_entries ENABLE ROW LEVEL SECURITY;

--
-- Name: flow_state; Type: ROW SECURITY; Schema: auth; Owner: -
--

ALTER TABLE auth.flow_state ENABLE ROW LEVEL SECURITY;

--
-- Name: identities; Type: ROW SECURITY; Schema: auth; Owner: -
--

ALTER TABLE auth.identities ENABLE ROW LEVEL SECURITY;

--
-- Name: instances; Type: ROW SECURITY; Schema: auth; Owner: -
--

ALTER TABLE auth.instances ENABLE ROW LEVEL SECURITY;

--
-- Name: mfa_amr_claims; Type: ROW SECURITY; Schema: auth; Owner: -
--

ALTER TABLE auth.mfa_amr_claims ENABLE ROW LEVEL SECURITY;

--
-- Name: mfa_challenges; Type: ROW SECURITY; Schema: auth; Owner: -
--

ALTER TABLE auth.mfa_challenges ENABLE ROW LEVEL SECURITY;

--
-- Name: mfa_factors; Type: ROW SECURITY; Schema: auth; Owner: -
--

ALTER TABLE auth.mfa_factors ENABLE ROW LEVEL SECURITY;

--
-- Name: one_time_tokens; Type: ROW SECURITY; Schema: auth; Owner: -
--

ALTER TABLE auth.one_time_tokens ENABLE ROW LEVEL SECURITY;

--
-- Name: refresh_tokens; Type: ROW SECURITY; Schema: auth; Owner: -
--

ALTER TABLE auth.refresh_tokens ENABLE ROW LEVEL SECURITY;

--
-- Name: saml_providers; Type: ROW SECURITY; Schema: auth; Owner: -
--

ALTER TABLE auth.saml_providers ENABLE ROW LEVEL SECURITY;

--
-- Name: saml_relay_states; Type: ROW SECURITY; Schema: auth; Owner: -
--

ALTER TABLE auth.saml_relay_states ENABLE ROW LEVEL SECURITY;

--
-- Name: schema_migrations; Type: ROW SECURITY; Schema: auth; Owner: -
--

ALTER TABLE auth.schema_migrations ENABLE ROW LEVEL SECURITY;

--
-- Name: sessions; Type: ROW SECURITY; Schema: auth; Owner: -
--

ALTER TABLE auth.sessions ENABLE ROW LEVEL SECURITY;

--
-- Name: sso_domains; Type: ROW SECURITY; Schema: auth; Owner: -
--

ALTER TABLE auth.sso_domains ENABLE ROW LEVEL SECURITY;

--
-- Name: sso_providers; Type: ROW SECURITY; Schema: auth; Owner: -
--

ALTER TABLE auth.sso_providers ENABLE ROW LEVEL SECURITY;

--
-- Name: users; Type: ROW SECURITY; Schema: auth; Owner: -
--

ALTER TABLE auth.users ENABLE ROW LEVEL SECURITY;

--
-- Name: rate_limit_config; Type: ROW SECURITY; Schema: phase1_private; Owner: -
--

ALTER TABLE phase1_private.rate_limit_config ENABLE ROW LEVEL SECURITY;

--
-- Name: rate_limit_secret; Type: ROW SECURITY; Schema: phase1_private; Owner: -
--

ALTER TABLE phase1_private.rate_limit_secret ENABLE ROW LEVEL SECURITY;

--
-- Name: rate_limits; Type: ROW SECURITY; Schema: phase1_private; Owner: -
--

ALTER TABLE phase1_private.rate_limits ENABLE ROW LEVEL SECURITY;

--
-- Name: recovery_challenges; Type: ROW SECURITY; Schema: phase1_private; Owner: -
--

ALTER TABLE phase1_private.recovery_challenges ENABLE ROW LEVEL SECURITY;

--
-- Name: recovery_email_lookup_secret; Type: ROW SECURITY; Schema: phase1_private; Owner: -
--

ALTER TABLE phase1_private.recovery_email_lookup_secret ENABLE ROW LEVEL SECURITY;

--
-- Name: recovery_mail_limits; Type: ROW SECURITY; Schema: phase1_private; Owner: -
--

ALTER TABLE phase1_private.recovery_mail_limits ENABLE ROW LEVEL SECURITY;

--
-- Name: review_decision_email_outbox; Type: ROW SECURITY; Schema: phase1_private; Owner: -
--

ALTER TABLE phase1_private.review_decision_email_outbox ENABLE ROW LEVEL SECURITY;

--
-- Name: signup_consent; Type: ROW SECURITY; Schema: phase1_private; Owner: -
--

ALTER TABLE phase1_private.signup_consent ENABLE ROW LEVEL SECURITY;

--
-- Name: support_request_log; Type: ROW SECURITY; Schema: phase1_private; Owner: -
--

ALTER TABLE phase1_private.support_request_log ENABLE ROW LEVEL SECURITY;

--
-- Name: verified_recovery; Type: ROW SECURITY; Schema: phase1_private; Owner: -
--

ALTER TABLE phase1_private.verified_recovery ENABLE ROW LEVEL SECURITY;

--
-- Name: message_reports Admins can delete reports; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can delete reports" ON public.message_reports FOR DELETE TO authenticated USING (public.is_admin());


--
-- Name: message_reports Admins can read reports; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can read reports" ON public.message_reports FOR SELECT TO authenticated USING (public.is_admin());


--
-- Name: message_reports Admins can update reports; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins can update reports" ON public.message_reports FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());


--
-- Name: app_settings Admins delete app settings; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins delete app settings" ON public.app_settings FOR DELETE TO authenticated USING (public.is_admin());


--
-- Name: departments Admins delete departments; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins delete departments" ON public.departments FOR DELETE TO authenticated USING (public.is_admin());


--
-- Name: app_settings Admins insert app settings; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins insert app settings" ON public.app_settings FOR INSERT TO authenticated WITH CHECK (public.is_admin());


--
-- Name: departments Admins insert departments; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins insert departments" ON public.departments FOR INSERT TO authenticated WITH CHECK (public.is_admin());


--
-- Name: announcements Admins or authors can delete announcements; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins or authors can delete announcements" ON public.announcements FOR DELETE TO authenticated USING ((public.is_admin() OR (author_id = ( SELECT auth.uid() AS uid))));


--
-- Name: app_settings Admins update app settings; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins update app settings" ON public.app_settings FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());


--
-- Name: departments Admins update departments; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Admins update departments" ON public.departments FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());


--
-- Name: message_reports Approved users can file reports; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Approved users can file reports" ON public.message_reports FOR INSERT TO authenticated WITH CHECK ((public.is_approved() AND (reporter_id = ( SELECT auth.uid() AS uid))));


--
-- Name: departments Approved users can view departments; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Approved users can view departments" ON public.departments FOR SELECT TO authenticated USING ((public.is_approved() OR public.is_admin()));


--
-- Name: announcements Authorized roles can submit announcements; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Authorized roles can submit announcements" ON public.announcements FOR INSERT TO authenticated WITH CHECK ((public.can_submit_notice() AND (author_id = ( SELECT auth.uid() AS uid))));


--
-- Name: capabilities Capability catalog is readable; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Capability catalog is readable" ON public.capabilities FOR SELECT TO authenticated USING (true);


--
-- Name: capability_roles Capability roles are readable; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Capability roles are readable" ON public.capability_roles FOR SELECT TO authenticated USING (true);


--
-- Name: app_settings Everyone can read app settings; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Everyone can read app settings" ON public.app_settings FOR SELECT TO authenticated, anon USING (true);


--
-- Name: announcements Read approved notices, own requests or review queue; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Read approved notices, own requests or review queue" ON public.announcements FOR SELECT TO authenticated USING ((public.is_approved() AND ((approval_status = 'approved'::text) OR (author_id = auth.uid()) OR ((approval_status = 'pending'::text) AND public.can_review_scoped_item(scope_tier, target_faculty, target_department, target_level)))));


--
-- Name: role_grants Read own grants or all grants as a granter; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Read own grants or all grants as a granter" ON public.role_grants FOR SELECT TO authenticated USING (((user_id = ( SELECT auth.uid() AS uid)) OR public.has_capability('users.assign_role'::text) OR public.has_capability('roles.view'::text)));


--
-- Name: notice_acknowledgements Read own notice acknowledgements; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Read own notice acknowledgements" ON public.notice_acknowledgements FOR SELECT TO authenticated USING ((user_id = ( SELECT auth.uid() AS uid)));


--
-- Name: notification_preferences Read own notification preferences; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Read own notification preferences" ON public.notification_preferences FOR SELECT TO authenticated USING ((user_id = ( SELECT auth.uid() AS uid)));


--
-- Name: notifications Read own notifications; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Read own notifications" ON public.notifications FOR SELECT TO authenticated USING ((user_id = ( SELECT auth.uid() AS uid)));


--
-- Name: notice_acknowledgements Reviewers can read notice acknowledgements; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Reviewers can read notice acknowledgements" ON public.notice_acknowledgements FOR SELECT TO authenticated USING ((EXISTS ( SELECT 1
   FROM public.announcements a
  WHERE ((a.id = notice_acknowledgements.notice_id) AND public.can_review_scoped_item(a.scope_tier, a.target_faculty, a.target_department, a.target_level)))));


--
-- Name: role_capabilities Role capabilities are readable; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Role capabilities are readable" ON public.role_capabilities FOR SELECT TO authenticated USING (true);


--
-- Name: notifications Update own notifications; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Update own notifications" ON public.notifications FOR UPDATE TO authenticated USING ((user_id = ( SELECT auth.uid() AS uid))) WITH CHECK ((user_id = ( SELECT auth.uid() AS uid)));


--
-- Name: account_recovery Users read own recovery email; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users read own recovery email" ON public.account_recovery FOR SELECT TO authenticated USING ((user_id = ( SELECT auth.uid() AS uid)));


--
-- Name: account_recovery; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.account_recovery ENABLE ROW LEVEL SECURITY;

--
-- Name: announcements; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;

--
-- Name: app_settings; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

--
-- Name: calls; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.calls ENABLE ROW LEVEL SECURITY;

--
-- Name: calls calls delete; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "calls delete" ON public.calls FOR DELETE TO authenticated USING (((caller_id = ( SELECT auth.uid() AS uid)) OR (receiver_id = ( SELECT auth.uid() AS uid))));


--
-- Name: calls calls read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "calls read" ON public.calls FOR SELECT TO authenticated USING (((caller_id = ( SELECT auth.uid() AS uid)) OR (receiver_id = ( SELECT auth.uid() AS uid))));


--
-- Name: calls calls start; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "calls start" ON public.calls FOR INSERT TO authenticated WITH CHECK (((caller_id = ( SELECT auth.uid() AS uid)) AND (receiver_id <> ( SELECT auth.uid() AS uid)) AND public.is_approved() AND (NOT public.is_blocked_between(caller_id, receiver_id))));


--
-- Name: calls calls update; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "calls update" ON public.calls FOR UPDATE TO authenticated USING (((caller_id = ( SELECT auth.uid() AS uid)) OR (receiver_id = ( SELECT auth.uid() AS uid)))) WITH CHECK (((caller_id = ( SELECT auth.uid() AS uid)) OR (receiver_id = ( SELECT auth.uid() AS uid))));


--
-- Name: capabilities; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.capabilities ENABLE ROW LEVEL SECURITY;

--
-- Name: capability_roles; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.capability_roles ENABLE ROW LEVEL SECURITY;

--
-- Name: chat_invites; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.chat_invites ENABLE ROW LEVEL SECURITY;

--
-- Name: chat_members; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.chat_members ENABLE ROW LEVEL SECURITY;

--
-- Name: chats; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.chats ENABLE ROW LEVEL SECURITY;

--
-- Name: chats chats create groups; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "chats create groups" ON public.chats FOR INSERT TO authenticated WITH CHECK ((public.is_approved() AND is_group AND (created_by = ( SELECT auth.uid() AS uid)) AND ((group_type = 'custom'::text) OR public.is_privileged())));


--
-- Name: chats chats delete; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "chats delete" ON public.chats FOR DELETE TO authenticated USING (((created_by = ( SELECT auth.uid() AS uid)) OR public.is_admin()));


--
-- Name: chats chats read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "chats read" ON public.chats FOR SELECT TO authenticated USING ((public.can_access_chat(id) OR (created_by = ( SELECT auth.uid() AS uid))));


--
-- Name: chats chats update; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "chats update" ON public.chats FOR UPDATE TO authenticated USING (((created_by = ( SELECT auth.uid() AS uid)) OR public.is_admin() OR (public.is_privileged() AND public.can_access_chat(id)))) WITH CHECK (((created_by = ( SELECT auth.uid() AS uid)) OR public.is_admin() OR (public.is_privileged() AND public.can_access_chat(id))));


--
-- Name: client_errors; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.client_errors ENABLE ROW LEVEL SECURITY;

--
-- Name: confession_upvotes; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.confession_upvotes ENABLE ROW LEVEL SECURITY;

--
-- Name: confessions; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.confessions ENABLE ROW LEVEL SECURITY;

--
-- Name: confessions confessions delete; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "confessions delete" ON public.confessions FOR DELETE TO authenticated USING ((public.is_approved() AND ((author_id = ( SELECT auth.uid() AS uid)) OR public.is_admin() OR public.is_founder())));


--
-- Name: confessions confessions post; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "confessions post" ON public.confessions FOR INSERT TO authenticated WITH CHECK ((public.is_approved() AND (author_id = ( SELECT auth.uid() AS uid)) AND (status = ANY (ARRAY['approved'::text, 'pending'::text]))));


--
-- Name: confessions confessions read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "confessions read" ON public.confessions FOR SELECT TO authenticated USING ((public.is_approved() AND (((status = 'approved'::text) AND (expires_at > now())) OR public.is_admin() OR (author_id = ( SELECT auth.uid() AS uid)))));


--
-- Name: confessions confessions update; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "confessions update" ON public.confessions FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());


--
-- Name: profiles current_session_profile; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY current_session_profile ON public.profiles AS RESTRICTIVE TO authenticated USING (public.active_app_session()) WITH CHECK (public.active_app_session());


--
-- Name: departments; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;

--
-- Name: announcements elevated_management; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY elevated_management ON public.announcements TO authenticated USING (( SELECT public.elevated_workspace_access() AS elevated_workspace_access)) WITH CHECK (( SELECT public.elevated_workspace_access() AS elevated_workspace_access));


--
-- Name: calls elevated_management; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY elevated_management ON public.calls TO authenticated USING (( SELECT public.elevated_workspace_access() AS elevated_workspace_access)) WITH CHECK (( SELECT public.elevated_workspace_access() AS elevated_workspace_access));


--
-- Name: chat_members elevated_management; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY elevated_management ON public.chat_members TO authenticated USING (( SELECT public.elevated_workspace_access() AS elevated_workspace_access)) WITH CHECK (( SELECT public.elevated_workspace_access() AS elevated_workspace_access));


--
-- Name: chats elevated_management; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY elevated_management ON public.chats TO authenticated USING (( SELECT public.elevated_workspace_access() AS elevated_workspace_access)) WITH CHECK (( SELECT public.elevated_workspace_access() AS elevated_workspace_access));


--
-- Name: confession_upvotes elevated_management; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY elevated_management ON public.confession_upvotes TO authenticated USING (( SELECT public.elevated_workspace_access() AS elevated_workspace_access)) WITH CHECK (( SELECT public.elevated_workspace_access() AS elevated_workspace_access));


--
-- Name: confessions elevated_management; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY elevated_management ON public.confessions TO authenticated USING (( SELECT public.elevated_workspace_access() AS elevated_workspace_access)) WITH CHECK (( SELECT public.elevated_workspace_access() AS elevated_workspace_access));


--
-- Name: events elevated_management; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY elevated_management ON public.events TO authenticated USING (( SELECT public.elevated_workspace_access() AS elevated_workspace_access)) WITH CHECK (( SELECT public.elevated_workspace_access() AS elevated_workspace_access));


--
-- Name: lecturer_radars elevated_management; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY elevated_management ON public.lecturer_radars TO authenticated USING (( SELECT public.elevated_workspace_access() AS elevated_workspace_access)) WITH CHECK (( SELECT public.elevated_workspace_access() AS elevated_workspace_access));


--
-- Name: marketplace_listings elevated_management; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY elevated_management ON public.marketplace_listings TO authenticated USING (( SELECT public.elevated_workspace_access() AS elevated_workspace_access)) WITH CHECK (( SELECT public.elevated_workspace_access() AS elevated_workspace_access));


--
-- Name: message_reports elevated_management; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY elevated_management ON public.message_reports TO authenticated USING (( SELECT public.elevated_workspace_access() AS elevated_workspace_access)) WITH CHECK (( SELECT public.elevated_workspace_access() AS elevated_workspace_access));


--
-- Name: messages elevated_management; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY elevated_management ON public.messages TO authenticated USING (( SELECT public.elevated_workspace_access() AS elevated_workspace_access)) WITH CHECK (( SELECT public.elevated_workspace_access() AS elevated_workspace_access));


--
-- Name: polls elevated_management; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY elevated_management ON public.polls TO authenticated USING (( SELECT public.elevated_workspace_access() AS elevated_workspace_access)) WITH CHECK (( SELECT public.elevated_workspace_access() AS elevated_workspace_access));


--
-- Name: resources elevated_management; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY elevated_management ON public.resources TO authenticated USING (( SELECT public.elevated_workspace_access() AS elevated_workspace_access)) WITH CHECK (( SELECT public.elevated_workspace_access() AS elevated_workspace_access));


--
-- Name: rides_errands elevated_management; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY elevated_management ON public.rides_errands TO authenticated USING (( SELECT public.elevated_workspace_access() AS elevated_workspace_access)) WITH CHECK (( SELECT public.elevated_workspace_access() AS elevated_workspace_access));


--
-- Name: statuses elevated_management; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY elevated_management ON public.statuses TO authenticated USING (( SELECT public.elevated_workspace_access() AS elevated_workspace_access)) WITH CHECK (( SELECT public.elevated_workspace_access() AS elevated_workspace_access));


--
-- Name: profiles elevated_profile_read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY elevated_profile_read ON public.profiles FOR SELECT TO authenticated USING (public.elevated_workspace_access());


--
-- Name: entry_changes; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.entry_changes ENABLE ROW LEVEL SECURITY;

--
-- Name: events; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;

--
-- Name: events events add; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "events add" ON public.events FOR INSERT TO authenticated WITH CHECK ((public.is_privileged() AND (created_by = ( SELECT auth.uid() AS uid))));


--
-- Name: events events delete; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "events delete" ON public.events FOR DELETE TO authenticated USING ((public.is_admin() OR (public.is_privileged() AND (created_by = ( SELECT auth.uid() AS uid)))));


--
-- Name: events events read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "events read" ON public.events FOR SELECT TO authenticated USING (public.is_approved());


--
-- Name: events events update; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "events update" ON public.events FOR UPDATE TO authenticated USING ((public.is_admin() OR (public.is_privileged() AND (created_by = ( SELECT auth.uid() AS uid))))) WITH CHECK ((public.is_admin() OR (public.is_privileged() AND (created_by = ( SELECT auth.uid() AS uid)))));


--
-- Name: funnel_events; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.funnel_events ENABLE ROW LEVEL SECURITY;

--
-- Name: funnel_events funnel_events_insert_own; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY funnel_events_insert_own ON public.funnel_events FOR INSERT TO authenticated WITH CHECK (((user_id IS NULL) OR (user_id = auth.uid())));


--
-- Name: gpa_states; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.gpa_states ENABLE ROW LEVEL SECURITY;

--
-- Name: chat_invites group creator sends invites; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "group creator sends invites" ON public.chat_invites FOR INSERT TO authenticated WITH CHECK (((invited_by = ( SELECT auth.uid() AS uid)) AND public.can_invite_to_chat(chat_id, user_id)));


--
-- Name: chat_invites invitee or inviter reads; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "invitee or inviter reads" ON public.chat_invites FOR SELECT TO authenticated USING (((user_id = ( SELECT auth.uid() AS uid)) OR (invited_by = ( SELECT auth.uid() AS uid))));


--
-- Name: lecturer_radars; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.lecturer_radars ENABLE ROW LEVEL SECURITY;

--
-- Name: marketplace_listings listings add; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "listings add" ON public.marketplace_listings FOR INSERT TO authenticated WITH CHECK ((public.is_approved() AND (seller_id = ( SELECT auth.uid() AS uid))));


--
-- Name: marketplace_listings listings delete; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "listings delete" ON public.marketplace_listings FOR DELETE TO authenticated USING (((seller_id = ( SELECT auth.uid() AS uid)) OR public.is_admin()));


--
-- Name: marketplace_listings listings read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "listings read" ON public.marketplace_listings FOR SELECT TO authenticated USING (public.is_approved());


--
-- Name: marketplace_listings listings update; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "listings update" ON public.marketplace_listings FOR UPDATE TO authenticated USING (((seller_id = ( SELECT auth.uid() AS uid)) OR public.is_admin())) WITH CHECK (((seller_id = ( SELECT auth.uid() AS uid)) OR public.is_admin()));


--
-- Name: marketplace_listings; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.marketplace_listings ENABLE ROW LEVEL SECURITY;

--
-- Name: media_assets; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.media_assets ENABLE ROW LEVEL SECURITY;

--
-- Name: media_assets media_assets_insert_own; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY media_assets_insert_own ON public.media_assets FOR INSERT TO authenticated WITH CHECK (((owner = auth.uid()) AND (key ~~ (('%/'::text || (auth.uid())::text) || '/%'::text))));


--
-- Name: media_assets media_assets_read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY media_assets_read ON public.media_assets FOR SELECT TO authenticated USING (true);


--
-- Name: chat_members members add; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "members add" ON public.chat_members FOR INSERT TO authenticated WITH CHECK ((((user_id = ( SELECT auth.uid() AS uid)) AND public.can_access_chat(chat_id)) OR public.is_chat_owner(chat_id) OR public.is_admin()));


--
-- Name: chat_members members read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "members read" ON public.chat_members FOR SELECT TO authenticated USING (((user_id = ( SELECT auth.uid() AS uid)) OR public.is_chat_member(chat_id)));


--
-- Name: chat_members members remove; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "members remove" ON public.chat_members FOR DELETE TO authenticated USING (((user_id = ( SELECT auth.uid() AS uid)) OR public.is_chat_owner(chat_id) OR public.is_admin()));


--
-- Name: chat_members members update own; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "members update own" ON public.chat_members FOR UPDATE TO authenticated USING ((user_id = ( SELECT auth.uid() AS uid))) WITH CHECK ((user_id = ( SELECT auth.uid() AS uid)));


--
-- Name: message_reports; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.message_reports ENABLE ROW LEVEL SECURITY;

--
-- Name: messages; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

--
-- Name: messages messages delete; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "messages delete" ON public.messages FOR DELETE TO authenticated USING (((sender_id = ( SELECT auth.uid() AS uid)) OR public.is_admin()));


--
-- Name: messages messages read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "messages read" ON public.messages FOR SELECT TO authenticated USING (public.can_access_chat(chat_id));


--
-- Name: messages messages send; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "messages send" ON public.messages FOR INSERT TO authenticated WITH CHECK (((sender_id = ( SELECT auth.uid() AS uid)) AND public.can_post_chat(chat_id)));


--
-- Name: messages messages update; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "messages update" ON public.messages FOR UPDATE TO authenticated USING (((sender_id = ( SELECT auth.uid() AS uid)) OR public.is_admin())) WITH CHECK (((sender_id = ( SELECT auth.uid() AS uid)) OR public.is_admin()));


--
-- Name: moments; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.moments ENABLE ROW LEVEL SECURITY;

--
-- Name: moments moments delete; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "moments delete" ON public.moments FOR DELETE TO authenticated USING (((author_id = ( SELECT auth.uid() AS uid)) OR public.is_admin()));


--
-- Name: moments moments post; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "moments post" ON public.moments FOR INSERT TO authenticated WITH CHECK ((public.is_approved() AND (author_id = ( SELECT auth.uid() AS uid)) AND (status = 'approved'::text)));


--
-- Name: moments moments read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "moments read" ON public.moments FOR SELECT TO authenticated USING ((public.is_approved() AND ((expires_at > now()) OR (author_id = ( SELECT auth.uid() AS uid)) OR public.is_admin())));


--
-- Name: notice_acknowledgements; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.notice_acknowledgements ENABLE ROW LEVEL SECURITY;

--
-- Name: notification_preferences; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY;

--
-- Name: notifications; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

--
-- Name: confession_upvotes own confession upvote read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "own confession upvote read" ON public.confession_upvotes FOR SELECT TO authenticated USING ((( SELECT auth.uid() AS uid) = user_id));


--
-- Name: gpa_states own gpa delete; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "own gpa delete" ON public.gpa_states FOR DELETE TO authenticated USING (((user_id = ( SELECT auth.uid() AS uid)) AND public.is_approved()));


--
-- Name: gpa_states own gpa insert; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "own gpa insert" ON public.gpa_states FOR INSERT TO authenticated WITH CHECK (((user_id = ( SELECT auth.uid() AS uid)) AND public.is_approved()));


--
-- Name: gpa_states own gpa read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "own gpa read" ON public.gpa_states FOR SELECT TO authenticated USING (((user_id = ( SELECT auth.uid() AS uid)) AND public.is_approved()));


--
-- Name: gpa_states own gpa update; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "own gpa update" ON public.gpa_states FOR UPDATE TO authenticated USING (((user_id = ( SELECT auth.uid() AS uid)) AND public.is_approved())) WITH CHECK (((user_id = ( SELECT auth.uid() AS uid)) AND public.is_approved()));


--
-- Name: entry_changes own_entry_signal; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY own_entry_signal ON public.entry_changes FOR SELECT TO authenticated USING (((user_id = auth.uid()) AND public.active_app_session()));


--
-- Name: password_reset_rate_limits; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.password_reset_rate_limits ENABLE ROW LEVEL SECURITY;

--
-- Name: polls; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.polls ENABLE ROW LEVEL SECURITY;

--
-- Name: polls polls create; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "polls create" ON public.polls FOR INSERT TO authenticated WITH CHECK (((created_by = ( SELECT auth.uid() AS uid)) AND public.can_post_chat(chat_id)));


--
-- Name: polls polls delete; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "polls delete" ON public.polls FOR DELETE TO authenticated USING (((created_by = ( SELECT auth.uid() AS uid)) OR public.is_admin()));


--
-- Name: polls polls edit metadata; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "polls edit metadata" ON public.polls FOR UPDATE TO authenticated USING (((created_by = ( SELECT auth.uid() AS uid)) AND public.can_access_chat(chat_id))) WITH CHECK (((created_by = ( SELECT auth.uid() AS uid)) AND public.can_access_chat(chat_id)));


--
-- Name: polls polls read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "polls read" ON public.polls FOR SELECT TO authenticated USING (public.can_access_chat(chat_id));


--
-- Name: profiles; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

--
-- Name: profiles profiles read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "profiles read" ON public.profiles FOR SELECT TO authenticated USING ((id = ( SELECT auth.uid() AS uid)));


--
-- Name: profiles profiles update own; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "profiles update own" ON public.profiles FOR UPDATE TO authenticated USING ((id = ( SELECT auth.uid() AS uid))) WITH CHECK ((id = ( SELECT auth.uid() AS uid)));


--
-- Name: profiles profiles_scoped_management; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY profiles_scoped_management ON public.profiles AS RESTRICTIVE FOR UPDATE TO authenticated USING (((id = auth.uid()) OR public.can_manage_user(auth.uid(), id))) WITH CHECK (((id = auth.uid()) OR public.can_manage_user(auth.uid(), id)));


--
-- Name: public_lookups; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.public_lookups ENABLE ROW LEVEL SECURITY;

--
-- Name: push_devices; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.push_devices ENABLE ROW LEVEL SECURITY;

--
-- Name: lecturer_radars radars create; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "radars create" ON public.lecturer_radars FOR INSERT TO authenticated WITH CHECK ((public.is_privileged() AND (updated_by = ( SELECT auth.uid() AS uid))));


--
-- Name: lecturer_radars radars delete; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "radars delete" ON public.lecturer_radars FOR DELETE TO authenticated USING ((public.is_admin() OR (public.is_privileged() AND (updated_by = ( SELECT auth.uid() AS uid)))));


--
-- Name: lecturer_radars radars read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "radars read" ON public.lecturer_radars FOR SELECT TO authenticated USING ((public.is_approved() AND ((expires_at > now()) OR (updated_by = ( SELECT auth.uid() AS uid)) OR public.is_admin())));


--
-- Name: lecturer_radars radars update; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "radars update" ON public.lecturer_radars FOR UPDATE TO authenticated USING ((public.is_admin() OR (public.is_privileged() AND (updated_by = ( SELECT auth.uid() AS uid))))) WITH CHECK ((public.is_admin() OR (public.is_privileged() AND (updated_by = ( SELECT auth.uid() AS uid)))));


--
-- Name: resources; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.resources ENABLE ROW LEVEL SECURITY;

--
-- Name: resources resources add; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "resources add" ON public.resources FOR INSERT TO authenticated WITH CHECK ((public.is_approved() AND (uploaded_by = ( SELECT auth.uid() AS uid))));


--
-- Name: resources resources delete; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "resources delete" ON public.resources FOR DELETE TO authenticated USING (((uploaded_by = ( SELECT auth.uid() AS uid)) OR public.is_admin()));


--
-- Name: resources resources read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "resources read" ON public.resources FOR SELECT TO authenticated USING ((public.is_approved() AND ((approval_status = 'approved'::text) OR (uploaded_by = auth.uid()) OR ((approval_status = 'pending'::text) AND public.can_review_scoped_item(scope_tier, target_faculty, target_department, target_level)))));


--
-- Name: resources resources update; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "resources update" ON public.resources FOR UPDATE TO authenticated USING (((uploaded_by = ( SELECT auth.uid() AS uid)) OR public.is_admin())) WITH CHECK (((uploaded_by = ( SELECT auth.uid() AS uid)) OR public.is_admin()));


--
-- Name: rides_errands rides add; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "rides add" ON public.rides_errands FOR INSERT TO authenticated WITH CHECK ((public.is_approved() AND (posted_by = ( SELECT auth.uid() AS uid))));


--
-- Name: rides_errands rides delete; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "rides delete" ON public.rides_errands FOR DELETE TO authenticated USING (((posted_by = ( SELECT auth.uid() AS uid)) OR public.is_admin()));


--
-- Name: rides_errands rides read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "rides read" ON public.rides_errands FOR SELECT TO authenticated USING (public.is_approved());


--
-- Name: rides_errands rides update; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "rides update" ON public.rides_errands FOR UPDATE TO authenticated USING (((posted_by = ( SELECT auth.uid() AS uid)) OR public.is_admin())) WITH CHECK (((posted_by = ( SELECT auth.uid() AS uid)) OR public.is_admin()));


--
-- Name: rides_errands; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.rides_errands ENABLE ROW LEVEL SECURITY;

--
-- Name: role_capabilities; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.role_capabilities ENABLE ROW LEVEL SECURITY;

--
-- Name: role_grants; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.role_grants ENABLE ROW LEVEL SECURITY;

--
-- Name: statuses; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.statuses ENABLE ROW LEVEL SECURITY;

--
-- Name: statuses statuses delete; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "statuses delete" ON public.statuses FOR DELETE TO authenticated USING (((user_id = ( SELECT auth.uid() AS uid)) OR public.is_admin()));


--
-- Name: statuses statuses post; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "statuses post" ON public.statuses FOR INSERT TO authenticated WITH CHECK (((user_id = ( SELECT auth.uid() AS uid)) AND public.is_approved()));


--
-- Name: statuses statuses read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "statuses read" ON public.statuses FOR SELECT TO authenticated USING (((user_id = ( SELECT auth.uid() AS uid)) OR (public.is_approved() AND (expires_at > now()))));


--
-- Name: statuses statuses update; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "statuses update" ON public.statuses FOR UPDATE TO authenticated USING (((user_id = ( SELECT auth.uid() AS uid)) OR (public.is_approved() AND (expires_at > now())))) WITH CHECK (((user_id = ( SELECT auth.uid() AS uid)) OR public.is_approved()));


--
-- Name: support_requests support admin delete; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "support admin delete" ON public.support_requests FOR DELETE TO authenticated USING (public.is_admin());


--
-- Name: support_requests support admin read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "support admin read" ON public.support_requests FOR SELECT TO authenticated USING (public.is_admin());


--
-- Name: support_requests support admin update; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "support admin update" ON public.support_requests FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());


--
-- Name: support_requests support insert; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "support insert" ON public.support_requests FOR INSERT TO authenticated, anon WITH CHECK (((resolved = false) AND ((char_length(full_name) >= 1) AND (char_length(full_name) <= 200)) AND ((char_length(identifier) >= 1) AND (char_length(identifier) <= 200)) AND ((char_length(phone) >= 1) AND (char_length(phone) <= 50))));


--
-- Name: support_requests; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.support_requests ENABLE ROW LEVEL SECURITY;

--
-- Name: calls workspace_gate; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY workspace_gate ON public.calls AS RESTRICTIVE USING (( SELECT public.is_approved() AS is_approved)) WITH CHECK (( SELECT public.is_approved() AS is_approved));


--
-- Name: chat_invites workspace_gate; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY workspace_gate ON public.chat_invites AS RESTRICTIVE USING (( SELECT public.is_approved() AS is_approved)) WITH CHECK (( SELECT public.is_approved() AS is_approved));


--
-- Name: chat_members workspace_gate; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY workspace_gate ON public.chat_members AS RESTRICTIVE USING (( SELECT public.is_approved() AS is_approved)) WITH CHECK (( SELECT public.is_approved() AS is_approved));


--
-- Name: chats workspace_gate; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY workspace_gate ON public.chats AS RESTRICTIVE USING (( SELECT public.is_approved() AS is_approved)) WITH CHECK (( SELECT public.is_approved() AS is_approved));


--
-- Name: confession_upvotes workspace_gate; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY workspace_gate ON public.confession_upvotes AS RESTRICTIVE USING (( SELECT public.is_approved() AS is_approved)) WITH CHECK (( SELECT public.is_approved() AS is_approved));


--
-- Name: events workspace_gate; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY workspace_gate ON public.events AS RESTRICTIVE USING (( SELECT public.is_approved() AS is_approved)) WITH CHECK (( SELECT public.is_approved() AS is_approved));


--
-- Name: lecturer_radars workspace_gate; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY workspace_gate ON public.lecturer_radars AS RESTRICTIVE USING (( SELECT public.is_approved() AS is_approved)) WITH CHECK (( SELECT public.is_approved() AS is_approved));


--
-- Name: marketplace_listings workspace_gate; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY workspace_gate ON public.marketplace_listings AS RESTRICTIVE USING (( SELECT public.is_approved() AS is_approved)) WITH CHECK (( SELECT public.is_approved() AS is_approved));


--
-- Name: messages workspace_gate; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY workspace_gate ON public.messages AS RESTRICTIVE USING (( SELECT public.is_approved() AS is_approved)) WITH CHECK (( SELECT public.is_approved() AS is_approved));


--
-- Name: polls workspace_gate; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY workspace_gate ON public.polls AS RESTRICTIVE USING (( SELECT public.is_approved() AS is_approved)) WITH CHECK (( SELECT public.is_approved() AS is_approved));


--
-- Name: resources workspace_gate; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY workspace_gate ON public.resources AS RESTRICTIVE USING (( SELECT public.is_approved() AS is_approved)) WITH CHECK (( SELECT public.is_approved() AS is_approved));


--
-- Name: rides_errands workspace_gate; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY workspace_gate ON public.rides_errands AS RESTRICTIVE USING (( SELECT public.is_approved() AS is_approved)) WITH CHECK (( SELECT public.is_approved() AS is_approved));


--
-- Name: objects approved campus media read; Type: POLICY; Schema: storage; Owner: -
--

CREATE POLICY "approved campus media read" ON storage.objects FOR SELECT TO authenticated USING (((bucket_id = 'chat-files'::text) AND ((storage.foldername(name))[2] = 'campus'::text) AND public.is_approved()));


--
-- Name: objects approved read notice attachments; Type: POLICY; Schema: storage; Owner: -
--

CREATE POLICY "approved read notice attachments" ON storage.objects FOR SELECT TO authenticated USING (((bucket_id = 'notice-attachments'::text) AND public.is_approved()));


--
-- Name: bucket_lifecycle_states; Type: ROW SECURITY; Schema: storage; Owner: -
--

ALTER TABLE storage.bucket_lifecycle_states ENABLE ROW LEVEL SECURITY;

--
-- Name: buckets; Type: ROW SECURITY; Schema: storage; Owner: -
--

ALTER TABLE storage.buckets ENABLE ROW LEVEL SECURITY;

--
-- Name: buckets_analytics; Type: ROW SECURITY; Schema: storage; Owner: -
--

ALTER TABLE storage.buckets_analytics ENABLE ROW LEVEL SECURITY;

--
-- Name: buckets_vectors; Type: ROW SECURITY; Schema: storage; Owner: -
--

ALTER TABLE storage.buckets_vectors ENABLE ROW LEVEL SECURITY;

--
-- Name: objects delete own avatar; Type: POLICY; Schema: storage; Owner: -
--

CREATE POLICY "delete own avatar" ON storage.objects FOR DELETE TO authenticated USING (((bucket_id = 'avatars'::text) AND ((storage.foldername(name))[1] = (( SELECT auth.uid() AS uid))::text)));


--
-- Name: objects delete own campus media; Type: POLICY; Schema: storage; Owner: -
--

CREATE POLICY "delete own campus media" ON storage.objects FOR DELETE TO authenticated USING (((bucket_id = 'chat-files'::text) AND ((storage.foldername(name))[1] = (( SELECT auth.uid() AS uid))::text) AND ((storage.foldername(name))[2] = 'campus'::text)));


--
-- Name: objects delete own chat media; Type: POLICY; Schema: storage; Owner: -
--

CREATE POLICY "delete own chat media" ON storage.objects FOR DELETE TO authenticated USING (((bucket_id = 'chat-media'::text) AND ((storage.foldername(name))[1] = (( SELECT auth.uid() AS uid))::text)));


--
-- Name: objects delete own notice attachments; Type: POLICY; Schema: storage; Owner: -
--

CREATE POLICY "delete own notice attachments" ON storage.objects FOR DELETE TO authenticated USING (((bucket_id = 'notice-attachments'::text) AND ((storage.foldername(name))[1] = (( SELECT auth.uid() AS uid))::text)));


--
-- Name: objects elevated_proof_read; Type: POLICY; Schema: storage; Owner: -
--

CREATE POLICY elevated_proof_read ON storage.objects FOR SELECT TO authenticated USING (((bucket_id = 'id-cards'::text) AND public.elevated_workspace_access()));


--
-- Name: objects elevated_workspace_files; Type: POLICY; Schema: storage; Owner: -
--

CREATE POLICY elevated_workspace_files ON storage.objects TO authenticated USING (((bucket_id = ANY (ARRAY['chat-files'::text, 'chat-media'::text, 'resources'::text, 'avatars'::text])) AND public.elevated_workspace_access())) WITH CHECK (((bucket_id = ANY (ARRAY['chat-files'::text, 'chat-media'::text, 'resources'::text, 'avatars'::text])) AND public.elevated_workspace_access()));


--
-- Name: objects entry_proof_delete; Type: POLICY; Schema: storage; Owner: -
--

CREATE POLICY entry_proof_delete ON storage.objects AS RESTRICTIVE FOR DELETE TO authenticated USING ((bucket_id <> 'id-cards'::text));


--
-- Name: objects entry_proof_update; Type: POLICY; Schema: storage; Owner: -
--

CREATE POLICY entry_proof_update ON storage.objects AS RESTRICTIVE FOR UPDATE TO authenticated USING ((bucket_id <> 'id-cards'::text)) WITH CHECK ((bucket_id <> 'id-cards'::text));


--
-- Name: lifecycle_abandoned_artifacts; Type: ROW SECURITY; Schema: storage; Owner: -
--

ALTER TABLE storage.lifecycle_abandoned_artifacts ENABLE ROW LEVEL SECURITY;

--
-- Name: migrations; Type: ROW SECURITY; Schema: storage; Owner: -
--

ALTER TABLE storage.migrations ENABLE ROW LEVEL SECURITY;

--
-- Name: objects; Type: ROW SECURITY; Schema: storage; Owner: -
--

ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

--
-- Name: objects read own id card; Type: POLICY; Schema: storage; Owner: -
--

CREATE POLICY "read own id card" ON storage.objects FOR SELECT TO authenticated USING (((bucket_id = 'id-cards'::text) AND ((storage.foldername(name))[1] = (auth.uid())::text)));


--
-- Name: objects replace own avatar; Type: POLICY; Schema: storage; Owner: -
--

CREATE POLICY "replace own avatar" ON storage.objects FOR UPDATE TO authenticated USING (((bucket_id = 'avatars'::text) AND ((storage.foldername(name))[1] = (( SELECT auth.uid() AS uid))::text))) WITH CHECK (((bucket_id = 'avatars'::text) AND ((storage.foldername(name))[1] = (( SELECT auth.uid() AS uid))::text)));


--
-- Name: objects replace own chat media; Type: POLICY; Schema: storage; Owner: -
--

CREATE POLICY "replace own chat media" ON storage.objects FOR UPDATE TO authenticated USING (((bucket_id = 'chat-media'::text) AND ((storage.foldername(name))[1] = (( SELECT auth.uid() AS uid))::text))) WITH CHECK (((bucket_id = 'chat-media'::text) AND ((storage.foldername(name))[1] = (( SELECT auth.uid() AS uid))::text)));


--
-- Name: objects replace own id card; Type: POLICY; Schema: storage; Owner: -
--

CREATE POLICY "replace own id card" ON storage.objects FOR UPDATE TO authenticated USING (((bucket_id = 'id-cards'::text) AND ((storage.foldername(name))[1] = (auth.uid())::text))) WITH CHECK (((bucket_id = 'id-cards'::text) AND ((storage.foldername(name))[1] = (auth.uid())::text)));


--
-- Name: objects replace own notice attachments; Type: POLICY; Schema: storage; Owner: -
--

CREATE POLICY "replace own notice attachments" ON storage.objects FOR UPDATE TO authenticated USING (((bucket_id = 'notice-attachments'::text) AND ((storage.foldername(name))[1] = (( SELECT auth.uid() AS uid))::text))) WITH CHECK (((bucket_id = 'notice-attachments'::text) AND public.is_approved() AND ((storage.foldername(name))[1] = (( SELECT auth.uid() AS uid))::text)));


--
-- Name: s3_multipart_uploads; Type: ROW SECURITY; Schema: storage; Owner: -
--

ALTER TABLE storage.s3_multipart_uploads ENABLE ROW LEVEL SECURITY;

--
-- Name: s3_multipart_uploads_parts; Type: ROW SECURITY; Schema: storage; Owner: -
--

ALTER TABLE storage.s3_multipart_uploads_parts ENABLE ROW LEVEL SECURITY;

--
-- Name: objects upload own campus media; Type: POLICY; Schema: storage; Owner: -
--

CREATE POLICY "upload own campus media" ON storage.objects FOR INSERT TO authenticated WITH CHECK (((bucket_id = 'chat-files'::text) AND ((storage.foldername(name))[1] = (( SELECT auth.uid() AS uid))::text) AND ((storage.foldername(name))[2] = 'campus'::text)));


--
-- Name: objects upload own id card; Type: POLICY; Schema: storage; Owner: -
--

CREATE POLICY "upload own id card" ON storage.objects FOR INSERT TO authenticated WITH CHECK (((bucket_id = 'id-cards'::text) AND ((storage.foldername(name))[1] = (auth.uid())::text)));


--
-- Name: objects upload own notice attachments; Type: POLICY; Schema: storage; Owner: -
--

CREATE POLICY "upload own notice attachments" ON storage.objects FOR INSERT TO authenticated WITH CHECK (((bucket_id = 'notice-attachments'::text) AND public.is_approved() AND ((storage.foldername(name))[1] = (( SELECT auth.uid() AS uid))::text)));


--
-- Name: vector_indexes; Type: ROW SECURITY; Schema: storage; Owner: -
--

ALTER TABLE storage.vector_indexes ENABLE ROW LEVEL SECURITY;

--
-- PostgreSQL database dump complete
--

\unrestrict UhPVHVY9IcxV3X2jYkaKcMeSh5BmUMkZS4XpKZazFzfgJgapdm1kxJBensdF0Fk

