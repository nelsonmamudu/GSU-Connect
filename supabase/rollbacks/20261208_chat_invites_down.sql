-- Rollback for 20261208_chat_invites.sql
drop function if exists public.my_chat_invites();
drop function if exists public.can_invite_to_chat(uuid, uuid);
drop function if exists public.accept_chat_invite(uuid);
drop function if exists public.decline_chat_invite(uuid);
drop table if exists public.chat_invites;
