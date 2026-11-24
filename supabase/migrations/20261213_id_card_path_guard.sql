-- Guard the one sensitive profile column that is still user-writable
-- (build spec phase 0, step 6).
--
-- public.guard_profile_update() protects 19 columns from direct client writes:
-- id, role, status, matric_no, staff_id, email, assigned_reviewer_id,
-- rejection_reason, last_reminder_at, created_at, department, level, grad_year,
-- is_alumni, is_exempt, verify_deadline, alumni_verified_at, expires_at,
-- anonymized_at - plus full_name once approved.
--
-- id_card_path is deliberately NOT in that list, and must not be added: the
-- applicant has to set it themselves after uploading, and the client does so as
-- the authenticated user (src/services/authService.ts). Blocking the column
-- would break the only way a student can submit proof.
--
-- Leaving it entirely unvalidated is also wrong. The value is trusted later by
-- two privileged paths:
--   * public.can_review()       requires split_part(id_card_path,'/',1) = the
--                               applicant's own id and that the object exists.
--   * public.review_proof_path() feeds the reviewer's storage SELECT policy,
--                               which signs whatever path the profile holds.
-- A crafted value can therefore aim a reviewer's proof fetch at an object the
-- applicant never uploaded, or at a path outside their own folder. Every
-- current consumer re-validates the shape, so this is defence in depth rather
-- than a live leak - but the constraint belongs on the column, not repeated in
-- each reader.
--
-- What the new trigger requires of a client write:
--   * the value is null (clearing your own proof is allowed), or
--   * it lives directly under the writer's own uid folder, with no traversal
--     segments, and
--   * it names an object that actually exists in the private id-cards bucket,
--     and
--   * the account is still pending or rejected (an approved account has no
--     proof to point at; clear_id_card_on_approval already nulls it).
-- Admins and service-role connections are exempt, so review and cleanup paths
-- are unaffected.

create or replace function public.guard_id_card_path()
returns trigger
language plpgsql
security invoker
set search_path to ''
as $$
begin
  if current_user in ('authenticated', 'anon')
     and new.id_card_path is distinct from old.id_card_path
     and new.id_card_path is not null then

    -- Must be inside the writer's own folder.
    if split_part(new.id_card_path, '/', 1) is distinct from (select auth.uid())::text then
      raise exception 'Proof must be uploaded to your own folder';
    end if;

    -- No traversal, no absolute paths, no empty segments.
    if new.id_card_path like '%..%'
       or new.id_card_path like '/%'
       or new.id_card_path like '%//%'
       or new.id_card_path like '%\%'
       or length(new.id_card_path) > 200 then
      raise exception 'Invalid proof path';
    end if;

    -- The object must exist and be in the private bucket.
    if not exists (
      select from storage.objects o
      where o.bucket_id = 'id-cards' and o.name = new.id_card_path
    ) then
      raise exception 'Upload the proof file before attaching it';
    end if;

    -- Only an account still in review can attach proof.
    if coalesce(old.status, '') not in ('pending', 'rejected') then
      raise exception 'Proof can only be attached while your account is under review';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists profiles_id_card_guard on public.profiles;

create trigger profiles_id_card_guard
  before update of id_card_path on public.profiles
  for each row execute function public.guard_id_card_path();

-- Signup inserts the column on the new row, but with the value the client
-- captured before uploading, so validate inserts too when a client is writing.
create or replace function public.guard_id_card_path_insert()
returns trigger
language plpgsql
security invoker
set search_path to ''
as $$
begin
  if current_user in ('authenticated', 'anon') and new.id_card_path is not null then
    if split_part(new.id_card_path, '/', 1) is distinct from (select auth.uid())::text
       or new.id_card_path like '%..%' then
      raise exception 'Invalid proof path';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_id_card_guard_insert on public.profiles;

create trigger profiles_id_card_guard_insert
  before insert on public.profiles
  for each row execute function public.guard_id_card_path_insert();

-- ---------------------------------------------------------------------------
-- Considered and deliberately not changed
--
-- Adding id_card_path to guard_profile_update()'s protected list would block
-- the applicant's own upload, which is the only way proof reaches the review
-- queue. The protected list stays as it is; this migration constrains the
-- column's value instead of denying the write.
--
-- phone, blocked_users, photo_url, avatar_id and the study_* fields are
-- likewise user-editable on purpose and are not secrets about other people.
-- ---------------------------------------------------------------------------
