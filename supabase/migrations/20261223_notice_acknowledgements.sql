-- Notice acknowledgements.
--
-- A notice is only useful if you know it was seen. This adds a receipt: a student
-- taps "Acknowledge" on an approved notice, and staff can see how many people have.
--
-- Shape: one row per person per notice, so tapping twice is harmless and the count
-- is a simple group-by. Nothing here replaces read state for chats; a notice is a
-- deliberate "I have read this" act, not a scroll.
--
-- Writes go only through acknowledge_notice(), which refuses anything that is not an
-- approved, unexpired notice the caller is entitled to see. There is no insert
-- policy on the table, so a client cannot record an acknowledgement for somebody else.
--
-- Rollback: supabase/rollbacks/20261223_notice_acknowledgements_down.sql

create table if not exists public.notice_acknowledgements (
  notice_id uuid not null references public.announcements(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  acknowledged_at timestamptz not null default now(),
  primary key (notice_id, user_id)
);

create index if not exists notice_acknowledgements_notice_idx
  on public.notice_acknowledgements (notice_id);

alter table public.notice_acknowledgements enable row level security;

-- You can always see your own receipts.
drop policy if exists "Read own notice acknowledgements" on public.notice_acknowledgements;
create policy "Read own notice acknowledgements"
  on public.notice_acknowledgements
  for select
  to authenticated
  using (user_id = (select auth.uid()));

-- A reviewer of that notice can see its receipts; that is what makes the count work.
drop policy if exists "Reviewers can read notice acknowledgements" on public.notice_acknowledgements;
create policy "Reviewers can read notice acknowledgements"
  on public.notice_acknowledgements
  for select
  to authenticated
  using (
    exists (
      select 1
        from public.announcements a
       where a.id = notice_id
         and public.can_review_scoped_item(
               a.scope_tier, a.target_faculty, a.target_department, a.target_level
             )
    )
  );

create or replace function public.acknowledge_notice(p_notice uuid)
returns integer
language plpgsql security definer
set search_path = ''
as $function$
declare
  v_approved boolean;
  v_expires timestamptz;
  v_count integer;
begin
  if not coalesce(public.is_approved(), false) then
    raise exception 'Only approved accounts can acknowledge a notice' using errcode = '42501';
  end if;

  select a.approval_status = 'approved', a.expires_at
    into v_approved, v_expires
    from public.announcements a
   where a.id = p_notice;

  if v_approved is null then
    raise exception 'That notice does not exist' using errcode = 'P0002';
  end if;

  if not v_approved or v_expires is null or v_expires <= now() then
    raise exception 'That notice is not open for acknowledgement' using errcode = '22023';
  end if;

  insert into public.notice_acknowledgements (notice_id, user_id)
  values (p_notice, auth.uid())
  on conflict (notice_id, user_id) do nothing;

  select count(*)::int into v_count
    from public.notice_acknowledgements
   where notice_id = p_notice;

  return v_count;
end
$function$;

-- Counts for a list of notices, with the caller's own receipt in the same shape as the
-- table so a screen can render both without a second round trip.
create or replace function public.notice_ack_state(p_notices uuid[])
returns table (notice_id uuid, acknowledged_count integer, acknowledged_by_me boolean)
language sql stable security definer
set search_path = ''
as $function$
  select a.id as notice_id,
         count(na.user_id)::int as acknowledged_count,
         coalesce(bool_or(na.user_id = auth.uid()), false) as acknowledged_by_me
    from public.announcements a
    left join public.notice_acknowledgements na on na.notice_id = a.id
   where a.id = any (p_notices)
     and coalesce(public.is_approved(), false)
   group by a.id;
$function$;

revoke all on function public.acknowledge_notice(uuid) from public, anon;
revoke all on function public.notice_ack_state(uuid[]) from public, anon;
grant execute on function public.acknowledge_notice(uuid) to authenticated;
grant execute on function public.notice_ack_state(uuid[]) to authenticated;

comment on table public.notice_acknowledgements is
  'One row per person who acknowledged an approved notice. Written only by acknowledge_notice().';
