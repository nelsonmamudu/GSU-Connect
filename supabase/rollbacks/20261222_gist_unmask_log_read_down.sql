-- Rollback for 20261222_gist_unmask_log_read.sql.
drop function if exists public.gist_unmask_log(integer);
