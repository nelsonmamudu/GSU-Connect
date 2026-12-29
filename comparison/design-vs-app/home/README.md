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

One limit on that evidence: the signed-in fixture's moment rail paints no unseen ring at all
(`.gx-story-ring` counts 0 — every moment in it is seen), so the ring rule is proven by injecting a
ring element into the mounted `.hm-root` rather than by a fixture element. It is also why the rail's
pixels are the only thing the ring could ever have moved, and they read 0 px across all twenty panels.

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
2. **Row 57 draws nine course rows, the frame six** — the list is `knownCodes`, not a constant; the
   disc, pitch and rule geometry now match (below), the row count is fixture content.
3. **Row 71 (Connections) shows the same posts as row 69** — the filter is applied
   (`onlyAuthorNames`), and the connected fixture authors happen to be the authors of the top posts.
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
