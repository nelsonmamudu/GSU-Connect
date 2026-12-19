-- These helpers are internal to definer functions, not client entry points.
-- Keep authenticated schema usage for other existing documented entry paths.
begin;
revoke usage on schema phase1_private from public, anon;
revoke execute on function phase1_private.evidence(public.profiles) from public, anon, authenticated;
revoke execute on function phase1_private.staff(public.profiles) from public, anon, authenticated;
revoke execute on function phase1_private.staff_applicant(uuid) from public, anon, authenticated;
revoke execute on function phase1_private.witness_ok(uuid, text) from public, anon, authenticated;
commit;
