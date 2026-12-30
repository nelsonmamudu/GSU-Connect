-- Rides and errands server-side feature guard.
--
-- The flag is seeded disabled so every API write is blocked until an admin
-- turns it on. The client launch scope keeps the feature hidden regardless.

insert into public.feature_flags (key, label, description, enabled) values
  ('rides_errands', 'Rides and errands', 'Server-side guard; the client launch scope still hides the feature.', false)
on conflict (key) do nothing;

drop trigger if exists feature_guard_rides_errands on public.rides_errands;
create trigger feature_guard_rides_errands
  before insert or update or delete
  on public.rides_errands
  for each row execute function phase1_private.enforce_feature_flag('rides_errands');
