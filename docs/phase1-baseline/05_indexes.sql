-- Phase 1 baseline: indexes in production.
-- Source: pg_indexes (indexdef reproduced verbatim). 59 in `public`,
-- 37 in `phase1_private`.
--
-- Indexes that back a primary key or unique constraint appear both here and in
-- 04_constraints.sql. That is how PostgreSQL stores them; recreating a baseline
-- database from the constraint file alone is enough for those.

-- ---------------------------------------------------------------------------
-- public
-- ---------------------------------------------------------------------------

CREATE INDEX account_recovery_normalized_email_idx ON public.account_recovery USING btree (lower(btrim(email)));
CREATE UNIQUE INDEX account_recovery_pkey ON public.account_recovery USING btree (user_id);
CREATE UNIQUE INDEX announcements_pkey ON public.announcements USING btree (id);
CREATE UNIQUE INDEX app_settings_pkey ON public.app_settings USING btree (key);
CREATE UNIQUE INDEX calls_pkey ON public.calls USING btree (id);
CREATE INDEX idx_calls_caller_id ON public.calls USING btree (caller_id);
CREATE INDEX idx_calls_receiver_id ON public.calls USING btree (receiver_id);
CREATE UNIQUE INDEX chat_invites_chat_id_user_id_key ON public.chat_invites USING btree (chat_id, user_id);
CREATE UNIQUE INDEX chat_invites_pkey ON public.chat_invites USING btree (id);
CREATE INDEX idx_chat_invites_user_pending ON public.chat_invites USING btree (user_id, status);
CREATE UNIQUE INDEX chat_members_pkey ON public.chat_members USING btree (chat_id, user_id);
CREATE INDEX idx_chat_members_user_id ON public.chat_members USING btree (user_id);
-- One department chat per department, and one level chat per department and
-- cohort. `ensure_dept_chat` depends on these to make repeated inserts safe.
CREATE UNIQUE INDEX chats_dept_unique ON public.chats USING btree (lower(btrim(department))) WHERE (group_type = 'department'::text);
CREATE UNIQUE INDEX chats_level_cohort_idx ON public.chats USING btree (lower(btrim(department)), grad_year) WHERE (group_type = 'level'::text);
CREATE UNIQUE INDEX chats_pkey ON public.chats USING btree (id);
CREATE INDEX idx_chats_created_by ON public.chats USING btree (created_by);
CREATE UNIQUE INDEX confession_upvotes_pkey ON public.confession_upvotes USING btree (confession_id, user_id);
CREATE INDEX idx_confession_upvotes_user_id ON public.confession_upvotes USING btree (user_id);
CREATE UNIQUE INDEX confessions_pkey ON public.confessions USING btree (id);
CREATE INDEX idx_confessions_author_id ON public.confessions USING btree (author_id);
CREATE UNIQUE INDEX departments_name_key ON public.departments USING btree (name);
CREATE UNIQUE INDEX departments_pkey ON public.departments USING btree (id);
CREATE UNIQUE INDEX entry_changes_pkey ON public.entry_changes USING btree (user_id);
CREATE UNIQUE INDEX events_pkey ON public.events USING btree (id);
CREATE INDEX idx_events_created_by ON public.events USING btree (created_by);
CREATE INDEX funnel_events_created_at_idx ON public.funnel_events USING btree (created_at DESC);
CREATE INDEX funnel_events_event_idx ON public.funnel_events USING btree (event);
CREATE UNIQUE INDEX funnel_events_pkey ON public.funnel_events USING btree (id);
CREATE UNIQUE INDEX gpa_states_pkey ON public.gpa_states USING btree (user_id);
CREATE INDEX idx_lecturer_radars_chat_id ON public.lecturer_radars USING btree (chat_id);
CREATE INDEX idx_lecturer_radars_updated_by ON public.lecturer_radars USING btree (updated_by);
CREATE UNIQUE INDEX lecturer_radars_pkey ON public.lecturer_radars USING btree (id);
CREATE INDEX idx_marketplace_listings_seller_id ON public.marketplace_listings USING btree (seller_id);
CREATE UNIQUE INDEX marketplace_listings_pkey ON public.marketplace_listings USING btree (id);
CREATE UNIQUE INDEX message_reports_pkey ON public.message_reports USING btree (id);
CREATE INDEX idx_messages_chat_id_created_at_desc ON public.messages USING btree (chat_id, created_at DESC);
CREATE INDEX idx_messages_reply_to_id ON public.messages USING btree (reply_to_id);
CREATE INDEX idx_messages_sender_id ON public.messages USING btree (sender_id);
CREATE UNIQUE INDEX messages_pkey ON public.messages USING btree (id);
CREATE UNIQUE INDEX moments_pkey ON public.moments USING btree (id);
CREATE UNIQUE INDEX password_reset_rate_limits_pkey ON public.password_reset_rate_limits USING btree (key);
CREATE INDEX idx_polls_chat_id ON public.polls USING btree (chat_id);
CREATE INDEX idx_polls_created_by ON public.polls USING btree (created_by);
CREATE INDEX idx_polls_message_id ON public.polls USING btree (message_id);
CREATE UNIQUE INDEX polls_pkey ON public.polls USING btree (id);
CREATE INDEX idx_profiles_assigned_reviewer_id ON public.profiles USING btree (assigned_reviewer_id);
CREATE UNIQUE INDEX profiles_email_key ON public.profiles USING btree (email);
CREATE UNIQUE INDEX profiles_matric_no_key ON public.profiles USING btree (matric_no);
CREATE UNIQUE INDEX profiles_pkey ON public.profiles USING btree (id);
CREATE UNIQUE INDEX profiles_staff_id_key ON public.profiles USING btree (staff_id);
CREATE INDEX idx_public_lookups_owner_id ON public.public_lookups USING btree (owner_id);
CREATE UNIQUE INDEX public_lookups_pkey ON public.public_lookups USING btree (hash_id);
CREATE INDEX idx_resources_uploaded_by ON public.resources USING btree (uploaded_by);
CREATE UNIQUE INDEX resources_pkey ON public.resources USING btree (id);
CREATE INDEX idx_rides_errands_posted_by ON public.rides_errands USING btree (posted_by);
CREATE UNIQUE INDEX rides_errands_pkey ON public.rides_errands USING btree (id);
CREATE INDEX idx_statuses_user_id ON public.statuses USING btree (user_id);
CREATE UNIQUE INDEX statuses_pkey ON public.statuses USING btree (id);
CREATE UNIQUE INDEX support_requests_pkey ON public.support_requests USING btree (id);

-- ---------------------------------------------------------------------------
-- phase1_private
-- ---------------------------------------------------------------------------

CREATE UNIQUE INDEX account_overrides_pkey ON phase1_private.account_overrides USING btree (id);
CREATE UNIQUE INDEX app_owner_account_key ON phase1_private.app_owner USING btree (account);
CREATE UNIQUE INDEX app_owner_pkey ON phase1_private.app_owner USING btree (singleton);
CREATE UNIQUE INDEX cohorts_pkey ON phase1_private.cohorts USING btree (user_id);
CREATE UNIQUE INDEX confession_author_access_log_pkey ON phase1_private.confession_author_access_log USING btree (id);
CREATE UNIQUE INDEX confession_comment_reports_comment_id_reporter_id_key ON phase1_private.confession_comment_reports USING btree (comment_id, reporter_id);
CREATE UNIQUE INDEX confession_comment_reports_pkey ON phase1_private.confession_comment_reports USING btree (id);
CREATE UNIQUE INDEX confession_comment_reveals_pkey ON phase1_private.confession_comment_reveals USING btree (id);
CREATE UNIQUE INDEX confession_comments_pkey ON phase1_private.confession_comments USING btree (id);
CREATE INDEX confession_comments_post_idx ON phase1_private.confession_comments USING btree (post_id, created_at DESC, id DESC);
CREATE UNIQUE INDEX confession_reports_pkey ON phase1_private.confession_reports USING btree (id);
CREATE UNIQUE INDEX confession_reports_post_id_reporter_id_key ON phase1_private.confession_reports USING btree (post_id, reporter_id);
CREATE UNIQUE INDEX entry_referrals_pkey ON phase1_private.entry_referrals USING btree (applicant);
CREATE UNIQUE INDEX pre_suspension_pkey ON phase1_private.pre_suspension USING btree (user_id);
CREATE UNIQUE INDEX proof_audit_pkey ON phase1_private.proof_audit USING btree (id);
CREATE INDEX proof_audit_profile_idx ON phase1_private.proof_audit USING btree (profile_id, approved_at DESC);
CREATE UNIQUE INDEX proof_cleanup_pkey ON phase1_private.proof_cleanup USING btree (path);
CREATE UNIQUE INDEX recovery_challenges_pkey ON phase1_private.recovery_challenges USING btree (id);
CREATE INDEX recovery_challenges_user_idx ON phase1_private.recovery_challenges USING btree (user_id, consumed_at);
CREATE INDEX recovery_mail_limits_destination_idx ON phase1_private.recovery_mail_limits USING btree (destination, sent_at);
CREATE INDEX recovery_mail_limits_ip_idx ON phase1_private.recovery_mail_limits USING btree (ip_hash, sent_at);
CREATE INDEX recovery_mail_limits_sent_idx ON phase1_private.recovery_mail_limits USING btree (sent_at);
CREATE INDEX recovery_mail_limits_user_idx ON phase1_private.recovery_mail_limits USING btree (user_id, sent_at);
CREATE UNIQUE INDEX rep_invites_pkey ON phase1_private.rep_invites USING btree (rep);
CREATE UNIQUE INDEX rep_invites_token_key ON phase1_private.rep_invites USING btree (token);
CREATE UNIQUE INDEX staff_email_pkey ON phase1_private.staff_email USING btree (account);
-- One confirmed address per staff member, so a second account cannot claim a
-- verified GSU address that is already in use.
CREATE UNIQUE INDEX staff_one_confirmed_address ON phase1_private.staff_email USING btree (address) WHERE confirmed;
CREATE INDEX staff_mail_limits_sent ON phase1_private.staff_mail_limits USING btree (sent);
CREATE UNIQUE INDEX staff_verified_pkey ON phase1_private.staff_verified USING btree (account);
CREATE UNIQUE INDEX staff_vouches_pkey ON phase1_private.staff_vouches USING btree (applicant);
CREATE UNIQUE INDEX staff_vouches_request_id_key ON phase1_private.staff_vouches USING btree (request_id);
CREATE INDEX verified_recovery_email_idx ON phase1_private.verified_recovery USING btree (email);
CREATE UNIQUE INDEX verified_recovery_email_key ON phase1_private.verified_recovery USING btree (email);
CREATE INDEX verified_recovery_email_key_idx ON phase1_private.verified_recovery USING btree (email_key);
CREATE UNIQUE INDEX verified_recovery_email_key_key ON phase1_private.verified_recovery USING btree (email_key);
CREATE UNIQUE INDEX verified_recovery_pkey ON phase1_private.verified_recovery USING btree (user_id);
CREATE INDEX vouch_limit_window ON phase1_private.vouch_limits USING btree (sent);

-- Sequences were created at the top of 03_tables.sql because two table defaults
-- reference them. funnel_events_id_seq is owned by funnel_events.id but is NOT
-- wired as a DEFAULT on the column, which is why 03_tables.sql shows no default
-- there. Their start values are 1 with an increment of 1; the current values are
-- deliberately not exported.
