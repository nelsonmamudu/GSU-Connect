# HANDOFF — the design-vs-app Book, state at `e424a31` (2026-12-29)

Written for a session with **zero prior context**. It states what is finished and accepted, what is
logged as an exception, what is deferred and where each deferral is recorded, the house rules, and
what to do next. Everything below is either copied from a file in this repo (path + section given)
or was measured this session; the three things that could not be verified are named in §7.

```
repo      : nelsonmamudu/GSU-Connect
lineage   : arena/4b90f860-gsu-connect   (root visible at 24a164db, cut from arena/60864f85-gsu-connect)
head      : e424a31ed638e9fb58e62500186947f6cf8eee87  (pushed; working tree clean)
this file : cut on arena/ch05-posts from e424a31, NOT from main — see §6, main cannot take this
            lineage yet (31 conflicts + a typecheck that fails on files main does not have)
deck      : Drive id 1tNLYaHYkSHFxLvPcO7hKIrdsvcX4KCJS, version 234, 313 pages,
            75,343,610 bytes, md5 b0ec231ca3dced4f39cd1084abf5e996
```

---

## 1. What is done and accepted

Rows are the **Book's own numbering** (atlas page `p`, 667 screens, 22 chapters — `docs/door-book/door-book.json`,
`.meta.stats`). The Book has a known numbering mismatch (`stats.numberingMismatch: 662`), so always
resolve a row through `docs/door-book/door-book.json` by `p` **and** its atlas `id`.

| chapter | rows | state |
|---|---|---|
| 01 Launch & Welcome | 1–5 | built, shot, curated, accepted |
| 02 Sign in & Sign up | 6–56 | built, shot, curated, accepted (`comparison/design-vs-app/auth/`, `signup/`) |
| 03 Fill My Feed & Permissions | 57–68 | built, geometry re-measured, accepted — **row 68 is parked, do not touch** |
| 04 Home (+ the post menu) | 69–113 | **rows 69–73 accepted**; 74–113 built and captured in earlier rounds, chapter 04's remaining rows are the not-built list in §3 |

Rows **1–73, except row 68 (parked)**, are signed off.

Accepted commits on this lineage (newest first):

| commit | what it carries |
|---|---|
| `e424a31` | README-only sign-off record: rail stays 58 px / 74 pitch with one turning gold→green ring, per-story hue deferred to chapter 08, row 57's 15.5 px shorter card approved |
| `1168a3e` | pass 9b — row 57 six-row scrolling card, Connections joins on `named_author_id`, ring measurements + two README corrections |
| `467b9d2` | pass 10 record — clock freeze, chapter 04 motion wiring plate-neutrally, chapter 03 geometry rows 55–65 |
| `2535e23` | chapter 03 geometry on rows 57, 58, 59 |
| `c787bc8` | chapter 04 motion pack wired into the five Home screens |
| `53558c3` | Home fixture clock frozen so rows 69–73 stop drifting |
| `11422ff6`, `18fd2af5`, `e654c19f` | chapter 03 motion pack + the measured residuals + motion pack rev 1.2 |
| `fa8e5ac3`, `c190c49c`, `73949c48`, `f6b95192`, `082e2de3` | chapter 02 rounds 38–39 (rows 35–42 re-cut, book v231) |
| `9c1d981a`, `b5d471b2` | launch/chapter-01 locked decisions (Igwee, 2026-12-29) |

Per-chapter evidence lives in `comparison/design-vs-app/{launch,auth,signup,setup,home}/README.md`
and `comparison/design-vs-app/recapture-2026-12-28.md`. The prior deep handover — environment, traps,
fixtures, migration status — is **`docs/chapter04-handover.md`**; read it before touching capture code.

---

## 2. Logged exceptions and departures (all approved; do not "fix" them)

| exception | where it is recorded |
|---|---|
| **`onb-2` keeps the clean stacked cards.** The Book's overlapping layout is rejected for that screen; the exception is final. | `comparison/design-vs-app/launch/README.md:279` (Locked decisions, Igwee 2026-12-29); also `recapture-2026-12-28.md:108` |
| **Cap logo stays** on splash / welcome hero / Get started hero / login-lookup header (`BrandCap`), not the design's rings. | `comparison/design-vs-app/launch/README.md:281` |
| **Row 57's card ends 15.5 px shorter than the frame** — six *complete* rows instead of the frame's 5.8 cut ones. Approved as a logged exception. | `comparison/design-vs-app/home/README.md`, "Round 35 → Row 57" |
| **Poll count 600 ms** — the pack's pattern, not the chapter's 480 ms ceiling. | `comparison/design-vs-app/home/README.md:122` |
| **6 s ring loop is ambient**, outside the gesture ceiling; capped at three unseen rings. | `comparison/design-vs-app/home/README.md:101`; measured in Round 35 ("The rings") |
| **The `Top ⌄` sort chip on row 69 is kept** although no design Home row draws it (P#110 `feed-order`). | `comparison/design-vs-app/home/README.md:174` |
| **Rail stays 58 px on a 74 pitch with one turning gold→green ring** (the frame draws 68 px on 82 with a hue per story). The **per-story hue is deferred to the chapter 08 pass**. | `comparison/design-vs-app/home/README.md`, "Round 35 → The rings" |
| **Secondary ink `--ink-2` (#5F6367) where the page prints #86868B** — chapter 02's accepted colour departure. | `comparison/design-vs-app/auth/README.md`, `signup/README.md` row notes |
| **The alert-box chase was rejected by evidence**: rows 62–65 stay 288 × 199.5. The frame is a 390 px canvas; absolute ink width is not a defect signal. Do not re-justify `width: 290` / `paddingTop: 28`. | `comparison/design-vs-app/home/README.md:154` (departure 1) |

---

## 3. Deferred items, and where each one is written down

| deferred | where it is recorded |
|---|---|
| **Relative times** — the design's `38m` / `9m` / `2m ago` are not producible from `formatShortTime`. A formatter change, not a capture change; needs approval. | `comparison/design-vs-app/home/README.md:171` (departure 4); `src/types.ts:1182` |
| **Rows 55/56 and the `68-refused-*` frames were never captured** — they are staff-email doors not in `batch-setup.mjs`'s row table, and row 68's refusals have no `setup=` door either. Their sheets are as committed. | `comparison/design-vs-app/home/README.md`, "Not re-captured, and why" |
| **Chapter 04 motion is wired but unused**: `pull` (74), `viewer-morph` (83–88), `reactions`/`sheet` (76/78), `spark-like` (75); `.hm-m-tick-*` has no live in-place count; the radar's `gx-pulse-dot` loop is kept. | `src/lib/homeMotion.ts` (numbered NOT-WIRED list at the end of `HM_MOTION_CSS`); `comparison/design-vs-app/home/README.md`, "Not wired, and why" |
| **Chapter 04 rows not built**: post body types 86/87/88 (20261345), quote 93/94 (20261344), report follow-through 81/82/83, departments 104–106, hashtags 103, ranking / new-posts / exam / offline 74–77, 108, 110, sponsored card 95 (launch switch off). | `docs/chapter04-handover.md` §2 ("Not built"), and each row's note in `comparison/design-vs-app/build.py` |
| **Font re-capture leftovers: 99 rows in chapters 07–25 plus the 15 check-in rows** still carry pre-fix panels (phone-7way walkthrough shots). | `comparison/design-vs-app/recapture-2026-12-28.md:87` and `:38`; `launch/README.md:265` |
| **The complex RLS policy work is parked until before a second school.** The owner's count for it is **118 policies**; that number is *not* written in this repo — nearest repo figures: `docs/schema-gap.md` (127 live policies, 31 in repo, 77 missing) and `docs/phase1-staging-plan.md:23` (110 / 110). Re-count from the project before quoting a figure. | `docs/schema-gap.md`, `docs/phase1-staging-plan.md`, `docs/capability-grants-rollout.md` |
| **Migrations behind chapter 04 rows are written but applied to nothing** (20261342–20261347 among them); the live project's `confessions` lacks the 20261343 columns and `blocked_students` does not exist there. Rows are verified against `qa-harness/mock-supabase.mjs` and a PGlite replay. | `docs/chapter04-handover.md` §10 |
| **Connections are one-sided** — stored on this phone in `gsu:feed-setup`; no follow graph in the schema. | `comparison/design-vs-app/build.py` row 59 note; `src/lib/feedSetup.ts` |

---

## 4. House rules (standing instructions)

**Frame coordinates.** The atlas frame is a 410 × 864 box: the design's 390 × 844 screen with a 10 px
bezel, so **the screen's origin inside the frame is (10, 10)** — recorded in
`comparison/design-vs-app/signup/README.md:33` and `docs/door-book/05-design-fixes.md:22` (D-016:
canonical frame = 390 × 844 CSS px; proof captures the inner screen, plus 375 and 320 stress widths
and the dark twin of each). An **x reading against the frame is not a defect**: a centred element sits
~7 px left in a 375 plate vs a 390 frame (`home/README.md`, "Chapter 03 geometry"). Compare **boxes**.

**One state per screen.** A row is finished only when the screen exists in the app, works on real
data, is captured fresh at 375 and 320 in light and dark, has a six-panel sheet, and its note is
curated into the PDF. No fake DOM, no seeded flags to make a frame look right, one state at a time.
Features off at launch are still built in full, captured with the switch on in a dev run, and the
switch is named in the row. Full list: `docs/chapter04-handover.md` §11.

**Sheets.** `rebuild_sheets.py` compares each row's four app panels against `git show HEAD:` and
**re-splices only the rows that changed**; the report (`rebuilt N unchanged M`) is the record. It is
**not idempotent against a moving reference**: capture, restore anything the batch rewrote, then run
it once. Its "no-quad" lines are rows with no sheet quad (e.g. setup 381) — not failures.

**Budgets — never raise a ceiling.** `scripts/check-bundle-budget.mjs`: JS 200 KiB hard ceiling,
192 KiB internal alarm for the shipping (env-literal) build, **CSS 42.0 KiB cap**. Head tree today:
**162.7 KB JS / 41.7 KB CSS**. The stylesheet sits *at* its cap, so new numbers go in as inline
styles or JS-injected strings (`src/lib/homeMotion.ts`, `src/lib/feedMotion.ts`), not new utilities.

**Motion.** Tiers and the rule live in `docs/motion/` (mirrored by `mirror-motion.yml`) and per screen
in `docs/motion/04-screen-motion/04-home.md`. Chapter 04 is **Standard, ceiling 480 ms**; the smooth
spring settles at 504 so nothing uses it for travel; pills and sheets run the curve over 480; presses
at .97 / .92 on the pack's own numbers; **a list row never scales** (it tints). Every rule ships a
`prefers-reduced-motion` twin *and* an `html[data-reduce-motion="true"]` twin — that is what makes
motion **plate-neutral**, because the harness captures with `reducedMotion: 'reduce'`.

**Capture tools and clocks.**

```bash
# 1 mock Supabase (fixture clock!)
GSU_FIXTURE_NOW=2026-12-28T12:10:05.704Z MOCK_PORT=54322 node qa-harness/mock-supabase.mjs
# 2 app
VITE_SUPABASE_URL=http://127.0.0.1:54322 npx vite --port 3021 --host 0.0.0.0 --strictPort
# 3 chapters 03/04 setup+home rows   (home= doors need the page clock)
CHROMIUM_PATH=/tmp/chromium LD_LIBRARY_PATH=/tmp/al2023/lib BASE=http://127.0.0.1:3020/ \
  GSU_HOME_ANCHOR=2026-12-28T12:50:05.704Z OUT=/tmp/ck/<pass> \
  node comparison/tools/setup/batch-setup.mjs 57 69 70 71 72 73
# 4 chapter 04 feed rows (74-113)
... node comparison/tools/feed/batch-feed.mjs 74 77 81
# 5 design panels from the atlas renderer (id = atlas id, NOT "74-…"; a wrong id renders a blank
#    white panel without failing — always eyeball it)
DESIGN_OUT=comparison/design-vs-app/home/design node comparison/tools/signup/design2.mjs home-refresh
DESIGN_DARK=1 DESIGN_OUT=comparison/design-vs-app/home/design node comparison/tools/signup/design2.mjs home-refresh
# 6 six-panel sheet (call by path from the repo root)
python3 comparison/tools/signup/sheet.py <d.png> <d-dark.png> <375.png> <375-dark.png> <320.png> <320-dark.png> <out.png>
python3 comparison/tools/signup/rebuild_sheets.py --write          # run from the repo root
# 7 deck
python3 comparison/design-vs-app/build.py /tmp/ck/<pass>/book.html
CHROMIUM_PATH=/tmp/chromium LD_LIBRARY_PATH=/tmp/al2023/lib \
  node comparison/design-vs-app/build.mjs /tmp/ck/<pass>/book.html /tmp/ck/<pass>/design-vs-app.pdf
python3 comparison/tools/check_pdf_chars.py /tmp/ck/<pass>/design-vs-app.pdf    # expect "failing 0"
cp /tmp/ck/<pass>/design-vs-app.pdf dist/design-vs-app.pdf        # dist/ is gitignored; stage here
```

**Two traps that already cost time.** (a) `batch-setup.mjs` / `batch-feed.mjs` **copy every plate into
the repo as they write `OUT`** — so a control comparison must read `git show HEAD:<path>`, never the
repo file, or you compare a file with its own copy. (b) Without `GSU_HOME_ANCHOR` the page clock is
live, moments expire, and the Home rail renders **one chip instead of seven** — an entire "no rings in
the fixture" conclusion was produced that way and had to be corrected.

**Control gates, every pass.**

```bash
npm run lint && npx tsc --noEmit && npm run build && npm run check:budget
# plus the plate gates:
#   re-capture the rows you did NOT intend to move and diff vs git show HEAD:  (expect 0 px)
#   signup leak gate: rows 35-42 (doors code, code-wrong, code-expired, password, age, proof,
#     proof-camera, proof-review) at 375/320 x light/dark -> 32 byte-identical, 0 moved
CHROMIUM_PATH=/tmp/chromium LD_LIBRARY_PATH=/tmp/al2023/lib node scripts/check-batch1-review.mjs   # 42/42 PASS
```

`check-batch1-review.mjs` needs a **review host** at `REVIEW_URL` (default `http://127.0.0.1:4175`)
that answers its readiness probe; a plain `vite preview` on that port serves the app and the script
times out at line 18. See §7.

**Test control recipe.** `git worktree add` is unavailable here. Use
`git archive HEAD | tar -x -C /tmp/<dir> && ln -s <repo>/node_modules /tmp/<dir>/node_modules`, then
run the suite in both trees and diff the `not ok` **names** — not the counts.

**Sign-off and git.** Sign-off comes **only from Igwee, via Buffy**. One commit per pass. **Never merge
on your own** — a merge needs an explicit instruction in the pass. Never create a new Drive file; the
deck is replaced **in place**. No budget edits. Row 68 untouched. Every final reply states what landed,
what did not and why, PDF size + md5 + Drive version, which pages' text was read back, and what could
not be verified.

---

## 5. Next session: Chapter 05 — Posts & Comments

Door Book order after Home. Flow `post`, chapter `05`, "Post detail, comments sheet, composer, threads
and who-reacted lists." Benchmark notes: Instagram comments sheet, Threads replies, TikTok comment
drawer (`docs/door-book/door-book.json`, `.flows[num=05]`).

Measured row state — **21 screens, 3 already have plates, 18 do not**:

| row | atlas id | screen | verdict | plate in the Book? | app code today |
|---|---|---|---|---|---|
| 98 | `post-delete-confirm` | Delete post · confirm | EXTEND | **yes** (`98-delete-confirm-*`, shot under chapter 04) | exists |
| 99 | `post-recently-deleted` | Recently deleted | NEW | **yes** (`99-recently-deleted-*`) | exists |
| 113 | `post-detail` | Post detail | REBUILD | **yes** (`113-detail-*`) | partial |
| 100 | `post-archived` | Archived posts | NEW | no | flag only — `archivedIds` in `src/components/ConfessionsView.tsx:775` |
| 101 | `post-states` | Post · pinned, comments off, edited | EXTEND | no | flags exist (`ConfessionsView.tsx:1639`), no screen |
| 112 | `report-details` | Report · add details | NEW | no | none — grep "add details" is empty |
| 114 | `photo-fullscreen` | Photo full screen | NEW | no | none (no lightbox/swipe component) |
| 115 | `comments-sheet` | Comments sheet | NEW | no | none for named posts; `src/components/AnonymousComments.tsx` is the whisper case |
| 116 | `comment-typing` | Comment composer · replying | NEW | no | none |
| 117 | `comment-thread` | Comment thread | NEW | no | none |
| 118 | `comment-menu-other` | Comment menu · someone else's | NEW | no | none |
| 119 | `comment-menu-own` | Comment menu · your own | NEW | no | none |
| 120 | `post-delete-comment` | Delete comment · confirm | NEW | no | none |
| 121 | `comments-empty` | Comments · none yet and could not load | NEW | no | none |
| 122 | `post-held` | Post held for review | NEW | no | none |
| 123 | `post-removed` | Post removed · reason, strike, appeal | NEW | no | none — `appeal` exists only in `src/components/StatusGateScreen.tsx` |
| 124 | `compose-suggest` | Composer · @mentions and #topics | NEW | no | none |
| 125 | `link-preview` | Links · preview inside a post | NEW | no | none |
| 126 | `leaving-app` | Links · leaving GSU Connect | NEW | no | none |
| 127 | `reactions-list` | Who reacted | NEW | no | none |
| 128 | `post-edit` | Edit post | REBUILD | no | partial (`updatedAt` already renders an Edited marker) |

Suggested order, and why:

1. **115 comments-sheet** first — it is the spine of the chapter and 116–121 all hang off it. It needs
   a comments read/write path for *named* posts (`AnonymousComments.tsx` is the only comment UI in the
   tree; `post_replies`/`postReplyLikes` already exist in the mock, `qa-harness/mock-supabase.mjs`).
2. **113 post-detail** (REBUILD) then **114 photo-fullscreen**, because the detail screen is where the
   chapter 04 not-wired motion `viewer-morph` (rows 83–88) finally gets both halves of its move.
3. **118 / 119 / 120** comment menus and the delete confirm — reuse the row-78 sheet component and the
   row-98 confirm; no schema work.
4. **100 / 101 / 128** — the archive/pin/lock flags and edit already have plumbing in
   `ConfessionsView`; these are screens, not migrations.
5. **122 / 123 / 112** moderation states — 123's appeal path needs the report/appeal schema; check
   whether it depends on the parked RLS work (§3) before promising it.
6. **124 / 125 / 126 / 127** the small ones: composer suggestions, link preview, leaving-app sheet,
   who-reacted list.

Known gaps to watch: the chapter has **no design frames of its own yet** — `comparison/design-vs-app/`
has folders only for launch/auth/signup/setup/home, so chapter 05 needs its first `post/` folder, its
`design2.mjs` renders, and (if the Book rows are to move into the deck) a `S5` sheet prefix in
`comparison/design-vs-app/build.py` beside `S1..S4`. `CURATED` rows for chapter 05 do not exist, so
they will fall back to chapter-01 placeholders until written. Rows 74–113 of chapter 04 still have
unbuilt siblings (§3) — decide whether the chapter 05 pass closes 96–99 style leftovers or leaves them.

---

## 6. Merge state — read this before touching `main`

Requested on 2026-12-29: open a PR from `arena/4b90f860-gsu-connect` to `main`, wait for
`typecheck-and-build`, squash-merge. **It did not merge.** Measured:

- **PR #322 is open and `mergeable: CONFLICTING`, `mergeStateStatus: DIRTY`**
  (`gh pr view 322 --json mergeable,mergeStateStatus`).
- `git merge-tree --write-tree HEAD origin/main` reports **31 conflicting files**: `package.json`,
  `public/download.html`, `src/App.tsx`, `src/main.tsx`, `src/components/{AuthScreen,CampusView,ChatsView,
  ConfessionsView,CreateSheet,SettingsView}.tsx`, `src/components/chats/MessageActionSheets.tsx`,
  `src/components/shell/{ExploreView,PulseView,TabBar}.tsx`, `src/components/system/FeatureGate.tsx`
  (add/add), `src/components/ui/{AnchoredActions,BootScreen,Glass,PullToRefreshIndicator}.tsx`,
  `src/config/launchScope.ts`, `src/lib/{lazyChunk,tabNavigation}.ts`, `src/services/supabaseService.ts`,
  `src/styles/auth-flow.css`, `supabase/access/function-grants.json` and 8 test files.
  **No delete/modify collisions** — the 129 files this branch removes overlap nothing `main` touched.
- The clone was **shallow** (`.git/shallow` with two grafts: `1de9dc49`, `24a164db`), which makes
  `git merge-base` fail and a tree diff report 6,016 files. `git fetch --unshallow origin` fixes it;
  the real merge base is **`d38fe9a2`** (#297), main is 23 commits ahead of it (#308–#321, including
  the dependabot fixes in #321 and the Vercel CI setup in #320), this branch 64.
- Even if the conflicts were resolved, **`typecheck-and-build` would fail**: the CI step is
  `npm run lint`, whose `tsc --noEmit` returns **exit 1 with exactly 2 errors** on this head tree —
  `docs/motion/code/demos/chat.tsx(3,54)` `SendHorizonal` and
  `docs/motion/code/demos/system.tsx(3,84)` `Hand`, both TS2305: `vite.config.ts:36` aliases
  `lucide-react` to `src/components/system/icons/final.tsx`, which exports `Send` (line 235) but
  neither `SendHorizonal` nor `Hand`. `origin/main` contains **no** `docs/motion/code/demos`
  path, so these come from this lineage. `src/` itself is clean (`npx tsc -p tsconfig.json --noEmit`
  passes). The fix is either the two import names or a tsconfig `exclude` for `docs/motion/code` —
  **a code change, which needs its own instruction.**

So: `main` is unchanged at **`83f8a683`**, no merge sha exists, PR #322 stays open for the owner.

---

## 7. What this session could not verify

1. **`node scripts/check-batch1-review.mjs` (the 42/42 gate) did not run.** It needs a review host at
   `REVIEW_URL`; a `vite preview` server on the default port 4175 returns HTTP 200 for the app but the
   script's `page.waitForFunction` (line 18) times out. The gate's number for this head tree is
   therefore **unrecorded** — do not repeat `42/42` as if measured.
2. **The "118 complex RLS policies" figure is the owner's count**, not a repo number (§3).
3. **Full-suite failures (64 on this tree, 66 on a fresh `git archive HEAD` control)** are mostly
   browser/site integration tests that need running servers; the name-by-name diff shows none is
   caused by chapters 03/04's latest passes, but the 64 were not individually diagnosed.

---

## 8. Parallel session — do not collide

A **parallel Freebuff Code chat is working chapters 20 (Lecturer & Office Tools, rows 642–667) and 19
(Admin & Management Console, rows 569–624) backward from `main`, on its own branch.**

- **Do not edit chapter 19 or chapter 20 files or the admin / lecturer screens.** That includes
  `src/components/AdminView.tsx`, the lecturer/staff components, `docs/door-book/door-book.json`
  entries for those chapters, and their comparison folders.
- **Pull `main` before each pass** so the two lines stay aware of each other.
- If this line must touch a shared file that chapter 19/20 also edits (`package.json`,
  `src/App.tsx`, `src/components/shell/*`, `supabase/access/function-grants.json`), say so in the pass
  report rather than resolving it silently — those are exactly the files already in conflict (§6).
