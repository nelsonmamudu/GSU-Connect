-- Phase 1 baseline: realtime publication membership.
-- Source: pg_publication_tables where pubname = 'supabase_realtime'.
--
-- 12 tables are in the publication. That looks complete, but it is not what the
-- repository's 20261210_realtime_publication.sql intends to publish, so read the
-- comparison below before treating this file as the target.
--
-- Tables are added with `alter publication ... add table`; the publication itself
-- is created by Supabase when the project is created, so only membership needs
-- reproducing.

alter publication supabase_realtime add table public.announcements;
alter publication supabase_realtime add table public.app_settings;
alter publication supabase_realtime add table public.calls;
alter publication supabase_realtime add table public.chat_members;
alter publication supabase_realtime add table public.confession_upvotes;
alter publication supabase_realtime add table public.departments;
alter publication supabase_realtime add table public.entry_changes;
alter publication supabase_realtime add table public.lecturer_radars;
alter publication supabase_realtime add table public.message_reports;
alter publication supabase_realtime add table public.messages;
alter publication supabase_realtime add table public.polls;
alter publication supabase_realtime add table public.statuses;

-- ---------------------------------------------------------------------------
-- Repository intent versus production
-- ---------------------------------------------------------------------------
-- 20261210_realtime_publication.sql names six tables as the Phase 0 target:
--   chat_members, confession_upvotes, messages, statuses, moments, chats
-- Production publishes four of those six: chat_members, confession_upvotes,
-- messages and statuses. `moments` and `chats` are missing.
--
-- It also publishes eight tables the repository migration does not mention:
-- announcements, app_settings, calls, departments, entry_changes,
-- lecturer_radars, message_reports, polls.
--
-- Which set is correct is a Phase 1 decision, not something this export can
-- settle. What it does establish is that Phase 0 steps 3 to 6 were never applied
-- to production: the publication is close to the original migration rather than
-- the hardened target.
--
-- Realtime respects row level security, so a table being in the publication does
-- not by itself let a subscriber see rows. It does mean change events are emitted
-- for it, and every one of these twelve is gated by the workspace_gate policy.
