-- 20261247_password_reset_unverified_fallback.sql
--
-- Password reset reached only accounts with a VERIFIED recovery inbox. A
-- student who signed up and then forgot the password before an admin approved
-- them could not reset it at all: resolve_password_reset_account() inner-joined
-- phase1_private.verified_recovery, found no row, and the Edge Function answered
-- its generic "we sent it" success without sending anything.
--
-- The sign-up address is already on file: handle_new_user() inserts it into
-- public.account_recovery for every account, and the status screen lets a
-- pending applicant change it. This migration makes that address the fallback
-- destination, so a reset link exists for every account that has an address at
-- all. The verified inbox still wins whenever there is one, so existing
-- approved students see byte-for-byte the same behaviour.
--
-- Two deliberate refusals:
--   * a synthetic @gsuconnect.app (or @gsuconnect.invalid) destination is never
--     returned. Those are internal login addresses (idToInternalEmail() in
--     src/types.ts) built from a matric number; there is no mailbox behind them,
--     so sending there only creates a link nobody can open.
--   * no destination at all returns no row, exactly as an unknown identifier
--     does. The Edge Function answers both identically, so the public endpoint
--     still cannot be used to tell "no account" from "no address".
--
-- The return type is unchanged (auth_email, owner_id, recovery_email), which is
-- the point: the deployed password-reset Edge Function calls this RPC by name
-- and reads those three columns, so it picks the fallback up on its next
-- invocation with no redeploy, and installed 1.0.11 clients benefit with no
-- release. Adding a column instead would have required a new function and a
-- coordinated deploy.
--
-- The per-destination ceiling below is a NEW function rather than a change to
-- consume_password_reset_rate_limit(), for the same reason: the deployed
-- function calls that one with a fixed argument list, and its signature must
-- not move underneath it.
--
-- ROLLBACK: re-run 20261215_password_reset_account_return_types.sql (its
-- create-or-replace restores the verified-only body), then
--   drop function if exists public.consume_reset_destination_limit(text, integer, integer);
-- The fallback rows this migration writes live in public.password_reset_rate_limits,
-- which the function prunes itself; no data cleanup is needed.

begin;

create or replace function public.resolve_password_reset_account(identifier text)
returns table (auth_email text, owner_id uuid, recovery_email text)
language plpgsql
stable
security definer
set search_path = ''
as $fn$
declare
  -- Lowercased and trimmed once: every comparison below is on that form.
  -- public.norm_hash() lowercases internally, so matric/staff lookups are
  -- unaffected, and account_recovery stores lower(btrim(email)).
  v_clean text := phase1_private.normalize_recovery_email(resolve_password_reset_account.identifier);
  v_owner uuid;
  v_dest text;
  v_domain text;
begin
  if char_length(v_clean) < 3 or char_length(v_clean) > 120 then
    return;
  end if;

  if position('@' in v_clean) > 0 then
    -- Verified bindings first: keyed HMAC, never the raw address.
    select v.user_id
      into v_owner
    from phase1_private.verified_recovery v
    where v.email_hmac = phase1_private.recovery_email_lookup_hmac(v_clean)
    limit 1;

    -- Then the address the account itself supplied. This is an equality match
    -- on a user-chosen value, not a proof of ownership, so it is only ever used
    -- to choose a destination — never to authenticate anyone.
    if v_owner is null then
      select a.user_id
        into v_owner
      from public.account_recovery a
      where lower(btrim(a.email)) = v_clean
        and split_part(lower(btrim(a.email)), '@', 2)
            not in ('gsuconnect.app', 'gsuconnect.invalid')
      -- The address is not unique across accounts, so pick deterministically:
      -- the oldest claim wins, and the link only ever opens the account that
      -- claim belongs to.
      order by a.created_at, a.user_id
      limit 1;
    end if;
  else
    select l.owner_id
      into v_owner
    from public.public_lookups l
    where l.lookup_type in ('matric', 'staff_id')
      and l.hash_id = public.norm_hash(v_clean)
    limit 1;
  end if;

  if v_owner is null then
    return;
  end if;

  -- Left joins on both keys: at most one row, and no row when the auth user is
  -- gone (an erased account must not resolve, whatever is left behind).
  select coalesce(v.email, a.email)
    into v_dest
  from auth.users u
  left join phase1_private.verified_recovery v on v.user_id = u.id
  left join public.account_recovery a on a.user_id = u.id
  where u.id = v_owner;

  if v_dest is null then
    return;
  end if;

  v_dest := phase1_private.normalize_recovery_email(v_dest);
  v_domain := split_part(v_dest, '@', 2);

  if char_length(v_dest) > 254
     or v_dest !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
     or v_domain in ('gsuconnect.app', 'gsuconnect.invalid') then
    return;
  end if;

  return query
  select u.email::text, u.id, v_dest
  from auth.users u
  where u.id = v_owner;
end;
$fn$;

revoke all on function public.resolve_password_reset_account(text)
  from public, anon, authenticated;
grant execute on function public.resolve_password_reset_account(text)
  to service_role;

comment on function public.resolve_password_reset_account(text) is
  'Service-role-only password-reset resolver. Accepts matric number, staff ID, or a verified recovery email, falling back to the address the account supplied at sign-up when no inbox is verified yet. Refuses synthetic @gsuconnect.app destinations. Phone is never searched.';

-- Per-destination ceiling.
--
-- Why 5 per 24 hours: the identifier (3 / 15 min) and IP (10 / 15 min) limits
-- bound a single caller, but neither bounds one inbox — and the fallback above
-- means anyone who knows a matric number can ask us to mail an address they do
-- not own. Five a day covers a student retrying, checking spam, and asking
-- again after a typo, while keeping any third party's inbox to a handful. It is
-- counted on a hash of the normalised destination, never the address itself,
-- and reuses the password_reset_rate_limits ledger with a 'dest:' key prefix so
-- the existing 'ip:'/'id:' buckets keep their meaning.
--
-- Returns true when the send may proceed. A hash that is not 64 hex characters
-- returns false: an unidentified destination is not one we can throttle.
create or replace function public.consume_reset_destination_limit(
  p_destination_hash text,
  p_window_seconds integer default 86400,
  p_max integer default 5
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_hash text := lower(btrim(coalesce(consume_reset_destination_limit.p_destination_hash, '')));
  v_now timestamptz := now();
  v_window interval := make_interval(secs => greatest(300, least(86400, coalesce(p_window_seconds, 86400))));
  v_count integer;
begin
  if v_hash !~ '^[a-f0-9]{64}$' then
    return false;
  end if;

  -- Two days, not one: the longest window this function accepts is 24 hours and
  -- a row is reused (not deleted) while its window is open. Keeping a day of
  -- slack means a boundary race can never delete a row that is still counting,
  -- and the rows are two short text columns each.
  delete from public.password_reset_rate_limits
   where window_start < v_now - interval '2 days';

  insert into public.password_reset_rate_limits (key, request_count, window_start, updated_at)
  values ('dest:' || v_hash, 1, v_now, v_now)
  on conflict (key) do update
    set request_count = case
          when public.password_reset_rate_limits.window_start + v_window <= v_now then 1
          else public.password_reset_rate_limits.request_count + 1
        end,
        window_start = case
          when public.password_reset_rate_limits.window_start + v_window <= v_now then v_now
          else public.password_reset_rate_limits.window_start
        end,
        updated_at = v_now
  returning request_count into v_count;

  return v_count <= greatest(1, coalesce(p_max, 5));
end;
$fn$;

revoke all on function public.consume_reset_destination_limit(text, integer, integer)
  from public, anon, authenticated;
grant execute on function public.consume_reset_destination_limit(text, integer, integer)
  to service_role;

comment on function public.consume_reset_destination_limit(text, integer, integer) is
  'Per-destination password-reset ceiling: default 5 sends per 24h to one address, keyed on the caller-supplied hash of the normalised address. Service-role only. A malformed hash returns false (fail closed) because an unidentifiable destination cannot be throttled.';

notify pgrst, 'reload schema';

commit;
