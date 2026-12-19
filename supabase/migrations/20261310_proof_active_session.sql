-- A stale signed token must not attach a new proof.
create or replace function public.attach_own_proof(p_path text) returns void
language plpgsql security definer set search_path='' as $fn$
declare v_uid uuid:=auth.uid();
begin
 if v_uid is null or not public.active_app_session() then raise exception 'Active session required'; end if;
 if p_path is null or length(p_path)>200 or position('..' in p_path)>0
    or position(chr(92) in p_path)>0 or split_part(p_path,'/',2)=''
    or p_path<>v_uid::text||'/'||split_part(p_path,'/',2) then raise exception 'Invalid proof path'; end if;
 if not exists(select 1 from storage.objects o where o.bucket_id='id-cards' and o.name=p_path and (o.owner_id=v_uid::text or o.owner=v_uid)) then raise exception 'Proof object not found'; end if;
 update public.profiles set id_card_path=p_path,updated_at=now() where id=v_uid and status in ('pending','rejected');
 if not found then raise exception 'Proof cannot be attached'; end if;
end $fn$;
