-- Chapter 04, row 89: the deal kind of the p.89 card family, and its page (p.626).
--
-- p.89 draws six tiles and names one door each. Only one of those doors is a
-- screen the app can honour today, so this migration builds the deal and nothing
-- else: `deals` for what a partner offered, `deal_claims` for the code a student
-- shows at the counter, `deal_reports` for the row under it.
--
-- The design's own reason for `deal_claims` is in p.626's purpose line: "The QR
-- code is the student's one-time redemption code; the partner scans it in the
-- Partner app so deals are real and countable", with the note "Show at counter ->
-- code refreshes every 60 s". Two facts follow, and they decide the schema. A
-- code that a partner redeems and counts cannot be generated in the browser: a
-- client-side number is only proof to the device that drew it, and reinstalling
-- changes it. And "one use per student" is a row constraint, not a UI rule: the
-- primary key is (deal_id, account), so a student has exactly one live code and
-- cannot grow a queue of them by tapping.
--
-- The refresh is therefore an expiry on the row, not a timer in the page. The
-- client reads `expires_at` and counts down to it, so "Refreshes in 0:48" is the
-- server's number. `deal_code` re-issues only once the old code is dead, so a
-- double tap hands back the same code it just issued instead of silently
-- invalidating it in the student's hand.
--
-- The switch. `sponsored_posts` is dark at launch (src/config/features.ts), and
-- p.95 says the whole sponsored card vanishes when dark. So the tile is hidden in
-- the client AND refused here: `deal_code` opens with
-- `perform phase1_private.require_feature('sponsored_posts')`, the same one-line
-- guard 20261324 provides, which is why the registry entry moves from
-- `not-built` to `rpc`. Hiding is not enforcement; tests/feature-switches.test.ts
-- refuses a dark switch that cannot say how the server turns it down.
--
-- `report_deal` is deliberately NOT guarded. A deal that was shown while the
-- switch was on, or shown by an admin who turned it on for one campus and back
-- off, must stay reportable. Turning off an advertisement is never a reason a
-- student cannot flag it. Reporting is also the one write in this file that a
-- signed-in student may make directly, so it goes through a definer function into
-- `phase1_private` rather than a client-visible table, exactly as
-- `report_confession` does.
--
-- Not in this file, because nothing here needs it: no deals list screen, no
-- partner portal, no billing, no ad-review queue (p.629, p.633, p.591 - the
-- `partner_portal` switch, and its `beforeTurningOn` line is still true). There is
-- no way to write a deal from the app: `deals` has no INSERT or UPDATE policy, so
-- only a service-role key - an admin, or the portal when it exists - can publish
-- one. A student reads live deals or reads nothing.

create table if not exists public.deals (
  id uuid primary key default gen_random_uuid(),
  partner text not null check (char_length(partner) between 1 and 80),
  partner_slug text not null unique check (partner_slug ~ '^[a-z0-9][a-z0-9-]{1,40}$'),
  partner_verified boolean not null default false,
  title text not null check (char_length(title) between 1 and 90),
  category text not null default 'food'
    check (category in ('food', 'print', 'transport', 'data', 'retail', 'services')),
  discount text not null check (char_length(discount) between 1 and 24),
  blurb text check (blurb is null or char_length(blurb) <= 400),
  terms text check (terms is null or char_length(terms) <= 240),
  image_url text,
  hours text check (hours is null or char_length(hours) <= 40),
  distance_m int check (distance_m is null or distance_m between 0 and 100000),
  location_text text check (location_text is null or char_length(location_text) <= 120),
  maps_url text check (maps_url is null or maps_url ~ '^https://'),
  qr_root text not null check (qr_root ~ '^gsuconnect://deal/[a-z0-9-]{2,42}$'),
  valid_until timestamptz not null,
  status text not null default 'pending'
    check (status in ('pending', 'live', 'ended')),
  created_at timestamptz not null default now()
);

comment on table public.deals is
  'One partner offer shown as a deal tile in For You (design p.89) and opened as p.626. Published by hand or by the partner portal; the student app has no write path.';
comment on column public.deals.qr_root is
  'The deep link the redemption code is appended to. Stored rather than derived so the QR a student shows always points at the address the partner app was told to expect.';
comment on column public.deals.status is
  'pending is never readable by a student; live is readable while valid_until is in the future; ended keeps the row for the claim history and reads as nothing.';

alter table public.deals enable row level security;

-- A student sees live deals that have not run out. Not `status = 'live'` alone:
-- a live row whose window has passed would render "Valid until Friday, 8 PM"
-- behind a code that the counter would refuse.
create policy "students read live deals"
  on public.deals for select to authenticated
  using (status = 'live' and valid_until > now() and public.is_approved());

create index if not exists deals_live_window_idx
  on public.deals (valid_until) where status = 'live';

-- The claim. One row per student per deal, holding the code that is live right
-- now. `phase1_private` because neither half of the pair may read the other's
-- claims: no policies, so RLS denies every client and only the definer below
-- touches it.
create table if not exists phase1_private.deal_claims (
  deal_id uuid not null references public.deals(id) on delete cascade,
  account uuid not null references public.profiles(id) on delete cascade,
  code text not null,
  qr_value text not null,
  issued_at timestamptz not null default now(),
  expires_at timestamptz not null,
  used_at timestamptz,
  primary key (deal_id, account)
);

comment on table phase1_private.deal_claims is
  'The redemption code a student currently holds, one row per student per deal. Rotates when expired; `used_at` is written by the partner side, which is not built yet.';

alter table phase1_private.deal_claims enable row level security;

-- Reports, mirroring phase1_private.confession_reports: unique per reporter so a
-- determined student cannot bury a deal, and open for whoever reads the queue.
create table if not exists phase1_private.deal_reports (
  id uuid primary key default gen_random_uuid(),
  deal_id uuid not null references public.deals(id) on delete cascade,
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  reason text not null default 'other'
    check (reason in ('expired', 'refused', 'misleading', 'location', 'other')),
  details text check (details is null or char_length(details) <= 500),
  status text not null default 'open',
  created_at timestamptz not null default now(),
  unique (deal_id, reporter_id)
);

comment on table phase1_private.deal_reports is
  'Student reports against a deal. Written by public.report_deal, which is not feature-guarded: a deal a student saw stays reportable after the switch goes dark.';

alter table phase1_private.deal_reports enable row level security;

-- The code. Returns the claim this student holds, issuing or rotating it as
-- needed. The window is fixed at 60 seconds to match the design's note rather
-- than stored per deal: a partner that wants a different window wants a different
-- feature, and a per-deal TTL would put a number in the database that nothing in
-- the app can be tested against.
create or replace function public.deal_code(p_deal uuid)
returns table (
  deal_id uuid,
  code text,
  qr_value text,
  expires_at timestamptz
)
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_deal public.deals;
  v_next phase1_private.deal_claims%rowtype;
  v_digits text;
begin
  perform phase1_private.require_feature('sponsored_posts');
  if not public.is_approved() then raise exception 'Approved account required'; end if;

  select * into v_deal from public.deals where id = p_deal;
  if v_deal.id is null then raise exception 'That deal is not on'; end if;
  if v_deal.status <> 'live' or v_deal.valid_until <= now() then
    raise exception 'That deal is not on';
  end if;

  -- 8 digits, in two groups of 4. md5 of a random uuid because gen_random_uuid is
  -- already the source of the id and this needs no more entropy than "hard to
  -- guess across a 60 second window at one counter".
  v_digits = lpad((('x' || substring(md5(gen_random_uuid()::text), 1, 6))::bit(24)::int % 100000000)::text, 8, '0');

  -- First call wins the row; a second call must not overwrite the code already in
  -- the student's hand, so rotation is a separate UPDATE gated on expiry. Written
  -- this way rather than as `on conflict do update ... where`: a conditional DO
  -- UPDATE that skips returns no row, and INSERT ... RETURNING ... INTO raises
  -- NO_DATA_FOUND in plpgsql when nothing comes back.
  insert into phase1_private.deal_claims (deal_id, account, code, qr_value, issued_at, expires_at)
  values (
    p_deal,
    auth.uid(),
    substring(v_digits from 1 for 4) || ' ' || substring(v_digits from 5 for 4),
    v_deal.qr_root || '/' || v_digits,
    now(),
    now() + interval '60 seconds'
  )
  on conflict (deal_id, account) do nothing;

  update phase1_private.deal_claims
     set code = substring(v_digits from 1 for 4) || ' ' || substring(v_digits from 5 for 4),
         qr_value = v_deal.qr_root || '/' || v_digits,
         issued_at = now(),
         expires_at = now() + interval '60 seconds'
   where deal_id = p_deal
     and account = auth.uid()
     and expires_at <= now();

  select c.deal_id, c.code, c.qr_value, c.expires_at into v_next
    from phase1_private.deal_claims c
   where c.deal_id = p_deal and c.account = auth.uid();

  return query
    select v_next.deal_id, v_next.code, v_next.qr_value, v_next.expires_at;
end;
$$;

comment on function public.deal_code(uuid) is
  'Issue or return this student''s live redemption code for a deal. Guarded by sponsored_posts, so a dark switch is refused by the database and not merely hidden by the client.';

create or replace function public.report_deal(p_deal uuid, p_reason text default 'other')
returns void
language plpgsql
security definer
set search_path to ''
as $$
begin
  if not public.is_approved() then raise exception 'Approved account required'; end if;
  if not exists (select 1 from public.deals d where d.id = p_deal) then
    raise exception 'That deal is not on';
  end if;

  insert into phase1_private.deal_reports (deal_id, reporter_id, reason)
  values (
    p_deal,
    auth.uid(),
    case when p_reason in ('expired', 'refused', 'misleading', 'location', 'other')
         then p_reason else 'other' end
  )
  on conflict (deal_id, reporter_id) do nothing;
end;
$$;

comment on function public.report_deal(uuid, text) is
  'Report a deal a student saw. No feature guard on purpose: hiding an advertisement must not withdraw the way to complain about it.';

grant select on public.deals to authenticated;
revoke all on public.deals from anon;
revoke all on phase1_private.deal_claims from public, anon, authenticated;
revoke all on phase1_private.deal_reports from public, anon, authenticated;

grant execute on function public.deal_code(uuid) to authenticated;
grant execute on function public.report_deal(uuid, text) to authenticated;
revoke all on function public.deal_code(uuid) from public, anon;
revoke all on function public.report_deal(uuid, text) from public, anon;
