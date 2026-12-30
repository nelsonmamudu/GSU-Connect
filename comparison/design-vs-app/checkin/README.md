# Chapter 13 — class check-in, student side (383, 387, 388, 389)

Captured from the running app with a mocked backend (`/tmp/shot-checkin.mjs` and
`/tmp/shot383-flag.mjs`).

| # | File | Design | What changed |
|---|------|--------|--------------|
| 01 | `01-campus-tile-light` | 383 | The card in its resting state. |
| 02 | `02-checkin-prompt-light` | 388 | Location pre-prompt, asked once and only here. |
| 03 | `03-checkin-entry-light` | 388 | One course name (in the *Live now* card), six cells, no green button, no countdown line, no footer. |
| 04 | `04-checkin-wrong-light` | 388 | The red boxes and the red line; the digits stay and the boxes shake. |
| 05 | `05-checkin-success-light` | 387 | Solid green squircle with a white tick, one meta line, Done pinned to the bottom. |
| 06 | `06-checkin-far-light` | 389 | Orange squircle, white pin, distance in the meta line, *Okay* at the bottom, and the *I'm in class. Why is this?* link. |
| 07–08 | `0{7,8}-checkin-entry-*` | 388 | Dark, and 320 px. |
| 09 | `09-campus-tile-dark` | 383 | |
| 10 | `10-checkin-far-320` | 389 | |
| 11–12 | `1{1,2}-checkin-success-*` | 387 | Dark, and 320 px. |
| 13 | `13-attendance-383-flagged` | 383 | The amber *Flagged* tag, on that one class row inside the expanded list only — never on the card face. |

The streak chip and the *+10 pts* chip only draw from real data: the chip hides at
zero and the points chip needs the `streaks_points` switch on.

The lecturer half of the story — the start sheet, the live code, roster and flagged
rows, the end dialog, the reports (386/395) and the warning confirm — is in
`lecturer/`, and projector mode (394) in `projector/`. Each folder has its own README
with the same 375 / 320, light / dark coverage.

The deploy now sends `Permissions-Policy: geolocation=(self)` (it used to be
`geolocation=()`), and `AndroidManifest.xml` declares `ACCESS_FINE_LOCATION` and
`ACCESS_COARSE_LOCATION`; the lecturer README explains why, and that those manifest
entries only apply to the next release build.

## Round 33 — these fifteen panels could not be re-shot, and that is the honest state

The font-stack fix (`8d6d7fb`) means every app capture taken before it shows the platform
default rather than Instrument Sans, and this chapter's fifteen panels (`380.png` … `395.png`,
plus the `lecturer/` and `projector/` folders) were taken on 2026-12-27. They were captured by
`/tmp/shot-checkin.mjs` and `/tmp/shot383-flag.mjs`, which were scratch files: neither is in
the repository, so there is nothing to re-run, and each file is a single atlas-numbered frame
rather than the 375/320 × light/dark quad the other chapters' sheets and tiles are built from.

They are therefore still pre-fix in the book and in the side-by-side site. The way to finish
this chapter is a real door — `comparison/tools/checkin/batch-checkin.mjs` against the mocked
backend, one entry per state in the tables above — not a crop, a resize or a design sheet. The
book-wide tally is in `comparison/design-vs-app/recapture-2026-12-28.md`.
