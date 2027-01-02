# Chapter 06 — Anonymous (design 129–152)

24 design rows (The Door Book rows 129–152, flow `pulse`). All 24 are built in one lazy chapter view, captured at 375 and 320 in light and dark, and each row has its six-panel sheet in `sheet/`. Every row had a design plate rendered from the atlas renderer.

- Branch: `code/ch06-anon`, cut from `bf7b4b04`.
- Design plates: `anon/design/<row>-<id>{,-dark}.png` (48 files, rendered from the atlas).
- App plates: `anon/app/<row>-<id>-{375,320}{,-dark}.png` captured by `comparison/tools/anon/batch-anon.mjs` through the chapter's own `?anon=<id>` door, signed in as the local double's founder persona.
- Sheets: `anon/sheet/<row>-<id>-sheet.png` (design, design dark, 375, 375 dark, 320, 320 dark; built with `comparison/tools/signup/sheet.py`).

## What changed in the app

| File | Change |
| --- | --- |
| `src/components/Anon06ChapterView.tsx` (new) | All 24 screens in one lazy chunk, internal back stack, Android hardware back and toasts. Reads the workspace's real `confessions` rows and calls the real `my_confessions` RPC for My anonymous posts. |
| `src/components/Anon06Base.tsx` (new) | Shared pieces (initials avatar, indigo card, rows, sheet, alert, note) and the chapter's own drawn glyphs. Repo icons otherwise. |
| `src/components/Anon06ScreensA.tsx`, `Anon06ScreensB.tsx` (new) | The 24 screens. |
| `src/lib/anonDoor.ts` (new) | The 24 ids, the five tab-bar rows, the tab each draws active, the parent map and the `?anon=<id>` door. CSS-free so the eager shell reads the door only. |
| `src/lib/anonMotion.ts` (new) | Chapter page transition and the chapter's stylesheet injected by the lazy chunk, so first-load CSS adds 0 B. |
| `src/components/shell/MainShell.tsx` | Reads `?anon=<id>`, lazy-mounts the chapter, hides the stage and pushed layer, keeps the real tab bar on the five rows whose frames draw it (Explore, or Home for the media feed), removes `?anon=` on close. Tab bar does not minimise while a chapter row is open, so all five items show at 320. |
| `comparison/tools/anon/batch-anon.mjs` (new) | Capture driver for rows 129–152: app plates, design plate copy, six-panel sheets, duplicate-375-light check. |
| `comparison/design-vs-app/build.py` | 24 CURATED rows for Chapter 06. |

Existing code that works is kept untouched: `ConfessionsView.tsx`, `AnonymousComments.tsx`, `engagement.ts`, `postEngagementService.ts`, `feedMotion.ts` and the feature registry. Nothing was redesigned outside rows 129–152. No SQL, no migration.

## Real data and fixtures

Real backend data used in the capture:

- **129 pulse-feed** reads the signed-in workspace's real anonymous `confessions` rows (the mock returns `w1`, `w2`, `vc2`). Cards show the post's category instead of a department, because an anonymous row has no department. Laugh and skull counts show 0 where the row has no such counters; fire is the real upvote count.
- **130 pulse-detail** shows the text and time of the first real anonymous post. Comment text, comment aliases and the comment count are the frame fixture (there is no loaded comment list for the chapter screen).
- **132 gists-mine** calls the real `my_confessions` RPC. The founder fixture owns no anonymous posts, so the two cards are the frame fixture.
- **148 anon-search** filters the real anonymous posts by the typed word; when the fixture has no match it shows the frame results.

Frame fixtures (no RPC in the mock, or a drawn state with no data source):

- 137 media feed cards (the mock has no anonymous photo or poll rows; the photo is a CSS placeholder).
- 138 reaction counts and the reaction picker, 140 staff card and management totals, 141–147 drawn states and copy, 150 trending topics (the real app has `trending_topics`; the mock does not), 151 hidden card, 152 voice card, 146 skeleton and empty state, and the menu/sheet rows of 133, 134, 144.
- 131 keyboard is drawn in the chapter; a web capture has no OS keyboard.

## Switches

Every switch ships on. This branch turns `anonymous_comments` on: `src/config/features.ts` now has `defaultEnabled: true` and `atLaunch: true`, `LAUNCH_SCOPE.anonymousComments` follows it, and `docs/feature-switches.md` shows it as on. The tests that locked the old default are updated (`tests/feature-switches.test.ts`, `tests/launch-scope.test.tsx`, comment in `tests/anonymous-comments-browser.test.mjs`). The server RPC guard on `submit_anonymous_comment` stays in place. Row 147 (anon-off) is built as a screen and shows the state the design draws. Row 143 (anon-comments-off) keeps the per-post comments-off state; it is not the feature switch.

## Departures and open notes

- **Quote mark.** Each feed card has the design's faint two-mark quote at the top-left, drawn as a text glyph (`“`) behind the card text.
- **Emoji reactions.** The design plates use emoji (fire, laugh, skull, and the picker grid). This repo forbids emoji in `src/`, so the cards and picker use line icons: repo Flame, SmilePlus, and the chapter's own drawn skull, plus a few drawn reaction marks.
- **Drawn glyphs.** The repo icon set has no trending-down, minus, message-bubble-with-dots, message-off, inbox, pause-circle, hash, poll-bars, skull, gavel, a document-with-bars insights mark or a notifications bell, so the chapter draws them in `Anon06Base.tsx` / the screen files on the same 24 grid. The compose poll button and the Management view header use the chapter poll-bars glyph; the Open Campus insights link ends with the chapter document-with-bars glyph; the media feed notifications button uses the chapter bell with a red unread dot and opens the app's Notifications tab. The mask/ghost mark uses the repo Ghost icon throughout.
- **Photo in 137.** The blurred photo is a CSS gradient placeholder, not a real photo; no photos are bundled.
- **Data differences.** Real rows in 129/130/132/148 carry different words, categories and counts from the plates because they are real data. Labels show the category, not a department.
- **Status bar.** The app chapter has no iOS status bar or home indicator; the plates draw the device frame.
- **131 keyboard.** The QWERTY panel is drawn for the plate and is not interactive; a real device shows the system keyboard.
- **No writes in the chapter.** Post, Delete, Report, Copy and similar taps open the sibling screen or show the app's toast. No row writes to the database during the capture, so the delete confirm does not remove a real row.
- **149 at 320.** The explainer sheet fills nearly the whole 320×640 viewport because its content is taller than the design's 640 px sheet; at 375 it sits as the design draws it.
- **Tab bar.** The five tab rows use the app's real tab bar. Explore is active on 129/150/151/152 and Home is active on 137, as the frames draw. All five items stay visible at 320.

## Rows

| Row | Id | Name | Verdict | Result | Notes |
| --- | --- | --- | --- | --- | --- |
| 129 | `pulse-feed` | Anonymous · feed | REBUILD | Built | Real anonymous rows; category label; Say something capsule; real Explore tab bar. |
| 130 | `pulse-detail` | Anonymous · post detail | REBUILD | Built | Real first post; frame comments and counts. |
| 131 | `pulse-compose` | Anonymous · compose | NEW | Built | Drawn keyboard and character ring. |
| 132 | `gists-mine` | My anonymous posts | REBUILD | Built | `my_confessions` RPC; frame fixture when empty; hourglass line under the first card. |
| 133 | `gist-menu-other` | Anonymous post · menu | NEW | Built | Drawn message-bubble glyph. |
| 134 | `gist-menu-own` | Your anonymous post · menu | NEW | Built | Delete opens confirm. |
| 135 | `gist-delete-confirm` | Delete confirm | NEW | Built | Dark alert over skeleton. |
| 136 | `gist-attach` | Compose with poll | NEW | Built | Full title fits at 320. |
| 137 | `gist-media-feed` | Photo and poll in feed | NEW | Built | CSS photo placeholder; chapter bell with red dot; Home tab bar. |
| 138 | `gist-react` | Reactions | NEW | Built | Line icons instead of emoji. |
| 139 | `gist-under18` | Locked for under 18 | NEW | Built | Dark state page. |
| 140 | `anon-staff-view` | Staff and management view | REBUILD | Built | Read-only note and totals card. |
| 141 | `gist-blocked` | Stopped by filter | NEW | Built | Flagged name; dark page. |
| 142 | `gist-sent` | Post sent | NEW | Built | Single-line title at 320. |
| 143 | `anon-comments-off` | Comments off | NEW | Built | Screen state; no switch change. |
| 144 | `anon-comment-menu` | Comment menu | NEW | Built | Dark sheet. |
| 145 | `anon-near-you` | Near you | NEW | Built | Dark location prompt. |
| 146 | `anon-states` | Empty and loading | REBUILD | Built | Skeleton cards; drawn inbox glyph. |
| 147 | `anon-off` | Anonymous paused | NEW | Built | Screen state; drawn pause glyph. |
| 148 | `anon-search` | Search | NEW | Built | Real filter with frame results; chips wrap at 320. |
| 149 | `pulse-explainer` | How anonymity works | REBUILD | Built | Sheet over dim page; drawn gavel glyph. |
| 150 | `pulse-trending` | Trending topics | REBUILD | Built | Frame fixture; down and flat glyphs drawn. |
| 151 | `pulse-hidden` | Sensitive content hidden | REBUILD | Built | Blur card with reveal; blue support box. |
| 152 | `pulse-voice` | Voice gist | REBUILD | Built | Waveform narrows at 320. |

## Verify

```
node comparison/tools/anon/batch-anon.mjs all
npm run lint
npx tsc --noEmit
npm run build
npm run check:budget
npm run test:signin && npm run test:gates && npm run test:campus-tools && npm run test:timetable && npm run test:campus-notices && npm run test:explore-discovery && npm run test:prototype-alignment && npm run test:chunk-failure && npm run test:feature-switches && npm run test:design-guards
```

## Open

- Cross-chapter targets (Report reasons, Share sheet, Create menu, Settings, Community guidelines, Campus insights, Permissions) show a plain toast or stay in the chapter; those targets live in other chapters.
- The chapter does not publish, delete or report rows; it opens the drawn next screen or shows a toast.
- `anonymous_comments` stays at the repo's launch default; no SQL was added.
