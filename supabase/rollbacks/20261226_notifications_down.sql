-- Rollback for 20261226_notifications.sql

do $unschedule$
begin
  perform cron.unschedule('gsu-push-dispatch');
exception
  when others then null;
end
$unschedule$;

do $realtime$
begin
  alter publication supabase_realtime drop table public.notifications;
exception
  when others then null;
end
$realtime$;

drop trigger if exists messages_notify_members on public.messages;
drop trigger if exists announcements_notify_approved on public.announcements;

drop function if exists public.push_dispatch(integer);
drop function if exists public.disable_push_device(text);
drop function if exists public.register_push_device(text, text, text);
drop function if exists public.set_notification_preferences(boolean, boolean, boolean, boolean, time, time, boolean);
drop function if exists public.my_notification_preferences();
drop function if exists public.mark_notifications_read(uuid[]);
drop function if exists public.notifications_unread_count();
drop function if exists public.notifications_page(integer, timestamptz);
drop function if exists public.notify_chat_message();
drop function if exists public.notify_approved_notice();
drop function if exists public.notify_user(uuid, text, text, text, text, uuid);
drop function if exists public.notification_quiet_now(time, time);
drop function if exists public.notification_pref_allows(uuid, text);

drop table if exists public.push_devices;
drop table if exists public.notification_preferences;
drop table if exists public.notifications;
