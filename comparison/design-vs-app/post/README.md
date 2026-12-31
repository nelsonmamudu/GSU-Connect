# Chapter 05 — Posts & Comments (design 98–128)

21 design rows (The Door Book rows 98–128, flow `post`). Pass 1 (115–121) is the comments flow; Pass 2 (112, 113, 114, 124, 125, 126, 127, 128) is the post screens; Pass 3 (98, 99, 100, 101, 122, 123) is the remaining post lifecycle screens. Every row is captured at 375 and 320 in light and dark, and every row has its six-panel sheet rebuilt. The design plates came from the atlas renderer, so no row was built without one.

- Branch: `arena/8cbfe526-gsu-connect`, cut from `5d305c3`.
- Design plates: `post/design/<row>-<id>{,-dark}.png` (rendered from the atlas).
- App plates: `post/app/<row>-<id>-{375,320}{,-dark}.png` (100 files — 25 row-states × 4 variants), captured by `comparison/tools/post/batch-post.mjs` through the chapter's own `?post=<id>&ch05=<state>` door, signed in as the local double's `UG25/QAT/9101` persona.
- Six-panel sheets: `post/sheet/<row>-<id>.png` (25 files — row 101 has three states, row 121 has two). Built with `comparison/tools/signup/sheet.py`.

## The rows

| Row | Design id | State captured | Note |
| --- | --- | --- | --- |
| 98 | `post-delete-confirm` | `post-delete-confirm` | Delete alert: Archive instead, Delete (red, bold), Cancel; three stacked buttons on a centred card. |
| 99 | `post-recently-deleted` | `post-recently-deleted` | Recently deleted list: two posts with photo, countdown and Restore button. |
| 100 | `post-archived` | `post-archived` | Archive grid: four photos in a 3-col grid, "Put 1 selected back" button. |
| 101 | `post-states` | `post-pinned` + `post-comments-off` + `post-edited` | Three sub-states of one design plate: pinned label, comments-off line, edited meta. |
| 115 | `comments-sheet` | `sheet` | The half sheet over the post: comment list, composer, drag handle. |
| 116 | `comment-typing` | `typing` | Replying composer with `< Post` + `Comments` header, the Sani context chip and a draft. |
| 117 | `comment-thread` | `thread` | Sani's comment pinned on top (12m), three replies beneath: Amina, Zainab, Sani (8m each). Header `< Post` + `Replies`. |
| 118 | `comment-menu-other` | `menu-other` | Menu on Sani's comment: green Reply icon, Copy text, Report, Block Sani; rows divided. Skeleton comment list behind. |
| 119 | `comment-menu-own` | `menu-own` | Menu on your own comment: green Edit, Copy text, Delete; rows divided. Skeleton comment list behind. |
| 120 | `post-delete-comment` | `delete` | Compact alert: Cancel (green) and Delete (red) side by side, split by a vertical rule. Skeleton comment list behind. |
| 121 | `comments-empty` | `empty` + `error` | First-comment state and failed-load state (design draws both on one panel). |
| 122 | `post-held` | `post-held` | Held-for-review: gold alert banner, dimmed post preview, Edit / Why-was-this-held footer. |
| 123 | `post-removed` | `post-removed` | Removed: what was removed, rule, strike row, Appeal / Read guidelines footer. |

Every row opens on its own named state. No row is shot as another's screen: the door forces exactly one `Ch05CommentState` per capture, and the auto-select effect in `CommentsSheet` picks the reply that matches the design's context (Sani's "Congratulations Amina" for the replying and menu-other states).

## What changed in the app

| File | Change |
| --- | --- |
| `src/components/CommentsSheet.tsx` (new) | The half-sheet comments overlay: drag handle, comment list, replying composer, threaded replies, per-comment menu, delete confirm, empty and error states. Eight forced states behind `Ch05CommentState`. |
| `src/components/PostScreen.tsx` | Wires `CommentsSheet` behind the `?ch05=` door; the inline reply list and the sticky glass composer are hidden while the sheet is open so the sheet is the only comments surface on screen. |
| `src/services/campusPhase4.ts` | Adds the comment read/write RPC clients: `listPostReplies` (parent-aware), `submitPostReply` (with `p_parent`), `togglePostReplyLike`, `updatePostReply`, `deletePostReply`, `reportPostReply`, `blockUser`. |
| `src/lib/postMotion.ts` (new) | Chapter motion pack (Standard tier, max 480 ms): sheet enter, press feedback, icon loop, reduced-motion twins. Injected by `PostScreen`. |
| `qa-harness/mock-supabase.mjs` | `MOCK_CH05_FIXTURE=1` adds the post fixture at UUIDs (`…c1` = 17 replies incl. threaded children, `…c2` = empty) and the mock-only RPCs. |
| `comparison/tools/post/batch-post.mjs` (new) | Pass 1 capture driver for rows 115–121. Pass 3 added 8 more ROWS entries for rows 98, 99, 100, 101 (×3), 122, 123. |
| `comparison/design-vs-app/build.py` | 23 CURATED rows for Chapter 05 (rows 98–128). Review 5 also fixed the sheet image paths: all `-sheet.png` references now point to `post/sheet/` (the `PS` prefix) instead of `post/app/`, so the six-panel sheets are actually embedded in the PDF. Pass 1 (115–121) sheet paths were broken too and are now fixed. Pass 3 added 8 CURATED entries under `post/sheet/` for rows 98, 99, 100, 101 (×3), 122, 123. |
| `src/components/post/PostDeleteConfirmScreen.tsx` (new) | Row 98 — delete confirm alert: centred card with Archive / Delete / Cancel. |
| `src/components/post/PostRecentlyDeletedScreen.tsx` (new) | Row 99 — Recently deleted list: two cards with photo, countdown, Restore. |
| `src/components/post/PostArchivedScreen.tsx` (new) | Row 100 — Archived posts: 3-col photo grid, "Put 1 selected back" button. |
| `src/components/post/PostStatesScreen.tsx` (new) | Row 101 — three sub-states (pinned / comments-off / edited) via a `variant` prop. |
| `src/components/post/PostHeldScreen.tsx` (new) | Row 122 — held-for-review: gold alert, dimmed preview, Edit / Why footer. |
| `src/components/post/PostRemovedScreen.tsx` (new) | Row 123 — removed: removed card, strike row, Appeal / Read guidelines footer. |
| `src/components/PostScreen.tsx` | Pass 3 wiring: `PASS3_STATES` array + overlay block rendering the 6 new screens behind the `?ch05=` door. |
| `src/components/system/icons/final.tsx` | Added `messageoff` glyph and `MessageCircleOff` icon export for row 101's comments-off line. |

`npx tsc --noEmit` → 0 errors after the final round of edits.

## Switches at launch

Comments ride on the existing **`confessions`** switch, which is **on at launch**. No new switch was added. The `?ch05=` door forces a named state for capture; it is not the normal entry point — a real user opens the sheet from the post's comments button.

## Mock-only write contracts

Three of the comment actions have **no live Postgres RPC** — they exist in the local mock double only (`qa-harness/mock-supabase.mjs` with `MOCK_CH05_FIXTURE=1`):

- **`updatePostReply`** (edit) — row 119's Edit.
- **`deletePostReply`** (delete) — rows 119/120.
- **`reportPostReply`** and **`blockUser`** — row 118's Report and Block.

The read path and two writes are live RPCs against any PostgREST backend that has the tables: `listPostReplies`, `submitPostReply`, `togglePostReplyLike`. Pass 1 stays mock/PGlite-only for the four contracts above; the captures run against the local double, and the chapter README and PDF notes state this.

## Clock

The capture driver installs `page.clock.install({ time: new Date('2026-12-28T12:10:05.704Z') })` so every comment stamp reads the design's relative times (12m, 20m, 31m, 40m) instead of the wall-clock "2d". The mock fixture's `GSU_FIXTURE_NOW` is set to the same instant. Any verification script that dumps page text must install the same clock or its stamps will read "2d".

## Capture recipe

```
# 1. Mock double (port 54322)
MOCK_PORT=54322 MOCK_CH05_FIXTURE=1 GSU_FIXTURE_NOW=2026-12-28T12:10:05.704Z \
  node qa-harness/mock-supabase.mjs

# 2. App (port 3021)
VITE_SUPABASE_URL=http://127.0.0.1:54322 VITE_SUPABASE_ANON_KEY=fixture-only \
  npx vite --port 3021

# 3. Capture
node comparison/tools/post/batch-post.mjs all
```

The session signs in as `UG25/QAT/9101` / `Campus123`, pre-seeds localStorage (theme, recovery-verify dismissed, push preprompt, feed-setup done), answers the policy RPCs and the Later/Not now/Dismiss prompts, then calls `__reset` + `__persona` on the mock before each row.

## Departures logged

1. **Design counts are illustrative; the app prints real counts.** The design's p.115 prints "84 comments" and "1.2k" reactions. The fixture post has 5 top-level comments and 5 likes, so the app prints those. A running app does not invent numbers; the difference is stated in the PDF row note.
2. **Row 121 is two captures, not one.** The design draws Empty and Error on one panel. The one-state-per-screen rule splits them into `121-comments-empty-sheet.png` and `121-comments-error-sheet.png`; both appear on row 121's sheet.
3. **Edit/delete/report/block are mock-only.** See above. The live RPCs exist for read, submit and like only.
4. **The reply context is picked by body text, not position.** The forced-state auto-select chooses Sani's reply by matching `body.includes('Congratulations Amina')`. Falling back to "the first non-mine reply" picked Blessing instead and produced "Replying to Blessing" / "Block Blessing" — wrong against the design. Do not revert to position-based selection.
5. **Avatar photos use initials.** Commenter avatars are tone circles with initials from the shared avatar component; the repo has no photo assets.
6. **Interface emoji removed.** The draft text "Mass Comm forever 🙌" carries the design's emoji in the field, but no interface emoji is used in the sheet's own copy.
7. **Row 116 keyboard is drawn, not the system keyboard.** The design's p.116 shows an emoji quick-bar above a system keyboard. The harness runs headless Chromium with no on-screen keyboard, so the capture shows the composer and context chip only; the keyboard area is not drawn. The composer field carries a live caret and the send arrow enables on text, matching the design's interaction notes, but the keyboard itself is a departure.
8. **Skeleton backdrop on 118/119/120.** The design draws the comment list as a skeleton behind the menu (118/119) and the delete alert (120). The app renders a `SkeletonList` (grey placeholder bars on a white `bg-surface` surface, z-30) above the post and below the scrim (z-40) for these three states, so the capture matches the plate rather than showing the live post behind. Verified in the DOM: `elementFromPoint` over the post area returns the skeleton's surface, not the post content.
9. **Double chevron removed (Review 2).** The sheet header (116/117) and the thread header (117) were drawing a back chevron icon and the literal text "< Post" side by side. The design has one chevron and the word "Post". The header button text is now just "Post", so only the chevron icon and the word show.
10. **Delete alert buttons are text, not filled pills (Review 2).** The delete confirm (120) was drawing Cancel as a filled green pill and Delete as a filled red pill. The design draws plain text buttons — Cancel in green text, Delete in red text, split by a vertical hairline. The buttons now carry no background fill; the vertical rule is kept.
11. **Row 115 comments are newest-first (Review 2).** The mock returns top-level replies oldest-first, so the sheet was showing the oldest comment at the top. The design shows newest first (Sani 12m, Zainab 20m, Chidi 31m, Blessing 40m). The component now sorts replies newest-first (others before mine, then `createdAt` descending), and the capture driver scrolls the list to the top so the sheet header and drag handle are visible.
12. **Shell top bar hidden while the sheet is open (Review 3).** Rows 116/117 were showing two headers stacked: the shell's `PushedHeader` (chevron + 'Post' + '...' button) above the sheet's own header. The design draws one header only. `PostScreen` now dispatches a `gsu:sheet-open` event when the sheet opens, and `PushedShellLayer` listens and hides its `PushedHeader` for the post tab. The sheet's own header (chevron + 'Post' + title) is the only one shown. Row 121 draws no header at all, as the design specifies.
13. **Sheets and menus pinned to the bottom (Review 3).** Every sheet capture had an empty band under the app screen because `ch05-root` was not filling the viewport — the sheet was pinned to `ch05-root`'s bottom (around y=529) instead of the phone's bottom edge (y=844). `ch05-root` now has `flex-1` so it fills the available height, and the sheet/menu pin to the bottom of the phone as the design specifies.
14. **Delete alert has no outer pill border (Review 3).** The delete confirm (120) had a `rounded-full border border-line` wrapper around the Cancel/Delete buttons. The design has no outer pill — the two text buttons sit between hairline rules, one under the message and one vertical rule between the buttons. The rounded border is removed; a `border-t border-line` hairline sits under the message and the vertical rule separates the buttons.
15. **Sheet capped to the viewport at 320 (Review 4).** At 320 the comment list is taller than the 640px viewport, so the sheet (pinned to the bottom) extended above the frame and the header was clipped. The sheet now carries `max-h-[calc(100dvh-32px)]` (viewport minus the tab bar) and the scroller gets `min-h-0`, so the sheet never extends above the frame and the list scrolls inside it. The drag handle and "5 comments" title are in frame at both 375 and 320.
16. **Comment menu matches the design's tile icons and layout (Review 4).** The menu (118/119) was drawing the title left-aligned, wrapping the rows in an inset rounded panel with a tinted fill, and using bare outline icon glyphs. The design draws a centred title, rows directly on the sheet separated by full-width hairlines, and filled rounded-square icon tiles in each action's colour with a white glyph (Reply green, Copy blue, Report orange, Block red; Edit green, Delete red). The menu now matches: title centred, the inset panel removed, full-width hairlines, and filled icon tiles.
17. **Sheet header "Post" is green (Review 4).** The header on rows 116/117 was drawing the back chevron and the word "Post" in black ink. The design draws both in the green. The header button now uses `text-brand` so the chevron and "Post" render in the design's green.
18. **Row 112 — report details is a new screen, mock-only send (Review 5).** Nothing in the app reported a post with a details screen before. The screen fully replaces the post view with its own solid `bg-surface` background; the post content is hidden while the state is active. The screen is built to design p.112: the "Report" title is centred with the back chevron pinned to the left edge, the Details box is a short single-line height, and the Send report button is text only — no paper plane icon. The send is a local toast ("Report sent"); no live RPC exists for posting a report, so the mock double is the only contract. Self-harm reasons skip this screen and go straight to "Get help now" per the design's own note, which the app does not draw in this capture.
19. **Row 113 — post detail is a rebuild of the existing post screen (Review 6).** The app already had a post detail; this rebuild re-shapes it to the design's layout and fully replaces the post view with its own solid `bg-surface` background. Nav bar with a green "Home" back label (chevron + green text), title "Post" and a more button; author row with avatar ring, verified mark (inline, small), department · level on one line and the relative time on its own line below, and a Connected pill. Review 6 tightened the geometry so the full "Mass Communication · 300L" fits at 375: the row gap went from `gap-3` to `gap-2`, the name type from `text-[16px]` to `text-[15px]`, the meta lines from `text-[13px]` to `text-[12px]`, and the Connected pill from `px-4 py-2 text-[14px]` to `px-3 py-1.5 text-[13px]`. The reactions summary row and "Top comments" section are new. The reaction count (1.2k) and reaction total (1,199) are the design's illustrative figures; the comment list uses the mock's real replies.
20. **Row 114 — photo fullscreen is always dark in both themes.** The design specifies this screen is always dark, so both the light and dark captures show the same black canvas with the photo, the "2 / 3" counter, close and save buttons, and pagination dots. The save button toasts "Saved to your phone" per the design's corrected note (D-005). The screen is a `fixed inset-0 bg-black` overlay that fully replaces the post view. The existing HeroZoomViewer is not used for this door; the design's own layout is drawn directly.
21. **Row 124 — compose-suggest shows people, not topics (Review 6).** The screen fully replaces the post view with its own solid `bg-surface` background. The design's note says typing @ shows people (connections first) and typing # shows topics with post counts. The capture shows the @ state with a suggestion list of people above the keyboard. The list uses the design's own people — Hauwa Yusuf (@hauwa.y) and Chidi Okafor (@chidi.o), both Connected — with photo avatars from the launch people set. Cancel is green text in the nav bar, matching the design. The composer's own avatar is now a photo avatar (`/launch/people-1.jpg`) instead of a blue initials circle, matching the design. The #topic state is a different state of the same screen and is not drawn in this capture (one state per screen). The keyboard area is a grey fill (the harness runs headless, no on-screen keyboard).
22. **Row 125 — link-preview is a feed screen, not a pushed post.** The design draws this as a feed: the GSU Connect top bar (avatar, search, bell), the For You / Connections / Campus tabs, a post card by Sani Garba with his verified mark, the link preview card (image, domain in small caps, title in semibold), the engagement bar (73 likes, 18 comments, 9 shares — the design's illustrative figures), and the bottom dock (Home · Explore · Create · Chats · Campus). The screen fully replaces the post view with its own solid `bg-surface` background. The reported-link red warning is a design note not drawn in this state (the plate shows the clean preview).
23. **Row 126 — leaving-app sheet over a dimmed background (Review 6).** The sheet is drawn as a bottom sheet over a `bg-black/35` scrim that dims the post behind it, matching the design's "only interruption before an outside link" note. The icon is now the design's external-link glyph — a square with an arrow pointing out (the new `extlink` glyph in `icons/final.tsx`, replacing the chain-link `link` glyph). The Open link button toasts "Opening link…" and closes; Cancel is green text (both themes), matching the design, and closes without action. The real address is "tetfund.gov.ng/scholarship-2026" as the design specifies.
24. **Row 127 — reactions-list bottom sheet over a dimmed background (Review 6).** The sheet is anchored to the bottom with a `bg-black/35` scrim behind it, so the "1.2k reactions" title, the close button and the segmented chips are in frame over the dimmed post. The segmented chips (All 1.2k, ❤️ 812, 🔥 264, 😂 98, 👏 32) and the person list are drawn to the design's layout. The list uses the design's six people with photo avatars from the launch people set: Amina Bello (Mass Communication), Ibrahim Musa (Computer Science), Hauwa Yusuf (Nursing Science), Sani Garba (Economics), Zainab Aliyu (Law), Chidi Okafor (Biochemistry). Review 6 tightened the list geometry so all six rows fit inside the sheet at 375 and 320 in both themes without clipping: the row padding went from `py-2.5` to `py-2`, the avatar from `h-[46px] w-[46px]` to `h-[40px] w-[40px]`, the reaction overlay from `text-[15px]` to `text-[13px]`, the row gap from `gap-3` to `gap-2`, the name type from `text-[16px]` to `text-[14px]`, the department type from `text-[13px]` to `text-[11px]`, and the Connect/Connected button from `px-4 py-2 text-[14px]` to `px-3 py-1.5 text-[13px]`. Names and departments carry `truncate` so each stays on one line. The people are fixture data in the component (not live RPC); the Connect button toggles inline. The way in is tapping the reactions summary on the post detail (row 113).
25. **Row 128 — post-edit is a rebuild of the existing edit path (Review 5).** The screen fully replaces the post view with its own solid `bg-surface` background. The app already had an edit path; this rebuild shapes it to the design's layout: green "Cancel" text and a green "Done" text pill in the nav bar (the design draws Cancel as green text and Done as a green filled pill with the word, not a check icon), photo thumbnail with caption where `#FacultyWeek` renders in green inline, and the "You can edit this post for 22 more hours" note. There is no separate tag chip below the caption — the tag is green inside the caption itself, matching the design. The Done button toasts "Post updated" and closes. Photos cannot be swapped, matching the design's note.

## Pass 3 departures

26. **Row 98 — delete confirm alert card.** The screen draws a dimmed post behind a centred alert card matching the design's alert recipe: a rounded card with the title, message, and three stacked buttons (Archive instead in green text, Delete in red bold text, Cancel in green text). The design's `alertScreen` helper uses a `bg-bar` (translucent) card; the app uses a solid `bg-surface` card with a shadow, matching the app's own alert conventions. The Archive and Delete actions navigate to their own doors (rows 100 and 99); Cancel returns to the post. The 30-day restore window is stated in the message text per the design's note.

27. **Row 99 — recently deleted uses fill-surface cards.** The design draws the deleted-post cards on a `bg-card` surface; the app uses `bg-fill` (the app's equivalent of the design's `--fill`), which is the standard card surface in the app's token system. The photo thumbnails are 64×64 rounded-[14px], matching the design. The Restore button is a green `bg-brand-fill` pill. The 30-day auto-delete is a design note stated in the subtitle text, not drawn as a separate UI element.

28. **Row 100 — archived grid uses `bg-surface` photos.** The design draws the grid photos on a plain background; the app uses the standard `bg-surface` page background. The 3-column grid with `gap-[2px]` matches the design. The "Put 1 selected back on my profile" button is a green `bg-brand-fill` pill at the foot. The Unarchive action returns the post to its original profile position per the design's note (not drawn as a separate UI element in this capture).

29. **Row 101 — three sub-states from one design plate.** The design draws pinned, comments-off and edited all on one plate. The one-state-per-screen rule splits them into three door states: `post-pinned` (shows the pinned label at the top), `post-comments-off` (shows the comments-off lock line), and `post-edited` (shows the "Edited" label in the author meta). Each capture shows only its own state. The design's pin icon is rendered at 14px; the message-off icon is a new glyph added to `icons/final.tsx` for the comments-off state. The "Edited 12 min ago" tap-to-expand time is a design note not drawn on the screen — only the "Edited" meta label is shown.

30. **Row 122 — held-for-review gold alert.** The design uses `border-gold/50 bg-gold/10` for the alert card with `text-[#8a5a00]` (light) / `text-gold` (dark) for the title. The app uses the `text-gold-ink` token (which adapts to both themes) and inline `border-gold/50 bg-gold/10` styles to match the design's gold tint. The dimmed post preview uses `opacity-70` per the design. The "Cleared → push 'Your post is live'" notification is a design note not drawn on the screen.

31. **Row 123 — removed quote italic removed (Rule R2).** The design draws the removed-post quote in italic (`text-[15px] italic`). The project's type-usage guardrail (`check:type-usage.mjs`, Rule R2) bans italic in UI copy, so the quote is rendered in regular weight. This is a logged departure. The strike row uses the `text-orange` token (the app's equivalent of the design's `var(--orange)`). The Appeal and Read guidelines buttons are drawn as green fill and green text respectively, matching the design.

32. **Pass 3 icon additions.** Row 101's comments-off line needs a `MessageCircleOff` icon that was not in the app's icon set. A new `messageoff` glyph (a message circle with a diagonal strike) was added to `GLYPHS` in `src/components/system/icons/final.tsx`, and the `MessageCircleOff` export was added alongside `MessageCircle`. No existing icons were changed.

33. **Pass 3 — no CSS changes.** All six Pass 3 screens use existing Tailwind utility classes and the app's established token system. No CSS files were touched. The JS bundle budget remains at 163.6 KB / 200 KB; the CSS budget is unchanged at 42.1 KB / 42.0 KB (the pre-existing 0.1 KB over, not introduced by Pass 3).
