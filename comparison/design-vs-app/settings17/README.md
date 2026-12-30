# Chapter 17 — Settings & Safety (design 498–545)

39 design rows (The Door Book rows 498–545, flow `settings`; rows 529–537 belong to another chapter and are untouched). All 39 are built, captured at 375 and 320 in light and dark, and each row has its six-panel sheet rebuilt. Every row had a design plate rendered from the atlas renderer, so no row had to be built without one.

- Branch: `code/ch17-settings`, cut from `2a1aa98a`.
- Design plates: `settings17/design/<row>-<id>{,-dark}.png` (78 files, rendered from the atlas).
- App plates: `settings17/app/<row>-<id>-{375,320}{,-dark}.png` plus `<row>-<id>-sheet.png`, captured by `comparison/tools/settings/batch-settings.mjs` through the chapter's own `?settings17=<id>` door, signed in as the local double's founder persona.

## What changed in the app

| File | Change |
| --- | --- |
| `src/components/Settings17ChapterView.tsx` (new) | All 39 screens in one lazy chunk, one state per screen, internal back stack, Android hardware back and toasts. |
| `src/components/Settings17Base.tsx`, `Settings17ScreensA.tsx`, `Settings17ScreensB.tsx`, `Settings17ScreensC.tsx` (new) | Shared primitives and the 39 screens. |
| `src/lib/settingsDoor.ts` (new) | The 39 ids, the 13 Still rows, parent map and the `?settings17=<id>` door. CSS-free so the eager shell reads the door only. |
| `src/lib/settingsMotion.ts` (new) | Chapter motion pack (Quiet tier, max 320 ms) and the chapter's stylesheet injected by the lazy chunk, so first-load CSS adds 0 B. One reduced-motion twin per rule under both the OS query and `html[data-reduce-motion="true"]`. |
| `src/components/shell/MainShell.tsx` | Reads `?settings17=<id>`, lazy-mounts the chapter, hides the stage, pushed layer and tab bar while it is open, removes `?settings17=` on close. |
| `comparison/tools/settings/batch-settings.mjs` (new) | Capture driver for rows 498–545. |
| `comparison/design-vs-app/build.py` | 39 CURATED rows for Chapter 17. |

Budgets unchanged on first load: 162.2 KB JS / 41.7 KB CSS (limits 200 / 42.0). No ceiling raised.

## Switches at launch

No row in 498–545 hides behind a launch switch in `src/config/features.ts`; all 39 are reachable Settings/Safety states. Several rows mention features that are off at launch elsewhere (`anonymous_comments`, `rides`) but do not depend on those switches. The protected accessibility option **Less see-through** (row 511) is on by default and stays in the design.

## Motion (chapter tier: Quiet, max 320 ms)

- Enter push: x 100 % → 0 over `DUR.smooth` (320 ms) on EASE.ios. Back is reverse. Reduced twin: cross-fade 160 ms, no travel.
- Still rows, from the chapter's motion table: `settings-privacy`, `settings-blocked`, `settings-safety`, `moderation-how`, `my-reports`, `my-strikes`, `appeal-write`, `settings-mistakes`, `help-rest`, `terms-page`, `delete-account`, `delete-account-rest`, `delete-scheduled`. Opacity only, 180 ms everywhere, including moves into and out of them.
- Toggle knob uses the Tap spring, track colour 140 ms. Destructive confirms use the Modal (scale 0.94 → 1, scrim 0.4).
- One motion system: `src/lib/settingsMotion.ts`, in the lazy chunk. Old push layers are hidden while a chapter screen is open.

## Departures logged

1. **Door only, no in-app entry yet.** Every screen opens through `?settings17=<id>`; the chapter view sits beside the existing Settings screens and does not replace them. Wiring each row into the shipped Settings stack is still open.
2. **Local state, no persistence or migration.** Toggles, pickers, lists, verification and deletion flows work in local state only. No production SQL or migration was written.
3. **Twin rows rebuilt rather than edited in place.** Rows marked REBUILD/EXTEND (`settings-home`, `settings-account`, `download-data-states`, `settings-notifs`, `settings-quiet`, `settings-appearance`, `settings-download-data`, `settings-about`, `delete-account`, `delete-scheduled`, `settings-sheet-lang`, `settings-password`) are built as chapter states; the old screens remain until wired.
4. **Icon substitutes from `src/components/system/icons/final.tsx`.** CircleAlert → `AlertCircle`, Gavel → `Scale`, HeartHandshake → `HandHeart`, HelpCircle → `Contact`, Languages → `Globe`, ListChecks → `CheckCheck`, ScanFace → `IdCard`, Siren → `ShieldAlert`, Smartphone → `Phone`, User → `UserRound`, Music → `Volume2`, FileArchive → `Archive`, HardDrive → `HardDriveDownload`, Palette → `Contrast`. No new icon package was added.
5. **Cross-chapter links fall back to a toast.** Targets such as `legal-guidelines`, `chat-new`, `auth-welcome` delegate to `onOpenExternal`; the shell passes `false`, so the app shows the chapter's "opens with its own chapter" toast instead of jumping to another stack.
6. **Keyboard is drawn, not live.** Row 543 includes the on-device keyboard as a visual state; typing uses the real password inputs above it. `settings-mistakes` is the reference sheet for the error states.
7. **Report detail is a toast.** Row 518 opens a report result as a toast because the report detail target is not in this chapter.
8. **Reference sheet controls are static.** Row 523 (`settings-mistakes`) is a four-state reference sheet; its buttons show toasts and do not change account state.
9. **Sheet rows use local overlays.** Language and Anonymous posts in For You are drawn as sheets over a dimmed Settings/feed base, as the frames draw them.
10. **Camera, SMS and dialler actions are not wired.** Help calls, campus security and verification proof are toasts or file-placeholder rows in this web capture.

## Rows

| Row | Id | Name | Verdict | Status |
| --- | --- | --- | --- | --- |
| 498 | `settings-home` | Settings | EXTEND | Built from its frame plate; Shipped Settings screen; header Profile goes back, every row opens its own page, Sign out opens the confirm alert. |
| 499 | `settings-account` | Account | REBUILD | Built from its frame plate; Account section of the shipped Settings screen; replaces the old Account security twin. |
| 500 | `settings-devices` | Account · devices, sign out everywhere and recovery email | NEW | Built from its frame plate; Account · devices list; remove and sign-out-everywhere controls, recovery email change. |
| 501 | `twostep-setup` | Two-step sign-in · set up and sign in with it | NEW | Built from its frame plate; Account · optional two-step sign-in setup (required for admins by policy, not a launch flag). |
| 502 | `data-saver-choices` | Data saver · auto-play, upload quality, download and storage | NEW | Built from its frame plate; Data saver detail pickers (auto-play, upload quality, storage) behind Settings → Data saver. |
| 503 | `download-data-states` | Download my data · being prepared and ready | REBUILD | Built from its frame plate; Download my data request/ready state behind Settings → Account. |
| 504 | `settings-privacy` | Privacy & anonymity | NEW | Built from its frame plate; Privacy section; Still row (fades only). Includes the anonymity explainer, requests, blocked/muted, anonymous feed and App Lock links. |
| 505 | `settings-applock` | App Lock (Face ID / fingerprint) | NEW | Built from its frame plate; App Lock detail under Privacy; all rows local. |
| 506 | `settings-anon-feed` | Anonymous posts in my feed | NEW | Built from its frame plate; Privacy · anonymous posts in For You sheet over the For You feed. |
| 507 | `settings-notifs` | Notification settings | EXTEND | Built from its frame plate; Shipped Notification settings screen. |
| 508 | `settings-notifs-chats` | Chat notifications | NEW | Built from its frame plate; Notification settings → per-chat list. |
| 509 | `settings-quiet` | Quiet hours | EXTEND | Built from its frame plate; Shipped Quiet hours screen. |
| 510 | `settings-appearance` | Appearance | EXTEND | Built from its frame plate; Shipped Appearance screen. |
| 511 | `settings-visual` | Appearance · sound, high contrast and ‘solid glass’ | NEW | Built from its frame plate; Appearance → Accessibility/visual switches (Less see-through, High contrast, Sounds, Haptics, Reduce motion). Less see-through is the protected accessibility option. |
| 512 | `settings-data` | Data saver | NEW | Built from its frame plate; Settings → Data saver summary. |
| 513 | `settings-blocked` | Blocked accounts | NEW | Built from its frame plate; Privacy → Blocked accounts; Still row. Unblock is local with a toast. |
| 514 | `settings-muted` | Muted accounts | NEW | Built from its frame plate; Privacy → Muted accounts; Unmute local with toast. |
| 515 | `settings-download-data` | Download my data | EXTEND | Built from its frame plate; Account → Download my data request page. |
| 516 | `settings-safety` | Safety center | NEW | Built from its frame plate; Safety center; Still row. |
| 517 | `moderation-how` | How moderation works · reports, strikes and licences | NEW | Built from its frame plate; Safety center → How moderation works; Still row. |
| 518 | `my-reports` | My reports · list, one report and its result | NEW | Built from its frame plate; Safety center → My reports list; Still row. Row opens its result as a toast until the report detail screen exists. |
| 519 | `my-strikes` | My strikes · how many and when they end | NEW | Built from its frame plate; Moderation → My strikes; Still row. |
| 520 | `appeal-write` | Appeal · write it, sent and the answer | NEW | Built from its frame plate; Strike → Appeal writing page; Still row. |
| 521 | `verify-request` | Verification request · add proof, sent and refused | NEW | Built from its frame plate; Get verified → Verification request status (sent and refused); Still row. |
| 522 | `account-correct` | Account · correct my name, level or department | NEW | Built from its frame plate; Account → Correct my details (level, department, name with proof); saves are local. |
| 523 | `settings-mistakes` | Settings · password mistakes, nobody blocked, under-18 locks, App Lock failures | NEW | Built from its frame plate; Settings reference sheet for four small states: password errors, nobody blocked, under-18 locks, App Lock failures; Still row. |
| 524 | `get-help` | Get help now | NEW | Built from its frame plate; Safety center / self-harm report → Get help now; calls and chat are toasts/links as the frame shows. |
| 525 | `settings-help` | Help & feedback | NEW | Built from its frame plate; Help & feedback search landing. |
| 526 | `help-rest` | Help · answer, search, contact and bug report | NEW | Built from its frame plate; Help → Contact support / answer form with diagnostic line; Still row. |
| 527 | `settings-about` | About & independence | REBUILD | Built from its frame plate; Shipped About twin, rebuilt with the independence promise. |
| 528 | `terms-page` | Terms, Privacy & Guidelines | NEW | Built from its frame plate; Terms, Privacy & Guidelines reading page with contents sheet; Still row. |
| 538 | `signout-alert` | Sign out · alert | NEW | Built from its frame plate; Sign out confirm alert over Settings; drafts stay on device. |
| 539 | `delete-account` | Delete account | EXTEND | Built from its frame plate; Delete account first step (type DELETE); Still row. |
| 540 | `delete-account-rest` | Delete account · password, last question and the 30 days | NEW | Built from its frame plate; Delete account second step (password, reason, 30 days); Still row. |
| 541 | `delete-scheduled` | Delete account · scheduled, change my mind | REBUILD | Built from its frame plate; Delete account scheduled state with Keep my account; Still row. |
| 542 | `settings-sheet-lang` | Language | EXTEND | Built from its frame plate; Language sheet over Settings. |
| 543 | `settings-password` | Change password | EXTEND | Built from its frame plate; Change password page with the on-device keyboard state; Save shows the mistakes reference. |
| 544 | `settings-verify` | Request verification | NEW | Built from its frame plate; Settings → Request verification (badge choice); leads to verify-request. |
| 545 | `chat-notifs-one` | Notifications for one chat | NEW | Built from its frame plate; Per-chat notifications detail reached from Chat notifications. |

## Open and blocked

- Wiring the 39 chapter states into the shipped Settings stack and persistence is still open.
- Verification, deletion and two-step setup need backend work (file-only migration if added later; none added now).
- Cross-chapter navigation waits for the chapters that own the targets.
