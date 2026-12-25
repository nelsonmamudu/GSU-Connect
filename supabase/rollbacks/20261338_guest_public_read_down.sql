-- Rollback for 20261338_guest_public_read.sql.
--
-- Takes the guest window away again: the policy goes, and the nine confessions
-- columns are revoked from anon. Signed-in readers keep their 20261271 grants,
-- so nothing changes for anyone with an account. "Just looking around" then
-- shows its honest empty state ("Nothing public yet") on the next launch.

begin;

drop policy if exists "confessions guest read" on public.confessions;

revoke select (
  id, content, status, post_as, author_name, author_department,
  created_at, media_url, media_type
) on public.confessions from anon;

commit;
