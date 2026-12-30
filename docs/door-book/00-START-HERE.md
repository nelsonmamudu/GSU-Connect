# GSU Connect · The Door Book
*Generated 2026-12-27. Source: 667 design screens, the agent's PDF "Design against the app" (298 pages), the architecture blueprint.*

This book answers one question for every screen: **how do I get in, where does each control go, and what is missing?**

## The 12 rules (read these, then use the chapters)
1. **Name screens by slug** (`state-camera-denied`), never by number. There are two numbers (D-001): **P#** = the PDF row, **A#** = the atlas number. 662 of 667 differ. `crosswalk.csv` maps all three.
2. **Doors.** 191 of the 667 screens have no inbound tap in the prototype. All 191 now have a documented way in (`02-doors.md`). Kinds: LAUNCH, STATE, GESTURE, VARIANT, DOOR (add a control), TRIGGER, INTENDED (wiring table already says so), FLAGOFF, REFERENCE, PLATFORM, OUTSIDE.
3. **Required wiring.** 195 of 570 wiring rules never fire in the drawing (125 navigation). The control is drawn as a plain chip; build it as a tap anyway (`03-required-wiring.md`).
4. **Frames that hold several scenarios** are listed with how to build them (`04-splits.md`): STATE-MATRIX (one route, several states), VARIANT-SET (one component, several kinds), SEPARATE (split into real screens), REFERENCE (component sheet, no route).
5. **Design faults** I found and fixed are D-001 to D-041 (`05-design-fixes.md`).
6. **Agent corrections** A-001 to A-016 (`06-agent-corrections.md`).
7. **Not designed yet**: 24 items with written specs (`07-not-designed.md`).
8. **Switches**: 22 switches, 4 on at launch (events added, ON). 28 links from always-on screens lead into dark screens and each needs a guard (`08-switches.md`). The 18 screens of a dark feature that had no switch now have one written in (DEC-11).
9. **Tokens** are one table (`09-tokens.md`). Build from tokens, never from sampled pixels. Contrast must be >= 4.5:1; the design's own --l2 failed, so it changed (D-012).
10. **Frame** = 390x844 CSS px. Capture proof at 390, 375 and 320, light and dark.
11. **Verdicts**: `10-verdict-audit.md` lists rows whose verdict contradicts their own note. Build order and definition of done are in `11-implementation-guide.md`; every decision made for you (DEC-01 to DEC-20) is in `12-decisions.md`.
12. **Where a prototype tap and a description disagree, the wiring table in this book wins**; where this book and a drawing disagree, this book wins. Anything I changed is in D-xxx; nothing else changed.

## Numbers
| What | Count |
|---|---|
| Screens / chapters | 667 / 22 |
| Verdicts in the PDF | EXTEND 50, FLAG 93, KEEP 5, NEW 425, REBUILD 94 |
| Rows with a "built to design" note | 92 |
| Rows whose middle cell names an old app screen | 99 |
| Rows whose middle cell is now a build screenshot | 105 |
| Screens with no inbound tap | 191 (DOOR 30, FLAGOFF 4, GESTURE 11, INTENDED 35, LAUNCH 1, OUTSIDE 3, PLATFORM 4, REFERENCE 7, STATE 50, TRIGGER 33, VARIANT 13) |
| Wiring rules that never fire | 195 of 570 |
| Dead-end screens (no Back, no door) | 20 |
| Multi-scenario frames | 102 (all checked against the frame: 48 by hand in round 1, 54 in round 2; see `16-scenario-check.md`) |
| Always-on screens linking into dark screens | 28 |
| Cross-references inside descriptions | 68 |

## Files
`01-shell-and-navigation.md` · `02-doors.md` · `03-required-wiring.md` · `04-splits.md` · `05-design-fixes.md` · `06-agent-corrections.md` · `07-not-designed.md` · `08-switches.md` · `09-tokens.md` · `10-verdict-audit.md` · `11-implementation-guide.md` (build order, definition of done, how to code each door kind) · `12-decisions.md` (all decisions, DEC-01 to DEC-20) · `13-old-app-matches.md` + `old-app-matches.csv/.json` + `old-app/*.webp` (the 99 matches, graded) · `14-screen-registry.md` + `screen-registry.csv/.json` (one kind per screen) · `15-door-controls.md` + `door-frames/*.jpg` (the 30 added controls drawn on their parent frames; data in `scripts/handoff/frames/door-specs.json`) · `16-scenario-check.md` + `frames/*.jpg` (the 54 checked frames) · `crosswalk.csv` · `chapters/NN-*.md` (every screen) · `door-book.json` (everything, machine-readable).

## What I could not verify
* (Round 2) The side-by-side site, the design source and the PDF were all opened and rendered. The 99 old-app matches are graded EXACT / SHARED / CLOSE / WEAK / NONE in `13-old-app-matches.md`. Every pair was looked at as a rendered side-by-side picture of about 150x325 px per phone, which is enough for title and layout and not enough for small text. 13 codes were changed after a second look.
* The agent's PDF is text plus screenshots. I read all text; I looked at sample pages of the screenshots. "Built" status comes from the agent's own notes, not from running its app.
* Old-app screens: see `13-old-app-matches.md` and `old-app-matches.csv` (slug, code, file, URL, grade).
