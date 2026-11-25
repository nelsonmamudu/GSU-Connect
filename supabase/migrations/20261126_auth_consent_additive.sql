-- 20261126_auth_consent_additive.sql
--
-- ADDITIVE ONLY. Nothing here changes the behaviour of an existing statement.
-- The enforcement half of this change (handle_new_user rejecting a sign-up that
-- is missing either consent flag) ships separately, only after the app build
-- that sends the flags is live — see 20261128_signup_consent_enforce.sql.
--
-- What this adds:
--   1. public.app_settings.policy_version  — the single place the policy version
--      string lives. The app reads it through the existing app_settings SELECT
--      grant and sends it with the sign-up metadata.
--   2. phase1_private.signup_consent       — age + terms acceptance per account,
--      no client grant, written by handle_new_user at enforcement time.
--
-- Rollback: supabase/rollbacks/20261126_auth_consent_additive_down.sql
--   (drops the table and the setting row; no user data is touched, and no
--   backfilled consent rows exist to lose.)

begin;

insert into public.app_settings (key, value)
values ('policy_version', '2026-11-22')
on conflict (key) do nothing;

comment on table public.app_settings is
  'Service-role only deployment settings. No anon/authenticated grants; clients read derived RPCs instead. policy_version is the Terms/Privacy version shown at sign-up and stored with each consent record.';

create table if not exists phase1_private.signup_consent (
  user_id          uuid primary key references auth.users (id) on delete cascade,
  age_confirmed_at timestamptz not null,
  terms_accepted_at timestamptz not null,
  policy_version   text not null check (char_length(policy_version) between 1 and 40),
  created_at       timestamptz not null default now()
);

alter table phase1_private.signup_consent enable row level security;
revoke all on phase1_private.signup_consent from public, anon, authenticated;

comment on table phase1_private.signup_consent is
  'Age (18+) and Terms/Privacy acceptance captured at sign-up. No date of birth is collected. RLS on with no policy and no client grants: written only by public.handle_new_user() from auth metadata, readable only through the service role. Existing accounts are deliberately not backfilled.';

commit;
