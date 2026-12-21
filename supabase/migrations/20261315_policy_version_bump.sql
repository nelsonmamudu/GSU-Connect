-- Bump app_settings.policy_version for the 2026-12-21 Terms & Privacy Policy rewrite.
-- NOTE: Unapplied locally until reviewed and pushed to production.

insert into public.app_settings (key, value)
values ('policy_version', '2026-12-21')
on conflict (key) do update
  set value = excluded.value;
