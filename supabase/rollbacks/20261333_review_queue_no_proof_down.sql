-- Rollback for 20261333_review_queue_no_proof.sql
-- Restores the proof-only review queue and, when this migration removed it,
-- the can_review() proof predicate. Other can_review() variants stay untouched.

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
  and public.can_review(p.id)
  and public.staff_review_method(p.id) is not null;

revoke all on public.entry_review_queue from anon;
grant select on public.entry_review_queue to authenticated;

do $rb$
declare
  def text;
  changed constant text := 'p.status=''pending'' and true and (public.is_admin()';
  restored constant text := 'p.status=''pending'' and (public.elevated_workspace_access() or phase1_private.evidence(p) is not null) and (public.is_admin()';
begin
  select pg_get_functiondef('public.can_review(uuid)'::regprocedure) into def;
  if strpos(def, changed) > 0 then
    execute replace(def, changed, restored);
  end if;
end $rb$;

notify pgrst, 'reload schema';

commit;
