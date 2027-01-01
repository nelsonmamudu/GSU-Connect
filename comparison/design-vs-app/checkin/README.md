# Chapter 13 — Class Check-in (rows 380–395)

16 design rows (The Door Book rows 380–395, flow `checkin`). All 16 are wired to the existing Chapter 13 screens in one lazy chapter view, captured at 375 and 320 in light and dark, and each row has its six-panel sheet rebuilt. Every row has a design plate rendered from the atlas renderer.

- Branch: `code/ch13-checkin`, cut from `bf7b4b04`.
- PR covers rows **380–395** (all 16). Chapter 12 (rows 333–379) is untouched.
- Design plates: `checkin/design/<row>-<id>{,-dark}.png` (32 files, rendered from the atlas at 390×844 @2).
- App plates: `checkin/app/<row>-<id>-{375,320}{,-dark}.png`, captured by `comparison/tools/checkin/batch-checkin.mjs` through the chapter's own `?checkin=<id>` door, signed in as the local double's founder persona.
- Sheets: `checkin/sheet/<row>-<id>-sheet.png` (six panels: design light, design dark, 375, 375 dark, 320, 320 dark), built by the same driver with `comparison/tools/signup/sheet.py`.
- Row 381 also has three extra state plates: `app/381-checkin-states-{closed,checked-in,offline}-*`.

## What changed in the app

| File | Change |
| --- | --- |
| `src/lib/checkinDoor.ts` (new) | The 16 ids, the 6 tab-bar rows, the parent map and the `?checkin=<id>` door. CSS-free so the eager shell reads the door only. |
| `src/components/CheckinChapterView.tsx` (new) | Lazy chapter view that mounts the existing Chapter 13 screens with the frame's fixture, one state per screen, and adds `data-checkin-pane="<id>"` for the capture driver. No new visual components. |
| `src/components/shell/MainShell.tsx` | Reads `?checkin=<id>`, lazy-mounts the chapter, hides the stage, keeps the real Campus tab bar only on the 6 rows the frames draw with it, restores the previous tab on close and removes `?checkin=` from the URL. |
| `src/components/checkin/StudentCheckinPages.tsx` | 383 gets its back chevron as the design draws it; 381's title/line card kept the design wording; 387 chips stay on one line at 320. |
| `src/components/checkin/LecturerCheckinPages.tsx` | Roster present rows show the gold `GPS` pill for a location-flagged check-in; the flagged rows tighten at 320 so names and reasons stay whole. |
| `src/components/checkin/AttendanceReports.tsx` | A past session with nobody checked in reads `CSC 205 · nobody checked in yet`, as the design writes it. |
| `src/components/checkin/CheckinKit.tsx` | Small buttons (Accept/Refuse, warning/shout-out) step down one size below 360px. |
| `src/components/checkin/CheckinProjector.tsx` | The 84px code steps down to 60px below 360px so it fits 320. |
| `comparison/tools/checkin/batch-checkin.mjs` (new) | Capture driver for rows 380–395, with 381 variants and sheet rebuild. |
| `comparison/design-vs-app/build.py` | CURATED rows for all 16 Chapter 13 rows use the new sheets. |

Budgets unchanged on first load: see `npm run check:budget` (limits 200 KB JS / 42 KB CSS; no ceiling raised). No migration, no production data and no SQL changed. The `class_checkin` switch is on.

## Approved rules kept

- Lecturer-only sessions: only the lecturer start/live/roster pages exist; the student code page has no start control.
- Rotating 6-character code every 20 seconds: `classCheckinHelpers.ts` and the projector derive the code from the session secret on the 20-second step.
- Optional GPS flag: the lecturer start pages carry the GPS check switch; a far check-in is recorded and flagged, never blocked.
- Location permission is asked only at check-in: no prompt on mount or on Campus.
- Late cutoff is the class start minute: unchanged in the attendance maths.

## Departures logged

1. **Door only.** Every row opens through `?checkin=<id>`; the chapter view mounts the shipped components beside the live app. The live CampusView and CheckinLecturer wiring is unchanged and keeps working.
2. **Mock has no check-in RPCs.** The local Supabase double does not serve the check-in functions, so the door mounts the existing screens with the frame's fixture data. Nothing is written to any database.
3. **381 is four pages, not one.** The design draws the four-card family on one frame; the Book splits it into four scenarios. A student sees one state at a time. The primary plate is No class now; the other three are captured separately (`app/381-checkin-states-<variant>-*.png`, door `?checkin=checkin-states&variant=closed|checked-in|offline`).
4. **OS keyboard is not drawn.** Rows 380 and 388 focus the code field so a real device opens its keyboard; the headless browser shows no keyboard, where the design frame draws one.
5. **Avatars are initials.** Roster, flagged, reports and summary avatars are the app's initials discs; the design uses student photos.
6. **Flag reasons are the real ones.** The design's flagged row 'Code was old' is not a flag the backend records. The app shows the real reasons: distance in metres, Phone offline, Second device.
7. **383 attend count follows the maths.** 5 of 7 needs one more class to reach 75%, so the app says 'attend 1 more'; the design prints 'attend 2 more'.
8. **381 offline copy.** The design promises a queued code; the app has no offline queue, so the line says a connection is needed.
9. **392 background.** The design puts the alert over skeleton rows; the app puts the same alert over the real roster behind the scrim.
10. **394 QR and code.** The QR is a real, scannable code (the design draws a placeholder glyph). The code is 60px at 320 to fit the screen where the design's 84px overflows at 390.
11. **380/388 tile row.** The design frame overflows past six tiles to a partial seventh; the app draws the six tiles of the real 6-character code.
12. **Roster GPS pill.** Row 393's design marks one present row with a gold `GPS` pill; the app shows `GPS` for a location-flagged record and keeps `Late` for a late record. The Book prose calls it the late mark; both are drawn from real record fields.

## Rows

| Row | Id | Name | Verdict | Result | Notes |
| --- | --- | --- | --- | --- | --- |
| 380 | `checkin-student` | Check-in · enter code | NEW | Ported | Live card, six tiles, 20 s timer, outcomes strip. Keyboard is OS-only. |
| 381 | `checkin-states` | Check-in · no class, already in, closed, no network | REBUILD | Changed | Four single-state pages; primary plate no-class plus three variant plates. |
| 382 | `checkin-why` | Check-in · why is this? | NEW | Ported | Gold 380 m box, 150 m rule, two rows, ask-lecturer foot. |
| 383 | `attendance-mine` | My attendance | NEW | Changed | Course cards with tone bar; back chevron added. 'attend 1 more' follows real counts. |
| 384 | `lect-class-pick` | Lecturer · choose class and time | REBUILD | Ported | Compact chooser, no tab bar. |
| 385 | `roster-flagged` | Lecturer · Flagged and Absent lists | NEW | Changed | Flagged rows fit 375/320; Accept/Refuse chips; real flag reasons. |
| 386 | `attendance-export` | Lecturer · reports, one student | EXTEND | Changed | Zero-present session reads 'nobody checked in yet'. |
| 387 | `checkin-success` | Check-in · success | REBUILD | Changed | 10-class streak and +10 pts chips; chips stay one line at 320. |
| 388 | `checkin-wrong` | Check-in · wrong code | EXTEND | Ported | Red ringed tiles, red info line; keyboard is OS-only. |
| 389 | `checkin-gps` | Check-in · outside class area | NEW | Ported | Orange pin-off hero, Okay, why link. |
| 390 | `checkin-lecturer-start` | Check-in · lecturer start | REBUILD | Ported | Class and Verification groups, switches, Start session, tab bar. |
| 391 | `checkin-lecturer-code` | Check-in · live code | REBUILD | Ported | 300 px ring, 58 px code, New code in 12s, 62 of 128 pill. |
| 392 | `checkin-end-confirm` | Lecturer · end this session? | EXTEND | Changed | 290 px alert over the roster; scrim hides the tab bar. |
| 393 | `checkin-roster` | Check-in · live roster | REBUILD | Changed | Roster · 62 with End, segments, times, gold GPS pill. |
| 394 | `checkin-projector` | Check-in · projector mode | NEW | Changed | Black page, green code, real QR, 12s line; code fits 320. |
| 395 | `checkin-summary` | Attendance summary | KEEP | Ported | 86% average card, 8 bars, LOW/WATCH rows. |

## Verify

```
node comparison/tools/checkin/batch-checkin.mjs all
npm run lint
npm run build
npm run check:budget
npm run test:signin && npm run test:gates && npm run test:explore-discovery && npm run test:campus-tools && npm run test:timetable && npm run test:campus-notices && npm run test:prototype-alignment && npm run test:class-checkin
```

## Open

- Wiring the door rows into the live app beyond the existing CampusView and CheckinLecturer entries is unchanged.
- A real check-in backend pass against the mock RPCs was not possible; the SQL functions stay as they are.
- Cross-chapter links wait for the chapters that own their targets.
