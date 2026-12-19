-- Reassert earlier policy removals for databases that drifted from the repo.
-- The other policies on these tables remain in place; review their effective
-- permissions against the target database before applying this migration.
begin;
drop policy if exists workspace_gate on public.announcements;
drop policy if exists workspace_gate on public.confessions;
drop policy if exists workspace_gate on public.statuses;
drop policy if exists workspace_gate on public.message_reports;

-- Staging missed 20261215_policy_tightening: an approved account could still
-- update another person's unexpired status after the blanket gate is removed.
drop policy if exists "statuses update" on public.statuses;
create policy "statuses update" on public.statuses
  for update to authenticated
  using (user_id = (select auth.uid()) or public.is_admin())
  with check (user_id = (select auth.uid()) or public.is_admin());

-- CDN image metadata must not be enumerable by other users. The client already
-- falls back to the original image when a metadata row is not visible.
drop policy if exists media_assets_read on public.media_assets;
create policy media_assets_read on public.media_assets
  for select to authenticated using (owner = (select auth.uid()));

-- Reassert the earlier removal without changing the existing approved-user or
-- proof access policies.
drop policy if exists "Public read resources" on storage.objects;
drop policy if exists "approved read resources" on storage.objects;
create policy "approved read resources" on storage.objects
  for select to authenticated
  using (bucket_id = 'resources' and public.is_approved());
commit;
