-- Even service-role callers cannot borrow another account's live session for a
-- can_* authorization decision. Keep the original non-service mismatch error.
do $migration$
declare f record; old_prefix text := ' if not phase1_private.review_session_active() then return false; end if; ';
 new_prefix text := ' if actor_id is distinct from auth.uid() then return false; end if; if not phase1_private.review_session_active() then return false; end if; ';
begin
 for f in select p.oid::regprocedure as sig,p.prosrc,pg_get_functiondef(p.oid) as def
   from pg_proc p join pg_namespace n on n.oid=p.pronamespace
   where n.nspname='public' and p.proname in ('can_manage_user','can_assign_role')
 loop
   if position(old_prefix in f.prosrc)=0 then raise exception 'Unexpected actor guard for %',f.sig; end if;
   execute replace(f.def,f.prosrc,replace(f.prosrc,old_prefix,new_prefix));
 end loop;
 if (select count(*) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in ('can_manage_user','can_assign_role')) <> 2 then raise exception 'Missing or overloaded actor functions'; end if;
end $migration$;
alter function public.accept_chat_invite(uuid) set search_path='';
alter function public.decline_chat_invite(uuid) set search_path='';
