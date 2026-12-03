-- Close the deferred features at the database.
--
-- The marketplace, rides/errands and one-to-one calls are not offered in this
-- release: the interface hides them and the workspace service does not load
-- them. That is a client-side restriction only. Their policies still let any
-- approved, signed-in account insert, update and delete its own rows, so a
-- custom or older client could write to all three through the REST API.
--
-- Reads stay: the tables are effectively empty, admins keep the ability to look
-- at anything that ever lands there, and nothing in the shipped interface reads
-- them. Writes are what has to stop.
--
-- Turning a feature on later means granting the matching privilege back in the
-- same migration that flips its launch flag:
--
--   grant insert, update, delete on public.calls to authenticated;
--
-- Rollback: supabase/rollbacks/20261232_revoke_deferred_feature_writes_down.sql

revoke insert, update, delete on table
  public.marketplace_listings,
  public.rides_errands,
  public.calls
from authenticated, anon;
