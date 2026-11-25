-- 20261128_auth_consent_additive_down.sql
-- Rollback for supabase/migrations/20261128_auth_consent_additive.sql.
-- Drops only what that migration created. No user data exists in these objects
-- until the separate enforcement migration starts writing rows.

begin;
drop table if exists phase1_private.signup_consent;
delete from public.app_settings where key = 'policy_version';
comment on table public.app_settings is
  'Service-role only deployment settings. No anon/authenticated grants; clients read derived RPCs instead.';
commit;
