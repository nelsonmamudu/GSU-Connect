-- Rollback for 20261213_id_card_path_guard.sql
drop trigger if exists profiles_id_card_guard on public.profiles;
drop trigger if exists profiles_id_card_guard_insert on public.profiles;
drop function if exists public.guard_id_card_path();
drop function if exists public.guard_id_card_path_insert();
