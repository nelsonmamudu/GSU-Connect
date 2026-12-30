# Chapter 18 — System States (design 546–568)

23 design rows (The Door Book rows 546–568, flow `states`). All 23 are built, captured at 375 and
320 in light and dark, and each row has its six-panel sheet rebuilt. Every row had a design plate
rendered from the atlas renderer, so no row had to be built without one.

- Branch: `code/ch18-states`, cut from `2a1aa98a` (same base as Chapters 19 and 20).
- Design plates: `states/design/<row>-<id>{,-dark}.png` (46 files, rendered from the atlas).
- App plates: `states/app/<row>-<id>-{375,320}{,-dark}.png` plus `<row>-<id>-sheet.png`,
  captured by `comparison/tools/states/batch-states.mjs` through the chapter's own `?state18=<id>`
  door, signed in as the local double's founder persona (Amina Bello Musa · Founder).

## What changed in the app

| File | Change |
| --- | --- |
| `src/components/StatesChapterView.tsx` (new) | All 23 screens in one lazy chunk, one state per screen, internal back stack, Android hardware back and toasts. |
| `src/components/StatesBase.tsx`, `StatesScreens.tsx` (new) | Shared primitives and the 23 state/reference screens. |
| `src/lib/stateDoor.ts` (new) | The 23 ids, the 2 tab-bar states (`state-slow`, `state-skeleton-chat`), the 3 Still rows and the `?state18=<id>` door. CSS-free so the eager shell reads the door only. |
| `src/lib/statesMotion.ts` (new) | Chapter motion pack (Quiet tier, max 320 ms) and the chapter's whole stylesheet injected by the lazy chunk, so first-load CSS stays at 0 B added. One reduced-motion twin per rule under both the OS query and `html[data-reduce-motion="true"]`. |
| `src/components/shell/MainShell.tsx` | Reads `?state18=<id>`, lazy-mounts the chapter, hides the stage and pushed layer, keeps the real tab bar only on the 2 tab states (Campus active behind them, previous tab restored on close), removes `?state18=` on close. |
| `comparison/tools/states/batch-states.mjs` (new) | Capture driver for rows 546–568. |
| `comparison/design-vs-app/build.py` | 23 CURATED rows for Chapter 18. |

Budgets unchanged: first-load JS and CSS do not grow on first load (the chapter stylesheet lives in
the lazy chunk). No ceiling raised.

## Which app screen each state belongs to

| Row | Id | State of | Trigger / switch at launch |
| --- | --- | --- | --- |
| 546 | `state-offline` | Every screen while the device is offline | Runtime network loss. No feature switch. |
| 547 | `state-error` | Error boundary for every screen | Runtime render/data failure. No feature switch. |
| 548 | `state-slow` | Pulse home feed under low bandwidth | Runtime slow connection. Uses the real tab bar. No feature switch. |
| 549 | `state-maintenance` | App-wide gate before sign-in and on every screen | `maintenance_mode` system flag — **off at launch**. |
| 550 | `state-update` | App-wide hard-update gate before sign-in | `min_app_version` system flag — **off at launch**. Leads to 563. |
| 551 | `state-blocked` | Account gate after sign-in for a suspended account | `suspended_until` on the account — **off at launch**. |
| 552 | `state-ratelimit` | Sign-in screen after repeated failed attempts | Runtime rate limit. No feature switch. |
| 553 | `state-camera-denied` | Create · moment camera permission gate | Runtime OS permission. No feature switch. |
| 554 | `state-404` | Post detail for a deleted or private post | Runtime missing/private post. No feature switch. |
| 555 | `state-toasts` | Shared toast and in-app banner system | Reference sheet over every screen. |
| 556 | `state-empty-saved` | Empty states for Saved, Requests, Moments and Clash | Reference sheet, four app lists. |
| 557 | `state-skeleton-chat` | Chats tab loading skeleton | Runtime loading. Uses the real tab bar. No feature switch. |
| 558 | `lib-loading` | Shared loading skeletons for every list | Reference sheet. |
| 559 | `lib-errors` | Shared inline error, offline, slow and back-online strips | Reference sheet over every list. |
| 560 | `lib-forms` | Shared form field states and working buttons | Reference sheet on sign-in and settings forms. |
| 561 | `lib-confirms` | Shared confirm boxes | Reference sheet (overlay row); each opens from its own screen. |
| 562 | `lib-toasts` | Shared toast list with words and icons | Reference sheet. |
| 563 | `update-progress` | Update gate progress variant after 550 | Android in-app update; iPhone says App Store. `min_app_version` — **off at launch**. |
| 564 | `feature-off` | Feature screen when an admin switches that feature off mid-use | Feature flag (copy uses `rides`); flag flip — **not switched off at launch**. |
| 565 | `lib-layouts` | Responsive layout reference: small phone, largest text, tablet, computer | Reference sheet. |
| 566 | `outside-emails` | Product emails in one design (code, reset, approved, etc.) | Reference sheet; sent outside the app. |
| 567 | `outside-website` | Public website: front page, download, delete account, 404 | Reference sheet; outside the app. |
| 568 | `outside-safety-icons` | Public safety page, app icon, Android splash, store pictures | Reference sheet; outside the app. |

No row in 546–568 carries a launch feature switch in `src/config/features.ts`; the conditional
system flags above are named and are off (or normal) at launch.

## Motion (chapter tier: Quiet, max 320 ms)

- Enter push: x 100 % → 0 over `DUR.smooth` (320 ms) on EASE.ios. Back is the reverse. Reduced
  twin: cross-fade 160 ms, no travel.
- Still (safety) rows, from the chapter's motion table: `state-blocked`, `outside-website`,
  `outside-safety-icons`. Opacity only, 180 ms everywhere, including moves into and out of them.
- Maintenance, update and suspended rows: 240 ms fade, no loop, no illustration motion.
- Skeleton shimmer is a single 220 ms opacity settle on text lines, not an endless loop; the
  reduced-motion twin removes it under both the OS query and `html[data-reduce-motion="true"]`.
- Press and toggle: 0.97 scale on buttons; rows tint, never scale.
- One motion system: `src/lib/statesMotion.ts`, in the lazy chunk. Old push layers are hidden while
  a chapter screen is open.

## Departures logged

1. **Door only, no in-app entry yet.** Every state opens through `?state18=<id>`; the chapter view
   sits beside the existing offline/error handling and the old States screens remain. Runtime
   hooks that would raise these states in the real flows (error boundary, maintenance gate,
   update gate, suspension gate, camera permission) are not wired into the shipped screens yet.
   This is stated so the states are not mistaken for live gates.
2. **Reference rows are drawn inside the phone frame.** Rows 555–556, 558–562 and 565–568 are
   library or outside-the-app references (emails, website, safety icons, store pictures). They
   are built as phone-frame reference sheets, not as app routes, because the Book frames them
   that way. One state per frame.
3. **Icon substitutes from `src/components/system/icons/final.tsx`.** The design imports icons
   missing from the project alias: CloudAlert → `AlertCircle`, Wrench → `Settings`, CameraOff →
   `Camera`, CloudOff → `WifiOff`, Inbox → `FileText`, FileX → `FileText`, Wrench (maintenance
   blue tile) → `Settings`. No new icon package was added.
4. **Cross-chapter links fall back to a toast.** Targets such as `settings-help`, `legal-guidelines`,
   `appeal-write`, `forgot`, `create-gallery`, `home-foryou` delegate to `onOpenExternal`; the shell
   passes `false`, so the app shows the chapter's existing "opens with its own chapter" toast
   instead of jumping to another chapter's stack.
5. **Tab bar states use the real Campus tab bar.** `state-slow` and `state-skeleton-chat` keep the
   shell's real tab bar with Campus active behind them, matching the frames' `hasBar`; all other
   rows hide it.
6. **Update progress figures are frame copy.** The frame shows "61%" with "3.1 MB of 5 MB"; the
   progress bar fills to 61% and goes to 100% only when the test action is used. Restart and Try
   again do not relaunch the app in a web capture.
7. **Reference sheet internal controls are static.** Confirm boxes (561), email cards (566),
   website cards (567) and safety/store tiles (568) are specimens; they do not open real dialogs or
   external sites.
8. **Avatar/icon details.** No photo avatars are used; the in-app banner uses an icon tile as the
   frame draws it. App icon rings are drawn with CSS rings, not the shipped icon asset.
9. **Skeleton shimmer is single-pass.** The design text says "shimmer only on text lines"; the
   Quiet tier caps motion at 320 ms, so the shimmer is one 220 ms settle instead of a loop.
10. **Camera permission row uses the generic camera icon.** No slashed-camera icon exists in the
    alias; the purple tile keeps the frame's colour and wording.

## Open and blocked

- Runtime gates (offline capture, error boundary, maintenance, update, suspension, rate limit)
  are built as screens under the door; wiring each to the live app flow is still open.
- No production SQL or migration was written for this chapter; all rows are local state.
- Cross-chapter navigation from these states waits for the chapters that own the targets.
