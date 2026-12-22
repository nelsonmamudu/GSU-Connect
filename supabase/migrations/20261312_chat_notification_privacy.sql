-- Notification bodies must not disclose message content on lock screens.
-- Keep the existing recipient, mute and preference checks unchanged.
create or replace function public.notify_chat_message()
returns trigger language plpgsql security definer set search_path = '' as $function$
declare sender_name text;
begin
  if coalesce(new.is_deleted, false) then return new; end if;
  select coalesce(nullif(btrim(p.full_name), ''), 'Someone') into sender_name
    from public.profiles p where p.id = new.sender_id;
  insert into public.notifications (user_id, kind, title, body, link, entity_id)
  select m.user_id, 'chat', coalesce(sender_name, 'New message'),
         'New message', '?chat=' || new.chat_id, new.chat_id
    from public.chat_members m
   where m.chat_id = new.chat_id and m.user_id <> new.sender_id
     and not coalesce(m.muted, false)
     and public.notification_pref_allows(m.user_id, 'chat');
  return new;
end
$function$;
