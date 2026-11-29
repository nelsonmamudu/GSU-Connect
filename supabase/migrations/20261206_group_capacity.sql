-- Group capacity (build spec 6.7): an invite-only custom group holds at most
-- 256 members, including the person who created it. Campus, department and
-- level groups are open by access key and are not capped here.
-- Applied to production on 2026-11-23. Rollback: supabase/rollbacks/20261206_group_capacity_down.sql

create or replace function public.guard_group_capacity()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_group boolean;
  v_type text;
  v_meta text;
  v_count integer;
begin
  select c.is_group, c.group_type, coalesce(c.last_message, '')
    into v_group, v_type, v_meta
  from public.chats c
  where c.id = new.chat_id;

  if not coalesce(v_group, false) then return new; end if;
  if coalesce(v_type, '') <> 'custom' then return new; end if;
  if v_meta !~ '"accessKey"[[:space:]]*:[[:space:]]*"invited"' then return new; end if;

  -- Re-saving an existing member (pin or unread upsert) does not take a new seat.
  if exists (
    select 1 from public.chat_members m
    where m.chat_id = new.chat_id and m.user_id = new.user_id
  ) then
    return new;
  end if;

  select count(*) into v_count from public.chat_members where chat_id = new.chat_id;

  if v_count >= 256 then
    raise exception 'This group is full. A group holds up to 256 members.';
  end if;

  return new;
end;
$$;

drop trigger if exists guard_group_capacity on public.chat_members;
create trigger guard_group_capacity before insert on public.chat_members
  for each row execute function public.guard_group_capacity();
