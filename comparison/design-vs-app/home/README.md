# Chapter 04 — Home and the post menu (design 69–111)

43 design rows. Nine of them ship with a fresh capture; the other 34 are written
down honestly in the PDF, row by row, as **not built** or **partly there** rather than
guessed at.

## What this chapter changed in the app

| File | Change |
| --- | --- |
| `src/components/shell/PulseView.tsx` | Setup flow re-entered from the feed (`setupStart: FeedSetupStep \| null`, closes back into the feed and marks setup done); `connections` / `connectionNames` read from the device's setup list and joined to `approvedUsers`; the gold **Notifications are off** banner from design 67 above the tablist, with the exact per-platform settings path; the Connections empty state with its door back into setup (design 96). |
| `src/components/ConfessionsView.tsx` | `onlyAuthorNames?: string[]` — Connections is the same feed filtered to the people you connected, post ids of your own always kept. |
| `src/lib/pushBanner.ts` | `shouldShowPushBanner`, a 7-day snooze (`gsu:push-banner-snoozed`) and `pushSettingsPath()` (iOS, Android, desktop Chromium, Firefox, Safari). |
| `src/components/MomentsStrip.tsx` | The strip's own ring was a 64 px avatar inside a 58 px box and its label truncated to “Your mom…”. Ring downsized to 54 px and the label no longer truncates. |

## The nine captured rows

Each folder holds `69-foryou-375.png`, `…-375-dark.png`, `…-320.png`, `…-320-dark.png`
and the side-by-side sheet (1733 × 754) the PDF embeds.

| Row | Design | Capture |
| --- | --- | --- |
| 69 | `home-foryou` | Feed rebuilt: chrome, tabs, moment strip, real TODAY card from an `events` row, named + anonymous posts |
| 70 | `home-foryou-anon` | The anonymous card in place in the merged feed |
| 71 | `home-following` | Connections filtered to connected authors |
| 72 | `home-campus` | Campus, honest empty state |
| 73 | `home-loading` | Skeleton |
| 78 | `post-menu` | The anchored menu a 430 ms press opens |
| 80 | `report-reasons` | Report sheet over the feed |
| 96 | `home-empty-following` | Connections with nobody in it + “Connect people” |
| 109 | `feed-ends` | “You're all caught up. Go to class.” |

Devices: 375 × 844 and 320 × 640, `deviceScaleFactor: 2`. Light and dark.

## Deferred, and why it is written in the PDF instead

- **All of the post body types** (multi-image 86, video 87, voice note 88, quote/reshare
  93/94): a confession carries one `mediaUrl`; there is no carousel, no `<video>` in the
  feed and no parent id. These are schema work.
- **Report follow-through** (81 self-harm branch, 82 thanks screen, 83 block): none of the
  three exists. 81 is the one that matters — a self-harm report today is filed with the
  plain sheet and nothing different is said.
- **Sponsored card** (95): built, behind `sponsored_posts`, dark at launch.
- **Departments** (104–106) and **hashtags** (103): no department scoping, no tag view.
- **Feed ranking / new-posts pill / exam mode / offline strip** (74–77, 108, 110): the feed is
  newest-first with the anonymous spacing rule, refetched on pull.

## Budget

Zero headroom by design: CSS 43,007 B of 43,008 B gzip, JS 200.0 / 200.0 KB. Every addition
here was paid for by removing something (the old throwaway `bumpConnections` state, the
`setupOpen` boolean, and one redundant utility class in the strip).

## Round 33 — re-shot from the fixed font stack (rows 69–113)

Rows 69–73 came from `batch-setup.mjs`, rows 74–113 from `batch-feed.mjs`: 152 capture files
replaced, 38 sheets rebuilt with the design panels carried over pixel for pixel. Two rows
failed on the first pass and were re-shot in isolation — row 110 tripped its own state guard
(`Top is not the default the Book asks for`) and row 89's light 375 pass never wrote a file —
both pass now. `home-following` embeds `71-connections-*`, which no door writes, so it was
refreshed from the door's current `71-following-*` capture for the same tab (documented in
`comparison/design-vs-app/recapture-2026-12-28.md`, together with the ten home sheets whose
committed panels already disagreed with their own committed captures before this pass).

## Round 34 — the clock is frozen, and Home runs the chapter 04 pack (rows 69–73)

### The fixture's dates, not the code

Re-running rows 69–73 against the committed tree, with no source change at all, moved
**1,796,665 pixels** across the twenty app panels (`69-foryou-375.png` alone: 348,961 px,
maxΔ 255). The cause is the fixture: `qa-harness/mock-supabase.mjs` builds every timestamp from
`Date.now()` at module load, and the app renders those stamps as *relative* strings, so a plate
is a photograph of whenever the double last booted. Row 73 was the only row that could not drift
(a skeleton has no dates in it), and it was the only one that measured 0 px.

Two knobs freeze it, both owned by the comparison kit:

- `GSU_FIXTURE_NOW=2026-12-28T12:10:05.704Z` on the double — every fixture `created_at`,
  `start_time`, `expires_at`, `dateOnly` and post `updatedAt` is now stamped from one instant.
  Unset, the server behaves exactly as before, so tests and manual runs keep the live clock.
- `GSU_HOME_ANCHOR=2026-12-28T12:50:05.704Z` in `comparison/tools/setup/batch-setup.mjs` — a
  `page.clock` installed before the first navigation of a Home session, forty minutes after the
  fixture instant, which is the reading the Book's Home plates were shot at. It applies only when
  every row in the run is a `home=` door, so chapter 03 keeps its live clock and its plates stay
  the plates the Book carries.

Proof: the same five rows re-shot under both knobs give **maxΔ 0 / 0 px changed** against the
committed panels, on all twenty files, on the unmodified tree *and* again after the motion wiring
below. The kit also writes `71-connections-*` beside `71-following-*` (md5-identical), because the
`home-following` sheet has always embedded the first name and no door used to write it.

### Motion: `docs/motion/04-screen-motion/04-home.md` on rows 69–73

New module `src/lib/homeMotion.ts`, tokens imported from `src/lib/signupMotion.ts` (DUR, EASE, SP,
GESTURE — chapter 04 is Standard, ceiling 480 ms; the smooth spring settles at 504 so nothing uses
it for travel, and sheets/pills run the curve over 480). CSS ships as a string injected inside
`.hm-root`, because `src/index.css` is at its ceiling and cannot pay for a chapter's rules.

| Row | Wired | Source |
| --- | --- | --- |
| 69 `home-foryou` | fade-through pane swap (out 140 ms, then in 0→1 + scale .98→1 220 ms) with a parked copy of the outgoing pane; `push` for the deal detail screen the row owns; unseen rings rotate 360°/6 s linear, capped at three | enter/exit + chapter rule 1, `tabs` note "don't animate the tab bar with the page" |
| 70 `home-foryou-anon` | Veil on the anonymous card (blur 10→0, 360 ms, no bounce) | chapter rule 3 |
| 71 `home-following` | fade-through + ONE shared tab pill that slides between For You / Connections / Campus on SP.snappy (421 ms), label colour 140 ms | `tabs` |
| 72 `home-campus` | fade-through | enter/exit |
| 73 `home-loading` | skeleton→content stagger (rows 0→1, y 8→0, 220 ms, 40 ms apart, first 8 only, armed once per loading→content change) | `skeleton`, "wait 150 ms before showing it" |

Old motion removed from the same surfaces, so no screen runs two systems:

- `MainShell.tsx` — the stage's hand-written `260 ms ease-out scale(.985)` pane fade (and its
  "skip entirely under reduced motion" test) is now `hmFadeIn`, the pack's incoming half with the
  pack's reduced twin.
- `TabBar.tsx` — the 540 ms `SPRING_DEFAULT` squash-stretch of the selection lens is gone, replaced
  by the pattern's own bottom-bar half (icon pop 1 → 1.22 → 1 over 320 ms); the dock's inline
  `width 540ms / height 450ms / bottom 450ms var(--spring)` and the pill's
  `duration-[540ms] [transition-timing-function:var(--spring)]` now run SP.snappy / SP.smooth over
  421 / 480 ms, with the pack's reduced twins.
- `MomentsStrip.tsx` — the strip's `transition-transform group-active:scale-95` (.95 is not one of
  the pack's two press numbers) and the ring button's `gx-press` are replaced by `.hm-m-chip`
  (.92 on SP.tap).
- `ConfessionsView.tsx` — the poll bar's `transition-[width] duration-700` on a hand-written
  cubic-bezier is gone; the bar grows on SP.smooth over 480 ms and the number counts over the
  pattern's 600 ms.
- Every remaining shell class inside Home (`.gx-press`, `.gx-press-sm`, `.gx-chip`,
  `.gx-post-action`, `.gx-dock-motion`) is re-pointed at the pack's clocks by rules scoped to
  `.hm-root` / `.hm-dock`, and `.hm-root .gx-post-action:active` is .92 where the global rule says
  .88. The global rules stay in `src/index.css` for the chapters that have not been converted; the
  sheet is at 41.7 KB of its 42.0 KB cap and this pass may not raise it, so the pack's rules ride in
  the view's own injected string (one `<style>`, cached with the chunk) rather than as new utilities.

Verified with a live, motion-allowed session (`/tmp/ck/p10/mcheck.cjs`, `/tmp/ck/p10/ring2.cjs`):
the pill's computed transition is `0.421s` on `linear(0 0%, 0.048…` and it moves from x 16 to x 94
when Connections is tapped; the ring's `--hm-angle` reads 0deg then 34.998deg 600 ms later (6 s
loop); the dock's pill reads `0.421s`; the anonymous card runs `hm-veil`. Under
`prefers-reduced-motion: reduce` the same reads come back `animation: none` / `0deg` / the 140 ms
fade twins, and every plate is byte-identical to the Book's.

**Corrected in Round 35 (below): that limit is gone.** The sentence above was written from a probe
that navigated to Home without the capture's frozen page clock, and expired moments are what that
looks like: the rail had only its own-moment chip. Run through the capture's own session the fixture
rail paints **6 `.gx-story-ring` chips, 3 of them `hm-m-ring-spin`, 0 `gx-story-ring-seen`** — every
moment in `qa-harness/mock-supabase.mjs:300` carries `viewed_by: []`, so they are all unseen — and the
rotation is measured on those elements rather than on an injected one.

### Not wired, and why

`pull` (row 74), `viewer-morph` (rows 83–88), `reactions`/`sheet` (rows 76/78) and `spark-like`
(row 75) are the motion of screens this pass must not touch; animating one half of a two-screen
move would be inventing the other half. `.hm-m-tick-*` exists but no count on rows 69–73 changes in
place, so the digit markup was left alone. The radar card's `gx-pulse-dot` loop stays: the pack
prints no live-status pattern, and deleting the loop would change what the row shows.

### Departures still needing a decision

1. **The alert box in rows 62–65 was already 288 x 199.5.** Setting `width: 290` to chase the
   frame's 289.5 px ink, and `paddingTop: 28` to chase its 203.5 px measured height, moved the box to
   290 x 203.5 — the exact numbers to be fixed. Both edits are reverted; the sixteen alert panels read
   `maxΔ 0` against the committed plates. What the frame really measures is a 390 px wide canvas (the
   geometry section below), so its ink is 1.5 px wider and 4 px taller than the flow's 288 px box by
   construction, not by defect.
2. ~~**Row 57 draws nine course rows, the frame six**~~ — **closed in Round 35.** The card is six rows
   tall and the rest scroll on inside it (below), which is what the frame draws.
3. ~~**Row 71 (Connections) shows the same posts as row 69**~~ — **that was wrong, and Round 35
   measures it.** The shipped panels are different pictures: `69-foryou-375.png` against
   `71-following-375.png` (both 750 x 1688) differ by **735,905 px** with maxΔ 255 over the band
   y 55 → 843.5. In the capture's session the For You room lists 19 cards and Connections 10 — the
   anonymous confessions, Halima Garba's posts and the two other re-shares drop out. What was true is
   that the join was fragile: it matched on the author *name*, so a post whose card credits a spelling
   the directory does not use would have vanished from its own author's room. The join is by
   `named_author_id` now, with the name kept as the fallback.
4. **Relative times** — a frozen clock makes `Up next · tomorrow` / `11:28 am` stable, but the
   design's `38m` / `9m` / `2m ago` labels are not producible from `formatShortTime`
   (`src/types.ts:1182`); matching them is a formatter change, not a capture change, and needs
   approval.
5. **The `Top ⌄` sort chip** on row 69 is a shipped control (P#110 `feed-order`) that no design Home
   row draws.

---

## Chapter 03 geometry, same pass (rows 57, 58, 59)

The Book's setup frames are a **390 px logical canvas** (`[20:1708, 20:800]` at DPR 2); the app runs
and is captured at **375**. A centred element therefore sits ~7 px further left in an app plate than
in the frame at the same box width — an x reading is not a defect. Every number below is the **box**,
in CSS px.

| what | frame | app before | app after |
|---|---|---|---|
| 57 tick disc | 24 ink (spec 22) | 20 (`size-5`) | **22** (`width/height: 22`, `border-[1.75px]` stroke) |
| 57 row pitch | 64.5 | 45 | **65** |
| 57 dark list | one card, fill `#1C1C1E`, rules `rgb(58,58,61)` | page black, hairlines only | **`.ff-course-list`**: `var(--surface)` fill, `0.5px var(--line)` rules, `rounded-t-[28px]`, no rule between rows |
| 58 tile | 100 x 100, r20, gap 8 | 80, r16, gap 4 | **100 x 100, r20, gap 8** (104 ink incl. the 2 px selected ring) |
| 58 selected label | frame ink, no recolour | `var(--brand-ink)` | **`var(--ink)` in both states** |
| 59 row | 73 pitch, 48 avatar | 58.5 pitch, `md` (32) avatar | **74 pitch**, new `feed` avatar (48), disc 22 ink, gap 20.5 |
| 62–65 alert box | 289.5 x 203.5 ink | 288 x 199.5 | **288 x 199.5, unchanged** — see departure 1 |

`UserAvatar` had no 48 px size (`xs` 16 / `sm` 20 / `md` 32 / `lg` 40 / `chat` 44) and the stylesheet is
at 41.7 KB of its 42.0 KB cap, so the row uses a new local `feed` size rather than growing a shared
one; `md`/`lg`/`chat` are untouched and the chapters that use them re-shoot byte-clean.

Sheets rebuilt: 3 of 14 in setup (57, 58, 59). Unchanged: 11 setup + auth 9 + home 38 + launch 7 +
signup 45 = 110, every one still byte-identical to HEAD.

### Controls run on the final tree

| control | result |
|---|---|
| `npm run build` | ok, no "Error" line |
| `npm run check:budget` | **162.8 KB** first-load JS of a 200 KB budget (192 KB alarm), **41.7 KB** stylesheet of 42.0 KB — no ceiling raised, no shared rule deleted |
| `npx tsc -p tsconfig.json --noEmit` | clean in `src/`; the only errors are the pre-existing `docs/motion/code/demos/*.tsx` TS2305 (a `lucide-react` alias quirk) |
| rows 69–73, 20 panels | **0 px, maxΔ 0** vs HEAD |
| rows 62–65 (16) and 66–68 (12) after the alert-box revert | **0 px, maxΔ 0** |
| rows 35–42 signup leak gate (`/tmp/ck/p10/gate2.sh`) | **32 byte-identical to the Book, 0 moved** |
| `tests/recovery-email.test.mjs`, `tests/policy-reacceptance.test.mjs` | pass |
| `tests/liquid-glass.test.ts`, `tests/chunk-failure-browser.test.mjs` | 1 + 1 failure — both reproduce on a clean export of HEAD (`/tmp/p10head`), so they are pre-existing, not this pass |

Not re-captured, and why: rows 55/56 are the signup chapter's staff-email doors (not in
`batch-setup.mjs`'s row table) and `68-refused-location` / `68-refused-photos` have no `setup=` door
in that harness either — all three sets of sheets therefore stay exactly as committed.

---

## Round 35 — row 57's six visible rows, and the rail's rings are real (rows 57, 69–73 only)

Nothing outside these rows was re-captured, and the budgets were not raised.

### Row 57 — the card holds six rows and the rest scroll on

The frame is not a nine-row list. `57-setup-courses(-dark).png` draws a card containing **exactly six
rows**, the sixth (PHY 201, unticked) sitting against the card's own bottom edge — the list continues
past it. The app printed the whole register in one card, so the card was capped rather than the fixture
trimmed: `catalogueFor('Computer Science', '200')` offers 6 courses, `preselectedCodes` returns
*offered ∪ profile* codes, and `FillMyFeed.tsx:411` adds the three "On your profile" extras on top, so
`knownCodes` is 9 and a row-count change would have hidden real data.

| what | frame | app before | app after |
|---|---|---|---|
| `.ff-m-row` box | 64.5 pitch | `padding: 13.5px 16px` (measured 65) | **`height: 65`, `padding: 0 16px`**, content centred — plate hairlines 366/367 → 431/432 → 496/497 → 561/562 = **65.0** |
| card height | 6 rows, cut at the edge | 9 rows, ends at y 757 (below the fold) | **`max-height: 390`**, card ends at y 690/691 = 389 inner |
| rows beyond six | scroll on | visible, pushing the fold | **scroll inside the card** (`overflow-y: auto`, `overscroll-behavior: contain`, `no-scrollbar` kept) |

Read in the mounted page (`/tmp/ck/p11/list.mjs`, `?setup=courses`, dark, the harness's own seed):
**DOM rows 10** (9 courses + the add-a-code field), **visible 6**, `clientHeight 390`,
`scrollHeight 630`, `scrollTop 0 → 240`, and at the bottom of that scroll the last visible rows are
STA 211, GST 212, PHY 201, ENV 201, ENV 203, CSC 205 — the four rows that used to push the card past
the fold. The cap is a style *prop* because the stylesheet is at 41.7 KB of its 42.0 KB cap.

Cost, stated: the dark plate's card bottom moves from y 757 to y 691. That is the point of the row —
the card ends where a six-row card ends — and it is the only home/setup pixel this round changes.
The frame's own cut is slightly deeper still: its card runs 370 → 744.5 (374.5 css), so PHY 201's title
is clipped by its bottom edge and only 5.8 rows fit. The app shows six **complete** rows, because a
row that is cut mid-line is not a tap target; the 15.5 px difference is the deliberate part of this fix.
Row 57 was re-shot into the repo (`/tmp/ck/p11/geo6`) and its sheet rebuilt; rows 58/59 are untouched.

### Rows 69–73 — re-captured on this tree

**20 panels, 0 px, maxΔ 0** against the committed files (`/tmp/ck/p11/home2` vs `git show HEAD:…`),
with the row-57 cap, the `onlyAuthorIds` join and the `CONNS` seed in place. The Connections fix moves
no pixels on this fixture — the fixture's connected authors were already spelled the way their cards
spell them — so it is a robustness fix, recorded as such rather than as a re-shoot.

The two rooms are nevertheless different pictures and now provably so:

| | For You | Connections |
|---|---|---|
| committed panels at 375 | `69-foryou-375.png` | `71-following-375.png` |
| pixels apart | **735,905** apart from 71 (maxΔ 255, changed band y 55 → 843.5) | |
| cards in the capture's session | 19 | 10 |
| what drops out | — | the anonymous confessions, Halima Garba's posts, the two re-shares by people this phone did not connect with |
| what stays | everything campus-wide | only posts whose `named_author_id` is in the connected set, plus the phone's own post |

`batch-setup.mjs`'s seed takes **`CONNS`** now (comma-separated uids, default the shipped three), so
the room is a knob and not an accident. Setting `CONNS=u-halima` moves row 71 by **375,366 px**
(375 light), 370,911 (375 dark), 73,876 / 79,059 (320) and the room lists Halima's two posts and her
re-share instead — measured, then reverted, so the Book keeps its committed plate.

### The rings

The fixture already marks every moment unseen (`qa-harness/mock-supabase.mjs:300`, `viewed_by: []` on
all seven, and `gsu_moments_seen_*` is absent from `localStorage` in the capture's session), so the
rail paints real unseen rings: **7 chips, 6 `.gx-story-ring`, 3 with `hm-m-ring-spin`, 0
`.gx-story-ring-seen`**. Read on those elements (`/tmp/ck/p11/rail.mjs`, :3021, page clock at the
capture anchor 2026-12-28T12:50:05.704Z):

| | value |
|---|---|
| box | 58 x 58 css, `padding: 2.5px` → a 2.5 px annulus over a 2.5 px `bg-bg` gap over a 48 px avatar |
| background | `conic-gradient(from var(--hm-angle), rgb(245,163,0), rgb(18,165,108), …)` |
| spinning three | `animation-name: hm-ring-turn`, `6s`, `linear`, `infinite` |
| `--hm-angle` | 74.994deg → 134.994deg → 194.994deg over 1000 ms steps = **60.000 deg/s**, 360° per loop |
| still three | `animation-name: none`, `--hm-angle: 0deg`, background with no `from` clause |
| under `reduce` | all six read `none` / `0deg` at t0, +1000 ms, +2000 ms → **0.000 deg/s** — which is why the panels above stay at 0 px |

Against the design's rail:

| | frame 69 / 71 | app |
|---|---|---|
| tile | 68 css outer (column groups 98–165.5, 180–247.5, 262–329.5) | 58 outer |
| pitch | 82 | 74 |
| ring hue | varies per story — gold on the Registry story, cyan and blue on the middle two, red on the clipped one | one gold→green conic on every unseen story, so the hue a row shows depends on the angle it is read at |
| own chip | green `+` badge at the bottom right | same, same corner |
| order | Your moment, Ibrahim, Fatima, Yusuf, Halima | same five, same order |

So the ring is the right object in the right place with the right badge, and two numbers are genuinely
different: the tile is 10 px smaller than the frame's and the app does not vary the hue per story.
Both are shape/scale departures of the same family as rows 58/59 in chapter 03. **Signed off at
`1168a3e`: the rail stays 58 px on a 74 pitch — that size is what rows 69–73 and the moment viewer were
fitted to — with one turning gold→green ring, and the per-story hue (the frame's gold / cyan / blue /
red) is deferred to the chapter 08 pass, where the rail's own states are the subject. The chapter 08
pass carries that deferral forward.** The same sign-off approves row 57's card ending 15.5 px shorter
than the frame (six complete rows rather than 5.8 cut ones) as a logged exception.

Still open, deliberately untouched: `v1` credits "Fatima Bello · Mass Communication" while `u-fatima`'s
profile is "Fatima Abdullahi · Law 300" (`mock-supabase.mjs:105` against `:233`) — the id join is what
keeps that post in her room, and renaming the card would move rows 86–88; and design 71's hero is
"Hauwa Yusuf · Nursing Science · 400L", a person the fixture has no profile for, so the app's
Connections plate cannot show that post and does not claim to.

### Controls run on this round

| control | result |
|---|---|
| `npx tsc -p tsconfig.json --noEmit` | clean in `src/` (only the pre-existing `docs/motion/code/demos` TS2305) |
| rows 69–73, 20 panels | **0 px, maxΔ 0** vs the committed files |
| row 57, 4 panels + sheet | re-shot; card 389 inner, 6 visible rows, 10 in the DOM |
| ring census, motion allowed | 6 rings / 3 spinning / 0 seen, 60.000 deg/s |
| ring census, `reduce` | 6 rings / 0 animating, 0.000 deg/s |

| `npm run build` | ok; release stamp `467b9d2` |
| `npm run check:budget` | **162.7 KB** first-load JS of 200.0 KB (37.3 KB under), **41.7 KB** stylesheet of 42.0 KB — no ceiling raised |
| `npx tsc -p tsconfig.json --noEmit` | clean in `src/` |
| rows 58, 59, 60, 61 (16 panels) re-shot on this tree | **0 px, maxΔ 0** — the `.ff-m-row` height change is scoped to the courses block |
| rows 57, 58 after the touch-target comment (8 panels) | **0 px, maxΔ 0** — the comment is JSX-only |
| `node scripts/check-hit-targets.mjs` | passes. **Correction to pass 10:** its report ran a 42-test subset and said "2 failures". The whole suite (`tests/*.test.ts` + `tests/*.test.mjs`, 865 tests) has **66 failures at HEAD `467b9d2`**, one of which is this guardrail on `FillMyFeed.tsx:1019` — introduced by pass 10's row-58 tile fix, which moved the tile to 100 x 100 in a *style prop* the class-based scanner cannot read. It is now recorded with a `target-allow:` note rather than by growing a utility at the stylesheet cap. |
| the same suite on this tree | **865 tests, 797 pass, 64 fail** — the 66 → 64 difference is this guardrail plus `tests/download-redirect.test.mjs` (a server-spawning test that flips between runs); the name-by-name diff against a fresh `git archive HEAD` export shows **no test this pass breaks** |
| `CONNS` control on row 71 | **375,366 px** (375 light), 370,911 (375 dark), 73,876 / 79,059 (320) vs the committed panels — the room follows the connected set; the capture was reverted so the Book keeps its shipped plate. (An earlier reading of "0 px" from this control was invalid: `batch-setup.mjs` copies every plate into the repo as it writes `OUT`, so that comparison asked a file to differ from its own copy. It is repeated here against `git show HEAD:`.) |

## Round 36 — the Campus dot on the loading plate, and the rows that move with the clock (rows 10, 69, 73)

### Row 73 — the Campus red dot

- **Where it comes from.** `MainShell` shows the Campus tab dot from `hasUnreadAnnouncements`. The
  announcements service emits cached Campus announcements before the network answers. With an empty
  read floor, any cached announcement from another author turns the dot on, even while the loading
  skeleton is still on screen.
- **It was not a merge regression.** The HEAD control `fdd3ab95` (the pre-merge branch tip) already
  shows the dot on row 73. The earlier note that blamed the `#310` cache port merge is withdrawn.
- **Fix (kept).** The dot now waits on `announcementsFromCache` (`MainShell.tsx`,
  `supabaseService.ts`: `onAnnouncements(items, 'cache' | 'network')`). A red dot means real unseen
  announcements, so a cache-only load shows none.
- **Result.** Merged row 73 differs from the HEAD control by **338 px**, all of them the Campus dot
  (bbox x 656–675, y 1538–1557). This difference is intended. Against the committed plate
  `comparison/design-vs-app/home/app/73-loading-*.png` the merged render is **0 px** at 320 and 375,
  light and dark, so the committed plate has no dot and the fix matches it.

### Row 69 — "288 min" vs "287 min" on the For You event card

- The value is a live countdown. The fixture is stamped from `Date.now()` unless `GSU_FIXTURE_NOW` is set
  on the double that the app uses. The app's Supabase URL (`127.0.0.1:54321`) is served by a platform
  double started **without** `GSU_FIXTURE_NOW`, so this run used the live clock. The frozen double on
  `:54322` is not the one the app calls.
- Evidence: two HEAD control captures taken minutes apart agree at 0 px (`sh1` vs `sh2`). The merged
  capture differs from them by 2,317 px, and only in the label at x 238–469, y 519–540, where it reads
  288 min (control) and 287 min (merged). A third HEAD control captured about 25 minutes later
  (`sh3`) is **0 px** against the merged capture and 2,317 px against the earlier control.
- So this is the clock, not the render. It is live data and not a merge difference. Rows 69–72 need
  the frozen double to be a fair pixel test.

### Row 10 — the 80 px box at the sign-in caret

- The first merged capture differs from the control by 80 px in a 2 × 40 px box at x 232–233,
  y 580–619. That is the input caret.
- Two HEAD control captures and one fresh merged capture of row 10 all agree at **0 px**. The
  80 px was caret blink timing in that first run.

### Plates that differ from the committed `app/` captures on both trees

Rows 20, 30, 32 and 72 differ from the committed `app/` files on the HEAD control and on the merged
tree by the same amount (88, 433, 351 and 1,129 px). That is pre-existing drift in the committed plates,
not something this branch introduced. Logged here as open, not fixed.

### #307 Community Guidelines link — plate numbers

- The port touches the sign-in welcome line (`AuthScreen.tsx`, Community Guidelines sheet link), the
  Settings About row (`SettingsView.tsx`), and the MainShell guard.
- The HEAD control `fdd3ab95` already contains the port, so the control cannot show which plates
  moved. Measured on rows 1–73, merged and control agree at 0 px except rows 10 (caret, resolved),
  69 (clock) and 73 (intended dot fix). **Plate numbers moved by #307: not yet measured.** The measurement
  needs a control on the pre-#307 base (`24a164db`) and is listed as open.

### Controls run this round

| control | result |
|---|---|
| `tsc --noEmit` | 0 |
| `lint` | 0 |
| `build` | 0 |
| `check:budget` | 163.6 KB of 200.0 KB first-load JS; 41.8 KB of 42.0 KB stylesheet (ceilings unchanged) |
| `check:grants` | 0 (185 migrations, 250-row manifest) |
| 56-step suite (`/tmp/ck/p16/results.tsv`) | **56 / 56 pass** |
| rows 1–73 vs HEAD control `fdd3ab95` | 281 of 292 captures at 0 px; 69 (clock), 73 (intended dot), 10 (caret, 0 px on rerun) |

## Round 37 — Explore and Create: the approved departure (launch-flag gating)

### Departure from the Door Book

The Door Book shows the Explore tabs **People · Market · Rides** and the Create tiles **Sell an item** and
**Offer a ride** as always present. The app keeps them behind two launch switches, and this is an
**approved departure**, decided by the product owner for the launch scope:

| Switch (`src/config/features.ts`) | Hides at launch | Off at launch |
|---|---|---|
| `marketplace` | the **Market** tab on Explore; the **Sell an item** tile on Create | yes |
| `rides_errands` | the **Rides** tab on Explore (labelled "Rides & Errands" in the app); the **Offer a ride** tile on Create | yes |

- While a switch is off, the hidden destination has **no tab, no row and no greyed-out button, and no
  "coming soon" text** (`docs/feature-switches.md`). The app does not change to match the Door Book on this point.
- **With both switches on, the screens match the Door Book**: the three Explore tabs and the two Create tiles
  appear where the Door Book draws them.
- The launch-state plates therefore show the app without Market, Rides, Sell or Offer a ride. The same rows, with
  both switches on, are the proof that the layout matches.

### Plates

- Explore and Create launch-state plates (switches off): **to be recaptured in this round; not yet shot.**
- Switches-on frame for each screen (proves the Door Book layout when on): **to be captured in this round.**
- Committed `comparison/design-vs-app/*/app` captures are restored after any recapture with
  `git checkout -- comparison/design-vs-app`.

### Open app defect found while retargeting (not changed this round)

The Explore header's glass capsule (`ScreenHeader.tsx`, `glass ds-header-capsule`) holds the contextual Filters
button and the bell with no flex row, so the two stack. The capsule is 88 px tall in a 44 px row and pushes the
Filters button to y = −12, above the viewport top. The design says the capsule is one row, `[contextual action][bell]`
(`docs/design-final-alignment.md`). The base commit `24a164db` has the same markup, so this predates the branch.
Per the launch-scope rule, the app is not changed on this turn. The explore-discovery suite activates Filters
from the keyboard instead of by pointer, and this defect is logged here for a decision.
