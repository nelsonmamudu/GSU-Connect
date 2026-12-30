# 02 · Pattern library (45 patterns)

Every pattern has a **working demo** in `code/demos/`. Copy it, then change the content, never the motion numbers.

## Foundations
Press, navigate, sheets, loading. Every screen uses these.

### Press, toggle & chip  `press`
**Where:** Every button, row, chip, toggle and icon in the app.
**Trigger:** pointerdown / touchstart (never wait for click).
**What makes it ours:** Two press languages only: SURFACES scale (.97), ROWS tint (no scale). Nothing else is allowed to invent its own press.

**Timeline**
- 0 ms  pointerdown: scale 1 → .97 (buttons) or tint rgba(120,120,128,.18) (rows)
- ≤ 90 ms  feedback fully visible
- release: spring back with SP.tap (no overshoot) then fire action
- toggle: knob slides with SP.tap, track colour 140 ms

**Key values:** button .97 · icon/chip .92 · row tint .18 · toggle knob SP.tap · colour 140 ms
**Haptic:** light on toggle; selection on chip select; none on plain buttons
**Reduced-motion twin:** No scale. Keep the colour/tint change. Toggle knob jumps (0 ms) but colour still fades.
**Do NOT:** Do not bounce a normal button. Do not scale list rows (they jitter the scroll). Do not delay the press for a double-tap check except on feed posts.
**Working demo:** `code/demos/foundations.tsx` → `D_press`
**Used on:** 420 screens (e.g. `splash`, `onb-1`, `onb-2`, `auth-welcome`)
**Research:** original to GSU

---

### Push navigation & back  `push`
**Where:** Default route → route move (421 of 667 screens).
**Trigger:** Tap on a control that opens a deeper screen; back button or left-edge swipe.
**What makes it ours:** iOS-feel curve but with a 12% dim on the outgoing page so the hierarchy reads in peripheral vision. Back is finger-driven, not a fixed animation.

**Timeline**
- 0 ms  incoming x:100% → 0, outgoing x:0 → −30%, dim 0 → .12
- 340 ms  settle on EASE.ios (.32,.72,0,1)
- Back: edge zone 24 px, page tracks the finger 1:1, release uses SP.smooth with velocity
- Commit back if drag > 40% width or flick > 600 px/s

**Key values:** 340 ms · −30% parallax · dim .12 · edge 24 px
**Haptic:** none (selection only on tab bar)
**Reduced-motion twin:** Cross-fade 160 ms. No slide, no parallax. Edge-swipe still works, page just fades with finger progress.
**Do NOT:** No shadow bleed on the outgoing page. Don't animate the tab bar with the page; it stays fixed or hides with fade-through.
**Working demo:** `code/demos/foundations.tsx` → `D_push`
**Used on:** 223 screens (e.g. `onb-1`, `onb-2`, `onb-3`, `auth-welcome`)
**Research:** original to GSU

---

### Flow step (multi-step forms)  `flow-step`
**Where:** Sign-up steps, Fill-my-feed 1–4, onboarding slides, any “Step N of M”.
**Trigger:** Next / Back, swipe on onboarding slides.
**What makes it ours:** The progress bar is the hero. It tweens while the content slides only 24%, so the page feels like one surface, not N screens.

**Timeline**
- 0 ms  old step: opacity 1 → 0, x 0 → −24% (direction aware)
- 0 ms  new step: x +24% → 0, opacity 0 → 1
- 280 ms  EASE.standard; progress width tweens 320 ms
- On last step success: Stamp (see Stamp pattern), not confetti

**Key values:** 280 ms · 24% travel · progress 320 ms
**Haptic:** selection on Next
**Reduced-motion twin:** Cross-fade 160 ms, progress width jumps.
**Do NOT:** Never slide the full width (feels like leaving the flow). Never reset the keyboard between steps if the next step also has a text field.
**Working demo:** `code/demos/foundations.tsx` → `D_flow_step`
**Used on:** 48 screens (e.g. `guest-gate`, `login-lookup`, `signin`, `signin-typing`)
**Research:** [Instagram: Instagram Account Setup Step Complete](https://60fps.design/shots/instagram-account-setup-step-complete) · [X: X New Messaging Experience Text Fade Transition](https://60fps.design/shots/x-new-messaging-experience-text-fade-transition) · [Pinterest: Pinterest Add Widget Tooltip Animation in Sheet](https://60fps.design/shots/pinterest-add-widget-tooltip-animation-in-sheet)

---

### Modal / alert  `modal`
**Where:** Sign out, discard draft, delete, permission explainers, terms changed.
**Trigger:** A decision that must be made before continuing.
**What makes it ours:** Scale-in from .94 (not .8). Small, serious, quick. Destructive buttons are never auto-focused.

**Timeline**
- 0 ms  scrim 0 → .40 (220 ms)
- 0 ms  dialog scale .94 → 1 + opacity, SP.snappy
- exit: scale 1 → .97, opacity → 0, 160 ms

**Key values:** scrim .40 · scale .94 · exit 160 ms
**Haptic:** warning haptic when a destructive dialog appears
**Reduced-motion twin:** Opacity only, 120 ms.
**Do NOT:** No bounce on destructive dialogs. No slide-up (that is a Sheet).
**Working demo:** `code/demos/foundations.tsx` → `D_modal`
**Used on:** 92 screens (e.g. `applock-locked`, `su-proof-review`, `legal-privacy`, `terms-new`)
**Research:** [Instagram: Instagram Add Note](https://60fps.design/shots/instagram-add-note) · [Reddit: Reddit Gestures Popup](https://60fps.design/shots/reddit-gestures-popup)

---

### Bottom sheet (detents + drag)  `sheet`
**Where:** 79 screens: comments, menus, pickers, create menu, filters, ⋯ menus.
**Trigger:** Tap a control or drag handle. Dismiss: drag down, tap scrim, or flick.
**What makes it ours:** Two detents (medium 55%, large 92%) everywhere, so users learn one gesture. Keyboard moves the sheet with the keyboard curve, not after it.

**Timeline**
- 0 ms  y:100% → detent on SP.smooth, scrim 0 → .35
- drag: 1:1 tracking, rubber-band above large (×.08)
- release: velocity < −300 or past half → large; else medium
- dismiss if drag > 35% height or flick > 800 px/s · 220 ms EASE.exit
- keyboard: sheet resizes in sync with the system keyboard animation

**Key values:** detents 55% / 92% · dismiss 35% or 800 px/s · SP.smooth
**Haptic:** rigid when snapping to a detent
**Reduced-motion twin:** Slide distance cut to 24 px with opacity, 180 ms. Drag still works.
**Do NOT:** No bouncing at the top. No third detent. Don't dim the status bar area differently.
**Working demo:** `code/demos/foundations.tsx` → `D_sheet`
**Used on:** 113 screens (e.g. `auth-welcome`, `su-lecturer`, `su-graduate`, `su-details`)
**Research:** [Instagram: Instagram Browser Swipe Up Interaction](https://60fps.design/shots/instagram-browser-swipe-up-interaction) · [Instagram: Instagram Story Music Mode Shuffle](https://60fps.design/shots/instagram-story-music-mode-shuffle) · [X: X Create New Folder Sheet Interaction](https://60fps.design/shots/x-create-new-folder-sheet-interaction) · [X: X Boost Post Feature Intro in Sheet Animation](https://60fps.design/shots/x-boost-post-feature-intro-in-sheet-animation) · [Threads: Threads New Thread Sheet](https://60fps.design/shots/threads-new-thread-sheet)

---

### Shared-element morph  `morph`
**Where:** Listing → detail, Moment ring → viewer, thumbnail → photo, Ticket → full ticket.
**Trigger:** Tap a card or thumbnail that opens a bigger version of itself.
**What makes it ours:** Photo moves first, text arrives 180 ms later so the eye follows one object. Corner radius animates too (18 → 0).

**Timeline**
- 0 ms  element transforms from source rect to destination rect (FLIP, transform only)
- 0 ms  radius 18 → 0 (or the reverse)
- 180 ms  secondary text/actions fade+rise 12 px
- 360 ms  settle on EASE.ios; background fades in 240 ms

**Key values:** 360 ms · text delay 180 ms · radius morph
**Haptic:** none
**Reduced-motion twin:** Cross-fade 160 ms between source and destination.
**Do NOT:** Never animate width/height directly on long lists (use FLIP transforms). Never morph more than one element.
**Working demo:** `code/demos/foundations.tsx` → `D_morph`
**Used on:** 63 screens (e.g. `home-foryou`, `post-cards`, `post-states`, `search-people-tab`)
**Research:** [Instagram: Instagram Reels on Maps Interaction](https://60fps.design/shots/instagram-reels-on-maps-interaction) · [Instagram: Instagram Story Grid Menu Interaction](https://60fps.design/shots/instagram-story-grid-menu-interaction) · [Instagram: Instagram Story Menu Expand Collapse Interaction](https://60fps.design/shots/instagram-story-menu-expand-collapse-interaction) · [Instagram: Instagram Add Note](https://60fps.design/shots/instagram-add-note) · [X: X Money Virtual Card Morph Slide Up Interaction](https://60fps.design/shots/x-money-virtual-card-morph-slide-up-interaction)

---

### Toast & banner  `toast`
**Where:** Copied, saved, undo, welcome toast, offline banner, upload done.
**Trigger:** Result of an action that does not need its own screen.
**What makes it ours:** One toast at a time (second replaces first). Sits above the tab bar. Action toasts live 6 s, plain toasts 3 s.

**Timeline**
- 0 ms  y:+40 → 0, opacity 0 → 1, scale .96 → 1 on SP.snappy
- 3000 ms (6000 with action) → exit opacity → 0, y +10, 180 ms
- swipe sideways > 80 px dismisses early

**Key values:** 3 s / 6 s · SP.snappy · above tab bar
**Haptic:** light on success toast, warning on error toast
**Reduced-motion twin:** Fade only, 140 ms.
**Do NOT:** No stacking more than 2. No auto-dismiss on error toasts with a Retry button.
**Working demo:** `code/demos/foundations.tsx` → `D_toast`
**Used on:** 30 screens (e.g. `setup-done`, `reshare-sheet`, `post-reshared`, `post-hidden`)
**Research:** [X: X Create New Folder Sheet Interaction](https://60fps.design/shots/x-create-new-folder-sheet-interaction) · [X: X Swipe to Like and Bookmark Interaction](https://60fps.design/shots/x-swipe-to-like-and-bookmark-interaction) · [Telegram: Telegram Clear Cache Animation](https://60fps.design/shots/telegram-clear-cache-animation) · [Telegram: Telegram Copy Link Toast](https://60fps.design/shots/telegram-copy-link-toast)

---

### Skeleton → content (stagger)  `skeleton`
**Where:** Every list: feed, notices, results, notifications, comments.
**Trigger:** Data not ready after 150 ms (before that, show nothing).
**What makes it ours:** Skeleton shapes match the real layout. Content enters with a 40 ms stagger, max 8 rows, so loading feels like a deal of cards.

**Timeline**
- 0–150 ms  show nothing
- 150 ms  skeleton fades in; shimmer 1.4 s linear loop
- data arrives: skeleton fades out 120 ms
- rows enter: opacity 0 → 1, y 8 → 0, 220 ms, stagger 40 ms (row 9+ instant)

**Key values:** wait 150 ms · shimmer 1.4 s · stagger 40 ms · cap 8
**Haptic:** none
**Reduced-motion twin:** No shimmer (static grey). Rows fade in together, 140 ms.
**Do NOT:** No spinners for list loading. Never re-run the entrance on scroll back.
**Working demo:** `code/demos/foundations.tsx` → `D_skeleton`
**Used on:** 34 screens (e.g. `su-vouch-pick`, `home-foryou`, `home-loading`, `feed-ends`)
**Research:** [Telegram: Telegram Real Time Translation Feature Sheet Animation](https://60fps.design/shots/telegram-real-time-translation-feature-sheet-animation) · [Reddit: Reddit Recap Banana Loader Animation](https://60fps.design/shots/reddit-recap-banana-loader-animation) · [Pinterest: Pinterest Shared Sheet Swipe Interaction](https://60fps.design/shots/pinterest-shared-sheet-swipe-interaction)

---

### Tab pill morph + bottom bar  `tabs`
**Where:** Home sub-tabs, Explore filters, profile tabs, bottom bar (Home, Explore, +, Chats, Campus).
**Trigger:** Tap a tab or swipe between tab pages.
**What makes it ours:** The active pill is ONE shared element that slides between tabs. Bottom-bar icon pops 1 → 1.22 → 1 and thickens its stroke. + rotates to ×.

**Timeline**
- 0 ms  pill slides to new tab on SP.snappy
- 0 ms  label colour 140 ms
- content: old x → −24 + fade, new from +24, 220 ms
- bottom bar: icon scale [1, 1.22, 1] over 320 ms, stroke 2 → 2.6

**Key values:** pill SP.snappy · content 220 ms · icon pop 320 ms
**Haptic:** selection on every change
**Reduced-motion twin:** Pill jumps; content cross-fades 140 ms; no icon pop.
**Do NOT:** Never reload the content just because the tab was tapped again (re-tap scrolls to top).
**Working demo:** `code/demos/foundations.tsx` → `D_tabs`
**Used on:** 61 screens (e.g. `su-dept-list`, `home-following`, `home-campus`, `pulse-feed`)
**Research:** [Instagram: Instagram Story Music Mode Shuffle](https://60fps.design/shots/instagram-story-music-mode-shuffle) · [X: X NFL Games Tab Switch Interaction](https://60fps.design/shots/x-nfl-games-tab-switch-interaction) · [X: X Tabs Text Morph Swipe Interaction](https://60fps.design/shots/x-tabs-text-morph-swipe-interaction) · [Telegram: Telegram Appearance Picker Illustration Animation](https://60fps.design/shots/telegram-appearance-picker-illustration-animation) · [Telegram: Telegram Folders Animation](https://60fps.design/shots/telegram-folders-animation)

---

### Pull to refresh + end-of-feed jump (Tether)  `pull`
**Where:** Home feeds, notices, chats, Explore. Pull-up jump at the end of long threads/channels.
**Trigger:** Drag down at scroll top / drag up at scroll end.
**What makes it ours:** The GSU Tether Loop logo DRAWS itself as you pull (progress = drag/84). At 84 px it arms, on release it spins while loading. Pull-up at the end draws a ‘next’ pill.

**Timeline**
- drag: content follows at 50% resistance, max 140 px
- logo stroke length = drag / 84 (scrubbed, not time-based)
- ≥ 84 px: rigid haptic + label changes to “Release”
- release: content settles at 56 px, logo rotates 0.9 s linear loop
- done: content springs to 0 (SP.smooth), logo fades 120 ms

**Key values:** arm 84 px · max 140 px · resistance .5 · hold at 56 px
**Haptic:** rigid when armed
**Reduced-motion twin:** Show the logo static at 56 px with the text ‘Refreshing…’. No drawing, no rotation.
**Do NOT:** Never start refresh below 84 px. Never block scrolling while refreshing.
**Working demo:** `code/demos/foundations.tsx` → `D_pull`
**Used on:** 22 screens (e.g. `home-loading`, `home-refresh`, `home-newposts`, `home-like-burst`)
**Research:** [Threads: Threads End Scroll to Swipe Back Interaction](https://60fps.design/shots/threads-end-scroll-to-swipe-back-interaction) · [Threads: Threads Logo Pull Down to Refresh](https://60fps.design/shots/threads-logo-pull-down-to-refresh) · [Telegram: Telegram Pull Down Story Interaction](https://60fps.design/shots/telegram-pull-down-story-interaction) · [Telegram: Telegram Pull Up to Jump Channel Interaction](https://60fps.design/shots/telegram-pull-up-to-jump-channel-interaction) · [Reddit: Reddit Pull to Refresh Mascot Run Animation](https://60fps.design/shots/reddit-pull-to-refresh-mascot-run-animation)

---

### Collapsing header  `collapse`
**Where:** Campus Today, Profile, Course page, Market listing, anything with a large title.
**Trigger:** Scroll position (scrubbed, 1:1).
**What makes it ours:** Large title shrinks 30 → 17 pt while height goes 130 → 56 px; subtitle fades out in the first 50 px; hairline appears at 60–90 px.

**Timeline**
- scrollY 0 → 90: header height 130 → 56
- scrollY 0 → 90: title 30 → 17 pt
- scrollY 0 → 50: subtitle opacity 1 → 0
- scrollY 60 → 90: background + hairline fade in

**Key values:** 130 → 56 px · 30 → 17 pt · 90 px scroll range
**Haptic:** none
**Reduced-motion twin:** Same (it is scroll-driven, not time-based). Keep it.
**Do NOT:** Never animate on a timer. Never change layout height of the content below (use padding-top once).
**Working demo:** `code/demos/foundations.tsx` → `D_collapse`
**Used on:** 31 screens (e.g. `post-video`, `comments-sheet`, `campus-today`, `class-radar-post`)
**Research:** [X: X NFL Game Pull Down Text Logo Morph Interaction](https://60fps.design/shots/x-nfl-game-pull-down-text-logo-morph-interaction)


## Feed & reactions
Likes, counts, swipes, polls, connecting with people.

### Spark like (double-tap)  `spark-like`
**Where:** Feed posts, Clips, photo viewer, comments (heart button only).
**Trigger:** Double-tap within 280 ms, or tap the heart.
**What makes it ours:** Our ‘Spark’: a white heart pops at the tap point with campus-colour dots (pink, gold, emerald) bursting upward. The heart in the action bar springs 1 → 1.35 → 1 and fills.

**Timeline**
- 0 ms  big heart scale 0 → 1.25 → 1, rotate −14° → 6° → 0
- 0 ms  7 dots fly out on an arc (70–114 px), fade, 700–860 ms
- 720 ms  big heart holds then shrinks .9 and fades
- 0 ms  action-bar heart fills pink 140 ms and pops 1 → 1.35 → 1 (keyframes, 340 ms, ease-out)
- count ticks +1 (see Ticker)

**Key values:** 280 ms double-tap window · heart 96 px · 7 dots · total 900 ms
**Haptic:** light impact
**Reduced-motion twin:** No burst. Heart fills with a 140 ms colour fade and count ticks without sliding.
**Do NOT:** Never fire the burst on un-like. Never run the burst more than once per 400 ms. Not allowed on Anonymous cards (use the soft fill only).
**Working demo:** `code/demos/social.tsx` → `D_spark_like`
**Used on:** 19 screens (e.g. `guest-home`, `home-refresh`, `home-newposts`, `home-like-burst`)
**Research:** [Instagram: Instagram Heart Like Animation](https://60fps.design/shots/instagram-heart-like-animation) · [X: X Campaign Hashtag Based Grok Bot Like Button Interaction](https://60fps.design/shots/x-campaign-hashtag-based-grok-bot-like-button-interaction) · [X: X Themed Like Animation](https://60fps.design/shots/x-themed-like-animation) · [Threads: Threads Likes Count Up Animation](https://60fps.design/shots/threads-likes-count-up-animation)

---

### Count ticker  `ticker`
**Where:** Likes, comments, views, streak days, Clash scores, fare split, read counts.
**Trigger:** A number changes.
**What makes it ours:** Only the digits that change slide. Up when the number grows, down when it shrinks. Digit width is fixed (tabular) so nothing jitters.

**Timeline**
- 0 ms  changed digit: old y 0 → −100% + fade; new y +100% → 0 + fade
- 220 ms  SP.snappy; unchanged digits do not move

**Key values:** SP.snappy · tabular figures · direction aware
**Haptic:** none
**Reduced-motion twin:** Cross-fade 100 ms, no slide.
**Do NOT:** Never count up from 0 on every render. Count-up from 0 is only for first view of rings and totals (700 ms).
**Working demo:** `code/demos/social.tsx` → `D_ticker`
**Used on:** 34 screens (e.g. `setup-follow`, `home-reactions`, `home-poll`, `reshare-sheet`)
**Research:** [X: X Campaign Hashtag Based Grok Bot Like Button Interaction](https://60fps.design/shots/x-campaign-hashtag-based-grok-bot-like-button-interaction) · [X: X Money Intro Sequence Animation](https://60fps.design/shots/x-money-intro-sequence-animation) · [X: X Boost Post Feature Intro in Sheet Animation](https://60fps.design/shots/x-boost-post-feature-intro-in-sheet-animation) · [Threads: Threads Custom Reactions Preview Animation](https://60fps.design/shots/threads-custom-reactions-preview-animation) · [Threads: Threads Likes Count Up Animation](https://60fps.design/shots/threads-likes-count-up-animation)

---

### Swipe-to-act row  `swipe-row`
**Where:** Feed posts (like / save), chat rows (mute / archive / delete), reply swipe, notifications, admin queues.
**Trigger:** Horizontal drag on a row.
**What makes it ours:** One thresholds table for the whole app: icon appears at 24 px, arms at 72 px (scale .4 → 1.25 + medium haptic), flick > 600 px/s commits.

**Timeline**
- 0–24 px  row follows finger, action background hidden
- 24 px  icon fades in, scale .7
- 72 px  icon scale 1.25 (armed) + medium haptic, settles to 1.1
- release armed: action fires, row springs back (SP.snappy)
- release unarmed: rubber snap-back (SP.rubber)

**Key values:** reveal 24 · commit 72 px or 40% · flick 600 px/s · SP.snappy
**Haptic:** medium when armed
**Reduced-motion twin:** Replace swipe with a visible ⋯ button; if swipe stays, no icon scale — just colour reveal.
**Do NOT:** Never both-direction destructive on one row. Never commit without an undo toast.
**Working demo:** `code/demos/social.tsx` → `D_swipe_row`
**Used on:** 74 screens (e.g. `onb-1`, `chats-list`, `chats-archived`, `starred`)
**Research:** [X: X Post Swipe Gesture Reactions Interaction](https://60fps.design/shots/x-post-swipe-gesture-reactions-interaction) · [X: X Swipe to Like and Bookmark Interaction](https://60fps.design/shots/x-swipe-to-like-and-bookmark-interaction) · [Threads: Threads Swipe to Like Interaction](https://60fps.design/shots/threads-swipe-to-like-interaction)

---

### Reaction tray + landing  `reactions`
**Where:** Chat messages, Anonymous posts (emoji only), comments, Moments replies.
**Trigger:** Long-press 350 ms on a bubble/post.
**What makes it ours:** Background dims + blurs 3 px, tray scales in with a 24 ms emoji stagger. Pick one: tray closes, emoji drops onto the bubble corner (scale 2.4 → 1) and 5 echoes float up.

**Timeline**
- 350 ms  press recognised: medium haptic
- 0 ms  scrim opacity 0 → 1 (220 ms), bubble scale 1.03
- 0 ms  tray scale .7 → 1, y 14 → 0, SP.bouncy, emoji stagger 24 ms
- hover/drag over emoji: scale 1.5, y −8
- pick: tray out 140 ms, emoji lands scale 2.4 → 1 (SP.bouncy), 5 echoes rise 70–120 px and fade 900 ms

**Key values:** 350 ms press · stagger 24 ms · 6 emoji · echoes 5
**Haptic:** medium on open, light on pick
**Reduced-motion twin:** Tray fades in 120 ms, emoji appears on bubble without flight or echoes.
**Do NOT:** Echoes are not allowed in Still-tier chats (support, reports). Max 6 emoji + a ‘+’.
**Working demo:** `code/demos/social.tsx` → `D_reactions`
**Used on:** 32 screens (e.g. `home-foryou`, `home-foryou-anon`, `home-reactions`, `post-video`)
**Research:** [Instagram: Instagram Instant Feature Coachmark Interaction](https://60fps.design/shots/instagram-instant-feature-coachmark-interaction) · [Instagram: Instagram Long Press Reaction Interaction](https://60fps.design/shots/instagram-long-press-reaction-interaction) · [Threads: Threads Custom Reactions Preview Animation](https://60fps.design/shots/threads-custom-reactions-preview-animation) · [Telegram: Telegram Chat Emoji Reaction](https://60fps.design/shots/telegram-chat-emoji-reaction) · [Telegram: Telegram Emoji Menu](https://60fps.design/shots/telegram-emoji-menu)

---

### Radial quick actions  `radial`
**Where:** Clips (Save, Cutout, Note, Share, Report), long-press on photos in Moments.
**Trigger:** Long-press 450 ms, then drag to an action and release.
**What makes it ours:** Arc opens above the finger (never under it). The label for the hot action fades in above the hub. Release on empty space cancels.

**Timeline**
- 450 ms  hub scales in, dim .35, medium haptic
- arc icons scale 0 → 1 with 30 ms stagger, SP.snappy
- finger within 40 px of an icon: scale 1.35 on SP.bouncy + label fade 120 ms
- release on icon: action fires, arc collapses 140 ms

**Key values:** 450 ms · radius 78 px · 5 actions · hit 40 px
**Haptic:** selection tick each time the hot icon changes
**Reduced-motion twin:** Replace with a normal ⋯ sheet.
**Do NOT:** No more than 5 actions. Never put Report in the first slot.
**Working demo:** `code/demos/social.tsx` → `D_radial`
**Used on:** 0 screens
**Research:** [Instagram: Instagram Reels Long Press Quick Actions](https://60fps.design/shots/instagram-reels-long-press-quick-actions)

---

### Carousel dot scrub  `dots-scrub`
**Where:** Multi-photo posts, listing galleries, ID card backs.
**Trigger:** Press and slide across the pagination dots.
**What makes it ours:** Dots become a scrubber: position maps to image index, images follow on SP.smooth. Active dot scales 1.5 and turns emerald.

**Timeline**
- pointerdown on dots: capture pointer
- index = round(x / width × (n − 1))
- track x = −index × 100% on SP.smooth
- dot scale 1 ↔ 1.5 on SP.snappy

**Key values:** SP.smooth · dot 1.5× · hit area 24 px tall
**Haptic:** selection tick per image change
**Reduced-motion twin:** Track jumps, dots colour-fade 120 ms.
**Do NOT:** Never show more than 7 dots (collapse to 5 + fade edges).
**Working demo:** `code/demos/social.tsx` → `D_dots_scrub`
**Used on:** 6 screens (e.g. `post-multi`, `edit-text`, `create-multi`, `live-host`)
**Research:** [Instagram: Instagram Post Slide Interaction](https://60fps.design/shots/instagram-post-slide-interaction)

---

### Poll fill & count  `poll`
**Where:** Feed polls, This-or-That, live class polls, Wrapped results.
**Trigger:** User votes; a vote arrives (live).
**What makes it ours:** Bars grow from 0 to the real % on SP.smooth while the number counts up with them. Your option gets an emerald tint and a bouncy check.

**Timeline**
- 0 ms  tapped row presses .98 (tap spring)
- 0 ms  all bars width 0 → pct, SP.smooth
- 0 ms  numbers count 0 → pct over 600 ms
- check pops scale 0 → 1 on SP.bouncy
- live votes: bar and number tween, no re-entrance

**Key values:** SP.smooth · count 600 ms · tint .35
**Haptic:** light on vote
**Reduced-motion twin:** Bars jump to final width; numbers appear.
**Do NOT:** Never reveal results before voting if the poll hides them. Never animate bars backwards on re-render.
**Working demo:** `code/demos/social.tsx` → `D_poll`
**Used on:** 37 screens (e.g. `home-poll`, `poll-before`, `poll-final`, `gist-attach`)
**Research:** [Instagram: Instagram Story Question Slider Interaction](https://60fps.design/shots/instagram-story-question-slider-interaction)

---

### Connect tether  `follow-tether`
**Where:** Connect buttons everywhere: setup, Explore, profiles, study partners, clubs, vouching, invites.
**Trigger:** Tap Connect.
**What makes it ours:** Our signature relationship motion. A line DRAWS between you and them (420 ms) and their avatar nods once. Optimistic: button flips instantly, the line is the confirmation.

**Timeline**
- 0 ms  button label cross-fades to ‘Connected ✓’, width 120 → 150 px (SP.snappy)
- 0 ms  tether path draws 0 → 1, 420 ms EASE.standard
- 340 ms  far avatar scale 1 → 1.14 → 1
- failure: line retracts 200 ms + shake + toast ‘Couldn’t connect’

**Key values:** 420 ms draw · nod at 340 ms · optimistic
**Haptic:** light
**Reduced-motion twin:** Button state fades 140 ms. Line appears instantly (no draw).
**Do NOT:** Never show a spinner for a connect. Never animate the tether on lists (only on profile/setup).
**Working demo:** `code/demos/social.tsx` → `D_follow_tether`
**Used on:** 58 screens (e.g. `su-proof`, `su-vouch-pick`, `su-under18`, `su-invite`)
**Research:** original to GSU


## Moments, Clips & Create
Viewers, rings, camera, cards that flip, drag-to-arrange.

### Story viewer (progress, hold, dismiss)  `story`
**Where:** Moments, Notice stories, Wrapped, Year-in-review style recaps.
**Trigger:** Open from a ring. Tap sides, hold, drag down.
**What makes it ours:** Segments are linear. Hold anywhere in the middle pauses progress AND hides UI after 200 ms. Drag-down scales to .88 and rounds corners to 28.

**Timeline**
- open: ring → full screen morph 360 ms
- segment fills linear over 5 s (photo) or clip length
- tap right 1/3: next (90 ms cross-fade); left 1/3: previous
- pointerdown middle: pause; pointerup: resume
- drag down: y follows, scale 1 → .88, radius 0 → 28; > 120 px closes

**Key values:** 5 s default · zones 1/3 · dismiss 120 px
**Haptic:** light on segment change
**Reduced-motion twin:** Same, but cross-fade 160 ms and no scale on dismiss.
**Do NOT:** Never auto-advance while the user is typing a reply. Never autoplay audio on.
**Working demo:** `code/demos/media.tsx` → `D_story`
**Used on:** 22 screens (e.g. `dept-members`, `create-captured`, `moment-audience`, `moments-viewer`)
**Research:** [Telegram: Telegram Pull Down Story Interaction](https://60fps.design/shots/telegram-pull-down-story-interaction) · [Reddit: Reddit Recap Story Interaction](https://60fps.design/shots/reddit-recap-story-interaction) · [LinkedIn: LinkedIn Year in Review Connections Profile Search Premium Follow Badge Animation](https://60fps.design/shots/linkedin-year-in-review-connections-profile-search-premium-follow-badge-animation) · [LinkedIn: LinkedIn Year in Review Joined Day Members Daytime Animation](https://60fps.design/shots/linkedin-year-in-review-joined-day-members-daytime-animation)

---

### Moment ring & gold notice ring  `ring`
**Where:** Home ring row, Explore, profile avatars, chat headers.
**Trigger:** Idle (unseen) and on tap.
**What makes it ours:** Unseen Moments rotate a campus-colour conic gradient (6 s linear). Official notices are GOLD and pulse an echo every 2.4 s. Seen rings freeze to grey over 280 ms with one echo.

**Timeline**
- idle unseen: conic rotates 360° / 6 s linear
- idle notice: border echo scale 1 → 1.28, opacity .55 → 0, 2.4 s
- tap: ring fades to grey 280 ms, echo 450 ms, viewer opens
- seen rings never animate

**Key values:** 6 s · 2.4 s · 280 ms seen
**Haptic:** none
**Reduced-motion twin:** Rings static: gradient fixed, no echo.
**Do NOT:** Max 3 animated rings visible at once (others static) to protect scroll performance.
**Working demo:** `code/demos/media.tsx` → `D_ring`
**Used on:** 17 screens (e.g. `su-code-wrong`, `home-foryou`, `moment-audience`, `moment-menu`)
**Research:** original to GSU

---

### Caption / reply bubble swap  `bubble-swap`
**Where:** Moment reply pills, ‘3 people replied’ pills, activity summaries, comment previews on Clips.
**Trigger:** Content changes (timer or new item).
**What makes it ours:** Two variants. SLIDE: masked vertical swap, the pill width morphs to the new text (SP.smooth). FLIP: 3D rotateX flip. Use SLIDE by default, FLIP for celebrations.

**Timeline**
- SLIDE  old y 0 → −28 + fade, new y +28 → 0 + fade, SP.smooth
- container width tweens to new content (layout)
- FLIP  rotateX 0 → 90 (out), −90 → 0 (in), 220 ms each

**Key values:** SP.smooth · swap every 1.9 s · 28 px travel
**Haptic:** none
**Reduced-motion twin:** Cross-fade 120 ms.
**Do NOT:** No auto-cycling when the user is reading (pause on press).
**Working demo:** `code/demos/media.tsx` → `D_bubble_swap`
**Used on:** 0 screens
**Research:** [Instagram: Instagram Story Multiple Captions Spin Animation](https://60fps.design/shots/instagram-story-multiple-captions-spin-animation) · [Instagram: Instagram Story Caption Animation](https://60fps.design/shots/instagram-story-caption-animation)

---

### Pass flip (identity card / ticket)  `passflip`
**Where:** Profile identity card, connect card, event & ride tickets, QR share, student ID.
**Trigger:** Horizontal drag or a Flip button; pointer tilt while hovering/holding.
**What makes it ours:** The card is a physical pass: drag rotates it 1.1° per px, release snaps to front/back with SP.smooth. A holographic gradient shifts with rotation. Tilt ±7° follows the finger.

**Timeline**
- drag: rotateY += dx × 1.1 (no limits)
- release: snap to nearest 180° on SP.smooth
- tilt: rotateX/Y ±7° from pointer, returns on SP.gentle
- gradient background-position follows rotateY
- QR face brightens to 100% screen brightness on flip (native)

**Key values:** 1.1°/px · snap 180° · tilt ±7° · SP.smooth
**Haptic:** light on snap
**Reduced-motion twin:** Replace with a cross-fade between faces (160 ms). Disable tilt.
**Do NOT:** Never show real QR data as a tilted object when scanning (it must be flat).
**Working demo:** `code/demos/media.tsx` → `D_passflip`
**Used on:** 54 screens (e.g. `su-id-format`, `su-proof`, `qr-results`, `qr-scan`)
**Research:** [Instagram: Instagram Share Profile Card Popup](https://60fps.design/shots/instagram-share-profile-card-popup) · [X: X Money Virtual Card Morph Slide Up Interaction](https://60fps.design/shots/x-money-virtual-card-morph-slide-up-interaction) · [Threads: Threads Invite Card 3D Spin Interaction](https://60fps.design/shots/threads-invite-card-3d-spin-interaction) · [Telegram: Telegram Business 3D Rotate Interaction](https://60fps.design/shots/telegram-business-3d-rotate-interaction) · [TikTok: TikTok Background Color Pulse Change on Tap Interaction](https://60fps.design/shots/tiktok-background-color-pulse-change-on-tap-interaction)

---

### Clips pager + mute pop  `clips`
**Where:** Clips feed, Sound page, Clip viewer.
**Trigger:** Vertical drag or flick; tap to mute.
**What makes it ours:** Vertical snap pager: next if drag > 90 px or flick > 500 px/s, SP.smooth. Tapping toggles mute with a 64 px glyph that pops in (scale .6 → 1) and out (1.15) in 560 ms.

**Timeline**
- drag: track follows 1:1 (elastic .12 at ends)
- release: snap to nearest page on SP.smooth
- tap: glyph pop in 180 ms, hold 380 ms, out 180 ms
- side dots: active 18 px tall, others 6 px

**Key values:** snap 90 px / 500 px/s · pop 560 ms · SP.smooth
**Haptic:** light on page change
**Reduced-motion twin:** Pages swap with 160 ms cross-fade, glyph appears without scale.
**Do NOT:** Preload next page; never show a spinner between clips.
**Working demo:** `code/demos/media.tsx` → `D_clips`
**Used on:** 4 screens (e.g. `moments-viewer`, `moment-mine-play`, `clips-viewer`, `photo-viewer`)
**Research:** [Telegram: Telegram Slide to Adjust Video Speed Interaction](https://60fps.design/shots/telegram-slide-to-adjust-video-speed-interaction) · [TikTok: TikTok Swipe Up Coach Mark Interaction](https://60fps.design/shots/tiktok-swipe-up-coach-mark-interaction)

---

### Shutter → draft tray  `shutter`
**Where:** Camera, Make a Clip, Moment capture, multi-photo.
**Trigger:** Tap the shutter.
**What makes it ours:** White flash (90 ms), the capture shrinks into the draft thumbnail at the bottom-left along an ease-out path (420 ms), tray counter pops. The draw-to-tray tells the user it is saved.

**Timeline**
- 0 ms  shutter button scale .9 (tap spring)
- 0 ms  flash opacity .9 → 0, 220 ms
- 120 ms  full-bleed capture flies to a 52 px thumb, EASE.ios, 420 ms
- 540 ms  tray counter scale 1.25 → 1 on SP.bouncy

**Key values:** flash 220 ms · fly 420 ms · delay 120 ms
**Haptic:** medium on capture
**Reduced-motion twin:** No fly. Counter increments with a 140 ms fade.
**Do NOT:** Flash is off in dark scenes if the system disables flash. No flash for screenshots / accessibility mode.
**Working demo:** `code/demos/media.tsx` → `D_shutter`
**Used on:** 40 screens (e.g. `su-details`, `su-photo-sheet`, `su-proof-camera`, `su-proof-review`)
**Research:** original to GSU

---

### Drag to arrange  `reorder`
**Where:** Composer media order, drafts, interests, pinned items, timetable edit.
**Trigger:** Long-press then drag.
**What makes it ours:** Lifted item scales 1.08 with a shadow; neighbours slide aside on SP.snappy; release settles.

**Timeline**
- press hold 200 ms: item lifts scale 1.08, shadow 14/30/.28
- drag: neighbours slide on SP.snappy
- release: settle SP.snappy, shadow fades 140 ms

**Key values:** lift 1.08 · SP.snappy
**Haptic:** medium on lift, selection on each swap
**Reduced-motion twin:** No scale, drag still moves; neighbours jump.
**Do NOT:** Never allow reorder while uploading.
**Working demo:** `code/demos/media.tsx` → `D_reorder`
**Used on:** 2 screens (e.g. `create-multi`, `sticker-packs`)
**Research:** [Threads: Threads Media Drag to Arrange Interaction](https://60fps.design/shots/threads-media-drag-to-arrange-interaction) · [Pinterest: Pinterest Align Markers Interaction](https://60fps.design/shots/pinterest-align-markers-interaction) · [Pinterest: Pinterest Reorder Interaction Onboarding](https://60fps.design/shots/pinterest-reorder-interaction-onboarding)


## Chats
Send, ticks, typing, voice, calls.

### Send, bubble & ticks  `send`
**Where:** Chat thread, Anonymous reply, class channels, Moment replies, support chat.
**Trigger:** Tap send / Enter.
**What makes it ours:** Bubble grows from the composer corner (origin bottom-right, scale .85 → 1, y 14 → 0). Ticks cross-fade: 1 grey = sent, 2 grey = delivered, 2 emerald = read.

**Timeline**
- 0 ms  bubble opacity 0 → 1, scale .85 → 1, y 14 → 0, SP.snappy
- 0 ms  list scrolls to bottom (smooth)
- sent: one tick (grey)
- delivered: two ticks (grey) — cross-fade 140 ms
- read: two ticks emerald

**Key values:** SP.snappy · tick fade 140 ms
**Haptic:** light on send
**Reduced-motion twin:** Bubble fades in 120 ms, no scale.
**Do NOT:** Never delay the bubble waiting for the server. Failed: bubble stays with a red ! and Retry.
**Working demo:** `code/demos/chat.tsx` → `D_send`
**Used on:** 60 screens (e.g. `report-details`, `comment-typing`, `gist-blocked`, `gist-sent`)
**Research:** original to GSU

---

### Typing, presence & ringing  `typing`
**Where:** Chat headers, inbox, calls, voice rooms.
**Trigger:** Remote typing; online; call connecting.
**What makes it ours:** Typing dots wave 4 px with 140 ms offsets (1 s loop). Presence dot echoes every 2 s. Calls pulse 3 rings offset 0.5 s.

**Timeline**
- typing: 3 dots translateY 0 → −4 → 0, 1 s loop, delay i × 140 ms
- presence: dot echo scale 1 → 2.3, opacity .55 → 0, 2 s
- ringing: 3 rings scale 1 → 2.3, 1.6 s, offset 0.5 s

**Key values:** 1 s · 2 s · 1.6 s
**Haptic:** none (ring uses system ringtone haptic)
**Reduced-motion twin:** Typing: three static dots with one pulsing opacity. Presence/ring: static.
**Do NOT:** Stop all loops when the app is backgrounded.
**Working demo:** `code/demos/chat.tsx` → `D_typing`
**Used on:** 1 screen (e.g. `call-incoming`)
**Research:** original to GSU

---

### Voice note & audio  `voice`
**Where:** Voice notes in chat, voice posts, Anonymous voice-masked gists, audio playback.
**Trigger:** Press-and-hold mic; slide left to cancel.
**What makes it ours:** Mic scales 1.5 on SP.bouncy; bars show live amplitude (90 ms, linear); timer ticks; ‘‹ slide to cancel’ fades as you slide; release past 80 px cancels.

**Timeline**
- 0 ms  composer text → waveform row (cross-fade)
- bars: new bar every 90 ms, height 4–30 px
- drag left: hint opacity 1 → 0 over 80 px
- release < 80 px: send ✓; ≥ 80 px: bars collapse, ‘Cancelled’
- playback: bars fill left→right with progress

**Key values:** bar 90 ms · cancel 80 px · mic ×1.5
**Haptic:** medium on start, light on send, warning on cancel
**Reduced-motion twin:** Mic does not scale; bars become a simple level meter.
**Do NOT:** Never record without the visible timer.
**Working demo:** `code/demos/chat.tsx` → `D_voice`
**Used on:** 30 screens (e.g. `perm-denied-set`, `post-voice-text`, `pulse-compose`, `gist-attach`)
**Research:** [Threads: Threads Music Lyrics Highlight Sync Animation](https://60fps.design/shots/threads-music-lyrics-highlight-sync-animation) · [Threads: Threads Play Audio Vinyl Interaction](https://60fps.design/shots/threads-play-audio-vinyl-interaction)


## Fun & reward
Streaks, badges, confetti, Clash, the check-in Stamp.

### Confetti (budgeted)  `confetti`
**Where:** Streak 7/30/100, Clash win, Wrapped end, graduation, milestone views.
**Trigger:** A milestone — never a routine action.
**What makes it ours:** Campus colours only (emerald, gold, pink, indigo, blue). 44 pieces, launch up then fall with gravity (1.9 s). ONE per milestone per session.

**Timeline**
- 0 ms  44 pieces: x → dx, y → −up (30% of time, ease-out) then → +fall (ease-in)
- rotation up to ±450°
- opacity 1 → 0 at the end
- backing: check/stamp scale .8 → 1.12 → 1

**Key values:** 44 pieces · 1.9 s · budget 1 per milestone
**Haptic:** success
**Reduced-motion twin:** Skip confetti. Show the badge/stamp with a 200 ms fade.
**Do NOT:** Not allowed in Quiet, Soft, Still tiers. Not for payments, approvals or reports.
**Working demo:** `code/demos/reward.tsx` → `D_confetti`
**Used on:** 15 screens (e.g. `su-pending`, `su-approved`, `drop-states`, `friends-drop`)
**Research:** [Instagram: Instagram Celebrate Reel Views Confetti Pop Animation](https://60fps.design/shots/instagram-celebrate-reel-views-confetti-pop-animation) · [Instagram: Instagram Account Setup Step Complete](https://60fps.design/shots/instagram-account-setup-step-complete) · [Reddit: Reddit Username Confirm Confetti](https://60fps.design/shots/reddit-username-confirm-confetti) · [Pinterest: Pinterest Background Color Picker](https://60fps.design/shots/pinterest-background-color-picker) · [Pinterest: Pinterest Reorder Interaction Onboarding](https://60fps.design/shots/pinterest-reorder-interaction-onboarding)

---

### Ember streak flame  `ember`
**Where:** Streak counter on Home, Daily Drop, profile, Opal-style streak tiles.
**Trigger:** Idle loop; +1 day; milestone.
**What makes it ours:** Flame flickers (scaleY .96–1.05, 1.6 s). +1 ticks the number. At 7 / 30 / 100 days: flame pops 1.35 on SP.bouncy, glow brightens, 10 sparks fly out.

**Timeline**
- idle: flicker 1.6 s ease-in-out, origin bottom
- +1: number ticks (Ticker)
- milestone: flame 1 → 1.35 → 1 (keyframes, 450 ms, ease-out)
- 10 sparks radial 74 px, 800 ms EASE.enter, fade
- glow opacity .22 → .6 (400 ms)

**Key values:** flicker 1.6 s · spark 74 px · milestones 7/30/100
**Haptic:** success on milestone, light on +1
**Reduced-motion twin:** Flame static, no sparks; milestone shows text only.
**Do NOT:** Streak loss uses a calm fade to grey (no shake, no guilt).
**Working demo:** `code/demos/reward.tsx` → `D_ember`
**Used on:** 30 screens (e.g. `today-states`, `sticker-pack-detail`, `clash-voted`, `clash-hot-take`)
**Research:** [TikTok: TikTok Streak Pet Animation](https://60fps.design/shots/tiktok-streak-pet-animation)

---

### Badge sheen & sparkle  `badge`
**Where:** Badge shelf, new badge sheet, Wrapped, verified marks, achievements.
**Trigger:** Badge first seen; idle while sheet is open.
**What makes it ours:** Metallic disc with a diagonal sheen sweeping every 2.8 s and 5 four-point sparkles in a stagger. Stops after the sheet closes.

**Timeline**
- sheen: 40 px skewed highlight x −80 → 190, 2.8 s with 35% rest
- sparkles: scale 0 → 1 → 0, rotate 0 → 90°, 1.6 s each, stagger 0.5 s
- badge enters on SP.bouncy scale .6 → 1

**Key values:** 2.8 s sheen · 5 sparkles · 1.6 s
**Haptic:** success on first reveal
**Reduced-motion twin:** Static badge, one soft fade-in.
**Do NOT:** Never loop forever in a list. Only on the focused badge.
**Working demo:** `code/demos/reward.tsx` → `D_badge`
**Used on:** 12 screens (e.g. `setup-notifs`, `contest-entry`, `points-page`, `badge-page`)
**Research:** [Instagram: Instagram Achievement](https://60fps.design/shots/instagram-achievement)

---

### Progress ring + count  `progress-ring`
**Where:** GPA, attendance, daily drop, setup 5/5, storage, focus timer.
**Trigger:** First view; value changes.
**What makes it ours:** Ring draws 0 → value in 700 ms on EASE.standard while the number counts up in sync. Later changes tween 400 ms.

**Timeline**
- 0 ms  stroke-dashoffset C → C × (1 − v)
- 0 ms  number counts 0 → v over 700 ms
- at 100%: single pulse scale 1 → 1.04 → 1 (240 ms)

**Key values:** 700 ms first view · 400 ms updates
**Haptic:** light at 100%
**Reduced-motion twin:** Ring appears at the final value.
**Do NOT:** Never re-draw from zero on tab revisit.
**Working demo:** `code/demos/reward.tsx` → `D_progress_ring`
**Used on:** 39 screens (e.g. `signin-error`, `su-code-wrong`, `feed-exam-mode`, `cam-tools`)
**Research:** original to GSU

---

### Clash tug-of-war bar  `clash`
**Where:** Department Clash, Spotlight, live room scoreboards.
**Trigger:** A vote arrives.
**What makes it ours:** A single bar split by a glowing seam; each vote moves the seam on SP.snappy and ticks both scores. Leader name swaps with a bubble-swap.

**Timeline**
- vote: seam left += Δ%, SP.snappy
- scores tick (Ticker)
- lead change: leader label masked-slide swap 220 ms
- seam glow 14 px white, always on

**Key values:** SP.snappy · glow 14 px
**Haptic:** light on own vote only
**Reduced-motion twin:** Seam moves with a 140 ms tween.
**Do NOT:** Never animate more than 2 updates/second (batch).
**Working demo:** `code/demos/reward.tsx` → `D_clash`
**Used on:** 9 screens (e.g. `setup-courses`, `home-dept`, `explore-home`, `clash-hub`)
**Research:** original to GSU

---

### The Stamp (check-in success)  `stamp`
**Where:** Class check-in, approvals, verified, redeem, payment confirmed, ticket validated.
**Trigger:** A verified success.
**What makes it ours:** GSU’s signature success. A stamp slams in: scale 1.35 → 1, rotate −8° → 0, with a ripple ring. Calm, official, never confetti.

**Timeline**
- 0 ms  ripple ring scale .9 → 1.6, opacity .7 → 0, 600 ms
- 0 ms  stamp scale 1.35 → 1, rotate −8° → 0, opacity 0 → 1, SP.snappy
- 0 ms  success haptic
- 240 ms  label ‘PRESENT’ letter-spaced 0.2em visible
- code ring depletes linearly 30 s; last 5 s amber

**Key values:** SP.snappy · ripple 600 ms · ring 30 s
**Haptic:** success
**Reduced-motion twin:** Stamp fades in 160 ms with no rotation or ripple.
**Do NOT:** Wrong code: Shake once (see Shake). Never use red flash. Never use confetti here.
**Working demo:** `code/demos/reward.tsx` → `D_stamp`
**Used on:** 45 screens (e.g. `signin`, `faceid`, `applock-locked`, `su-staff`)
**Research:** original to GSU

---

### Sparkle call-to-action  `sparkle-cta`
**Where:** ‘Add interests’, ‘Ask GSU AI’, ‘Try Clash’ — ONE per screen.
**Trigger:** Idle while the CTA is visible.
**What makes it ours:** 5 four-point sparkles in gold fade/scale/rotate in a stagger around the button. Stops after 3 loops or when the user scrolls.

**Timeline**
- each sparkle: scale 0 → 1 → 0, rotate 0 → 80°, 1.8 s
- stagger 0.45 s
- stop after 3 loops (≈ 9 s)

**Key values:** 1.8 s · stagger .45 s · 3 loops
**Haptic:** none
**Reduced-motion twin:** No sparkles.
**Do NOT:** One per screen. Never on destructive or safety buttons.
**Working demo:** `code/demos/reward.tsx` → `D_sparkle_cta`
**Used on:** 0 screens
**Research:** [Threads: Threads Add Interests Button Sparkle Animation](https://60fps.design/shots/threads-add-interests-button-sparkle-animation) · [WhatsApp: WhatsApp Meta AI Logo Animation](https://60fps.design/shots/whatsapp-meta-ai-logo-animation)


## Onboarding & system
Splash, coachmarks, empty/error states, anonymous Veil, theme, charts, upload.

### Splash — the Tether draws itself  `splash`
**Where:** Cold start only (≤ 700 ms hold).
**Trigger:** App launch.
**What makes it ours:** The GSU Tether Loop (two nodes joined by one line) draws in a single stroke 0 → 1 in 720 ms, pauses, then the emerald circle expands 14× to reveal the first screen.

**Timeline**
- 0 ms  logo stroke 0 → 1, 720 ms EASE.standard
- 720 ms  logo shrinks .94 (220 ms)
- 940 ms  emerald disc expands scale 1 → 14, 420 ms EASE.ios, logo scales up and fades
- 1360 ms  first screen is interactive

**Key values:** 720 ms draw · 420 ms reveal · hard cap 700 ms hold
**Haptic:** none
**Reduced-motion twin:** Logo fades in 200 ms, then cross-fades to the first screen.
**Do NOT:** Never block the app on the splash. If data is ready sooner, skip the hold.
**Working demo:** `code/demos/system.tsx` → `D_splash`
**Used on:** 5 screens (e.g. `splash`, `onb-1`, `onb-2`, `onb-3`)
**Research:** [Threads: Threads Splash Logo Animation](https://60fps.design/shots/threads-splash-logo-animation) · [WhatsApp: WhatsApp Welcome Logo Illustration Morph Animation](https://60fps.design/shots/whatsapp-welcome-logo-illustration-morph-animation) · [Pinterest: Pinterest Splash](https://60fps.design/shots/pinterest-splash)

---

### Coachmark & illustration loops  `coach`
**Where:** Welcome slides, permission screens, first-time hints, empty illustrations.
**Trigger:** First visit to a screen or gesture.
**What makes it ours:** A hand swipes up and fades (1.8 s loop) beside a phone outline; a pulsing arrow reinforces. Illustrations loop icons with bouncy swaps (1.7 s). Hints show once, then never again.

**Timeline**
- hand: translateY 18 → −34 → −44, opacity 0 → 1 → 0, 1.8 s, EASE.standard
- arrow: y 0 → −6 → 0, opacity .4 → 1 → .4, 1.2 s
- illustration swap: scale 0 → 1 + rotate −40° → 0, SP.bouncy
- dismiss: card scales 1 → .96 and fades, backdrop fades 200 ms

**Key values:** 1.8 s hand · 1.7 s swap · show once
**Haptic:** none
**Reduced-motion twin:** Show a static illustration with a text hint. No loops.
**Do NOT:** Never show a coachmark on a screen the user returns to. Pause loops when off-screen.
**Working demo:** `code/demos/system.tsx` → `D_coach`
**Used on:** 2 screens (e.g. `splash`, `onb-3`)
**Research:** [Instagram: Instagram Instant Feature Coachmark Interaction](https://60fps.design/shots/instagram-instant-feature-coachmark-interaction) · [Instagram: Instagram Hold Drag Gesture Tooltip Animation](https://60fps.design/shots/instagram-hold-drag-gesture-tooltip-animation) · [Instagram: Instagram Video Editor Tooltip](https://60fps.design/shots/instagram-video-editor-tooltip) · [Telegram: Telegram Devices Header Illustration Animation](https://60fps.design/shots/telegram-devices-header-illustration-animation) · [Telegram: Telegram Folders Animation](https://60fps.design/shots/telegram-folders-animation)

---

### Empty-state icon loop  `empty`
**Where:** Empty feeds, no results, no notifications, first-time lists.
**Trigger:** List is empty.
**What makes it ours:** A single line icon cycles through 4 related symbols (1.8 s): each exits with scale .5 + rotate 25°, the next enters from −25°. Gentle, never demanding.

**Timeline**
- icon A exit: scale 1 → .5, rotate 0 → 25°, opacity → 0
- icon B enter: scale .5 → 1, rotate −25° → 0, SP.snappy
- hold 1.8 s per icon; CTA does not move

**Key values:** 1.8 s cycle · SP.snappy
**Haptic:** none
**Reduced-motion twin:** Static first icon.
**Do NOT:** Stop after 20 s of looping to save battery.
**Working demo:** `code/demos/system.tsx` → `D_empty`
**Used on:** 27 screens (e.g. `comments-empty`, `anon-search`, `moment-mine-play`, `search-empty`)
**Research:** [X: X Explore Interests Empty State Icon Animation](https://60fps.design/shots/x-explore-interests-empty-state-icon-animation) · [WhatsApp: WhatsApp Communities Intro Animation](https://60fps.design/shots/whatsapp-communities-intro-animation)

---

### Error shake & offline banner  `shake`
**Where:** Wrong code/password, invalid ID, GPS flag, offline, rate-limit, failed send.
**Trigger:** Validation failure (once). Connectivity change.
**What makes it ours:** Shake ±6 px, 3 cycles, 320 ms — once only. Red underline fades in 200 ms. Offline banner slides down 220 ms and pushes content (never overlays).

**Timeline**
- 0 ms  field x: [0, −6, 6, −5, 5, −2, 0], 320 ms ease-in-out
- 0 ms  underline colour #ff3b30, 200 ms
- 0 ms  message fades in, y −4 → 0
- offline: height 0 → 34, 220 ms EASE.standard; content below shifts 34 px

**Key values:** ±6 px · 320 ms · once · banner 34 px
**Haptic:** warning
**Reduced-motion twin:** No shake. Underline and message only.
**Do NOT:** Never shake in Still tier (safety, appeals). Never shake twice for the same error.
**Working demo:** `code/demos/system.tsx` → `D_shake`
**Used on:** 101 screens (e.g. `guest-home`, `guest-gate`, `login-lookup`, `signin-error`)
**Research:** original to GSU

---

### Veil (Anonymous mode)  `veil`
**Where:** Anonymous feed and composer, gist menus, ‘Post anonymously’ toggle, sensitive-content covers.
**Trigger:** Toggle ‘Post anonymously’; open an anonymous post; reveal sensitive content.
**What makes it ours:** Identity BLURS away instead of sliding away: avatar blurs 0 → 10 px as the indigo mask blurs in (360 ms). Name swaps with a blur-cross-fade. Info card rises with SP.smooth. Nothing bounces.

**Timeline**
- 0 ms  avatar opacity 1 → 0, blur 0 → 10 px, scale 1 → .85 (360 ms)
- 0 ms  mask opacity 0 → 1, blur 10 → 0, scale 1.15 → 1
- 0 ms  name text blur-swap to ‘Anonymous’ 220 ms
- 0 ms  info card y 30 → 0, SP.smooth
- toggle ghost icon pops 1 → 1.3 → 1 (300 ms)

**Key values:** 360 ms · blur 10 px · SP.smooth · no bounce
**Haptic:** light on toggle
**Reduced-motion twin:** Cross-fade 160 ms, no blur.
**Do NOT:** Never animate a real name or face INTO an Anonymous screen. No confetti, no particles.
**Working demo:** `code/demos/system.tsx` → `D_veil`
**Used on:** 42 screens (e.g. `onb-2`, `guest-home`, `su-staff`, `home-foryou`)
**Research:** [Threads: Threads Ghost Posts Toggle Interaction](https://60fps.design/shots/threads-ghost-posts-toggle-interaction)

---

### Theme circular reveal  `theme`
**Where:** Appearance settings, profile themes, dark-mode switch.
**Trigger:** Tap a theme swatch.
**What makes it ours:** The new theme is revealed through a circle that expands from the finger (clip-path), 600 ms EASE.standard. State commits after the reveal completes.

**Timeline**
- 0 ms  overlay with the new theme clip-path: circle(0 at tap) → circle(620px at tap)
- 600 ms  commit new theme as base, remove overlay
- button icon sun ↔ moon swaps immediately

**Key values:** 600 ms · EASE.standard
**Haptic:** selection
**Reduced-motion twin:** Cross-fade 200 ms.
**Do NOT:** Never flash white on dark→dark changes.
**Working demo:** `code/demos/system.tsx` → `D_theme`
**Used on:** 7 screens (e.g. `post-voice-text`, `clip-tools`, `profile-themes`, `plus-paid`)
**Research:** [Telegram: Telegram Appearance Picker Illustration Animation](https://60fps.design/shots/telegram-appearance-picker-illustration-animation) · [WhatsApp: WhatsApp Plus Theme Illustration Animation](https://60fps.design/shots/whatsapp-plus-theme-illustration-animation) · [TikTok: TikTok Background Color Pulse Change on Tap Interaction](https://60fps.design/shots/tiktok-background-color-pulse-change-on-tap-interaction)

---

### Chart scrub & donut pop  `chart`
**Where:** GPA history, attendance, storage, insights, admin dashboards, Partner analytics.
**Trigger:** First view; pointer/finger scrub; tap a slice.
**What makes it ours:** Line draws in 500 ms; scrubbing shows a crosshair and updates the big number instantly. Donut slices pop outward 6 px on SP.bouncy and the centre text swaps.

**Timeline**
- load: line pathLength 0 → 1, 500 ms EASE.standard
- scrub: number follows finger with no tween (data is truth)
- slice tap: translate 6 px outward on SP.bouncy; previous slice retracts
- centre text: masked swap 160 ms

**Key values:** draw 500 ms · pop 6 px · SP.bouncy
**Haptic:** selection per data point while scrubbing
**Reduced-motion twin:** Chart appears fully drawn; slices highlight without moving.
**Do NOT:** Never animate on every re-render. Quiet-tier dashboards: draw once.
**Working demo:** `code/demos/system.tsx` → `D_chart`
**Used on:** 35 screens (e.g. `anon-staff-view`, `pulse-trending`, `meme-templates`, `search-recent`)
**Research:** [X: X Money Intro Sequence Animation](https://60fps.design/shots/x-money-intro-sequence-animation) · [X: X Stock Graph Interaction](https://60fps.design/shots/x-stock-graph-interaction) · [Telegram: Telegram Storage Pie Chart Interaction](https://60fps.design/shots/telegram-storage-pie-chart-interaction)

---

### Upload progress → check  `upload`
**Where:** Post upload, library upload, avatar change, data export, update progress.
**Trigger:** An upload/download starts and completes.
**What makes it ours:** A pill shows real progress (linear). At 100% the pill morphs to a 44 px emerald circle and a check draws in 280 ms.

**Timeline**
- progress width = real % (linear, 120 ms tween)
- 100%: pill width 220 → 44 on SP.smooth
- emerald fill scale .6 → 1 on SP.bouncy
- check path draws 0 → 1, 280 ms, delay 100 ms

**Key values:** morph SP.smooth · check 280 ms
**Haptic:** success
**Reduced-motion twin:** Show text ‘Posted ✓’ with a 140 ms fade.
**Do NOT:** Never fake progress beyond 90% before the server confirms.
**Working demo:** `code/demos/system.tsx` → `D_upload`
**Used on:** 21 screens (e.g. `signin-typing`, `su-vouch-declined`, `report-reasons`, `report-done`)
**Research:** [Telegram: Telegram Clear Cache Animation](https://60fps.design/shots/telegram-clear-cache-animation)

---

### Seasonal ambient & tilt  `seasonal`
**Where:** Harmattan/exam-season, convocation week, Wrapped, special days. Optional and switchable.
**Trigger:** Date-driven; reacts to device tilt (gyroscope) or pointer.
**What makes it ours:** 26 lightweight particles fall or rise (CSS transform only) and the whole layer drifts ±40 px with device tilt via a soft spring. Max 2 weeks per season, user can turn it off in Appearance.

**Timeline**
- particles: translate3d only, linear, 5–11 s each, random negative delays
- tilt: x = ±40 px from gyroscope/pointer through SP.gentle-like spring (stiffness 80, damping 20)
- pointer-events: none always

**Key values:** 26 particles · ±40 px · opt-out in settings
**Haptic:** none
**Reduced-motion twin:** Disabled completely.
**Do NOT:** Never on Quiet / Still tiers. Never over text inputs. Never with more than 30 particles.
**Working demo:** `code/demos/system.tsx` → `D_seasonal`
**Used on:** 0 screens
**Research:** [X: X Themed Like Animation](https://60fps.design/shots/x-themed-like-animation) · [X: X 2025 Celebration Balloon Slide Animation](https://60fps.design/shots/x-2025-celebration-balloon-slide-animation) · [Threads: Threads Snow Gyroscope Interaction](https://60fps.design/shots/threads-snow-gyroscope-interaction)

