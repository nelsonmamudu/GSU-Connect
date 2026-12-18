-- Persistent one-to-one study partner invites. Only invite participants can
-- read their rows; clients may create/withdraw only their own outgoing invites.
create table if not exists public.study_partner_invites (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint study_partner_invites_distinct_people check (sender_id <> recipient_id),
  constraint study_partner_invites_unique_pair unique (sender_id, recipient_id)
);

alter table public.study_partner_invites enable row level security;

create policy "participants read study partner invites"
  on public.study_partner_invites for select to authenticated
  using (sender_id = auth.uid() or recipient_id = auth.uid());

create policy "approved members send study partner invites"
  on public.study_partner_invites for insert to authenticated
  with check (
    sender_id = auth.uid()
    and public.is_approved()
    and exists (
      select 1 from public.public_profiles recipient
      where recipient.id = recipient_id
        and recipient.status = 'approved'
        and (recipient.expires_at is null or recipient.expires_at > now())
    )
  );

create policy "senders withdraw study partner invites"
  on public.study_partner_invites for delete to authenticated
  using (sender_id = auth.uid() and public.is_approved());

grant select, insert, delete on public.study_partner_invites to authenticated;
revoke all on public.study_partner_invites from anon;

create index if not exists study_partner_invites_recipient_pending_idx
  on public.study_partner_invites (recipient_id, created_at desc);
