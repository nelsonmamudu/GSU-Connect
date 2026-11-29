-- Rollback for 20261206_group_capacity.sql
drop trigger if exists guard_group_capacity on public.chat_members;
drop function if exists public.guard_group_capacity();
