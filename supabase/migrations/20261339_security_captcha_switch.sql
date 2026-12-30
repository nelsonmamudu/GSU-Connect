-- The human check on sign-in, added as a switch that is off.
--
-- 20261324 seeded every key the client knew about at the time. Screen 12
-- ('human-check') arrived after it, so this migration adds its row to the same
-- table the switch system already reads. Nothing else changes: the row is
-- inserted off, and an existing row is never turned on by a deployment.
--
-- Why a switch at all: the puzzle is drawn and wired, but nothing server-side
-- scores the answer yet. With the row off, sign-in behaves exactly as it does
-- today and the screen is never reached. Turning it on is a deliberate act,
-- after the scoring endpoint and the support door from the design exist.
--
-- This migration is written and NOT applied.

insert into public.feature_flags (key, label, description, enabled) values
  ('security_captcha_enabled', 'Quick check on sign-in', 'The slide puzzle shown before signing in when an account looks automated. Off at launch.', false)
on conflict (key) do update
  set label = excluded.label,
      description = excluded.description
  where public.feature_flags.label is distinct from excluded.label
     or public.feature_flags.description is distinct from excluded.description;
