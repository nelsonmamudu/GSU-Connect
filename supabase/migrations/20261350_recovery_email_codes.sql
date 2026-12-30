-- Door Book p.536 (chapter 02, row 59): a recovery email confirmed with a 6-digit code.
--
-- STAGING ONLY. Nothing in this file has been applied to any project. The only Supabase project
-- reachable from the branch that wrote it is the production one, and production SQL was out of
-- scope for the pass, so this migration is reviewed-and-committed, not applied: it is the schema
-- the `recovery-later` screen needs before `VITE_RECOVERY_CODE=edge` can be pointed at it, and the
-- pass's report says in as many words that the code path is untested until it lands on staging.
--
-- Why a code, when 20261226 already links an email with a token? Because the Book asks for a
-- different promise. p.536 prints six code boxes, "Codes expire after 15 minutes", and a state
-- called Unconfirmed until the code is typed; the app's settings row says "Confirm the link we sent
-- to this address". A link leaves the phone for an inbox and comes back through a browser, which is
-- the reason `RecoveryEmailConfirm.tsx` exists and the reason its hardest bug was the token riding
-- through a redirect. A code typed into the screen that asked for it cannot be lost, cannot be
-- opened on a different device, and does not need the app to survive a round trip to Mail.
--
-- So this file adds the code half beside the link half, and changes neither. The existing
-- `recovery_challenges` table, its RPCs and its email template stay exactly as they are: an account
-- that has a live link challenge keeps it.
--
-- The code itself is never stored, only its digest, for the same reason 20261226 hashes the token:
-- a read of this schema by anything that is not the function below must not be able to confirm an
-- address. A 6-digit code is 10^6 possibilities, so the digest is worthless on its own unless
-- attempts are capped and short-lived — hence `attempts`, the 15-minute `expires_at` the frame
-- prints, the five-try ceiling that 20261226's tests already prove, and one live row per account.
--
-- Service role only, like its sibling. The edge function is the caller that has the password check
-- and the mail credentials; the app never calls these two directly, so there is no EXECUTE grant to
-- `authenticated` or `anon` and no row in supabase/access/function-grants.json to review.

-- ---------------------------------------------------------------------------
-- 1. one live code per account, hashed, expiring
-- ---------------------------------------------------------------------------
create table if not exists phase1_private.recovery_email_codes (
  id           bigint generated always as identity primary key,
  user_id      uuid        not null references auth.users (id) on delete cascade,
  email        text        not null,
  email_key    text        not null,
  code_digest  text        not null,
  issued_at    timestamptz not null default now(),
  expires_at   timestamptz not null,
  attempts     smallint    not null default 0,
  consumed_at  timestamptz,
  ip_hash      text        not null default '',
  constraint recovery_email_codes_digest_shape check (code_digest ~ '^[a-f0-9]{64}$'),
  constraint recovery_email_codes_email_shape  check (email = lower(btrim(email))),
  constraint recovery_email_codes_window       check (expires_at > issued_at)
);

comment on table phase1_private.recovery_email_codes is
  'p.536: a 6-digit code offered for a recovery email, 15 minutes, five tries. Only the digest is kept.';

create index if not exists recovery_email_codes_live
  on phase1_private.recovery_email_codes (user_id, issued_at desc)
  where consumed_at is null;

alter table phase1_private.recovery_email_codes enable row level security;
alter table phase1_private.recovery_email_codes force row level security;

-- ---------------------------------------------------------------------------
-- 2. issue — the rate limit and the "one live code" rule live here, not in the page
-- ---------------------------------------------------------------------------
create or replace function public.issue_recovery_email_code(
  u uuid,
  mail text,
  code_digest text,
  ip_hash text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $fn$
declare v_status text; v_recent int; k text;
begin
  if coalesce(auth.jwt() ->> 'role', '') <> 'service_role'
     and u is distinct from auth.uid() then
    raise exception 'You can only change your own recovery email' using errcode = '42501';
  end if;

  select status into v_status from public.profiles where id = u;
  if v_status is distinct from 'approved' then
    raise exception 'An approved account is required to set a recovery email';
  end if;

  mail := lower(btrim(coalesce(mail, '')));
  if mail !~* '^[^@\s]+@[^@\s]+\.[^@\s]{2,}$' or length(mail) > 254 then
    raise exception 'Enter a valid email address';
  end if;
  if code_digest is null or code_digest !~ '^[a-f0-9]{64}$' then
    raise exception 'Code digest is required';
  end if;

  -- Four sends an hour per account. The frame's "Send again" is a tap away from being a mail
  -- cannon; the ceiling is the only thing that says no, so it is checked before any row is written.
  select count(*) into v_recent
    from phase1_private.recovery_email_codes
   where user_id = u and issued_at > now() - interval '1 hour';
  if v_recent >= 4 then
    raise exception 'Too many codes sent. Try again in a little while.';
  end if;

  -- One live code: a fresh send retires the previous one rather than leaving two valid answers.
  update phase1_private.recovery_email_codes
     set consumed_at = now()
   where user_id = u and consumed_at is null;

  k := phase1_private.recovery_email_key(mail);
  insert into phase1_private.recovery_email_codes
      (user_id, email, email_key, code_digest, expires_at, ip_hash)
    values
      (u, mail, k, code_digest, now() + interval '15 minutes', coalesce(ip_hash, ''))
    returning expires_at into v_status;

  return jsonb_build_object('expires_at', v_status, 'email_key', k);
end $fn$;

revoke all on function public.issue_recovery_email_code(uuid, text, text, text) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. verify — a match binds the address exactly the way the link flow does
-- ---------------------------------------------------------------------------
create or replace function public.verify_recovery_email_code(u uuid, code_digest text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $fn$
declare c phase1_private.recovery_email_codes; prev text;
begin
  if coalesce(auth.jwt() ->> 'role', '') <> 'service_role'
     and u is distinct from auth.uid() then
    raise exception 'You can only change your own recovery email' using errcode = '42501';
  end if;
  if code_digest is null or code_digest !~ '^[a-f0-9]{64}$' then
    raise exception 'That code is not right';
  end if;

  select * into c
    from phase1_private.recovery_email_codes
   where user_id = u and consumed_at is null
   order by issued_at desc
   limit 1
     for update;
  if not found then
    raise exception 'Send a new code first';
  end if;
  if c.expires_at <= now() then
    update phase1_private.recovery_email_codes set consumed_at = now() where id = c.id;
    -- The frame distinguishes this answer: p.536's expired state offers "Send again" rather than
    -- "2 tries left", so the caller is told which one it is being refused for.
    raise exception 'expired';
  end if;
  if c.attempts >= 5 then
    update phase1_private.recovery_email_codes set consumed_at = now() where id = c.id;
    raise exception 'Too many tries. Send yourself a new code.';
  end if;
  if c.code_digest <> code_digest then
    update phase1_private.recovery_email_codes
       set attempts = c.attempts + 1
     where id = c.id;
    raise exception 'That code is not right. % tries left.', greatest(5 - (c.attempts + 1), 0);
  end if;

  perform pg_advisory_xact_lock(hashtext('recovery-bind:' || c.email_key));
  if exists (select 1 from phase1_private.verified_recovery
              where email_key = c.email_key and user_id <> u) then
    raise exception 'Address already linked to another account';
  end if;

  select email into prev from phase1_private.verified_recovery where user_id = u;
  insert into phase1_private.verified_recovery (user_id, email, email_key, challenge_id)
    values (u, c.email, c.email_key, null)
    on conflict (user_id) do update
      set email = excluded.email, email_key = excluded.email_key,
          verified_at = now(), challenge_id = null;
  update phase1_private.recovery_email_codes set consumed_at = now() where id = c.id;

  -- The legacy read path, too: `fetchOwnRecoveryEmail` looks at public.account_recovery, and the
  -- password-reset fallback joins on it. A code-confirmed address has to be visible to both, or the
  -- screen flips to Confirmed and the reset flow still thinks the account has no recovery address.
  update public.account_recovery set email = c.email where user_id = u;
  if not found then
    insert into public.account_recovery (user_id, email) values (u, c.email);
  end if;

  return jsonb_build_object('previous', prev, 'current', c.email, 'verified', true);
end $fn$;

revoke all on function public.verify_recovery_email_code(uuid, text) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 4. what changed, per version — the row p.535 reads
-- ---------------------------------------------------------------------------
-- The re-acceptance screen used to be able to say only "we updated our terms", because
-- app_settings held a version string and nothing else. p.535 draws the explanation: a card per
-- change. The rows live in app_settings as one JSON document keyed by version; `src/lib/
-- policySummary.ts` reads it and falls back to the Book's own copy when a version has no row, so a
-- missing seed can never leave the gate blank.
--
-- Seeded against whatever `policy_version` this project holds, so applying it to staging records
-- the summary for the staging version. Production is not touched by this file's authors, and the
-- version itself is deliberately left alone (a bump is a decision, not a side effect).
insert into public.app_settings (key, value)
select
  'policy_change_summary',
  jsonb_build_object(
    'current', coalesce((select nullif(btrim(value), '') from public.app_settings where key = 'policy_version'), 'unknown'),
    'versions', jsonb_build_object(
      coalesce((select nullif(btrim(value), '') from public.app_settings where key = 'policy_version'), 'unknown'),
      jsonb_build_object(
        'lead', 'Here''s what''s different. It takes 30 seconds.',
        'changes', jsonb_build_array(
          jsonb_build_object(
            'icon', 'mask',
            'title', 'Anonymous posts: the truth, written down',
            'body', 'Nobody can browse authors. Two people can approve a recorded check for safety or a court order.'
          ),
          jsonb_build_object(
            'icon', 'trash',
            'title', 'Deleting your account',
            'body', 'Removed after 30 days. You can change your mind until then.'
          )
        )
      )
    )
  )::text
where not exists (select 1 from public.app_settings where key = 'policy_change_summary');
