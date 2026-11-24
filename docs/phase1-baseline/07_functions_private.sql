-- Phase 1 baseline: all 52 functions in `phase1_private`.
-- Source: pg_get_functiondef, ordered by name.
--
-- These are the functions that actually do the work. The public wrappers in
-- 07_functions_public.sql check access and delegate here. Two consequences for
-- Phase 1:
--
--   * None of these are executable by `authenticated` or `anon` except the
--     trigger functions (granted automatically) and the handful of helpers the
--     public wrappers and policies call directly: evidence, staff,
--     staff_applicant, witness_ok, is_privileged, is_blocked_between,
--     can_access_chat, can_post_chat, is_chat_member, is_chat_owner,
--     confession_author, my_dms, start_dm, get_confession_upvote_counts,
--     increment_downloads, delete_message_for_everyone, delete_own_account,
--     admin_expire_user, admin_set_alumni_exempt, admin_set_department,
--     admin_set_session, mask_recovery_email, recovery_email_key,
--     normalize_recovery_email, open_view_once_message, toggle_*,
--     vote_on_poll, resubmit_signup, set_recovery_email, set_role,
--     verify_alumni_account, search_people, update_own_pending_details.
--     That list is in 10_grants.sql; check it there rather than guessing.
--   * `staff(p profiles)` takes a whole row of public.profiles as its argument.
--     It must be created after public.profiles exists.

CREATE OR REPLACE FUNCTION phase1_private.admin_expire_user(p_user_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if not public.is_admin() then raise exception 'Only admins can do this'; end if;
  update public.profiles set expires_at = now() where id = p_user_id;
  return jsonb_build_object('user_id', p_user_id, 'expired', true);
end;
$function$;

CREATE OR REPLACE FUNCTION phase1_private.admin_set_alumni_exempt(p_user_id uuid, p_exempt boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if not public.is_admin() then raise exception 'Only admins can do this'; end if;
  update public.profiles
     set is_exempt = p_exempt,
         verify_deadline = case when p_exempt then null else verify_deadline end,
         expires_at = case when p_exempt then null else expires_at end
   where id = p_user_id;
  return jsonb_build_object('user_id', p_user_id, 'is_exempt', p_exempt);
end;
$function$;

CREATE OR REPLACE FUNCTION phase1_private.admin_set_department(target uuid, new_department text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$;

CREATE OR REPLACE FUNCTION phase1_private.admin_set_session(new_end_year integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$;

CREATE OR REPLACE FUNCTION phase1_private.can_access_chat(cid uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select exists (
    select 1 from public.chats c
    join public.profiles me on me.id = auth.uid() and me.status = 'approved'
    where c.id = cid and (
      (c.is_group and c.group_type in ('general','announcement'))
      or (c.is_group and c.group_type = 'department' and lower(btrim(c.department)) = lower(btrim(me.department)))
      or (c.is_group and c.group_type = 'level' and c.grad_year is not null and c.grad_year = me.grad_year
          and (c.department is null or lower(btrim(c.department)) = lower(btrim(me.department))))
      or exists (select 1 from public.chat_members m where m.chat_id = c.id and m.user_id = me.id)
    )
  );
$function$;

CREATE OR REPLACE FUNCTION phase1_private.can_post_chat(cid uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$;

CREATE OR REPLACE FUNCTION phase1_private.clear_referral()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$begin if old.department is distinct from new.department then delete from phase1_private.entry_referrals where applicant=new.id; end if;return new;end $function$;

CREATE OR REPLACE FUNCTION phase1_private.confession_author(cid uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare a uuid;
begin
  if not public.is_admin() then raise exception 'Only admins can do this'; end if;
  select author_id into a from public.confessions where id = cid;
  return a;
end;
$function$;

CREATE OR REPLACE FUNCTION phase1_private.delete_message_for_everyone(p_message_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$;

CREATE OR REPLACE FUNCTION phase1_private.delete_own_account()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$;

CREATE OR REPLACE FUNCTION phase1_private.dispatch_proof_cleanup()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare endpoint text; token text;begin
 if exists(select from inserted_jobs) then
 select decrypted_secret into strict endpoint from vault.decrypted_secrets where name='entry_cleanup_url';
 select decrypted_secret into strict token from vault.decrypted_secrets where name='entry_cleanup_token';
 perform net.http_post(url:=endpoint,headers:=jsonb_build_object('Authorization','Bearer '||token),body:='{}'::jsonb);
 end if;return null;
exception when others then
 -- Never roll back the approval or its durable queue if the notifier is down.
 raise warning 'Proof cleanup dispatch failed; retry through scheduled worker';return null;
end $function$;

CREATE OR REPLACE FUNCTION phase1_private.entry_changed()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
 insert into public.entry_changes values(new.id,clock_timestamp()) on conflict(user_id) do update set changed_at=excluded.changed_at;
 if new.status='approved' and old.status<>'approved' then
 insert into phase1_private.proof_cleanup(path) select name from storage.objects where bucket_id='id-cards' and split_part(name,'/',1)=new.id::text on conflict do nothing;
 end if; return new;
end $function$;

CREATE OR REPLACE FUNCTION phase1_private.evidence(p profiles)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$select case
 when phase1_private.staff(p) and exists(select from phase1_private.staff_email e where e.account=p.id and e.department=lower(trim(p.department)) and e.confirmed) then 'Verified GSU staff email'
 when split_part(p.id_card_path,'/',1)=p.id::text and exists(select from storage.objects o where o.bucket_id='id-cards' and o.name=p.id_card_path and (not phase1_private.staff(p) or (case when o.metadata->>'size' ~ '^[0-9]{1,12}$' then (o.metadata->>'size')::bigint between 1 and 3145728 else false end and o.metadata->>'mimetype' in ('image/jpeg','image/png','image/webp','application/pdf') and (p.id_card_path not like '%\_staff-id.%' or o.metadata->>'mimetype' like 'image/%')))) then case when p.id_card_path like '%\_staff-id.%' then 'Staff ID photo' else 'Uploaded document' end
 when phase1_private.staff(p) and exists(select from phase1_private.staff_vouches v where v.applicant=p.id and v.department=lower(trim(p.department)) and v.decision='confirmed' and phase1_private.witness_ok(v.witness,v.department)) then 'Confirmed departmental vouch' end$function$;

CREATE OR REPLACE FUNCTION phase1_private.get_confession_upvote_counts(p_confession_ids uuid[] DEFAULT NULL::uuid[])
 RETURNS TABLE(confession_id uuid, upvote_count bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select u.confession_id, count(*)::bigint as upvote_count
  from public.confession_upvotes u
  join public.confessions c
    on c.id = u.confession_id
   and c.status = 'approved'
  where public.is_approved()
    and (p_confession_ids is null or u.confession_id = any(p_confession_ids))
  group by u.confession_id;
$function$;

CREATE OR REPLACE FUNCTION phase1_private.guard_rejected_edit()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$ begin if current_user in ('authenticated','anon') and old.status='rejected' and old.role='student' then if (to_jsonb(new)-'id_card_path'-'updated_at') is distinct from (to_jsonb(old)-'id_card_path'-'updated_at') then raise exception 'Use the resubmission form';end if;new.updated_at:=now();end if;return new;end $function$;

CREATE OR REPLACE FUNCTION phase1_private.guard_staff_approval()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$declare m text;begin
 if old.status in ('pending','rejected') and phase1_private.staff(old) and not phase1_private.staff(new) then raise exception 'Staff request cannot be reclassified';end if;
 if new.status='approved' and phase1_private.staff(new) and (old.status<>'approved' or not phase1_private.staff(old)) then
 if not public.is_admin() or old.department is distinct from new.department or old.staff_id is distinct from new.staff_id then raise exception 'Administrative review of current staff identity required';end if;
 m:=phase1_private.evidence(old);
 if old.status='suspended' and m is null then select method into m from phase1_private.staff_verified where account=old.id and department=lower(trim(new.department));end if;
 if m is null or not phase1_private.staff(old) then raise exception 'Proof of Staff Status required';end if;
 insert into phase1_private.staff_verified(account,department,method,approved_by,vouched_by) values(new.id,lower(trim(new.department)),m,auth.uid(),case when m='Confirmed departmental vouch' then (select witness from phase1_private.staff_vouches where applicant=new.id) end) on conflict(account) do update set department=excluded.department,method=excluded.method,approved_by=excluded.approved_by,vouched_by=excluded.vouched_by,verified_at=now();end if;
 return new;end$function$;

CREATE OR REPLACE FUNCTION phase1_private.immutable_owner()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$begin raise exception 'Protected account binding';end$function$;

CREATE OR REPLACE FUNCTION phase1_private.increment_downloads(rid uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if not public.is_approved() then raise exception 'Your account is not approved'; end if;
  update public.resources set downloads = coalesce(downloads, 0) + 1 where id = rid;
end;
$function$;

CREATE OR REPLACE FUNCTION phase1_private.invalidate_confirmation()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
 if new.department is distinct from old.department or new.level is distinct from old.level
    or (new.status='pending' and (new.id_card_path is distinct from old.id_card_path or old.status<>'pending')) then
   delete from phase1_private.cohorts where user_id=new.id;
 end if; return new;
end $function$;

CREATE OR REPLACE FUNCTION phase1_private.invalidate_identity_confirmation()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$begin
 delete from phase1_private.cohorts where user_id=new.id;return new;
end $function$;

CREATE OR REPLACE FUNCTION phase1_private.is_blocked_between(p_a uuid, p_b uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$;

CREATE OR REPLACE FUNCTION phase1_private.is_chat_member(cid uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select exists (select 1 from public.chat_members where chat_id = cid and user_id = auth.uid());
$function$;

CREATE OR REPLACE FUNCTION phase1_private.is_chat_owner(cid uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select exists (select 1 from public.chats where id = cid and is_group and created_by = auth.uid());
$function$;

CREATE OR REPLACE FUNCTION phase1_private.is_privileged()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select exists (select 1 from public.profiles where id = auth.uid() and status = 'approved'
                 and role in ('admin','class_rep','dept_helper','lecturer','staff'));
$function$;

CREATE OR REPLACE FUNCTION phase1_private.mask_recovery_email(mail text)
 RETURNS text
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO ''
AS $function$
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
end $function$;

CREATE OR REPLACE FUNCTION phase1_private.my_confessions()
 RETURNS TABLE(id uuid, content text, status text, created_at timestamp with time zone)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select c.id, c.content, c.status, c.created_at
  from public.confessions c
  where c.author_id = (select auth.uid()) and public.is_approved()
  order by c.created_at desc;
$function$;

CREATE OR REPLACE FUNCTION phase1_private.my_dms()
 RETURNS TABLE(chat_id uuid, other_id uuid, other_name text, other_role text, last_at timestamp with time zone)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select c.id, o.user_id, p.full_name, p.role, c.last_message_at
  from public.chats c
  join public.chat_members mine on mine.chat_id = c.id and mine.user_id = auth.uid()
  join public.chat_members o on o.chat_id = c.id and o.user_id <> auth.uid()
  join public.profiles p on p.id = o.user_id
  where c.is_group = false and public.is_approved()
  order by c.last_message_at desc nulls last;
$function$;

CREATE OR REPLACE FUNCTION phase1_private.normalize_recovery_email(mail text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  select lower(btrim(coalesce(mail, '')))
$function$;

CREATE OR REPLACE FUNCTION phase1_private.open_view_once_message(p_message_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$;

CREATE OR REPLACE FUNCTION phase1_private.protect_owner()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$begin
 if exists(select from phase1_private.app_owner where account=old.id) and (new.id<>old.id or new.role is distinct from 'admin' or new.status is distinct from 'approved' or new.expires_at is not null or new.verify_deadline is distinct from old.verify_deadline or (to_jsonb(new)->>'anonymized_at') is distinct from (to_jsonb(old)->>'anonymized_at')) then raise exception 'Protected administrative account'; end if;return new;end$function$;

CREATE OR REPLACE FUNCTION phase1_private.record_proof_audit()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_type text;
begin
  if old.id_card_path is not null and split_part(old.id_card_path,'/',1)=old.id::text then
    v_type := case when phase1_private.staff(old) then 'staff_id' else 'uploaded_document' end;
  elsif phase1_private.staff(old) then
    v_type := case when exists (select 1 from phase1_private.staff_email e where e.account=old.id and e.department=lower(trim(old.department)) and e.confirmed) then 'staff_email' else 'vouch' end;
  else
    return null;
  end if;
  insert into phase1_private.proof_audit (profile_id, proof_type, approved_by) values (old.id, v_type, auth.uid());
  return null;
exception when others then
  raise warning 'proof audit insert failed for %', old.id;
  return null;
end $function$;

CREATE OR REPLACE FUNCTION phase1_private.recovery_email_key(mail text)
 RETURNS text
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO ''
AS $function$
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
end $function$;

CREATE OR REPLACE FUNCTION phase1_private.reset_staff()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$begin
 if old.department is distinct from new.department or old.staff_id is distinct from new.staff_id or (new.status='pending' and old.full_name is distinct from new.full_name) or (new.status='rejected' and old.status<>new.status) then
 delete from phase1_private.staff_email where account=new.id;delete from phase1_private.staff_vouches where applicant=new.id;delete from phase1_private.staff_verified where account=new.id;end if;return new;end$function$;

CREATE OR REPLACE FUNCTION phase1_private.resubmit_signup()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  update public.profiles set status = 'pending', rejection_reason = null
  where id = auth.uid() and status = 'rejected' and id_card_path is not null;
end;
$function$;

CREATE OR REPLACE FUNCTION phase1_private.revoke_suspended_sessions()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$begin if new.status='suspended' and old.status is distinct from new.status then
 insert into phase1_private.pre_suspension values(new.id,old.status='approved') on conflict(user_id) do update set was_approved=excluded.was_approved;
 delete from auth.sessions where user_id=new.id;
 elsif old.status='suspended' and new.status<>'suspended' then delete from phase1_private.pre_suspension where user_id=new.id; end if; return new; end $function$;

CREATE OR REPLACE FUNCTION phase1_private.search_people(q text)
 RETURNS TABLE(id uuid, full_name text, department text, level text, role text, photo_url text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select p.id, p.full_name, p.department, p.level, p.role, p.photo_url
  from public.profiles p
  where public.is_approved() and p.status = 'approved' and p.id <> auth.uid()
    and char_length(btrim(q)) >= 2
    and p.full_name ilike '%' || replace(replace(btrim(q), '%', ''), '_', '') || '%'
  order by p.full_name limit 20;
$function$;

CREATE OR REPLACE FUNCTION phase1_private.set_recovery_email(new_email text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v text := lower(nullif(btrim(new_email), ''));
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  if v is null or v !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' or length(v) > 120 then
    raise exception 'Please enter a valid email address';
  end if;
  insert into public.account_recovery (user_id, email) values (auth.uid(), v)
  on conflict (user_id) do update set email = excluded.email, updated_at = now();
end;
$function$;

CREATE OR REPLACE FUNCTION phase1_private.set_role(target uuid, new_role text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if not public.is_admin() then raise exception 'Only admins can change roles'; end if;
  if target = auth.uid() then raise exception 'You cannot change your own role'; end if;
  if new_role not in ('student','staff','lecturer','class_rep','dept_helper','admin') then
    raise exception 'Unknown role';
  end if;
  update public.profiles set role = new_role where id = target;
end;
$function$;

CREATE OR REPLACE FUNCTION phase1_private.staff(p profiles)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
AS $function$select coalesce(p.role in ('staff','lecturer') or lower(p.level)='staff' or nullif(btrim(p.staff_id),'') is not null,false)$function$;

CREATE OR REPLACE FUNCTION phase1_private.staff_applicant(u uuid)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$declare d text;begin select lower(trim(department)) into d from public.profiles p where id=u and status in ('pending','rejected') and phase1_private.staff(p) for update;if nullif(d,'') is null then raise exception 'Pending staff account required';end if;return d;end$function$;

CREATE OR REPLACE FUNCTION phase1_private.staff_starts_pending()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$begin if phase1_private.staff(new) and new.status='approved' then raise exception 'Staff applications must be reviewed';end if;return new;end$function$;

CREATE OR REPLACE FUNCTION phase1_private.start_dm(other uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$;

CREATE OR REPLACE FUNCTION phase1_private.stub_recovery_part(part text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  select case
    when part is null or part = '' then '***'
    when length(part) <= 2 then left(part, 1) || '***'
    else left(part, 2) || '***'
  end
$function$;

CREATE OR REPLACE FUNCTION phase1_private.tag_invited_applicant()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare value text;begin
 if new.status='pending' and new.role='student' and nullif(new.staff_id,'') is null then
 select raw_user_meta_data->>'entry_invite' into value from auth.users where id=new.id;
 if value ~* '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' then
 insert into phase1_private.entry_referrals select new.id,i.rep,i.dept from phase1_private.rep_invites i where i.token=value::uuid and public.entry_invite_department(i.token)=new.department on conflict(applicant) do nothing;
 end if;end if;return new;
end $function$;

CREATE OR REPLACE FUNCTION phase1_private.toggle_confession_upvote(p_confession_id uuid)
 RETURNS TABLE(upvoted boolean, upvote_count bigint)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$;

CREATE OR REPLACE FUNCTION phase1_private.toggle_message_reaction(p_message_id uuid, p_emoji text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$;

CREATE OR REPLACE FUNCTION phase1_private.toggle_message_star(p_message_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$;

CREATE OR REPLACE FUNCTION phase1_private.update_own_pending_details(p_department text, p_level text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$;

CREATE OR REPLACE FUNCTION phase1_private.validate_proof_link()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
 if new.id_card_path is distinct from old.id_card_path and new.id_card_path is not null and
 (new.status not in ('pending','rejected') or split_part(new.id_card_path,'/',1)<>new.id::text or not exists(select from storage.objects where bucket_id='id-cards' and name=new.id_card_path)) then raise exception 'Proof not available for this submission'; end if;
 return new;
end $function$;

CREATE OR REPLACE FUNCTION phase1_private.verify_alumni_account()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$;

CREATE OR REPLACE FUNCTION phase1_private.vote_on_poll(p_message_id uuid, p_option_index integer)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$;

CREATE OR REPLACE FUNCTION phase1_private.witness_ok(w uuid, d text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$select exists(select from public.profiles p join phase1_private.staff_verified v on v.account=p.id where p.id=w and phase1_private.staff(p) and p.role not in ('class_rep','dept_helper') and p.status='approved' and (p.expires_at is null or p.expires_at>now()) and lower(trim(p.department))=d and v.department=d)$function$;
