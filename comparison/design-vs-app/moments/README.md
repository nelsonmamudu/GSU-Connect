# Chapter 08 · Moments, Notices & Clips (rows 195–219)

25 screens from `docs/door-book/chapters/08-moments.md`, built in the app behind
the chapter's own door:

```
?moments=<id>            open one row directly
?moments=<id>&state=...  open one state of a multi-state row
```

`state` is accepted by `moment-states` (`loading`, `failed`, `ended`) and
`clips-tabs-states` (`empty`, `loading`). Closing the chapter clears both query
params. `clips-viewer` is the only row that keeps the app's real tab bar, with
Explore active; every other row hides it.

## Files

- `src/lib/moments08Door.ts` — 25 ids, tab-row set, parent map, state list, door reader.
- `src/lib/moments08Motion.ts` — chapter CSS (injected by the lazy chunk), route animation.
- `src/components/Moments08Base.tsx` — shared chrome, sheet/action sheet, drawn keyboard, photo/face helpers, chapter-drawn icon glyphs.
- `src/components/Moments08ScreensA.tsx` — rows 195–207.
- `src/components/Moments08ScreensB.tsx` — rows 208–219.
- `src/components/Moments08ChapterView.tsx` — lazy chunk entry, stack/back/Android back.
- `src/components/shell/MainShell.tsx` — door wiring (`momentsScreen`, tab effect, close/clear, hide tab bar, lazy mount).
- `src/config/features.ts` — `creator_tips` changed from off/not-built to on (`atLaunch: true`, `enforcement: 'rpc'`); `moments` stays on.
- `tests/launch-scope.test.tsx`, `docs/feature-switches.md` — lock and document `creator_tips` on.
- `public/ch08/p1…p12.jpg` — renderer stills copied locally; `Moments08Base` maps photos and face crops exactly as the atlas renderer does.
- `comparison/tools/moments/batch-moments.mjs` — capture driver (375×844 and 320×640, light and dark).
- `design/` 50 design plates, `app/` 112 captures, `sheet/` 25 six-panel sheets.

## Rows

| Row | Screen | States / chrome | Notes |
| --- | --- | --- | --- |
| 195 | moments-viewer | dark, full | Viewer, caption, reply pill, heart, send. |
| 196 | moment-reply | dark, keyboard | Six drawn reactions, typed input, drawn keyboard + suggestion strip. |
| 197 | moment-menu | dark, action sheet | Mute / Save / Report + Cancel. |
| 198 | moments-mine | dark, sheet | Viewed by 142, four viewers; Archive door added in the sheet header. |
| 199 | moment-mine-play | dark | Seen by 38 opens viewers; ⋯ opens Delete / Save / Who can see. |
| 200 | moment-noviewers | dark, empty | Nobody’s seen it yet + Share your Moment. |
| 201 | moment-reply-sent | dark | Sent to Hauwa chip + Open chat, message field. |
| 202 | moment-video | dark, held | Tap speaker toggles sound; tap centre toggles held/playing. |
| 203 | moments-history | light/dark, select | 9-photo archive, Select mode, Add 3 to Highlights. |
| 204 | moment-states | dark, 3 states | Default `loading`; `&state=failed` (Try again reloads), `&state=ended`. Tap card cycles states. |
| 205 | notice-story | dark | Gold ring office story, EXAM NOTICE, 40 px headline, Read full notice. |
| 206 | notice-react | dark | Five safe reactions, second selected; Question opens note-to-office toast. |
| 207 | clips-viewer | dark, tab bar | Real app tab bar (Explore); rail, caption, sound line; ⋯ door added to reach 208. |
| 208 | clip-menu | dark, sheet | Six rows, dim/back closes. |
| 209 | sound-page | light/dark | Sound art, Play, Use this sound, six-Clip grid. |
| 210 | tip-sheet | light/dark, sheet | Amount chips, Hide my name, Change → 212, Send → 211. Switch `creator_tips`. |
| 211 | tip-sent | light/dark | Receipt card, Done → 207, Save receipt. Switch `creator_tips`. |
| 212 | tip-failed | light/dark | Try again → 210, Pay by bank transfer, Cancel → 207. Switch `creator_tips`. |
| 213 | clip-comment-box | dark, sheet + keyboard zone | Write box with caret and send; comment prepends; emoji row icons; compact layout at 320×640. |
| 214 | clips-tabs-states | dark, 2 states | Default empty + bottom loading bar; `&state=loading` blurred first frame. |
| 215 | clips-intro | light/dark, sheet | Meet Clips; callout opens 216; Watch → 207; Make → 217. |
| 216 | clips-how | light/dark, scroll | Four steps, comparison table, note, pinned foot (content scrolls under it). |
| 217 | clips-create | dark | Camera chrome, tool rail, length chips, gallery, red button → 218. |
| 218 | clips-publish | light/dark, sheet | Fields are live inputs; Who can watch opens an audience sheet; Post → 207. |
| 219 | clips-comments | dark, sheet | 812 comments, three comments with like toggles; dim closes. |

Extra state captures (all at 375/320, light/dark):
`204-moment-states-failed-*`, `204-moment-states-ended-*`,
`214-clips-tabs-states-loading-*`.

## Data

Screen content uses the app's local copies of the atlas renderer's own fixture
photos and face crops (`public/ch08/p1…p12.jpg`, `PEOPLE` in
`Moments08Base.tsx`), the mock's founder persona (`UG25/QAT/9101`), and real
input/toggle/comment/selection state in the app. No new mock RPCs or SQL were
needed: moments/tips/clips counters are design fixture values, as the mock
carries `moments` rows but no clips/tips/notices tables.

## Switches

- `moments` — already on; unchanged.
- `creator_tips` — was `defaultEnabled: false, atLaunch: false, enforcement: 'not-built'`;
  now on at launch, `enforcement: 'rpc'`, screens `tip-sheet`, `tip-sent`,
  `tip-failed`. Payment capture itself stays in the mock; a real payments RPC is
  still needed before live money moves. Test lock added in `tests/launch-scope.test.tsx`;
  `docs/feature-switches.md` row updated.

## Departures from the plates (logged)

- Emoji in the plates (quick reactions, reaction lists, comment emoji, quick
  emoji row, caption emoji) appear as tofu boxes in the rendered plates. The app
  draws line glyphs (`ReactGlyph`) or strips the emoji from copy; no emoji
  characters exist in `src/`.
- The `₦` sign and the `→` arrow are not in the capture font; the app and the
  plates both render a placeholder box in the same places.
- `Verified` uses the filled rosette in chapter accent / gold, as the renderer does.
- Row 198 adds an `Archive` text button in the sheet header to reach 203 (the
  profile-tab door is outside this chapter).
- Row 199 `⋯` opens a small in-chapter options sheet (Delete / Save / Who can see).
- Row 207 adds a small `⋯` button at the top right to reach clip-menu (208).
- Row 215's callout is the door to 216; the closing link text is omitted to keep
  the plate's four-line callout and button clipping.
- Row 216 scrolls under the pinned foot; at 375 the plate's 390 width means the
  table sits slightly lower than the plate.
- Row 207 uses the app's real tab bar (not the renderer's): same placement and
  active Explore state; real unread badges/avatars show app data.
- Keyboard/sheet states are drawn in-app because the web capture has no system
  keyboard; row 213 keeps the plate's photo/keyboard zone rather than drawing keys.

## Deferred cross-chapter targets (toast within the chapter)

`profile-other`, `report-reasons`, `share-sheet`, `chat-thread`, `create-menu`,
`create-gallery`, `create-discard`, `create-uploading`, `clip-tools` (music
picker, gallery, timer/speed/effects/flash, flip), `notice-detail`,
`explore-people`, `post-hidden`, `home-foryou`, `settings` (receipt),
`payment receipt`. Each control is wired to an in-chapter toast naming the action.

## Capture and sheets

```
export CHROMIUM_PATH=/tmp/chromium LD_LIBRARY_PATH=/tmp/al2023/lib \
       FONTCONFIG_PATH=/tmp/fonts FONTCONFIG_FILE=/tmp/fonts/fonts.conf
GSU_FIXTURE_NOW=2026-12-28T12:10:05.704Z node qa-harness/mock-supabase.mjs &
VITE_SUPABASE_URL=http://127.0.0.1:54322 VITE_SUPABASE_ANON_KEY=local-anon-key \
  npx vite --host 127.0.0.1 --port 3021 &
node comparison/tools/moments/batch-moments.mjs all
```

Sheets are built with `comparison/tools/signup/sheet.py` in panel order:
design, design dark, 375, 375 dark, 320, 320 dark. 320 captures use 320×640,
375 use 375×844. Design plates were rendered with the atlas renderer (390×844,
2×), cropped from the 20 px frame margin by `sheet.py`.

All 25 sheets were opened at full width and 1:1 crops checked for changed or
unsure areas (195, 204, 207, 208, 210, 211, 213, 216).
