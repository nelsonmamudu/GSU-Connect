-- Rollback: let approved accounts write to the deferred-feature tables again.
-- Run this only as part of launching the feature, together with its scope flag.

grant insert, update, delete on table
  public.marketplace_listings,
  public.rides_errands,
  public.calls
to authenticated;
