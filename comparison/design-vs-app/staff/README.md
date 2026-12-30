# Chapter 20 — Lecturer & Office Tools (design 642–667)

26 design rows (The Door Book rows 642–667, flow `staff`). All 26 are built, captured
fresh at 375 and 320 in light and dark, and have their six-panel sheet rebuilt. No row in
the chapter is left unbuilt.

- Branch: `code/ch20-lecturer`, cut from `origin/arena/ch05-posts` (`2a1aa98a`).
- Design plates rendered from the atlas renderer (`comparison/tools/signup/design2.mjs`,
  ids are the atlas ids) into `staff/design/<row>-<id>{,-dark}.png`.
- App plates captured through the chapter's own `?staff=<id>` door with
  `comparison/tools/staff/batch-staff.mjs`, signed in as the local double's lecturer
  persona (Dr. Emeka Okafor · Computer Science), devices 375×844 and 320×640, 2×,
  reduced motion on.

## What this chapter changed in the app

| File | Change |
| --- | --- |
| `src/components/StaffView.tsx` (new) | All 26 Chapter 20 screens, one state per screen, in one lazy chunk: internal stack with the Book's back targets, the chapter's sheets / confirm modals / toasts, and the Book's required-not-drawn doors. |
| `src/lib/staffDoor.ts` (new) | The 26 screen ids, tab screens, Still rows, parent map and the `?staff=<id>` door. Kept CSS-free so the eager shell does not pay for the chapter stylesheet. |
| `src/lib/staffMotion.ts` (new) | The chapter's Quiet-tier motion pack (push 320 ms `EASE.ios`, capped from the table's 340 by the tier; Still rows opacity 180 ms; press/tint; sheet/modal; 280 ms stamp; one-shot bars and tickers with reduced twins) and the chapter's whole stylesheet, injected under `.st-root` (zero bytes added to the shared CSS budget). |
| `src/components/shell/MainShell.tsx` | `staffScreen` state from `readStaffDoor()`, lazy `StaffView` mount, stage and pushed layer hidden while open, tab bar only on the three tab screens (Campus active behind them, previous tab restored on close), `Role tools` opened from Profile/Settings, `?staff=` removed from the URL on close. |
| `src/components/shell/PushedRoutes.tsx`, `src/components/ProfileView.tsx`, `src/components/SettingsView.tsx` | Optional `onOpenRoleTools`; the `Role tools` row shows only when MainShell decides the account holds a staff role or grant. |
| `comparison/tools/staff/batch-staff.mjs` (new) | Capture driver for rows 642–667. |
| `comparison/tools/signup/{sheet,splice,rebuild_sheets}.py` | Font fallback for machines without DejaVu, and `ROOT` derived from the script path instead of `/home/user/GSU-Connect`. |
| `comparison/design-vs-app/build.py` | 26 `CURATED` rows for Chapter 20 (notes below). |
| `supabase/migrations/20261352_staff_tools.sql` (new, **not applied**) | The persistence layer the chapter needs. Written only; no SQL was run against staging or production. |

## Rows

Each row's sheet is `staff/app/<row>-<id>-sheet.png` and its four app plates are
`…-375.png`, `…-375-dark.png`, `…-320.png`, `…-320-dark.png`.

| Row | Screen | Design | Status and notes |
| --- | --- | --- | --- |
| 642 | `lect-home` | frame | Built. Teaching title with the signed-in lecturer's name and department; hero, My classes, Tools, Student questions 2, Mark answers and files. The frame's Campus tab bar sits behind the chapter's tab screens. |
| 643 | `role-tools` | frame | Built: all six role cards as drawn, with the frame tints. Cards for roles the account does not hold are dimmed and carry the line "Request access" (no request flow yet); held cards open their screens (Office opens ch20 notice-create per the Book note; Management / Moderator / Admin go to other chapters or a toast). Row is hidden for plain students. See departure 2 and the icon table. |
| 644 | `classrep-home` | frame | Built, with the three required-not-drawn doors (`sign-ups`, `Post`, `Remove`) wired to classrep-approvals, classrep-post and class-moderate. `Look after the class group` also opens class-moderate. Icon substitutes: CalendarCheck for ClipboardList, Tag for Ticket. |
| 645 | `class-moderate` | frame | Built; the frame's emoji is removed (repo no-emoji rule); toasts are the Book's own. |
| 646 | `classrep-approvals` | book row + detail | Built: Zainab Aliyu / Blessing Eze, Approve, Ask admin, Approve all with proof. Frame photos are not in the app for these names; initials avatars. The long proof line truncates with an ellipsis. |
| 647 | `classrep-post` | book row + detail | Built: fixed class audience, preview, pin toggle, Seen by / Not yet line with `see names`, Post to class → office-readcounts. |
| 648 | `ambassador-codes` | book row + detail | Built: 14 of 20 left, facts, two codes, Stop → confirm modal → "Code stopped", Make a new code → "Code GSU5M8 created". |
| 649 | `office-hours` | book row + detail | Built: Tue & Thu · 2:00 – 4:00 PM, Room 14, booked slots with Cancel, open slot, Change office hours. |
| 650 | `lect-answer` | book row + detail | Built: question, editable answer, Make answer public toggle (on), required-not-drawn Assign to a TA row, Send answer, Mark closed. |
| 651 | `poll-new` | book row + detail | Built: question, three option results, Start poll, End poll now. |
| 652 | `lect-mark-correct` | frame | Built: Q3 stem, Amina Bello pinned with Lecturer verified tick, two unmarked answers, Mark correct / Mark wrong (one-line note sheet) / Remove mark, Files waiting row. |
| 653 | `lect-file-verify` | frame | Built: PDF card with preview plate, Approve as correct (stamps in 280 ms), Ask for changes, Reject. |
| 654 | `my-classes` | book row + detail | Built: two classes, both into class-detail, Upload a file to a class. |
| 655 | `announce-sent` | book row + detail | Built: 3 sent this month, two sent rows into office-readcounts, New announcement. Edit / Delete / Attach named in the notes have no drawn control: open question for Igwee. |
| 656 | `notice-audience` | book row + detail | Built: audience card, Faculty / Level / Expires pickers (chips in a sheet), preview, Send → my-submissions. |
| 657 | `office-request-open` | book row + detail | Built: Open badge in card, message quote, internal note, collapsible History (named in the row's description, not drawn), Reply / Assign / Close. |
| 658 | `lostfound-admin` | book row + detail | Built: items waiting, Give back (asks claimant's ID → "Marked returned"), Library hours sheet, Add a found item → "Opening camera…" + description sheet. Icon substitutes: Briefcase for Package, Phone for Smartphone. The camera captures nothing; the sheet records the item. |
| 659 | `mgmt-survey` | book row + detail | Built: Closed badge, question, three bars that draw once, New survey. |
| 660 | `mgmt-concern` | book row + detail | Built: Rising badge, counts, facts, privacy note (EyeOff stands in for the mask icon), Assign to an office, Mark addressed. |
| 661 | `emergency-compose` | book row + detail | Built: second-person badge, message card, three steps, Ask Registrar to confirm, Send 'All clear'. Still tier (opacity 180 ms). |
| 662 | `mod-report-open` | book row + detail | Built: Needs a vote badge, reported content quote, hidden author, facts, Remove + strike / Remove / Dismiss each recording one vote. Still tier. |
| 663 | `lect-ask` | book row + detail | Built: Dr. Abdullahi nav and 520 px Ask sheet, typed question, Send question → profile-lecturer, Book office hours instead → office-hours. |
| 664 | `office-post` | frame | Built to the Keyboard state: Cancel / Announcement / Publish, To / Title / focused Message, Pin to top / Attach file / Send push with toggles; the three rows open notice-audience per the wiring table; Publish → office-readcounts. |
| 665 | `notice-create` | frame | Built: Title / Send to / Expires, both toggle rows, Send notice → notice-detail; Send to and Expires open notice-audience. |
| 666 | `office-readcounts` | frame | Built: 92 / 128 · 72 %, bar and count tick once (≤320 ms), Nudge 36 unread, Unread rows, plus the "..." menu that owns Edit / Attach file / Delete for the announcement (adds one control the frame does not draw; see departure 1). |
| 667 | `class-poll` | frame | Built: Live badge, question, three anonymous result bars filling once, 86 of 128 responded ticking, plus the required-not-drawn End poll → poll-new. |

## Motion (chapter tier: Quiet, max 320 ms)

- Push: x 100 % → 0 over `DUR.smooth` (320 ms) on `EASE.ios`; the chapter's table prints
  340 and the Quiet tier caps it. Back uses the reverse side.
- Still rows 661 and 662, and any move into or out of them: opacity only, 180 ms, no
  travel, no scale, no bounce.
- Sheets and confirm modals: pack entry capped at 320 ms. Press: 0.97 scale via
  `GESTURE.pressScale`, never on rows (rows tint). Stamp: check pops in 280 ms. Bars and
  tickers: draw once, 320 ms. Reduced twins: OS media query and
  `html[data-reduce-motion="true"]`, which is what the plates capture.
- One motion system for the chapter: `src/lib/staffMotion.ts`, in the lazy chunk; the old
  push layer never runs because `PushedShellLayer` is hidden while a staff screen is open.
- Honest limits: the route transition is enter-only (no outgoing ghost copy); the
  interactive edge-swipe half of push-back is not wired (Android hardware back steps the
  chapter's own stack instead). The shutter for Add a found item belongs to the Create
  rows and is a toast + sheet here.

## Launch switch and visibility

- No new launch switch was added, so nothing in Chapter 20 is hidden by a flag that is off at launch. The chapter opens in three ways: the `?staff=<id>` door, the `Role tools` row in Profile and Settings (shown only when the account holds a staff role or grant), and in-chapter links. The existing launch switches are unchanged.

## Persistence, gates and budgets

- **No backend tables exist for Chapter 20 yet.** Every screen runs on screen-level local
  state: each control works and reports the Book's own toast, but nothing survives a
  reload or reaches another account. `supabase/migrations/20261352_staff_tools.sql` is
  written on this branch and **not applied anywhere**; it adds the ten tables and their
  RLS policies, with no new SQL functions and no change to the reviewed client surface.
- Budgets: first-load JS **162.2 KB** of 200.0 KB (alarm 192), CSS **41.7 KB** of 42.0 KB. No
  ceiling raised; the chapter's stylesheet is injected by its lazy chunk, so it adds 0 B
  to both numbers.
- `npm run lint`: fails only on the two known TS2305 in `docs/motion/code/demos`
  (`SendHorizonal`, `Hand`) and the pre-existing `check:grants` line for
  `20261351_post_flags_live_fixes.sql` (`restore_own_confession`); both reproduce on a
  fresh `git archive HEAD` export. Every other guard passes: imports, functions tsc,
  perf, type, emoji, targets, selects, hooks.
- Test suite: see the pass report for the name-by-name diff against the base export.

## Logged departures and exceptions (decided by Igwee, 2026-12-29)

Each entry states what departs, from which frame, and why.

### 1. Edit / Delete / Attach on the read-counts screen (rows 655 and 666)

- **What departs:** row 655's tap still goes to `office-readcounts` (666). The read-counts nav
  gains a `...` button. It opens a sheet with `Edit` (goes to the announcement composer), `Attach
  file` (attaches `lecture-notes.pdf` and shows a note) and `Delete` (asks to confirm, then says
  "Announcement deleted" and goes back).
- **From which frame:** 655 (`announce-sent`) and 666 (`office-readcounts`). No frame draws an
  edit, delete or attach control.
- **Why:** the Book's notes for row 655 require Edit, Delete and Attach on an opened sent
  announcement, but the wiring table sends the row to read counts. The read-counts screen owns the
  announcement, so the controls live there instead of on a new screen. This adds one `...` button
  that frame 666 does not draw.

### 2. Role tools shows all six cards, unheld ones dimmed (row 643)

- **What departs:** all six cards are drawn as in the frame. Cards for roles the account does not
  hold are dimmed (55 % opacity, not a button) and carry one line, "Request access". They have no
  action behind them yet; the held cards keep the chevron and open their screen.
- **From which frame:** 643 (`role-tools`), where all six cards are full contrast.
- **Why:** the Book note says "a person with two roles sees both cards", which could mean hiding
  the rest, while the frame draws all six. Igwee decided to draw all six and mark the ones not
  held. A later pass can add the request flow behind "Request access".

### 3. Emergency broadcast is one screen (row 661)

- **What departs:** one screen holds the composer (editable message), the confirmation state
  ("Confirmed by Registrar · Waiting…" and "Sent to 24,310 people") and both actions, "Ask
  Registrar to confirm" and "Send 'All clear'". There is no second screen.
- **From which frame:** 661 (`emergency-compose`) draws only this waiting state; the scenario text
  describes a composer followed by a separate second-person confirmation screen.
- **Why:** Igwee decided the composer, send action and confirmation stay together on one screen so
  the flow does not split into two states. The second-person badge sits inside the message card as
  the frame draws it (it was moved out of the nav bar).

### 4. Controls the notes require and no frame draws (rows 650, 657, 667)

- **What departs:** three controls appear though no frame draws them: `Assign to a TA` on 650
  (`lect-answer`), `History` on 657 (`office-request-open`), and `End poll` on 667 (`class-poll`).
- **From which frame:** 650, 657 and 667. None of the frames shows these controls.
- **Why:** the Book's row notes require them. Igwee decided to keep all three. Logged as one
  departure entry.

### 5. Icon substitutes (accepted)

The app's `lucide-react` alias (`src/components/system/icons/final.tsx`) has no export for these
Book icons. Each substitute is accepted; a later icon pass can swap them.

| Frame icon | Used icon | Where |
| --- | --- | --- |
| Presentation | `BookOpen` | 643 Role tools → Lecturer card |
| Landmark | `Building2` | 643 Role tools → Office card |
| ChartLine, ChartNoAxesColumn | `BarChart3` | 643 Role tools → Management card; 642 tools row |
| Settings2 | `Settings` | 643 Role tools → Admin card |
| ClipboardList | `CalendarCheck` | 644 Class rep home |
| Ticket | `Tag` | 644 Class rep home |
| VenetianMask | `EyeOff` | 660 Management concern privacy note |
| Package | `Briefcase` | 658 Lost & found admin |
| Smartphone | `Phone` | 658 Lost & found admin |
| MessageCircleQuestion | `MessageCircle` | 642 Student questions row |

### 6. Initials avatars where frames show faces (accepted)

- **What departs:** initials avatars on the chapter gradients stand in for face photos.
- **From which frame:** 646 (`classrep-approvals`: Zainab Aliyu, Blessing Eze), 649
  (`office-hours`: Ibrahim M., Chidi O.), 652 (`lect-mark-correct`: Amina Bello), 666
  (`office-readcounts`: Sani Garba, Blessing Eze).
- **Why:** the app has no photos for these people. Accepted by Igwee; a later pass with real
  avatars can swap them.

### 7. Chapter-name toast for out-of-chapter doors (accepted)

- **What departs:** a door that belongs to another chapter shows the toast
  "`<title>` opens with its own chapter" (or opens the Admin workspace where the account can open
  it) instead of changing screen.
- **From which frame:** all chapter frames with out-of-chapter doors: `checkin-lecturer-start`,
  `chat-course`, `lect-questions`, `office-home`, `mgmt-insights`, `mod-home`, `admin-dashboard`,
  `class-detail`, `checkin-summary`, `admin-invites`, `profile-lecturer`, `notice-detail`,
  `my-submissions`, `sign-ups`.
- **Why:** those screens are owned by other chapters and are not built yet on this branch. Igwee
  decided to keep the toast until those chapters ship.

### 8. Tab bar badges (departure)

- **What departs:** the chapter's three tab screens show the app's real tab bar, including the
  mock account's unread badges (Home, Chats, Campus).
- **From which frame:** 642, 643, 644 (the frames draw the tab bar with no badges).
- **Why:** the tab bar is the shipped shell component; the chapter does not redraw it. The Campus
  tab is active behind these three screens and the previous tab is restored on close.

### 9. Row 644 `classrep-home` door wiring (departure)

- **What departs:** `Look after the class group` opens `class-moderate`, and the three
  required-not-drawn rows open `classrep-approvals`, `classrep-post` and `class-moderate`.
- **From which frame:** 644; the frame's rows name `admin-approvals` and `group-info`.
- **Why:** the chapter's wiring table names `sign-ups`, `Post` and `Remove` for this chapter, so
  the row uses the chapter 20 screens. The chapter 19 admin doors are not built here.

### 10. Mock account name (capture note, not a product departure)

- The frames print "Dr. Abdullahi"; the capture account is the mock's lecturer persona, Dr. Emeka
  Okafor (Computer Science). Other names in frames (Zainab Aliyu, Blessing Eze, Ibrahim M., Chidi
  O., Sani Garba, Amina Bello) are the frames' own copy and are kept. The account has the
  `lecturer` role, so on 643 only the Lecturer card is active and the other five are dimmed.

## Open items (not decided, not blocking sign-off)

1. **Persistence.** No Chapter 20 tables exist yet. Screens run on local state.
   `supabase/migrations/20261352_staff_tools.sql` is written and not applied anywhere.
2. **Request access flow.** The "Request access" line on 643 is a label only; no request screen or
   action exists yet.
3. **Real avatar photos and the icon substitutes** can be swapped in a later pass (entries 5 and 6).
4. **Out-of-chapter doors** stay toasts until their owning chapters are built (entry 7).
