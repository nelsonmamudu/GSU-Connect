# What is not in this baseline

Short list, as asked. Everything here is either impossible to read through a
catalog query, out of scope for a schema export, or deliberately withheld.

## 1. Settings and secrets that are not schema

| Item | Why it is missing | Where Phase 1 gets it |
| --- | --- | --- |
| Auth provider settings (email templates, redirect allowlist, JWT expiry, MFA policy) | Not in the database. Lives in project configuration. | Dashboard, project settings, Auth. Compare against `docs/edge-function-config.md`. |
| The five `app_settings` values, including `current_session_end_year` and `graduation_class_year` | These are rows, not structure. Excluded by the no-row-data rule. | Re-seed deliberately on staging. `graduation_class_year` defaults to 2026 and `session_end_year` falls back to the current year when the row is absent, so both degrade sensibly. |
| Vault secrets `entry_cleanup_url` and `entry_cleanup_token` | Secrets. Never exported, never should be. | Create fresh values on staging. Without them the proof cleanup dispatch raises a warning and skips; approval still succeeds. |
| Edge function source and their environment | Not in the database. | Repository `supabase/functions/`, and `docs/edge-function-config.md`. Functions were not deployed. |
| Realtime channel configuration beyond publication membership | The publication's table list is exported; the client-side channel definitions live in app code. | App code. |
| Storage object contents | User data. | Not needed for Phase 1. |
| Row data in every table | Excluded by the no-row-data rule. | Staging starts empty. |

## 2. Schema objects the connector cannot read

| Item | Why | Consequence |
| --- | --- | --- |
| Table and column **comments** | Readable, but not exported: none are material to Phase 1 and including them would have required a row-per-column query that truncated. | Cosmetic only. |
| Ownership and default privileges (`alter default privileges`) | Not exported. Production objects are owned by `postgres`. | Staging will inherit Supabase defaults, which match. |
| Sequence current values | Deliberately omitted. Exporting `last_value` would leak row counts. | New sequences start at 1. |
| `auth`, `storage`, `realtime`, `vault`, `net`, `extensions` internals | Supabase-owned. Not our schema to reconstruct. | Only the app's own policies on `storage.objects` are exported, in `12_storage_policies.sql`. |
| The `rls_auto_enable` event trigger and six other platform event triggers | Supabase infrastructure, recreated automatically. | Nothing to do. |

## 3. Deliberately withheld

| Item | Reason |
| --- | --- |
| Any email, phone, matric number, staff id, name, message, confession, comment, id card path, recovery address or token digest | User data. None was queried. |
| `auth.users`, `auth.sessions`, `auth.refresh_tokens` contents | User data. Note that `active_app_session()` reads `auth.sessions`, so a staging restore of accounts will not automatically restore app sessions; that is correct behaviour, not a gap. |
| The values inside `vault.decrypted_secrets` | Secrets. |

## 4. Known divergences found while exporting

These are not omissions. They are things the export revealed about production
versus the repository, recorded here so Phase 1 does not rediscover them.

1. **Phase 0 steps 3 to 6 were never applied to production.** The realtime
   publication publishes 12 tables against a target of 6, `moments` and `chats`
   are missing from it, `public_profiles` has no email/phone/blocked_users,
   there is no `profiles_id_card_guard` trigger, and no workspace-gate function
   exists. See `11_realtime.sql` and `08_triggers.sql`.
   `workspace_gate` covers 11 of 27 tables. The other 16 put the approval check
   in each policy expression instead, or are deliberately owner-scoped before
   approval (`account_recovery`, `chat_invites`, `funnel_events`). So nothing is
   open today, but 16 tables would lose their backstop the moment someone added a
   permissive policy. That is what the unapplied
   `20261211_workspace_gate_coverage.sql` closes, and it is defence in depth
   rather than an urgent hole.
2. **The migration ledger stops at 20261121214301.** Of the thirteen repository
   migrations dated 2026120x and later, eleven have their objects present in the
   export anyway; only `20261212` and `20261213` are genuinely absent, and only
   `20261210`'s `replica identity full` was lost in the export. See
   `docs/phase1-staging-plan.md` for the object-by-object check.
3. **Two id card guard implementations exist.** The repository has
   `guard_id_card_path` and `guard_id_card_path_insert`; production instead uses
   `phase1_private.validate_proof_link`. Phase 1 must pick one.
4. **`anon` can execute five admin-shaped functions** at the grant level
   (`reveal_confession_author`, `reveal_anonymous_comment_author`,
   `report_confession`, `submit_anonymous_comment`, `list_confession_reports`).
   They refuse internally, but the grant should be revoked.
5. **`phase1_private` is load-bearing and undocumented in the repository's
   phase plan.** 21 tables, 52 functions. Public functions are thin wrappers over
   it. Any staging rebuild must create it first.
6. **`public_profiles` is not `security_invoker`.** The repository migration to
   make it invoker would collapse it to one row, because `profiles` only permits
   `id = auth.uid()`.
7. **Nine functions exist in production with no `CREATE FUNCTION` in the
   repository's migrations**: `add_creator_as_member`, `admin_expire_user`,
   `admin_set_alumni_exempt`, `admin_set_session`, `can_use_anonymous_pilot`,
   `founder_account`, `my_role`, `nudge_pending_signup`, `confession_comment_counts`.
   Their definitions are in `07_functions_public.sql`, so this export is now the
   only copy of them in the repo.
