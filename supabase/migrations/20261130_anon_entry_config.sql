-- 20261130_anon_entry_config.sql
--
-- public.entry_config() returns the deployment's graduation cohort and session
-- years and exposes nothing but those three numbers. Until now only signed-in
-- clients could call it, so the signed-out signup screens kept a bundled
-- fallback year that goes stale the moment the cohort is updated (the year is
-- baked into the app build). Granting anon the same read keeps the class label
-- on the Create Account and Forgot screens correct without shipping a build.
--
-- Safety: the function is SECURITY DEFINER with an empty search_path and reads
-- only public.app_settings, whose values are already public deployment
-- settings. No user data is involved, and app_settings itself stays
-- service-role only.

begin;

grant execute on function public.entry_config() to anon;

comment on function public.entry_config() is
  'Public deployment config (graduation class year, session end year, session label). Callable by anon and authenticated so signed-out signup screens read the live cohort; reads public.app_settings, which is never granted to clients directly.';

commit;
