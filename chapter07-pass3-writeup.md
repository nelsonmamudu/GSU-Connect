# Chapter 07 — Create07 Screens: Pass 3 Fix Round 5
## Fault report for rows 186 / 188 / 190 / 191 / 192 / 193 / 194

**Prepared for:** Buffy
**Branch:** `arena/07-create-pass1` (commit `c169a81`)
**Verification:** live capture at 375px + 320px (light + dark) against the design
plates, measured with PIL. App plate is 750×1688 → CSS px = app_px / 2.
**Status:** `npx tsc --noEmit` passes; type / emoji / touch-target guardrails pass.
7 comparison sheets and the combined design-vs-app PDF rebuilt.

---

## Summary of the 15 faults

| # | Row | Element | Result after round 5 | Verdict |
|---|-----|---------|----------------------|---------|
| F1 | 186 | Text-key glyphs (row centres) | 606 / 662 / 718 / 774 | **MATCH** |
| F2 | 186 | Icon row | icon-btn sized to 22px; icons still sit ~6px too high | residual |
| F3 | 186 | Suggestion dots | dots ~8.5px right of design; dots 5–6 invisible | residual |
| F4 | 186 | Suggestion labels/ticks | "The"→199, sugg top→38, ticks t1→140 / t2→260; text still ~12px too low | residual |
| F5 | 188 | Timer text | top 222.5 vs design 222.6 | **MATCH** |
| F6 | 188 | "Recording…" text | 303–309.5 vs design 297.5–310.2 | ~5.5 low |
| F7 | 188 | Mask pill | x / width / fill MATCH; height 58.5 vs 50 | 8.5 too tall |
| F8 | 190 | Segmented-tab underline | seg header re-added (margin-top 38); underline ~3px high | residual |
| F9 | 190 | Card / ring rows | rings 235–293 vs design 238.4–306.2 | close |
| F10 | 191 | Tab labels / underline / rings | labels & underline MATCH; rings ~4px low | minor |
| F11 | 192 | Discard card | card bottom 14→1px; still holds 3 elements vs design single button | structural residual |
| F12 | 193 | Title cap | cap ~11 vs design 12.8 | close |
| F13 | 194 | Grid top | top ~190–219 vs design 202.8 | close |
| F14 | 194 | List rows | box-sizing border-box added; row pitch 53 MATCH, tops ~3–4.5 low | minor |
| F15 | 194 | "START SOMETHING" group head | color/weight normalised to rgb(134,134,139) / 400 | applied |

**Clean matches:** F1 (186 keys), F5 (188 timer), and F10's labels/underline are
pixel-accurate. **Applied-but-residual:** the rest are close but each carries a
small measured offset, listed below.

---

## Detail by fault

### F1 — 186 text-key glyphs — MATCH
White-band detection of the four glyph rows gives centres at CSS y
606 / 662 / 718 / 774, identical to the design. No further action.

### F2 — 186 icon row — ~6px too high (residual)
Icon clusters sit at CSS y 800–817.5; the design places them at 805.9–827.8.
The icon-btn was resized to 22×22, but the vertical placement did not resolve —
the icons sit ~6px above the design band with an empty strip below. **Next step:**
adjust the icon row's vertical offset (margin/padding) to push the cluster down
~6px.

### F3 — 186 suggestion dots — ~8.5px right (residual)
Four dots visible at CSS x 105 (red), 150 (orange), 185 (blue), 230 (dark);
spacing is even (~41.7px) but the whole set sits ~8.5px right of the design
centres (96.5 / 137.3 / 178 / 218.8). Dots 5 and 6 render in the background
colour and are invisible. `justify-content: flex-start` + `padding-left: 12px`
were applied but did not fully close the offset. **Next step:** reduce the
dots container's left offset / padding to recover the ~8.5px, and check dot 5–6
visibility (background-colour fallback).

### F4 — 186 suggestion labels — ~12px too low (residual)
Applied: "The" label `left: 199px`, suggestion strip `top: 38px`, tick t1
`140px`, tick t2 `260px`. White text bands still read CSS 564.5–572 vs the
design's 552.7–567.5 — text sits ~12px too low. X positions not yet re-measured
this round. **Next step:** nudge the suggestion strip up ~12px and re-check x.

### F5 — 188 timer text — MATCH
Timer top at CSS 222.5 vs design 222.6. Pixel-accurate. No further action.

### F6 — 188 "Recording…" text — ~5.5px too low
App text band 303–309.5 vs design 297.5–310.2. **Next step:** raise the
recording text ~5.5px.

### F7 — 188 mask pill — 8.5px too tall
x (87–310.5), width (223.5) and fill (rgb(39,48,61)) all MATCH. Height is
58.5 vs the design's 50 (CSS y 486–544.5 vs 486–536). **Next step:** reduce the
mask pill height by ~8.5px.

### F8 — 190 segmented-tab underline — ~3px too high (residual)
The segmented header (For You / Connections / Campus) was re-added to UpHeader
with `margin-top: 38px`. The green underline now reads CSS 137.5–140.5 vs the
design's 140.6–143.1 — ~3px high. **Next step:** increase the seg-header
margin-top by ~3px, or move the underline down.

### F9 — 190 card / rings — close
Ring stroke rows read CSS 235–293 vs design 238.4–306.2. Card background
detection was not completed this round (the card appears light-filled).
**Next step:** confirm card fill and nudge rings down ~3–13px to close the gap.

### F10 — 191 tab labels / underline / rings — minor
Tab labels CSS 111–139.5 vs design 112–137 (MATCH). Underline CSS 139–142.5 vs
design 140.6–143.1 (~1.5 high). Rings CSS 160–222 vs design 152.8–220.6
(~4 low). **Next step:** nudge rings up ~4px; underline is within tolerance.

### F11 — 192 discard card — structural residual
Card `bottom` moved 14px → 1px. The card still holds three elements (action
button + action group + cancel) where the design shows a single ~56.5px
button. **Next step:** collapse the 192 card to one button matching the design
height, and confirm `.c07-disc-sheet` styling (the rule is not yet in
`create07Motion.ts`).

### F12 — 193 title cap — close
Title cap height reads ~11px vs the design's 12.8; subtitle pitch present.
**Next step:** bump the 193 title font/size to reach the 12.8 cap.

### F13 — 194 grid top — close
Grid top reads ~190–219 vs the design's 202.8. **Next step:** confirm the grid
top separator and align to 202.8.

### F14 — 194 list rows — minor
`box-sizing: border-box` added to `.c07-cm-row`. Row pitch is 53 (MATCH, design
623 / 676 / 733.6). Row tops read 626.5 / 680.5 / 733.5 — ~3–4.5px low.
**Next step:** nudge the row container up ~3–4.5px; the 203–623 gap above the
first row is the remaining structural question (possible missing section header).

### F15 — 194 "START SOMETHING" group head — applied
`.c07-cm-sheet .c07-cm-group-head` colour set to rgb(134,134,139), weight 400.
Grey-text bands confirmed present at CSS 283–293. **Applied;** visual confirm
pending on the next capture.

---

## Deliverables
- 7 comparison sheets: `comparison/design-vs-app/create/sheets/sheet_{186,188,190,191,192,193,194}.png`
- Rebuilt captures: `comparison/design-vs-app/create/app/<row>-<id>-{375,320}-{light,dark}.png`
- Combined PDF: `comparison/design-vs-app/design-vs-app.pdf` (rebuilt, 667 rows)
- Code: `src/components/Create07Screens.tsx`, `src/lib/create07Motion.ts`

## What's still open for the next round
F2, F3, F4, F6, F7, F8 (all small measured offsets), F9 (card fill confirm),
F10 rings, F11 (structural — single-button card), F12 (title size), F13 (grid
top), F14 (row offset + 203–623 gap). F1, F5 and F10's labels/underline are
done.
