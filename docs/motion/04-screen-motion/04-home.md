# Chapter 04 · Home
**Tier:** Standard. Allowed: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.

**Signature:** The feed must feel weightless. Pull-to-refresh draws the Tether, likes Spark, counts tick, rings breathe. Nothing blocks scrolling.

## Chapter rules
- Ring row: unseen rings rotate their gradient at 6s linear; seen rings are static grey.
- Tab strip: pill morphs between For You / Connections / Campus (Tabs).
- Anonymous card in feed enters with Veil (blur 10 → 0, 360ms) and no bounce.
- Sponsored card: no special entrance. Equal citizen.

## Screens (39)

### Home · For You  (`home-foryou`)
Chapter 04 · Home · kind: route · motion tier: Standard

**Enter:** `fade-through` — outgoing opacity 1 → 0 in 140 ms, then incoming 0 → 1 + scale 0.98 → 1 in 220 ms
**Exit:** `fade-through` — same, no slide

**Interactions → motion**
- Avatar (top-left) → My profile (profile-me, push). Bell → Notifications (notifs, push). Magnifier → Search (recents) (search-focus, push).  →  **Push navigation & back** (`push`)
- Your ring → My Moment (viewers) (moments-mine, push). The small + on it → Create menu.  →  **Push navigation & back** (`push`)
- Tap a ring → Moments viewer (gold ring (moments-viewer, viewer-morph) → Notice story).  →  **Viewer morph** (`viewer-morph`)
- Today card → Campus Today (campus-today, fade-through). ‘Directions’ → Campus map (campus-map, push).  →  **Fade-through** (`fade-through`)
- Department name on a post → Department page. ⋯ (home-dept, push) → Post menu.  →  **Push navigation & back** (`push`)
- Indigo ANONYMOUS card → Anonymous post detail (pulse-detail, push). Reactions are emoji only, never names.  →  **Push navigation & back** (`push`)
- Sponsored card → Deal detail. ⋯ on it (deal-detail, push) → ‘Why am I seeing this?’.  →  **Push navigation & back** (`push`)
- Rule: at most 1 anonymous post per 6 items and only in For You. Never in Connections. ‘Show fewer anonymous posts’ lives in Set…

**Motion on this screen:** Push navigation & back (`push`), Viewer morph (`viewer-morph`), Fade-through (`fade-through`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### For You · anonymous post up close  (`home-foryou-anon`)
Chapter 04 · Home · kind: variant · motion tier: Standard

**Enter:** `in-place` — no navigation. A component variant: change with 200 ms cross-fade or layout spring
**Exit:** `in-place` — none

**Interactions → motion**
- Card → Anonymous post detail (pulse-detail, push).  →  **Push navigation & back** (`push`)
- Emoji pills react without revealing who you are.  →  **Reaction tray + landing** (`reactions`)
- ⋯ → Report, Hide, Show fewer anonymous posts.  →  **Bottom sheet (detents + drag)** (`sheet`)
- Sensitive posts are blurred with ‘Show anyway’ (see Anonymous · sensitive content).  →  **Veil (Anonymous mode)** (`veil`)

**Motion on this screen:** Push navigation & back (`push`), Reaction tray + landing (`reactions`), Bottom sheet (detents + drag) (`sheet`), Veil (Anonymous mode) (`veil`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Home · Connections  (`home-following`)
Chapter 04 · Home · kind: route · motion tier: Standard

**Enter:** `fade-through` — outgoing opacity 1 → 0 in 140 ms, then incoming 0 → 1 + scale 0.98 → 1 in 220 ms
**Exit:** `fade-through` — same, no slide

**Interactions → motion**
- Swipe horizontally or tap tab to switch between For You / Connections / Campus.  →  **Tab pill morph + bottom bar** (`tabs`)

**Motion on this screen:** Tab pill morph + bottom bar (`tabs`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Home · Campus tab  (`home-campus`)
Chapter 04 · Home · kind: route · motion tier: Standard

**Enter:** `fade-through` — outgoing opacity 1 → 0 in 140 ms, then incoming 0 → 1 + scale 0.98 → 1 in 220 ms
**Exit:** `fade-through` — same, no slide

**Interactions → motion**
- Notice card → Notice detail (notice-detail, push).  →  **Push navigation & back** (`push`)
- Class update → Class group chat (chat-course, push).  →  **Push navigation & back** (`push`)
- Gold ring = verified office.

**Motion on this screen:** Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Home · Loading skeleton  (`home-loading`)
Chapter 04 · Home · kind: state · motion tier: Standard

**Enter:** `state-swap` — in place: old content opacity → 0 (120 ms), new content 0 → 1 + y 6 → 0 (200 ms). Height animates with layout, SP.smooth
**Exit:** `state-swap` — same

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**States:** Loading → Skeleton → content stagger (wait 150 ms before showing it)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Home · Pull to refresh  (`home-refresh`)
Chapter 04 · Home · kind: gesture · motion tier: Standard

**Enter:** `gesture-driven` — tracked 1:1 with the finger; release uses SP.smooth with velocity carry-over
**Exit:** `gesture-release` — reverse gesture

**Interactions → motion**
- Pull > 80 pt triggers refresh. Haptic: light tick at threshold.  →  **Pull to refresh + end-of-feed jump (Tether)** (`pull`)

**Motion on this screen:** Pull to refresh + end-of-feed jump (Tether) (`pull`)

**States:** Loading → Skeleton → content stagger (wait 150 ms before showing it)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Home · New posts pill  (`home-newposts`)
Chapter 04 · Home · kind: state · motion tier: Standard

**Enter:** `state-swap` — in place: old content opacity → 0 (120 ms), new content 0 → 1 + y 6 → 0 (200 ms). Height animates with layout, SP.smooth
**Exit:** `state-swap` — same

**Interactions → motion**
- Tap pill → scrolls to top and refreshes with a spring.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Reaction picker (long-press)  (`home-reactions`)
Chapter 04 · Home · kind: sheet · motion tier: Standard

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Slide and release to react. Slide off to cancel.  →  **Reaction tray + landing** (`reactions`)
- Counts update optimistically.  →  **Count ticker** (`ticker`)

**Motion on this screen:** Reaction tray + landing (`reactions`), Count ticker (`ticker`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Double-tap like burst  (`home-like-burst`)
Chapter 04 · Home · kind: gesture · motion tier: Standard

**Enter:** `gesture-driven` — tracked 1:1 with the finger; release uses SP.smooth with velocity carry-over
**Exit:** `gesture-release` — reverse gesture

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Post menu (⋯)  (`post-menu`)
Chapter 04 · Home · kind: sheet · motion tier: Standard

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Report → Report reasons (report-reasons, push).  →  **Push navigation & back** (`push`)
- Mute / Not interested trains the feed.
- Own post shows Edit / Delete instead (post-own-menu, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)

**Motion on this screen:** Push navigation & back (`push`), Bottom sheet (detents + drag) (`sheet`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Share sheet  (`share-sheet`)
Chapter 04 · Home · kind: sheet · motion tier: Standard

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Tap a person to send as a chat card.  →  **Press, toggle & chip** (`press`)
- WhatsApp Status shares a branded image card.

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Report · choose reason  (`report-reasons`)
Chapter 04 · Home · kind: route · motion tier: Still (safety)

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Select a reason → Details & submit (report-details, push).  →  **Push navigation & back** (`push`)
- Self-harm shows support resources immediately.

**Motion on this screen:** Push navigation & back (`push`)

**Tier rule:** Still (safety): opacity only, 180 ms. No movement, no bounce, no shake, no confetti.. Longest animation 180 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Report · self-harm opens help straight away  (`report-selfharm`)
Chapter 04 · Home · kind: sheet · motion tier: Still (safety)

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Get help now → Get help (222) (get-help, push).  →  **Push navigation & back** (`push`)
- Call counselling → phone call.
- Continue with report → Report · add details (57) (report-details, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Push navigation & back (`push`)

**Tier rule:** Still (safety): opacity only, 180 ms. No movement, no bounce, no shake, no confetti.. Longest animation 180 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Report submitted  (`report-done`)
Chapter 04 · Home · kind: route · motion tier: Still (safety)

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Still (safety): opacity only, 180 ms. No movement, no bounce, no shake, no confetti.. Longest animation 180 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Block confirmation  (`block-confirm`)
Chapter 04 · Home · kind: sheet · motion tier: Standard

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Home · Offline  (`home-offline`)
Chapter 04 · Home · kind: state · motion tier: Standard

**Enter:** `state-swap` — in place: old content opacity → 0 (120 ms), new content 0 → 1 + y 6 → 0 (200 ms). Height animates with layout, SP.smooth
**Exit:** `state-swap` — same

**Interactions → motion**
- Queued actions show a clock glyph, then a tick on sync.

**Motion on this screen:** —

**States:** Error → Shake once + inline message (Still tier: no shake)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Feed · Poll post (This or That)  (`home-poll`)
Chapter 04 · Home · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Tap an option → bar fills and percentage counts up. Haptic: light.  →  **Count ticker** (`ticker`)

**Motion on this screen:** Count ticker (`ticker`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Feed · post with several photos  (`post-multi`)
Chapter 04 · Home · kind: variant · motion tier: Standard

**Enter:** `in-place` — no navigation. A component variant: change with 200 ms cross-fade or layout spring
**Exit:** `in-place` — none

**Interactions → motion**
- Swipe → next photo; dots + ‘2/3’ chip update.  →  **Carousel dot scrub** (`dots-scrub`)
- Tap a photo → Photo full screen (59) (photo-fullscreen, push).  →  **Push navigation & back** (`push`)
- Heart, comment, reshare, save sit under the photos like any post.

**Motion on this screen:** Carousel dot scrub (`dots-scrub`), Push navigation & back (`push`), Shared-element morph (`morph`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Feed · video post (poster first)  (`post-video`)
Chapter 04 · Home · kind: variant · motion tier: Standard

**Enter:** `in-place` — no navigation. A component variant: change with 200 ms cross-fade or layout spring
**Exit:** `in-place` — none

**Interactions → motion**
- Tap the poster → plays in place with sound off; tap again for sound.  →  **Press, toggle & chip** (`press`)
- Expand icon → full-screen player with scrubber.  →  **Viewer morph** (`viewer-morph`)
- Hold → pause. Progress bar shows position while playing.
- Autoplay (opt-in, Wi-Fi only) → plays muted when more than half is on screen, never with Reduce Motion.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`), Viewer morph (`viewer-morph`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Feed · voice post and coloured text post  (`post-voice-text`)
Chapter 04 · Home · kind: variant · motion tier: Standard

**Enter:** `in-place` — no navigation. A component variant: change with 200 ms cross-fade or layout spring
**Exit:** `in-place` — none

**Interactions → motion**
- Play → plays in place, speed 1× / 1.5× / 2×.  →  **Press, toggle & chip** (`press`)
- Colour card → Post detail (post-detail, push).  →  **Push navigation & back** (`push`)
- Voice masked → tag ‘Voice masked’ shows on anonymous voice posts only.

**Motion on this screen:** Press, toggle & chip (`press`), Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Feed · event, notice, deal, item, file and shared post cards  (`post-cards`)
Chapter 04 · Home · kind: variant · motion tier: Standard

**Enter:** `in-place` — no navigation. A component variant: change with 200 ms cross-fade or layout spring
**Exit:** `in-place` — none

**Interactions → motion**
- Event → Event detail (179) (event-detail, push). Notice → Notice detail (139) (notice-detail, push).  →  **Push navigation & back** (`push`)
- Deal → Deal page (269) (deal-detail, push). Item for sale → Listing (163).  →  **Push navigation & back** (`push`)
- File → Material detail (145) (book-detail, push). Shared post → the original post.  →  **Push navigation & back** (`push`)

**Motion on this screen:** Push navigation & back (`push`), Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Poll · before you vote  (`poll-before`)
Chapter 04 · Home · kind: state · motion tier: Standard

**Enter:** `state-swap` — in place: old content opacity → 0 (120 ms), new content 0 → 1 + y 6 → 0 (200 ms). Height animates with layout, SP.smooth
**Exit:** `state-swap` — same

**Interactions → motion**
- Tap an option → vote locks in, bars animate in (50).  →  **Poll fill & count** (`poll`)
- ‘See results’ → shows bars without voting (only after it ends).  →  **Poll fill & count** (`poll`)

**Motion on this screen:** Poll fill & count (`poll`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Poll · finished  (`poll-final`)
Chapter 04 · Home · kind: state · motion tier: Standard

**Enter:** `state-swap` — in place: old content opacity → 0 (120 ms), new content 0 → 1 + y 6 → 0 (200 ms). Height animates with layout, SP.smooth
**Exit:** `state-swap` — same

**Interactions → motion**
- Winner row → highlighted in green.  →  **Press, toggle & chip** (`press`)
- Comments stay open.

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Reshare · choose how  (`reshare-sheet`)
Chapter 04 · Home · kind: sheet · motion tier: Standard

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Reshare → toast ‘Reshared to your profile’, count +1.  →  **Toast & banner** (`toast`)
- Add your words → Reshare with a comment (reshare-quote, push).  →  **Push navigation & back** (`push`)
- Share to… → Share sheet (45) (share-sheet, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)
- Already reshared → the first row becomes ‘Undo reshare’.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Toast & banner (`toast`), Push navigation & back (`push`), Bottom sheet (detents + drag) (`sheet`), Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Reshare · add your words  (`reshare-quote`)
Chapter 04 · Home · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Post → feed shows the reshared card (see Feed · cards).  →  **Press, toggle & chip** (`press`)
- Cancel → discards.  →  **Push navigation & back** (`push`)
- Audience picker works like any post.

**Motion on this screen:** Press, toggle & chip (`press`), Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Feed · a reshared post  (`post-reshared`)
Chapter 04 · Home · kind: variant · motion tier: Standard

**Enter:** `in-place` — no navigation. A component variant: change with 200 ms cross-fade or layout spring
**Exit:** `in-place` — none

**Interactions → motion**
- Top line → resharer’s profile (profile-other, push).  →  **Push navigation & back** (`push`)
- Original card → Post detail (post-detail, push).  →  **Push navigation & back** (`push`)
- Undo is in the post menu of your own reshare.

**Motion on this screen:** Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Feed · Sponsored deal  (`home-sponsored`)
Chapter 04 · Home · kind: variant · motion tier: Standard

**Enter:** `in-place` — no navigation. A component variant: change with 200 ms cross-fade or layout spring
**Exit:** `in-place` — none

**Interactions → motion**
- Card → Deal detail (deal-detail, push).  →  **Push navigation & back** (`push`)
- Get deal → Deal detail with the ‘show at counter’ code (deal-detail, push).  →  **Push navigation & back** (`push`)
- ⋯ → Why am I seeing this? (hide, report, see all deals).  →  **Bottom sheet (detents + drag)** (`sheet`)
- Partners buy and schedule these in Partner portal → Create deal (sponsor-create, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Push navigation & back (`push`), Bottom sheet (detents + drag) (`sheet`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Connections · Empty  (`home-empty-following`)
Chapter 04 · Home · kind: state · motion tier: Standard

**Enter:** `state-swap` — in place: old content opacity → 0 (120 ms), new content 0 → 1 + y 6 → 0 (200 ms). Height animates with layout, SP.smooth
**Exit:** `state-swap` — same

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**States:** Empty → icon loop (stops after 20 s)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Own post menu  (`post-own-menu`)
Chapter 04 · Home · kind: sheet · motion tier: Standard

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Edit → Edit post (post-edit, push).  →  **Push navigation & back** (`push`)
- Delete → confirmation alert with 30-day recovery (post-delete-confirm, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)

**Motion on this screen:** Push navigation & back (`push`), Bottom sheet (detents + drag) (`sheet`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Feed · hidden, muted or ‘not interested’  (`post-hidden`)
Chapter 04 · Home · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Undo → post comes back.  →  **Press, toggle & chip** (`press`)
- Mute @amina.b → a different line: ‘You won’t see Amina’s posts’, Undo.  →  **Press, toggle & chip** (`press`)
- Why this? → Settings › Choose what my feed shows.

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Hashtag page  (`home-hashtag`)
Chapter 04 · Home · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Department community  (`home-dept`)
Chapter 04 · Home · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Join / Joined state.  →  **Press, toggle & chip** (`press`)
- Clash rank → Leaderboard (clash-leaderboard, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Press, toggle & chip (`press`), Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Department page · members, leave and recent  (`dept-members`)
Chapter 04 · Home · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Members → people list with Connect.  →  **Press, toggle & chip** (`press`)
- ⋯ → Mute department, Share, Leave (dept-menu, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)
- Tabs: Top · Recent · Moments.  →  **Tab pill morph + bottom bar** (`tabs`)
- Your own department can’t be left; the row says why.

**Motion on this screen:** Press, toggle & chip (`press`), Bottom sheet (detents + drag) (`sheet`), Tab pill morph + bottom bar (`tabs`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Department · three-dot menu  (`dept-menu`)
Chapter 04 · Home · kind: sheet · motion tier: Standard

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Following → turns the department feed on or off in For You.  →  **Press, toggle & chip** (`press`)
- Mute → no notifications from this department.  →  **Press, toggle & chip** (`press`)
- Share → Share sheet (share-sheet, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)
- Department rules → Guidelines (legal-guidelines, push).  →  **Push navigation & back** (`push`)
- Report → Report reasons (report-reasons, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Press, toggle & chip (`press`), Bottom sheet (detents + drag) (`sheet`), Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Today card · other days  (`today-states`)
Chapter 04 · Home · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Add my classes → Timetable (135) (timetable-day, push).  →  **Push navigation & back** (`push`)
- Exam day card → Exams (152) (timetable-exams, push).  →  **Push navigation & back** (`push`)
- Weekend card suggests events and the Daily Drop.

**Motion on this screen:** Push navigation & back (`push`)

**States:** Empty → icon loop (stops after 20 s)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Exam season feed  (`feed-exam-mode`)
Chapter 04 · Home · kind: state · motion tier: Standard

**Enter:** `state-swap` — in place: old content opacity → 0 (120 ms), new content 0 → 1 + y 6 → 0 (200 ms). Height animates with layout, SP.smooth
**Exit:** `state-swap` — same

**Interactions → motion**
- Exam countdown → Exams (timetable-exams, push).  →  **Push navigation & back** (`push`)
- Focus → Focus timer (149) (focus-timer, push).  →  **Push navigation & back** (`push`)
- Turn off → toast, normal feed returns.  →  **Toast & banner** (`toast`)

**Motion on this screen:** Push navigation & back (`push`), Toast & banner (`toast`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Feed · the ends  (`feed-ends`)
Chapter 04 · Home · kind: state · motion tier: Standard

**Enter:** `state-swap` — in place: old content opacity → 0 (120 ms), new content 0 → 1 + y 6 → 0 (200 ms). Height animates with layout, SP.smooth
**Exit:** `state-swap` — same

**Interactions → motion**
- Find people → People to connect with (101) (explore-people, push).  →  **Push navigation & back** (`push`)
- Try again → retries loading.  →  **Skeleton → content (stagger)** (`skeleton`)
- Pull down → refresh.  →  **Pull to refresh + end-of-feed jump (Tether)** (`pull`)

**Motion on this screen:** Push navigation & back (`push`), Skeleton → content (stagger) (`skeleton`), Pull to refresh + end-of-feed jump (Tether) (`pull`)

**States:** Empty → icon loop (stops after 20 s); Error → Shake once + inline message (Still tier: no shake)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Feed order · Top or Newest  (`feed-order`)
Chapter 04 · Home · kind: sheet · motion tier: Standard

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Top → ranked for you.  →  **Press, toggle & chip** (`press`)
- Newest → strictly latest first.  →  **Press, toggle & chip** (`press`)
- Hide words / Show fewer anonymous posts → Settings (settings-home, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Press, toggle & chip (`press`), Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Home · account in review  (`home-pending`)
Chapter 04 · Home · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Tap a locked action → ‘Available after approval’ toast.  →  **Toast & banner** (`toast`)
- Banner → Pending review screen (su-pending, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Toast & banner (`toast`), Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.
