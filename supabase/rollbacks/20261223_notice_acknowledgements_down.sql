-- Rollback for 20261223_notice_acknowledgements.sql.
drop function if exists public.notice_ack_state(uuid[]);
drop function if exists public.acknowledge_notice(uuid);
drop table if exists public.notice_acknowledgements;
