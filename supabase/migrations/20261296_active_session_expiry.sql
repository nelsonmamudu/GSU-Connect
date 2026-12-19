-- A timed-out auth session can still have a row until the Auth service prunes it.
-- Treat its not_after deadline as expired immediately, including all existing
-- consumers of is_approved()/active_app_session().
create or replace function public.active_app_session() returns boolean
language sql stable security definer set search_path='' as $fn$
 select exists(select 1 from auth.sessions s
   where s.user_id=auth.uid()
     and s.id=nullif(auth.jwt()->>'session_id','')::uuid
     and (s.not_after is null or s.not_after>now()))
$fn$;
