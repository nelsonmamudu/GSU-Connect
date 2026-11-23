-- Rollback for 20261205_group_limits.sql
drop trigger if exists guard_custom_group_creation on public.chats;
drop function if exists public.guard_custom_group_creation();
