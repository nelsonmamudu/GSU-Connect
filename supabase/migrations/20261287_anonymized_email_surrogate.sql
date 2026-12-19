-- A fresh surrogate avoids exposing the account UUID and makes a predictable
-- collision with a pre-existing profile email infeasible.
create or replace function public.anonymize_expired_accounts()
returns integer language plpgsql security definer set search_path = '' as $fn$
declare n integer;
begin
  -- An expired pending/rejected identity inferred as staff from staff_id or
  -- level must leave the review workflow before its identifiers are cleared.
  -- Keep the existing staff reclassification guard in force.
  update public.profiles p set status='suspended'
   where p.expires_at < now() - interval '90 days' and p.anonymized_at is null
     and p.status in ('pending','rejected') and phase1_private.staff(p)
     and p.role not in ('staff','lecturer');
  delete from public.account_recovery where user_id in (
    select id from public.profiles where expires_at < now() - interval '90 days' and anonymized_at is null
  );
  delete from phase1_private.verified_recovery where user_id in (
    select id from public.profiles where expires_at < now() - interval '90 days' and anonymized_at is null
  );
  delete from public.public_lookups where owner_id in (
    select id from public.profiles where expires_at < now() - interval '90 days' and anonymized_at is null
  );
  update public.profiles set full_name='Former student', phone=null, matric_no=null, staff_id=null,
    email='expired+' || gen_random_uuid()::text || '@gsuconnect.invalid', photo_url=null, avatar_id=null, id_card_path=null,
    department=null, level=null, grad_year=null, study_courses='{}'::text[], study_bio=null, anonymized_at=now()
  where expires_at < now() - interval '90 days' and anonymized_at is null;
  get diagnostics n = row_count;
  return n;
end $fn$;
