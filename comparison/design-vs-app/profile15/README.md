# Chapter 15 — Profile & Identity (design 450–485)

36 design rows (The Door Book rows 450–485, flow `profile`). All 36 are built in one lazy chapter view, captured at 375 and 320 in light and dark, and every row has its six-panel sheet rebuilt. Every row had a design plate rendered from the atlas renderer, so no row was built without one.

- Branch: `code/ch15-profile`, cut from `2a1aa98a`.
- Design plates: `profile15/design/<row>-<id>{,-dark}.png` (72 files, rendered from the atlas).
- App plates: `profile15/app/<row>-<id>-{375,320}{,-dark}.png` plus `<row>-<id>-sheet.png`, captured by `comparison/tools/profile/batch-profile.mjs` through the chapter's own `?profile15=<id>` door, signed in as the local double's founder persona.

## What changed in the app

| File | Change |
| --- | --- |
| `src/components/Profile15ChapterView.tsx` (new) | All 36 screens in one lazy chunk, one state per screen, internal back stack, Android hardware back and toasts. |
| `src/components/Profile15Base.tsx`, `Profile15Screens.tsx` (new) | Shared primitives and the 36 screens. |
| `src/lib/profileDoor.ts` (new) | The 36 ids, 9 Home-tab rows, parent map and the `?profile15=<id>` door. CSS-free so the eager shell reads the door only. |
| `src/lib/profileMotion.ts` (new) | Chapter motion pack (Standard tier, max 480 ms) and the chapter's stylesheet injected by the lazy chunk, so first-load CSS adds 0 B. One reduced-motion twin per rule under both the OS query and `html[data-reduce-motion="true"]`. |
| `src/components/shell/MainShell.tsx` | Reads `?profile15=<id>`, lazy-mounts the chapter, hides the stage and pushed layer, keeps the real Home tab bar only on the 9 rows the frames draw with it (Home active behind them, previous tab restored on close), removes `?profile15=` on close. |
| `comparison/tools/profile/batch-profile.mjs` (new) | Capture driver for rows 450–485. |
| `comparison/design-vs-app/build.py` | 36 CURATED rows for Chapter 15. |

Budgets unchanged on first load: 162.2 KB JS / 41.7 KB CSS (limits 200 / 42.0). No ceiling raised.

## Switches at launch

Rows 469–474 (Plus subscription sheet, pay, welcome, payment failed, manage, cancel) sit behind the **`gsu_plus`** switch, which is **off at launch** in `src/config/features.ts`. They are built in full and open through `?profile15=<id>` so they can ship hidden and be turned on without a rebuild. Every action on those rows shows a local state change or a toast; there is no payment provider, card storage or production SQL.

## Motion (chapter tier: Standard, max 480 ms)

- Enter push: x 100 % → 0 over `DUR.smooth` (320 ms) on EASE.ios; back is reverse. Reduced twin: cross-fade 160 ms, no travel.
- Sheets slide up over `DUR.smooth` (320 ms) on EASE.ios; alerts scale in 320 ms on EASE.standard. Reduced twins fade in only.
- Chapter patterns drawn in the frames and kept within the cap: the identity card has a tap-to-flip state (card front opens the QR side), badges and lists press with a 0.97 scale, rows tint, and toggles animate in 320 ms. No particles, no long loops.
- Live typing caret in the bio field blinks only when motion is allowed; reduced motion makes it a static caret.
- One motion system: `src/lib/profileMotion.ts`, in the lazy chunk. Old push layers are hidden while a chapter screen is open.

## Departures logged

1. **Door only, no in-app entry yet.** Every screen opens through `?profile15=<id>`; the chapter view sits beside the shipped profile. Wiring each row into the live app is still open.
2. **Local state only.** Connect states, filters, collections, vouch buttons, toggles and Plus flows are local state; no persistence, no production SQL and no migration.
3. **Photos replaced by tone gradients.** The design uses student photos and post thumbnails. No remote photo assets are in the repo, so avatars are warm tone gradients with initials and post/collection tiles are tone gradients. Text and layout match the frames.
4. **Home tab bar uses the shell's real tab bar.** Rows 450, 451, 452, 457, 462, 465, 483, 484 and 485 keep the real Home tab bar with Home active, matching the frames' `hasBar`; the live unread badge count comes from the local fixture, not the design's "3".
5. **Emoji removed from copy.** The design writes environment and face emoji in the bio and collection titles. The emoji guardrail bans unapproved interface emoji, so rows 450, 462 and 484 read as plain text. The meaning is unchanged.
6. **QR code is a drawn code, not a live payload.** Row 477 shows a deterministic QR-like drawing with finder squares and the centre mark, not a scanned account token. The reset flow swaps the code to the same art and toasts "New code ready"; no server token exists.
7. **Member card flip is a route, not a 3D drag.** The card front opens the back screen with the standard push, matching the two frames; there is no pointer-tilt or 3D drag flip in the browser build.
8. **Plus flow has no payment provider.** Card and bank options, Pay, failure, grace period, receipts and restore are local states and toasts behind the `gsu_plus` switch. No real charge or receipt email is sent.
9. **Card art is CSS.** Member card, holographic chip, barcode strip and Wallet preview are CSS gradients and repeating patterns; no image asset is loaded.
10. **Nearest icons from the project alias.** Moments uses `Atom`, ready-made pictures uses `Heart`, profile theme uses `PenLine`, receipts uses `FileText`, cancel uses `AlertCircle`, Wallet uses `Briefcase`, ScanLine uses `QrCode` and Link uses `Link2`, all from `src/components/system/icons/final.tsx`. No new icon package was added.
11. **Card style previews show one card.** Tapping a locked style opens the Plus sheet as the frame notes; tapping Emerald updates the local preview. Applied themes show a toast and return to the profile as the frame notes.
12. **Role profile tabs are local.** Office, club and class rep cards are drawn on one screen with a three-way switch, matching the variant frame.

## Rows

| Row | Id | Name | Verdict | State of |
| --- | --- | --- | --- | --- |
| 450 | `profile-me` | My profile | EXTEND | My profile (Activity root) with identity card, stats, actions and Posts grid. |
| 451 | `profile-clips` | Profile · Clips tab | NEW | Profile Clips tab with a pinned-first 3-column Clips grid. |
| 452 | `profile-moments-tab` | Profile · Moments tab and empty profile | NEW | Profile Moments tab with highlights and the friendly empty-profile prompt. |
| 453 | `profile-photo-sheet` | Change profile photo · and see it full size | NEW | Change profile photo bottom sheet: camera, library, ready-made, initials, view full size. |
| 454 | `profile-about` | Profile · About tab | NEW | Profile About tab: courses, study place, open-to tags and interests. |
| 455 | `edit-profile-more` | Edit profile · courses, study place, links and cover | NEW | Edit profile, second page: courses, study place, links, cover and handle error. |
| 456 | `person-menu` | Someone’s profile · three-dot menu | NEW | Three-dot menu on another profile: Share, Copy link, Mute, Report, Block. |
| 457 | `connect-states` | After Connect · connected, stop, request sent, cancel | NEW | Connect button states: not connected, connected, connect back, mutual and requested. |
| 458 | `connections-rest` | Connections · both lists, remove, search and none yet | NEW | Connections with both lists, search, remove and empty state. |
| 459 | `profile-roles` | Profiles · office, club and class rep | NEW | Role profiles: office, club and class rep cards. |
| 460 | `profile-missing` | Profile · blocked, deleted or not found | NEW | Profile missing states: blocked, deleted or not found. |
| 461 | `saved-collections` | Saved · open one, new collection and remove | NEW | Saved collections grid with open and new collection actions. |
| 462 | `profile-other` | Someone’s profile | REBUILD | Someone else's profile with Connect, Message and mutuals. |
| 463 | `profile-private` | Private profile | REBUILD | Private profile locked card with Request to connect. |
| 464 | `profile-edit` | Edit profile | EXTEND | Edit profile: photo, name, handle, bio, department toggle and theme row. |
| 465 | `profile-badges` | Badges | NEW | Badges shelf with earned and locked badges. |
| 466 | `profile-themes` | Profile themes (Plus) | NEW | Profile themes grid with free Emerald and locked Plus themes. |
| 467 | `theme-preview` | Themes · preview before you apply | NEW | Plus theme preview in Sunset before applying or trying for 24 hours. |
| 468 | `profile-frames` | Profile frames | REBUILD | Profile frames picker: free, Plus and earned rings. |
| 469 | `plus-sheet` | Plus subscription | FLAG | GSU Connect Plus subscription sheet. Feature switch `gsu_plus` is off at launch. |
| 470 | `plus-pay` | GSU Connect Plus · pay | FLAG | GSU Connect Plus pay sheet with month/year plan and payment method. Switch `gsu_plus` is off at launch. |
| 471 | `plus-paid` | GSU Connect Plus · welcome | FLAG | GSU Connect Plus welcome screen after payment. Switch `gsu_plus` is off at launch. |
| 472 | `plus-failed` | GSU Connect Plus · payment failed | FLAG | GSU Connect Plus payment failed screen with grace period. Switch `gsu_plus` is off at launch. |
| 473 | `plus-manage` | GSU Connect Plus · manage | FLAG | GSU Connect Plus manage screen with card, receipts and cancel. Switch `gsu_plus` is off at launch. |
| 474 | `plus-cancel` | GSU Connect Plus · cancel | FLAG | GSU Connect Plus cancel screen with keep, cancel and pause. Switch `gsu_plus` is off at launch. |
| 475 | `profile-followers` | Connections | NEW | Connections list with search and inline connect-back buttons. |
| 476 | `profile-qr` | My Connect Card · front | NEW | My Connect Card front: premium member card with tap-to-flip hint. |
| 477 | `profile-qr-back` | My Connect Card · back (QR) | REBUILD | My Connect Card back: QR code, handle, verified line and barcode foil strip. |
| 478 | `connect-card-reset` | Connect Card · reset my QR code | NEW | Connect Card reset page explaining old codes stop working. |
| 479 | `connect-reset-confirm` | Reset QR code · confirm | NEW | Reset QR code confirm alert with Cancel and Reset. |
| 480 | `card-scanned` | After scanning a card | REBUILD | After scanning a card: scanned mini profile sheet with Connect and Message. |
| 481 | `card-styles` | Card styles | REBUILD | Card styles picker: Emerald default plus locked Midnight, Sunrise and Gold. |
| 482 | `card-wallet` | Add to Wallet | NEW | Add to Wallet sheet with Apple and Google Wallet buttons. |
| 483 | `profile-lecturer` | Lecturer profile | REBUILD | Lecturer profile with teaching rows, office hours and Ask a question. |
| 484 | `profile-saved` | Saved posts | REBUILD | Saved posts collections grid on the Home tab bar. |
| 485 | `profile-requests` | Connection requests | NEW | Connection requests list with Confirm and Delete. |

## Open and blocked

- Wiring the 36 chapter states into the shipped profile, real photo upload, push delivery and QR scanning is still open.
- Plus rows stay off launch until `gsu_plus` is turned on and a payment provider is connected.
- Cross-chapter links wait for the chapters that own the targets.
