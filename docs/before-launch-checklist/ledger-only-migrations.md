# Ledger-only migrations (P78)

Checked 3 December 2026 against staging `rdtlgmxlvhpxfhnadfoq`.

Staging's `supabase_migrations.schema_migrations` holds **95** versions. The repository
has **73** migration files and every one of them is recorded. The reverse is not true:
**33 recorded versions have no file in the repository.** A fresh replay from the
repository therefore cannot reproduce staging, which is the remaining P78 gap.

The ledger's `statements` column is **empty for all 33**, so the SQL cannot be recovered
from staging's history. A schema baseline has to come from a dump, not from the ledger.

## 19 foundation migrations with no counterpart in the repository

These created the original schema and its first policies. They exist only as ledger rows.

| Version | Name |
|---|---|
| 20261112165324 | id_cards_limits_and_own_folder_policies |
| 20261112173157 | approval_rules |
| 20261112175819 | remove_direct_profile_update_policies |
| 20261113014751 | chat_schema_v1 |
| 20261114102434 | create_avatars_and_chat_media_buckets |
| 20261114103032 | rebuild_gsu_connect_schema_with_rls |
| 20261114103427 | chat_media_replace_own_policy |
| 20261115233902 | ai_studio_fixes_departments_reports_settings_resources |
| 20261116230924 | cohort_levels_and_session |
| 20261117094831 | replace_departments_with_admissions_list |
| 20261117102751 | phone_login_normalization |
| 20261117111423 | delete_id_card_on_approval_and_allow_pdf |
| 20261117111439 | allow_pending_users_to_fix_details |
| 20261117124954 | graduate_signup_fixed_cohort_year |
| 20261117130807 | alumni_lifecycle_verify_every_session |
| 20261117130822 | fix_alumni_migration_exclude_non_students |
| 20261117150404 | enforce_name_level_lock_and_account_deletion |
| 20261119203503 | phase1_entry_cleanup_owner_cutover |
| 20261121194350 | pending_queue_all_and_nudge |

## 14 re-dated duplicates of files the repository already has

Same change, different version id. The repository file is the readable copy; the ledger
rows are re-runs or re-dated applications.

| Ledger version | Name | Repository file |
|---|---|---|
| 20261116163331 | launch_hardening_reviewed | 20261116_launch_hardening.sql |
| 20261117071712 | signup_role_fix_and_recovery_email | 20261125_fix_alumni_signup_role.sql, 20261125_verified_recovery_email.sql |
| 20261118022910 | launch_security_hardening | 20261117_launch_security_hardening.sql |
| 20261118165809 | prelaunch_hardening | 20261118_prelaunch_hardening.sql |
| 20261118194138 | password_reset_recovery_email | 20261125_verified_recovery_email.sql |
| 20261119203605 | pause_cleanup_dispatch_on_readable_net_queue | 20261121_proof_cleanup_dispatch.sql |
| 20261120104117 | login_ids_only | 20261123000001_login_ids_only.sql |
| 20261120184323 | funnel_events | 20261128_funnel_events.sql |
| 20261120184350 | graduation_class_config | 20261128_graduation_class_config.sql |
| 20261121130328 | admin_without_mfa | 20261129_admin_without_mfa.sql |
| 20261121193838 | verified_recovery_email_stack | 20261125_verified_recovery_email.sql |
| 20261121193847 | recovery_status_and_has_verified | 20261127_has_verified_recovery.sql |
| 20261121194222 | fix_recovery_email_regex | 20261125_verified_recovery_email.sql |
| 20261221214301 | notice_board_attachments | 20261201_notice_board_attachments.sql |

## What this means for P78

- The 14 duplicates are harmless history noise; they do not add schema the repository
  cannot describe.
- The 19 foundation rows are the real gap. Recreating them by hand from the running schema
  would be guesswork; the honest routes are:
  1. Run the repository's manual **DB backup (manual)** workflow (`.github/workflows/db-backup.yml`)
     against production, keep the encrypted dump, and treat a reviewed export as the
     baseline; or
  2. Recover the original files from wherever those migrations were first written
     (another checkout, an agent run, a backup).
- Do not replay a current dump followed by the historical files until someone has reviewed
  the overlap: several current files re-apply what the 19 foundation rows already did.

## Current staging state relevant to this

- The merged `20261124_storage_realtime_closers.sql` was applied to staging on
  3 December, and `20261216_notice_attachments_private.sql` followed. All six
  buckets are now **private**: `avatars`, `chat-files`, `chat-media`, `id-cards`,
  `notice-attachments`, `resources`.
- That first migration only named `avatars`, `chat-media` and `resources`, so its own
  claim that "every legacy Supabase Storage bucket is private" did not hold while
  `notice-attachments` existed. Closing it needed a code change as well: uploads now
  store the object path and `noticeAttachmentUrlForDisplay()` returns a short-lived
  signed link (`src/services/supabaseService.ts`, `AnnouncementsView.tsx`). Rows
  written earlier hold a public URL, which the display helper converts to a path
  before signing, so they keep working.
- `notice-attachments` still lives in Supabase Storage, not B2. Moving it, like the
  other media, remains a separate follow-up; until then its reads depend on a
  signed-URL request per attachment.
- `chat_members` has replica identity `f` (FULL), so the realtime half is in place.
- Production could not be read directly (pooler refused the connection), so production's
  bucket state is not verified from here.
