-- Marketplace server-side feature guard.
--
-- The client launch scope keeps marketplace = false, so the interface still
-- hides the feature. This adds the server-side boundary: while the flag is
-- off, every direct API write to marketplace_listings is refused, including
-- writes from admin accounts. Reads, RLS policies, table grants and existing
-- rows are unchanged. Turning the flag on passes each write on to normal RLS
-- evaluation; it does not expose the feature to students in the client.

insert into public.feature_flags (key, label, description, enabled) values
  ('marketplace', 'Marketplace', 'Server-side guard; the client launch scope still hides the feature.', false)
on conflict (key) do nothing;

drop trigger if exists feature_guard_marketplace on public.marketplace_listings;
create trigger feature_guard_marketplace
  before insert or update or delete
  on public.marketplace_listings
  for each row
  execute function phase1_private.enforce_feature_flag('marketplace');

notify pgrst, 'reload schema';
