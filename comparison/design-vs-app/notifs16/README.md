# Chapter 16 — Notifications & Widgets (design 486–497)

12 design rows (The Door Book rows 486–497, flow `notifs`). All 12 are built, captured at 375 and 320 in light and dark, and each row has its six-panel sheet rebuilt. Every row had a design plate rendered from the atlas renderer, so no row had to be built without one.

- Branch: `code/ch16-notifs`, cut from `2a1aa98a`.
- Design plates: `notifs16/design/<row>-<id>{,-dark}.png` (24 files, rendered from the atlas).
- App plates: `notifs16/app/<row>-<id>-{375,320}{,-dark}.png` plus `<row>-<id>-sheet.png`, captured by `comparison/tools/notifs/batch-notifs.mjs` through the chapter's own `?notifs16=<id>` door, signed in as the local double's founder persona.

## What changed in the app

| File | Change |
| --- | --- |
| `src/components/Notifs16ChapterView.tsx` (new) | All 12 screens in one lazy chunk, one state per screen, internal back stack, Android hardware back and toasts. |
| `src/components/Notifs16Base.tsx`, `Notifs16Screens.tsx` (new) | Shared primitives and the 12 screens. |
| `src/lib/notifsDoor.ts` (new) | The 12 ids, 5 Home-tab rows, 6 static reference rows, parent map and the `?notifs16=<id>` door. CSS-free so the eager shell reads the door only. |
| `src/lib/notifsMotion.ts` (new) | Chapter motion pack (Standard tier, max 480 ms) and the chapter's stylesheet injected by the lazy chunk, so first-load CSS adds 0 B. One reduced-motion twin per rule under both the OS query and `html[data-reduce-motion="true"]`. |
| `src/components/shell/MainShell.tsx` | Reads `?notifs16=<id>`, lazy-mounts the chapter, hides the stage and pushed layer, keeps the real Home tab bar only on the 5 tab rows (Home active behind them, previous tab restored on close), removes `?notifs16=` on close. |
| `comparison/tools/notifs/batch-notifs.mjs` (new) | Capture driver for rows 486–497. |
| `comparison/design-vs-app/build.py` | 12 CURATED rows for Chapter 16. |

Budgets unchanged on first load: 162.2 KB JS / 41.7 KB CSS (limits 200 / 42.0). No ceiling raised.

## Switches at launch

No Chapter 16 row itself hides behind a launch switch, but three rows draw content whose feature switch is **off at launch** in `src/config/features.ts`:

- `daily_drop` (Daily Drop) — off at launch. Drawn in rows 487 (Daily Drop row), 495 (countdown widget) and 497 (gallery entry). The widget and row exist as the frames draw them and show the frame copy; they do not open a live feature.
- `campus_clash` (Campus Clash) — off at launch. Drawn in rows 496 (scoreboard widget) and 497 (gallery entry).
- `rides` (Ride share) — off at launch. Drawn in row 488 (trip request row).

All three are built because the frames draw them, and their controls show a toast naming the launch state instead of opening live screens.

## Motion (chapter tier: Standard, max 480 ms)

- Enter push: x 100 % → 0 over `DUR.smooth` (320 ms) on EASE.ios; back is reverse. Reduced twin: cross-fade 160 ms, no travel.
- New notification row enters from the top with an accent tint. The chapter rule asks for a 1.2 s tint; the Standard tier caps animation at 480 ms, so the row slide and tint settle in one 480 ms pass and then rest.
- Mark all read: local row dots settle with a 20 ms stagger (no long animation).
- Lock-screen and widget rows 492–497 are **static reference art**: the chapter rules say they are static and not animated. They render with no enter animation and no running transitions.
- Press and toggle: 0.97 scale on buttons; rows tint, never scale.
- One motion system: `src/lib/notifsMotion.ts`, in the lazy chunk. Old push layers are hidden while a chapter screen is open.

## Departures logged

1. **Door only, no in-app entry yet.** Every screen opens through `?notifs16=<id>`; the chapter view sits beside the shipped Notifications screen. Wiring each row into the live app is still open.
2. **Local state only.** Filters, Mark all read, vouch actions and toggles are local state; no persistence, no production SQL and no migration.
3. **Home tab bar uses the shell's real tab bar.** Rows 486, 487, 488, 489 and 491 keep the real Home tab bar with Home active, matching the frames' `hasBar`; the live unread badge count comes from the local fixture, not the design's "3" (it shows the fixture's count).
4. **Lock-screen photo replaced by a gradient.** Rows 492–494 use a gradient wash with the same contrast and grey-green notification cards instead of the design's campus photo asset, which is not in the repo. No text or control changed.
5. **Widget wallpaper is drawn with CSS gradients.** Rows 495–496 use the same pale green-to-lavender wash and widget colours; the wallpaper is not an asset.
6. **Daily Drop and Campus Clash glyphs use nearest icons.** Daily Drop uses the `Cpu` glyph, the Check-in icon uses `ScanQrCode`, and the Calendar/Alarm/Flame/Streak glyphs come from `src/components/system/icons/final.tsx`. No new icon package was added.
7. **Emoji removed from copy.** The design writes a fire emoji after the streak and a crying emoji in the reply quote. The emoji guardrail bans unapproved interface emoji, so rows 486, 488 and 492 read as plain text ("Same here!", "14-day flame"). The meaning is unchanged.
8. **Lock-screen and widget rows are static.** They are reference frames: no animation runs, and the Snooze, Check in, Undo and widget buttons show a toast or move to the matching static frame; they do not drive real iOS/Android lock-screen or home-screen widgets.
9. **Notification thumbnails are gradient placeholders.** Rows 486 uses small gradient squares where the frame shows post thumbnails; no remote image asset is loaded.
10. **Vouch sheet is drawn as a local bottom sheet.** Row 490 is a bottom sheet over a dark scrim as the frame draws it; Confirm and Decline return to Notifications with a toast.

## Rows

| Row | Id | Name | Verdict | State of |
| --- | --- | --- | --- | --- |
| 486 | `notifs` | Notifications | EXTEND | Shipped Notifications screen (Activity) on the Home tab; filter chips, grouped rows, row targets. |
| 487 | `notif-types` | Notifications · other row types | NEW | Notifications extended row types sheet under Activity. |
| 488 | `notif-rows-more` | Notifications · reply, vouch, reminders, results and trip rows | NEW | Notifications more-row variants (reply, vouch, reminders, report, verification, trip). Trip row uses `rides`, off at launch. |
| 489 | `notif-filters` | Notifications · what each filter shows | NEW | Notifications filter view for Official notices. |
| 490 | `vouch-request` | Vouch request (received) | NEW | Vouch request detail opened from the vouch row in notifications. |
| 491 | `notifs-empty` | Notifications · empty | REBUILD | Notifications empty state on Home tab. |
| 492 | `lockscreen` | iOS lock screen notifications | NEW | iOS lock-screen rich push reference frame (static art): class reminder, official notice, streak warning. |
| 493 | `lockscreen-actions` | Lock screen · Check in and Snooze | NEW | Lock-screen expanded notification with Check in and Snooze actions (static art). |
| 494 | `lock-snoozed` | Lock screen · snoozed | NEW | Lock-screen snoozed notification with Undo (static art). |
| 495 | `widget` | Home-screen widgets | NEW | Home-screen widgets reference frame (static art): Next class, Streak, Daily Drop (`daily_drop` off at launch). |
| 496 | `widget-more` | Home-screen widgets · 2 new | NEW | Home-screen widgets reference frame (static art): Chats, Check-in, Campus Clash (`campus_clash` off at launch). |
| 497 | `widget-gallery` | Widget gallery & settings | NEW | Widget gallery and settings reached from Settings → Appearance → Widgets. |

## Open and blocked

- Wiring the 12 chapter states into the shipped Notifications screen, real push delivery, lock-screen actions and widgets is still open.
- Widgets and lock-screen actions for `daily_drop`, `campus_clash` and `rides` stay reference-only while those switches are off at launch.
- Cross-chapter links wait for the chapters that own the targets.
