# Batch 1 continuation — Search, Explore and Filters

**Status: partial implementation and comparison evidence, not parity acceptance.**
No production writes, migrations applied, deployment, commit, push or merge.
The earlier chat-safety migration remains unapplied.

## Changes made

- Search uses the literal source placeholder **“People, notices, posts, courses”**,
  a 44px web header and 42px field. Results use the source's 13px uppercase
  section labels, 17px regular titles, 34px people/post avatars, compact role
  chips, first-50-character post text, and inset result separators. These
  typography/spacing rules are scoped to Search, not all settings lists.
- Search now calls the existing approved-name directory RPC after 280ms for
  queries of at least two characters. Current-query results merge with loaded
  people. Stale responses, clearing, unmounting and account changes cannot
  replace the current screen's results. Explicit loading and retry states do
  not masquerade as “no results”. Self and non-approved loaded people are
  excluded. Existing named-post audience, approval and expiry guards remain.
- The actual `search_people` contract has only `id`, `full_name`, `department`,
  `level`, `role`, `photo_url`; **not** `status`, courses or faculty. The SQL
  restricts results to approved non-self profiles. Its dedicated mapper now
  respects that predicate instead of inheriting the generic account mapper's
  missing-status = pending default. Minimal rows are not inserted in the full
  profile cache or allowed to overwrite richer loaded directory records.
  No server function, access grant or approval gate was changed.
- Removed the arbitrary six-person/five-content UI caps. All matching loaded
  records are now shown; the existing backend RPC still returns at most 20
  approved **name** matches. Other fields and content are not a server-wide
  search. The bottom-of-results disclosure states this boundary.
- Library results open **the selected resource** using the existing real file
  preview, instead of opening a generic Library root. Missing file data exposes
  an error and an Open Library recovery action. Inline-preview failures retain
  Download/Close; Escape/native Back close the preview without dismissing Search
  or losing its query. This uses the resource URL, not private chat signing.
- Recent history remains genuine, normalized, account-keyed, clearable and
  reset at sign-out/account changes. Removed the earlier **Try searching** and
  **Campus highlights** substitutes: they are not source sections. A clean
  account now says “No recent searches”. “Trending on campus” explicitly says
  **“Trending searches aren’t available in this release.”** No sample trends or
  sample account history were installed as real campus activity.
- Explore's Lecturers tab now means the literal lecturer role, not all staff
  and administrators. Filters use **All / Students / Lecturers / Class reps /
  Admins**; Admins groups founder, faculty_admin and dept_admin for display
  only. It does not change authorization. Faculty chips wrap. Headings,
  ordinary-weight chips and equal-width **Reset / Show results** footer buttons
  follow the source more closely. The old invented result count is removed;
  the loaded-directory disclosure is retained below the choices. Buddy names
  are 15px as in the source. Directory alphabetical order and real course-based
  buddy ranking are retained; source's curated sample order is not hardcoded.

## Reproducible evidence

```sh
LD_LIBRARY_PATH=/tmp/al2023/lib CHROMIUM_PATH=/tmp/chromium \
  node scripts/capture-prototype-discovery.mjs
```

Use a local Chromium path appropriate to the environment. The output directory
can be overridden with `PARITY_DISCOVERY_DIR`.

- `tests/reference/original-a.html` remains unchanged, SHA-256
  `03a58961543c27fcfb1b8044e31e247a6d47832914ba1462f3adb439790e0f5d`.
- `tests/prototype-discovery-fixture.mjs` translates source people, notices,
  posts and library titles into local synthetic application records. Shared
  HTTP fixtures now mirror the real minimal name-search RPC contract.
- `qa-tour/reference/parity-discovery/capture.json` and **36 PNGs / 18 pairs**:
  nine destinations × light/dark × actual signed-in app/reference. Destinations:
  Explore, Lecturers, Filters, Students-selected Filters, empty Search, CSC
  results, Search profile, no results, genuine synthetic recent search.
- The production shell and components are used, not a screenshot-only clone.
  Only the reference's simulated OS chrome/frame is removed; no production
  CSS is patched for a capture. External requests are blocked; no live data is
  used. Screenshot files stay in the repository's ignored QA-output directory.
- Captures wait for the source's real 370–430ms push/pop transitions. An earlier
  run failed on the hidden outgoing Search input after pop; waiting for the
  transition fixed the harness instead of force-clicking or changing the app.

### Actual visual inspection, not a pixel-parity claim

Reviewed Search CSC light, Explore light, Filters light and empty Search dark
reference/app pairs. This exposed medium/small Search titles and accumulated
vertical spacing errors. Scoped typography/normal line-height corrections now
put the **sampled CSC result row bounds** at the same y/height in this viewport:
People `(89,60)` and `(149,60)`, Notice `(254,100)`, Post `(399,80)`, Library
`(524,60)`. Layout measurements are saved in the capture manifest. This is a
narrow geometry observation on synthetic matched text, **not** an all-screen,
all-content or all-pixel match.

Visible and behavioral differences still open:

1. **Empty Search/trending:** prototype has six fictional rankings and seeded
   recent terms; app has genuine recents and an explicit unavailable state.
   No live analytics endpoint exists. This is an unresolved product/data gap,
   not an accepted redesign or a reason to fabricate popularity.
2. **Header/materials:** Search's reference small title overlaps its short
   search field; production has a full-width field and clear control. Glass,
   wash visibility, neutral ink, avatar gradients, icon shapes and reference
   verification marks remain different. No fake identity verification added.
3. **Metadata:** actual notice audience labels/timestamps and Library metadata
   differ. Synthetic resources are explicitly text bytes, not pretend 2.4MB
   PDFs. Do not copy the source's file sizes or formats onto unrelated files.
4. **Filters:** actual faculties derive from loaded profiles; the synthetic
   corpus has Science rather than the source's five static faculties. Supported
   500L/600L options, explicit loaded scope, sheet padding/material and accessible
   >=44px chips (source ~34px) make the actual sheet taller. These are exposed
   conflicts/deltas, not full visual acceptance.
5. **Explore:** source buddy order, shared-course labels, online counters and
   presence are curated; app uses course intersection and actual presence. Rail
   spacing, directory placement and control geometry still differ. Full mixed
   data/large text/device closure is not established by one paired viewport.
6. **Search reach/sorting:** remote RPC searches names only, with limit 20;
   course/department/faculty and content matches are loaded scope. Global
   server-side content search/pagination is not implemented in this change.
7. **Handoffs:** file preview is functional where the source only toasts
   “Opening preview…”. Profile details, browser/native downloads, offline file
   cache, realtime/multidevice and complete navigation-state matrices still
   require their own closure. No source toast is treated as a successful real
   download or fake analytics event.
8. **Launch scope:** Market/Rides remain truthful coming-soon surfaces and do
   not query their deferred tables. The source's full flows remain open; this
   continuation does not enable them or call them matched.

## Validation record

- Six-file sequential browser regression invocation: **142 TAP PASS** in
  `/tmp/discovery-regression.log`: Explore/discovery, chat composition, chats
  list, core prototype checks, final sweep, people/accounts. This preceded
  removal of the Search substitute sections and final spacing/cap refinements.
  Its Explore total overlaps later reruns; do not add them as unique tests.
- Final affected Explore/Search rerun and final isolated unit/lint/build results
  are recorded in `validation.md`. Those supersede earlier affected runs.
- Database checks are historical from the chat-safety pass; no database SQL was
  changed or applied in this continuation. No full browser acceptance run,
  native release, offline matrix or production security certification is claimed.

**Batch 1 stays open.** The ledger's Search/Explore/Filters rows remain partial,
with the discrepancies above carried forward for direct closure.
