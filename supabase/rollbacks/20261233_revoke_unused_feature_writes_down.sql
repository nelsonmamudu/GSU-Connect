-- Rollback: let approved accounts write to polls and lecturer_radars again.
-- Run this only as part of launching one of those features, together with its
-- interface.

grant insert, update, delete on table
  public.polls,
  public.lecturer_radars
to authenticated;
