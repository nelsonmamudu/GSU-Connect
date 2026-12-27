# Chapter 04 handover — read this first

Written at the end of the pass that finished row 81. Everything below was true at
commit **`be5fe176`** on branch **`arena/60864f85-gsu-connect`**.

---

## 0. The one-paragraph version

Chapter 04 of the design-vs-app atlas is rows 69–113. Rows 1–73 of the whole atlas
were signed off earlier. In Chapter 04, rows **69–80, 90, 91, 96, 74, 77 and 81 are
built, shot and curated**; row **97 is half-built** (owner delete only); rows **82,
83, 84, 75, 85, 86, 87, 88, 89, 92, 93, 94, 95 are not built**; row **68 is parked
and must not be touched**. Five migrations exist for the schema-dependent rows and
are **not applied anywhere**. The PDF is 294 pages and is updated in place in the
repo and on Drive.

---

## 1. Repository and branch

| | |
|---|---|
| Repo | `/home/user/GSU-Connect` (`nelsonmamudu/GSU-Connect`) |
| Branch | `arena/60864f85-gsu-connect` (do not rename, do not create others) |
| Head | `be5fe176` — "Row 81 finished: a self-harm report opens help before it asks for a report" |
| Base of branch | `fe937763c0586367807362ef202daac485fb45a1` |
| Working tree | clean at time of writing |
| Recent commits | `be5fe176` (81) → `899e867f` (74, 77) → `f3c97a82` (notes) → `a1292e4e` → `f02feefe` → `2d0951a4` |

All work happens on this branch. One commit per pass, then stop. No merges.

---

## 2. What is finished, what is not

### Finished and curated (six-panel sheet exists, note matches the sheet)
| Row | Screen | Note lives in `build.py` as |
|---|---|---|
| 69 | Home · For You | `home-foryou` |
| 70 | Home · anonymous card | `home-foryou-anon` |
| 71 | Home · Connections | `home-following` |
| 72 | Home · Campus | `home-campus` |
| 73 | Home · loading skeleton | `home-loading` |
| 74 | Pull to refresh — inline row under the tabs | `home-refresh` |
| 76 | Reactions | `home-reactions` |
| 77 | Double-tap like burst, mid-flight | `home-like-burst` |
| 78 | Post menu, with Mute | `post-menu` |
| 79 | Share sheet | `share-sheet` |
| 80 | Report reasons | `report-reasons` |
| 81 | Self-harm → "Get help now" card | `report-selfharm` |
| 90 | Poll before a vote | `poll-before` |
| 91 | Poll after voting | `poll-final` |
| 96 | Connections empty | `home-empty-following` |
| 102 / 109 / 113 | hidden post, end of feed, post detail | (Chapter 04 block) |

### Half-built
- **97 · own-post menu.** The owner branch is open: a student can delete their own
  post (`isAdmin || myPostIds.has(menuPost.id)` in `ConfessionsView.tsx`). The
  design's other rows — **Edit, Pin or Archive, Turn off comments** — are not
  built, and there is **no capture** of an owner menu. Delete needs an own post to
  open from; `mySubmissions` is the only source of ownership and
  `CampusConfession` deliberately carries **no author uid**, so an approved post
  by the signed-in student is not detectable as "mine".
- **98 · delete confirm** — exists for moderators; unreachable for students until
  97 is finished. Next pass after 97.

### Not built (each needs the work, and each row's note currently says so honestly)
82 report submitted · 83 block confirm + blocked list + feed filter · 84 offline
strip · 75 new-posts pill · 85 poll showing results while open · 86 multi-photo ·
87 video · 88 voice + text · 89 card family · 92 reshare sheet · 93 quote post ·
94 reshared post · 95 sponsored (behind a launch switch: build it, capture with the
switch on in a dev run, and name the switch in the row).

### Parked
- **Row 68** (permission-denied set) — do not touch.

---

## 3. Environment

Three servers must be up. None of them survive a session boundary; start all three.

```bash
# 1. Mock Supabase  → http://127.0.0.1:54321
node qa-harness/mock-supabase.mjs
#   POST /__reset        resets fixtures
#   POST /__persona      body {"id":"student"} or {"id":"lecturer"}
#   If it fails with EADDRINUSE, a previous instance is still alive — kill that
#   PID, do not start a second one.

# 2. The app        → http://127.0.0.1:3020
npm run dev -- --port 3020 --host 0.0.0.0

# 3. Design renderer → http://127.0.0.1:3111   (needed to render design panels)
cd comparison/tools/signup/renderer && npx vite --port 3111 --host 0.0.0.0
```

Chromium for the capture scripts:

```bash
export LD_LIBRARY_PATH=/tmp/al2023/lib       # without this the browser exits 127
# binary: /tmp/chromium ; driver: node_modules/playwright-core
```

**`/tmp` is not reliable across sessions.** Before capturing, check that
`/tmp/chromium` and `/tmp/al2023/lib` exist. If they are gone, re-provision a
Chromium build and update `comparison/tools/signup/chromium.mjs` `launchOptions()`
rather than editing each script. `comparison/tools/check_pdf_chars.py` used to live
only in `/tmp/v3` — it is now in the repo, use that copy.

---

## 4. The commands

```bash
# Capture app frames (375 + 320, light + dark, 4 files per row)
node comparison/tools/feed/batch-feed.mjs 74 77 81      # by row number
node comparison/tools/feed/batch-feed.mjs all

# Render design panels from the atlas renderer
DESIGN_OUT=comparison/design-vs-app/home/design \
  node comparison/tools/signup/design2.mjs home-refresh report-selfharm
DESIGN_DARK=1 DESIGN_OUT=comparison/design-vs-app/home/design \
  node comparison/tools/signup/design2.mjs home-refresh report-selfharm
#   The id is the atlas id (home-refresh, home-like-burst, report-selfharm,
#   report-reasons, post-menu …), NOT "74-…" or "77-…". A wrong id renders a
#   blank white panel without failing — always eyeball the design panel.

# Six-panel sheet: design, design dark, 375, 375 dark, 320, 320 dark
python3 comparison/tools/signup/sheet.py \
  <design.png> <design-dark.png> <375.png> <375-dark.png> <320.png> <320-dark.png> <out.png>
#   Call it by path from the repo root. Calling it while cwd is
#   comparison/design-vs-app fails with FileNotFoundError.

# PDF: notes → html → pdf → check → copy in place
cd comparison/design-vs-app
python3 build.py /tmp/ck/x.html
node build.mjs /tmp/ck/x.html /tmp/ck/x.pdf
python3 /home/user/GSU-Connect/comparison/tools/check_pdf_chars.py /tmp/ck/x.pdf
cp /tmp/ck/x.pdf design-vs-app.pdf
```

Gates, every pass:

```bash
npm run lint && npx tsc --noEmit && npm run build && npm run check:budget
CHROMIUM_PATH=/tmp/chromium LD_LIBRARY_PATH=/tmp/al2023/lib \
  node scripts/check-batch1-review.mjs        # must stay 42/42 PASS
```

`check:budget` today: **JS 162.5 KB** of 200.0 (alarm 192.0), **CSS 42.0 KB** of a
42.0 cap. The stylesheet is **at** its cap: any new CSS must reuse existing tokens,
or a few bytes of arbitrary-value utilities will push it over. Do not edit the cap.

---

## 5. Drive

The PDF is **updated in place**; never create a new Drive file.

| | |
|---|---|
| File id | `1tNLYaHYkSHFxLvPcO7hKIrdsvcX4KCJS` |
| Name | `design-vs-app.pdf` |
| Version at handover | **194** |
| Size | 53,005,706 bytes |
| md5 | `5048ba0fc6cd8e738aaccc832ac92b40` |
| Pages | 294 |

Upload with the Drive `update_file` tool: `upload_type: resumable`,
`content_mime_type: application/pdf`, `file_path` pointing at the repo copy.
The repo copy and the Drive copy must have the same md5 — check after upload.

---

## 6. Where the code is

| Path | What it is |
|---|---|
| `src/components/shell/MainShell.tsx` | the stage, the pull gesture (`usePullToRefresh`), and the `<LazyPulseView refreshIndicator={…}>` mount point |
| `src/components/shell/PulseView.tsx` | Home's three tabs, moment strip, Today card; renders `refreshIndicator` **under the tab row** (design p.74) |
| `src/components/ui/PullToRefreshIndicator.tsx` | the inline pull row: green GSU mark + state copy, no pill |
| `src/components/ConfessionsView.tsx` | the feed, post cards, menus, report sheet, self-harm help card (~3300 lines) |
| `src/components/feed/DoubleTapHeart.tsx` | the heart and its seven WAAPI particles |
| `src/lib/useDoubleTap.ts` | 320 ms tap pairing, `onDoubleTap` **and** `onSingleTap` |
| `src/lib/postMute.ts` | device-level mute store (`gsu:muted-authors`) |
| `src/lib/constants.ts` | `SUPPORT_EMAIL`, `CAMPUS_COUNSELLING_LINE` (deliberately empty) |
| `comparison/tools/feed/batch-feed.mjs` | per-row capture driver + `ROWS` map + step functions |
| `comparison/design-vs-app/build.py` | **the notes** (CURATED lists) and the HTML build |
| `comparison/design-vs-app/home/app/*.png` | app captures + sheets |
| `comparison/design-vs-app/home/design/*.png` | rendered design panels |
| `supabase/migrations/2026134*.sql` | the five Chapter 04 migrations |
| `qa-harness/mock-supabase.mjs` | fixtures the captures read (see §8) |

---

## 7. The notes file will bite you (read this twice)

`comparison/design-vs-app/build.py` holds `CURATED` as a **list of tuples that is
appended to six times**, then collapsed with:

```python
CUR = {d: (a, v, n) for d, a, v, n in CURATED}      # last one wins
```

Two consequences, both of which have already burned this work twice:

1. **Two entries for one key = the later one prints**, which is usually the stale
   one. `home-refresh`, `home-like-burst`, `post-menu`, `post-own-menu` and
   `report-selfharm` all had duplicates. The fix each time was to delete **every**
   entry for the key and append one at the end, immediately before `CUR = {…}`.
2. **Never trust that an edit took.** After every rebuild, read the note back out
   of the PDF and confirm the new wording is really on the page:

```python
import pymupdf
d = pymupdf.open('/tmp/ck/x.pdf')
for i, p in enumerate(d):
    t = p.get_text().replace('\n', ' ')
    if 'Built to design p.81' in t:
        print(i + 1, t[:240]); break
```

Page numbers move as sheets are added, so **search by text, then report the page**.

Rules for the note text: describe what the build does, name every difference from
the design, and say **why** a difference stays (a design that contradicts a rule
the app must hold — one real state at a time). Never claim a frame that does not
exist. If a row is not built, the note says so in plain words.

---

## 8. Fixtures (the mock)

`qa-harness/mock-supabase.mjs` seeds, among others:

- `p1` — approved post by Ibrahim Sani **with a photo** (`/post-photo-campus.jpg`).
  This is the only double-tap surface in the feed.
- `p2` — poll post (3 options, ends in 2 days).
- `p3` — approved post authored by `u-me` (Amina Bello Musa). **Approved, so it is
  not in `mySubmissions`** — which is why the owner menu (row 97) cannot be
  captured from it.
- `w1`, `w2` — anonymous whispers.
- `u-me` is the signed-in student (`founder` role in the mock profile factory,
  department Environmental Management).

To capture row 97 you will need an own post that the app recognises as yours:
either add a fixture that lands in `mySubmissions`, or give the posts an author id
the client can compare, or post through the composer (the composer flow in
`batch-feed.mjs`'s `own-menu` step currently fails — the textbox locator times out;
fix it before relying on it).

---

## 9. Traps that already cost time

- **`reducedMotion: 'reduce'` is set on every capture context** so shots are stable.
  The burst (row 77) therefore renders **no particles** unless the step calls
  `page.emulateMedia({ reducedMotion: 'no-preference' })` first. Row 77's step does.
- **The photo surface needs `onSingleTap`, not `onClick`.** A photo that opens the
  viewer on click eats the first tap of a double tap. `useDoubleTap` now defers a
  lone tap by 320 ms; do not reintroduce an `onClick` on the photo div.
- **Never target an image by `main img`** — the Create control and the moment strip
  are images too, and one of them opens the camera. Use
  `[data-double-tap-target]`, then verify with `document.elementFromPoint`.
- **A first tap on a scrolling surface only stops the scroll.** Capture steps tap
  twice per attempt and retry, rather than assuming a single pair lands.
- **`npm run lint | grep -c error` returns exit 1 when the count is 0**, which kills
  an `&&` chain and silently skips the commit. Split the chain or use `|| true`.
- Scripts placed in `/tmp` cannot `import 'playwright-core'` — put throwaway scripts
  inside the repo (e.g. `comparison/tools/`) or run them with an absolute import
  path.
- `printToPDF: Printing failed` means RAM, not a layout bug; retry the build.
- `@page { margin: 0 }` overrides printToPDF's margins; the builder handles it.
- `FONTCONFIG_PATH` set in the shell widens type by ~7% and breaks the fit.
- Design ids are atlas ids. A wrong id produces a **blank white design panel**
  without an error — check the panel before building a sheet.

---

## 10. Migrations — written, not applied

All five live in `supabase/migrations`, numbered above `20261341`, and are **not
applied to production or staging**. Apply to staging first.

| File | What it adds | Force |
|---|---|---|
| `20261342_blocked_students.sql` | `blocked_students(blocker_id, blocked_id)` — select/insert/delete for the blocker only; the blocked student has no access | row 83 |
| `20261343_post_flags.sql` | `pinned_at`, `archived_at`, `comments_locked`; own-row policy **plus** `confessions_owner_column_guard()` trigger | row 97 |
| `20261344_confession_parent.sql` | `parent_confession_id` self-FK | rows 93, 94 |
| `20261345_confession_media.sql` | `confession_media` (image/video/audio, position, duration, transcript) | rows 86, 87, 88 |
| `20261346_poll_results_rule.sql` | `poll_results_rule` in (`after_vote`, `always`, `after_close`), default `after_vote` | rows 85, 90, 91 |

**The 20261343 lesson, do not undo it:** an RLS policy chooses **rows**, never
**columns**. A plain own-row update policy lets a pending post approve itself by
writing `status = 'approved'`. The trigger strips the four allowed columns out of
OLD and NEW, compares the remainder, allows `status → 'deleted'` for the owner, and
raises `42501` otherwise. Moderators (`founder`, `faculty_admin`, `dept_admin` from
`profiles.role`) bypass it. **Verify those role strings against production
`profiles.role` before applying** — they are copied from `src/types.ts`'s
`USER_ROLES`, not read from the live database.

`20261346` rides on the same trigger: an author may set `poll_results_rule`, never
the tally path.

---

## 11. The rules of the house (standing instructions)

- A row is finished only when: **the screen exists in the app, works on real data,
  is captured fresh at 375 and 320 in light and dark, has a six-panel sheet, and its
  note is curated into the PDF.** "Not built" or "partly" is not finished.
- **Real data, real states.** No fake DOM, no seeded flags to make a frame look
  right, one state at a time.
- Features that are off at launch are still **built in full**, captured with the
  switch on in a dev run, and the switch is **named in the row**.
- **Own icons and own copy.** Unslopping the design's marketing prose is expected.
- Differences survive only where the design contradicts a rule the app must hold —
  and the note says why.
- **No budget edits.** No new Drive file. Row 68 untouched. One commit per pass.
- Final reply must state: what landed, what did not and why, PDF size + md5 + version,
  the pages whose text was read back, and what could not be verified.

---

## 12. Suggested order for the next pass

1. **97** — an own post in the mock (photo included), then Edit / Pin / Archive /
   Turn off comments in the post menu, then capture 375/320 × light/dark and build
   the sheet. Then **98**'s confirm becomes reachable.
2. **83** — block confirm, blocked list, feed filter (migration 20261342).
3. **82**, **84**, **75** — no schema needed; all three are small.
4. **85** (poll results while open — migration 20261346), then **92/93/94**
   (20261344), then **86/87/88** (20261345), then **89**, **95** (launch switch).
5. Re-run the five gates, rebuild the PDF, read the notes back, upload in place,
   one commit.
