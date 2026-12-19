-- Explicit backslash detection avoids SQL LIKE escape differences. Paths must
-- identify one existing object directly inside the authenticated owner's folder.
begin;
create or replace function public.guard_id_card_path()
returns trigger language plpgsql security invoker set search_path = '' as $function$
begin
  if current_user in ('authenticated','anon') and new.id_card_path is distinct from old.id_card_path and new.id_card_path is not null then
    if auth.uid() is null or split_part(new.id_card_path,'/',1) is distinct from auth.uid()::text then
      raise exception 'Proof must be uploaded to your own folder';
    end if;
    if length(new.id_card_path) > 200 or position('..' in new.id_card_path) > 0
       or position(chr(92) in new.id_card_path) > 0
       or split_part(new.id_card_path,'/',2) = ''
       or new.id_card_path <> auth.uid()::text || '/' || split_part(new.id_card_path,'/',2) then
      raise exception 'Invalid proof path';
    end if;
    if not exists (select from storage.objects o where o.bucket_id='id-cards' and o.name=new.id_card_path) then
      raise exception 'Upload the proof file before attaching it';
    end if;
    if coalesce(old.status,'') not in ('pending','rejected') then
      raise exception 'Proof can only be attached while your account is under review';
    end if;
  end if;
  return new;
end;
$function$;

create or replace function public.guard_id_card_path_insert()
returns trigger language plpgsql security invoker set search_path = '' as $function$
begin
  if current_user in ('authenticated','anon') and new.id_card_path is not null then
    if auth.uid() is null or split_part(new.id_card_path,'/',1) is distinct from auth.uid()::text
       or length(new.id_card_path) > 200 or position('..' in new.id_card_path) > 0
       or position(chr(92) in new.id_card_path) > 0
       or split_part(new.id_card_path,'/',2) = ''
       or new.id_card_path <> auth.uid()::text || '/' || split_part(new.id_card_path,'/',2) then
      raise exception 'Invalid proof path';
    end if;
    if not exists (select from storage.objects o where o.bucket_id='id-cards' and o.name=new.id_card_path) then
      raise exception 'Upload the proof file before attaching it';
    end if;
    if coalesce(new.status,'') not in ('pending','rejected') then
      raise exception 'Proof can only be attached while your account is under review';
    end if;
  end if;
  return new;
end;
$function$;
commit;
