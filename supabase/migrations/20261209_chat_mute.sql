-- Mute a conversation (build spec 6.5): a member can silence one chat without
-- leaving it. The flag lives on the member row, so it follows the account and
-- does not affect what anyone else sees.
-- Applied to production on 2026-11-23. Rollback: supabase/rollbacks/20261209_chat_mute_down.sql

alter table public.chat_members
  add column if not exists muted boolean not null default false;
