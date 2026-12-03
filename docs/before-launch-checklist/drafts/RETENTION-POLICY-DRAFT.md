# GSU Connect — retention policy (DRAFT for legal review)

Status: **draft only. Not approved, not legal advice, not published.**
Prepared: 3 December 2026. Owner: nelsonmamudu. Reviewer: to be named (NDPC-aligned counsel).
Source of current claims: `public/privacy.html` ("How long we keep it") and `public/terms.html`
("Your content"). This draft does not change either page; it is the document F08 asked for so that a
qualified reviewer can check the wording against practice before either page is treated as accurate.

## What the public pages say today

- Privacy: verification documents are "scheduled for deletion within 48 hours of review; a failed
  cleanup run or a backup can delay that further."
- Privacy: account and community data are "kept while your account is active"; crash reports are
  "short-lived operational data and are not retained indefinitely."
- Privacy: account deletion removes personal data through "the verified deletion process, subject to
  narrow legal or security retention exceptions."
- Terms: deleting an account removes content "except where retention is required for security or legal
  reasons."

These are directional, not a schedule. There is no stated maximum window for backups, moderation
evidence, security logs or support correspondence, and no named legal exception list.

## Draft schedule (to be agreed with the reviewer)

| Data | Purpose | Starts being kept when | Draft maximum window | Basis / open question |
|---|---|---|---|---|
| Verification documents (ID cards, proof uploads) | Prove eligibility | Upload | Delete within 48 h of a decision; hard stop at 14 days even if cleanup fails | Does a rejected applicant's document need a longer appeal window? |
| Profile data (name, level, department, sign-in ID) | Account and review | Signup | Until account deletion, then removed by the deletion job | Staff/alumni records may need a graduation-year archive with consent |
| Chats, group membership, messages | Core service | Send | Until the sender or account deletion; no automatic expiry | Do deleted messages need a moderation copy, and for how long? |
| Notice attachments and resources | Campus materials | Upload | While the notice/resource is published, then removed with it | Copyright takedown may require keeping a record of the removal |
| Gist posts and comments (incl. anonymous) | Community | Post | Until account deletion | Anonymous author links kept only for harm investigations: how long? |
| Reports and moderation records | Safety | Report | Draft 12 months, then aggregate only | Needed for appeals and repeat-offender decisions; confirm with counsel |
| Security/audit logs (unmask lookups, admin actions) | Accountability | Action | Draft 12 months | Shorter may weaken investigation ability; longer raises minimisation concerns |
| Crash reports | Reliability | Crash | Draft 90 days | Already described as short-lived; pick a number |
| Support email | Support | Message | Draft 12 months | Is a support mailbox retention period needed at all? |
| Backups (Supabase, B2) | Recovery | Continuous | Draft 35 days rolling | State that a restore can delay deletion; confirm provider defaults |
| Analytics events (if any) | Product | Event | Draft 14 months, aggregated after | Confirm none contain message content (P63) |

## Gaps the reviewer should resolve

1. **No maximum window is published for backups.** Privacy says a backup "can delay" deletion but
   gives no ceiling. Either publish a ceiling or say plainly that backups are time-limited.
2. **"Narrow legal or security retention exceptions" is undefined.** List the categories (e.g. active
   investigation, legal hold, fraud prevention) or remove the phrase.
3. **Moderation and security records are not mentioned at all** on either page, yet they are kept.
   Decide whether to disclose them.
4. **Anonymous author links.** The Gist policy lets moderators identify an author to investigate harm.
   Say how long that link survives.
5. **Crash reports.** "Not retained indefinitely" is not a period; pick one.
6. **Deletion completeness.** Confirm what the deletion job does and does not remove, including
   Storage objects, B2 media, and rows referenced by other users' content.

## What must happen before either page is called accurate

- [ ] Reviewer names the exceptions and approves or amends each window.
- [ ] The chosen windows match what the deletion job and providers actually do.
- [ ] Privacy page and Terms page edited to match, then deployed.
- [ ] Date the change and record it in `PROGRESS.md` (F08).
- [ ] Re-check after any provider change (Supabase backup retention, B2 lifecycle rules).

## Honest limitations

- Nothing here has been verified against the running deletion job or provider backup settings.
- The draft windows are proposals for discussion, not commitments, and no page says them yet.
- This document must not be treated as satisfying F08 until a qualified reviewer signs off and the
  public pages are updated and deployed.
