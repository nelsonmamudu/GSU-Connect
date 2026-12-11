# Batch 1 validation log

Date: 2026-12-10. All HTTP/browser checks below use synthetic local data and block
external network. No live backend writes or production deployment.

## Earlier root correction checks (before the messaging refresh)

- `npm run lint`: TypeScript app/functions, glass budget, type usage, emoji,
  hit-target/native-select and hook-order guardrails pass. 186 hook-audited files.
- `npm run build`: pass.
- `npm run check:budget`: pass; plain-build first-load JavaScript 140.8 KB / 200 KB,
  CSS 30.1 KB / 40 KB. This is **not** a deployment-environment bundle measurement.
- `git diff --check`: pass.
- Unit acceptance rerun: **70/70 files, 580 TAP tests including wrappers** pass.
  Command: `ACCEPTANCE_DIR=.cache/parity-unit-final node scripts/run-local-acceptance.mjs --group=unit`.
- Latest Chats list + Explore discovery + new narrow parity browser regression:
  **40/40 TAP tests** pass (`--test-concurrency=1`). This includes pin/list
  persistence, pending/offline/errors, draft restoration, New chat, create group,
  Android Back, filters, Search ownership, global-create gates, root geometry,
  literal copy, 52px avatar, 92px room tile, 140px buddy card, 44px message target
  and empty long-placeholder composer height.
- Reference audit: completes, **95 observed states / 5,383 control occurrences**;
  registered actions/menus/live inputs included in JSON. Counts are not tap-test
  acceptance.

## Initial failures and resolutions

These are retained explicitly rather than presenting the first run as green:

1. Prototype overlay wrappers (`#menuw`, `#sheetw`) have zero-size wrapper boxes.
   Read-only audit waits now target their actual `.menu` / `.sheet` children;
   source prototype itself is unchanged. Completed inventory regenerated.
2. A capture run failed to find Sign in while other Vite fixtures ran. Capture
   now uses its own Vite cache directory. Later capture completed; precise cause
   of the first timeout is not proven.
3. First seven-file browser run: 93/98 TAP tests passed, five failed (including
   the failing Explore parent wrapper). Two tests expected the retired Explore
   search wording; expectations now require literal prototype wording. Two row
   options tests tried to pointer-click the now keyboard-focus affordance;
   they now actually focus/press Enter, preserving their cancel/delete/restore
   and Android Back assertions. Archived rows retain an explicit visible
   options action. Full affected files rerun: included in the 40/40 result above.
4. Initial unit sweep: 68/70 files passed. Two material guardrails encoded the
   old 14px track/11px thumb. Updated to assert the actual reference's 12px track,
   10px thumb and separate solid material inset, without removing the solid
   paint/accessibility assertions. Unit rerun: 70/70 pass.
5. Direct thread screenshot exposed placeholder-induced empty composer growth.
   Resize now depends on authored text when nonempty and resets empty input to
   44px. The new browser regression asserts the long-room-name empty height.

## Additional final checks

- Final message/thread/info/composition, feed/Library alignment, launch-scope
  and shared-shell sweep: **85/85 TAP tests** pass across six browser files.
  Along with the three files above, this is nine bounded browser files / 125
  passing TAP checks from the final file runs, not an exhaustive app certificate.
- Final focused root regression after refining the thumb's fractional 2px end
  inset: **1/1 pass** (a rerun of the same root case, not an additional unique
  scenario). Also asserts the last segment's highlight stays 2px inside its track.
- Final material/palette subset after that refinement: **32/32 pass**.
- Preserved reference compared byte-for-byte against the supplied extracted
  source: equal. SHA-256:
  `03a58961543c27fcfb1b8044e31e247a6d47832914ba1462f3adb439790e0f5d`.
- Both capture/audit scripts pass `node --check`. Comparison generation writes
  28 reference/app PNGs (seven destinations × two themes × two implementations)
  and an explicitly limited capture manifest.

## Evidence limitations

Screenshots have equal CSS viewport/theme, **not fully equal content fixtures**.
Pixel/difference scores would currently mix data differences with UI differences
and are deliberately not used as a completion claim. Reference source, inventory,
closure ledger and reproducible capture tools are tracked; generated screenshots
remain in the repository's existing ignored `qa-tour/` evidence tree.

Native keyboard/insets, device camera/share/location, live auth, real storage,
realtime/multi-device delivery and every reachable action branch remain outside
these passing local checks. Batch 1 is **still open**.

## Messaging refresh — before the Info-page continuation

The earlier results above are retained as history; they are not represented as
reruns of the current messaging changes. The refresh includes actual message
info/local deletion/global Search, server-metadata official presentation, and
source-driven transcript/header/file/composer/New chat geometry corrections.

- Latest `npm run lint`: **PASS**, 190 hook-audited files.
- Latest `npm run build` and `npm run check:budget`: **PASS**; plain-build
  first-load JavaScript **140.8 KB / 200 KB**, CSS **30.4 KB / 40 KB**. Not a
  deployment-environment measurement.
- Unit acceptance refresh: **71/71 suite files, 585 TAP tests including
  wrappers**, all pass. Includes five new messaging unit cases (explicit
  official metadata, legacy cohort, isolated/malformed local cache, clock format).
- Focused messaging actions/geometry rerun: **11/11 TAP checks** pass. Includes
  incoming gutter/header geometry, actionable file tile, ordinary wrapping,
  three menu viewports, focus/Escape, global Search entry and Back ownership,
  Delete cancel/persistence/no server message mutation, storage failure and
  official-channel permission presentation.
- Intermediate five-file messaging/info/composition/core run: **54/57 TAP**
  passed; two failing subcases plus their parent were new-test defects, not
  suppressed assertions: file fixture omitted the server's `file_name` column;
  Find people locator omitted the accessible-name whitespace. Corrected fixtures
  and role-name matching; the complete 11-check affected suite then passed.
- Full local browser acceptance: **27/27 suite files, 392 TAP tests including
  wrappers**, **zero failures and zero skips**. Command:
  `LD_LIBRARY_PATH=/tmp/al2023/lib CHROMIUM_PATH=/tmp/chromium ACCEPTANCE_DIR=.cache/parity-browser-refresh ACCEPTANCE_WORKERS=1 node scripts/run-local-acceptance.mjs --group=browser`.
  This run includes the final incoming-menu horizontal-anchor assertion at
  393px, 320px dark/XL and 1280px, as well as the corrected 11-check messaging
  suite. It covers the repository's local browser suites, not every prototype
  scenario or native device behavior.
- Final `git diff --check`: **PASS**. Reference SHA-256 remains unchanged.
- Generated **36 matched messaging PNGs + manifest** (nine states × light/dark ×
  app/reference); direct visual inspection performed, with open findings recorded
  in `implementation-record.md` and the closure ledger. The menu capture now
  uses the same actual incoming-message context tap, not the reference atlas's
  outgoing-message anchor shortcut.

No live backend writes, migrations, corrective push/merge or production deploy.
This is bounded regression and comparison evidence; **Batch 1 is not complete**.

## Info-page continuation — latest validation

All scenarios use synthetic local HTTP data with external requests blocked.
No Supabase/Vercel production writes or deployment were used.

- `npm run lint`: PASS, 190 hook-audited files.
- `npm run build` / `npm run check:budget`: PASS, plain-build first-load JS
  140.8 KB / 200 KB and CSS 30.4 KB / 40 KB.
- Full unit rerun: **71/71 suite files; 586 TAP tests including wrappers**, all
  pass. The additional back-button case asserts that neither hidden controls
  nor controls in a resting stage are clicked by the chat-back fallback.
- Seven-file chat/Info/composition/list/core/shared-shell browser sweep:
  **97/97 TAP checks**, zero failures/skips. After final mobile-header and
  pending-request adjustments, the two directly affected browser files were
  rerun: **28/28 TAP checks**, zero failures/skips (Info and messaging actions).
  These are overlapping runs, not 125 unique scenarios. The latter includes a
  new late-member-DM/tab-switch guard, retained Info with native Search Back,
  Profile → Info → thread Back order, usable tabs/Create, direct Info and
  the mobile Info → Conversation options path.
  This is not represented as a rerun of all 27 browser files; the earlier
  27/27 result predates this continuation.
- Final capture generation covers **48 PNGs**: twelve destinations, light/dark,
  reference/app, plus `capture.json`. Added custom-group, direct and official
  Info comparisons. Actual components and source-derived synthetic content; no
  capture-only application CSS or fake receipts/media.

### Failure found and fixed, not waived

The first expanded Info suite passed page geometry, tab switching, nested
profile Back, draft retention and direct Info, but failed native Back from
global Search. The seven-file intermediate run recorded **95/97 TAP passing**
(one failing scenario plus its parent). Investigation showed the global
`closeOpenChat` fallback pressing an invisible retained thread button before
the shell's Search Back handler ran. Gating ChatsView by the active view alone
was insufficient because that older fallback is registered separately in
`main.tsx`. The fallback now checks visibility/inert/resting-stage state.
A focused reproduction then passed both Android Back and Escape while
retaining Info, and the full affected suite is rerun with that assertion intact.

No state is promoted to accepted on the strength of tests alone. Remaining
visual/copy/service discrepancies are recorded in the implementation record
and closure ledger. Batch 1 remains in progress.

Final checks after the continuation: `git diff --check` PASS; capture script
syntax PASS; preserved source SHA-256 still
`03a58961543c27fcfb1b8044e31e247a6d47832914ba1462f3adb439790e0f5d`.
The refreshed manifest contains 24 reference/app pairs and exactly 48 PNGs.

## Report / Block / Leave and real Saved / Privacy continuation

Current evidence is from real app components with synthetic local HTTP plus a
disposable database; none of these checks writes to production.

| Check | Result and artifact |
|---|---|
| Final affected Info + prototype-messaging browser files | **35/35 TAP PASS** (24 Info incl. wrapper, 11 messaging incl. wrapper); `/tmp/safety-final-current-browser.log` |
| Profile/account regression file | **56/56 TAP PASS**; `/tmp/safety-verified-accounts.log` |
| Complete unit runner | **71/71 suite files, 587 TAP PASS**; `/tmp/safety-verified-unit.log`, `.cache/chat-safety-current-unit/` |
| Complete disposable database runner | **29/29 suite files PASS**; `/tmp/safety-all-database.log`, `.cache/chat-safety-database/` |
| Final migration guard refinement | `npm run test:chat-safety` PASS after adding cached-moderator resolution constraints; no live connection |
| Final lint | PASS, including 191 hook-scanned files; `/tmp/safety-verified-lint.log` |
| Build + first-load budget | PASS; **140.9 KB JS / 200 KB, 30.5 KB CSS / 40 KB**; `/tmp/safety-verified-build.log`, `/tmp/safety-verified-budget.log` |
| Migration names | PASS: 91 files, 76 versions; migration remains unapplied |
| Current paired capture | PASS: **36 pairs / 72 PNGs**, eighteen destinations × light/dark × reference/app; `/tmp/safety-final-current-captures.log` and `qa-tour/reference/parity-messaging/capture.json` |
| Diff/reference preservation | `git diff --check` PASS; original source SHA-256 unchanged |

The final two-file run includes Info → Saved/Privacy → Back, active Chats-tab
ownership, draft retention, Saved Open of a message in the *same* room, the five
report reasons and confirmed submission, missing RPC/error/retry, class Leave
restriction and idempotent Mute instead, group Leave cancel/error/confirmed
self-departure, DM report and Block cancel/no-row-error/confirmed persistence.
The prior Search/native-Back regression remains covered. Pending and retry paths
are exercised; that is not an exhaustive device/offline/realtime matrix.

### Wider sweep and failures, not hidden

The eight-file sequential sweep (`/tmp/safety-full-browser.log`) recorded
**157/160 TAP PASS**, not a clean sweep. The two failing scenarios (plus their
parent wrapper) were in `people-accounts-browser.test.mjs`: its route mock always
returned `null` on a profile PATCH, even for the newly required `.select('id')`.
The app correctly refused to claim a successful Block/Unblock without a returned
row. The mock now returns the requested ID for confirmed-row updates while
keeping minimal-return updates unchanged. Its failure/retry assertions were not
removed. That full file reran **56/56 PASS**. The other seven files passed in the
wider run; the changed Info and messaging files then reran **35/35 PASS** on the
final implementation. These overlap; do not add their TAP totals as unique tests
or describe the original eight-file invocation as all-green. The original wider
sweep also preceded final alert spacing/context-ownership refinements, which the
final affected run covers. Full 27-file browser acceptance remains historical,
not rerun on this continuation.

An earlier capture correctly failed because the source alert's zero-size wrapper
was queried instead of its visible `.alert` child. The capture now waits for the
actual alert and taps the actual source report/leave/block controls, preserving
reference scroll motion instead of bypassing it. Final visual review compared
class Leave, dark Report, Saved and Privacy reference/app pairs. Report/alert
spacing improved; large-title Saved/Privacy layout, source-invented privacy
switches, avatars/materials/member values and other visible differences remain
open. A current Saved capture confirms Chats remains selected for an Info-owned
push.

The migration is **not applied**. A server without the two new RPCs must show
“not available on this server yet”, with no success claim or list removal. A
staged schema review/release is still required; this document does not authorise
it. No commit, push, merge, deploy, production report/block or membership write
was performed. **Batch 1 remains open.**

## Subsequent Search / Explore / Filters continuation

This is newer than the messaging validation above. See
[search-explore-evidence.md](search-explore-evidence.md) for the actual edits,
minimal RPC contract discovery, direct visual findings and unresolved conflicts.

| Check | Actual result and scope |
| --- | --- |
| Final affected browser file | **32/32 TAP PASS**, `tests/explore-discovery-browser.test.mjs`; `/tmp/discovery-verified-browser.log` |
| Broader six-file browser run | **142 TAP PASS**, `/tmp/discovery-regression.log`; Explore/discovery, composition, chats list, core prototype, final sweep, people/accounts. Predates removal of Search substitute sections and final row/cap refinements; final affected rerun above supersedes its Explore portion. Totals overlap. |
| Final complete isolated unit runner | **72/72 suite files, 588 TAP PASS**, `/tmp/discovery-verified-unit.log`, `.cache/discovery-verified-unit/` |
| Final lint/type/functions/design guards | PASS, `/tmp/discovery-verified-lint.log`; includes >=44px target and hook-order guardrails |
| Final production build | PASS, `/tmp/discovery-verified-build.log`; existing mixed static/dynamic-import warnings remain, not a warning-free build claim |
| Final first-load budget | PASS: **140.8 KB JS / 200 KB, 30.5 KB CSS / 40 KB**, `/tmp/discovery-verified-budget.log` |
| New discovery paired capture | **18 pairs / 36 PNGs**, nine destinations × light/dark; `/tmp/discovery-capture-verified.log`, `qa-tour/reference/parity-discovery/capture.json` |
| Evidence integrity | Manifest counts, unchanged source SHA-256, absence of removed substitute sections and `git diff --check` PASS |

The final affected run tests minimal remote-only name matches, single-character
local behavior, debounce/loading, stale response rejection, retry, clear/account
switch cancellation, retaining a loaded course match when minimal remote rows
arrive, lecturer/admin grouping, all eight loaded resource matches (no silent
five-hit cap), exact selected file preview, missing-file recovery, failed text
preview, Escape/native Back/focus/query retention, account-local recent history,
plus existing geometry/large-text/deferred-service/DM-pending coverage. The
local-file tests are not a complete native/offline/download matrix.

Direct comparison found and corrected Search's cumulative row-spacing/type
errors. In the sampled 393×852 CSC pair, the actual People/Notice/Post/Library
row bounds now match the source measurements; the manifest saves both sets.
That narrow measurement does not close differences in header, materials,
avatars, metadata, Filter density/faculty coverage, buddy ranking/presence,
trending data or deferred Market/Rides flows. No ledger row is accepted.

The full 27-file browser run and database suite were **not** rerun for this
Search-only continuation. Prior database validation remains historical; no SQL
was changed/applied here. The newer unit and browser counts are independent
scopes, not a completeness metric. All work remains uncommitted on
`arena/fd6f0482-gsu-connect`; no push, merge, deploy, migration application or
production write. **Batch 1 remains incomplete.**

## Subsequent Pulse / Moments / Campus-root continuation

See [pulse-campus-evidence.md](pulse-campus-evidence.md) for implementation,
direct image findings and explicit unresolved source/security/data conflicts.
This is newer than the Search/Explore validation above.

| Check | Actual result and scope |
| --- | --- |
| Seven-file browser regression | **144 TAP PASS**, `/tmp/roots-verified-browser.log`: new Pulse roots, Campus notices, prototype alignment, launch scope, anonymous comments, integration, remaining interactions. This predates the final hiding of legacy category tabs on the Pulse root; final affected rerun below supersedes those affected files. |
| Final affected browser rerun | **27/27 TAP PASS**, `/tmp/roots-final-affected.log`: Pulse roots + Campus notices on the final implementation. Overlaps the wider run; not 171 distinct tests. |
| Final complete isolated units | **72/72 suite files, 590 TAP PASS**, `/tmp/roots-final-current-unit.log`, `.cache/roots-final-current-unit/` |
| Final lint/type/functions/design guards | PASS, `/tmp/roots-final-current-lint.log`; type guard retains one tested source-specific Campus empty-line exception, not a general typography bypass |
| Final build/budget | PASS, `/tmp/roots-final-build.log`, `/tmp/roots-final-budget.log`: **140.9 KB JS / 200 KB, 30.5 KB CSS / 40 KB**. Existing static/dynamic-import warnings remain. |
| Final source-derived capture | **16 pairs / 32 PNGs**, eight destinations × light/dark; `/tmp/roots-capture-final-current.log`, `qa-tour/reference/parity-roots/capture.json` |
| Integrity | Manifest/image counts, preserved original source hash, recorded real scheduler/source contradiction and `git diff --check` PASS |

Final affected tests exercise mixed For you server order, named My dept and
anonymous-only Whispers, approval/audience privacy, no unmask queries, source
empty copy/actions, no premature caught-up claim, missing/failed/confirmed RSVP,
actual shell composer-avatar Profile/Back/segment retention, real author avatar
story rail with viewer error/focus return, free-day Today → Timetable, class chat
scope, per-account local check-ins, legacy-key exclusion, memory-only storage
failure and explicit no-official-attendance copy. The unit runner includes
sign-out cleanup of current/legacy check-in keys without discarding appearance,
and rejection of the narrow serif/italic exception outside its exact component
and adjacent marker. This is not a complete attendance/native/offline matrix.

Directly reviewed light Pulse/Campus and dark Whispers/check-in reference/app
pairs. Corrected story-ring/column sizing, composer proportions, custom serif
fallback and balanced-title wrapping from those observations. Exact root
spacing/materials, content-insert positions, counters/media, source status
contradiction, actual authorized QR attendance and other scenarios stay open.
The source marks an 08:00–10:00 class done at 09:41; production correctly keeps
it live instead of copying the false snapshot. Captured local check-in success
explicitly states that it is not official attendance, unlike the source's
simulated recorded-attendance claim.

No full browser suite, database suite or native release was run in this
continuation. Historical database validation remains historical; no SQL was
changed/applied here. No commit, push, merge, deploy, migration application or
production write. **Batch 1 remains partial and no ledger row is accepted.**


## New group pushed flow — final current checks

Details and unresolved conflicts: [new-group-evidence.md](new-group-evidence.md).

- Four browser files, **66/66 TAP tests including wrappers**, exit 0:
  `new-group-browser` (14 scenarios), `chat-composition-browser` (15),
  `chat-info-browser` (23), `prototype-messaging-browser` (10), plus four parent
  wrappers. Log `/tmp/group-final-current-browser.log`. All HTTP is local and
  external network is blocked. These overlap earlier messaging runs and are
  not summed with them.
- Isolated unit runner, **72/72 suite files / 591 TAP tests including wrappers**,
  exit 0. `.cache/new-group-final-current-unit`,
  `/tmp/group-final-current-unit.log`.
- `npm run lint`, `npm run build`, `npm run check:budget`: exit 0. Logs
  `/tmp/group-final-current-{lint,build,budget}.log`. 192 hook-audited files.
  Plain-build budget **140.9 KB first-load JS / 200; 30.6 KB CSS / 40**.
- `scripts/capture-prototype-new-group.mjs`: **8 pairs / 16 PNGs** at 393×852,
  four source-derived states × light/dark. Neutral-pointer final capture log
  `/tmp/group-final-current-capture.log`. Output and limitations in
  `qa-tour/reference/parity-new-group/capture.json`. Preserved source hash
  unchanged. No production CSS or fake success is patched for capture.
- `git diff --check`: pass.

The initial new test used exact New group button naming inside New chat, which
includes helper text, and a later test incorrectly searched inside the primary
nav for its sibling Create button. Selectors corrected; the final four-file run
passes the actual navigation/focus assertions. The initial 37-pass run and the
38/40 intermediate attempt overlap the final run and are not separate coverage.
A long initial bash test command timed out while the child continued; final
tracked process runs completed with exit 0.

No full-browser sweep, database suite, native release, live-schema verification
or production write was performed here. The creation service changed to expose
partial setup errors and finish missing invitations on same-literal-name retry;
no SQL was changed/applied in this continuation. Cross-device/transactional
idempotency is not claimed. No commit, push, merge or deployment. **Batch 1 and
a-19 remain partial, not accepted.**


## Attachments — final current checks

Details: [attachments-evidence.md](attachments-evidence.md). All browser/storage
write paths here use isolated local HTTP and synthetic identities/bytes, with
external requests blocked; they are not production uploads.

- **86/86 TAP tests including wrappers across five browser files**, exit 0:
  `chat-attachments-browser` (15 scenarios), `chat-composition-browser` (15),
  `chat-info-browser` (23), `chat-thread-browser` (14), `new-group-browser` (14),
  plus five parent wrappers. Command:
  `CHROMIUM_PATH=/tmp/chromium LD_LIBRARY_PATH=/tmp/al2023/lib node --test --test-concurrency=1 tests/chat-attachments-browser.test.mjs tests/chat-thread-browser.test.mjs tests/chat-info-browser.test.mjs tests/chat-composition-browser.test.mjs tests/new-group-browser.test.mjs`.
  Log `/tmp/attachments-final-current-browser.log`.
- **73/73 isolated unit files / 595 TAP tests including wrappers**, exit 0.
  `ACCEPTANCE_DIR=.cache/attachments-final-current-unit node scripts/run-local-acceptance.mjs --group=unit`.
  Log `/tmp/attachments-final-current-unit.log`.
- `npm run lint`, `npm run build`, `npm run check:budget`: exit 0, logs
  `/tmp/attachments-final-current-{lint,build,budget}.log`. 193 hook-audited files.
  Plain build **140.9 KB first-load JS / 200; 30.6 KB CSS / 40**. No
  deployment-environment bundle measurement or deployment was made.
- Corrected source-derived attachment capture: **4 pairs / 8 PNGs**, group/direct
  × light/dark at 393×852. `scripts/capture-prototype-attachments.mjs`, final log
  `/tmp/attachments-final-capture.log`; manifest and images in ignored
  `qa-tour/reference/parity-attachments/`. Source hash unchanged; count and
  correct underlying group/direct source text verified. Group-light/direct-dark
  pairs inspected; materials/spacing/extra Event action remain visibly different.
- `git diff --check`: pass.

Initial attachment tests expected the wrong existing Send File label and tried
to parse a `__GSU_META__:`-prefixed envelope as raw JSON. Corrected both test
assumptions; actual upload-error/retry/payload assertions remain. The first
unit sweep passed 72/73 files: the custom-modal guard's minimum expected at least
15 scrims, but five attachment scrims had just been migrated to GlassSheet. It
now audits at least 13 remaining custom scrims **and** explicitly checks all five
named attachment replacements/shared modal focus. The final 73-file sweep above
passes; modal coverage was not simply removed.

The source atlas attachment shortcut hardcodes the class thread beneath every
sheet, even when given a direct-chat ID. The first capture therefore paired the
wrong underlying source thread for direct scenarios. The final script instead
navigates to the intended thread, waits for source push settling and clicks its
real Attach control; direct source screenshots now show Fatima's actual thread.

The earlier 51-pass three-file run and 85-pass expanded run overlap this final
86-test run and are not summed with it. One initial bash test call timed out
while its child continued; final validations used tracked processes and
completed with exit 0. No full-browser sweep, DB suite/live-schema verification,
native release/real camera permission matrix, actual live tracking or
multidevice/realtime certification. No commit, push, merge, deploy, SQL change,
migration application or production write. **a-20 and Batch 1 remain partial.**


## Conversation-list action continuation

See [Conversation-list evidence](conversation-list-evidence.md). All checks use
synthetic data and local doubles; no production requests/writes or SQL changes.

- Final list suite: **20/20 TAP tests**, `/tmp/list-final-browser.log`.
  Command: `CHROMIUM_PATH=/tmp/chromium LD_LIBRARY_PATH=/tmp/al2023/lib node --test tests/chats-list-browser.test.mjs`.
- Shared messaging coverage: attachment **16/16**, thread **15/15** (including
  their two wrappers), from `/tmp/list-shared-browser.log`; Info rerun
  **24/24** from `/tmp/list-final-info-browser.log`. Thus **75 passing TAP tests
  across four browser files** on the current implementation, using the final
  per-file results. These overlap previous passes and are not additive to them.
  The initial combined shared run was **53/55**, not wholly green: its sole
  failed scenario plus wrapper expected the legacy archive storage key. The
  updated Info test verifies the new account-scoped format and the complete
  Info file was rerun successfully. Attachments/thread were not changed to
  suppress errors.
- Full isolated units: **74/74 files, 599 TAP tests including wrappers**,
  `/tmp/list-final-units.log`; output in ignored `.cache/list-final-units/`.
  This adds four preference parsing/isolation/persistence/watermark tests.
- `npm run lint`: pass, `/tmp/list-final-lint.log`; **195 hook-audited files**,
  application/functions TypeScript and existing guardrails pass.
- `npm run build`: pass, `/tmp/list-final-build.log`; existing ineffective
  dynamic-import advisory remains, not a build error.
- `npm run check:budget`: pass, `/tmp/list-final-budget.log`; plain-build
  first-load JavaScript **141.3 KB / 200 KB**, stylesheet **30.6 KB / 40 KB**.
  This is not an environment-specific deployment measurement.
- Final visual capture: **4 pairs / 8 PNGs**, menu and centered Delete
  confirmation × light/dark, 393×852; `/tmp/list-final-capture.log` and ignored
  `qa-tour/reference/parity-list-actions/capture.json`. Source SHA256 and same
  class identity/action state verified. Light menu/dark confirmation manually
  inspected; material, icon, underlying list and honest longer-copy differences
  remain. No visual acceptance claim.
- `git diff --check`: pass; closure ledger still **95 rows / 9 columns**.

Iteration notes: an initial list run stopped after revealing obsolete New group
sheet/name selectors; these now exercise the existing pushed page and required
member selection. The next run was 15/17, exposing a stale raw-count bug in the
new unread reminder plus a legacy sheet-title assertion. The expanded run was
19/20: all actions passed, but its broad `8 hours` regex accidentally matched
verification's unrelated `48 hours` copy. A word-boundary assertion now checks
the intended claim. Final list rerun is 20/20 with no skipped tests.

Timed mute, server history deletion, native/realtime/multidevice behavior,
full visual/action state closure and deployment remain unverified or explicitly
unsupported. a-02 and Batch 1 remain partial. No commit/push/merge/deploy,
migration application or production write.


## Notifications continuation

See [Notifications evidence](notifications-evidence.md). Synthetic local doubles
only; external browser network blocked. No production writes or SQL changes.

- Final combined browser regression: **137/137 TAP tests across four files**,
  including wrappers, `/tmp/notifications-final-browser.log`; process exit 0.
  Command: `CHROMIUM_PATH=/tmp/chromium LD_LIBRARY_PATH=/tmp/al2023/lib node --test --test-concurrency=1 tests/notifications-browser.test.mjs tests/remaining-interactions-browser.test.mjs tests/integration-browser.test.mjs tests/chats-list-browser.test.mjs`.
  Per-file counts: Notifications **18**, remaining interactions **67**,
  integration **32**, Chats list **20**. No skips. These overlap historical
  validation and must not be added to earlier totals as new acceptance coverage.
- New notification scenarios cover source segments and Today/Earlier groups;
  narrow/dark/large-text/wide geometry; keyboard/account-isolated filter return;
  read failure/retry; duplicate read/open writes; authoritative refresh;
  new arrivals during read-all; stale initial/background loads; zero affected
  rows; invalid dates; unsupported links; offline/reconnect; real empty versus
  empty category; late account callbacks; and real-shell chat Back via both
  visible control and Android handler. They do not certify actual realtime.
- Current full units: **75/75 files / 602 TAP tests**, including wrappers,
  `/tmp/notifications-current-units.log`; isolated output in ignored
  `.cache/notifications-current-units/`. Added two presentation/category/date
  tests and one pure notification-chat-return test.
- `npm run lint`: pass, `/tmp/notifications-current-lint.log`; application and
  functions TypeScript, existing guardrails and **196 hook-audited files**.
- `npm run build`: pass, `/tmp/notifications-current-build.log`; existing
  ineffective-dynamic-import advisory remains, not a build error.
- `npm run check:budget`: pass, `/tmp/notifications-current-budget.log`;
  plain-build first-load JavaScript **141.6 KB / 200 KB**, CSS **30.6 KB / 40 KB**.
  Not a deployment-environment measurement.
- Source capture: **6 pairs / 12 PNGs**, All/Mentions/empty × light/dark,
  393×852; `/tmp/notifications-current-capture.log`, process exit 0; ignored
  `qa-tour/reference/parity-notifications/capture.json`. Source SHA256, counts
  and same source identities/category/empty states verified. All-light and
  Mentions-dark pairs manually inspected; appearance/capability gaps remain.
- `git diff --check`: pass. Closure ledger remains **95 rows / 9 columns**.

Iteration notes: the first focused notification run was 15/15 before adding
three more read/offline/account-load cases; all 18 are in the final combined
run. An intermediate full unit run was 74/75 after removing the extra inbox
push card: an old static test required that removed card to call `pushEnable`.
The guard now explicitly forbids inbox permission-card/request paths, requires
already-granted token synchronization, and still requires the preprompt and
Settings enable/disable wrappers. Its standalone 19/19 and full 75/75 rerun pass.
The existing notification HTTP double now stores successful read state so a
fresh authoritative fetch does not invent unread rows after a successful RPC.
No assertions were skipped or read failures converted into fake success.

Notifications/a-10 and Batch 1 stay partial. No native/realtime/multidevice,
all-destination scroll/focus/motion, exact visual or production acceptance.
No commit, push, merge, deploy, migration application or production write.

## Consolidated Batch 1 review sweep

The current review entry point and merge/release gates are in
[closeout](closeout.md). Machine-readable rollup: `acceptance-summary.json`.
Older per-group totals above are historical and must not be added together.

- **Units: 76/76 files, 604/604 TAP tests**, including two new hash/matrix and
  real review-server isolation tests. The latter verifies same-origin synthetic
  API responses, cookie-independent sessions, request-error/empty scenarios,
  disabled uploads, notification clock/link integrity and embed-compatible CSP.
  Command: `ACCEPTANCE_WORKERS=1 ACCEPTANCE_DIR=.cache/batch1-final-units node scripts/run-local-acceptance.mjs --group=unit`.
- **Database fixtures: 29/29 files**, serial local PGlite/fixture checks;
  `.cache/batch1-final-database/results.json`. These scripts do not consistently
  emit TAP summaries, so no aggregate SQL assertion count is claimed. No remote
  database connection or migration application.
- **Browser: 31/31 files pass in the latest per-file evidence, 478 TAP tests
  including wrappers**, not a single uninterrupted green sweep. The initial
  combined run was 28/31 / 474 TAP tests; three failed files were rerun together
  serially and passed **62/62**. The killed list process had not completed its
  final four cases, explaining the final aggregate's four additional tests.
  Original run: `.cache/batch1-browser/results.json`;
  rerun: `/tmp/batch1-serial-browser.log`.
- **Migrations: 91 files / 76 versions pass** `npm run check:migrations`.
- **Lint, build, bundle budget pass**. Lint includes app/functions TypeScript,
  design/target/native-select/type/hooks guardrails (196 hook-audited files).
  Build retains the existing ineffective-dynamic-import advisory. Plain-build
  first-load **141.6 KB JS / 200 KB**, **30.6 KB CSS / 40 KB**; not an env-build
  or deployed-client size certificate.
- **Review-host smoke: 42/42 selectable states** with cookies stripped from
  requests, no browser page errors and no attempted external requests. This
  exercises the live side-by-side workspace, not the complete action graph or
  pixel equivalence. `CHROMIUM_PATH=/path/to/chromium npm run review:check`;
  screenshots/results in ignored `.cache/batch1-review/`.
- `git diff --check` and preserved source hash/95-row, 9-column ledger checks pass.

### Failure/rerun provenance

1. The first full unit run was 74/75: a static Create guard still required the
   removed centered four-column card classes. It now guards the source two-up
   description layout while retaining hairline/tone/accessibility safeguards.
2. The parallel browser run timed out twice waiting for Campus Up next; the
   same suite passed isolated (16/16) and again in the final serial rerun.
3. A conversation-list process was killed after 15 passing cases. The full
   serial list rerun completed 20/20. The final-sweep file also had a Search click
   timeout and an obsolete `dialog New group` assertion; New group is a pushed
   region. The updated final sweep passed 26/26. No assertions were skipped.
4. Two initial SQL-fixture processes were SIGKILLed after successful assertion
   output. The serial rerun passed the complete 29-file group. Resource pressure
   was observed during overlapping Chromium/PGlite runs; no production code
   was changed to conceal those killed processes or Campus/Search timeouts.
5. Initial review-host iterations exposed an incorrect sample Fatima surname
   and an exact Notifications button lookup that raced its unread accessible
   label. Both harness lookups were fixed; source identities/accessibility
   behavior were not changed. The review corpus then received a common clock
   and valid, matching synthetic notification destinations; unit and browser
   smoke were rerun. Source/app typography/material/icon/capability differences
   remain visible rather than being patched out of screenshots.

There are still **42 Batch 1 states open/partial**, not accepted. Native camera,
push, actual realtime/multidevice, all roles/action/error/Back/re-entry/scroll
combinations and exact visual approval are not certified by this sweep.
`20261255_chat_safety_actions.sql` remains unapplied. No commit, push, merge,
deployment, migration application or production write.
