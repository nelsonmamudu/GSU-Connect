-- STAGING ONLY. Do not apply this migration to production until the owner
-- has approved the staging run and the Agora Pages secrets are set.
--
-- Agora calls and Live rooms:
--   * turns the voice_calls and live_rooms switches on at launch;
--   * creates public.live_rooms for audio-only rooms (never recorded);
--   * keeps public.calls as signalling only (the old p2p path is bypassed);
--   * enforces 3-hour rooms and host-only speaker control at the table;
--   * publishes live_rooms so listeners see hands and speakers live.
--
-- Rollback note: turning the switches off in the admin screen closes both
-- features immediately. Dropping public.live_rooms is a separate owner decision;
-- rooms are not recorded, so there is no audio data to remove.

-- 1. Switches on at launch ----------------------------------------------------
insert into public.feature_flags (key, label, description, enabled) values
  ('voice_calls', 'Voice calls', 'One-to-one voice and video calls.', true),
  ('live_rooms', 'Live rooms', 'Audio rooms students can join. Never recorded.', true)
on conflict (key) do update
  set enabled = true,
      description = excluded.description,
      updated_at = now();

-- 2. Live rooms table ---------------------------------------------------------
create table if not exists public.live_rooms (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references auth.users(id) on delete cascade,
  host_name text not null check (char_length(host_name) between 1 and 100),
  title text not null check (char_length(title) between 1 and 120),
  topic text not null default '' check (char_length(topic) <= 200),
  audience text not null default 'everyone'
    check (audience in ('everyone', 'connections', 'department')),
  allow_hand_raise boolean not null default true,
  status text not null default 'live' check (status in ('live', 'ended')),
  speakers uuid[] not null default '{}'::uuid[],
  raised_hands uuid[] not null default '{}'::uuid[],
  started_at timestamptz not null default now(),
  ends_at timestamptz not null default (now() + interval '3 hours'),
  ended_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_live_rooms_open
  on public.live_rooms (status, ends_at desc);

alter table public.live_rooms enable row level security;
revoke all on public.live_rooms from public, anon, authenticated;
grant select, insert, update on public.live_rooms to authenticated;

create policy "live rooms read"
  on public.live_rooms
  for select
  to authenticated
  using (public.is_approved());

create policy "live rooms insert host"
  on public.live_rooms
  for insert
  to authenticated
  with check (host_id = auth.uid() and public.is_approved());

create policy "live rooms update approved"
  on public.live_rooms
  for update
  to authenticated
  using (public.is_approved())
  with check (public.is_approved());

-- 3. Room rules --------------------------------------------------------------
-- Server time owns the 3-hour window and the host id. A listener may change
-- only their own raised hand, or remove themselves from speakers. Everything
-- else (title, status, speakers, ending the room) belongs to the host.
create or replace function phase1_private.live_room_guard()
returns trigger
language plpgsql
set search_path = ''
as $fn$
declare
  v_uid uuid := auth.uid();
begin
  if current_user not in ('authenticated', 'anon') then
    return new;
  end if;
  if v_uid is null then
    raise exception 'Sign in required' using errcode = '42501';
  end if;

  if tg_op = 'INSERT' then
    new.id := coalesce(new.id, gen_random_uuid());
    new.host_id := v_uid;
    new.status := 'live';
    new.speakers := '{}'::uuid[];
    new.raised_hands := '{}'::uuid[];
    new.started_at := now();
    new.ends_at := now() + interval '3 hours';
    new.ended_at := null;
    new.created_at := now();
    return new;
  end if;

  if new.id is distinct from old.id
     or new.host_id is distinct from old.host_id
     or new.started_at is distinct from old.started_at
     or new.ends_at is distinct from old.ends_at
     or new.created_at is distinct from old.created_at then
    raise exception 'Live room timing and host are fixed' using errcode = '42501';
  end if;

  if v_uid = old.host_id then
    if new.status = 'ended' and new.ended_at is null then
      new.ended_at := now();
    end if;
    if new.status = 'live' then
      new.ended_at := null;
    end if;
    return new;
  end if;

  if old.status <> 'live' then
    raise exception 'Live room has ended' using errcode = '42501';
  end if;
  if new.host_name is distinct from old.host_name
     or new.title is distinct from old.title
     or new.topic is distinct from old.topic
     or new.audience is distinct from old.audience
     or new.allow_hand_raise is distinct from old.allow_hand_raise
     or new.status is distinct from old.status
     or new.ended_at is distinct from old.ended_at then
    raise exception 'Only the host can change room details' using errcode = '42501';
  end if;

  if new.speakers is distinct from old.speakers then
    if not (
      new.speakers = array_remove(old.speakers, v_uid)
      and cardinality(new.speakers) = cardinality(old.speakers) - 1
    ) then
      raise exception 'Only the host can change speakers' using errcode = '42501';
    end if;
  end if;

  if new.raised_hands is distinct from old.raised_hands then
    if not (
      (
        not (v_uid = any(old.raised_hands))
        and new.raised_hands = array_append(old.raised_hands, v_uid)
      )
      or new.raised_hands = array_remove(old.raised_hands, v_uid)
    ) then
      raise exception 'Only your own hand can change' using errcode = '42501';
    end if;
  end if;

  return new;
end;
$fn$;

revoke all on function phase1_private.live_room_guard() from public, anon, authenticated;

drop trigger if exists aa_live_room_guard on public.live_rooms;
create trigger aa_live_room_guard
  before insert or update
  on public.live_rooms
  for each row execute function phase1_private.live_room_guard();

drop trigger if exists feature_guard_live_rooms on public.live_rooms;
create trigger feature_guard_live_rooms
  before insert or update or delete
  on public.live_rooms
  for each row execute function phase1_private.enforce_feature_flag('live_rooms');

-- 4. Realtime for listeners --------------------------------------------------
do $realtime$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1
       from pg_publication_tables
       where pubname = 'supabase_realtime'
         and schemaname = 'public'
         and tablename = 'live_rooms'
     ) then
    alter publication supabase_realtime add table public.live_rooms;
  end if;
end;
$realtime$;

notify pgrst, 'reload schema';
