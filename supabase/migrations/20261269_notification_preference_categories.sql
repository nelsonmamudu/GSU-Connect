-- Add the remaining real notification preferences used by Settings → Notifications.
-- All switches remain account-scoped and writable only through a SECURITY DEFINER RPC.

alter table public.notification_preferences
  add column if not exists mentions_replies boolean not null default true,
  add column if not exists class_reminders boolean not null default true,
  add column if not exists study_streaks boolean not null default true;

alter table public.notifications drop constraint if exists notifications_kind_check;
alter table public.notifications
  add constraint notifications_kind_check
  check (kind in ('notice', 'chat', 'moderation', 'system', 'mention', 'class_reminder', 'study_streak'));

create or replace function public.notification_pref_allows(p_user uuid, p_kind text)
returns boolean
language sql stable security definer
set search_path = ''
as $function$
  select coalesce(
    (
      select case p_kind
               when 'notice' then np.notices
               when 'chat' then np.chats
               when 'moderation' then np.moderation
               when 'mention' then np.mentions_replies
               when 'class_reminder' then np.class_reminders
               when 'study_streak' then np.study_streaks
               else true
             end
        from public.notification_preferences np
       where np.user_id = p_user
    ),
    true
  );
$function$;

-- This helper is intended for trusted notification triggers only. It accepts
-- an arbitrary user id, so it must not be callable by client roles.
revoke all on function public.notification_pref_allows(uuid, text) from public, anon, authenticated;

create or replace function public.my_notification_preferences()
returns public.notification_preferences
language sql stable security definer
set search_path = ''
as $function$
  select coalesce(
    (select np from public.notification_preferences np where np.user_id = auth.uid()),
    jsonb_populate_record(
      null::public.notification_preferences,
      jsonb_build_object(
        'user_id', auth.uid(),
        'push_enabled', true,
        'notices', true,
        'chats', true,
        'moderation', true,
        'mentions_replies', true,
        'class_reminders', true,
        'study_streaks', true,
        'quiet_hours_start', null,
        'quiet_hours_end', null,
        'updated_at', now()
      )
    )
  );
$function$;

create or replace function public.set_notification_preferences_v2(
  p_push_enabled boolean default null,
  p_notices boolean default null,
  p_chats boolean default null,
  p_moderation boolean default null,
  p_mentions_replies boolean default null,
  p_class_reminders boolean default null,
  p_study_streaks boolean default null,
  p_quiet_hours_start time default null,
  p_quiet_hours_end time default null,
  p_clear_quiet_hours boolean default false
)
returns public.notification_preferences
language plpgsql security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_row public.notification_preferences;
begin
  if v_user is null then
    raise exception 'Sign in to change notification settings' using errcode = '42501';
  end if;

  insert into public.notification_preferences (user_id)
  values (v_user)
  on conflict (user_id) do nothing;

  update public.notification_preferences np
     set push_enabled = coalesce(p_push_enabled, np.push_enabled),
         notices = coalesce(p_notices, np.notices),
         chats = coalesce(p_chats, np.chats),
         moderation = coalesce(p_moderation, np.moderation),
         mentions_replies = coalesce(p_mentions_replies, np.mentions_replies),
         class_reminders = coalesce(p_class_reminders, np.class_reminders),
         study_streaks = coalesce(p_study_streaks, np.study_streaks),
         quiet_hours_start = case
                               when p_clear_quiet_hours then null
                               else coalesce(p_quiet_hours_start, np.quiet_hours_start)
                             end,
         quiet_hours_end = case
                             when p_clear_quiet_hours then null
                             else coalesce(p_quiet_hours_end, np.quiet_hours_end)
                           end,
         updated_at = now()
   where np.user_id = v_user
  returning * into v_row;

  return v_row;
end
$function$;

revoke all on function public.set_notification_preferences_v2(boolean, boolean, boolean, boolean, boolean, boolean, boolean, time, time, boolean) from public, anon;
grant execute on function public.set_notification_preferences_v2(boolean, boolean, boolean, boolean, boolean, boolean, boolean, time, time, boolean) to authenticated;
