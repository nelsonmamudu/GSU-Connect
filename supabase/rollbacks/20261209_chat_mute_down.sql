-- Rollback for 20261209_chat_mute.sql
alter table public.chat_members drop column if exists muted;
