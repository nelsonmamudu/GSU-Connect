# New group — pushed navigation and creation evidence

**Batch 1 remains partial. This is not parity acceptance or release authorization.**
Work continues on `arena/fd6f0482-gsu-connect`. No commit, push, merge, deploy,
migration application or production data write was performed in this continuation.

## Reference and implementation

The unchanged `tests/reference/original-a.html`, `R.newgroup` / `ACT.makeGroup`
(around lines 1086–1098), defines a pushed no-tab screen: Back to Chats, New group,
selected count, Create, Name, private-group explanation, selected chips and six
member rows. The source requires a nonblank name and at least one selection,
then simulates a group, immediate membership and a welcome message in memory.

The real signed-in app now uses `new-group` in `AppTab`, `PushedRoutes` and the
existing `PushedShellLayer`, rather than expanding a modal to look like a page:

- Chats list New group, New chat → New group and global Create → New group all
  enter the same push. Primary tabs/Create are hidden on this screen. The shared
  shell owns its transition and native Back destination; `owningPrimaryTab`
  associates the screen with Chats and `stepShellBack` returns to Chats.
- The compact 44px header contains Back, New group, selected count and Create.
  The Name field label column, member typography, 34px member avatars, inset
  separators and 24px radio artwork follow the source structure. Chip artwork
  is 34px inside real ≥44px controls. Private-group copy remains accurate about
  invitations that people can accept or decline.
- The existing form now supports `presentation="page"`; the default remains
  the Admin/standalone sheet. Admin audience/department/level pickers and their
  nested Escape/Back/focus behavior remain available there. The Chats push is
  always private, including for administrators; campus-wide provisioning is
  not silently exposed as the source's private-group creation.
- A page is a named region, not a focus-trapped dialog. Initial focus is on the
  page rather than an input. Escape and native Back return to Chats; return
  focus goes to its retained group entry (or the New chat action when absent).
  The test checks retained Unread filtering, Back/re-entry and draft reload.
- Group drafts stay keyed by account in session storage, with selected IDs
  rather than private profile snapshots. Account changes remount the form.
  Remote identities survive changing searches, dismissal and reload, and an
  unavailable selected person blocks submission rather than being omitted.
- Directory search now has explicit pending/failure/retry states, ignores stale
  completions and keeps loaded matches available. Initial directory loading or
  refresh errors are also explicit instead of claiming there are no members.
- Page Create requires the backend's two-character minimum and ≥1 selected
  person. The handler also validates those conditions, and an immediate ref
  lock prevents two submissions in the same event loop. The Admin sheet keeps
  its existing ability to create a group before inviting people.
- Busy submission disables edits, not Back. Leaving cannot cancel an already
  accepted write, navigate late or erase a newer draft. Account/route guards
  protect the shell callback. Motion snapshots are explicitly frozen: they do
  not focus, fetch, register Escape or write a draft, and form IDs are unique.
  In particular, a pop snapshot cannot recreate a successfully cleared draft.

## Real creation, partial failure and retry

`createAdminGroup` still uses the actual existing chat/membership/invitation
services. It does not create member rows for invitees or fabricate messages.
The existing sequential write path had two unsafe success cases: owner-membership
errors were logged instead of thrown, and a duplicate-name retry returned the
chat ID without finishing invitations. For private creation this now:

1. Fails a group lookup error instead of attempting another insert.
2. Looks up the **literal, case-sensitive** submitted name for the current
   creator/custom group. SQL wildcard-shaped names are not broad matches.
   Existing groups without private `accessKey='invited'` metadata cannot be
   reused as private groups merely because their names match.
3. Requires successful owner-membership setup, reads existing invite/member
   IDs, and inserts only invitations that have not already been handled.
4. Uses ignore-on-conflict invitation insertion for this recovery path, so a
   concurrent existing invitation is not reset to pending. Other invitation
   callers retain their previous default behavior.
5. Shows an explicit “group exists, but setup is incomplete” error after a
   partial write. The same name and members can be retried; answered/pending
   invitations are not intentionally reset, and only the submitted draft is
   cleared after success. Table synchronization still runs after partial setup.

This is **not a transaction or a server idempotency guarantee**. Concurrent
creation from different devices, renaming a partially created group and
case-variant duplicate names are not resolved by a client ref lock/literal-name
lookup. A future atomic server operation would be needed for that guarantee.
The repository baseline's creator-read policy and invitation policies were
inspected; no live policy verification or database suite was run here.

## Reproducible comparisons

```sh
CHROMIUM_PATH=/path/to/chromium node scripts/capture-prototype-new-group.mjs
```

In this sandbox Chromium additionally needs `LD_LIBRARY_PATH=/tmp/al2023/lib`.
Output defaults to ignored `qa-tour/reference/parity-new-group/` (override with
`PARITY_NEW_GROUP_DIR`). The final manifest has **8 pairs / 16 PNGs**: empty,
named, one selected and two selected, each in light/dark at 393×852. Source
people are seeded through the existing messaging HTTP double; no production
CSS, names, counts, request outcomes or success messages are patched. Pointer
positions are neutralized before capture. Only the source's simulated OS/frame
is removed. `capture.json` records source hash, text and limitations.

Source SHA-256 remains
`03a58961543c27fcfb1b8044e31e247a6d47832914ba1462f3adb439790e0f5d`.
Manually inspected selected-light and two-selected-dark app/reference images,
then recaptured the source-derived states after geometry corrections. This is
bounded visual evidence, not a pixel-difference threshold or full-state review.

## Validation

Final four-file browser run: **66/66 TAP tests including parent wrappers**:

- `tests/new-group-browser.test.mjs`: 14 scenarios + wrapper. Real shell entry
  paths, incomplete validation, retained filter/draft/focus, Escape/native Back,
  successful pending invitation with no fabricated welcome/membership, duplicate
  submission, offline/rejected writes, partial invitation failure/recovery,
  failed lookup, literal names, existing non-private metadata rejection, owner
  membership failure/recovery, remote search failure/retry, reload, unavailable
  member, mounted-account draft isolation and late accepted-write protection.
  Geometry includes 320px dark/XL and 1280px normal-motion navigation.
- `tests/chat-composition-browser.test.mjs`: 15 scenarios + wrapper. Existing
  New chat, default group/Admin sheets, selected identities, offline/error/races,
  nested pickers, keyboard focus and modal/scroll-lock regressions.
- `tests/chat-info-browser.test.mjs`: 23 scenarios + wrapper.
- `tests/prototype-messaging-browser.test.mjs`: 10 scenarios + wrapper.

Command: `CHROMIUM_PATH=/tmp/chromium LD_LIBRARY_PATH=/tmp/al2023/lib node --test
--test-concurrency=1 tests/new-group-browser.test.mjs
tests/chat-composition-browser.test.mjs tests/prototype-messaging-browser.test.mjs
tests/chat-info-browser.test.mjs`. Log: `/tmp/group-final-current-browser.log`.

Isolated units: **72/72 suite files, 591 TAP tests including wrappers**; log
`/tmp/group-final-current-unit.log`, output `.cache/new-group-final-current-unit`.
Lint (including app/function types and guards), build and bundle budget pass:
`/tmp/group-final-current-{lint,build,budget}.log`. Plain build: **140.9 KB JS /
200 KB; 30.6 KB CSS / 40 KB**. No deployment-environment bundle was measured.

Early browser attempts exposed two test-selector mistakes: New chat's group
row includes its subtitle in its accessible name, and global Create is a sibling
of—not a child of—the primary navigation landmark. Corrected those selectors;
the final run above passes without weakening push/dialog/Back assertions. The
prior 37-pass and 38/40-attempt results overlap this final run and are not added
to it. The first long bash invocation timed out while its test process continued;
subsequent runs used tracked process tools and completed with exit 0.

## Still open; a-19 is not accepted

- The source curates six people in a different order; production uses the real
  approved directory, alphabetically ordered. No sample-only ranking is shipped.
- Production keeps real directory search, pending/errors/retry and drafts; this
  adds an input and changes member-list vertical placement versus the source.
- Source private-copy promises an invitation link/direct membership. Neither
  is invented here. Invitation-based copy and resulting pending membership
  differ deliberately and remain an unresolved parity/capability conflict.
- The two-character backend rule differs from the source's nonblank-name rule.
- Avatar palette/gradients, materials, radio/chip colors, exact spacings, title
  artwork and source-sized controls still differ. Accessible targets and the
  existing contrast-safe avatar palette are retained.
- Normal push/pop is exercised, but native device/keyboard, interactive touch
  edge-swipe, realtime invitations, multi-device races, offline resume and all
  approval/role transitions are not certified. Whole-app/browser/DB suites were
  not rerun in this continuation.
- Frozen outgoing forms may reconstruct from persisted draft rather than an
  exact live visual snapshot; successful-create transition frames are not a
  source-matched motion acceptance. Creation outcomes cannot be compared to the
  source's fabricated immediate welcome message as though they were equivalent.

These remain follow-up work, not user-approved scope reductions. No Batch 1
state is marked accepted based on this continuation.
