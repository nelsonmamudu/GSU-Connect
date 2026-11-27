-- 20261214_verified_email_auth_identifiers.sql
-- Verified recovery email becomes an authentication identifier.
--
-- Security invariants:
--   * Recovery emails are matched only after the existing verification flow has
--     bound them in phase1_private.verified_recovery.
--   * Equality lookup uses HMAC-SHA256 with a database-private 256-bit key. No
--     recovery email or unkeyed recovery-email digest is added to a public table.
--   * resolve_login keeps its existing per-IP+identifier and per-IP rate limits,
--     and no longer consults phone lookup rows.
--   * resolve_password_reset_account is service_role-only. It resolves matric
--     number, staff ID, or verified email and returns only that account's current
--     verified recovery inbox to the password-reset Edge Function.
--   * Existing and future phone lookup rows are removed/suppressed. The optional
--     profile phone field itself is not changed.
--
-- Apply after 20261125_verified_recovery_email.sql and
-- 20261127_auth_lookup_rate_limits.sql. This is additive; no old migration is
-- edited.

begin;

-- A dedicated key: unlike the rate-limit salt, rotating this would invalidate
-- persistent email lookup digests, so it has its own single-row private table.
create table phase1_private.recovery_email_lookup_secret (
  id boolean primary key default true check (id),
  secret bytea not null check (octet_length(secret) = 32)
);

insert into phase1_private.recovery_email_lookup_secret (id, secret)
values (true, extensions.gen_random_bytes(32));

alter table phase1_private.recovery_email_lookup_secret enable row level security;
revoke all on phase1_private.recovery_email_lookup_secret from public, anon, authenticated;

comment on table phase1_private.recovery_email_lookup_secret is
  'Private 256-bit HMAC key for verified recovery-email equality lookups. Never exposed to API roles and never reused as a raw digest salt.';

-- The same keyed-HMAC construction used by the recovery-email Edge Function:
-- HMAC-SHA256(secret, domain-separated normalized value), hex encoded.
create function phase1_private.recovery_email_lookup_hmac(mail text) returns text
language sql
stable
security definer
set search_path = ''
as $fn$
  select encode(
    extensions.hmac(
      convert_to('verified-recovery-login:' || phase1_private.recovery_email_key(mail), 'UTF8'),
      s.secret,
      'sha256'
    ),
    'hex'
  )
  from phase1_private.recovery_email_lookup_secret s
  where s.id
$fn$;

revoke all on function phase1_private.recovery_email_lookup_hmac(text)
  from public, anon, authenticated;

-- Keep the sendable address in the existing private table. Add only its keyed
-- equality digest; no recovery address or digest is copied into public_lookups.
alter table phase1_private.verified_recovery
  add column email_hmac text;

create function phase1_private.set_verified_recovery_hmac() returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
begin
  new.email := phase1_private.normalize_recovery_email(new.email);
  new.email_key := phase1_private.recovery_email_key(new.email);
  new.email_hmac := phase1_private.recovery_email_lookup_hmac(new.email);
  return new;
end;
$fn$;

revoke all on function phase1_private.set_verified_recovery_hmac()
  from public, anon, authenticated;

create trigger verified_recovery_hmac
before insert or update of email, email_key on phase1_private.verified_recovery
for each row execute function phase1_private.set_verified_recovery_hmac();

update phase1_private.verified_recovery
set email_hmac = phase1_private.recovery_email_lookup_hmac(email);

alter table phase1_private.verified_recovery
  alter column email_hmac set not null,
  add constraint verified_recovery_email_hmac_format
    check (email_hmac ~ '^[a-f0-9]{64}$');

create unique index verified_recovery_email_hmac_idx
  on phase1_private.verified_recovery (email_hmac);

comment on column phase1_private.verified_recovery.email_hmac is
  'Keyed HMAC-SHA256 of the normalized recovery-email key. Used for login/reset equality; never an unkeyed email digest.';

-- Old trigger versions may still try to add phone login rows during signup.
-- Silently suppress them so Create account remains compatible while phone is no
-- longer retained as an authentication lookup identifier.
create function phase1_private.reject_phone_auth_lookup() returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
begin
  if new.lookup_type = 'phone' then
    return null;
  end if;
  return new;
end;
$fn$;

revoke all on function phase1_private.reject_phone_auth_lookup()
  from public, anon, authenticated;

create trigger reject_phone_auth_lookup
before insert or update of lookup_type on public.public_lookups
for each row execute function phase1_private.reject_phone_auth_lookup();

delete from public.public_lookups where lookup_type = 'phone';

-- Public pre-auth resolver. The existing limiter call and grants are preserved.
-- Email inputs are matched only against the private HMAC column populated by a
-- successful recovery-email confirmation. Phone lookup forms are never searched.
create or replace function public.resolve_login(identifier text) returns text
language plpgsql
volatile
security definer
set search_path = ''
as $fn$
declare
  v_clean text := btrim(coalesce(resolve_login.identifier, ''));
  v_owner uuid;
  v_auth_email text;
begin
  perform phase1_private.hit_rate_limit('resolve_login', v_clean);

  if char_length(v_clean) < 3 or char_length(v_clean) > 120 then
    return null;
  end if;

  if position('@' in v_clean) > 0 then
    select v.user_id
      into v_owner
    from phase1_private.verified_recovery v
    where v.email_hmac = phase1_private.recovery_email_lookup_hmac(v_clean)
    limit 1;
  else
    select l.owner_id
      into v_owner
    from public.public_lookups l
    where l.lookup_type in ('matric', 'staff_id')
      and l.hash_id = public.norm_hash(v_clean)
    limit 1;
  end if;

  if v_owner is null then
    return null;
  end if;

  select u.email into v_auth_email
  from auth.users u
  where u.id = v_owner;

  return v_auth_email;
end;
$fn$;

revoke all on function public.resolve_login(text) from public;
grant execute on function public.resolve_login(text) to anon, authenticated;

comment on function public.resolve_login(text) is
  'Rate-limited pre-auth resolver for matric number, staff ID, or a verified recovery email. Email equality uses a private keyed HMAC. Phone is not an authentication identifier.';

-- Service-role-only reset resolver. The Edge Function supplies the entered
-- identifier; this function performs the same private HMAC lookup for email and
-- returns the current verified destination bound to the matched account.
create function public.resolve_password_reset_account(identifier text)
returns table (auth_email text, owner_id uuid, recovery_email text)
language plpgsql
stable
security definer
set search_path = ''
as $fn$
declare
  v_clean text := btrim(coalesce(resolve_password_reset_account.identifier, ''));
  v_owner uuid;
begin
  if char_length(v_clean) < 3 or char_length(v_clean) > 120 then
    return;
  end if;

  if position('@' in v_clean) > 0 then
    select v.user_id
      into v_owner
    from phase1_private.verified_recovery v
    where v.email_hmac = phase1_private.recovery_email_lookup_hmac(v_clean)
    limit 1;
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

  return query
  select u.email, v.user_id, v.email
  from auth.users u
  join phase1_private.verified_recovery v on v.user_id = u.id
  where u.id = v_owner;
end;
$fn$;

revoke all on function public.resolve_password_reset_account(text)
  from public, anon, authenticated;
grant execute on function public.resolve_password_reset_account(text)
  to service_role;

comment on function public.resolve_password_reset_account(text) is
  'Service-role-only password-reset resolver. Accepts matric number, staff ID, or verified recovery email; returns only the matched account and its currently verified recovery destination. Phone is never searched.';

notify pgrst, 'reload schema';
commit;
