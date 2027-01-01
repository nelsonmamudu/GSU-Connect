# Chapter 12 — Campus Hub (design 333–379)

44 design rows (The Door Book rows 333–379, flow `campus`; rows 336–338, voice calls, are excluded). All 44 are built in one lazy chapter view, captured at 375 and 320 in light and dark, and every row has its six-panel sheet rebuilt in `sheet/`. Every row had a design plate rendered from the atlas renderer, so no row was built without one.

- Branch: `code/ch12-campus`, cut from `bf7b4b04`.
- Design plates: `campus/design/<row>-<id>{,-dark}.png` (88 files, rendered from the atlas).
- App plates: `campus/app/<row>-<id>-{375,320}{,-dark}.png` captured by `comparison/tools/campus/batch-campus.mjs` through the chapter's own `?campus12=<id>` door, signed in as the local double's founder persona.
- Sheets: `campus/sheet/<row>-<id>-sheet.png` (design, design dark, 375, 375 dark, 320, 320 dark; built with `comparison/tools/signup/sheet.py`, panels do not overlap).

## What changed in the app

| File | Change |
| --- | --- |
| `src/components/Campus12ChapterView.tsx` (new) | All 44 screens in one lazy chunk, internal back stack, Android hardware back and toasts. |
| `src/components/Campus12Base.tsx`, `Campus12ScreensA.tsx`, `Campus12ScreensB.tsx` (new) | Shared primitives (initials avatars, rows, badges, sheet, toggles) and the 44 screens. Repo icons only. |
| `src/lib/campusDoor.ts` (new) | The 44 ids, 22 Campus-tab rows, parent map and the `?campus12=<id>` door. CSS-free so the eager shell reads the door only. |
| `src/lib/campusMotion.ts` (new) | Chapter page transition and the chapter's stylesheet injected by the lazy chunk, so first-load CSS adds 0 B. |
| `src/components/shell/MainShell.tsx` | Reads `?campus12=<id>`, lazy-mounts the chapter, hides the stage and pushed layer, keeps the real Campus tab bar only on the rows the frames draw with it, removes `?campus12=` on close. |
| `comparison/tools/campus/batch-campus.mjs` (new) | Capture driver for rows 333–379: app plates, design plate copy, six-panel sheets, duplicate-375-light check. |
| `comparison/design-vs-app/build.py` | 44 CURATED rows for Chapter 12. |

Existing code that works is kept untouched: `CampusView.tsx`, `campus.css`, `campusPhase4.ts`, `HomeCampusStream.tsx`, `campusCache.ts`, `campusEngagement.ts`, `campusSchedule.ts`. Nothing was redesigned outside rows 333–379. No production data or SQL; no migration.

## Switches

Every Campus Hub switch stays on. The chapter rows open behind the `?campus12=<id>` door; no new switch was added or turned off.

## Review pass fixes (10 faults)

- Row 370 focus-timer: header now draws the X close only; the back chevron is gone.
- Row 353 emergency-student: the chapter draws its own rounded warning triangle (exclamation mark) and uses it. The same glyph replaces the info circle in the warning bars of rows 345, 366 and 379.
- Row 367 library-upload-done: the glyph inside the green rounded square (104 px, radius 30) is now the design's cloud with an up arrow, drawn as our own `DsCloudUpload` in `src/components/system/icons/index.tsx` (24 grid, 2 stroke, size 51). The earlier generic upload arrow is gone from this row.
- Row 364 library-home: the header glyph is the repo Bookmark icon (the old glyph rendered like a `#`); the file list scrolls in its own area above a reserved bottom zone, so the Upload button never sits on a card at 320 or 375.
- Rows 374 and 375 at 320: the Campus tab bar no longer minimises on Chapter 12 rows, so all five items (Home, Explore, Create, Chats, Campus) stay visible, the same as the other tab rows.
- Row 341 class-add: the sheet grows to 92dvh so the Import button fits; its label stays on one line and is fully visible at 375 and 320.
- Row 358 pq-answers: the Marked correct badge wraps inside the card at 320.
- Row 352 notice-attachment: nav titles truncate with an ellipsis before the right-side icons.
- Row 340 timetable-day: the time rail uses the compact one-line `8:00–9:40` form with a wider rail (66 px).
- Row 372 deals-list: cards use CSS photo placeholders (gradient scenes with a highlight), the same stand-in style the other chapters use; no real photos are bundled.

## Departures and open notes

- **Row 340 (timetable-day):** the time rail shows the compact one-line form `8:00–9:40` with a wider rail. The design plate stacks start and end on two lines; review asked for one line, so this is a logged departure from the plate.
- **Row 372 (deals-list):** photo thumbnails are CSS gradient placeholders, not real photos; the design uses camera photos.
- **Row 364 (library-home):** the top-right circle uses the repo Bookmark icon, where the design plate draws an open-folder glyph that this repo's icon set renders poorly.
- **Rows 345, 366, 379:** the warning bars use the chapter's own rounded warning triangle instead of the repo info glyph, matching the design's triangle.

- **Row 377 (office-student-page):** the inline New complaint form is removed per D-033. The page has the three tiles and Your open requests; the tiles open the request, complaint (with the anonymous switch) and lost-and-found sheets.
- **State-matrix rows** (342, 371, 373, 378 and the two-row 377 board) show the drawn composition from the design frame; controls on the row switch tabs where the design draws tabs (354, 368, 378, 376, 356, 349, 350, 372).
- **Row 334 class-radar:** each row opens the radar sheet; the sheet's four one-tap posts and Clear show the Design's toasts.
- **Actions whose target is in another chapter** (Check in, Class chat, Share sheet, lecturer profile, exam office chat) show a plain toast instead of leaving Chapter 12; those targets live in chapters not in this branch.
- **Icons:** the atlas uses a few icon names this repo does not ship; the nearest repo icon is used (BookOpen for library, FileText for file-question, Briefcase for wallet, XCircle for CircleX, etc.).
- Avatars are initials, as this repo requires.
- **Row 353 emergency-student** and **370 focus-timer** are always dark, matching the frames.
