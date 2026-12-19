-- Align the trigger with the owner/admin UPDATE policy. Immutable ownership and
-- identity remain protected even for an authenticated administrator.
create or replace function public.guard_status_update()
returns trigger language plpgsql set search_path = '' as $function$
begin
  if current_user in ('authenticated','anon') then
    if new.id is distinct from old.id or new.user_id is distinct from old.user_id
       or new.created_at is distinct from old.created_at then
      raise exception 'You cannot change these status fields' using errcode = '42501';
    end if;
    if old.user_id is distinct from auth.uid() and not public.is_admin()
       and (new.content is distinct from old.content or new.media_url is distinct from old.media_url
            or new.bg_color is distinct from old.bg_color or new.expires_at is distinct from old.expires_at) then
      raise exception 'You can only mark this status as viewed' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$function$;
