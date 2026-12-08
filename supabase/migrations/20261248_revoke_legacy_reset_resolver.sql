-- 20261248_revoke_legacy_reset_resolver.sql
--
-- public.resolve_password_reset_recovery_email(p_email text) predates
-- resolve_password_reset_account(). It takes an address and returns the matching
-- account's auth email AND its recovery address, as a SECURITY DEFINER function
-- in the exposed schema. 20261247 replaced the path that used it, and nothing
-- reads it now: not the app (src/), not the Edge Functions (supabase/functions/),
-- not the test harnesses. Only the baseline dump and the phase1 docs mention it.
--
-- It survived with EXECUTE for anon and authenticated, so any signed-in (or
-- anonymous) caller could POST it through PostgREST with an address and learn
-- whether that address belongs to an account — and, when it does, get back the
-- login address bound to it. That is an enumeration oracle for the very
-- identifier the reset flow is careful never to confirm, and it bypasses the
-- resolver's own refusals (synthetic @gsuconnect.app destinations at the top).
--
-- Revoked rather than dropped: the function is harmless once unreachable, and a
-- drop would break any external caller this repository cannot see. service_role
-- keeps EXECUTE so an operator can still run it by hand while it is retired.
--
-- ROLLBACK:
--   grant execute on function public.resolve_password_reset_recovery_email(text)
--     to anon, authenticated;

begin;

revoke all on function public.resolve_password_reset_recovery_email(text)
  from public, anon, authenticated;
grant execute on function public.resolve_password_reset_recovery_email(text)
  to service_role;

comment on function public.resolve_password_reset_recovery_email(text) is
  'Retired. Superseded by resolve_password_reset_account() and executable only by service_role; it returns an account''s login and recovery addresses and must not be reachable from a client.';

notify pgrst, 'reload schema';

commit;
