-- Custom group limits (build spec 6.7): 2 groups per rolling 24 hours per member,
-- and no names that pass themselves off as the platform or university.
-- Applied to production on 2026-11-23. Rollback: supabase/rollbacks/20261205_group_limits_down.sql

create or replace function public.guard_custom_group_creation()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_role text;
  v_recent integer;
  v_name text;
begin
  if not coalesce(new.is_group, false) then return new; end if;
  if coalesce(new.group_type, '') <> 'custom' then return new; end if;

  select role into v_role from public.profiles where id = new.created_by;
  if v_role = 'admin' or public.is_founder() then return new; end if;

  v_name := lower(btrim(coalesce(new.name, '')));
  if v_name ~ '(gsu[[:space:]]*connect|gsu[[:space:]]*official|official[[:space:]]*gsu|(^|[^a-z])admin([^a-z]|$)|moderator|support|security)' then
    raise exception 'That name looks official. Choose a name clearly tied to your own group.';
  end if;

  select count(*) into v_recent
  from public.chats
  where created_by = new.created_by
    and is_group
    and group_type = 'custom'
    and created_at > now() - interval '24 hours';

  if v_recent >= 2 then
    raise exception 'You can create 2 groups a day. Try again tomorrow.';
  end if;

  return new;
end;
$$;

drop trigger if exists guard_custom_group_creation on public.chats;
create trigger guard_custom_group_creation before insert on public.chats
  for each row execute function public.guard_custom_group_creation();
