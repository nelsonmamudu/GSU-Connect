-- Group invitations (build spec 6.7): being added to a private group is now an
-- invitation the person can accept or decline, instead of a silent membership.
-- Applied to production on 2026-11-23. Rollback: supabase/rollbacks/20261208_chat_invites_down.sql

create table if not exists public.chat_invites (
  id uuid primary key default gen_random_uuid(),
  chat_id uuid not null references public.chats(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  invited_by uuid references public.profiles(id) on delete set null,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  unique (chat_id, user_id)
);

create index if not exists idx_chat_invites_user_pending
  on public.chat_invites (user_id, status);

alter table public.chat_invites enable row level security;

drop policy if exists "invitee or inviter reads" on public.chat_invites;
create policy "invitee or inviter reads" on public.chat_invites
  for select to authenticated
  using (user_id = (select auth.uid()) or invited_by = (select auth.uid()));

create or replace function public.can_invite_to_chat(p_chat uuid, p_user uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.chats c
    where c.id = p_chat and c.created_by = auth.uid()
  ) and exists (
    select 1 from public.profiles p
    where p.id = p_user and p.status = 'approved'
  )
$$;
revoke all on function public.can_invite_to_chat(uuid, uuid) from public, anon;
grant execute on function public.can_invite_to_chat(uuid, uuid) to authenticated;

drop policy if exists "group creator sends invites" on public.chat_invites;
create policy "group creator sends invites" on public.chat_invites
  for insert to authenticated
  with check (
    invited_by = (select auth.uid())
    and public.can_invite_to_chat(chat_id, user_id)
  );

grant select, insert on public.chat_invites to authenticated;

-- The invitee is not a member yet, so the chats read policy hides the group
-- row from them. This returns just the invitation details they are entitled to.
create or replace function public.my_chat_invites()
returns table (id uuid, chat_id uuid, chat_name text, inviter_name text, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select ci.id, ci.chat_id, coalesce(c.name, ''), coalesce(p.full_name, ''), ci.created_at
  from public.chat_invites ci
  left join public.chats c on c.id = ci.chat_id
  left join public.profiles p on p.id = ci.invited_by
  where ci.user_id = auth.uid() and ci.status = 'pending'
  order by ci.created_at desc
  limit 20
$$;
revoke all on function public.my_chat_invites() from public, anon;
grant execute on function public.my_chat_invites() to authenticated;

-- Accept: adds the member row only after the invitation is accepted, so the
-- 256-seat rule on the group trigger still applies at that moment.
create or replace function public.accept_chat_invite(p_invite uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_invite public.chat_invites%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Sign in to respond to invitations.';
  end if;

  select * into v_invite
  from public.chat_invites
  where id = p_invite and user_id = auth.uid()
  for update;

  if v_invite.id is null then
    raise exception 'That invitation is no longer available.';
  end if;
  if v_invite.status <> 'pending' then
    raise exception 'You have already responded to this invitation.';
  end if;
  if not exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.status = 'approved'
  ) then
    raise exception 'Your account needs to be approved before you can join a group.';
  end if;

  insert into public.chat_members (chat_id, user_id)
  values (v_invite.chat_id, auth.uid())
  on conflict do nothing;

  update public.chat_invites
  set status = 'accepted', responded_at = now()
  where id = v_invite.id;

  return v_invite.chat_id;
end;
$$;

create or replace function public.decline_chat_invite(p_invite uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_invite public.chat_invites%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Sign in to respond to invitations.';
  end if;

  select * into v_invite
  from public.chat_invites
  where id = p_invite and user_id = auth.uid()
  for update;

  if v_invite.id is null then
    raise exception 'That invitation is no longer available.';
  end if;
  if v_invite.status <> 'pending' then
    raise exception 'You have already responded to this invitation.';
  end if;

  update public.chat_invites
  set status = 'declined', responded_at = now()
  where id = v_invite.id;
end;
$$;

revoke all on function public.accept_chat_invite(uuid) from public, anon;
grant execute on function public.accept_chat_invite(uuid) to authenticated;
revoke all on function public.decline_chat_invite(uuid) from public, anon;
grant execute on function public.decline_chat_invite(uuid) to authenticated;

comment on table public.chat_invites is
  'Pending/accepted/declined invitations to private groups. Only the invitee and the inviter can see a row.';
