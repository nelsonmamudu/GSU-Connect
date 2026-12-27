# 12 · Decisions register (DEC-01 to DEC-20)

Every decision that was made for Nelson, in one table, with the way to reverse it. "D-xxx" is a design fault (05), "A-xxx" an agent correction (06), "U-xxx" a not-designed item (07), "DEC-xx" is a decision in this file. Nothing in the app may depart from a DEC line without changing the line first.

| # | Decision | Where it lives | Reverse by |
|---|---|---|---|
| DEC-01 | The app's cap mark is the brand mark everywhere (D-019) | splash, auth, share cards | swap one asset |
| DEC-02 | Secondary text is darker: `--l2` light = rgba(60,60,67,.75) (D-012) | tokens | change one token |
| DEC-03 | 'Post Clip' lands on `clips-viewer` (D-009) | `clips-publish` | change one target |
| DEC-04 | Free events are ON at launch, paid tickets stay dark and need `events` | switches | change one launch value |
| DEC-05 | Welcome 2 card block is 20 px shorter (D-010) | `onb-2` | restore 480 px |
| DEC-06 | Your Moment ring opens your own Moment; the viewer stack opens viewers | `home-foryou`, `moment-mine-play` | point the ring at `moments-mine` |
| DEC-07 | No Anonymous tab; Anonymous lives under Explore (A-002) | shell | n/a (matches the design) |
| DEC-08 | `chat-menu` is retired for `msg-menu-mine` / `msg-menu-other` (D-013) | `chat-thread` | keep both |
| DEC-09 | `human-check` is a FLAG (D-014) | sign-in | n/a |
| DEC-10 | **Type sizes snap to the scale** (rule below) | all screens | edit the table |
| DEC-11 | **The 18 screens without a switch are confirmed and written in** (08-switches.md) | `switch` field | change the field |
| DEC-12 | **A lecturer's check-in start REPLACES the student tile on Campus** | `campus-today`, U-022 | add a second tile |
| DEC-13 | **Small phones: 375 shrinks, 320 re-flows** (table below) | every screen | edit the table |
| DEC-14 | **Android is built against the same 390 frame**; only chapter 22 is Android-specific (rules below) | shell, chapter 22 | add Android frames |
| DEC-15 | **The 11 not-designed screens are built from the written spec; no frames will be drawn** | 07-not-designed.md | draw the frame, change the row |
| DEC-16 | **The four profile-edit editors are specified in U-021** (07-not-designed.md) | `profile-edit` | n/a |
| DEC-17 | Launch switches are Nelson's call; the book lists the proposal (4 on, 18 dark) | 08-switches.md | change one launch value |
| DEC-18 | The 54 auto-detected multi-scenario frames were checked against the frame (16-scenario-check.md); the class written there wins over the earlier guess | 04-splits.md, chapters | n/a |
| DEC-19 | Every screen has exactly one `kind` (14-screen-registry.md) | registry | n/a |
| DEC-20 | Old-app matches carry a grade; EXACT, SHARED and CLOSE may be used as a reference, WEAK and NONE may not (13-old-app-matches.md) | tracker notes | n/a |

---

## DEC-10 · The type-size snap rule
Allowed sizes: **scale** 34, 28, 22, 17, 16, 15, 13, 12, 11 and **display** 20, 24, 26, 32, 40, 48, 56, 64, 72, 96. Any other size snaps to the nearest allowed one, never below 11. Ties: captions round **up** (12.5 -> 13, 11.5 -> 12) so a caption is never smaller than drawn; everything else rounds **down** (15.5 -> 15, 14 -> 13, 30 -> 28, 84 -> 72). The full list of the 16 open sizes:

| Drawn | Becomes | Drawn | Becomes | Drawn | Becomes | Drawn | Becomes |
|---|---|---|---|---|---|---|---|
| 8 | 11 | 9 | 11 | 10 | 11 | 10.5 | 11 |
| 11.5 | 12 | 12.5 | 13 | 13.5 | 13 | 14 | 13 |
| 14.5 | 15 | 15.5 | 15 | 17.5 | 17 | 18 | 17 |
| 19 | 20 | 21 | 22 | 30 | 28 | 36 | 34 |
| 42 | 40 | 44 | 40 | 58 | 56 | 84 | 72 |
| 88 | 96 | | | | | | |

## DEC-11 · The 18 screens with no switch
All 18 were opened and read. 11 match the earlier suggestion; **7 do not**: the partner-side screens (`sponsor-onboard`, `sponsor-submitted`, `sponsor-create`, `sponsor-preview`, `sponsor-paid`, `sponsor-results`, `sponsor-redeem`) are the business's own console, so they get `partner_portal`; `sponsored_posts` stays for what students see (`home-sponsored`, `sponsor-home`, `sponsor-why`). Table in 08-switches.md; field written in `door-book.json`, `src/data/handoff.json` and `screen-registry.csv`. Because these screens are now guarded, always-on screens that link into them become part of the guard list; the guard list is now 28 links (it was 44 because several of the old links came from screens that are themselves dark now).

## DEC-12 · Lecturer check-in on Campus: replace, not beside
* Campus draws one check-in tile (row 2, column 2: icon box x=117 y=472, 64x64, label y=549) and a hero-card button 'Check in'.
* For a **lecturer** both are replaced in the same place by 'Start check-in' (same icon, same pink tile). The sub-label is the next class ('8:00 CSC 301') or 'Live 24 in' while a session runs. Target: `checkin-lecturer-start`, or `checkin-lecturer-code` while a session is live.
* A student never sees the lecturer version and a lecturer never sees the student version. The version is chosen by **role**, not by a switch. A person who is both (a staff member enrolled on a course) uses the role they signed in with and can change it in `role-tools`.
* The switch `class_checkin` guards both versions.
* Reason: a second tile would push the grid to nine tiles and give a lecturer a button that can only say "you cannot do this". Written up as U-022; `11-implementation-guide.md` section I no longer lists it as open.

## DEC-13 · Small phones (375 and 320)
The design frame is 390. The page margin is 20. Rule: **375 shrinks, 320 re-flows**. Nothing is ever hidden that is an action, a price, a status or a safety line.

| Element | 390 (design) | 375 | 320 |
|---|---|---|---|
| Page margin | 20 | 20 | 16 |
| Cards, fields, buttons | width = screen - 40 | shrink (width = screen - 40) | shrink (width = screen - 32) |
| Button height / hit target | 52 / 44 minimum | same | same |
| Body text and headings | scale as in 09 | same size, may wrap | same size, wrap; titles may take 2 lines, never smaller |
| Row titles (names, course names) | one line, ellipsis | one line, ellipsis | one line, ellipsis (names) / 2 lines (notice titles) |
| Campus tiles (4 per row) | 4 | 4 (gap shrinks 10 -> 6) | **3 per row, wrap** (the 12 tiles take 4 rows) |
| Tile sub-labels ('3 today', 'Live now') | shown | shown | **hidden** (the live badge dot stays) |
| Two-up grids (clubs, people cards) | 2 | 2 | 2 (card min width 140) |
| Three-up stat cards | 3 | 3 | **2 + 1 wrap** |
| Chip rows and Moment rings | scroll sideways | same | same (never wrap) |
| Home sub-tab strip + sort chip | label + chip | same | chip is **icon-only** (44x30) |
| Tab bar | 5 items, labels 11 | same | same, bar width = screen - 32 |
| Bottom primary button | pinned, 52 | pinned | pinned; the form above it scrolls |
| Sheets | radius 40, max height 90 % | same | same; content scrolls inside |
| Full-screen media (Moments, Clips, camera) | fill | fill | fill; controls keep 44 hit boxes and their offsets from the edges |
| Decorative parts (watermarks, parallax, glow) | shown | shown | may be dropped |
| Heights | 844 | fluid | fluid; the pinned bar stays, the content scrolls (down to 568 high) |

Largest system text size: wrap and scroll, never clip. Portrait only. Proof screenshots at 390, 375 and 320, light and dark (unchanged).

## DEC-14 · Android
* **Yes: the 390 frame is the target on Android too.** Android widths of 360 to 412 follow the 375/320 rules above (360 behaves like 375; 412 keeps the 20 margin and centres a 390-wide column's content with stretched cards).
* Only chapter 22 has Android frames (fingerprint, permission dialog, notification shade, update flow, plus the Play Store update).
* Differences that are **not** drawn, and the rule for each: status bar height and bottom gesture bar come from the system insets (top about 24, bottom 16 to 24) instead of 54 and 34, so every screen's content starts higher; system Back (button, gesture or predictive back) closes a sheet or alert first, then pops the route; wording 'Face ID' -> 'Fingerprint', 'App Store' -> 'Play Store'; permission dialogs are the system's; keyboards and share sheets are the system's; haptics use the Android vibration effects; font = system font (Roboto), same sizes; no Dynamic Island offset (the 16 px camera dot only matters in the atlas). Radii, colours, tab bar, sheets and all copy stay as on the iPhone frames.

## DEC-15 · The 11 not-designed screens
U-001 to U-007 and U-009 to U-012 are **built from the written layout in 07-not-designed.md. No frames will be drawn.** Each row now has an exact layout (row heights, sizes, copy, targets, edge cases) in the column 'FINAL DESIGN'. If the build finds a gap in a row, the row is wrong: report it as a question, do not invent. U-008 (select mode) is a state, not a screen: tick circles 24 px at the left of each row, bottom bar 'Delete (n)' 52 high with the standard confirm, 'Done' in the nav bar.

## DEC-16 · U-021
`02-doors.md` row P#455 `edit-profile-more` cites U-021. U-021 now exists in 07-not-designed.md and specifies all four editors (Courses, Study place, Links, Cover).

## DEC-17 · Launch switches
On at launch: `moments`, `confessions`, `class_checkin`, `events`. Everything else is dark. This is a proposal; the line to change is the `launch` value in the registry.

## DEC-18 · Scenario check result (54 frames)
See 16-scenario-check.md. The first guess for all 54 was STATE-MATRIX. After opening each frame: STATE-MATRIX 31, ONE 12, SEPARATE 7, VARIANT-SET 3, REFERENCE 1 (23 changed). 16 of the 54 frames show a design fault: 8 were the faults already written as D-023 to D-028, D-031 and D-032; 8 frames carry new ones (D-033 to D-039 and D-041), and D-040 is a data fault on `gpa-history`.

## DEC-19 · Kind registry
`kind` is one of route, sheet, state, variant, gesture, trigger, reference. The rule that derives it is at the top of 14-screen-registry.md and is applied by `scripts/handoff/round2.py`. A test walks the registry: every route and sheet has a way in; every `parent` exists; every `switch` exists.

## DEC-20 · Old-app match grades
EXACT same title and job; SHARED one old screen for several new screens; CLOSE similar job; WEAK the old screen was opened and does not really show this; NONE the old app has nothing like it (write 'nothing in the app yet'). When a build note says 'built to design' on a WEAK or NONE row, the note is about the design, not about an old screen.
