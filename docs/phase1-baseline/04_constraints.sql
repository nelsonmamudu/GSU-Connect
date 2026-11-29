-- Phase 1 baseline: constraints in `public` (85 total) and `phase1_private` (55).
-- Source: pg_constraint with pg_get_constraintdef. Primary keys, foreign keys,
-- unique and check constraints only; exclusion constraints: none.
--
-- The two partial unique indexes on `chats` are indexes rather than constraints,
-- so they are in 05_indexes.sql, not here.

-- ---------------------------------------------------------------------------
-- public
-- ---------------------------------------------------------------------------

alter table public.account_recovery
  add constraint account_recovery_pkey primary key (user_id),
  add constraint account_recovery_user_id_fkey foreign key (user_id) references auth.users(id) on delete cascade,
  add constraint account_recovery_email_format check (((email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'::text) and (length(email) <= 120)));

alter table public.announcements
  add constraint announcements_pkey primary key (id),
  add constraint announcements_audience_kind_check check ((audience_kind = any (array['school'::text, 'faculty'::text, 'department'::text, 'level'::text]))),
  add constraint announcements_media_pair_check check (((media_url is null) = (media_type is null))),
  add constraint announcements_media_type_check check (((media_type is null) or (media_type = any (array['image'::text, 'pdf'::text])))),
  add constraint announcements_status_check check ((status = any (array['pending'::text, 'approved'::text, 'declined'::text])));

alter table public.app_settings
  add constraint app_settings_pkey primary key (key);

-- profiles first. Nine public tables and four private ones hold a foreign key to
-- profiles(id), and all of them sort before it alphabetically, so its primary
-- key has to exist before their constraints are added. If you reorder this file
-- alphabetically, the FKs will fail with "no unique constraint matching given
-- keys for referenced table profiles".
alter table public.profiles
  add constraint profiles_pkey primary key (id),
  add constraint profiles_email_key unique (email),
  add constraint profiles_matric_no_key unique (matric_no),
  add constraint profiles_staff_id_key unique (staff_id),
  -- `founder` is not a role that can be assigned by writing to profiles. The
  -- founder is a row in phase1_private.app_owner.
  add constraint no_public_owner_role check ((lower(role) <> 'founder'::text)),
  add constraint profiles_role_check check ((role = any (array['student'::text, 'staff'::text, 'lecturer'::text, 'class_rep'::text, 'dept_helper'::text, 'admin'::text]))),
  add constraint profiles_status_check check ((status = any (array['pending'::text, 'approved'::text, 'rejected'::text, 'suspended'::text]))),
  add constraint profiles_id_fkey foreign key (id) references auth.users(id) on delete cascade,
  add constraint profiles_assigned_reviewer_id_fkey foreign key (assigned_reviewer_id) references auth.users(id);

alter table public.calls
  add constraint calls_pkey primary key (id),
  add constraint calls_caller_id_fkey foreign key (caller_id) references public.profiles(id) on delete cascade,
  add constraint calls_receiver_id_fkey foreign key (receiver_id) references public.profiles(id) on delete cascade,
  add constraint calls_status_check check ((status = any (array['ringing'::text, 'accepted'::text, 'declined'::text, 'ended'::text, 'missed'::text])));

-- chats before chat_invites, chat_members, lecturer_radars and polls, all of
-- which reference chats(id).
alter table public.chats
  add constraint chats_pkey primary key (id),
  add constraint chats_created_by_fkey foreign key (created_by) references public.profiles(id);

alter table public.chat_invites
  add constraint chat_invites_pkey primary key (id),
  add constraint chat_invites_chat_id_user_id_key unique (chat_id, user_id),
  add constraint chat_invites_chat_id_fkey foreign key (chat_id) references public.chats(id) on delete cascade,
  add constraint chat_invites_user_id_fkey foreign key (user_id) references public.profiles(id) on delete cascade,
  add constraint chat_invites_invited_by_fkey foreign key (invited_by) references public.profiles(id) on delete set null,
  add constraint chat_invites_status_check check ((status = any (array['pending'::text, 'accepted'::text, 'declined'::text])));

alter table public.chat_members
  add constraint chat_members_pkey primary key (chat_id, user_id),
  add constraint chat_members_chat_id_fkey foreign key (chat_id) references public.chats(id) on delete cascade,
  add constraint chat_members_user_id_fkey foreign key (user_id) references public.profiles(id) on delete cascade;

-- confessions before confession_upvotes and the private comment tables.
alter table public.confessions
  add constraint confessions_pkey primary key (id),
  add constraint confessions_author_id_fkey foreign key (author_id) references public.profiles(id) on delete set null,
  add constraint confessions_anonymous_has_no_name check (((post_as <> 'anonymous'::text) or (author_name is null))),
  add constraint confessions_content_check check ((char_length(content) <= 2000)),
  add constraint confessions_media_type_check check (((media_type is null) or (media_type = 'image'::text))),
  add constraint confessions_post_as_valid check ((post_as = any (array['anonymous'::text, 'named'::text]))),
  add constraint confessions_status_check check ((status = any (array['pending'::text, 'approved'::text, 'rejected'::text])));

alter table public.confession_upvotes
  add constraint confession_upvotes_pkey primary key (confession_id, user_id),
  add constraint confession_upvotes_confession_id_fkey foreign key (confession_id) references public.confessions(id) on delete cascade,
  add constraint confession_upvotes_user_id_fkey foreign key (user_id) references public.profiles(id) on delete cascade;

alter table public.departments
  add constraint departments_pkey primary key (id),
  add constraint departments_name_key unique (name),
  add constraint departments_duration_years_check check (((duration_years >= 3) and (duration_years <= 7)));

alter table public.entry_changes
  add constraint entry_changes_pkey primary key (user_id),
  add constraint entry_changes_user_id_fkey foreign key (user_id) references public.profiles(id) on delete cascade;

alter table public.events
  add constraint events_pkey primary key (id),
  add constraint events_created_by_fkey foreign key (created_by) references public.profiles(id) on delete set null;

alter table public.funnel_events
  add constraint funnel_events_pkey primary key (id);

alter table public.gpa_states
  add constraint gpa_states_pkey primary key (user_id),
  add constraint gpa_states_user_id_fkey foreign key (user_id) references public.profiles(id) on delete cascade;

alter table public.lecturer_radars
  add constraint lecturer_radars_pkey primary key (id),
  add constraint lecturer_radars_chat_id_fkey foreign key (chat_id) references public.chats(id) on delete cascade,
  add constraint lecturer_radars_updated_by_fkey foreign key (updated_by) references public.profiles(id);

alter table public.marketplace_listings
  add constraint marketplace_listings_pkey primary key (id),
  add constraint marketplace_listings_seller_id_fkey foreign key (seller_id) references public.profiles(id) on delete cascade,
  add constraint marketplace_listings_listing_type_check check ((listing_type = any (array['Sell'::text, 'Swap'::text, 'Vacancy'::text])));

alter table public.message_reports
  add constraint message_reports_pkey primary key (id),
  add constraint message_reports_status_check check ((status = any (array['open'::text, 'resolved'::text, 'dismissed'::text])));

alter table public.messages
  add constraint messages_pkey primary key (id),
  add constraint messages_chat_id_fkey foreign key (chat_id) references public.chats(id) on delete cascade,
  add constraint messages_sender_id_fkey foreign key (sender_id) references public.profiles(id) on delete cascade,
  add constraint messages_reply_to_id_fkey foreign key (reply_to_id) references public.messages(id) on delete set null,
  add constraint messages_content_check check ((char_length(content) <= 2000)),
  -- Private media must live under a folder named after its own chat, and `..`
  -- segments are refused so a crafted URL cannot climb out of that folder.
  add constraint private_media_path check (((media_url is null) or ((split_part(media_url, '/'::text, 1) = (chat_id)::text) and (media_url !~ '(^|/)\.\.(/|$)'::text))));

alter table public.moments
  add constraint moments_pkey primary key (id),
  add constraint moments_duration_check check (((duration_seconds >= 0) and (duration_seconds <= 60)));

alter table public.password_reset_rate_limits
  add constraint password_reset_rate_limits_pkey primary key (key);

alter table public.polls
  add constraint polls_pkey primary key (id),
  add constraint polls_chat_id_fkey foreign key (chat_id) references public.chats(id) on delete cascade,
  add constraint polls_message_id_fkey foreign key (message_id) references public.messages(id) on delete cascade,
  add constraint polls_created_by_fkey foreign key (created_by) references public.profiles(id);

alter table public.public_lookups
  add constraint public_lookups_pkey primary key (hash_id),
  add constraint public_lookups_owner_id_fkey foreign key (owner_id) references auth.users(id) on delete cascade,
  add constraint public_lookups_lookup_type_check check ((lookup_type = any (array['matric'::text, 'staff_id'::text, 'email'::text, 'phone'::text])));

alter table public.resources
  add constraint resources_pkey primary key (id),
  add constraint resources_uploaded_by_fkey foreign key (uploaded_by) references public.profiles(id) on delete set null;

alter table public.rides_errands
  add constraint rides_errands_pkey primary key (id),
  add constraint rides_errands_posted_by_fkey foreign key (posted_by) references public.profiles(id) on delete cascade,
  add constraint rides_errands_post_type_check check ((post_type = any (array['Ride Share'::text, 'Errand'::text])));

alter table public.statuses
  add constraint statuses_pkey primary key (id),
  add constraint statuses_user_id_fkey foreign key (user_id) references public.profiles(id) on delete cascade;

alter table public.support_requests
  add constraint support_requests_pkey primary key (id);

-- ---------------------------------------------------------------------------
-- phase1_private
-- ---------------------------------------------------------------------------

alter table phase1_private.account_overrides
  add constraint account_overrides_pkey primary key (id);

alter table phase1_private.app_owner
  add constraint app_owner_pkey primary key (singleton),
  add constraint app_owner_account_key unique (account),
  add constraint app_owner_singleton_check check (singleton),
  add constraint app_owner_account_fkey foreign key (account) references public.profiles(id) on delete restrict,
  add constraint app_owner_account_fkey1 foreign key (account) references auth.users(id) on delete restrict;

alter table phase1_private.cohorts
  add constraint cohorts_pkey primary key (user_id),
  add constraint cohorts_user_id_fkey foreign key (user_id) references public.profiles(id) on delete cascade;

alter table phase1_private.confession_author_access_log
  add constraint confession_author_access_log_pkey primary key (id),
  add constraint confession_author_access_log_reason_check check ((reason = any (array['credible_threat'::text, 'harassment_or_doxxing'::text, 'minor_safety'::text, 'other_serious_safety'::text])));

-- confession_comments before the two tables that reference it.
alter table phase1_private.confession_comments
  add constraint confession_comments_pkey primary key (id),
  add constraint confession_comments_body_check check (((char_length(btrim(body)) >= 1) and (char_length(btrim(body)) <= 500))),
  add constraint confession_comments_status_check check ((status = any (array['pending'::text, 'approved'::text, 'rejected'::text, 'removed'::text]))),
  add constraint confession_comments_parent_id_fkey foreign key (parent_id) references phase1_private.confession_comments(id) on delete cascade,
  add constraint confession_comments_post_id_fkey foreign key (post_id) references public.confessions(id) on delete cascade;

alter table phase1_private.confession_comment_reports
  add constraint confession_comment_reports_pkey primary key (id),
  add constraint confession_comment_reports_comment_id_reporter_id_key unique (comment_id, reporter_id),
  add constraint confession_comment_reports_reason_check check ((reason = any (array['harassment'::text, 'doxxing'::text, 'threat'::text, 'other'::text]))),
  add constraint confession_comment_reports_comment_id_fkey foreign key (comment_id) references phase1_private.confession_comments(id) on delete cascade;

alter table phase1_private.confession_comment_reveals
  add constraint confession_comment_reveals_pkey primary key (id);

alter table phase1_private.confession_reports
  add constraint confession_reports_pkey primary key (id),
  add constraint confession_reports_post_id_reporter_id_key unique (post_id, reporter_id),
  add constraint confession_reports_post_id_fkey foreign key (post_id) references public.confessions(id) on delete cascade;

alter table phase1_private.entry_referrals
  add constraint entry_referrals_pkey primary key (applicant),
  add constraint entry_referrals_applicant_fkey foreign key (applicant) references public.profiles(id) on delete cascade,
  add constraint entry_referrals_rep_fkey foreign key (rep) references public.profiles(id) on delete cascade;

alter table phase1_private.pre_suspension
  add constraint pre_suspension_pkey primary key (user_id),
  add constraint pre_suspension_user_id_fkey foreign key (user_id) references public.profiles(id) on delete cascade;

alter table phase1_private.proof_audit
  add constraint proof_audit_pkey primary key (id),
  add constraint proof_audit_proof_type_check check ((proof_type = any (array['uploaded_document'::text, 'staff_id'::text, 'staff_email'::text, 'vouch'::text]))),
  add constraint proof_audit_profile_id_fkey foreign key (profile_id) references public.profiles(id) on delete set null;

alter table phase1_private.proof_cleanup
  add constraint proof_cleanup_pkey primary key (path);

alter table phase1_private.recovery_challenges
  add constraint recovery_challenges_pkey primary key (id),
  add constraint recovery_challenges_token_digest_check check ((token_digest ~ '^[a-f0-9]{64}$'::text)),
  add constraint recovery_challenges_user_id_fkey foreign key (user_id) references auth.users(id) on delete cascade;

alter table phase1_private.recovery_mail_limits
  add constraint recovery_mail_limits_user_id_fkey foreign key (user_id) references auth.users(id) on delete cascade;

alter table phase1_private.rep_invites
  add constraint rep_invites_pkey primary key (rep),
  add constraint rep_invites_token_key unique (token),
  add constraint rep_invites_rep_fkey foreign key (rep) references public.profiles(id) on delete cascade;

alter table phase1_private.staff_email
  add constraint staff_email_pkey primary key (account),
  add constraint staff_email_account_fkey foreign key (account) references public.profiles(id) on delete cascade;

alter table phase1_private.staff_mail_limits
  add constraint staff_mail_limits_account_fkey foreign key (account) references public.profiles(id) on delete cascade;

alter table phase1_private.staff_verified
  add constraint staff_verified_pkey primary key (account),
  add constraint staff_verified_account_fkey foreign key (account) references public.profiles(id) on delete cascade;

alter table phase1_private.staff_vouches
  add constraint staff_vouches_pkey primary key (applicant),
  add constraint staff_vouches_request_id_key unique (request_id),
  add constraint staff_vouches_check check ((applicant <> witness)),
  add constraint staff_vouches_decision_check check ((decision = any (array['requested'::text, 'confirmed'::text, 'declined'::text]))),
  add constraint staff_vouches_applicant_fkey foreign key (applicant) references public.profiles(id) on delete cascade,
  add constraint staff_vouches_witness_fkey foreign key (witness) references public.profiles(id) on delete cascade;

alter table phase1_private.verified_recovery
  add constraint verified_recovery_pkey primary key (user_id),
  add constraint verified_recovery_email_key unique (email),
  add constraint verified_recovery_email_key_key unique (email_key),
  add constraint verified_recovery_challenge_id_fkey foreign key (challenge_id) references phase1_private.recovery_challenges(id) on delete set null,
  add constraint verified_recovery_user_id_fkey foreign key (user_id) references auth.users(id) on delete cascade;

-- phase1_private.vouch_limits carries no constraints at all: no primary key, no
-- foreign keys, no checks. Its uniqueness is enforced by the advisory lock in
-- request_staff_vouch, and rows older than a day are deleted on each call.
