# Notice expiry rollout

Migration `20261299_notice_account_state.sql` must be deployed to production only
through the normal owner-approved release process. It revokes authenticated and
PUBLIC execution of `expire_stale_notices()`, grants service_role execution,
replaces the browser-driven call with an hourly named pg_cron job, and filters
people search and notice recipients by account expiry and an unexpired session.
Check that pg_cron is available and that the migration owner can schedule and
execute the job before rollout; verify the named job, execution history and ACLs
afterward. Older clients still calling the RPC will get a permission error and
should be upgraded. Confirm production data and role compatibility separately;
this change has only been applied to staging.
