# Final cross-screen sweep

10 December 2026 · GSU Connect · Working branch `arena/fd6f0482-gsu-connect`

**A substantial remaining-actions pass, not an exhaustive parity certificate.** The five planned batches and this sweep now have a destination/evidence index for all 71 Original A captures. An index entry means relevant implementation and bounded evidence exist—not that every outgoing action, device, role and network permutation is complete. Market/Rides remain preview replacements; listing detail, ride request and selling remain launch-deferred. Anonymous comments and voice calling remain gated.

## Implementation changes in this sweep

### Navigation and accessible shell

- Notices retain their real originating route: Campus, Pulse, Search, Notifications or Settings. Returning from a notification's notice goes through its board/inbox back to the owning primary tab. Search → notice → Search preserves the search query; a fresh Search entry starts clean. The draft is UID-owned, not cross-account search history.
- Compact pushed headers expose the visible page title as a level-one heading. Large-title pages retain their existing heading rather than acquiring a duplicate.
- Settings destination rows and Back stacks are exercised at 320px, dark mode and 125% text, with reduced motion and with motion enabled. Both Saved messages and Bookmarks are checked, even though they share the Saved destination.
- Seven real shell Create entries are exercised through production components: named post, whisper, poll, new chat, new group, schedule event and file sharing. Each opens the appropriate destination, contains keyboard focus, cancels via Back and makes no write on cancellation. Existing focused suites cover other Create/role/gated paths; this is not every Create permutation.

### Notices, timetable and calendar integrity

- Confirmed notice and department-calendar deletion requires exactly one returned ID, not merely an error-free DELETE. A zero-row response is a visible refusal with retry, not a success claim. Confirmed removed IDs hide stale parent rows locally until refreshed.
- Immediate duplicate submissions/actions are serialized. Pending writes hold their sheet/confirmation surface; failures retain useful input and expose retry feedback.
- Account-owned component state and liveness guards discard old drafts, stale privileged controls and late success/error presentation after identity changes. Timetable compose intent cannot silently reopen under the next account.
- Department actions recheck role/ownership. Class-room lookup respects department and level instead of selecting an unrelated room. These client checks are not substitutes for RLS.
- A class mark means a device-local mark—not a scheduled push reminder. Storage refusal is reported before success is shown. Device calendar export remains the path to a real calendar reminder.
- Short 320×480 dark/XL, 852×393 landscape and 1280×852 desktop schedule/notice forms retain scrollable content and usable actions. The Campus/board/detail suite separately covers 393px, 320px dark/XL and 1280px.

### Share and disclosure honesty

- Connect-card sharing locks immediately. Pending Back does not create a second request; account change discards a late native-share result. The test substitutes the browser share API: it does **not** certify an OS share target.
- Whisper copy no longer promises that identity lookup requires a report. The implementation authorizes the founder or an account granted the moderation capability to perform a recorded serious-safety lookup. The copy now describes authorized moderators and the recorded safety purpose without inventing a report prerequisite. No authorization policy or feature gate was loosened.
- Narrow/XL screenshot review found the storage size splitting `0` and `B` across lines. The value now stays together while its descriptive label can wrap. Actual device storage remains measured rather than copying the prototype's invented 38.2 MB.

## Validation and qualifications

| Check | Result |
| --- | --- |
| Unit discovery run | **70/70 files, 580 TAP tests**, including wrappers |
| Updated disclosure/composer unit rerun | **20/20 TAP tests**, subset rerun after copy change |
| Isolated SQL/authorization fixture suites | **27/27 files** |
| Additional in-memory access harness | **100 synthetic actors, 10 categories, 600 checks** |
| Browser discovery sweep | **22/25 files initially passed**; three failing files investigated and rerun |
| Focused browser rerun | **42/42 TAP tests**, including wrappers; all three files passed |
| Latest final-screen repeat | **26/26 TAP tests**, including wrapper; includes additional narrow storage check and captures |
| Combined latest browser result by suite | **25/25 files, 380 TAP tests**, including wrappers; combines original passing files and corrected reruns, **not one all-green initial invocation** |
| TypeScript, design and hooks lint | Pass; hook-order guard scans **186 files** |
| Production build with synthetic public configuration | Pass; **175.9 KB first-load JS / 29.8 KB CSS** |
| Budgets | Below **192 KB internal JS alarm / 200 KB JS / 40 KB CSS** |
| Migration-name and whitespace checks | Pass; **90 files / 75 migration versions** |

**Initial failures, not hidden:** two Settings scenarios used outdated accessible-name selectors; the author-lookup test expected an obsolete global toast instead of the current inline retry alert. These tests now match the actual production UI. Campus's first two Up-next readiness checks timed out in the initial broad/resource-loaded run; the region is unconditional in the component and both checks passed on focused rerun without raising their timeout. The timing failure did not reproduce, so its root cause is **not established** and an intermittent startup/resource issue remains a test-environment caveat. Diagnostic screenshots are captured on any future repetition. The original result is retained in the machine-readable summary.

The database rerun closes each repeated PGlite engine after use. This prevents earlier resource accumulation; it is a fixture-lifecycle change, not a production database change. The runner now discovers the separate 100-actor harness too: a new database discovery invocation has **28 entries** (27 SQL suites plus that harness), rather than the 27-entry run and separate harness reported above.

See [machine-readable summary](acceptance-summary.json), [isolated database/unit results](isolated-suite-results.log), [focused rerun log](acceptance-rerun.log), [latest final-screen log](final-screen-tests.log), [updated unit log](updated-copy-unit-tests.log) and [build/lint/budget log](build-checks.log). Counts include parent wrappers and must not be interpreted as completed screens or independent end-user journeys. The existing non-blocking ineffective dynamic-import warning remains.

## Visual evidence

**49 viewport/state captures + 2 labelled context pairs = 51 JPEGs.** The adjacent JPEGs are generated from production-component or production-shell browser captures against isolated synthetic HTTP, not hand-redrawn screens. `evidence-manifest.csv` lists their dimensions and source. The 320px Settings captures use dark mode and 125% text; they are stress-layout evidence, not light-mode pixel-diff comparisons. Original A includes simulated device/status chrome and different fixture content. Comparisons must not conflate those differences with application layout.

- [Notice detail, narrow dark/XL](notice-detail-320-dark-xl.jpg) · [Landscape notice form](campus-notices-852.jpg)
- [Timetable, short narrow form](timetable-320.jpg) · [Confirmed-delete refusal](notice-delete-refusal.jpg)
- [Settings data/storage](settings-data-saver-storage-motion-false.jpg) · [Settings notifications](settings-notifications-motion-false.jpg)
- [Create → post](create-post.jpg) · [Create → whisper](create-whisper.jpg) · [Create → new group](create-new-group.jpg)
- [Search → notice → Search → Explore](search-notice-return.jpg)
- [Notice context pair](notice-context-comparison.jpg) · [Data/storage context pair](data-context-comparison.jpg)

[All 71 destination evidence pointers](destination-evidence.csv). Earlier direct prototype comparisons remain in [Batch 1](../batch1/), [Batch 2](../batch2/), [Batch 3](../batch3/), [Batch 4](../batch4/) and [Batch 5](../batch5/). This sweep supplements them; it does not recertify every earlier capture or erase intentional security/accessibility/product differences.

## Read-only live observations and release boundary

Read-only connected-service inspection during this sweep found the selected live project's 42 public tables had RLS enabled. Policy inspection confirmed the workspace/current-session profile gates were RESTRICTIVE, and elevated management was owner-only; an initial policy listing without the `permissive` column was insufficient to assess composition. This is **not** a comprehensive policy audit or proof of every role/resource combination. Project health was reported healthy; realtime metadata did not establish working multidevice delivery.

The inspected production deployment was READY/PROMOTED from `main` commit `48376143`, release 1.0.13 / code 14. **No deployment, merge, production-data write or live user creation was performed.** These branch changes are not automatically present in that deployment.

## Still not certified

- Physical iOS/Android keyboard geometry, safe areas and browser/PWA/native-shell transitions.
- Real camera/gallery/file permissions, capture/upload, OS sharing, haptics and accessibility-technology behavior.
- Push/email delivery and real reset/signup links; realtime reconnect and multiple-device conflicts.
- Live end-to-end role/RLS/storage/unmask-audit/broadcast/attendance behavior across real authorized test accounts.
- An exhaustive outgoing-control/error/offline matrix and pixel-level parity for every screen.

UI liveness guards cannot cancel a request already accepted by the server. Synthetic access tests are not a production penetration test. Faculty remains the real existing group/composer, class check-in remains device/session-only, and launch-gated product areas remain gated. These are explicit boundaries, not silently substituted demo completions.

### Reproduction

```sh
# No live credentials needed. Set the installed Chromium executable and its
# library path only if the local runtime requires them.
CHROMIUM_PATH=/path/to/chromium npm run test:sweep -- --group=unit
CHROMIUM_PATH=/path/to/chromium npm run test:sweep -- --group=database
CHROMIUM_PATH=/path/to/chromium npm run test:sweep -- --group=browser
CHROMIUM_PATH=/path/to/chromium CAPTURE_SWEEP_DIR=qa-tour/reference/final-sweep npm run test:final-sweep
```

`ACCEPTANCE_DIR` chooses a fresh result directory; `ACCEPTANCE_WORKERS=1` serializes the runner. Browser processes are capped at two workers and SQL-only runs default to one. The runner strips inherited service/secret credential variables before starting isolated suites. Build validation uses synthetic public Supabase configuration, not production credentials. CI includes the new final-sweep suite.
