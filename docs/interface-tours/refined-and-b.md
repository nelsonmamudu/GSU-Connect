# Refined and Original B — completed capture and publication

**Final PDFs published and SHA-256 verified.** See the [download and validation report](refined-and-b-publication.md). The previously published
`GSU-Connect-prototype-interaction-atlas.pdf` covers Original A only. The current-app
PDF is not Refined or Original B. Do not infer three-simulation coverage from either.

## Final outcome

| Simulation | Actual screenshots | PDF pages | Attempted canonical edges | Pending jobs |
| --- | ---: | ---: | ---: | ---: |
| Refined | 6,340 | 3,303 | 5,805 / 5,805 | 0 |
| Original B | 6,216 | 3,143 | 5,440 / 5,440 | 0 |

All 62 archive files are unchanged. Both audits passed without missing images,
undocumented failed attempts or attempted edges lacking screenshot witnesses.
All PDF caption IDs and chapter page references passed checks; 16 representative
final pages were visually inspected. Seventeen equivalence/recovery/PDF-guard
tests passed. Original B records 124 further GPA input/course-count candidate
paths beyond ten actions; arbitrary permutations and unlimited additions are not
claimed. Blocked/unchanged outcomes remain in the books and coverage JSON.

[Publication workflow 48993719402](https://github.com/nelsonmamudu/GSU-Connect/actions/runs/48993719402)
succeeded. All seven remote asset sizes/digests were checked against local files.
The eight existing A/current-app assets are unchanged and `android-v1.0.13` remains
Latest. No production migration, manual deployment or prototype-source fix was performed.

The sections below retain the execution/recovery method and intermediate audit
history; their interim counts are not final deliverable counts.

## Preserved source

- Repository: `nelsonmamudu/Temp`, `apple-design-and-app-comparison.zip`.
- Archive Git blob: `c2a423db7ea3c22d24ec2da49abee76b9fd6f627`.
- Archive size: 2,373,510 bytes.
- Archive SHA-256: `56fae9ff43e32e2eee2631df7fc48f53d6890b275e71bc709dd9830084c6ea1e`.
- Extraction: ignored `qa-tour/simulation-source/`; all 62 archive files were compared
  byte-for-byte against the extracted copies, with no differences.
- Original B HTML SHA-256:
  `7de9e3731c7fff31f352eab049c78d4881fbb9d283c490e4f4772b2f1e7a838a`.
- Refined is the actual TSX implementation under `src/proto/`, not an iframe of A.

No prototype source corrections or production changes are part of this work.
`serve-three-simulation-tour.mjs` adds fail-closed, nonvisual observation hooks and
DOM layer attributes at serve time. Fresh-instance fixture hooks remount the original
phone component without implementing any missing UI behavior. Eight fresh-load
versus remount checks matched text, fields, routes, theme and dimensions after
dirty state was cleared. This test reset is not a claim that B’s user-facing
Restart control clears every state. The observation hooks expose existing React state/functions
for fixture setup and read actual DOM event props to discover controls. They do
not implement missing behavior. The dedicated `/refined` host omits the surrounding
Blueprint document pane, rendering the original Phone component, styles and scenario
switchboard at its natural 393 × 852 size. `/` still serves the full source app;
`/original-b` serves B's original standalone studio with observation attributes.

## Execution and evidence

`capture-simulation-tours.mjs refined` and `capture-simulation-tours.mjs b` have
separate manifests, screenshots, resumable queues and source registries. Source
fixtures prepare known destinations. The actual interactions after fixture entry
use browser clicks, field input, pointer holds/drags, double-click and context-click.
React handlers are discovered, **not called directly** by interaction traversal.

Starting fixture coverage includes:

- Refined's 41-entry built-in atlas, each source post/chat/notice/person/listing,
  account gates, staff-role tab fixtures and system chrome.
- B's four tabs, welcome/sign-in, campus/calls routes, every source chat/profile/
  listing, each moment, comments, notifications and four composer types.

The queue follows nested controls under the currently active layer. Forms get
valid, short-invalid and empty samples; disabled activation is not forced. Available
scroll regions and declared pointer/double-click/context-menu handlers generate
additional attempts. Source records retain separate contexts. Version-2 control equivalence retains route/record IDs, modal families, field
validity classes, target labels/occurrences and disabled states. Identical named
controls share a graph across background-tab origins, unrelated control-list
changes and role alone; generic unnamed controls also retain a local panel-text
discriminator. Numeric calendar-day labels remain distinct. Recipes stop after
ten actions to bound repeated mutations. The migration from the initial broader
context graph retains an explicit alias map with parent/witness screenshots and
flags paths that were **not individually executed**; these are equivalences, not
additional successful attempts. This is not every string, permutation, infinitely repeated addition or
factorial combination of user preferences. DOM scrolling and desktop pointer drags
are not certification of touch behavior on a physical device.

Every frame has a recipe, fixture identity and observed destination. Blocked clicks,
source errors and unavailable assets must remain visible in the report; they must
not be silently converted into successful capability checks. The runner is bounded
at 10,000 frames per simulation by default and retains the remaining queue if that
limit is reached. A nonzero remaining queue is unfinished work, not completion.

### Known source/environment limitations observed so far

- Original B requests remote Pexels photos and Google Fonts, which cannot be
  fetched in this sandbox. Captures retain actual broken-image/fallback-font
  browser output. No substitute artwork is inserted.
- In Refined, tapping Halima's or Zainab's Moment from Pulse triggers
  `Cannot read properties of undefined (reading 'bg')` and unmounts the app.
  These are recorded blocked source paths; the supplied source is not patched.
- In Chromium touch emulation, a message menu opens during a sustained touch
  but can dismiss on release. Separate while-held and release frames are retained;
  context-click is tested as a separate alternative, not called working native
  touch behavior.
- Refined's supplied post component exposes its context menu via hold/right-click
  rather than a post ellipsis button. Its person profile does have a More menu.
  B post cards have no declared hold/context-menu handler. The Original A Pulse
  ellipsis captures must not be substituted for either simulation.
- Refined's atlas entry **Message menu (long press)** constructs a static menu
  preview without item-selection callbacks. Its menu appearance does not prove
  working Reply/Copy/Star/Forward/Report actions. Actual message long presses are
  separate interaction paths.
- Prototype success toasts, camera, verification, calling, sharing and ride requests
  do not prove working backend or native services.
- Early pilot captures are retained separately as `simulation-pilot-*` and are
  not part of the current capture manifests. Interrupted harness attempts are
  distinguished from source limitations; a later successful retry is recorded.

## Resume and inspect

Requires the exact archive extraction, its `npm ci`, `playwright-core`, Chromium
and the local PDF Python environment used by the previous tours. Generated assets
stay in ignored `qa-tour/`; do not commit the extracted archive or screenshots.

```sh
# Long-lived host: binds 0.0.0.0:4190 and accepts the preview proxy host.
node scripts/serve-three-simulation-tour.mjs

# Independent long-running commands; automatically resume saved work.
LD_LIBRARY_PATH=/tmp/al2023/lib SIMULATION_WORKERS=2 \
  node scripts/capture-simulation-tours.mjs refined
LD_LIBRARY_PATH=/tmp/al2023/lib SIMULATION_WORKERS=2 \
  node scripts/capture-simulation-tours.mjs b

# Integrity/progress audit (does NOT imply completion).
node scripts/audit-simulation-tours.mjs
# Final acceptance must refuse remaining work or missing evidence.
node scripts/audit-simulation-tours.mjs --require-complete
```

Set `CHROMIUM_PATH`/`LD_LIBRARY_PATH` for another environment. Do not use `localhost`
in browser-facing app requests to a different service. The browser routes in this
harness accept only the local source host and explicitly block external requests.
No Supabase/Vercel connection or production credentials are needed.

## Remaining before publication

1. Finish the queues; review/retry harness failures and disclose source-blocked paths.
2. Review the completed environment/accessibility fixture passes and targeted
   sheet-dismiss, edge-back, touch-emulation and settled-form supplements. Retain
   any blocked paths, successful alternative paths and native-device limits.
3. Reconcile source families against captured states, including Pulse overflow and
   nested menus, forms and gesture outcomes. Audit both manifests and recipes.
4. Build two distinctly titled PDFs, validate every frame ID/image and table-of-
   contents destination, then visually inspect representative pages and exceptions.
5. Publish verified GitHub release assets and provide direct download links.
   The existing Original A and current-app releases must remain available.

The PDF builder refuses an unfinished simulation manifest by default. The original
eight-asset publication profile remains separate. A new seven-asset `refined-and-b`
profile and workflow are prepared, but no upload manifest is staged before final
PDF validation and visual review. It targets a separate documentation release and
checks uploaded GitHub SHA-256 digests as well as sizes.

## Automatic local book build

`node scripts/build-simulation-books.mjs` can run alongside the capture workers.
It waits for both queues and supplemental case sets to finish, verifies all 62
archive files again, then assembles and prints the two books sequentially and
checks their images, caption IDs and chapter destinations. It writes only ignored
`qa-tour/simulation-books-release/` output. It never commits, uploads or publishes; the separate publisher below handles that.
If a capture bound is reached with pending work, it refuses finalization.

Wide iPad screenshots use full-width, split panels in the PDF rather than shrinking
their text into phone-sized columns. Focus timer completion supplements use
Playwright virtual time to execute the original timer callbacks; they are labelled
accelerated-time outcomes, not 25 real elapsed minutes of study.

## Verified documentation publication

After the helper changes are committed, `node scripts/publish-simulation-books.mjs`
can wait alongside the capture/build jobs. It accepts only the seven expected
source-verified assets and requires passing capture and PDF validation. It guards
the fixed working branch, starting HEAD and clean working tree, then stages only
the generated publication notes and upload manifest. It never stages app code.

The publisher uploads temporary Git-blob chunks, commits/pushes those two small
documentation files on `arena/fd6f0482-gsu-connect`, and waits for the separate
documentation workflow. That workflow creates a documentation-only draft, verifies
all reconstructed files, uploads them and publishes only after all sizes and
GitHub SHA-256 digests match. The final API check preserves a non-documentation
Latest release and records the actual two download URLs.

The pipeline is gated; this run subsequently completed publication, as verified in the report linked above.
The final PDFs are structurally/image/ID/TOC checked; representative source images
and the phone/iPad print-layout smoke test were visually reviewed. There is no
claim of manual page-by-page inspection of the final books.

If HEAD or tracked/untracked working files change while captures run, publication
pauses rather than staging another person's work. A capture bound with pending
work, failed validation or missing screenshot witnesses also blocks final books.
Renderer pages are recycled after eight recipes to constrain memory; attempts
from a resource-pressure period are retried and superseded harness records are
retained, not described as independently verified source defects.

### Observation recovery checks

A later audit found stale observation IDs on retained background nodes and dead
reset hooks after a source crash. The runner now clears its own DOM IDs before
each inspection, deduplicates scroll containers, and falls back to a fresh
navigation if the original component can no longer remount. These are harness
repairs, not source fixes. All recorded failed edges are requeued after this
change; prior exceptional screenshots/history remain disclosed. Two regression
unit checks and runtime checks for both simulations passed (unique IDs on Pulse
and Notices, plus recovery from a deliberately dead reset hook).

Final continuation sessions use a 4.5-second browser actionability budget rather
than 1.5–1.8 seconds, and retry the recorded failed edges. This avoids describing
CPU-contention or moving message targets as independently established defects.
The report still distinguishes attempted/blocked screenshots from completed
activation; earlier failed frames are retained with their original status.

### Repeated added GPA rows

Original B's GPA source starts with five courses and permits unbounded additions.
Version 3 retains each of those five source-row control occurrences and the first
added row. Further copies of the same added-row handlers share control/validity
class equivalence (novel field validity classes remain distinct). This implements
the declared exclusion of endless repeated additions, without dropping any
source control or deleting any prior screenshot. It is not a claim that every
arbitrary course-count/input permutation was executed.

`scripts/migrate-simulation-added-row-equivalence.mjs` is a stopped-worker-only,
screenshot-parent-witnessed migration. It preserves prior keys and all 5,311
original B edge mappings, identifying individual attempts versus aliases.
The migration reduced that interim queue from 1,327 to 607 jobs; the audit found
no missing images, unresolved capture attempts or unwitnessed attempted edges.
Two additional regression tests preserve the five source occurrences, first
added row, new validity classes and unchanged non-B-GPA equivalence.

### Replay-generated record timestamps

Refined creates post IDs as `np` plus `Date.now()` and group IDs as `g` plus
`Date.now()`. A replay produces a new ID even when it repeats the identical UI
recipe. Version 4 normalizes only these timestamp-generated IDs into post/group
families, preserving all original fixture IDs, controls and event/validity
classes. It does not remove or relabel any actual screenshots as new execution.
The stopped-worker, parent-witnessed migration in
`scripts/migrate-simulation-generated-record-equivalence.mjs` reduced the interim
Refined queue from 1,318 to 210 jobs, preserving all 6,912 prior edge mappings and
finding no missing screenshot witnesses. The coverage JSON includes both this
map and the earlier maps. This prevents fresh replay timestamps from being
mistaken for thousands of genuinely different source scenarios.
