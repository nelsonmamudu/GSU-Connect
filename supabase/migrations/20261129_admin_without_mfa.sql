-- Deactivates the admin TOTP (AAL2) requirement for now; to be re-added later.
-- Replaces the 20261119 is_admin() body only by removing the aal2 / amr TOTP checks.
-- Every other condition is unchanged: live app session, approved and unexpired profile, role = admin.
-- Staged for manual review. Do not run unattended against production (see docs/phase1-rollout.md).
begin;
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path='' as $$
 select public.is_approved() and exists(select from public.profiles where id=auth.uid() and role='admin')
$$;
commit;
