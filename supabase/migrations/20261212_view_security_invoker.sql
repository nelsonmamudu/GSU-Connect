-- View security and column narrowing (build spec phase 0, step 5).
--
-- All three public views are owned by the migration superuser, so without
-- security_invoker they execute with the owner's privileges and Row Level
-- Security on the underlying tables does not apply to the caller. Access rests
-- entirely on the view's own WHERE clause and CASE masks.
--
-- The audit recommendation was "switch the views to security_invoker and
-- narrow the columns". Testing each view against the production privilege model
-- (supabase/tests/view-invoker.mjs) shows that applying it as written would
-- break two of the three, and the failures are not subtle:
--
--   public_profiles  security_invoker makes the view run as the caller, so the
--                    caller's RLS on public.profiles applies. That policy is
--                    "id = auth.uid()" plus an admin clause, so the member
--                    directory collapses to the caller's own row - measured
--                    4 rows -> 1 in the test. The view exists precisely to let
--                    approved accounts read each other's limited fields, so this
--                    is a product regression, not a hardening win.
--
--   entry_review_queue
--                    security_invoker checks the caller's privileges against
--                    every table named in the view, including
--                    phase1_private.entry_referrals inside its subquery.
--                    authenticated has no privilege there by design, so the
--                    queue fails with "permission denied on entry_referrals"
--                    instead of narrowing (reproduced in the test).
--
-- Making either safe needs a design decision: a SECURITY DEFINER helper for the
-- referral lookup, and a directory-specific read policy on public.profiles that
-- is narrower than the raw table. That belongs in review, not in a cleanup step,
-- so both views keep their current behaviour.
--
-- What this migration does ship: the column narrowing (section 1) and the
-- anon-access check (section 2).

-- ---------------------------------------------------------------------------
-- 1. Narrow public_profiles
--
-- The view exposes profiles.email, profiles.phone and profiles.blocked_users to
-- every approved account. The CASE mask covers matric_no and staff_id only, and
-- the client's public column list (PUBLIC_PROFILE_COLUMNS in
-- src/services/supabaseService.ts) does not ask for any of the three - so they
-- are reachable through the view but unused by the directory. They are dropped
-- here, which is the column-narrowing half of this step.
--
-- Each one is dropped from the view's column list, not from the table: any code
-- path that legitimately needs them reads public.profiles directly under its own
-- policy (id = auth.uid(), or the admin clause), and keeps working. The account
-- recovery screen reads account_recovery, not this view.
--
-- Everything else is carried over unchanged, including the mask, the WHERE
-- clause and the security_barrier.
-- ---------------------------------------------------------------------------
-- CREATE OR REPLACE cannot drop columns, so the narrowed view is built
-- alongside, swapped in, and the old one dropped. The dependent
-- entry_review_queue is rebuilt afterwards from the new definition.
create view public.public_profiles_narrowed with (security_barrier = true) as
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
  created_at
from public.profiles p
where id = auth.uid()
   or can_review(id)
   or (is_approved() and status = 'approved')
   or (is_admin() and status in ('rejected', 'suspended'));

-- entry_review_queue depends on public_profiles, so it is dropped and rebuilt
-- around the swap. Its definition, guard and barrier are unchanged.
drop view public.entry_review_queue;
drop view public.public_profiles;
alter view public.public_profiles_narrowed rename to public_profiles;
grant select on public.public_profiles to authenticated;

create view public.entry_review_queue
  with (security_barrier = true) as
select p.*,
  exists (
    select from phase1_private.entry_referrals r
    join public.profiles rep on rep.id = r.rep
    where r.applicant = p.id and r.dept = p.department
      and rep.role = 'class_rep' and rep.status = 'approved'
      and rep.department = r.dept
      and (rep.expires_at is null or rep.expires_at > now())
  ) as invited,
  public.staff_review_method(p.id) as proof_method,
  public.staff_review_detail(p.id) as proof_detail,
  (select pr.last_reminder_at from public.profiles pr where pr.id = p.id) as last_reminder_at
from public.public_profiles p
where p.status = 'pending'
  and public.can_review(p.id)
  and public.staff_review_method(p.id) is not null;

grant select on public.entry_review_queue to authenticated;

-- The column dropping above is the change. Before it is applied, confirm on
-- staging that no client path selects the three removed columns through the
-- view; the repository's only selects are PUBLIC_PROFILE_COLUMNS and explicit
-- single-column probes (id, department), all of which survive. Kept as a comment
-- rather than an assertion because the check spans client code, which SQL
-- cannot see.

-- ---------------------------------------------------------------------------
-- 2. Owner-rights views must not be readable outside the workspace
--
-- public_profiles, entry_review_queue and confession_upvote_counts are owned by
-- the migration role. Where a view runs as its owner, the grant on the view is
-- the whole access boundary, because RLS on the base table is bypassed. Verified
-- in the live catalog that anon holds nothing on any of the three (only
-- authenticated has SELECT); this restates the requirement and fails loudly if
-- it ever drifts, instead of leaving a silent hole.
-- ---------------------------------------------------------------------------
revoke all on public.public_profiles from anon;
revoke all on public.entry_review_queue from anon;
revoke all on public.confession_upvote_counts from anon;

do $$
declare
  v text;
begin
  foreach v in array array['public_profiles', 'entry_review_queue', 'confession_upvote_counts'] loop
    if not has_table_privilege('authenticated', 'public.' || v, 'SELECT') then
      raise exception 'authenticated lost SELECT on public.% - baseline drift, review before applying', v;
    end if;
    if has_table_privilege('anon', 'public.' || v, 'SELECT') then
      raise exception 'anon can still read public.% - revoke before applying', v;
    end if;
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- NOT applied: security_invoker on public_profiles and entry_review_queue
--
-- Both were tested and both break, so they are reported rather than applied:
--
--   public_profiles  With security_invoker the view runs as the caller, so the
--                    caller's RLS on public.profiles applies. That policy is
--                    "id = auth.uid()" plus an admin clause, so the member
--                    directory collapses to the caller's own row - measured
--                    4 rows -> 1 in supabase/tests/view-invoker.mjs. The view
--                    exists to let approved accounts read each other's limited
--                    fields, so this is a product regression, not hardening.
--
--   entry_review_queue
--                    security_invoker checks the caller's privileges against
--                    every table the view names, including
--                    phase1_private.entry_referrals inside its subquery.
--                    authenticated has no privilege there by design, so the
--                    queue fails with "permission denied on entry_referrals"
--                    (reproduced in the test).
--
-- Making either safe is a design change: a SECURITY DEFINER helper for the
-- referral lookup, and a directory-specific read policy on public.profiles that
-- is narrower than the raw table. Both need review and staging, so neither is
-- smuggled into a cleanup step.
-- ---------------------------------------------------------------------------
