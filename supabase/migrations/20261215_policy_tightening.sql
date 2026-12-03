-- Closes the blanket "workspace_gate" ALL policies that were still PERMISSIVE on four
-- tables, tightens status updates, and stops materials in storage being world-readable.
--
-- 20261130_academics_campus_founder.sql already drops workspace_gate from exactly these
-- tables (announcements, confessions, statuses, message_reports), but production still
-- carried all four as PERMISSIVE ALL for role authenticated with `is_approved()` as the only
-- check. Permissive policies are OR'ed, so any approved student could update or delete ANY
-- notice, confession, status or moderation report by talking to PostgREST directly, no
-- matter what the author/admin policies said. The same policies exist on other tables as
-- RESTRICTIVE gates, which is correct and untouched here.
--
-- Every remaining policy on these four tables already checks is_approved(), so removing the
-- blanket row does not widen anything.

 drop policy if exists workspace_gate on public.announcements;
 drop policy if exists workspace_gate on public.confessions;
 drop policy if exists workspace_gate on public.statuses;
 drop policy if exists workspace_gate on public.message_reports;

-- statuses update allowed `is_approved() and expires_at > now()` as an alternative to being
-- the author, so any approved student could rewrite anyone else's live status text.
 drop policy if exists "statuses update" on public.statuses;
 create policy "statuses update" on public.statuses
   for update to authenticated
   using ((user_id = (select auth.uid())) or is_admin())
   with check ((user_id = (select auth.uid())) or is_admin());

-- storage.objects granted SELECT on bucket 'resources' to role public: with the anon key
-- anyone could mint signed URLs for every uploaded handout, even though the bucket itself is
-- private. Approved accounts reading through the app are what this should allow.
 drop policy if exists "Public read resources" on storage.objects;
 create policy "approved read resources" on storage.objects
   for select to authenticated
   using ((bucket_id = 'resources') and is_approved());
