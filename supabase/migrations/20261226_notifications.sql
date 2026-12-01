-- Notification centre, push devices and notification preferences.
--
-- Batch 4 (Reach). Three pieces:
--   1. notifications        — one row per person, written only by triggers/security-definer code
--   2. notification_preferences — the settings toggles, which are read by the triggers
--   3. push_devices         — FCM registration tokens, written only by RPC
--
-- Why a table and not just push: a phone that is asleep, offline or has push denied
-- still needs to see what happened. The in-app centre reads this table; push is a
-- second delivery of the same row, not a separate system.
--
-- Fan-out happens in the database: whoever publishes a notice does not have to know
-- who should hear about it, and a client can never forge a notification for someone
-- else (there is no insert policy on the table).
--
-- Rollback: supabase/rollbacks/20261226_notifications_down.sql

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('notice', 'chat', 'moderation', 'system')),
  title text not null,
  body text,
  -- App-relative deep link, e.g. ?notice=<uuid> or ?chat=<uuid>.
  link text,
  entity_id uuid,
  read_at timestamptz,
  -- Set when the row has been handed to the push function, so it is never sent twice.
  pushed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists notifications_user_created_idx
  on public.notifications (user_id, created_at desc);

create index if not exists notifications_unread_idx
  on public.notifications (user_id)
  where read_at is null;

create index if not exists notifications_pending_push_idx
  on public.notifications (created_at)
  where pushed_at is null;

alter table public.notifications enable row level security;

drop policy if exists "Read own notifications" on public.notifications;
create policy "Read own notifications"
  on public.notifications
  for select
  to authenticated
  using (user_id = (select auth.uid()));

-- Marking read is the only client write, and only on your own rows.
drop policy if exists "Update own notifications" on public.notifications;
create policy "Update own notifications"
  on public.notifications
  for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

revoke all on table public.notifications from anon, authenticated;
grant select, update on table public.notifications to authenticated;

-- Preferences -----------------------------------------------------------------

create table if not exists public.notification_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  push_enabled boolean not null default true,
  notices boolean not null default true,
  chats boolean not null default true,
  moderation boolean not null default true,
  quiet_hours_start time,
  quiet_hours_end time,
  updated_at timestamptz not null default now()
);

alter table public.notification_preferences enable row level security;

drop policy if exists "Read own notification preferences" on public.notification_preferences;
create policy "Read own notification preferences"
  on public.notification_preferences
  for select
  to authenticated
  using (user_id = (select auth.uid()));

-- No insert/update policy: every write goes through set_notification_preferences().
revoke all on table public.notification_preferences from anon, authenticated;
grant select on table public.notification_preferences to authenticated;

-- Push devices ----------------------------------------------------------------

create table if not exists public.push_devices (
  token text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  platform text not null default 'web',
  user_agent text,
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);

create index if not exists push_devices_user_idx
  on public.push_devices (user_id)
  where enabled;

alter table public.push_devices enable row level security;

-- Deliberately no policies: a browser never reads or writes this table directly.
-- register_push_device() and disable_push_device() are the only doors.
revoke all on table public.push_devices from anon, authenticated;

comment on table public.push_devices is
  'FCM registration tokens. Written only by register_push_device(); never readable by clients.';

-- Helpers ---------------------------------------------------------------------

-- A missing preferences row means "everything on": a new account should hear about
-- a notice without having to visit settings first.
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
               else true
             end
        from public.notification_preferences np
       where np.user_id = p_user
    ),
    true
  );
$function$;

-- Quiet hours are wall-clock in Gombe, not UTC.
create or replace function public.notification_quiet_now(p_start time, p_end time)
returns boolean
language sql stable
set search_path = ''
as $function$
  select case
           when p_start is null or p_end is null or p_start = p_end then false
           when p_start < p_end then local_time >= p_start and local_time < p_end
           else local_time >= p_start or local_time < p_end
         end
    from (select (now() at time zone 'Africa/Lagos')::time as local_time) clock;
$function$;

create or replace function public.notify_user(
  p_user uuid,
  p_kind text,
  p_title text,
  p_body text,
  p_link text,
  p_entity uuid
)
returns void
language plpgsql security definer
set search_path = ''
as $function$
begin
  if p_user is null then
    return;
  end if;

  if not public.notification_pref_allows(p_user, p_kind) then
    return;
  end if;

  insert into public.notifications (user_id, kind, title, body, link, entity_id)
  values (p_user, p_kind, left(p_title, 160), left(coalesce(p_body, ''), 400), p_link, p_entity);
end
$function$;

-- Fan-out: an approved notice reaches everyone it is addressed to.
create or replace function public.notify_approved_notice()
returns trigger
language plpgsql security definer
set search_path = ''
as $function$
declare
  tier text;
begin
  if new.approval_status <> 'approved' then
    return new;
  end if;

  -- Only on the transition into approved, not on every later update.
  if tg_op = 'UPDATE' and old.approval_status = 'approved' then
    return new;
  end if;

  tier := coalesce(new.scope_tier, new.audience_kind, 'global');

  insert into public.notifications (user_id, kind, title, body, link, entity_id)
  select p.id,
         'notice',
         'New notice: ' || left(coalesce(new.title, 'Notice'), 120),
         left(coalesce(new.body, ''), 200),
         '?notice=' || new.id,
         new.id
    from public.profiles p
   where p.status = 'approved'
     and p.id <> coalesce(new.author_id, '00000000-0000-0000-0000-000000000000'::uuid)
     and case tier
           when 'faculty' then p.faculty = new.target_faculty
           when 'department' then p.department = new.target_department
           when 'level' then p.department = new.target_department
                             and p.level = new.target_level
           else true
         end
     and public.notification_pref_allows(p.id, 'notice');

  return new;
end
$function$;

drop trigger if exists announcements_notify_approved on public.announcements;
create trigger announcements_notify_approved
  after insert or update of approval_status on public.announcements
  for each row execute function public.notify_approved_notice();

-- Fan-out: a chat message reaches the members who have not muted that chat.
create or replace function public.notify_chat_message()
returns trigger
language plpgsql security definer
set search_path = ''
as $function$
declare
  sender_name text;
  preview text;
begin
  if coalesce(new.is_deleted, false) then
    return new;
  end if;

  select coalesce(nullif(btrim(p.full_name), ''), 'Someone')
    into sender_name
    from public.profiles p
   where p.id = new.sender_id;

  preview := coalesce(
    nullif(btrim(new.content), ''),
    case when new.media_url is not null then 'Sent an attachment' else 'New message' end
  );

  insert into public.notifications (user_id, kind, title, body, link, entity_id)
  select m.user_id,
         'chat',
         coalesce(sender_name, 'New message'),
         left(preview, 140),
         '?chat=' || new.chat_id,
         new.chat_id
    from public.chat_members m
   where m.chat_id = new.chat_id
     and m.user_id <> new.sender_id
     and not coalesce(m.muted, false)
     and public.notification_pref_allows(m.user_id, 'chat');

  return new;
end
$function$;

drop trigger if exists messages_notify_members on public.messages;
create trigger messages_notify_members
  after insert on public.messages
  for each row execute function public.notify_chat_message();

-- Client RPCs -----------------------------------------------------------------

create or replace function public.notifications_page(
  p_limit integer default 30,
  p_before timestamptz default null
)
returns setof public.notifications
language sql stable security definer
set search_path = ''
as $function$
  select n.*
    from public.notifications n
   where n.user_id = auth.uid()
     and (p_before is null or n.created_at < p_before)
   order by n.created_at desc
   limit greatest(1, least(coalesce(p_limit, 30), 100));
$function$;

create or replace function public.notifications_unread_count()
returns integer
language sql stable security definer
set search_path = ''
as $function$
  select count(*)::int
    from public.notifications n
   where n.user_id = auth.uid()
     and n.read_at is null;
$function$;

-- p_ids null means "everything I have".
create or replace function public.mark_notifications_read(p_ids uuid[] default null)
returns integer
language plpgsql security definer
set search_path = ''
as $function$
declare
  v_count integer;
begin
  update public.notifications n
     set read_at = now()
   where n.user_id = auth.uid()
     and n.read_at is null
     and (p_ids is null or n.id = any (p_ids));

  get diagnostics v_count = row_count;
  return v_count;
end
$function$;

create or replace function public.my_notification_preferences()
returns public.notification_preferences
language sql stable security definer
set search_path = ''
as $function$
  select coalesce(
    (select np from public.notification_preferences np where np.user_id = auth.uid()),
    row(
      auth.uid(),
      true, true, true, true,
      null::time, null::time,
      now()
    )::public.notification_preferences
  );
$function$;

create or replace function public.set_notification_preferences(
  p_push_enabled boolean default null,
  p_notices boolean default null,
  p_chats boolean default null,
  p_moderation boolean default null,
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

create or replace function public.register_push_device(
  p_token text,
  p_platform text default 'web',
  p_user_agent text default null
)
returns void
language plpgsql security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then
    raise exception 'Sign in to enable push' using errcode = '42501';
  end if;

  if p_token is null or length(btrim(p_token)) < 20 then
    raise exception 'A push token is required' using errcode = '22023';
  end if;

  insert into public.push_devices (token, user_id, platform, user_agent, enabled, last_seen_at)
  values (btrim(p_token), v_user, coalesce(nullif(btrim(p_platform), ''), 'web'),
          left(p_user_agent, 400), true, now())
  on conflict (token) do update
    set user_id = v_user,
        platform = excluded.platform,
        user_agent = excluded.user_agent,
        enabled = true,
        last_seen_at = now();
end
$function$;

create or replace function public.disable_push_device(p_token text)
returns void
language plpgsql security definer
set search_path = ''
as $function$
begin
  if auth.uid() is null then
    raise exception 'Sign in to change push devices' using errcode = '42501';
  end if;

  update public.push_devices
     set enabled = false,
         last_seen_at = now()
   where token = p_token
     and user_id = auth.uid();
end
$function$;

-- Push dispatch ---------------------------------------------------------------

-- Hands recent un-pushed notifications to the push-send edge function through
-- pg_net. With no function URL in Vault this is a no-op, so the in-app centre works
-- before push is configured.
create or replace function public.push_dispatch(p_limit integer default 100)
returns integer
language plpgsql security definer
set search_path = ''
as $function$
declare
  v_url text;
  v_token text;
  v_ids uuid[];
begin
  begin
    select decrypted_secret into v_url
      from vault.decrypted_secrets
     where name = 'push_function_url'
     limit 1;

    select decrypted_secret into v_token
      from vault.decrypted_secrets
     where name = 'push_function_token'
     limit 1;
  exception
    when undefined_table or invalid_schema_name then
      return 0;
  end;

  if v_url is null or length(v_url) = 0 then
    return 0;
  end if;

  select array_agg(s.id) into v_ids
    from (
      select n.id
        from public.notifications n
        left join public.notification_preferences np on np.user_id = n.user_id
       where n.pushed_at is null
         and n.created_at > now() - interval '20 minutes'
         and coalesce(np.push_enabled, true)
         and not public.notification_quiet_now(np.quiet_hours_start, np.quiet_hours_end)
       order by n.created_at
       limit greatest(1, least(coalesce(p_limit, 100), 500))
    ) s;

  if v_ids is null or cardinality(v_ids) = 0 then
    return 0;
  end if;

  perform net.http_post(
    url := v_url,
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || coalesce(v_token, '')
    ),
    body := jsonb_build_object('notification_ids', to_jsonb(v_ids)),
    timeout_milliseconds := 10000
  );

  update public.notifications
     set pushed_at = now()
   where id = any (v_ids);

  return cardinality(v_ids);
end
$function$;

-- Every minute; harmless while push_function_url is unset.
do $schedule$
begin
  perform cron.schedule('gsu-push-dispatch', '* * * * *', $cron$select public.push_dispatch()$cron$);
exception
  when others then
    -- pg_cron missing or already scheduled by another owner: the app still works.
    null;
end
$schedule$;

-- Realtime so the bell updates without a refresh.
do $realtime$
begin
  alter publication supabase_realtime add table public.notifications;
exception
  when duplicate_object then null;
  when undefined_object then null;
end
$realtime$;

-- Grants ----------------------------------------------------------------------

revoke all on function public.notification_pref_allows(uuid, text) from public, anon, authenticated;
revoke all on function public.notification_quiet_now(time, time) from public, anon, authenticated;
revoke all on function public.notify_user(uuid, text, text, text, text, uuid) from public, anon, authenticated;
revoke all on function public.notify_approved_notice() from public, anon, authenticated;
revoke all on function public.notify_chat_message() from public, anon, authenticated;
revoke all on function public.push_dispatch(integer) from public, anon, authenticated;

revoke all on function public.notifications_page(integer, timestamptz) from public, anon;
revoke all on function public.notifications_unread_count() from public, anon;
revoke all on function public.mark_notifications_read(uuid[]) from public, anon;
revoke all on function public.my_notification_preferences() from public, anon;
revoke all on function public.set_notification_preferences(boolean, boolean, boolean, boolean, time, time, boolean) from public, anon;
revoke all on function public.register_push_device(text, text, text) from public, anon;
revoke all on function public.disable_push_device(text) from public, anon;

grant execute on function public.notifications_page(integer, timestamptz) to authenticated;
grant execute on function public.notifications_unread_count() to authenticated;
grant execute on function public.mark_notifications_read(uuid[]) to authenticated;
grant execute on function public.my_notification_preferences() to authenticated;
grant execute on function public.set_notification_preferences(boolean, boolean, boolean, boolean, time, time, boolean) to authenticated;
grant execute on function public.register_push_device(text, text, text) to authenticated;
grant execute on function public.disable_push_device(text) to authenticated;

comment on table public.notifications is
  'One row per person per event. Written by database triggers only; a client can read and mark read, never insert.';
