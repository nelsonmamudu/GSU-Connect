-- Push sign-out teardown: a device row follows the login session that registered it.
--
-- Before this, nothing on the server reacted to a sign-out: push-send sent to
-- every enabled row of a user, so a signed-out phone kept receiving the previous
-- account's chats and notices. After this:
--
--   1. push_devices.session_id records the auth session (auth.jwt()->>'session_id')
--      that last registered the token. No foreign key: auth.sessions belongs to
--      Supabase Auth. NULL marks a legacy row (registered before this migration);
--      legacy rows stay deliverable and pick up a session at their next register.
--   2. register_push_device() stores that session on insert and on the token move
--      (the token is the primary key, so registering it under a new account
--      already moves it; now the session moves with it).
--   3. delete_own_account() also deletes the caller's push_devices rows. The auth
--      user is kept (the account is anonymised), so the ON DELETE CASCADE from
--      auth.users never fires on its own.
--   4. push_deliverable_devices(uuid[]) is the only list push-send reads: enabled,
--      owner approved, not expired, not anonymised, and session NULL or still
--      present (and not past not_after) in auth.sessions. Service role only.
--
-- Notification creation and the in-app list are unchanged.

alter table public.push_devices
  add column if not exists session_id uuid;

comment on column public.push_devices.session_id is
  'auth.sessions.id of the session that last registered this token. No FK by design. '
  'NULL = legacy row from before 20261246, still deliverable.';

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
  v_session uuid := nullif(auth.jwt()->>'session_id', '')::uuid;
begin
  if v_user is null then
    raise exception 'Sign in to enable push' using errcode = '42501';
  end if;

  if p_token is null or length(btrim(p_token)) < 20 then
    raise exception 'A push token is required' using errcode = '22023';
  end if;

  insert into public.push_devices (token, user_id, session_id, platform, user_agent, enabled, last_seen_at)
  values (btrim(p_token), v_user, v_session, coalesce(nullif(btrim(p_platform), ''), 'web'),
          left(p_user_agent, 400), true, now())
  on conflict (token) do update
    set user_id = v_user,
        session_id = v_session,
        platform = excluded.platform,
        user_agent = excluded.user_agent,
        enabled = true,
        last_seen_at = now();
end
$function$;

create or replace function public.delete_own_account()
returns jsonb
language plpgsql security definer
set search_path = ''
as $function$
declare
  v_result jsonb;
begin
  if not public.active_app_session() then
    raise exception 'Approved account required';
  end if;
  v_result := phase1_private.delete_own_account();
  -- Same transaction: if the anonymisation above raised, no row is touched.
  delete from public.push_devices where user_id = auth.uid();
  return v_result;
end
$function$;

create or replace function public.push_deliverable_devices(p_user_ids uuid[])
returns table (token text, user_id uuid)
language sql stable security definer
set search_path = ''
as $function$
  select d.token, d.user_id
    from public.push_devices d
    join public.profiles p on p.id = d.user_id
   where d.user_id = any(p_user_ids)
     and d.enabled
     and p.status = 'approved'
     and p.anonymized_at is null
     and (p.expires_at is null or p.expires_at > now())
     and (
       d.session_id is null
       or exists (
         select 1
           from auth.sessions s
          where s.id = d.session_id
            and s.user_id = d.user_id
            and (s.not_after is null or s.not_after > now())
       )
     )
$function$;

comment on function public.push_deliverable_devices(uuid[]) is
  'Tokens push-send may deliver to. Service role only; never callable by clients.';

revoke all on function public.register_push_device(text, text, text) from public, anon;
grant execute on function public.register_push_device(text, text, text) to authenticated;

revoke all on function public.delete_own_account() from public, anon;
grant execute on function public.delete_own_account() to authenticated;

revoke all on function public.push_deliverable_devices(uuid[]) from public, anon, authenticated;
grant execute on function public.push_deliverable_devices(uuid[]) to service_role;

notify pgrst, 'reload schema';
