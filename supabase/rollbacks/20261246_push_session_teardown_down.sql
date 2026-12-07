-- Rollback for 20261246_push_session_teardown.sql
--
-- Restores register_push_device() and delete_own_account() exactly as they were
-- live before 20261246 (bodies copied from pg_get_functiondef on production;
-- md5 of each definition: register_push_device e49580156f86d475808a83ba2d8b7cab,
-- delete_own_account 36eef25c153a5c4c99e02e005bcacd76), drops
-- push_deliverable_devices() and drops push_devices.session_id.
--
-- Order matters: deploy the previous push-send (which reads push_devices
-- directly) BEFORE running this, or push-send fails on the missing RPC. The
-- functions are replaced before the column is dropped, so register never runs
-- against a column that is gone. CREATE OR REPLACE keeps the existing grants;
-- they are re-asserted below as they stand live.

drop function if exists public.push_deliverable_devices(uuid[]);

CREATE OR REPLACE FUNCTION public.register_push_device(p_token text, p_platform text DEFAULT 'web'::text, p_user_agent text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ declare v_user uuid := auth.uid(); begin if v_user is null then raise exception 'Sign in to enable push' using errcode = '42501'; end if; if p_token is null or length(btrim(p_token)) < 20 then raise exception 'A push token is required' using errcode = '22023'; end if; insert into public.push_devices (token, user_id, platform, user_agent, enabled, last_seen_at) values (btrim(p_token), v_user, coalesce(nullif(btrim(p_platform), ''), 'web'), left(p_user_agent, 400), true, now()) on conflict (token) do update set user_id = v_user, platform = excluded.platform, user_agent = excluded.user_agent, enabled = true, last_seen_at = now(); end $function$
;

CREATE OR REPLACE FUNCTION public.delete_own_account()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$begin if not public.active_app_session() then raise exception 'Approved account required'; end if; return phase1_private.delete_own_account(); end$function$
;

alter table public.push_devices drop column if exists session_id;

revoke all on function public.register_push_device(text, text, text) from public, anon;
grant execute on function public.register_push_device(text, text, text) to authenticated;

revoke all on function public.delete_own_account() from public, anon;
grant execute on function public.delete_own_account() to authenticated, service_role;

notify pgrst, 'reload schema';
