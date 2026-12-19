-- Remove the unverified recovery write path; clients must use the verified challenge.
drop function public.set_recovery_email(text);
drop function phase1_private.set_recovery_email(text);

-- An unverified signup address must never receive an account-reset link: it
-- has not established ownership and could direct account recovery to another person.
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


-- Preserve the existing admin gate and expiration behavior, but invalidate all
-- target sessions in the same transaction just as suspension does.
create or replace function public.admin_expire_user(p_user_id uuid) returns jsonb
language plpgsql security definer set search_path='' as $fn$
declare result jsonb;
begin
 if not public.is_admin() then raise exception 'Approved account required'; end if;
 result:=phase1_private.admin_expire_user(p_user_id);
 delete from auth.sessions where user_id=p_user_id;
 return result;
end $fn$;

-- The full unmask log is institution-wide, not a scoped moderation feed.
create or replace function public.gist_unmask_log(p_limit integer default 50)
returns table (
  id bigint,
  confession_id uuid,
  reviewer_id uuid,
  reviewer_name text,
  reviewer_role text,
  reviewer_department text,
  reason text,
  accessed_at timestamptz
)
language plpgsql stable security definer
set search_path = ''
as $function$
begin
  if not public.is_approved() or not (
    coalesce(public.is_founder(), false)
    or exists (select 1 from public.profiles me where me.id=auth.uid() and me.role='admin')
  ) then
    raise exception 'Not authorized to read the unmask log' using errcode = '42501';
  end if;

  return query
    select l.id,
           l.confession_id,
           l.reviewer_id,
           coalesce(nullif(btrim(p.full_name), ''), 'Deleted account') as reviewer_name,
           coalesce(p.role, 'unknown') as reviewer_role,
           coalesce(p.department, '') as reviewer_department,
           l.reason,
           l.accessed_at
      from phase1_private.confession_author_access_log l
      left join public.profiles p on p.id = l.reviewer_id
     order by l.accessed_at desc, l.id desc
     limit least(greatest(coalesce(p_limit, 50), 1), 200);
end
$function$;

comment on function public.gist_unmask_log(integer) is 'Read-only unmask audit for active founder or global admin; never returns anonymous author.';
notify pgrst, 'reload schema';
