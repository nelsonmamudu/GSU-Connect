# Migration status — production vs staging, one row per file

Built 2026-11-23. "Production has it?" is read from the exported baseline in
`docs/phase1-baseline/` and from `NOT-EXPORTED.md`, **not** from a live query —
production is not reachable from this session (the Supabase connection returns 403
on that project). It is therefore an inference from a snapshot, not a measurement,
and every "present in baseline" cell should be re-confirmed against live production
before anything is applied.

"What staging proved" is measured on `rdtlgmxlvhpxfhnadfoq`.

| # | File | Production has it? | What staging proved | Production still needs |
| --- | --- | --- | --- | --- |
| 01 | `notice_board_attachments` | **Yes** — both columns and the two check constraints are in the baseline | Replay was a no-op except the ledger row; columns and constraints verified present | Ledger row only, if the ledger is to be kept truthful |
| 02 | `preserve_chat_metadata_on_message` | **Yes** — `on_message_insert` in the baseline already has the merge logic | `create or replace` kept one function, no duplicate; `lastMessageText` present in the body | Nothing but a ledger row |
| 03 | `notice_approval` | **Yes** — 7 columns, all 6 functions, the `announcements_prepare` trigger and the read policy are in the baseline. The file's header claims production applied it on 2026-11-23 | Ledger-only replay; a re-create of the policy was correctly rejected as already existing, which is what surfaced the discrepancy | Nothing but a ledger row |
| 04 | `notice_expiry` | **Yes** — `expire_stale_notices` present | Verified present | Ledger row only |
| 05 | `group_limits` | **Yes** — `guard_custom_group_creation` + its trigger present | Verified present | Ledger row only |
| 06 | `group_capacity` | **Yes** — `guard_group_capacity` + its trigger present | Verified present | Ledger row only |
| 07 | `gpa_sync` | **Yes** — 4 policies on `gpa_states` present | Verified present | Ledger row only |
| 08 | `chat_invites` | **Yes** — all 4 functions, 2 policies and the index present | Verified present | Ledger row only |
| 09 | `chat_mute` | **Yes** — `chat_members.muted` present | Verified present | Ledger row only |
| 10 | `realtime_publication` | **Partially** — publication membership (12 tables) is in the baseline, but **`replica identity full` was NOT exported**. Production's actual state is unknown and could be either `d` or `f` | Both tables came up `relreplident = 'd'`, i.e. default, despite the comments claiming full. Applied the two `alter table ... replica identity full` statements and the two table comments; re-read confirms `f` | **Verify production's `relreplident`.** If it is `d`, production silently misses DELETE events on `chat_members` and `chat_invites` even though the tables are published |
| 11 | `workspace_gate_coverage` | **No** — the baseline has 11 `workspace_gate` policies; this file adds the 12th (`chat_invites`) | Applied; `pg_policies` now shows 12. Idempotent `do $$` guard confirmed | The 12th policy, `chat_invites` |
| 12 | `view_security_invoker` | **No** — `public_profiles` in the baseline still has `email`, `phone`, `blocked_users`, and there is no `public_profiles_narrowed` | Section 1: narrowed view swapped in, 19 columns, the 3 sensitive ones gone, no leftover view. Section 2: anon revokes applied, drift assertions passed. **`security_invoker` deliberately NOT adopted** — measured 4 rows → 1 on `public_profiles`, and `42501` on `entry_referrals` for `entry_review_queue` | Sections 1 and 2 only. The invoker half is rejected by decision, not pending |
| 13 | `id_card_path_guard` | **No** — the baseline has no `profiles_id_card_guard`; production uses `phase1_private.validate_proof_link` instead | Both functions and both triggers applied. Verified signup still works through `handle_new_user`, and that a bad path is rejected with the guard's own message | Both triggers **and a decision** — see below |

## Three things this table exposes

**1. The file header of `20261203` contradicts `NOT-EXPORTED.md`.** The migration
says "applied to production on 2026-11-23"; `NOT-EXPORTED.md` says all twelve
`2026120x` migrations are unapplied. Staging's object-by-object check sides with
the file: the objects are in the export. The export notes are wrong for eleven of
the thirteen — corrected in that file, but the contradiction is worth knowing about
before trusting any other claim in it.

**2. `20261210` is the only file where staging proved something production might
have wrong today.** Everything else is either already applied or genuinely absent.
`replica identity full` is invisible in a schema dump that only records publication
membership, which is exactly the kind of gap an export like this hides. Check
`select relname, relreplident from pg_class where relname in ('chat_members',
'chat_invites')` against production before assuming it matches staging.

**3. `20261213` cannot simply be applied — it collides with a live implementation.**
`NOT-EXPORTED.md` item 3 records that production uses
`phase1_private.validate_proof_link`, while the repository now has
`guard_id_card_path` and `guard_id_card_path_insert`. Applying `20261213` to
production would leave two different guards on the same column. **Pick one first.**
Staging now runs the repository's version, so the repository version is the one with
real-database evidence behind it; production's version has none that this session
could inspect.

## Order of operations, when production is approved

1. **Backup.** Full logical dump plus a verified restore target. Nothing starts
   before this exists.
2. Read-only `proacl` diff (see `docs/phase1-staging-plan.md`) — settles 92/32 vs
   93/29 before any grant runs.
3. Read-only `relreplident` check on `chat_members` / `chat_invites`.
4. Decide `20261213`: adopt the repository guard, or keep
   `validate_proof_link` and drop the file.
5. Only then the ledger rows and the genuinely-absent objects (`11`, `12` sections
   1–2, `13`), one file at a time, each verified by count.
