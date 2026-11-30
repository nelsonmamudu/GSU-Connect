-- Rollback for 20261225_anon_execute_lockdown.sql.
--
-- Re-opens anon EXECUTE on every public function. This restores the previous posture
-- exactly: anon had execute on all of them, so a blanket grant is faithful.
do $rollback$
declare
  fn record;
begin
  for fn in
    select p.oid::regprocedure as sig
      from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public'
       and p.prokind = 'f'
       and not exists (
         select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e'
       )
  loop
    execute format('grant execute on function %s to anon', fn.sig);
  end loop;
end
$rollback$;

comment on schema public is NULL;
