-- Phase 1 baseline: privileges for anon, authenticated and service_role.
-- Source: information_schema.role_table_grants (tables and views) and
-- has_function_privilege (functions).
--
-- Function signatures are in 07_functions_public.sql and
-- 07_functions_private.sql. The statements below name functions without argument
-- types for readability; when applying this to a project, use the full signature
-- from those files, for example
--   grant execute on function public.can_access_chat(uuid) to authenticated;
--
-- Two things here are not what a reader would guess:
--
--   1. Table privileges are wide. anon holds INSERT/UPDATE/DELETE on most public
--      tables. That is not a hole: row level security is enabled on all 27 and
--      the workspace_gate RESTRICTIVE policy requires is_approved(), which is
--      always false without a JWT. The privileges are Supabase's default grants.
--      What matters is that RLS stays on. Keep the defaults, keep RLS.
--   2. Function privileges are narrow in the private schema and inconsistent in
--      public. The anon list is longer than it should be: several admin-shaped
--      functions are reachable by anon at the grant level and rely purely on
--      their internal is_admin() / is_approved() checks to refuse. That works,
--      but it is one forgotten check away from exposure, and Phase 1 should
--      revoke anon execute on the five flagged at the end of this file.

-- ---------------------------------------------------------------------------
-- Tables and views
-- ---------------------------------------------------------------------------
grant usage on schema public to anon, authenticated, service_role;

-- Production holds full DML grants for all three roles on the app tables. This
-- reproduces that in one statement.
grant select, insert, update, delete, truncate, references, trigger
  on all tables in schema public to anon, authenticated, service_role;

-- Exceptional cases, restoring production's narrower grants:
revoke all on public.account_recovery from anon;                          -- authenticated + service_role
revoke all on public.profiles from anon;                                  -- authenticated + service_role
revoke all on public.public_lookups from anon, authenticated;             -- service_role only
revoke all on public.password_reset_rate_limits from anon, authenticated; -- service_role only
revoke insert, update, delete, truncate, references, trigger
  on public.confession_upvotes, public.entry_changes from authenticated;  -- select only
revoke insert, update, delete, truncate, references, trigger
  on public.confession_upvote_counts, public.entry_review_queue, public.public_profiles
  from authenticated, anon;                                               -- views: select only

-- phase1_private: no table grants to anon or authenticated at all. Every
-- function that touches it is SECURITY DEFINER and owned by postgres.
revoke all on all tables in schema phase1_private from anon, authenticated;

-- ---------------------------------------------------------------------------
-- Functions in public, executable by authenticated (93 of 123)
-- ---------------------------------------------------------------------------
accept_chat_invite, active_app_session, admin_expire_user,
admin_set_alumni_exempt, admin_set_department, admin_set_session,
administrative_decision, answer_staff_vouch, can_access_chat,
can_invite_to_chat, can_post_chat, can_review, can_review_notice,
can_use_anonymous_pilot, check_own_entry, clear_id_card_on_approval,
confession_comment_counts, confirm_review_level, decline_chat_invite,
delete_message_for_everyone, delete_own_account, elevated_workspace_access,
entry_can_upload, entry_config, entry_invite_department, expire_stale_notices,
founder_account, get_confession_upvote_counts, get_my_account_status,
graduate_level_label, graduation_class_year, guard_announcement_audience,
guard_announcement_scope, guard_custom_group_creation, guard_event_department,
guard_group_capacity, guard_moment_insert, identifier_available,
increment_downloads, is_admin, is_approved, is_blocked_between,
is_chat_member, is_chat_owner, is_founder, is_privileged, issue_entry_invite,
list_anonymous_comment_review, list_anonymous_comments,
list_confession_reports, list_departments, manage_rep_invite,
my_chat_invites, my_confessions, my_dms, my_recovery_status, my_role,
my_staff_vouches, norm_phone, notice_author_department, notice_needs_review,
nudge_pending_signup, open_view_once_message, prepare_announcement,
protect_founder_account, report_anonymous_comment, report_confession,
request_staff_vouch, resolve_login, resubmit_signup,
reveal_anonymous_comment_author, reveal_confession_author,
review_announcement, review_anonymous_comment, review_confession,
review_proof_path, review_signup, search_people, session_end_year,
set_recovery_email, set_role, staff_review_detail, staff_review_method,
staff_vouch_candidates, start_dm, submit_anonymous_comment,
toggle_confession_upvote, toggle_message_reaction, toggle_message_star,
update_own_pending_details, verify_alumni_account, vote_on_poll

-- The remaining 30 public functions are service_role only by grant:
-- add_creator_as_member, anonymize_expired_accounts, confirm_recovery_email,
-- consume_password_reset_rate_limit, consume_staff_email, delete_message_for_everyone
-- (function exists in both shapes above), dept_duration, entry_cleanup_ack,
-- entry_cleanup_batch, entry_cleanup_batch_approved, entry_orphan_batch,
-- grad_year_for, guard_call_update, guard_confession_update,
-- guard_message_update, guard_poll_update, guard_profile_update,
-- guard_status_update, handle_new_user, has_verified_recovery, issue_staff_email,
-- level_label, norm_hash, on_message_insert, prepare_message,
-- request_recovery_email, resolve_password_reset_recovery_email,
-- rls_auto_enable, sync_profile_cohort, touch_updated_at.
-- Anything without a grant here is not callable from the client at all.

-- ---------------------------------------------------------------------------
-- Functions in public, additionally executable by anon (29)
-- ---------------------------------------------------------------------------
active_app_session, can_review_notice, can_use_anonymous_pilot,
clear_id_card_on_approval, confession_comment_counts, entry_invite_department,
expire_stale_notices, guard_announcement_audience, guard_announcement_scope,
guard_custom_group_creation, guard_group_capacity, guard_moment_insert,
identifier_available, is_founder, list_anonymous_comment_review,
list_anonymous_comments, list_confession_reports, list_departments,
my_confessions, notice_author_department, notice_needs_review,
prepare_announcement, protect_founder_account, report_anonymous_comment,
report_confession, resolve_login, reveal_anonymous_comment_author,
review_announcement, review_anonymous_comment, review_confession,
session_end_year, submit_anonymous_comment

-- Phase 1 action: revoke anon execute on these five. They are admin or
-- approved-account operations whose anon reachability buys nothing.
--   reveal_confession_author, reveal_anonymous_comment_author,
--   report_confession, submit_anonymous_comment, list_confession_reports
-- The rest of the anon list is defensible: guard_* and prepare_* are trigger
-- functions that need to run for anon writes (support_requests), and
-- active_app_session / session_end_year / is_founder are safe predicates that
-- return false or a constant for anon.

-- ---------------------------------------------------------------------------
-- Functions in phase1_private
-- ---------------------------------------------------------------------------
grant usage on schema phase1_private to authenticated, anon;

-- 19 are executable by anon and authenticated, identical lists in production.
-- They are granted because they are wired to triggers on public.profiles,
-- public.chats or phase1_private.proof_cleanup, and the trigger runs as the
-- invoking role's privilege for the function lookup.
clear_referral, dispatch_proof_cleanup, entry_changed, evidence, guard_rejected_edit,
guard_staff_approval, immutable_owner, invalidate_confirmation,
invalidate_identity_confirmation, protect_owner, reset_staff,
revoke_suspended_sessions, staff, staff_applicant, staff_starts_pending,
tag_invited_applicant, validate_proof_link, witness_ok

-- The other 34 are service_role only by grant. In practice they are reached only
-- through SECURITY DEFINER wrappers in public, which execute as postgres. Keep it
-- that way: granting them to authenticated would let a client call the private
-- layer directly and skip the wrapper's access check.
