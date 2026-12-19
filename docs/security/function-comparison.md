# Function comparison: staging inventory; production comparison still required

Observed staging `rdtlgmxlvhpxfhnadfoq` catalog on 2026-12-19 with refresh after 20261279. That staging migration changes the confession and anonymous-comment moderation rows below: all six listed list/review/reveal functions now require an active founder session and both reveal functions require a serious non-null reason. See `role-matrix.md`. Production was not queried in this session; the production observations below are owner-reported and not a complete definition, grant or session comparison. **This is not a canonical-set approval.** The staging profile guard is weaker than the owner's production reference and must not be promoted as canonical.

All listed functions are owned by `postgres` and have `search_path=''`. All are in `public`; all have authenticated and service_role EXECUTE. Only `resolve_login` has anon EXECUTE. The three guard functions (including the separate ID-card insert guard) are invoker trigger functions; the remainder are SECURITY DEFINER. Having EXECUTE does not itself establish the role predicate or the current session.

| Signature | Staging authorization / behavior and open comparison |
|---|---|
| `guard_profile_update()` | Trigger blocks direct role, status, rejection_reason, assigned_reviewer_id, matric_no, staff_id and department edits. Owner reports production guard is stronger; compare every protected field before any promotion. |
| `is_admin()` | Approved profile with role `admin` or `is_founder()`; staging founder checks approved account against private owner row. Confirm production branch and live role constraints. |
| `can_review(target uuid)` | Denies null or self, delegates to `can_manage_user(auth.uid(),target)`; transitive role/scope and active/expiry checks need review. |
| `review_signup(target uuid,new_status text,reason text)` | Approved admin, or class_rep/dept_helper in same department with student/pending-or-rejected and approved/rejected-only restrictions. Independently check self-review, active session, expiry and current production definition. |
| `scoped_publish_instant(p_actor uuid,p_tier text,p_faculty text,p_department text,p_level text)` | Returns role/tier and matching scope predicate for supplied actor; caller binding and effective-role expiry must be checked at every caller. |
| `resolve_login(identifier text)` | Signed-out callable; calls private `hit_rate_limit`, then resolves normalized lookup only for length 3–120. Verify proxy/IP and deployed rate limit. |
| `reveal_confession_author(cid uuid,safety_reason text)` | Founder only, serious non-null allowlisted reason, transactionally records reviewer and reason. Owner reports production additionally allows `gist.moderate`; do not widen staging. Active-session/expiry checks require proof. |
| `guard_id_card_path()` | Updated paths must be a direct owned child, reject `..` and backslash (`chr(92)`), exist in `id-cards`, and profile must be pending/rejected. Production owner reports older backslash bug. Check insert guard separately. |
| `reveal_anonymous_comment_author(p_comment uuid,p_reason text)` | Active founder only with serious non-null allowlisted reason and transactional audit after 20261279; production comparison and safe founder-positive staging verification remain open. |
| `review_anonymous_comment(p_comment uuid,p_decision text)` | Active founder only after 20261279; NULL decisions are explicitly rejected. Production comparison remains open. |
| `list_anonymous_comment_review(p_post uuid)` | Active founder gate after 20261279; returns moderation details but not author ID, limited to 100. |

Tests must cover founder, admin, delegated scoped reviewer, ordinary/expired/no-session and foreign scope; validate denied paths and audit writes. Capture production definitions, owners, ACLs, versions and canonical decisions read-only before planning corrections. No data migration or production change is authorized by this document.

## 2026-12-19 catalog refresh and scope

A fresh staging catalog query verified the owner, security mode, empty search path and anon/authenticated/service_role execute grants for all 15 signatures in the table and the additional `guard_id_card_path_insert()`, `list_confession_reports()`, `review_confession(uuid,text)`, and `anonymize_expired_accounts()`. The latter is service-role-only; `resolve_login(text)` is the only one in this sample with anon execute. This is a targeted sample, **not** a complete staging-versus-production function comparison. The requested full comparison is blocked because production is not accessible. Capture all schemas, signatures, definitions, ACLs, owners, security modes, search paths and trigger references read-only and compare before choosing canonical definitions.
