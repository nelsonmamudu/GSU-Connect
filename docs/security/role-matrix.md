# Moderation authority — conservative staging model

Migration 20261279 aligns the listed functions to a **founder-only, active-session** model. `is_founder()` on staging requires an approved, unexpired profile and the private owner binding; `active_app_session()` requires the JWT session to exist for that account. Do not infer a delegated moderation grant from this table. This is a narrow interim policy, not completion of all moderation paths or the frontend.

| Caller | List confession reports / anonymous comment review | Review confession / anonymous comment | Reveal confession / comment author |
|---|---|---|---|
| Approved, unexpired founder with active session | Allowed, projections exclude author ID | Allowed with a valid decision | Allowed only with a serious allowlisted reason; audit entry in same transaction |
| Founder without active session, suspended or expired founder | Denied | Denied | Denied |
| Institution, faculty, department or other delegated moderator; ordinary user; anonymous | Denied | Denied | Denied |

Reasons are `credible_threat`, `harassment_or_doxxing`, `minor_safety`, `other_serious_safety`. Null, `other`, and all other values are rejected. Invalid or null review decisions are also rejected. The anonymous-comment `dismiss_reports` operation still deletes its report rows, as it did previously; retention requirements remain unresolved.

On staging the catalog assigns `gist.moderate` to founder (global), institution_admin (institution, grant-only), faculty_admin (faculty), dept_admin (department), lecturer (department), class_rep (level), and moderator (faculty, grant-only). `scope_covers` currently treats a null target tier as covered, so the unscoped capability check used by the older repository reveal function can treat a scoped role as having campus-wide unmasking authority. The owner reports production currently permits founder or `gist.moderate`. Do not widen staging reveal or copy that production body before resolving capability scope and expiry semantics.

The client may still display controls to `gist.moderate`; server authorization remains authoritative. Other moderation functions, message reports, RLS, frontend controls and delegation need a complete cross-role review. PGlite tests cover all six above with mocked identity/session including denials, null inputs and audit writes. Staging tested non-founder denials with a rolled-back synthetic identity. A staging positive founder test could not substitute a synthetic owner: the owner-binding protection rejected the attempted transactional update; no protections were bypassed. The real owner must arrange a safe positive integration test without exposing or changing the protected owner binding.
