-- Reconciles 20261124_launch_gap_fixes.sql with 20261213_id_card_path_guard.sql.
--
-- 20261124 added id_card_path to guard_profile_update()'s protected list. That was wrong, and
-- 20261213 already says why: the applicant sets id_card_path themselves after uploading, as the
-- authenticated user (src/services/authService.ts, uploadIdCardFile). Blocking the column means
-- every signup is created but never manages to attach proof, so it sits pending with no evidence
-- for a reviewer to look at.
--
-- Production carried that blocking line from 2026-11-24 until this migration. The column is
-- constrained by public.guard_id_card_path() / guard_id_card_path_insert() from 20261213 instead
-- (own folder, no traversal, object must exist in id-cards, account must still be under review),
-- and phase1_private.validate_proof_link() re-checks the same shape. Denying the write was the
-- wrong tool; validating the value is the right one.
--
-- The protected list below must stay free of id_card_path.

create or replace function public.guard_profile_update()
returns trigger
language plpgsql
set search_path to ''
as $function$
begin
  if current_user in ('authenticated', 'anon') then
    if new.id is distinct from old.id or new.role is distinct from old.role or new.status is distinct from old.status
       or new.matric_no is distinct from old.matric_no or new.staff_id is distinct from old.staff_id
       or new.email is distinct from old.email or new.assigned_reviewer_id is distinct from old.assigned_reviewer_id
       or new.rejection_reason is distinct from old.rejection_reason
       or new.last_reminder_at is distinct from old.last_reminder_at
       or new.created_at is distinct from old.created_at
       or new.department is distinct from old.department
       or new.level is distinct from old.level
       or new.grad_year is distinct from old.grad_year
       or new.is_alumni is distinct from old.is_alumni
       or new.is_exempt is distinct from old.is_exempt
       or new.verify_deadline is distinct from old.verify_deadline
       or new.alumni_verified_at is distinct from old.alumni_verified_at
       or new.expires_at is distinct from old.expires_at
       or new.anonymized_at is distinct from old.anonymized_at then
      raise exception 'You cannot change protected profile fields';
    end if;
    if old.status = 'approved' and new.full_name is distinct from old.full_name and not public.is_admin() then
      raise exception 'You cannot change your name after approval';
    end if;
  end if;
  return new;
end;
$function$;
