-- Phase 1 baseline: every table in production, column by column.
-- Source: pg_attribute, pg_attrdef, pg_class, pg_namespace. Generated with
-- string_agg server side so no row of user data was ever returned.
--
-- 27 tables in `public`, 21 in the private schema `phase1_private`.
--
-- Two things to notice before reading:
--   1. `phase1_private` is not a helper namespace bolted on late. It owns the
--      real logic: cohorts, staff verification, recovery challenges, confession
--      comments and the anonymous-author audit log. Public functions are thin
--      wrappers that check access and delegate. Any staging rebuild that skips
--      it will fail at function creation time, not at table creation time.
--   2. NOT NULL and DEFAULT are reproduced exactly, including the columns that
--      deliberately have no default (`funnel_events.id` relies on the identity
--      sequence being attached by the index definition in 05_indexes.sql).

create schema if not exists phase1_private;

-- Sequences first, because two table defaults below reference them.
-- funnel_events_id_seq is deliberately NOT used by a default on
-- funnel_events.id; see 05_indexes.sql.
create sequence if not exists public.funnel_events_id_seq as bigint start with 1 increment by 1;
create sequence if not exists phase1_private.account_overrides_id_seq as bigint start with 1 increment by 1;
create sequence if not exists phase1_private.confession_author_access_log_id_seq as bigint start with 1 increment by 1;
create sequence if not exists phase1_private.proof_audit_id_seq as bigint start with 1 increment by 1;

-- ---------------------------------------------------------------------------
-- public
-- ---------------------------------------------------------------------------

CREATE TABLE public.account_recovery (
  user_id uuid NOT NULL,
  email text NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE TABLE public.announcements (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  title text NOT NULL,
  body text NOT NULL,
  scope text NOT NULL DEFAULT 'All GSU'::text,
  author_id uuid NOT NULL DEFAULT auth.uid(),
  author_name text NOT NULL DEFAULT ''::text,
  author_role text NOT NULL DEFAULT 'admin'::text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  expires_at timestamp with time zone NOT NULL DEFAULT (now() + '14 days'::interval),
  audience_kind text NOT NULL DEFAULT 'school'::text,
  audience_value text,
  media_url text,
  media_type text,
  status text NOT NULL DEFAULT 'approved'::text,
  submitted_at timestamp with time zone NOT NULL DEFAULT now(),
  decided_by uuid,
  decided_by_name text,
  decided_by_role text,
  decided_at timestamp with time zone,
  decline_reason text
);

CREATE TABLE public.app_settings (
  key text NOT NULL,
  value text NOT NULL,
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE TABLE public.calls (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  caller_id uuid NOT NULL,
  receiver_id uuid NOT NULL,
  status text NOT NULL DEFAULT 'ringing'::text,
  offer jsonb,
  answer jsonb,
  caller_candidates jsonb DEFAULT '[]'::jsonb,
  receiver_candidates jsonb DEFAULT '[]'::jsonb,
  started_at timestamp with time zone,
  ended_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.chat_invites (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  chat_id uuid NOT NULL,
  user_id uuid NOT NULL,
  invited_by uuid,
  status text NOT NULL DEFAULT 'pending'::text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  responded_at timestamp with time zone
);

CREATE TABLE public.chat_members (
  chat_id uuid NOT NULL,
  user_id uuid NOT NULL,
  is_pinned boolean DEFAULT false,
  unread_count integer DEFAULT 0,
  joined_at timestamp with time zone DEFAULT now(),
  muted boolean NOT NULL DEFAULT false
);

CREATE TABLE public.chats (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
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

CREATE TABLE public.confession_upvotes (
  confession_id uuid NOT NULL,
  user_id uuid NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE TABLE public.confessions (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  content text NOT NULL,
  status text NOT NULL DEFAULT 'approved'::text,
  author_id uuid,
  created_at timestamp with time zone DEFAULT now(),
  post_as text NOT NULL DEFAULT 'anonymous'::text,
  author_name text,
  expires_at timestamp with time zone NOT NULL DEFAULT (now() + '7 days'::interval),
  media_url text,
  media_type text
);

CREATE TABLE public.departments (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  name text NOT NULL,
  faculty text NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  duration_years integer NOT NULL DEFAULT 4
);

CREATE TABLE public.entry_changes (
  user_id uuid NOT NULL,
  changed_at timestamp with time zone NOT NULL
);

CREATE TABLE public.events (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  venue text,
  department text,
  start_time timestamp with time zone NOT NULL,
  end_time timestamp with time zone NOT NULL,
  created_by uuid,
  created_at timestamp with time zone DEFAULT now()
);

-- No default on id on purpose: the sequence is attached separately and the
-- caller never supplies it.
CREATE TABLE public.funnel_events (
  id bigint NOT NULL,
  event text NOT NULL,
  user_id uuid,
  session_id text,
  meta jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE TABLE public.gpa_states (
  user_id uuid NOT NULL,
  courses jsonb NOT NULL DEFAULT '[]'::jsonb,
  prior_units text NOT NULL DEFAULT ''::text,
  prior_cgpa text NOT NULL DEFAULT ''::text,
  target_cgpa numeric(3,2) NOT NULL DEFAULT 4.50,
  upcoming_units text NOT NULL DEFAULT ''::text,
  saved_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE TABLE public.lecturer_radars (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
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

CREATE TABLE public.marketplace_listings (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  price numeric NOT NULL DEFAULT 0,
  listing_type text NOT NULL DEFAULT 'Sell'::text,
  category text,
  condition text,
  location text NOT NULL,
  images text[] DEFAULT '{}'::text[],
  seller_id uuid NOT NULL,
  is_sold boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.message_reports (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  chat_id uuid NOT NULL,
  message_id uuid NOT NULL,
  message_text text NOT NULL DEFAULT ''::text,
  reported_user_id uuid NOT NULL,
  reporter_id uuid NOT NULL DEFAULT auth.uid(),
  reason text NOT NULL,
  details text NOT NULL DEFAULT ''::text,
  status text NOT NULL DEFAULT 'open'::text,
  resolution_action text NOT NULL DEFAULT ''::text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE TABLE public.messages (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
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
  created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.moments (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  author_id uuid NOT NULL DEFAULT auth.uid(),
  media_url text NOT NULL,
  poster_url text,
  duration_seconds integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'approved'::text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  expires_at timestamp with time zone NOT NULL DEFAULT (now() + '24:00:00'::interval)
);

CREATE TABLE public.password_reset_rate_limits (
  key text NOT NULL,
  request_count integer NOT NULL DEFAULT 1,
  window_start timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE TABLE public.polls (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  chat_id uuid NOT NULL,
  message_id uuid,
  question text NOT NULL,
  options jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_by uuid,
  created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.profiles (
  id uuid NOT NULL,
  full_name text NOT NULL,
  role text NOT NULL DEFAULT 'student'::text,
  status text NOT NULL DEFAULT 'pending'::text,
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
  is_alumni boolean NOT NULL DEFAULT false,
  is_exempt boolean NOT NULL DEFAULT false,
  verify_deadline timestamp with time zone,
  alumni_verified_at timestamp with time zone,
  expires_at timestamp with time zone,
  anonymized_at timestamp with time zone
);

CREATE TABLE public.public_lookups (
  hash_id text NOT NULL,
  lookup_type text NOT NULL,
  auth_email text NOT NULL,
  owner_id uuid NOT NULL,
  created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.resources (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  title text NOT NULL,
  course_code text NOT NULL,
  department text NOT NULL,
  level text NOT NULL,
  file_url text NOT NULL,
  file_type text,
  downloads integer DEFAULT 0,
  uploaded_by uuid,
  created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.rides_errands (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  post_type text NOT NULL,
  origin text NOT NULL,
  destination text NOT NULL,
  departure_time text,
  seats_available integer DEFAULT 1,
  note text,
  posted_by uuid NOT NULL,
  created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.statuses (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  content text,
  media_url text,
  bg_color text DEFAULT '#00a884'::text,
  viewed_by uuid[] DEFAULT '{}'::uuid[],
  expires_at timestamp with time zone NOT NULL DEFAULT (now() + '24:00:00'::interval),
  created_at timestamp with time zone DEFAULT now()
);

CREATE TABLE public.support_requests (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  full_name text NOT NULL,
  identifier text NOT NULL,
  phone text NOT NULL,
  resolved boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- phase1_private
--
-- Access model: these tables have no policies except recovery_challenges,
-- recovery_mail_limits and verified_recovery, which have RLS on and zero
-- policies (deny all to anon/authenticated). Everything else is reached only
-- through SECURITY DEFINER functions owned by postgres.
-- ---------------------------------------------------------------------------

CREATE TABLE phase1_private.account_overrides (
  id bigint NOT NULL,
  actor uuid NOT NULL,
  target uuid NOT NULL,
  prior text NOT NULL,
  decision text NOT NULL,
  reason text NOT NULL,
  at timestamp with time zone NOT NULL DEFAULT now()
);

-- Single row table. The CHECK (singleton) plus primary key makes it impossible
-- to name two owners.
CREATE TABLE phase1_private.app_owner (
  singleton boolean NOT NULL DEFAULT true,
  account uuid NOT NULL
);

CREATE TABLE phase1_private.cohorts (
  user_id uuid NOT NULL,
  department text NOT NULL,
  level text NOT NULL
);

CREATE TABLE phase1_private.confession_author_access_log (
  id bigint NOT NULL,
  confession_id uuid NOT NULL,
  reviewer_id uuid NOT NULL,
  reason text NOT NULL,
  accessed_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE TABLE phase1_private.confession_comment_reports (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  comment_id uuid NOT NULL,
  reporter_id uuid NOT NULL,
  reason text NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE TABLE phase1_private.confession_comment_reveals (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  comment_id uuid NOT NULL,
  admin_id uuid NOT NULL,
  reason text NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE TABLE phase1_private.confession_comments (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL,
  author_id uuid NOT NULL,
  parent_id uuid,
  body text NOT NULL,
  status text NOT NULL DEFAULT 'approved'::text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  reviewed_by uuid,
  reviewed_at timestamp with time zone
);

CREATE TABLE phase1_private.confession_reports (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL,
  reporter_id uuid NOT NULL,
  reason text NOT NULL DEFAULT 'other'::text,
  details text,
  status text NOT NULL DEFAULT 'open'::text,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE TABLE phase1_private.entry_referrals (
  applicant uuid NOT NULL,
  rep uuid,
  dept text NOT NULL
);

CREATE TABLE phase1_private.pre_suspension (
  user_id uuid NOT NULL,
  was_approved boolean NOT NULL
);

CREATE TABLE phase1_private.proof_audit (
  id bigint NOT NULL DEFAULT nextval('phase1_private.proof_audit_id_seq'::regclass),
  profile_id uuid,
  proof_type text NOT NULL,
  approved_by uuid,
  approved_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE TABLE phase1_private.proof_cleanup (
  path text NOT NULL,
  queued_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE TABLE phase1_private.recovery_challenges (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  email text NOT NULL,
  token_digest text NOT NULL,
  expires_at timestamp with time zone NOT NULL,
  consumed_at timestamp with time zone,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE TABLE phase1_private.recovery_mail_limits (
  user_id uuid NOT NULL,
  destination text NOT NULL,
  ip_hash text NOT NULL DEFAULT ''::text,
  sent_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE TABLE phase1_private.rep_invites (
  rep uuid NOT NULL,
  token uuid NOT NULL,
  dept text NOT NULL,
  expires timestamp with time zone NOT NULL
);

CREATE TABLE phase1_private.staff_email (
  account uuid NOT NULL,
  address text NOT NULL,
  department text NOT NULL,
  digest text,
  expires timestamp with time zone NOT NULL,
  confirmed boolean NOT NULL DEFAULT false
);

CREATE TABLE phase1_private.staff_mail_limits (
  account uuid,
  address text NOT NULL,
  sent timestamp with time zone NOT NULL DEFAULT now()
);

CREATE TABLE phase1_private.staff_verified (
  account uuid NOT NULL,
  department text NOT NULL,
  method text NOT NULL,
  approved_by uuid NOT NULL,
  vouched_by uuid,
  verified_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE TABLE phase1_private.staff_vouches (
  applicant uuid NOT NULL,
  request_id uuid NOT NULL DEFAULT gen_random_uuid(),
  witness uuid NOT NULL,
  department text NOT NULL,
  decision text NOT NULL DEFAULT 'requested'::text,
  requested_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE TABLE phase1_private.verified_recovery (
  user_id uuid NOT NULL,
  email text NOT NULL,
  email_key text NOT NULL,
  challenge_id uuid,
  verified_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE TABLE phase1_private.vouch_limits (
  applicant uuid NOT NULL,
  witness uuid NOT NULL,
  sent timestamp with time zone NOT NULL DEFAULT now()
);
