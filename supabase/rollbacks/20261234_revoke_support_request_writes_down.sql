-- Rollback: restore the support form's write path.
--
-- Restores the grants exactly as they were before
-- 20261234_revoke_support_request_writes: anonymous visitors may insert (the
-- public form), signed-in accounts may insert, update and delete (admins
-- resolving a request). Reads were never revoked.
--
-- Run this together with the interface that posts to the table, not before it.

grant insert on table public.support_requests to anon;

grant insert, update, delete on table public.support_requests to authenticated;
