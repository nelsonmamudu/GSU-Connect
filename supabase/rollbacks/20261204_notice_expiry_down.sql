-- Rollback for 20261204_notice_expiry.sql
drop function if exists public.expire_stale_notices();
