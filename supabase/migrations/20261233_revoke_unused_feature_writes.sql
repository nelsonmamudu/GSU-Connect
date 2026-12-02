-- Close two more unused features at the database.
--
-- `polls` and `lecturer_radars` are leftovers of features that were designed in
-- the schema and never shipped: no screen, service, edge function or test in
-- this repository references either table, and neither has a single row. Their
-- policies nevertheless let an approved, signed-in account write through the
-- REST API from a custom or older client, exactly like the deferred features
-- closed in 20261232_revoke_deferred_feature_writes.sql.
--
-- Reads stay, so admins can still inspect anything that ever lands there, and
-- nothing in the shipped interface reads them. Writes are what has to stop.
--
-- `support_requests` is deliberately not in this list: it carries an anon INSERT
-- grant, a public-shape check and a rate-limit trigger, so it was built to back
-- a public support form. That form does not exist yet (the table has never held
-- a row), but the table is a planned feature rather than an abandoned one, and
-- it needs its own decision.
--
-- Turning a feature on later means granting the matching privilege back in the
-- same migration that flips its launch flag:
--
--   grant insert, update, delete on public.polls to authenticated;
--
-- Rollback: supabase/rollbacks/20261233_revoke_unused_feature_writes_down.sql

revoke insert, update, delete on table
  public.polls,
  public.lecturer_radars
from authenticated, anon;
