-- The public-function allow-list, and the proof that keeps it honest.
--
-- 20261225_anon_execute_lockdown.sql granted EXECUTE on every public function to
-- `authenticated` and revoked it from `anon`, with a six-name exception list.
-- Written as a deny-list over whatever pg_proc happened to contain, it granted
-- every function added afterwards by default and undid the explicit revokes from
-- 20261125_verified_recovery_email.sql. That is how 62 migrations
-- could compose into a state where request_recovery_email(uuid,text,text,text)
-- was callable by any signed-in account.
--
-- This file inverts the default. The client surface is an explicit list,
-- generated from supabase/access/function-grants.json (one row per function,
-- with its guard and its call sites), and everything else in `public` ends with
-- no client grant. A new function is not on the list until someone adds it to
-- the manifest, which is a review.
--
-- Rules this file establishes:
--   * no `grant ... to public` in supabase/migrations/;
--   * no dynamic grant loops (scripts/check-function-grants.mjs rejects them);
--   * trigger functions and internal workers are not client API;
--   * service_role keeps exactly what it holds, because revoking from PUBLIC
--     would otherwise silently take it from the Edge Functions;
--   * the file validates before it changes anything, and proves the final ACL
--     before it commits. A typo fails the migration, not the app.
--
-- It is convergent, not additive: it reads pg_proc, sets the final ACL, then
-- asserts it. Against the live database, which already carries the manual
-- revokes for the recovery and staff RPCs, it changes nothing.
--
-- Rollback: supabase/rollbacks/20261259_public_function_allow_list_down.sql,
-- which restores the grants the chain produced before this file: authenticated
-- on 136 functions, anon on 7.

-- BEGIN GENERATED ALLOW-LIST (from supabase/access/function-grants.json)
do $allowlist$
declare
  anon_allowed text[] := array[
    'entry_config()',
    'entry_invite_department(uuid)',
    'identifier_available(text,text)',
    'list_departments()',
    'record_funnel_events(jsonb)',
    'resolve_login(text)',
    'session_end_year()'
  ];
  authenticated_allowed text[] := array[
    'accept_chat_invite(uuid)',
    'acknowledge_notice(uuid)',
    'active_app_session()',
    'add_personal_schedule_entry(text,text,text,date,text,text,text)',
    'admin_expire_user(uuid)',
    'admin_set_alumni_exempt(uuid,boolean)',
    'admin_set_department(uuid,text)',
    'admin_set_session(integer)',
    'administrative_decision(uuid,text,text)',
    'answer_staff_vouch(uuid,boolean)',
    'campus_cohort_leaderboard(date)',
    'can_access_chat(uuid)',
    'can_assign_role(uuid,uuid,text)',
    'can_invite_to_chat(uuid,uuid)',
    'can_manage_user(uuid,uuid)',
    'can_moderate_user(uuid,uuid)',
    'can_post_chat(uuid)',
    'can_read_confession(uuid)',
    'can_review_notice(text,text,text)',
    'can_review_scoped_item(text,text,text,text)',
    'can_review(uuid)',
    'can_submit_notice()',
    'can_use_anonymous_pilot()',
    'check_own_entry()',
    'client_errors_recent(integer)',
    'confession_comment_counts(uuid[])',
    'confirm_review_level(uuid,text)',
    'decline_chat_invite(uuid)',
    'delete_message_for_everyone(uuid)',
    'delete_own_account()',
    'delete_personal_schedule_entry(uuid)',
    'disable_push_device(text)',
    'effective_roles(uuid)',
    'elevated_workspace_access()',
    'ensure_dept_chat()',
    'entry_can_upload(text)',
    'entry_config()',
    'entry_invite_department(uuid)',
    'event_rsvp_counts(uuid[])',
    'expire_stale_notices()',
    'founder_account()',
    'get_confession_upvote_counts(uuid[])',
    'get_my_account_status()',
    'get_post_poll_results(uuid[])',
    'gist_unmask_log(integer)',
    'grant_role(uuid,text,text,text,timestamp with time zone,text)',
    'guard_announcement_audience()',
    'guard_announcement_scope()',
    'guard_call_update()',
    'guard_confession_update()',
    'guard_custom_group_creation()',
    'guard_event_department()',
    'guard_group_capacity()',
    'guard_id_card_path_insert()',
    'guard_id_card_path()',
    'guard_message_update()',
    'guard_moment_insert()',
    'guard_poll_update()',
    'guard_profile_update()',
    'guard_role_grant()',
    'guard_status_update()',
    'has_capability(text,text,text,uuid)',
    'identifier_available(text,text)',
    'increment_downloads(uuid)',
    'is_admin()',
    'is_approved()',
    'is_blocked_between(uuid,uuid)',
    'is_chat_member(uuid)',
    'is_chat_owner(uuid)',
    'is_founder()',
    'is_privileged()',
    'issue_entry_invite()',
    'leave_custom_chat(uuid)',
    'list_anonymous_comment_review(uuid)',
    'list_anonymous_comments(uuid,timestamp with time zone,uuid)',
    'list_confession_reports()',
    'list_departments()',
    'list_personal_schedule()',
    'list_post_replies(uuid)',
    'manage_rep_invite(uuid)',
    'mark_notifications_read(uuid[])',
    'my_chat_invites()',
    'my_confessions()',
    'my_dms()',
    'my_event_rsvps()',
    'my_notification_preferences()',
    'my_recovery_status()',
    'my_role()',
    'my_staff_vouches()',
    'notice_ack_state(uuid[])',
    'notice_acknowledgers(uuid)',
    'notice_needs_review(text,text)',
    'notifications_page(integer,timestamp with time zone)',
    'notifications_unread_count()',
    'nudge_pending_signup(uuid)',
    'open_view_once_message(uuid)',
    'post_reply_counts(uuid[])',
    'record_campus_activity(date,text)',
    'record_funnel_events(jsonb)',
    'register_push_device(text,text,text)',
    'report_anonymous_comment(uuid,text)',
    'report_confession(uuid,text)',
    'request_staff_vouch(uuid)',
    'resolve_login(text)',
    'resubmit_signup()',
    'reveal_anonymous_comment_author(uuid,text)',
    'reveal_confession_author(uuid,text)',
    'review_announcement(uuid,text,text)',
    'review_anonymous_comment(uuid,text)',
    'review_confession(uuid,text)',
    'review_proof_path(uuid)',
    'review_scoped_item(text,uuid,text,text)',
    'review_signup(uuid,text,text)',
    'revoke_role_grant(uuid,text)',
    'scoped_publish_instant(uuid,text,text,text,text)',
    'search_people(text)',
    'session_end_year()',
    'set_notification_preferences(boolean,boolean,boolean,boolean,time without time zone,time without time zone,boolean)',
    'set_recovery_email(text)',
    'set_role(uuid,text)',
    'staff_review_detail(uuid)',
    'staff_review_method(uuid)',
    'staff_vouch_candidates()',
    'start_dm(uuid)',
    'submit_anonymous_comment(uuid,text,uuid)',
    'submit_chat_safety_report(uuid,text)',
    'submit_post_reply(uuid,text)',
    'toggle_confession_upvote(uuid)',
    'toggle_event_rsvp(uuid)',
    'toggle_message_reaction(uuid,text)',
    'toggle_message_star(uuid)',
    'toggle_post_reply_like(uuid)',
    'update_own_pending_details(text,text)',
    'verify_alumni_account()',
    'vote_on_poll(uuid,integer)',
    'vote_on_post_poll(uuid,integer)'
  ];
  service_role_kept text[] := array[
    'accept_chat_invite(uuid)',
    'active_app_session()',
    'add_creator_as_member()',
    'admin_expire_user(uuid)',
    'admin_set_alumni_exempt(uuid,boolean)',
    'admin_set_department(uuid,text)',
    'admin_set_session(integer)',
    'administrative_decision(uuid,text,text)',
    'anonymize_expired_accounts()',
    'answer_staff_vouch(uuid,boolean)',
    'campus_week_start(date)',
    'can_access_chat(uuid)',
    'can_assign_role(uuid,uuid,text)',
    'can_invite_to_chat(uuid,uuid)',
    'can_post_chat(uuid)',
    'can_review_notice(text,text,text)',
    'can_review(uuid)',
    'can_use_anonymous_pilot()',
    'check_own_entry()',
    'claim_review_decision_emails(integer)',
    'clear_id_card_on_approval()',
    'complete_review_decision_email(bigint,text,text)',
    'confession_author(uuid)',
    'confession_comment_counts(uuid[])',
    'confirm_recovery_email(uuid,text)',
    'confirm_review_level(uuid,text)',
    'consume_password_reset_rate_limit(text,text,integer,integer,integer)',
    'consume_reset_destination_limit(text,integer,integer)',
    'consume_staff_email(uuid,text)',
    'decline_chat_invite(uuid)',
    'delete_message_for_everyone(uuid)',
    'delete_own_account()',
    'dept_duration(text)',
    'elevated_workspace_access()',
    'ensure_dept_chat()',
    'entry_can_upload(text)',
    'entry_cleanup_ack(text[])',
    'entry_cleanup_batch_approved(integer)',
    'entry_cleanup_batch()',
    'entry_config()',
    'entry_invite_department(uuid)',
    'entry_orphan_batch(integer)',
    'expire_stale_notices()',
    'founder_account()',
    'get_confession_upvote_counts(uuid[])',
    'get_my_account_status()',
    'grad_year_for(text,integer,integer)',
    'graduate_level_label()',
    'graduation_class_year()',
    'guard_announcement_audience()',
    'guard_announcement_scope()',
    'guard_call_update()',
    'guard_confession_update()',
    'guard_custom_group_creation()',
    'guard_event_department()',
    'guard_group_capacity()',
    'guard_message_update()',
    'guard_moment_insert()',
    'guard_poll_update()',
    'guard_profile_update()',
    'guard_status_update()',
    'handle_new_user()',
    'has_verified_recovery(uuid)',
    'identifier_available(text,text)',
    'increment_downloads(uuid)',
    'is_admin()',
    'is_approved()',
    'is_blocked_between(uuid,uuid)',
    'is_chat_member(uuid)',
    'is_chat_owner(uuid)',
    'is_founder()',
    'is_privileged()',
    'issue_entry_invite()',
    'issue_staff_email(uuid,text,text)',
    'level_label(integer,integer,integer)',
    'list_anonymous_comment_review(uuid)',
    'list_anonymous_comments(uuid,timestamp with time zone,uuid)',
    'list_confession_reports()',
    'list_departments()',
    'manage_rep_invite(uuid)',
    'my_chat_invites()',
    'my_dms()',
    'my_recovery_status()',
    'my_role()',
    'my_staff_vouches()',
    'norm_hash(text)',
    'norm_phone(text)',
    'notice_author_department(uuid)',
    'notice_needs_review(text,text)',
    'nudge_pending_signup(uuid)',
    'on_announcement_award_points()',
    'on_message_insert()',
    'open_view_once_message(uuid)',
    'prepare_announcement()',
    'prepare_message()',
    'protect_founder_account()',
    'push_deliverable_devices(uuid[])',
    'report_anonymous_comment(uuid,text)',
    'report_confession(uuid,text)',
    'request_recovery_email(uuid,text,text,text)',
    'request_staff_vouch(uuid)',
    'resolve_login(text)',
    'resolve_password_reset_account(text)',
    'resolve_password_reset_recovery_email(text)',
    'resubmit_signup()',
    'reveal_anonymous_comment_author(uuid,text)',
    'reveal_confession_author(uuid,text)',
    'review_announcement(uuid,text,text)',
    'review_anonymous_comment(uuid,text)',
    'review_confession(uuid,text)',
    'review_decision_email_stats()',
    'review_proof_path(uuid)',
    'review_signup(uuid,text,text)',
    'rls_auto_enable()',
    'search_people(text)',
    'session_end_year()',
    'set_recovery_email(text)',
    'set_role(uuid,text)',
    'staff_review_detail(uuid)',
    'staff_review_method(uuid)',
    'staff_vouch_candidates()',
    'start_dm(uuid)',
    'submit_anonymous_comment(uuid,text,uuid)',
    'sync_profile_cohort()',
    'toggle_confession_upvote(uuid)',
    'toggle_message_reaction(uuid,text)',
    'toggle_message_star(uuid)',
    'touch_updated_at()',
    'update_own_pending_details(text,text)',
    'verify_alumni_account()',
    'vote_on_poll(uuid,integer)'
  ];
  fn record;
  bad text[];
begin
  -- 1. Validate before changing anything.
  select array_agg(name)
    into bad
    from unnest(anon_allowed || authenticated_allowed) as name
   where to_regprocedure(name) is null;
  if bad is not null then
    raise exception 'allow-list names % that do not exist in public', bad;
  end if;

  -- 2. Converge: nothing outside the list keeps a client grant.
  for fn in
    select p.oid::regprocedure::text as sig,
           has_function_privilege('service_role', p.oid, 'execute') as service_role_held
      from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public'
       and p.prokind = 'f'
  loop
    execute format('revoke all on function %s from public, anon, authenticated', fn.sig);
    if fn.service_role_held or fn.sig = any (service_role_kept) then
      execute format('grant execute on function %s to service_role', fn.sig);
    end if;
    if fn.sig = any (anon_allowed) then
      execute format('grant execute on function %s to anon', fn.sig);
    end if;
    if fn.sig = any (authenticated_allowed) then
      execute format('grant execute on function %s to authenticated', fn.sig);
    end if;
  end loop;

  -- 3. Prove it in the same transaction.
  select array_agg(p.oid::regprocedure::text order by 1)
    into bad
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public'
     and p.prokind = 'f'
     and p.oid::regprocedure::text <> all (anon_allowed || authenticated_allowed)
     and (has_function_privilege('anon', p.oid, 'execute')
       or has_function_privilege('authenticated', p.oid, 'execute'));
  if bad is not null then
    raise exception 'grant reconciliation failed: % still executable by a client role', bad;
  end if;

  select array_agg(name)
    into bad
    from unnest(anon_allowed) as name
   where not has_function_privilege('anon', to_regprocedure(name), 'execute');
  if bad is not null then
    raise exception 'grant reconciliation failed: anon cannot execute %', bad;
  end if;

  select array_agg(name)
    into bad
    from unnest(authenticated_allowed) as name
   where not has_function_privilege('authenticated', to_regprocedure(name), 'execute');
  if bad is not null then
    raise exception 'grant reconciliation failed: authenticated cannot execute %', bad;
  end if;

  -- 4. Nothing left on the default PUBLIC grant.
  select array_agg(p.oid::regprocedure::text order by 1)
    into bad
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public'
     and p.prokind = 'f'
     and coalesce(array_to_string(p.proacl, ''), '') = '';
  if bad is not null then
    raise exception 'grant reconciliation failed: % still carry the default PUBLIC grant', bad;
  end if;
end
$allowlist$;
-- END GENERATED ALLOW-LIST

comment on schema public is
  'Client-callable functions are an explicit allow-list: supabase/access/function-grants.json, applied by 20261259_public_function_allow_list.sql.';
