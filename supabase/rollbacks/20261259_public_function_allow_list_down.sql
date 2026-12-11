-- Rollback for 20261259_public_function_allow_list.sql.
--
-- Restores the grants as the chain left them before the allow-list: authenticated
-- on 136 functions, anon on 7, service_role untouched.
-- Grants only — no data change — so it is safe at any time.
--
-- This is not a return to 20261225's blanket grant. It re-grants the explicit
-- list the chain produced, which is what the app was running before the
-- allow-list was applied.

-- BEGIN GENERATED ALLOW-LIST (from supabase/access/function-grants.json)
do $rollback$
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
  fn record;
begin
  for fn in
    select p.oid::regprocedure::text as sig
      from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public'
       and p.prokind = 'f'
  loop
    if fn.sig = any (anon_allowed) then
      execute format('grant execute on function %s to anon', fn.sig);
    end if;
    if fn.sig = any (authenticated_allowed) then
      execute format('grant execute on function %s to authenticated', fn.sig);
    end if;
  end loop;
end
$rollback$;
-- END GENERATED ALLOW-LIST
