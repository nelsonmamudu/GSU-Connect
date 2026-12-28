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
