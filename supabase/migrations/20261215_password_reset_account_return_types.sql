-- 20261215_password_reset_account_return_types.sql
-- Keep the service-role password-reset resolver's declared record types aligned
-- with Supabase Auth. auth.users.email is varchar in production, while the RPC
-- intentionally exposes auth_email as text. PL/pgSQL RETURN QUERY requires an
-- exact row type, so cast the Auth value explicitly.

begin;

create or replace function public.resolve_password_reset_account(identifier text)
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
  select u.email::text, v.user_id, v.email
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
