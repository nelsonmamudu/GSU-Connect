-- 20261314_policy_reacceptance.sql
--
-- Existing accounts that predate consent capture can accept the current policy
-- after sign-in. No historical acceptance is backfilled or invented.
--
-- Reacceptance uses the existing append-only phase1_private.consent_events
-- record: accepted_at, policy_version, document_hash (from
-- phase1_private.policy_document_hashes, the same lookup signup uses) and one
-- row per acceptance_type. No restrictive RLS policy is added here: the app
-- gate and accept RPC enforce reacceptance without locking a user out of the
-- screen that records it.

create or replace function public.has_accepted_current_policy()
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $fn$
declare
  u uuid := auth.uid();
  v_version text;
begin
  if u is null then return false; end if;
  select nullif(btrim(value), '') into v_version
    from public.app_settings
   where key = 'policy_version';
  if v_version is null then return false; end if;

  return exists (
      select 1
        from phase1_private.signup_consent s
       where s.user_id = u
         and s.policy_version = v_version
    )
    or (
      exists (
        select 1
          from phase1_private.consent_events e
         where e.user_id = u
           and e.policy_version = v_version
           and e.acceptance_type = 'age_confirmation'
      )
      and exists (
        select 1
          from phase1_private.consent_events e
         where e.user_id = u
           and e.policy_version = v_version
           and e.acceptance_type = 'terms_privacy'
      )
    );
end
$fn$;

create or replace function public.accept_current_policy(
  p_user_id uuid,
  p_policy_version text
)
returns void
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  u uuid := auth.uid();
  v_version text := nullif(btrim(coalesce(p_policy_version, '')), '');
  v_current text;
  v_hash text;
begin
  if u is null then
    raise exception 'Sign in to accept the policy' using errcode = '42501';
  end if;
  if not public.is_approved() then
    raise exception 'Approved account required' using errcode = '42501';
  end if;
  if p_user_id is null or p_user_id is distinct from u then
    raise exception 'You can only accept the policy for your own account' using errcode = '42501';
  end if;

  select nullif(btrim(value), '') into v_current
    from public.app_settings
   where key = 'policy_version';
  if v_current is null then
    raise exception 'Current policy version is unavailable';
  end if;
  if v_version is null or v_version is distinct from v_current then
    raise exception 'Policy version is not current; refresh and accept the current Terms and Privacy Policy';
  end if;

  if exists (
    select 1
      from phase1_private.consent_events e
     where e.user_id = u
       and e.policy_version = v_current
       and e.acceptance_type = 'age_confirmation'
  ) and exists (
    select 1
      from phase1_private.consent_events e
     where e.user_id = u
       and e.policy_version = v_current
       and e.acceptance_type = 'terms_privacy'
  ) then
    return;
  end if;

  select document_hash into v_hash
    from phase1_private.policy_document_hashes
   where policy_version = v_current;

  insert into phase1_private.consent_events (
    user_id,
    policy_version,
    document_hash,
    acceptance_type,
    accepted_at
  )
  values
    (u, v_current, v_hash, 'age_confirmation', now()),
    (u, v_current, v_hash, 'terms_privacy', now());
end
$fn$;

revoke all on function public.has_accepted_current_policy() from public, anon, authenticated;
revoke all on function public.accept_current_policy(uuid, text) from public, anon, authenticated;
grant execute on function public.has_accepted_current_policy() to authenticated;
grant execute on function public.accept_current_policy(uuid, text) to authenticated;

comment on function public.has_accepted_current_policy() is
  'Whether the signed-in user has an acceptance for the current app_settings.policy_version. Used by the app gate; no RLS lockout.';
comment on function public.accept_current_policy(uuid, text) is
  'Records the signed-in approved user''s own age and Terms/Privacy acceptance for the current policy version in consent_events, with the same document_hash lookup as signup.';

notify pgrst, 'reload schema';
