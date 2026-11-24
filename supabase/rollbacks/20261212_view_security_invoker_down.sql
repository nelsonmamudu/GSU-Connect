-- Rollback for 20261212_view_security_invoker.sql
--
-- Restores public_profiles to the definition captured from the live catalog,
-- including email, phone and blocked_users. The revokes are left in place: anon
-- never had these grants, and the migration only restated that.

create or replace view public.public_profiles with (security_barrier = true) as
select
  id,
  full_name,
  role,
  status,
  case when id = auth.uid() or can_review(id) or is_admin() then matric_no end as matric_no,
  case when id = auth.uid() or can_review(id) or is_admin() then staff_id end as staff_id,
  department,
  level,
  photo_url,
  avatar_id,
  last_seen,
  study_courses,
  study_bio,
  is_alumni,
  is_exempt,
  verify_deadline,
  alumni_verified_at,
  expires_at,
  created_at,
  email,
  phone,
  blocked_users
from public.profiles p
where id = auth.uid()
   or can_review(id)
   or (is_approved() and status = 'approved')
   or (is_admin() and status in ('rejected', 'suspended'));

grant select on public.public_profiles to authenticated;
