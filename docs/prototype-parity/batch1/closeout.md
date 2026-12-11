# Batch 1 — consolidated review and merge gates

**Status: implementation/review candidate, not accepted parity and not authorised for release.**

Branch: `arena/fd6f0482-gsu-connect`. This package consolidates the previous bounded
passes rather than treating each green test or screenshot as blanket approval.
The closure ledger still contains 95 states, including 42 in Batch 1; none is
marked accepted. Source: `tests/reference/original-a.html`, SHA-256
`03a58961543c27fcfb1b8044e31e247a6d47832914ba1462f3adb439790e0f5d`.

## Open the visual review

```sh
npm run review:batch1
# Open the live preview on port 4175, not the older port-3000 tour.
```

- Original A and the real app run side by side. Select any of the **42** Batch 1
  states. Both frames remain interactive; reset returns to the selected scenario.
- Controls: light/dark, 320/393/768/1280 CSS pixels, large text, populated/empty/
  slow-loading/error/offline. The ordinary app is not restyled for this preview.
- The source's simulated OS frame is removed for fair available-web comparison;
  this is not a native safe-area/status-bar certificate.
- Data comes from the preserved source via `tests/reference/review-corpus.json`.
  Its hash is checked on server startup. Schema adaptation deliberately keeps
  actual app semantics: no pretend presence, receipt, attendance, permission or
  upload success. App time starts Monday 7 December 2026 09:41 UTC, then advances.
- This is an explicitly separate local entry point, **not** `npm run dev` or a
  production feature flag. Browser requests use same-origin relative API paths;
  there is no production Supabase URL or service credential. The synthetic
  backend isolates browser sessions (including cookie-blocked embedded previews)
  and stores changes only in memory. External
  requests are blocked by the review host CSP; uploads return unavailable.
  Native camera, microphone and location are disabled in the frames.
- Slow loading is a real 3.5-second HTTP delay, not a permanent screenshot state.
  Offline is applied after initial data load; it is not a cold-start/network-stack
  or native airplane-mode certification. Error remains until reset/recovery.
- Do not enter real credentials/private data. Opening the app frame resets
  local review-origin preferences; it does not modify your production origin.

Rebuild corpus: `CHROMIUM_PATH=/path/to/chromium npm run review:corpus`.
Browser smoke check: start the review server, then
`CHROMIUM_PATH=/path/to/chromium npm run review:check`.
Generated screenshots/results go to ignored `.cache/batch1-review/`.
`review-matrix.json` mirrors the Batch 1 ledger rows; update it when the ledger
changes. The smoke check opens destinations; it is not action or pixel acceptance.

## Consolidated implementation coverage

| Group | Implemented in this branch | Still requires review / capability decision |
|---|---|---|
| Four roots and shared chrome | Source hierarchy/copy, platform type precedence, accessible painted controls, retained tab stacks, source-derived root scenarios | Capsule/material/icon/avatar details, animation, all scroll/realtime/device states |
| Search / Explore / Filters | Global owning-tab Search, real name-query RPC + loaded content, recent history, three/faculty/level filters, directory/profile/DM routing | No analytics ranking or arbitrary full-text server search; metadata/presence/sort and exact visuals |
| Conversation list | Source-ordered floating actions, read-result checking, distinct hide/Delete confirmation, archive restoration, scoped persistence/error/duplicate handling | Unread reminder and Delete are device-local; mute is untimed; no claim of server-history erasure |
| Threads / context menu / Info | Anchored focus-managed actions, real message info and commands, scoped drafts/callbacks, retained pushed Info, Saved/privacy ownership, safety confirmations | No invented delivery timestamps, media, typing/presence or encryption; exact materials/motion and multidevice evidence |
| New chat / New group | Source entry wording, real Chats-owned New group push, invitation/error/draft/permission handling | Source invitation data/order and actual backend acceptance differ; role/device coverage |
| Attachments | Source six-tile entry order, separate Event, named focus-managed builders/previews, retry/offline/account/room guards; new contact payloads omit IDs | Location unavailable; DM poll limits; physical camera/recorder/picker/upload and historic shared payload review |
| Notifications | Three source filters via shared measured keyboard segment control, dates/rows, actual latest-30 retrieval, read/reconcile locks, account isolation, owning inbox Back | Mentions is explicitly message/post activity, not real tagged detection; generic icons and no older-page retrieval |
| Create | Two-column left-aligned description cards, 36px icons, twelve source doors; Event separately under More campus tools; real permission locks/routing | Sheet typography/spacing/material review; Market/Rides remain deferred, real capture/upload/permission paths not simulated as success |

Detailed evidence remains in the sibling `*-evidence.md` files and
`implementation-record.md`; older per-pass totals are historical, not additive.

## Latest local checks

The consolidated acceptance results are recorded in `validation.md` and
`acceptance-summary.json` after the final sweep. The first concurrent sweep is
not hidden: unit had an obsolete four-column Create assertion; browser had
Campus timeouts, a killed list process, an outdated New group dialog assertion
and a Search click timeout; two SQL-fixture processes were killed after printing
successful assertions. Failed files are rerun serially, and any residual failure
must remain a merge blocker. These local SQL tests do not contact production.

## Merge / rollout gates

- [ ] User visual review of the side-by-side workspace and intentional deviations.
  No exact visual/action/state parity acceptance has been recorded.
- [ ] Resolve or explicitly scope the remaining ledger requirements above.
  The preview alone does not exhaust every role, action, validation, Back/re-entry,
  loading/error/offline, reduced-motion or device combination.
- [x] Green latest local regression evidence with failed-run/rerun provenance retained.
- [ ] Review the migration and rollout prerequisite below before any deployment.
- [ ] Physical-device native permission/capture, actual realtime/push and
  multidevice validation in the normal release environment.
- [ ] Commit/push and PR review when requested; do not merge until review approval.

### Unapplied database prerequisite

`supabase/migrations/20261258_chat_safety_actions.sql` and the subsequent
`20261259_public_function_allow_list.sql` refresh are **unapplied**. New
report/leave RPCs require it; an older backend correctly returns unavailable.
See [chat-safety rollout](chat-safety-rollout.md). Do not ship those actions as
working before staged migration review/application and verification. No SQL,
production data write, migration application or deployment was performed by
this closeout. This is not permission to perform one.

The source has contradictory sample schedule clock/status and simulated
successes. Production scheduling, server permissions, launch restrictions and
privacy truth take precedence over copying those demonstrations. These are
explicit unresolved parity/capability differences, not silently accepted scope.

## Merge authorization and integration

The user authorized merging the reviewed Batch 1 candidate with its documented
limits. This is merge approval, not a declaration of exact visual parity or
native/realtime certification. The current main security changes were retained;
see `chat-safety-rollout.md` for the append-only 20261258/20261259 migration
integration. Updated integration checks and the PR result are recorded separately
from the historical pre-integration acceptance totals. Normal repository-host
automations may run on merge; no manual deployment or database application is
part of this authorization.
