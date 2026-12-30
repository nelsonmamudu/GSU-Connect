# The Door Book — the design source of truth for GSU Connect

This is a verbatim copy of the handover package known as **The Door Book**, generated
2026-12-27 from the 667-screen design set, the app blueprint and the 298-page
design-vs-app PDF. It is kept in the repository because the PDF rows and the app code
are now measured against it: **where this book and the build disagree, the book wins**,
unless following it would break a house rule (one real state at a time, real data, never
hide an action).

Provenance: cloned from `https://github.com/nelsonmamudu/Temp` (branch `main`, the
archive `fix-missing-design-files.zip`) into `/tmp/db`, and copied from
`/tmp/db/pkg/docs/handoff` plus `pkg/scripts/handoff/frames/door-specs.json`. Nothing
here was authored in this repository, and nothing here was edited after the copy — read
it as an external source, and put corrections in the row notes of
`comparison/design-vs-app/`, not in these files.

## What is in here

| Path | What it is |
| --- | --- |
| `00-START-HERE.md` | The twelve rules, the precedence order (§G) and the note format (§F). Read first. |
| `01-shell-and-navigation.md` | Tab dock, header, sheet behaviour, system insets. |
| `02-doors.md` | Every screen and the doors that reach it. 191 screens had no inbound tap. |
| `03-required-wiring.md` | The wiring table. 195 of its 570 rules never fire in the build; the control is still built. |
| `04-splits.md` | Multi-scenario frames classified STATE-MATRIX / VARIANT-SET / SEPARATE / REFERENCE. |
| `05-design-fixes.md` | Design faults D-001…D-041. These are the book correcting itself. |
| `06-agent-corrections.md` | A-001…A-016, corrections to earlier agent claims. |
| `07-not-designed.md` | U-001…U-02x: behaviour the app needs that no frame draws (U-020 is the outbox limits). |
| `08-switches.md` | The 22 launch switches, the 4 that are on at launch, and the 28-link guard list. |
| `09-tokens.md` | The one token table. Contrast ≥ 4.5:1. `--l2` is changed by D-012. |
| `11-implementation-guide.md` | How to build and prove a door. Frames are 390×844; proof is captured at 390, 375 and 320, light and dark. |
| `12-decisions.md` | DEC-01…DEC-20. Each is reversible; DEC-06 is the Moment rail ring, DEC-13 the ≤350 px control collapse, DEC-14 the frame target, DEC-17 the launch switches, DEC-20 the grades. |
| `14-screen-registry.md`, `screen-registry.{json,csv}` | The canonical screen list. **Slugs are canonical** — `P#` is a PDF row number, `A#` an atlas number, and 662 of 667 differ. |
| `15-door-controls.md`, `specs/door-specs.json` | The 30 door controls, with geometry, states and doors. Rows 110 (`feed-order`) and 199 (`moment-mine-play`) come from here. |
| `door-frames/*.jpg` | The 28 door frames — screens with no inbound tap in the design. |
| `frames/*.jpg` | Reference renders used to read geometry. |
| `old-app/*`, `old-app-matches.*` | The old-app references. Where a row is WEAK or NONE there is no old-app reference, so a "built to design" note there is about the design only (DEC-20). |
| `door-book.json` | The whole book in machine-readable form: `meta`, `stats`, `flows`, `screens`, `designFixes`, `agentFixes`, `gaps`, `shell`, … |
| `chapters/NN-*.md` | The per-chapter detail. `04-home.md` and `05-*.md` drive this pass. |

## Standing notes from this repository

- The `built=False` flags in `door-book.json` are stale for screens this branch has since
  built; check the code before treating one as a gap.
- Geometry claims in a row note must be measured off a capture, not off the frame's own
  numbers, because the shipped stylesheet is at its 42.0 KB budget cap: frame-exact sizes
  that have no utility class are set inline, and the note says which numbers are the
  book's and which are the app's.
- Launch switch values are never changed to make a capture pass. `sponsored_posts` (row 95)
  stays dark at launch and is named in that row's note when it is captured with the switch on.
