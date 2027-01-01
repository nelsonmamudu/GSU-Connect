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

## Departures and open notes

- **Row 377 (office-student-page):** the inline New complaint form is removed per D-033. The page has the three tiles and Your open requests; the tiles open the request, complaint (with the anonymous switch) and lost-and-found sheets.
- **State-matrix rows** (342, 371, 373, 378 and the two-row 377 board) show the drawn composition from the design frame; controls on the row switch tabs where the design draws tabs (354, 368, 378, 376, 356, 349, 350, 372).
- **Row 334 class-radar:** each row opens the radar sheet; the sheet's four one-tap posts and Clear show the Design's toasts.
- **Actions whose target is in another chapter** (Check in, Class chat, Share sheet, lecturer profile, exam office chat) show a plain toast instead of leaving Chapter 12; those targets live in chapters not in this branch.
- **Icons:** the atlas uses a few icon names this repo does not ship; the nearest repo icon is used (BookOpen for library, FileText for file-question, Briefcase for wallet, XCircle for CircleX, etc.).
- Avatars are initials, as this repo requires.
- **Row 353 emergency-student** and **370 focus-timer** are always dark, matching the frames.
