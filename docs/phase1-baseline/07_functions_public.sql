-- Phase 1 baseline: all 123 functions in `public`.
-- Source: pg_get_functiondef, ordered by name. Signatures, language, volatility
-- (STABLE/IMMUTABLE where present), SECURITY DEFINER and SET search_path are
-- reproduced. Bodies are verbatim except that regular expression literals are
-- written in their standard_conforming_strings form (so \. not \\.).
--
-- The pattern in this file is deliberate and worth preserving:
--
--   * Business logic lives in phase1_private. Public functions are wrappers that
--     check access and then delegate: `begin if not public.is_approved() then
--     raise exception ... end if; perform phase1_private.x($1); end`.
--   * Almost everything is SECURITY DEFINER with `set search_path to ''`, so
--     every reference inside a body is schema-qualified. A function without that
--     setting is a defect, not a style choice.
--   * Access model:
--       is_approved()            = active_app_session() and profile status
--                                  'approved' and not expired
--       active_app_session()     = auth.sessions contains the id named in the
--                                  JWT's session_id claim
--       is_admin()               = is_approved() and role 'admin', or is_founder()
--       is_founder()             = is_approved() and row in app_owner
--       elevated_workspace_access() = is_admin() and row in app_owner
--     Every chat, message and privileged helper short-circuits on elevated
--     access before delegating to phase1_private.
--   * Guard triggers do nothing when current_user is not anon/authenticated, so
--     service_role and postgres can still administer.

CREATE OR REPLACE FUNCTION public.accept_chat_invite(p_invite uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_invite public.chat_invites%rowtype;
begin
  if auth.uid() is null then raise exception 'Sign in to respond to invitations.'; end if;
  select * into v_invite from public.chat_invites where id = p_invite and user_id = auth.uid() for update;
  if v_invite.id is null then raise exception 'That invitation is no longer available.'; end if;
  if v_invite.status <> 'pending' then raise exception 'You have already responded to this invitation.'; end if;
  if not exists (select 1 from public.profiles p where p.id = auth.uid() and p.status = 'approved') then
    raise exception 'Your account needs to be approved before you can join a group.';
  end if;
  insert into public.chat_members (chat_id, user_id) values (v_invite.chat_id, auth.uid()) on conflict do nothing;
  update public.chat_invites set status = 'accepted', responded_at = now() where id = v_invite.id;
  return v_invite.chat_id;
end;
$function$;

CREATE OR REPLACE FUNCTION public.active_app_session()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 select exists(select from auth.sessions s where s.user_id=auth.uid() and s.id=nullif(auth.jwt()->>'session_id','')::uuid)
$function$;

CREATE OR REPLACE FUNCTION public.add_creator_as_member()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if new.created_by is not null then
    insert into public.chat_members (chat_id, user_id) values (new.id, new.created_by) on conflict do nothing;
  end if;
  return new;
end;
$function$;

CREATE OR REPLACE FUNCTION public.admin_expire_user(p_user_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$begin if not public.is_admin() then raise exception 'Approved account required'; end if; return phase1_private.admin_expire_user($1); end$function$;

CREATE OR REPLACE FUNCTION public.admin_set_alumni_exempt(p_user_id uuid, p_exempt boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$begin if not public.is_admin() then raise exception 'Approved account required'; end if; return phase1_private.admin_set_alumni_exempt($1,$2); end$function$;

CREATE OR REPLACE FUNCTION public.admin_set_department(target uuid, new_department text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$begin if not public.is_admin() then raise exception 'Approved account required'; end if; perform phase1_private.admin_set_department($1,$2); end$function$;

CREATE OR REPLACE FUNCTION public.admin_set_session(new_end_year integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$begin if not public.is_admin() then raise exception 'Approved account required'; end if; return phase1_private.admin_set_session($1); end$function$;

CREATE OR REPLACE FUNCTION public.administrative_decision(target uuid, decision text, reason text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$declare p public.profiles;begin
 if not public.elevated_workspace_access() or target=auth.uid() then raise exception 'Not authorized';end if;
 if decision is null or decision not in ('approved','rejected','pending','suspended') or reason is null or length(trim(reason)) not between 1 and 500 then raise exception 'Decision and reason required';end if;
 select * into strict p from public.profiles where id=target for update;
 update public.profiles set status=decision,rejection_reason=case when decision in ('rejected','suspended') then trim(reason) end,assigned_reviewer_id=auth.uid(),updated_at=now() where id=target;
 insert into phase1_private.account_overrides(actor,target,prior,decision,reason) values(auth.uid(),target,p.status,decision,trim(reason));end$function$;

CREATE OR REPLACE FUNCTION public.anonymize_expired_accounts()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$;

CREATE OR REPLACE FUNCTION public.answer_staff_vouch(request uuid, confirm boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$declare u uuid; d text;begin
 if not public.is_approved() or confirm is null then raise exception 'Not authorized';end if;
 select applicant into strict u from phase1_private.staff_vouches where request_id=request and witness=auth.uid();d:=phase1_private.staff_applicant(u);
 update phase1_private.staff_vouches set decision=case when confirm then 'confirmed' else 'declined' end where request_id=request and witness=auth.uid() and decision='requested' and department=d and phase1_private.witness_ok(auth.uid(),d);if not found then raise exception 'Request no longer available';end if;
 if confirm then update public.profiles set status='pending',rejection_reason=null where id=u and status='rejected';end if;
 insert into public.entry_changes values(u,clock_timestamp()) on conflict(user_id) do update set changed_at=excluded.changed_at;end$function$;

CREATE OR REPLACE FUNCTION public.can_access_chat(cid uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$begin if public.elevated_workspace_access() then return true; end if; if not public.is_approved() then return false; end if; return phase1_private.can_access_chat($1); end$function$;

CREATE OR REPLACE FUNCTION public.can_invite_to_chat(p_chat uuid, p_user uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (
    select 1 from public.chats c
    where c.id = p_chat and c.created_by = auth.uid()
  ) and exists (
    select 1 from public.profiles p
    where p.id = p_user and p.status = 'approved'
  )
$function$;

CREATE OR REPLACE FUNCTION public.can_post_chat(cid uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$begin if public.elevated_workspace_access() then return true; end if; if not public.is_approved() then return false; end if; return phase1_private.can_post_chat($1); end$function$;

CREATE OR REPLACE FUNCTION public.can_review(target uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$select public.is_approved() and exists(select from public.profiles p join public.profiles me on me.id=auth.uid() where p.id=target and p.id<>me.id and p.status='pending' and (public.elevated_workspace_access() or phase1_private.evidence(p) is not null) and (public.is_admin() or (not phase1_private.staff(p) and p.role='student' and p.matric_no is not null and nullif(lower(trim(me.department)),'')=lower(trim(p.department)) and (me.role='dept_helper' or (me.role='class_rep' and me.level=p.level and me.level in ('100','200','300','400','500','600') or me.level=public.graduate_level_label())))))$function$;

CREATE OR REPLACE FUNCTION public.can_review_notice(p_kind text, p_value text, p_author_department text)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ declare me record; begin if not public.is_approved() then return false; end if; select role, department, level into me from public.profiles where id = auth.uid(); if me.role in ('admin','lecturer','staff') then return true; end if; if me.role = 'dept_helper' then if coalesce(p_kind,'') = 'department' then return p_value = me.department; end if; if coalesce(p_kind,'') = 'level' then return p_author_department = me.department; end if; return false; end if; if me.role = 'class_rep' then return coalesce(p_kind,'') = 'level' and p_value = me.level and p_author_department = me.department; end if; return false; end; $function$;

CREATE OR REPLACE FUNCTION public.can_use_anonymous_pilot()
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  return public.is_approved();
end $function$;

CREATE OR REPLACE FUNCTION public.check_own_entry()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$select to_jsonb(p)||jsonb_build_object('proof_method',phase1_private.evidence(p),'vouch_state',(select decision from phase1_private.staff_vouches where applicant=p.id),'id_card_path',case when exists(select from storage.objects where bucket_id='id-cards' and name=p.id_card_path and split_part(name,'/',1)=p.id::text) then p.id_card_path end) from public.profiles p where p.id=auth.uid() and public.active_app_session()$function$;

CREATE OR REPLACE FUNCTION public.clear_id_card_on_approval()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ begin if new.status = 'approved' and old.status is distinct from 'approved' then new.id_card_path := null; end if; return new; end; $function$;

CREATE OR REPLACE FUNCTION public.confession_author(cid uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$begin if not public.is_approved() then raise exception 'Approved account required'; end if; return phase1_private.confession_author($1); end$function$;

CREATE OR REPLACE FUNCTION public.confession_comment_counts(p_posts uuid[])
 RETURNS TABLE(post_id uuid, approved_count bigint)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if not public.is_approved() then raise exception 'Approved account required'; end if;
  return query
    select c.post_id, count(*)::bigint
    from phase1_private.confession_comments c
    where c.post_id = any(p_posts) and c.status = 'approved'
    group by c.post_id;
end $function$;

CREATE OR REPLACE FUNCTION public.confirm_recovery_email(u uuid, token_hash text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
end $function$;

CREATE OR REPLACE FUNCTION public.confirm_review_level(target uuid, confirmed_level text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare t public.profiles; begin
 select * into strict t from public.profiles where id=target for update;
 if target=auth.uid() or confirmed_level is null or (confirmed_level <> public.graduate_level_label() and confirmed_level !~ '^[1-6]00$') then raise exception 'Invalid cohort'; end if;
 if (confirmed_level=public.graduate_level_label()) <> (t.level=public.graduate_level_label()) then raise exception 'Applicant must select their actual graduate status';end if;
 if not (public.is_admin() or (public.can_review(target) and exists(select from public.profiles where id=auth.uid() and (role='dept_helper' or (role='class_rep' and level=confirmed_level and level=t.level))))) then raise exception 'Not authorized'; end if;
 update public.profiles set level=confirmed_level where id=target;
 insert into phase1_private.cohorts values(target,lower(trim(t.department)),confirmed_level) on conflict(user_id) do update set department=excluded.department,level=excluded.level;
end $function$;

CREATE OR REPLACE FUNCTION public.consume_password_reset_rate_limit(p_ip_hash text, p_identifier_hash text, p_window_seconds integer DEFAULT 900, p_ip_max integer DEFAULT 10, p_identifier_max integer DEFAULT 3)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$;

CREATE OR REPLACE FUNCTION public.consume_staff_email(u uuid, token_hash text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$declare d text;begin d:=phase1_private.staff_applicant(u);
 update phase1_private.staff_email set confirmed=true,digest=null where account=u and department=d and digest=token_hash and not confirmed and expires>now();if not found then raise exception 'Link expired or invalid';end if;
 update public.profiles set status='pending',rejection_reason=null where id=u and status='rejected';insert into public.entry_changes values(u,clock_timestamp()) on conflict(user_id) do update set changed_at=excluded.changed_at;end$function$;

CREATE OR REPLACE FUNCTION public.decline_chat_invite(p_invite uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_invite public.chat_invites%rowtype;
begin
  if auth.uid() is null then raise exception 'Sign in to respond to invitations.'; end if;
  select * into v_invite from public.chat_invites where id = p_invite and user_id = auth.uid() for update;
  if v_invite.id is null then raise exception 'That invitation is no longer available.'; end if;
  if v_invite.status <> 'pending' then raise exception 'You have already responded to this invitation.'; end if;
  update public.chat_invites set status = 'declined', responded_at = now() where id = v_invite.id;
end;
$function$;

CREATE OR REPLACE FUNCTION public.delete_message_for_everyone(p_message_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$begin if not public.is_approved() then raise exception 'Approved account required'; end if; perform phase1_private.delete_message_for_everyone($1); end$function$;

CREATE OR REPLACE FUNCTION public.delete_own_account()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$begin if not public.active_app_session() then raise exception 'Approved account required'; end if; return phase1_private.delete_own_account(); end$function$;

CREATE OR REPLACE FUNCTION public.dept_duration(p_dept text)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select coalesce((select d.duration_years from public.departments d
                   where lower(btrim(d.name)) = lower(btrim(coalesce(p_dept, ''))) limit 1), 4);
$function$;

CREATE OR REPLACE FUNCTION public.elevated_workspace_access()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$select public.is_admin() and exists(select from phase1_private.app_owner where account=auth.uid())$function$;

CREATE OR REPLACE FUNCTION public.ensure_dept_chat()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_dept text; v_level text;
begin
  if new.status <> 'approved' then return new; end if;
  v_dept := nullif(btrim(coalesce(new.department, '')), '');
  if v_dept is null then return new; end if;

  insert into public.chats (name, is_group, group_type, department)
  select v_dept, true, 'department', v_dept
  where not exists (select 1 from public.chats c where c.group_type = 'department'
                    and lower(btrim(coalesce(c.department, ''))) = lower(v_dept))
  on conflict do nothing;

  v_level := nullif(btrim(coalesce(new.level, '')), '');
  if new.grad_year is not null and v_level is not null and lower(v_level) <> 'staff' then
    insert into public.chats (name, is_group, group_type, department, level, grad_year)
    values (v_dept || ' · ' || v_level || case when v_level ~ '^[0-9]+$' then 'L' else '' end,
            true, 'level', v_dept, v_level, new.grad_year)
    on conflict (lower(btrim(department)), grad_year) where group_type = 'level' do nothing;
  end if;
  return new;
end;
$function$;

CREATE OR REPLACE FUNCTION public.entry_can_upload(object_name text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
 if not public.active_app_session() or split_part(object_name,'/',1)<>auth.uid()::text then return false; end if;
 perform 1 from public.profiles where id=auth.uid() and status in ('pending','rejected') for share;
 return found;
end $function$;

CREATE OR REPLACE FUNCTION public.entry_cleanup_ack(paths text[])
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$begin
 delete from phase1_private.proof_cleanup q where q.path=any(paths) and not exists(select from storage.objects where bucket_id='id-cards' and name=q.path);
 return not exists(select from phase1_private.proof_cleanup where path=any(paths));
end $function$;

CREATE OR REPLACE FUNCTION public.entry_cleanup_batch()
 RETURNS TABLE(path text)
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$select path from phase1_private.proof_cleanup order by queued_at,path limit 100$function$;

CREATE OR REPLACE FUNCTION public.entry_cleanup_batch_approved(p_limit integer DEFAULT 100)
 RETURNS TABLE(path text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select q.path from phase1_private.proof_cleanup q join public.profiles p on p.id::text = split_part(q.path,'/',1) where p.status='approved' order by q.queued_at, q.path limit greatest(1, least(coalesce(p_limit,100),500));
$function$;

CREATE OR REPLACE FUNCTION public.entry_config()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
end $function$;

CREATE OR REPLACE FUNCTION public.entry_invite_department(token uuid)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 select i.dept from phase1_private.rep_invites i join public.profiles p on p.id=i.rep where i.token=$1 and i.expires>now() and p.status='approved' and p.role='class_rep' and p.department=i.dept and (p.expires_at is null or p.expires_at>now())
$function$;

CREATE OR REPLACE FUNCTION public.entry_orphan_batch(p_limit integer DEFAULT 100)
 RETURNS text[]
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select coalesce(array_agg(o.name order by o.name), '{}'::text[]) from (select name from storage.objects where bucket_id='id-cards' and (split_part(name,'/',1) !~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' or not exists (select 1 from public.profiles p where p.id::text = split_part(name,'/',1))) order by name limit greatest(1, least(coalesce(p_limit,100),500))) o;
$function$;

CREATE OR REPLACE FUNCTION public.expire_stale_notices()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ declare v_count integer; begin if not public.is_approved() then return 0; end if; update public.announcements set status = 'declined', decided_at = now(), decline_reason = 'No reviewer decision within 7 days, so it expired. Send it again if it still matters.' where status = 'pending' and submitted_at < now() - interval '7 days'; get diagnostics v_count = row_count; return v_count; end; $function$;

CREATE OR REPLACE FUNCTION public.founder_account()
 RETURNS uuid
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select a.account
  from phase1_private.app_owner a
  join public.profiles p on p.id = a.account
  where p.role = 'admin'
    and p.status = 'approved'
    and p.expires_at is null
$function$;

CREATE OR REPLACE FUNCTION public.get_confession_upvote_counts(p_confession_ids uuid[] DEFAULT NULL::uuid[])
 RETURNS TABLE(confession_id uuid, upvote_count bigint)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$begin if not public.is_approved() then raise exception 'Approved account required'; end if; return query select * from phase1_private.get_confession_upvote_counts($1); end$function$;

CREATE OR REPLACE FUNCTION public.get_my_account_status()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$;

CREATE OR REPLACE FUNCTION public.grad_year_for(p_level text, p_dur integer, p_session integer)
 RETURNS integer
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO ''
AS $function$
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
$function$;

CREATE OR REPLACE FUNCTION public.graduate_level_label()
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select 'Class of '||public.graduation_class_year()
$function$;

CREATE OR REPLACE FUNCTION public.graduation_class_year()
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select coalesce(
    nullif(current_setting('gsu.graduation_class_year', true), '')::int,
    (select value::int from public.app_settings where key = 'graduation_class_year'),
    2026
  )
$function$;

CREATE OR REPLACE FUNCTION public.guard_announcement_audience()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ declare v_role text; v_dept text; v_level text; v_faculty text; begin select p.role, p.department, p.level into v_role, v_dept, v_level from public.profiles p where p.id = auth.uid(); if public.is_founder() or v_role = 'admin' then return new; end if; if v_role in ('lecturer','staff') then if new.audience_kind = 'school' then new.audience_value := null; elsif new.audience_kind = 'department' then new.audience_value := v_dept; elsif new.audience_kind = 'faculty' then select d.faculty into v_faculty from public.departments d where d.name = v_dept; new.audience_value := v_faculty; end if; return new; end if; if v_role in ('class_rep','classRep') then if new.audience_kind = 'level' then new.audience_value := v_level; elsif new.audience_kind = 'department' then new.audience_value := v_dept; elsif new.audience_kind = 'faculty' then select d.faculty into v_faculty from public.departments d where d.name = v_dept; new.audience_value := v_faculty; elsif new.audience_kind = 'school' then new.audience_value := null; else raise exception 'Choose a valid audience'; end if; return new; end if; if v_role in ('dept_helper','deptHelper') then if new.audience_kind = 'level' then new.audience_value := coalesce(nullif(new.audience_value,''), v_level); elsif new.audience_kind = 'department' then new.audience_value := v_dept; elsif new.audience_kind = 'faculty' then select d.faculty into v_faculty from public.departments d where d.name = v_dept; new.audience_value := v_faculty; elsif new.audience_kind = 'school' then new.audience_value := null; else raise exception 'Choose a valid audience'; end if; return new; end if; raise exception 'Your account cannot post notices'; end; $function$;

-- guard_announcement_scope is defined but no trigger in production uses it.
-- See 08_triggers.sql: announcements carry announcements_audience_guard and
-- announcements_prepare only.
CREATE OR REPLACE FUNCTION public.guard_announcement_scope()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare r text;
begin
  select p.role into r from public.profiles p where p.id = new.author_id;
  if new.scope = 'All GSU' and coalesce(r,'') not in ('admin','lecturer') then
    raise exception 'Only admins and lecturers can post to All GSU';
  end if;
  return new;
end $function$;

CREATE OR REPLACE FUNCTION public.guard_call_update()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
  if current_user in ('authenticated','anon') then
    if new.id is distinct from old.id or new.caller_id is distinct from old.caller_id
       or new.receiver_id is distinct from old.receiver_id or new.created_at is distinct from old.created_at then
      raise exception 'You cannot change these call fields';
    end if;
  end if;
  return new;
end;
$function$;

CREATE OR REPLACE FUNCTION public.guard_confession_update()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
  if current_user in ('authenticated','anon') and not public.is_admin() then
    if new.id is distinct from old.id or new.content is distinct from old.content or new.status is distinct from old.status
       or new.author_id is distinct from old.author_id or new.created_at is distinct from old.created_at then
      raise exception 'You can only upvote confessions';
    end if;
  end if;
  return new;
end;
$function$;

CREATE OR REPLACE FUNCTION public.guard_custom_group_creation()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ declare v_role text; v_recent integer; v_name text; begin if not coalesce(new.is_group, false) then return new; end if; if coalesce(new.group_type, '') <> 'custom' then return new; end if; select role into v_role from public.profiles where id = new.created_by; if v_role = 'admin' or public.is_founder() then return new; end if; v_name := lower(btrim(coalesce(new.name, ''))); if v_name ~ '(gsu[[:space:]]*connect|gsu[[:space:]]*official|official[[:space:]]*gsu|(^|[^a-z])admin([^a-z]|$)|moderator|support|security)' then raise exception 'That name looks official. Choose a name clearly tied to your own group.'; end if; select count(*) into v_recent from public.chats where created_by = new.created_by and is_group and group_type = 'custom' and created_at > now() - interval '24 hours'; if v_recent >= 2 then raise exception 'You can create 2 groups a day. Try again tomorrow.'; end if; return new; end; $function$;

CREATE OR REPLACE FUNCTION public.guard_event_department()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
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
$function$;

CREATE OR REPLACE FUNCTION public.guard_group_capacity()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
$function$;

CREATE OR REPLACE FUNCTION public.guard_message_update()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
  if current_user in ('authenticated', 'anon') and not public.is_admin() then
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
  return new;
end;
$function$;

CREATE OR REPLACE FUNCTION public.guard_moment_insert()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$ begin if new.duration_seconds > 60 then raise exception 'Moments can be at most 60 seconds long'; end if; new.expires_at := now() + interval '24 hours'; return new; end; $function$;

CREATE OR REPLACE FUNCTION public.guard_poll_update()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
  if current_user in ('authenticated','anon') then
    if new.id is distinct from old.id or new.chat_id is distinct from old.chat_id
       or new.created_by is distinct from old.created_by or new.created_at is distinct from old.created_at then
      raise exception 'You cannot change these poll fields';
    end if;
    if old.created_by is distinct from auth.uid()
       and (new.question is distinct from old.question or new.message_id is distinct from old.message_id) then
      raise exception 'You can only vote on this poll';
    end if;
  end if;
  return new;
end;
$function$;

CREATE OR REPLACE FUNCTION public.guard_profile_update()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
  if current_user in ('authenticated', 'anon') then
    if new.id is distinct from old.id or new.role is distinct from old.role or new.status is distinct from old.status
       or new.matric_no is distinct from old.matric_no or new.staff_id is distinct from old.staff_id
       or new.email is distinct from old.email or new.assigned_reviewer_id is distinct from old.assigned_reviewer_id
       or new.rejection_reason is distinct from old.rejection_reason
       or new.last_reminder_at is distinct from old.last_reminder_at
       or new.created_at is distinct from old.created_at
       or new.department is distinct from old.department
       or new.level is distinct from old.level
       or new.grad_year is distinct from old.grad_year
       or new.is_alumni is distinct from old.is_alumni
       or new.is_exempt is distinct from old.is_exempt
       or new.verify_deadline is distinct from old.verify_deadline
       or new.alumni_verified_at is distinct from old.alumni_verified_at
       or new.expires_at is distinct from old.expires_at
       or new.anonymized_at is distinct from old.anonymized_at then
      raise exception 'You cannot change protected profile fields';
    end if;
    -- Approved users cannot change their verified name (identity checked at approval).
    if old.status = 'approved' and new.full_name is distinct from old.full_name and not public.is_admin() then
      raise exception 'You cannot change your name after approval';
    end if;
  end if;
  return new;
end;
$function$;

CREATE OR REPLACE FUNCTION public.guard_status_update()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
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
$function$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_req text := lower(coalesce(nullif(btrim(m->>'requested_role'), ''), nullif(btrim(m->>'role'), ''), 'student'));
  v_role text := case when v_req in ('student', 'staff', 'lecturer') then v_req else 'student' end;
  v_matric text := nullif(btrim(m->>'matric_no'), '');
  v_staff text := nullif(btrim(m->>'staff_id'), '');
  v_phone text := nullif(public.norm_phone(m->>'phone'), '');
  v_recovery text := lower(nullif(btrim(m->>'recovery_email'), ''));
  v_level text := nullif(btrim(m->>'level'), '');
  v_is_grad boolean := coalesce(nullif(btrim(m->>'is_graduate'), '')::boolean, false);
  v_grad_year_text text := nullif(btrim(m->>'graduation_class_year'), '');
  v_grad_year int := case when v_grad_year_text ~ '^[0-9]{4}$' then v_grad_year_text::int else null end;
begin
  if v_recovery is null or v_recovery !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' or length(v_recovery) > 120 then
    raise exception 'A valid email address is required';
  end if;

  -- Graduates: validate the fixed previous-session class year and store the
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

  insert into public.profiles (id, full_name, role, status, matric_no, staff_id, department, level, email, phone)
  values (new.id, coalesce(nullif(btrim(m->>'full_name'), ''), 'New user'), v_role, 'pending', v_matric, v_staff,
          nullif(btrim(m->>'department'), ''), v_level, new.email, v_phone);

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

CREATE OR REPLACE FUNCTION public.has_verified_recovery(u uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select exists (select 1 from phase1_private.verified_recovery where user_id = u)
$function$;

CREATE OR REPLACE FUNCTION public.identifier_available(lookup_type text, value text)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_clean text := btrim(coalesce(value, ''));
begin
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
$function$;

CREATE OR REPLACE FUNCTION public.increment_downloads(rid uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$begin if not public.is_approved() then raise exception 'Approved account required'; end if; perform phase1_private.increment_downloads($1); end$function$;

CREATE OR REPLACE FUNCTION public.is_admin()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$ select (public.is_approved() and exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')) or public.is_founder() $function$;

CREATE OR REPLACE FUNCTION public.is_approved()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 select public.active_app_session() and exists(select from public.profiles where id=auth.uid() and status='approved' and (expires_at is null or expires_at>now()))
$function$;

CREATE OR REPLACE FUNCTION public.is_blocked_between(p_a uuid, p_b uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$begin if not public.is_approved() then return false; end if; return phase1_private.is_blocked_between($1,$2); end$function$;

CREATE OR REPLACE FUNCTION public.is_chat_member(cid uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$begin if public.elevated_workspace_access() then return true; end if; if not public.is_approved() then return false; end if; return phase1_private.is_chat_member($1); end$function$;

CREATE OR REPLACE FUNCTION public.is_chat_owner(cid uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$begin if public.elevated_workspace_access() then return true; end if; if not public.is_approved() then return false; end if; return phase1_private.is_chat_owner($1); end$function$;

CREATE OR REPLACE FUNCTION public.is_founder()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$ select public.is_approved() and exists (select 1 from phase1_private.app_owner where account = auth.uid()) $function$;

CREATE OR REPLACE FUNCTION public.is_privileged()
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$begin if public.elevated_workspace_access() then return true; end if; if not public.is_approved() then return false; end if; return phase1_private.is_privileged(); end$function$;

CREATE OR REPLACE FUNCTION public.issue_entry_invite()
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare d text;t uuid:=gen_random_uuid();begin
 select department into d from public.profiles where id=auth.uid() and role='class_rep' and public.is_approved();
 if nullif(btrim(d),'') is null then raise exception 'Approved class rep required'; end if;
 insert into phase1_private.rep_invites values(auth.uid(),t,d,now()+interval '7 days') on conflict(rep) do update set token=t,dept=d,expires=excluded.expires;return t;
end $function$;

CREATE OR REPLACE FUNCTION public.issue_staff_email(u uuid, mail text, token_hash text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$declare d text;begin
 d:=phase1_private.staff_applicant(u);mail:=lower(trim(mail));if mail is null or length(mail)>120 or mail !~ '^[a-z0-9][a-z0-9._+-]*@gsu[.]edu[.]ng$' or token_hash is null or token_hash !~ '^[a-f0-9]{64}$' then raise exception 'Invalid staff address';end if;
 if exists(select from phase1_private.staff_email where account=u and confirmed) then raise exception 'Staff email already confirmed';end if;
 perform pg_advisory_xact_lock(hashtext(mail));delete from phase1_private.staff_mail_limits where sent<now()-interval '1 day';
 if exists(select from phase1_private.staff_mail_limits where (account=u or address=mail) and sent>now()-interval '1 minute') or (select count(*) from phase1_private.staff_mail_limits where account=u)>=4 or (select count(*) from phase1_private.staff_mail_limits where address=mail)>=4 then raise exception 'Email request limit reached';end if;
 insert into phase1_private.staff_mail_limits values(u,mail,now());insert into phase1_private.staff_email values(u,mail,d,token_hash,now()+interval '20 minutes',false) on conflict(account) do update set address=mail,department=d,digest=token_hash,expires=excluded.expires,confirmed=false;end$function$;

CREATE OR REPLACE FUNCTION public.level_label(p_grad integer, p_dur integer, p_session integer)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  select case when p_grad < p_session then 'Class of ' || p_grad
              else greatest(100, (p_dur - (p_grad - p_session)) * 100)::text end;
$function$;

CREATE OR REPLACE FUNCTION public.list_anonymous_comment_review(p_post uuid DEFAULT NULL::uuid)
 RETURNS TABLE(id uuid, post_id uuid, body text, status text, created_at timestamp with time zone, open_reports bigint, report_reasons text[])
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
end $function$;

CREATE OR REPLACE FUNCTION public.list_anonymous_comments(p_post uuid, p_before_time timestamp with time zone DEFAULT NULL::timestamp with time zone, p_before_id uuid DEFAULT NULL::uuid)
 RETURNS TABLE(id uuid, body text, status text, created_at timestamp with time zone, alias text, parent_id uuid, parent_alias text, mine boolean)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
end $function$;

CREATE OR REPLACE FUNCTION public.list_confession_reports()
 RETURNS TABLE(id uuid, post_id uuid, reason text, details text, status text, created_at timestamp with time zone, report_count bigint, post_text text, post_status text, post_author uuid)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$ begin if not public.is_admin() then raise exception 'Moderator access required'; end if; return query select r.id, r.post_id, r.reason, r.details, r.status, r.created_at, count(*) over (partition by r.post_id) as report_count, c.content, c.status, c.author_id from phase1_private.confession_reports r join public.confessions c on c.id = r.post_id where r.status = 'open' order by r.created_at desc; end; $function$;

CREATE OR REPLACE FUNCTION public.list_departments()
 RETURNS TABLE(name text, faculty text, duration_years integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select d.name, d.faculty, d.duration_years from public.departments d order by d.faculty, d.name;
$function$;

CREATE OR REPLACE FUNCTION public.manage_rep_invite(rep_id uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$declare d text;t uuid:=gen_random_uuid();begin
 if not public.elevated_workspace_access() then raise exception 'Not authorized';end if;
 select department into strict d from public.profiles where id=rep_id and role='class_rep' and status='approved' and (expires_at is null or expires_at>now()) and nullif(trim(department),'') is not null;
 insert into phase1_private.rep_invites values(rep_id,t,d,now()+interval '7 days') on conflict(rep) do update set token=t,dept=d,expires=excluded.expires;
 insert into phase1_private.account_overrides(actor,target,prior,decision,reason) values(auth.uid(),rep_id,'approved','replace_invite','Department invite replaced');return t;end$function$;

CREATE OR REPLACE FUNCTION public.my_chat_invites()
 RETURNS TABLE(id uuid, chat_id uuid, chat_name text, inviter_name text, created_at timestamp with time zone)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select ci.id, ci.chat_id, coalesce(c.name, ''), coalesce(p.full_name, ''), ci.created_at
  from public.chat_invites ci
  left join public.chats c on c.id = ci.chat_id
  left join public.profiles p on p.id = ci.invited_by
  where ci.user_id = auth.uid() and ci.status = 'pending'
  order by ci.created_at desc
  limit 20
$function$;

CREATE OR REPLACE FUNCTION public.my_confessions()
 RETURNS TABLE(id uuid, content text, status text, created_at timestamp with time zone, post_as text, media_url text, media_type text, expires_at timestamp with time zone)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$ begin if not public.is_approved() then raise exception 'Approved account required'; end if; return query select c.id, c.content, c.status, c.created_at, c.post_as, c.media_url, c.media_type, c.expires_at from public.confessions c where c.author_id = auth.uid() order by c.created_at desc; end; $function$;

CREATE OR REPLACE FUNCTION public.my_dms()
 RETURNS TABLE(chat_id uuid, other_id uuid, other_name text, other_role text, last_at timestamp with time zone)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$begin if not public.is_approved() then raise exception 'Approved account required'; end if; return query select * from phase1_private.my_dms(); end$function$;

CREATE OR REPLACE FUNCTION public.my_recovery_status()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$;

CREATE OR REPLACE FUNCTION public.my_role()
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select role from public.profiles where id = auth.uid() and status = 'approved';
$function$;

CREATE OR REPLACE FUNCTION public.my_staff_vouches()
 RETURNS TABLE(request_id uuid, applicant_name text, department text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$select v.request_id,p.full_name,p.department from phase1_private.staff_vouches v join public.profiles p on p.id=v.applicant where public.is_approved() and v.witness=auth.uid() and v.decision='requested' and p.status in ('pending','rejected') and v.department=lower(trim(p.department)) and phase1_private.witness_ok(auth.uid(),v.department) order by v.requested_at$function$;

CREATE OR REPLACE FUNCTION public.norm_hash(txt text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  select encode(sha256(convert_to(lower(btrim(txt)), 'UTF8')), 'hex');
$function$;

CREATE OR REPLACE FUNCTION public.norm_phone(txt text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  select case
    when digits ~ '^0' then '234' || substr(digits, 2)
    else digits
  end
  from (select regexp_replace(coalesce(btrim(txt), ''), '\D', '', 'g') as digits) s;
$function$;

CREATE OR REPLACE FUNCTION public.notice_author_department(p_author uuid)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ select coalesce((select department from public.profiles where id = p_author), ''); $function$;

CREATE OR REPLACE FUNCTION public.notice_needs_review(p_role text, p_kind text)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
AS $function$ select case when p_role in ('admin','lecturer','staff') then false when p_role = 'dept_helper' then coalesce(p_kind,'') in ('faculty','school') when p_role = 'class_rep' then coalesce(p_kind,'') in ('department','faculty','school') else true end; $function$;

CREATE OR REPLACE FUNCTION public.nudge_pending_signup(target uuid)
 RETURNS timestamp with time zone
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
end $function$;

CREATE OR REPLACE FUNCTION public.on_message_insert()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ declare existing text; merged text; preview text; begin if new.content like '__GSU_META__:%' then begin preview := substring(new.content from 14)::jsonb->>'text'; exception when others then preview := null; end; preview := coalesce(nullif(preview, ''), 'New message'); else preview := coalesce(nullif(new.content, ''), '[' || coalesce(new.media_type, 'file') || ']'); end if; preview := left(preview, 200); select last_message into existing from public.chats where id = new.chat_id; if existing is not null and (existing like '__GSU_META__:%' or existing like '{\"__gsu\":1%') then merged := jsonb_set(coalesce(nullif(regexp_replace(existing, '^__GSU_META__:', ''), '')::jsonb, '{}'::jsonb), '{lastMessageText}', to_jsonb(preview), true)::text; merged := '__GSU_META__:' || merged; else merged := preview; end if; update public.chats set last_message = merged, last_message_at = new.created_at where id = new.chat_id; update public.chat_members set unread_count = coalesce(unread_count, 0) + 1 where chat_id = new.chat_id and user_id <> new.sender_id; return new; end; $function$;

CREATE OR REPLACE FUNCTION public.open_view_once_message(p_message_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$begin if not public.is_approved() then raise exception 'Approved account required'; end if; perform phase1_private.open_view_once_message($1); end$function$;

CREATE OR REPLACE FUNCTION public.prepare_announcement()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ begin if public.notice_needs_review(new.author_role, new.audience_kind) then new.status := 'pending'; new.submitted_at := coalesce(new.submitted_at, now()); new.decided_by := null; new.decided_by_name := null; new.decided_by_role := null; new.decided_at := null; new.decline_reason := null; else new.status := 'approved'; new.decided_at := coalesce(new.decided_at, now()); end if; return new; end; $function$;

CREATE OR REPLACE FUNCTION public.prepare_message()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if auth.uid() is not null then new.sender_id := auth.uid(); end if;
  if (select count(*) from public.messages where sender_id = new.sender_id and created_at > now() - interval '1 minute') >= 20 then
    raise exception 'You are sending too fast. Wait a moment.';
  end if;
  return new;
end;
$function$;

CREATE OR REPLACE FUNCTION public.protect_founder_account()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ begin if exists (select 1 from phase1_private.app_owner where account = old.id) then if new.role is distinct from old.role or new.status not in ('approved') then raise exception 'The founder account cannot be demoted, suspended or removed'; end if; end if; return new; end; $function$;

CREATE OR REPLACE FUNCTION public.report_anonymous_comment(p_comment uuid, p_reason text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
end $function$;

CREATE OR REPLACE FUNCTION public.report_confession(p_post uuid, p_reason text DEFAULT 'other'::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ declare v_count int; begin if not public.is_approved() then raise exception 'Approved account required'; end if; if not exists (select 1 from public.confessions c where c.id = p_post) then raise exception 'That post no longer exists'; end if; insert into phase1_private.confession_reports (post_id, reporter_id, reason, details) values (p_post, auth.uid(), left(coalesce(p_reason,'other'),40), null) on conflict (post_id, reporter_id) do nothing; select count(*) into v_count from phase1_private.confession_reports where post_id = p_post and status = 'open'; if v_count >= 3 then update public.confessions set status = 'hidden' where id = p_post and status = 'approved'; end if; end $function$;

CREATE OR REPLACE FUNCTION public.request_recovery_email(u uuid, mail text, token_hash text, ip_hash text DEFAULT ''::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
end $function$;

CREATE OR REPLACE FUNCTION public.request_staff_vouch(w uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$declare d text;begin if not public.active_app_session() then raise exception 'Sign in required';end if;d:=phase1_private.staff_applicant(auth.uid());if w=auth.uid() or not phase1_private.witness_ok(w,d) then raise exception 'Choose verified staff in your department';end if;
 perform pg_advisory_xact_lock(hashtext(w::text));delete from phase1_private.vouch_limits where sent<now()-interval '1 day';
 if exists(select from phase1_private.vouch_limits where applicant=auth.uid()) or (select count(*) from phase1_private.vouch_limits where witness=w)>=10 then raise exception 'Request limit reached. Try another verification method.';end if;
 insert into phase1_private.vouch_limits(applicant,witness) values(auth.uid(),w);
 insert into phase1_private.staff_vouches(applicant,witness,department) values(auth.uid(),w,d) on conflict(applicant) do update set request_id=gen_random_uuid(),witness=w,department=d,decision='requested',requested_at=now();end$function$;

CREATE OR REPLACE FUNCTION public.resolve_login(identifier text)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select l.auth_email from public.public_lookups l
  where length(btrim(identifier)) between 3 and 120
    and l.lookup_type in ('matric', 'staff_id')
    and l.hash_id = public.norm_hash(btrim(identifier))
  limit 1
$function$;

CREATE OR REPLACE FUNCTION public.resolve_password_reset_recovery_email(p_email text)
 RETURNS TABLE(auth_email text, recovery_email text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$;

CREATE OR REPLACE FUNCTION public.resubmit_signup()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$begin if not public.active_app_session() then raise exception 'Approved account required'; end if; perform phase1_private.resubmit_signup(); end$function$;

CREATE OR REPLACE FUNCTION public.reveal_anonymous_comment_author(p_comment uuid, p_reason text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_author uuid;
begin
  if not public.is_admin() then raise exception 'Admin account required'; end if;
  if p_reason not in ('credible_threat','harassment_or_doxxing','minor_safety','other_serious_safety','other') then
    raise exception 'A safety reason is required';
  end if;
  select c.author_id into v_author from phase1_private.confession_comments c where c.id = p_comment;
  if v_author is null then raise exception 'Comment not found'; end if;
  insert into phase1_private.confession_comment_reveals (comment_id, admin_id, reason)
  values (p_comment, auth.uid(), p_reason);
  return v_author;
end $function$;

CREATE OR REPLACE FUNCTION public.reveal_confession_author(cid uuid, safety_reason text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare author uuid;
begin
  if not coalesce(public.is_admin(), false) then
    raise exception 'Authorized admin required' using errcode = '42501';
  end if;
  if safety_reason is null or safety_reason not in ('credible_threat', 'harassment_or_doxxing', 'minor_safety', 'other_serious_safety') then
    raise exception 'Select a serious safety reason' using errcode = '22023';
  end if;
  select c.author_id into author from public.confessions c where c.id = cid;
  if not found or author is null then return null; end if;
  insert into phase1_private.confession_author_access_log (confession_id, reviewer_id, reason)
  values (cid, auth.uid(), safety_reason);
  return author;
end;
$function$;

CREATE OR REPLACE FUNCTION public.review_announcement(p_id uuid, p_decision text, p_note text DEFAULT NULL::text)
 RETURNS announcements
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ declare n public.announcements; me record; begin if p_decision not in ('approve','decline') then raise exception 'Invalid decision'; end if; select * into n from public.announcements where id = p_id for update; if not found then raise exception 'Notice not found'; end if; if n.status <> 'pending' then raise exception 'This notice is not awaiting review'; end if; if not public.can_review_notice(n.audience_kind, n.audience_value, public.notice_author_department(n.author_id)) then raise exception 'You cannot review this notice'; end if; select full_name, role into me from public.profiles where id = auth.uid(); update public.announcements set status = case when p_decision = 'approve' then 'approved' else 'declined' end, decided_by = auth.uid(), decided_by_name = me.full_name, decided_by_role = me.role, decided_at = now(), decline_reason = case when p_decision = 'decline' then left(coalesce(p_note,''), 280) else null end where id = p_id returning * into n; return n; end; $function$;

CREATE OR REPLACE FUNCTION public.review_anonymous_comment(p_comment uuid, p_decision text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if not public.is_admin() then raise exception 'Admin account required'; end if;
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
end $function$;

CREATE OR REPLACE FUNCTION public.review_confession(p_post uuid, p_decision text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ begin if not public.is_admin() then raise exception 'Moderator access required'; end if; if p_decision not in ('approve','remove') then raise exception 'Unknown decision'; end if; update public.confessions set status = case when p_decision = 'approve' then 'approved' else 'removed' end where id = p_post; update phase1_private.confession_reports set status = 'resolved' where post_id = p_post and status = 'open'; end; $function$;

CREATE OR REPLACE FUNCTION public.review_proof_path(target uuid)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 select id_card_path from public.profiles where id=target and public.can_review(target)
$function$;

CREATE OR REPLACE FUNCTION public.review_signup(target uuid, new_status text, reason text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare old_status text;
begin
 select status into strict old_status from public.profiles where id=target for update;
 if new_status='suspended' then
   if not coalesce(public.is_admin(),false) or target=auth.uid() then raise exception 'Admin verification required'; end if;
 elsif old_status='suspended' and new_status='approved' and public.is_admin() and target<>auth.uid() then
   if not exists(select from phase1_private.pre_suspension where user_id=target and was_approved) then new_status:='pending'; end if;
 elsif new_status='pending' and old_status in ('rejected','suspended') and public.is_admin() and target<>auth.uid() then null;
 elsif new_status is null or new_status not in ('approved','rejected') or not public.can_review(target) then raise exception 'Review not permitted'; end if;
 if new_status='approved' and old_status='pending' and not public.elevated_workspace_access() and exists(select from public.profiles p where p.id=target and p.role='student' and nullif(trim(p.staff_id),'') is null and not exists(select from phase1_private.cohorts c where c.user_id=p.id and c.level=p.level and c.department=lower(trim(p.department)))) then raise exception 'Confirm the student level before approval'; end if;
 if new_status='rejected' and nullif(trim(reason),'') is null then raise exception 'Give the applicant a rejection reason'; end if;
 update public.profiles set status=new_status, rejection_reason=case when new_status in ('rejected','suspended') then left(trim(reason),500) end, assigned_reviewer_id=auth.uid(),updated_at=now() where id=target;
end $function$;

-- rls_auto_enable is Supabase infrastructure, created by the platform's
-- `ensure_rls` event trigger rather than by this repository's migrations. It is
-- included for completeness; on a fresh project Supabase creates it for you.
CREATE OR REPLACE FUNCTION public.rls_auto_enable()
 RETURNS event_trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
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
$function$;

CREATE OR REPLACE FUNCTION public.search_people(q text)
 RETURNS TABLE(id uuid, full_name text, department text, level text, role text, photo_url text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$begin if not public.is_approved() then raise exception 'Approved account required'; end if; return query select * from phase1_private.search_people($1); end$function$;

CREATE OR REPLACE FUNCTION public.session_end_year()
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select coalesce((select nullif(btrim(value), '')::int from public.app_settings where key = 'current_session_end_year'),
                  extract(year from now())::int);
$function$;

CREATE OR REPLACE FUNCTION public.set_recovery_email(new_email text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$begin if not public.active_app_session() then raise exception 'Approved account required'; end if; perform phase1_private.set_recovery_email($1); end$function$;

CREATE OR REPLACE FUNCTION public.set_role(target uuid, new_role text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$begin if not public.is_admin() then raise exception 'Approved account required'; end if; perform phase1_private.set_role($1,$2); end$function$;

CREATE OR REPLACE FUNCTION public.staff_review_detail(target uuid)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$select case phase1_private.evidence(p)
 when 'Verified GSU staff email' then (select address from phase1_private.staff_email where account=p.id and confirmed)
 when 'Confirmed departmental vouch' then (select witness.full_name from phase1_private.staff_vouches v join public.profiles witness on witness.id=v.witness where v.applicant=p.id and decision='confirmed') end
 from public.profiles p where p.id=target and public.is_admin() and public.can_review(target)$function$;

CREATE OR REPLACE FUNCTION public.staff_review_method(target uuid)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$select phase1_private.evidence(p) from public.profiles p where id=target and public.can_review(target)$function$;

CREATE OR REPLACE FUNCTION public.staff_vouch_candidates()
 RETURNS TABLE(id uuid, full_name text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$declare d text;begin if not public.active_app_session() then raise exception 'Sign in required';end if;d:=phase1_private.staff_applicant(auth.uid());return query select p.id,p.full_name from public.profiles p where p.id<>auth.uid() and phase1_private.witness_ok(p.id,d) order by p.full_name;end$function$;

CREATE OR REPLACE FUNCTION public.start_dm(other uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$begin if not public.is_approved() then raise exception 'Approved account required'; end if; return phase1_private.start_dm($1); end$function$;

CREATE OR REPLACE FUNCTION public.submit_anonymous_comment(p_post uuid, p_body text, p_parent uuid DEFAULT NULL::uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
end $function$;

CREATE OR REPLACE FUNCTION public.sync_profile_cohort()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$;

CREATE OR REPLACE FUNCTION public.toggle_confession_upvote(p_confession_id uuid)
 RETURNS TABLE(upvoted boolean, upvote_count bigint)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$begin if not public.is_approved() then raise exception 'Approved account required'; end if; return query select * from phase1_private.toggle_confession_upvote($1); end$function$;

CREATE OR REPLACE FUNCTION public.toggle_message_reaction(p_message_id uuid, p_emoji text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$begin if not public.is_approved() then raise exception 'Approved account required'; end if; return phase1_private.toggle_message_reaction($1,$2); end$function$;

CREATE OR REPLACE FUNCTION public.toggle_message_star(p_message_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$begin if not public.is_approved() then return false; end if; return phase1_private.toggle_message_star($1); end$function$;

CREATE OR REPLACE FUNCTION public.touch_updated_at()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin new.updated_at := now(); return new; end;
$function$;

CREATE OR REPLACE FUNCTION public.update_own_pending_details(p_department text, p_level text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
end $function$;

CREATE OR REPLACE FUNCTION public.verify_alumni_account()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$begin if not public.active_app_session() then raise exception 'Approved account required'; end if; return phase1_private.verify_alumni_account(); end$function$;

CREATE OR REPLACE FUNCTION public.vote_on_poll(p_message_id uuid, p_option_index integer)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$begin if not public.is_approved() then raise exception 'Approved account required'; end if; perform phase1_private.vote_on_poll($1,$2); end$function$;
