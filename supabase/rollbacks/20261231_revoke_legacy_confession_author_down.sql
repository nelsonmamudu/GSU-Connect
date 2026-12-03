-- Rollback: restore the legacy lookup for approved accounts.
-- Only run this if a client still in use depends on confession_author(uuid).

grant execute on function public.confession_author(uuid) to authenticated;
