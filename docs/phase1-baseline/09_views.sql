-- Order matters in this file: entry_review_queue reads from public_profiles, so
-- public_profiles has to be created first. Both also call can_review() and
-- is_approved(), so those functions must already exist.

-- The public face of profiles. Matric and staff id are nulled unless the reader
-- is the owner, a reviewer or an admin; the row filter is the access control.
-- Note that email, phone and blocked_users are NOT in this view, and the
-- repository's Phase 0 target of adding them is unapplied.
CREATE VIEW public.public_profiles AS
 SELECT id,
    full_name,
    role,
    status,
        CASE
            WHEN id = auth.uid() OR can_review(id) OR is_admin() THEN matric_no
            ELSE NULL::text
        END AS matric_no,
        CASE
            WHEN id = auth.uid() OR can_review(id) OR is_admin() THEN staff_id
            ELSE NULL::text
        END AS staff_id,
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
   FROM profiles p
  WHERE id = auth.uid() AND active_app_session() OR can_review(id) OR is_approved() AND status = 'approved'::text OR is_admin() AND (status = ANY (ARRAY['rejected'::text, 'suspended'::text]));

-- The entry review queue. can_review(id) is what narrows this to applicants the
-- caller is allowed to see, and staff_review_method / staff_review_detail
-- resolve the proof without exposing the id card path itself.
CREATE VIEW public.entry_review_queue AS
 SELECT id,
    full_name,
    role,
    status,
    matric_no,
    staff_id,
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
    (EXISTS ( SELECT 1
           FROM phase1_private.entry_referrals r
             JOIN profiles rep ON rep.id = r.rep
          WHERE r.applicant = p.id AND r.dept = p.department AND rep.role = 'class_rep'::text AND rep.status = 'approved'::text AND rep.department = r.dept AND (rep.expires_at IS NULL OR rep.expires_at > now()))) AS invited,
    staff_review_method(id) AS proof_method,
    staff_review_detail(id) AS proof_detail,
    ( SELECT pr.last_reminder_at
           FROM profiles pr
          WHERE pr.id = p.id) AS last_reminder_at
   FROM public_profiles p
  WHERE status = 'pending'::text AND can_review(id);

-- Phase 1 baseline: the three views in `public`.
-- Source: pg_get_viewdef. Options (security_invoker, security_barrier) are noted
-- per view because they decide who the underlying policies apply to.
--
-- All three are plain views owned by postgres. None was created with
-- security_invoker = true, so they execute with the owner's privileges; that is
-- precisely why their WHERE clauses carry the access checks themselves rather
-- than relying on profiles' policies. The repository migration
-- 20261212_view_security_invoker.sql flips public_profiles to security_invoker,
-- which is NOT what production runs: making it invoker would collapse
-- public_profiles to the caller's own row, because profiles only allows
-- id = auth.uid().

CREATE VIEW public.confession_upvote_counts AS
 SELECT u.confession_id,
    count(*) AS upvote_count
   FROM confession_upvotes u
     JOIN confessions c ON c.id = u.confession_id AND c.status = 'approved'::text
  GROUP BY u.confession_id;

-- Note the precedence in that WHERE clause. AND binds tighter than OR, so it
-- reads as four alternatives, and the first one requires an active app session.
