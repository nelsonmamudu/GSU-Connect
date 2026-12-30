# Chapter 19 — Admin & Management Console (design 569–624)

56 design rows (The Door Book rows 569–624, flow `admin`). All 56 are built, captured at 375 and
320 in light and dark, and each row has its six-panel sheet rebuilt. Every row had a design plate
rendered from the atlas renderer, so no row had to be built without one.

- Branch: `code/ch19-admin`, cut from `2a1aa98a` (same base as Chapter 20).
- Design plates: `admin/design/<row>-<id>{,-dark}.png` (112 files, rendered from the atlas).
- App plates: `admin/app/<row>-<id>-{375,320}{,-dark}.png` plus `<row>-<id>-sheet.png`,
  captured by `comparison/tools/admin/batch-admin.mjs` through the chapter's own `?admin19=<id>`
  door, signed in as the local double's founder persona (Amina Bello Musa · Founder).

## What changed in the app

| File | Change |
| --- | --- |
| `src/components/AdminChapterView.tsx` (new) | All 56 screens in one lazy chunk, one state per screen, internal back stack, Android hardware back, sheets, modals and toasts. |
| `src/components/admin19/base.tsx`, `screensA.tsx`, `screensB.tsx` (new) | The shared primitives and the 56 screens. |
| `src/lib/adminDoor.ts` (new) | The 56 ids, the 28 tab-bar screens (from the frames' `hasBar`), the six Still screens and the `?admin19=<id>` door. CSS-free so the eager shell reads the door only. |
| `src/lib/adminMotion.ts` (new) | Chapter motion pack (Quiet tier, max 320 ms) and the chapter's whole stylesheet injected by the lazy chunk, so first-load CSS stays at 0 B added. One reduced-motion twin per rule under both the OS query and `html[data-reduce-motion="true"]`. |
| `src/components/shell/MainShell.tsx` | Reads `?admin19=<id>`, lazy-mounts the chapter, hides the stage and pushed layer, keeps the real tab bar only on the 28 tab screens (Campus active behind them, previous tab restored on close), removes `?admin19=` on close. |
| `comparison/tools/admin/batch-admin.mjs` (new) | Capture driver for rows 569–624. |
| `comparison/design-vs-app/build.py` | 56 CURATED rows for Chapter 19. |

Budgets unchanged: **162.2 KB first-load JS** (limit 200.0, alarm 192) and **41.7 KB CSS**
(limit 42.0). No ceiling raised.

## Motion (chapter tier: Quiet, max 320 ms)

- Enter push: x 100 % → 0 over `DUR.smooth` (320 ms) on EASE.ios — the table's 340 is capped by
  the Quiet tier. Back is the reverse. Reduced twin: cross-fade 160 ms, no travel.
- Still (safety) screens, from the chapter's motion table: `admin-user-actions`,
  `admin-report-open`, `admin-appeal-open`, `admin-appeals`, `admin-keywords`, `mgmt-broadcast`.
  Opacity only, 180 ms everywhere, including moves into and out of them.
- Press and toggle: 0.97 scale on buttons; rows tint, never scale.
- Sheets and modals: pack entry capped at 320 ms. Charts and counts draw once.
- One motion system: `src/lib/adminMotion.ts`, in the lazy chunk. Old push layers are hidden while
  a chapter screen is open.
- Not wired, stated: the interactive edge-swipe half of push-back (Android back uses the
  chapter's own stack); the on-device keyboard for `mgmt-channel` (row 619, Keyboard state) is the
  OS keyboard and is not drawn in a web capture.

## Rows

| Row | Id | Name | Plate | Status |
| --- | --- | --- | --- | --- |
| 569 | `admin-dashboard` | Admin · dashboard | frame | Built from the frame's own copy and controls; local state. |
| 570 | `admin-users` | Admin · Users | frame | Built from the frame's own copy and controls; local state. |
| 571 | `admin-user-detail` | Admin · User record | frame | Built from the frame's own copy and controls; local state. |
| 572 | `admin-user-actions` | Admin · suspend, end account and change level | frame | Built from the frame's own copy and controls; local state. |
| 573 | `admin-grant-access` | Admin · give extra access for a time and take it back | frame | Built from the frame's own copy and controls; local state. |
| 574 | `admin-scoped` | Faculty, department and school admins · what a smaller admin sees | frame | Built from the frame's own copy and controls; local state. |
| 575 | `admin-dept-open` | Admin · open, add, edit or close a department or course | frame | Built from the frame's own copy and controls; local state. |
| 576 | `admin-roles` | Admin · Roles & access | frame | Built from the frame's own copy and controls; local state. |
| 577 | `admin-approvals` | Admin · approvals queue | frame | Built from the frame's own copy and controls; local state. |
| 578 | `admin-signups` | Admin · sign-up list tools | frame | Built from the frame's own copy and controls; local state. |
| 579 | `admin-signup-filter` | Admin · sign-up filters | frame | Built from the frame's own copy and controls; local state. |
| 580 | `admin-signup-remind` | Admin · reminder email | frame | Built from the frame's own copy and controls; local state. |
| 581 | `admin-approval-detail` | Admin · review account | frame | Built from the frame's own copy and controls; local state. |
| 582 | `admin-reject-reasons` | Admin · refuse a sign-up or ask for more | frame | Built from the frame's own copy and controls; local state. |
| 583 | `admin-proof-open` | Admin · open the proof, with signup list tools | frame | Built from the frame's own copy and controls; local state. |
| 584 | `admin-report-open` | Admin · open one report, with hidden text and history | frame | Built from the frame's own copy and controls; local state. |
| 585 | `admin-anon-second` | Admin · anonymous author check, second person’s side | frame | Built from the frame's own copy and controls; local state. |
| 586 | `admin-appeal-open` | Admin · open an appeal and verification request | frame | Built from the frame's own copy and controls; local state. |
| 587 | `admin-file-review` | Admin · open a file or notice, approve or refuse | frame | Built from the frame's own copy and controls; local state. |
| 588 | `admin-flags` | Admin · feature flags | frame | Built from the frame's own copy and controls; local state. |
| 589 | `admin-flag-confirm` | Admin · switch a feature, confirm and reason | frame | Built from the frame's own copy and controls; local state. |
| 590 | `admin-partners` | Admin · Partners & ads | frame | Built from the frame's own copy and controls; local state. |
| 591 | `admin-ad-review` | Admin · Review a deal | frame | Built from the frame's own copy and controls; local state. |
| 592 | `admin-library` | Admin · Study Library review | frame | Built from the frame's own copy and controls; local state. |
| 593 | `admin-content` | Admin · Content studio | frame | Built from the frame's own copy and controls; local state. |
| 594 | `studio-compose` | Admin · write a Clash question, a Drop or a Spotlight | frame | Built from the frame's own copy and controls; local state. |
| 595 | `admin-partner-tabs` | Admin · partners tab, billing tab and the reasons for ‘Reject’ and ‘Ask for changes’ | frame | Built from the frame's own copy and controls; local state. |
| 596 | `admin-web` | Admin and management on a computer | frame | Built from the frame's own copy and controls; local state. |
| 597 | `support-open` | Admin · open one support message, answer, assign and close | frame | Built from the frame's own copy and controls; local state. |
| 598 | `admin-anon-reveal` | Admin · Anonymous author request | frame | Built from the frame's own copy and controls; local state. |
| 599 | `admin-appeals` | Admin · Appeals | frame | Built from the frame's own copy and controls; local state. |
| 600 | `admin-departments` | Admin · Departments & courses | frame | Built from the frame's own copy and controls; local state. |
| 601 | `admin-groups` | Admin · groups | frame | Built from the frame's own copy and controls; local state. |
| 602 | `admin-group-open` | Admin · one group | frame | Built from the frame's own copy and controls; local state. |
| 603 | `admin-invites` | Admin · Invite codes | frame | Built from the frame's own copy and controls; local state. |
| 604 | `admin-support` | Admin · Support inbox | frame | Built from the frame's own copy and controls; local state. |
| 605 | `admin-health` | Admin · App health | frame | Built from the frame's own copy and controls; local state. |
| 606 | `admin-security` | Admin · Two-step sign-in | frame | Built from the frame's own copy and controls; local state. |
| 607 | `admin-twostep-signin` | Admin · typing the second step at sign-in | frame | Built from the frame's own copy and controls; local state. |
| 608 | `admin-moderation` | Admin · moderation queue | frame | Built from the frame's own copy and controls; local state. |
| 609 | `admin-comments` | Admin · comment moderation queue | frame | Built from the frame's own copy and controls; local state. |
| 610 | `admin-comment-open` | Admin · one comment | frame | Built from the frame's own copy and controls; local state. |
| 611 | `admin-audit` | Admin · audit log | frame | Built from the frame's own copy and controls; local state. |
| 612 | `admin-audit-detail` | Admin · audit record details and filter | frame | Built from the frame's own copy and controls; local state. |
| 613 | `admin-data-requests` | Admin · data requests (download, delete, correct) | frame | Built from the frame's own copy and controls; local state. |
| 614 | `admin-keywords` | Admin · blocked words, names and links | frame | Built from the frame's own copy and controls; local state. |
| 615 | `admin-campaigns` | Admin · push campaigns and in-app announcements | frame | Built from the frame's own copy and controls; local state. |
| 616 | `admin-schools` | Admin · school settings (colours and name for the next school) | frame | Built from the frame's own copy and controls; local state. |
| 617 | `mgmt-insights` | Management · sentiment insights | frame | Built from the frame's own copy and controls; local state. |
| 618 | `mgmt-attendance` | Management · attendance trends | frame | Built from the frame's own copy and controls; local state. |
| 619 | `mgmt-channel` | Management · write to the official channel | frame | Built from the frame's own copy and controls; local state. |
| 620 | `mgmt-channel-sent` | Management · official post waiting for second approval | frame | Built from the frame's own copy and controls; local state. |
| 621 | `mgmt-broadcast` | Management · emergency broadcast | frame | Built from the frame's own copy and controls; local state. |
| 622 | `mod-home` | Moderator home | frame | Built from the frame's own copy and controls; local state. |
| 623 | `lect-questions` | Lecturer · Student questions | frame | Built from the frame's own copy and controls; local state. |
| 624 | `office-home` | Office home | frame | Built from the frame's own copy and controls; local state. |

## Logged departures and exceptions (decided by the agent, Apple-style, for Igwee's review)

### 1. `partner_portal` switch is off at launch (rows 590, 591)

- **What departs:** `admin-partners` (590) and `admin-ad-review` (591) are built in full behind
  the **`partner_portal`** switch. The switch is **off at launch**: in the product the tile and
  door are hidden until the switch is turned on. The `?admin19=` door still opens them for the
  capture.
- **From which frame:** 590 (`admin-partners`) and 591 (`admin-ad-review`).
- **Why:** the Door Book marks both rows FLAG with `switch: partner_portal` and says "built in
  full, shipped hidden, so it can be turned on without a rebuild". No launch-scope entry exists
  for `partner_portal` on this branch yet, so the switch state is recorded here rather than
  invented in the launch config.

### 2. One screen per frame; secondary states are local outcomes

- **What departs:** each row is one screen in one drawn state. Multi-state rows (for example 572
  "Reset sent / nobody found", 589 confirm, 610 keep/hide/remove) show their single drawn state;
  the other outcomes are actions on that screen that toast the Book's own sentence.
- **From which frame:** rows 572, 589, 610 and the other multi-state rows in 569–624.
- **Why:** the house rule is one state per app screen and a design sheet showing several states
  is not an app screen.

### 3. Official channel keyboard state (row 619)

- **What departs:** `mgmt-channel` (619) is built as the composer in its Keyboard state, but the
  phone keyboard is the OS keyboard. The web capture shows the screen without a drawn keyboard.
- **From which frame:** 619 (`mgmt-channel`, state Keyboard).
- **Why:** a web page cannot draw the OS keyboard; drawing a fake one would be a sealed
  screenshot, not a working composer.

### 4. Desktop web console (row 596)

- **What departs:** `admin-web` (596) renders the frame's own phone-screen illustration of the
  desktop console (sidebar · table · detail panel) plus the keyboard shortcuts and phone note.
  The real responsive desktop sidebar is not built on this branch.
- **From which frame:** 596 (`admin-web`).
- **Why:** every other row in this chapter is a phone screen; building a separate desktop shell
  is a platform project of its own and changes no captured row. Logged as open below.

### 5. Icon substitutes (accepted pending an icon pass)

The app's `lucide-react` alias (`src/components/system/icons/final.tsx`) has no export for these
Book icons. Every substitute used in this chapter:

| Frame icon | Used icon | Where |
| --- | --- | --- |
| Siren | `ShieldAlert` | 569 Broadcast tile, 617 Emergency broadcast tile, 621 red notice and send button |
| Store | `Briefcase` | 569 Partners & ads tile, 590/591 partner cards and lists |
| Smartphone | `Phone` | 606 Authenticator app row |
| UserMinus | `UserX` | 602 Remove a member row |
| Link | `Link2` | 578 Copy a class invite link |
| UsersRound, GraduationCap etc. | nearest existing exports | 569, 600 |

### 6. Initials avatars where frames show faces (accepted pending an avatar pass)

- **What departs:** initials avatars on the chapter gradients stand in for face photos.
- **From which frame:** 570, 571, 577, 581, 598, 602, 609, 610, 616 and any other frame with a
  person's photo.
- **Why:** the mock fixture has no photos for these names.

### 7. Tab bar unread badges

- **What departs:** the 28 tab-bar screens show the app's real tab bar with the mock account's
  unread badges (Chats red count, Campus red dot) where the frames draw a clean bar.
- **From which frame:** all `hasBar` rows (569, 570, 571, 576, 577, 578, 588, 590, 592, 593, 599,
  600, 601, 602, 603, 604, 605, 606, 608, 609, 610, 611, 617, 618, 621, 622, 623, 624).
- **Why:** the tab bar is the shipped shell component; the chapter does not redraw it.

### 8. Chapter-name toast for out-of-chapter doors

- **What departs:** doors owned by other chapters show the toast "`<title>` opens with its own
  chapter" (for example `ambassador-codes`, `twostep-setup`, `official-channel`,
  `mgmt-concern`, `mgmt-survey`, `emergency-compose`, `mod-report-open`, `lect-answer`,
  `office-request-open`, `notice-create`, `my-strikes`, `clash-hub`).
- **From which frame:** 591, 599–621 rows carrying those doors.
- **Why:** those screens belong to Chapter 20 or to other flows not on this branch. The toast
  names the chapter until they ship here.

### 9. New chapter view beside the shipped admin workspace

- **What departs:** Chapter 19 is a new lazy view with its own `?admin19=<id>` door. The old
  `AdminView` still exists and is still what the existing Admin entry opens; the new console has
  no in-app row yet.
- **From which frame:** 569 (`admin-dashboard`) and all chapter rows.
- **Why:** `AdminView` is 3,166 lines tied to live Supabase data and changing its entry would
  change screens outside this chapter before the backend exists. Wiring the new console into
  Profile/Settings with an admin-only row is the next small step (open below).

### 10. Mock account (capture note)

- The chapter is captured signed in as the mock's `founder` persona, Amina Bello Musa. The
  frames' names and numbers (Amina B. as class rep, Hauwa Yusuf, etc.) are kept as the frames'
  own copy. The dashboard's FOUNDER badge is drawn as the frame draws it.

## Open items

1. **Persistence.** No Chapter 19 tables exist. Screens run on screen-level local state and each
   action toasts its result; nothing survives a reload. No migration file was written in this
   pass because the 56 rows need one schema covering roughly 20 tables (users, roles, signups,
   flags, partners, audit, support and more); that schema pass is open.
2. **Entry point.** The new console is reachable by `?admin19=<id>` only; it is not yet wired to
   an in-app row or to replace the old admin workspace.
3. **Desktop console (596).** Only the phone illustration and shortcut list are drawn.
4. **Icon substitutes and initials avatars** can be swapped in a later pass (entries 5 and 6).
5. **Out-of-chapter doors** stay toasts until their chapters ship (entry 8).
6. **`partner_portal`** switch: hidden at launch, built in full; turning it on needs the switch
   registered in launch config when an owner asks for it.
7. **Naira sign in capture font.** The Linux capture font has no ₦ glyph, so the rows with
   ₦ amounts (590, 591) show a box in the screenshots; the character in the source is ₦ and
   renders on phones. A font fallback in the chapter stylesheet can hide this in later captures.

## Controls run

- `npx tsc -p tsconfig.json --noEmit`: 2 errors, both the known `docs/motion/code/demos` ones;
  `src/` is clean. Same 2 on the base export.
- `npm run build`: pass. `npm run check:budget`: 162.2 KB first-load JS, 41.7 KB CSS.
- Guards pass: `check:imports`, `lint:functions`, `check:perf`, `check:type`, `check:emoji`,
  `check:targets`, `check:selects`, `lint:hooks`, `check:migrations`. `check:grants` keeps only
  the pre-existing `20261351` line.
- Capture driver run for all 56 rows: 224 shots (56 rows × 375/320 × light/dark), exit 0.
- `rebuild_sheets.py --write`: admin 56 rebuilt / 0 unchanged; auth, home, launch, setup, signup
  unchanged; checkin unchanged with its pre-existing no-quad row 381; no other chapter touched.
