-- Table and column privileges are additive; revoke both before the allowlist.
revoke update on public.profiles from public,anon,authenticated;
do $fn$
declare cols text;
begin
 select string_agg(quote_ident(attname),',') into cols from pg_attribute
 where attrelid='public.profiles'::regclass and attnum>0 and not attisdropped;
 execute format('revoke update (%s) on public.profiles from public,anon,authenticated',cols);
end $fn$;
grant update (full_name,phone,photo_url,avatar_id,blocked_users,study_courses,study_bio,last_seen,updated_at) on public.profiles to authenticated;
-- The proof path is not a general editable profile field. Attach only an
-- existing object under the caller's folder while awaiting review.
create function public.attach_own_proof(p_path text) returns void
language plpgsql security definer set search_path='' as $fn$
declare v_uid uuid:=auth.uid();
begin
 if v_uid is null or p_path is null or length(p_path)>200 or position('..' in p_path)>0
    or position(chr(92) in p_path)>0 or split_part(p_path,'/',2)=''
    or p_path<>v_uid::text||'/'||split_part(p_path,'/',2) then raise exception 'Invalid proof path'; end if;
 if not exists(select 1 from storage.objects o where o.bucket_id='id-cards' and o.name=p_path and (o.owner_id=v_uid::text or o.owner=v_uid)) then raise exception 'Proof object not found'; end if;
 update public.profiles set id_card_path=p_path,updated_at=now() where id=v_uid and status in ('pending','rejected');
 if not found then raise exception 'Proof cannot be attached'; end if;
end $fn$;
revoke all on function public.attach_own_proof(text) from public,anon,authenticated;
grant execute on function public.attach_own_proof(text) to authenticated;
