-- Close the support form's write path until the form exists.
--
-- `support_requests` was built to back a public support form: it carries an
-- anon insert grant, a check that requires a name, identifier and phone, and a
-- rate-limit trigger. The form was never shipped - nothing in the app references
-- the table and it has never held a row - but the insert grant stayed open, so
-- anyone holding the public anon key baked into the site could post rows to it.
-- The rate-limit trigger is the only thing between that and junk.
--
-- Writes are revoked here rather than the table being dropped, because the table
-- is the feature's groundwork and it should survive. Reads stay for
-- authenticated: the admin read policy still works, and no other account can
-- see a row.
--
-- Shipping the form means granting this back in the same migration:
--
--   grant insert on public.support_requests to anon, authenticated;
--
-- Rollback: supabase/rollbacks/20261234_revoke_support_request_writes_down.sql

revoke insert, update, delete on table
  public.support_requests
from anon, authenticated;
