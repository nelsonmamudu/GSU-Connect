-- Retire the legacy author lookup.
--
-- public.confession_author(uuid) returned the author of an anonymous post to any
-- approved session, with no stated safety reason and no audit row, which is not
-- what the privacy policy promises. The app has used the audited
-- reveal_confession_author(cid, safety_reason) path since the Gist disclosure
-- work, so nothing in a current client calls this wrapper.
--
-- EXECUTE is revoked rather than the function dropped: an old client bundle that
-- still calls it now gets a clear permission error instead of a silent identity
-- disclosure, and the body can be inspected during an incident.

revoke execute on function public.confession_author(uuid) from public;
revoke execute on function public.confession_author(uuid) from anon;
revoke execute on function public.confession_author(uuid) from authenticated;
