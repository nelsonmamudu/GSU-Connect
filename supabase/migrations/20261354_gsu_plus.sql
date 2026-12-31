-- GSU Connect Plus: subscriptions, payment records and the launch switch.
--
-- GSU Plus is 500 naira a month or 4,500 naira a year, paid by card or bank
-- transfer through Paystack. A student reads only their own subscription and
-- payment rows. Paystack writes through the Pages Functions with the service
-- role key, which bypasses RLS, so no client can create or change a plan.
--
-- The switch `gsu_plus` ships on at launch (src/config/features.ts). Like the
-- other launch switches, the tables carry a trigger so a dark switch refuses
-- writes at the database, not only in the app.

create table if not exists public.gsu_plus_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  plan text not null check (plan in ('monthly', 'yearly')),
  status text not null default 'active'
    check (status in ('active', 'grace', 'cancelled', 'paused')),
  paystack_reference text,
  paystack_customer_code text,
  paystack_subscription_code text,
  paystack_email_token text,
  payment_method text check (payment_method is null or payment_method in ('card', 'bank_transfer', 'bank', 'ussd')),
  card_last4 text check (card_last4 is null or card_last4 ~ '^[0-9]{4}$'),
  current_period_start timestamptz not null default now(),
  current_period_end timestamptz not null,
  grace_until timestamptz,
  cancelled_at timestamptz,
  pause_ends_at timestamptz,
  reminder_sent_at timestamptz,
  streak_shields_granted integer not null default 0
    check (streak_shields_granted between 0 and 2),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.gsu_plus_subscriptions is
  'One row per student for GSU Connect Plus: plan, status, Paystack reference, current paid period and the 2 streak shields granted each month.';
comment on column public.gsu_plus_subscriptions.status is
  'active: paid and current. grace: a payment failed; Plus stays on for 5 days. cancelled: Plus stays until current_period_end. paused: no payment next month; Plus stays until current_period_end.';
comment on column public.gsu_plus_subscriptions.streak_shields_granted is
  '2 free streak shields granted with each paid month. Never more than 2 in one period.';

create table if not exists public.gsu_plus_payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  subscription_id uuid references public.gsu_plus_subscriptions(id) on delete set null,
  paystack_reference text not null unique,
  plan text not null check (plan in ('monthly', 'yearly')),
  amount_kobo integer not null check (amount_kobo > 0),
  currency text not null default 'NGN' check (currency = 'NGN'),
  status text not null default 'pending'
    check (status in ('pending', 'success', 'failed')),
  channel text check (channel is null or channel in ('card', 'bank_transfer', 'bank', 'ussd')),
  card_last4 text check (card_last4 is null or card_last4 ~ '^[0-9]{4}$'),
  receipt_email text,
  receipt_sent_at timestamptz,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.gsu_plus_payments is
  'Every Paystack attempt for GSU Plus. A success row is the receipt the student sees in Settings; the same receipt is emailed.';
comment on column public.gsu_plus_payments.amount_kobo is
  'Amount in kobo: 50000 = 500 naira, 450000 = 4,500 naira.';

create index if not exists gsu_plus_payments_user_idx
  on public.gsu_plus_payments (user_id, created_at desc);
create index if not exists gsu_plus_payments_reference_idx
  on public.gsu_plus_payments (paystack_reference);
create index if not exists gsu_plus_subscriptions_period_end_idx
  on public.gsu_plus_subscriptions (current_period_end)
  where status = 'active';

alter table public.gsu_plus_subscriptions enable row level security;
alter table public.gsu_plus_payments enable row level security;

create policy "students read own plus subscription"
  on public.gsu_plus_subscriptions for select to authenticated
  using (user_id = auth.uid());

create policy "students read own plus payments"
  on public.gsu_plus_payments for select to authenticated
  using (user_id = auth.uid());

revoke all on public.gsu_plus_subscriptions, public.gsu_plus_payments
  from public, anon, authenticated;
grant select on public.gsu_plus_subscriptions, public.gsu_plus_payments to authenticated;

-- Server-side switch enforcement, the same guard the other launch switches use.
drop trigger if exists feature_guard_gsu_plus_subscriptions on public.gsu_plus_subscriptions;
create trigger feature_guard_gsu_plus_subscriptions
  before insert or update or delete
  on public.gsu_plus_subscriptions
  for each row execute function phase1_private.enforce_feature_flag('gsu_plus');

drop trigger if exists feature_guard_gsu_plus_payments on public.gsu_plus_payments;
create trigger feature_guard_gsu_plus_payments
  before insert or update or delete
  on public.gsu_plus_payments
  for each row execute function phase1_private.enforce_feature_flag('gsu_plus');

-- The switch ships on at launch, like the other launch switches.
insert into public.feature_flags (key, label, description, enabled) values
  ('gsu_plus', 'GSU Connect Plus', 'The paid tier: profile themes, frames, card styles, stickers, badges and 2 streak shields a month.', true)
on conflict (key) do update
  set label = excluded.label,
      description = excluded.description,
      enabled = excluded.enabled
  where public.feature_flags.label is distinct from excluded.label
     or public.feature_flags.description is distinct from excluded.description
     or public.feature_flags.enabled is distinct from excluded.enabled;

notify pgrst, 'reload schema';
