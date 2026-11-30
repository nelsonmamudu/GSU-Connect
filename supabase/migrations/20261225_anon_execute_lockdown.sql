-- Close anon EXECUTE on public functions.
--
-- Every function in `public` was reachable with nothing but the publishable key:
-- 137 of them carried `anon=X`, including set_role, administrative_decision and
-- reveal_anonymous_comment_author. Each of those already checks the caller inside,
-- so this is not a live hole, but it means the only thing between a stranger and
-- privileged work is the function's own guard. A mistake in one guard is then a
-- real breach rather than a 500.
--
-- After this, a signed-out caller can execute exactly six functions: the ones the
-- sign-in and sign-up screens call before there is a session. Everything else
-- demands a JWT. `service_role` keeps its grants, so edge functions are unaffected.
--
-- New functions: Postgres grants EXECUTE to PUBLIC by default, which anon inherits
-- through its role. Any future migration that adds a client-callable function must
-- end with the same two lines used here:
--   revoke all on function public.f(args) from public, anon;
--   grant execute on function public.f(args) to authenticated;
--
-- Rollback: supabase/rollbacks/20261225_anon_execute_lockdown_down.sql

do $lockdown$
declare
  fn record;
  -- The signed-out surface, verified against the client call sites.
  pre_auth text[] := array[
    'resolve_login',              -- login: identifier -> auth email
    'identifier_available',       -- sign-up: is this matric/staff id taken
    'list_departments',           -- sign-up: department picker
    'session_end_year',           -- sign-up: current session
    'entry_config',               -- sign-up: entry rules and cohort labels
    'entry_invite_department'     -- invite link shown before sign-in
  ];
begin
  for fn in
    select p.oid::regprocedure as sig, p.proname
      from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public'
       and p.prokind = 'f'
       and p.proname <> all (pre_auth)
       and not exists (
         select 1 from pg_depend d
          where d.objid = p.oid and d.deptype = 'e'
       )
  loop
    execute format('revoke execute on function %s from public, anon', fn.sig);
    execute format('grant execute on function %s to authenticated', fn.sig);
  end loop;

  -- And the six the signed-out app still needs.
  for fn in
    select p.oid::regprocedure as sig
      from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public'
       and p.proname = any (pre_auth)
  loop
    execute format('grant execute on function %s to anon, authenticated', fn.sig);
  end loop;
end
$lockdown$;

comment on schema public is
  'Client-callable functions are authenticated-only except the six sign-in/sign-up helpers. See 20261225_anon_execute_lockdown.sql.';
