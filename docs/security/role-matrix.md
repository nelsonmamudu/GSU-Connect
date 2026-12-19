# Moderation authority — current state and unresolved decisions

**This is an inventory, not a completed policy.** The moderation paths and the client do not yet agree; do not treat this document as approval to reveal an author.

| Operation | Staging observed | Intended direction / unresolved work |
|---|---|---|
| List confession reports | `is_admin()` (founder after 20261272), with no author ID after 20261271 | Align the complete report/review family with an explicitly scoped reviewer model. |
| Reveal confession author | `is_founder()`, serious reason from an allowlist, log row in the same transaction | Do not expand until delegation and scope are fixed and reviewed. Production reportedly permits founder or `gist.moderate`. |
| Client unmask control | Founder or client capability `gist.moderate` | Mismatched with staging. A visible control does not confer authority; server remains authoritative. |

On staging the catalog assigns `gist.moderate` to founder (global), institution_admin (institution, grant-only), faculty_admin (faculty), dept_admin (department), lecturer (department), class_rep (level), and moderator (faculty, grant-only). `scope_covers` currently treats a null target tier as covered, so the unscoped `has_capability('gist.moderate')` used by the older repository reveal function can treat a scoped role as having campus-wide unmasking authority. `effective_roles` also needs the active/expiry hardening described in the audit. It would be unsafe to copy the production/repository reveal body to staging before fixing these semantics and checking all callers.

A final role matrix must cover report listing/review, anonymous-comment moderation and author reveal; distinguish global from scoped grants; enforce active sessions and expiry; align the client; and prove denials with synthetic identities. Keep serious-reason validation and transactional audit logging for every identity disclosure.
