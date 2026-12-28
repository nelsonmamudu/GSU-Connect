# Chapter 02 · Sign in & Sign up — the Door Book against the app

Rows 15–34 of the Book: the app-lock offer, the forgotten-password pair, the new-password
screen, the role picker and its three branches, the matric entry and its two error states, and
the details step. Captured through the signup door (`?signup=<state>`), one screen at a time, at
375 × 844 and 320 × 640, light and dark.

    CHROMIUM_PATH=/tmp/chromium LD_LIBRARY_PATH=/tmp/al2023/lib BASE=http://127.0.0.1:3020/ \
      node comparison/tools/signup/batch-rows.mjs 21        # rows 1–56, one id per line
    python3 comparison/tools/signup/splice.py <sheet> <l375> <d375> <l320> <d320> <out>

## What the row's design panel really is

`comparison/design-vs-app/signup/design/<n>-<label>.png` is a render of the frame markup in
`comparison/tools/signup/renderer/src/screens/*.tsx`, not a scan of the printed book:

    DESIGN_OUT=/tmp/ck/x node comparison/tools/signup/design2.mjs su-role
    # → byte-identical to comparison/design-vs-app/signup/design/21-su-role.png

That matters for every measurement in this chapter: the frame's DOM is the reference of record,
and an app screen can be checked against it element by element instead of against a guess at the
printer's resolution — but read the next section before turning any DOM number into a pixel.

## The design panels are cropped mock-ups — read this before measuring any row here

`comparison/tools/signup/renderer/shot.tsx` mounts the screen as
`<div class="gc" style="width:390px;height:844px"><Device>…</Device></div>`, and `Device`
(`renderer/src/kit.tsx`) is a **phone bezel**: `inline-block bg-[#1d1d1f] p-[10px]` wrapped
around the real 390 × 844 screen (`div.gc.relative.h-[844px].w-[390px]`). The device's own box is
therefore 410 × 864, with the screen's origin at (10, 10) inside it.

`comparison/tools/signup/design2.mjs` screenshots `#root > *` — the 390 × 844 outer wrapper, not
the device and not the screen. So every design plate in this book:

* carries **10 px of bezel and page background down its top and left edges**, and
* **loses the screen's outer 10 px on the right and 20 px at the bottom** (the last plate row is
  still bezel grey, `(33,33,35)`).

Measured, not inferred — the Dynamic Island, which the frame puts at (134, 11) size 122 × 34,
paints in `21-su-role.png` at CSS (144.5, 21.0) size 115 × 33.5: exactly +10 on both axes. The
step bar, which the frame's DOM puts at y 102, is at plate y 112; the foot, which the frame puts
at y 758, is at plate y 768. Plate coordinates = frame coordinates + 10, in both directions.

**Why this matters for the app.** An app capture is the raw viewport: the phone draws no bezel,
so `21-su-role-375.png` has origin (0, 0) and its step bar's plate row is its DOM row. Two
conventions are therefore possible, and they differ by 10 px:

| | app top inset | app foot inset | consequence |
|---|---|---|---|
| **frame coordinates** (used on row 21 from this pass) | 54, as `Page` sets | 34, as `Foot` sets | the app's screen is the Book's screen, 1:1, on a device; and it is the convention rows 1–4 and the approved row 5 already use |
| **plate pixels** (the chapter's rows 15–20 and 22–34) | 64 | 24 | the panel lines up with the *cropped* design panel in the sheet, and sits 10 px low on a real device |

The plate convention was never followed horizontally — those rows keep the frame's x 20 card
column, not the plate's 30 — so it aligns one axis and misaligns the other. Row 21 now uses the
frame's coordinates in both, which is what the app should ship and what chapter 01 was approved
on. Fixing the harness (screenshot the screen element, or size the wrapper 410 × 864) would make
the two agree, but that re-renders every design panel in the book, which this project's rules
forbid; it is a decision for the user, not a change to smuggle into a row.

## Round 35 — pass 3, row 21 `su-role` (Book page 21, "Sign up 1 · Who are you?")

Measured the way row 5 was: one shared 390 × 844 viewport, both sides in their own served face,
every element's computed box, fill, radius and tracking, plus the ink each text run actually
prints at device scale 2, and the line-by-line break of every wrapped run.

**What already matched before this pass:** the six step segments (x 20, 53.3 wide, 4 tall, 6 px
apart, one green `#00875A` over `rgba(120,120,128,.2)`), the card column (x 20, 350 wide, 12 px
gaps), the unselected card fill (`#EFEFF0` / `#1D1D1F` — the app's `.su-n` is the page's own
neutral, both themes), the selected card's dark fill (`#072217` under a 2 px green ring), the
white tiles inside the unselected cards, the copy word for word including the middle dots, and
the four roles' order with Student pre-selected.

**What differed, and the fix** — this screen was drawn one step larger than the frame at every
step, so the frame's numbers were put back into the `role` case of
`src/components/auth/SignupFlow.tsx`:

| element | Book's frame | app before | app now |
|---|---|---|---|
| page inset / nav | 54 over a 48 px row, inset 16 | 64 over 48, inset 20 | 54 / 48 / 16 |
| back chevron | 28 px, ink at x 8 | 26 px, ink at x 17 | 28 px, ink at x 8 (hit box still 44 pt) |
| "1 of 6" | 13 px | 16 px | 13 px |
| title | x 24 y 130, 32/700 on 35.2, −0.03em | x 20 y 138, 35 on 37.8, −0.022em | frame's, ink 298 against the frame's 311 |
| subtitle | x 24 y 173.2, 16 on 22, box 342 | 18 on 22 capped at 316 | frame's, line capped at 310 |
| cards | 350 × 101 / 80 / 80 / 101 at y 237.2 / 350.2 / 442.2 / 534.2, radius 24, p 16, gap 16 | 94 / 80 / 80 / 94, radius 20, p 14/12, gap 11 | frame's, to 0.1 px |
| mark tile | 48 at x 36, radius 16, 26 px glyph at x 47 | 52 at x 32, 28 px glyph at x 44 | frame's (glyph ink 26 × 26 at x 47 y 274.5 both sides) |
| card text | x 100, 18/600 on 27; 14 on 21 in a 214 column | x 95, 19 on 24; 15 on 20 capped 215/196 | frame's |
| selection circle | 24 at x 330 (flush, 16 from the card edge) | 22 at x 321 | 24 at x 330 |
| Continue | y 758 (foot inset 34), 350 × 52, label 17 | y 768, label 20 | frame's |

Three of those deltas were not in the Book's favour in the *captures*, which is how the row
looked wrong in the printed sheet:

1. **The title broke in two at 375.** At 35 px its ink was 336 against a 335 px column, so the
   panel read "Who are you at / GSU?" while the Book's page keeps one line. At the frame's 32 px
   the ink is 297.5 and it holds one line at 390 and 375.
2. **`read--only`.** An earlier round inserted U+00AD after the hyphen in "read-only" to force
   the Book's break. A hyphen is already a break opportunity, so the browser drew the soft
   hyphen's own glyph on top of the real one and the Applicant card printed a double hyphen.
   Removed; the plain hyphen breaks where the page breaks.
3. **The trailing circle floated.** The text column was capped at 215 px instead of being
   allowed to fill the frame's 214, which left the 24 px indicator 11 px short of the card's
   right padding — the dead gutter visible on all four cards.

Line breaks were held with widths, not markup: the DOM probe (the element's own computed font,
`width: max-content`) gives `This sets up your verified badge and` 258.7 / `…and what` 297.8 /
`…and what you` 326.1, so a 310 px cap inside the frame's 342 column prints the Book's exact two
lines; and `Matric number · reviewed in` 168.2 against `…in under` 207.4 means the frame's own
214 column would carry "under" up in our narrower face, so that line is held at 196.

**States, driven through the door:** the back chevron, all four cards and Continue all resolve —
back to the password screen the demo sequence comes from, Student and Continue to "2 of 6 · Your
matric number" (`su-id`, P#026, as the row's controls say), and Lecturer / Staff or office /
Applicant to P#022 / P#023 / P#024. The drawing's own tap table sends all four to `su-id`; the
registry's **INTENDED** note for P#022 says the Lecturer control is meant to go there and the
drawing just shows it without the tap, and the app follows the registry. The row's note "Tap a
card to select (haptic)" was not wired at all on this screen — the cards now call the app's
existing `haptic('light')`, which is a no-op in a browser and re-shot byte-identical.

**Not touched, with the reason** — deliberate differences for this row, on top of the two
book-wide ones (the frame's global `letter-spacing: -0.012em`, and the AA text roles):

- The frame's fills are `--accsoft` / `--fill` / `--card`; the app's `--brand-soft` composites to
  (227,242,236) against the frame's (224,240,235) in light — 3 units, invisible, and the same
  token the rest of the app tints with. Dark is exact: (7,34,23) and (29,29,31).
- The selected card's tick keeps the app's own construction (a filled disc with an inset ring and
  the app's `Check`) rather than the frame's filled `CircleCheck` with a background-coloured
  stroke. The box, size and position are the frame's; the glyph is the app's, as the icon rule
  requires.
- The app draws no fake status bar, island or home indicator, so the frame's 54 px page inset is
  reproduced as an inset rather than as chrome — the convention rows 1–14 were approved on.
- Rows 15–20 and 22–34 keep the chapter's plate-aligned chrome (64 px top, 20 px nav, 24 px foot)
  and their 20 px button labels. Two reasons they stay: those live in the shared `Screen` / `Btn`,
  so changing them moves twenty shipped panels while leaving their captures stale; and the chrome
  shift is the *only* part of the row 21 fix that comes from the plate-crop question above, which
  is the user's to settle before nineteen rows are re-shot on a new convention. The frame's chrome
  was therefore added as opt-in props defaulting to the chapter's current behaviour, used by this
  screen alone. Verified: rows 18 and 22 re-shoot **pixel-identical** to the committed files, and
  row 26's only difference is a 44-row band of animated text that reproduces between two runs of
  unchanged code.
- The type sizes the earlier rounds used (35 / 19 / 15 / 20) were not plate-crop compensation
  either — they were simply larger, so those are fixed per screen above rather than logged.

**Still open on this row, and why it stays:** at 375 the Applicant subtitle breaks after "in"
("Not admitted yet? Wait in / a read-only space") where the Book breaks after the hyphen, because
the capture's text column is 199 px against the frame's 214 and the line needs 201.5 — arithmetic
of a 375-wide capture against a 390-wide page, the same class of difference as row 5's 320 wrap.
At 320 the Book prints no frame at all, so the chapter's tighter reflow stands (28 px title, 42
tiles, all four cards above the foot). Both are measured, not assumed: the 320 pair changed only
by the 24 px indicator and the dropped soft hyphen.

## Round 36 — pass 4, rows 22–25 (`su-lecturer`, `su-staff`, `su-applicant`, `su-graduate`) and the row 5 door

Same method as row 21, and the same reference of record: **the frame's DOM at 390**, not the
plate's pixels (the +10/+10 crop above is why). `comparison/tools/signup/renderer/src/screens/
n01_access.tsx` builds all four rows from one factory — `formScreen()` in
`renderer/src/screens/helpers.tsx` — so one set of numbers governs the whole family:

| element | the frame (`kit.tsx`) | the app before this pass | now |
|---|---|---|---|
| `NavBar` | `h-[48px] px-4`, title `text-[17px] font-semibold leading-tight`, chevron `Back` 28 at x 8 | h48 px20, title 18/600 on 27, chevron 26 at x 17 | 17/600 on 21.3, chevron 28 flush at x 8 (`headerSize`, `backSize`, `backFlush`) |
| page inset | `Page` pt 54 | 64 | 54 |
| `Head` | `px-6 pt-2`, title 32/700 on 35.2 at −0.03em, sub 16/22 in the same 342 column | x 20, 35/700 on 37.8, sub 18/22 | 32/700 on 35.2 −0.03em at x 24, sub 16/22 |
| `Steps` | `mt-1` then `StepBar n=4 i=1` → y 184.4, two green | 193.6 (light row 22) | 184.4 |
| `Field` label | `mb-1.5 px-1 text-[13px] font-semibold` | 14/600 on 18, no inset | 13/600 on 19.5, 6 px below, 4 px inset (`frame` prop) |
| `Field` well | `h-[54px] rounded-[16px] bg-fill px-4 gap-3 text-[17px]`, icon 20 | px-7… 17, icon 22, value 18/22 | px-4 (icon ink x 36), icon 20, value 17/20 |
| `Field` hint | `mt-1.5 px-1 text-[13px]` | 15/20, sibling `<p>` 10 under (row 22) | 13/19.5, 6 under, inside the field |
| field pitch | `space-y-4` → 95.5 | 97 | 95.5 |
| `Note` (p.24) | `mx-5 mt-4 p-3.5 gap-2.5 rounded-[16px] text-[13.5px] leading-snug`, icon 18 | p-3, icon 22, text 15/19 | p-3.5, icon 18, 13.5/18.5 → 350 × 83.7 as the frame measures |
| `Badge` (p.25) | `px-2 py-[2px] text-[11px] font-bold uppercase tracking-wide` | px-11 py-3, 12/700, 0.02em | px-2 py-[2px], 11/700, 0.025em → 223.3 × 20.5 against 225.3 × 20.5 |
| `Btn` | `text-[17px] font-semibold` on 52 px, `rounded-full` | 20/600 | 17/600 |
| `Foot` | `bottom-[34px]` | 24 | `max(34px, env(safe-area-inset-bottom))` |

**What the old numbers printed** (these are the defects, all visible in the shipped 375 panels):
row 22's helper held **two lines** against the Book's one (15 px in 350 against 13 px); the
notice on p.24 was **100 px tall against 83.7** — a line taller — for the same reason; every
title was 3 px large and 4 px out of the page's column; the chevrons sat inset 9 px from the
frame's ink; the wells' marks started a pixel late at x 37; and `Continue`/`Send confirmation
link` carried 20 px type where the Book sets 17.

**Measured after the fix.** Element by element at 390, both themes: every box agrees with the
frame to ≤ 1 px — nav title 161.2/67.3 (frame 160.8/67.4), title 24/110 342 × 70.4, labels
208.4 / 303.9 / 399.4 with the wells at 233.9 / 329.4 / 424.9, hints at 484.9, the notice at
476.9 × 83.7, the badge at 20/498.9, `Continue` at 20/758 350 × 52 fs 17. Sampled surfaces are
the same colour to the byte: well `(239,239,240)` light and `(29,29,31)` dark, notice
`(235,234,250)` / `(15,15,31)`, badge `(230,230,249)` / `(19,18,38)`, page `255,255,255` /
`0,0,0`. Aligned against the Book's own panels (offset −10/−10 CSS, the crop) the app@390 plates
differ by **5.99 / 4.36 % (p.22), 5.35 / 3.72 % (p.23), 8.24 / 6.56 % (p.24), 5.83 / 4.04 %
(p.25)** of pixels over 14, and every residual band is a text row — the accepted face
difference — plus the status bar and home indicator the app deliberately does not print. No
band falls on a box edge, which is what a geometry error would look like.

**A real dark-mode defect, fixed here.** The chapter's indigo (`--indigo`) has no dark value in
`src/styles/tokens.css` — the file defines `#5856d6` once — while the frame lifts it to
`#7d7aff` in `.dark`. On the app's black page `#5856d6` is **3.7:1**, an AA failure; `#7d7aff`
is 6.1:1. The fix is scoped to the chapter (`.su-indigo`, `.su-indigo-12`, `.su-indigo-15` in
`NEUTRAL_CSS`, the pattern the chapter already uses for surfaces that need both themes) because
the token is also used by `src/components/feed/ReshareSheet.tsx:216` and
`src/components/shell/PulseView.tsx:606`, rows in chapters this pass must not disturb. Lifting
the token itself stays **open** until those rows are reviewed.

**The row 5 door.** The Book's `auth-welcome` taps say Create account → `su-role`, and pass 3
found the review door going nowhere (`ScreenDoor` passed `noop`). `?screen=getstarted` now walks
Create account → `?signup=role` ("Who are you at GSU?"), I already have an account →
`?screen=signin&auth` ("Welcome back") and Just looking around → `?screen=guest-home`, verified
by driving all three in Chromium. Row 5's four captures were then **re-shot through the new
wiring** (`node comparison/tools/signup/batch-rows.mjs 5`, into a scratch directory) and are
**pixel-identical to the shipped files — 0.000 % over threshold, maximum channel delta 0 on all
four**, because a click target is not paint. No row 5 tile was recut for the site patch. The **live** launch still sends Create account to `AuthScreen`'s details step ("Your
details · STEP 1 OF 3 · Student/Staff toggle"): the real form owns validation, the Turnstile
challenge and the submit path, so pointing it at the Book's four-role picker is a product change,
not a pixel fix, and it is recorded here as a deliberate difference awaiting the user's call. The
same one-line door wiring is *not* applied to rows 6 and 7 (`Join`, the guest gate sheet) — those
rows are outside this pass, and their buttons are still `noop` in the review door.

**Collateral, proved not assumed.** Fifteen rows that share `Screen`, `Field` or `Btn` were
re-shot on the pre-change code and again after it (18, 20, 26–29, 31, 33, 35, 40, 42, 43, 45, 46,
49, 50). The pre-change shoot reproduced all sixty committed plates at **0.000 %**, so the
pipeline is stable; after the change every one of those rows is byte-identical except a 1 px
caret hairline at ≤ 0.011 % (rows 18, 26 — blinking text cursor, and it reproduces between
identical runs of unchanged code). Two genuine round-35 regressions surfaced and were fixed in
this pass:

* `Screen`'s count wrapper got `lineHeight` in round 35 to seat "1 of 6"; rows 45 and 50 pass a
  *button* as the count, so their Save/Copy controls moved. The leading is now gated to string
  counts, and both rows' four captures returned to **0.000 %**.
* `letterSpacing: narrow ? undefined : '-0.03em'` **overrode** the spread instead of leaving it
  alone — React drops `undefined`, so at 320 the chapter's own −0.022em vanished. All five
  affected titles (rows 21–25) now use `...(narrow ? null : { letterSpacing: '-0.03em' })`. Row
  21's 375 pair is byte-identical after the fix and its 320 pair, which had shipped with the
  leak, moved 1.27 %; rows 22–25's 320 light captures are byte-identical.

**Capture and tile deltas.** 375 pair: p.22 13.9 %, p.23 13.4 %, p.24 21.9 %, p.25 15.2 %
(the fix). 320: light identical, dark 1.5 % / 2.4 % on p.24 and p.25 (the indigo lift). Sheets
were re-spliced with `splice.py`, whose self-test (the old quad must reproduce the committed
sheet byte-for-byte) passes for all five rows and whose two design panels are pixel-identical to
HEAD's. The site patch carries the 16 tiles for the four ids and 16 `pictures.sha256` lines,
nothing else; base `b28f0e2` (pass 3 landed), reference commit `48b5422`, `git apply --check`
clean and the applied tree byte-equal to that commit.

**Still open in this chapter.** The plate-vs-frame coordinate convention (above) — rows 15–20 and
26–34 still sit on plate coordinates, 10 px low, and this row family is now on frame coordinates;
rows 26–34 and 15–20 have not been measured against the frame DOM; the global dark `--indigo`;
the live sign-up's missing role step; and `ScreenDoor` rows 6–7's inert doors.
