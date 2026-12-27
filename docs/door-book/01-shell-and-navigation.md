# 01 · Shell and navigation

**Frame.** 390 x 844 CSS px per screen (iPhone 14/15 class). The atlas draws a 10 px black bezel around it; ignore the bezel. Dynamic Island 122x34 at top 11. Android frames use a 16 px camera dot.

## Bottom bar
| Tab | Root screen | Notes |
|---|---|---|
| Home | `home-foryou` | Tab 1. Three sub-tabs: For You, Connections, Campus (stream). |
| Explore | `explore-home` | Tab 2. Search, Anonymous, Clips, Events, Market*, Rides*, Library, Deals, Spotlight*, Live*, QR, Clash*. |
| Create (+) | `create-menu` | Centre action, not a destination. Opens the create sheet. |
| Chats | `chats-list` | Tab 4. Unread count badge. |
| Campus | `campus-today` | Tab 5. The utility dashboard (the toolbox). Not the Campus sub-tab of Home. |

Order in the design on every screen that draws the full bar: Home, Explore, Create, Chats, Campus. The agent's PDF says 'Home - Explore - Chats - Campus with Create in the middle'; that is the same bar read as four destinations plus the middle button. * = behind a dark switch, tile hidden at launch.

The bar is hidden on: splash, onboarding, auth, setup, camera and create flows, full-screen viewers (Moments, Clips, photo), chat-thread, sheets and alerts, calls, system states, the admin console. Everything else shows it. (Measured: 167 of 667 frames draw the full five-item bar.)

## Home, inside
* Three sub-tabs on one feed area: `home-foryou` (For You), `home-following` (**Connections**, chronological, no anonymous, no algorithm), `home-campus` (Campus stream: verified notices, class-group updates, deadlines).
* Header: avatar (top-left) -> `profile-me`; search -> `search-recent`; bell -> `notifs`.
* Ring row: your ring -> `moment-mine-play` (D-003, was `moments-mine`); other rings -> `moments-viewer`; gold rings -> `notice-story`.
* Anonymous cards: max 1 in 6, only on For You, indigo with a mask label; tap -> `pulse-detail`.
* Today card: tap -> `campus-today` (D-007).
* Sort chip 'Top v' at the right end of the tab strip on For You -> `feed-order` (ADD).

## Two things called Campus
| | Campus **tab** (bar) | Campus **sub-tab** (inside Home) |
|---|---|---|
| Root | `campus-today` | `home-campus` |
| What | Utility dashboard of cards: Today, timetable, notices, past questions, GPA, library, check-in, focus, deals, map | A stream of what offices and classes post |
| Shared code | none | none |

## Anonymous (A-002)
There is **no Anonymous tab**. Doors: `explore-home` -> `pulse-feed`; For You cards -> `pulse-detail`; `pulse-feed` -> `pulse-compose`, `pulse-trending`, `anon-near-you`, `anon-search` (ADD), the card `...` -> `gist-menu-other` / `gist-menu-own`. Switch `confessions` (on).

## Create (+)
`create-menu` offers: `create-camera`, `clips-create`, `create-text`, `create-poll`, `create-voice`, `pulse-compose`, `meme-templates`, `group-new`, `event-create`, `library-upload`, `notice-create`, `content-types`. Role-dependent rows (`notice-create`, `library-upload`) show only for lecturers, staff and class reps.

## Role entries
| Role | Where the extra door appears |
|---|---|
| Student | everything above |
| Class rep | `profile-me` -> `role-tools` -> `classrep-home` |
| Lecturer | `profile-me` -> `role-tools` -> `lect-home`; check-in tile on Campus becomes the lecturer start (`checkin-lecturer-start`) |
| Office / staff | `role-tools` -> `office-home` |
| Management | `role-tools` -> management console (admin-*, scoped) |
| Admin / founder | `role-tools` -> `admin-dashboard`; also the web console `admin-web` |
| Applicant (pending) | `home-pending` only |

## Global triggers (not taps)
Session ended -> `signout-system`. Terms changed -> `terms-new`. Maintenance -> `state-maintenance`. Update needed -> `state-update`. Emergency push -> `emergency-student`. Suspended -> `state-blocked`. Switch flipped off -> `feature-off`. Deep link signed out -> `login-lookup`.

## Round 2 additions to the shell (decisions in `12-decisions.md`)

### Check-in on Campus, by role (DEC-12, U-022)
Campus draws one check-in tile (row 2, column 2) and a hero-card button. **Students** see 'Check-in' -> `checkin-student`. **Lecturers** see 'Start check-in' in the same slot and the same pink tile -> `checkin-lecturer-start` (or `checkin-lecturer-code` while a session is live). It replaces the student tile; it is never drawn beside it. The role decides, not a switch.

### Small phones, 375 and 320 (DEC-13)
375 shrinks (margins 20, fluid widths). 320 re-flows: margin 16, tile grids lose a column (Campus 4 -> 3), tile sub-labels are hidden, the sort chip becomes icon-only. Never hide an action, a price, a status or a safety line. Full table in `12-decisions.md`.

### Android (DEC-14)
The 390x844 frame is the Android target as well. Differences: system insets instead of 54 / 34, system Back closes sheets first, 'Fingerprint' and 'Play Store' wording, system dialogs for permissions. Chapter 22 holds the only Android frames.
