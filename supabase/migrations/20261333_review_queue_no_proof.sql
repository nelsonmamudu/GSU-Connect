-- 20261333_review_queue_no_proof.sql
--
-- Pending applicants without proof must reach reviewers so a reminder can be
-- sent. The review queue keeps its can_review(id) scope and still carries the
-- proof columns on each row; proof_method and proof_detail are null when the
-- applicant has no proof yet.
--
-- Older databases also had can_review() reject applicants whose
-- phase1_private.evidence() was null. When that proof predicate is present it
-- is removed here. Every role, department, level and session check in
-- can_review() stays the same. Databases that already use the scoped
-- can_manage_user() definition are left unchanged.
--
-- No new row is visible to a caller who fails can_review(id). anon still has no
-- access to the view.
--
-- ROLLBACK: supabase/rollbacks/20261333_review_queue_no_proof_down.sql

begin;

create or replace view public.entry_review_queue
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
  and public.can_review(p.id);

revoke all on public.entry_review_queue from anon;
grant select on public.entry_review_queue to authenticated;

comment on view public.entry_review_queue is
  'Pending applicants inside the caller''s can_review() scope, including applicants with no proof yet. Proof details stay on the row; can_review() controls visibility.';

do $mig$
declare
  def text;
  old_pred constant text := '(public.elevated_workspace_access() or phase1_private.evidence(p) is not null)';
begin
  select pg_get_functiondef('public.can_review(uuid)'::regprocedure) into def;
  if strpos(def, old_pred) > 0 then
    execute replace(def, old_pred, 'true');
  end if;
  select pg_get_functiondef('public.can_review(uuid)'::regprocedure) into def;
  if strpos(def, 'phase1_private.evidence') > 0 then
    raise exception 'can_review still checks proof evidence; review this migration before applying';
  end if;
end $mig$;

notify pgrst, 'reload schema';

commit;
