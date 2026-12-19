-- Preserve the keys read by current signed-out and signed-in clients without
-- exposing future internal settings. Other settings remain server-side.
begin;
drop policy if exists "Everyone can read app settings" on public.app_settings;
drop policy if exists "Read public app settings" on public.app_settings;
create policy "Read public app settings" on public.app_settings
  for select to anon, authenticated
  using (key in ('allowed_email_domain', 'policy_version', 'graduation_class_year'));

-- An explicit projection for new clients; SECURITY INVOKER also enforces the
-- underlying table's key allowlist. The old table read remains RLS-limited for
-- older shipped clients and realtime subscriptions.
create or replace view public.public_app_settings with (security_invoker = true) as
  select key, value from public.app_settings
  where key in ('allowed_email_domain', 'policy_version', 'graduation_class_year');
grant select on public.public_app_settings to anon, authenticated;

-- No shipped client submits support_requests. Reassert the earlier intentional
-- 20261234 restriction where staging missed it; keep moderation reads intact.
revoke insert, update, delete on public.support_requests from anon, authenticated;
commit;
