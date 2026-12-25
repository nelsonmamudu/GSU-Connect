# Chapter 13 — lecturer side (screens 384, 390, 391, 392, 393) and the admin screen

Captured from the running app with a mocked backend (`/tmp/shot-lecturer.mjs`), the
same harness pattern as the rest of `comparison/design-vs-app`.

| # | File | Design | What to look at |
|---|------|--------|-----------------|
| 01–03 | `0{1,2,3}-start-*` | 384 / 390 | Class list from the real assignment table, "Open for", the rotating-code row (on, not switchable — the server always rotates), GPS check with the editable radius, and *Start session*. 03 is 320 px. |
| 04–06 | `0{4,5,6}-live-*` | 391 | The 20 second ring, "New code in Ns", the live count card, and the flag shortcut. |
| 07–09 | `0{7,8,9}-roster-*` | 393 | Present / Flagged / Absent with counts, timestamp per row, *Add a student by hand*. |
| 10–11 | `1{0,1}-flagged-*` | 393 | The flagged rows: what the flag was (far, location off, second device), distance, then *Accept* or *Refuse*. Refusing the record removes it. |
| 12–13 | `1{2,3}-end-*` | 392 | "End this session?" with the real counts, *Keep open* and *End now*. |
| 14–16 | `1{4,5,6}-courses-*` | admin | "Courses and lecturers": the department's assignments with *Remove*, then code, level and the staff picker. 16 is 320 px. |

Not built yet, by instruction: 394 (projector) and 386/395/385 (the rest of the
lecturer story).
