# Chapter 05 · Posts & Comments
**Tier:** Standard. Allowed: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.

**Signature:** Comments rise as a 2-detent sheet that follows the finger. New replies slide in from the keyboard edge and highlight for 1.2s.

## Chapter rules
- Comment sheet: detents 55% / 92%, spring Smooth, scrim 0 → 0.35.
- Reply posted: row inserts with height 0 → auto (240ms) + highlight tint fade 1200ms.
- Who-reacted list: stagger 30ms, max 8 rows.

## Screens (21)

### Delete post · confirm  (`post-delete-confirm`)
Chapter 05 · Posts & Comments · kind: sheet · motion tier: Standard

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Delete → toast ‘Moved to Recently deleted’, back to profile.  →  **Toast & banner** (`toast`)
- Cancel → back to the post menu.  →  **Bottom sheet (detents + drag)** (`sheet`)
- Archive is offered as the gentler choice.

**Motion on this screen:** Toast & banner (`toast`), Bottom sheet (detents + drag) (`sheet`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Recently deleted  (`post-recently-deleted`)
Chapter 05 · Posts & Comments · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Restore → toast, post returns to profile.  →  **Toast & banner** (`toast`)
- Delete now → permanent, with a final confirm.  →  **Modal / alert** (`modal`)
- After 30 days they are removed automatically.

**Motion on this screen:** Toast & banner (`toast`), Modal / alert (`modal`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Archived posts  (`post-archived`)
Chapter 05 · Posts & Comments · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Unarchive → post returns to its original place on your profile.  →  **Press, toggle & chip** (`press`)
- Tap a post → Post detail (post-detail, push).  →  **Push navigation & back** (`push`)
- Reached from Profile › menu › Archive.

**Motion on this screen:** Press, toggle & chip (`press`), Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Post · pinned, comments off and edited  (`post-states`)
Chapter 05 · Posts & Comments · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Pinned → shows on top of the profile grid with a pin.  →  **Press, toggle & chip** (`press`)
- Comments off → comment box replaced by a line.  →  **Press, toggle & chip** (`press`)
- Edited → tap shows ‘Edited 12 min ago’.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Report · add details  (`report-details`)
Chapter 05 · Posts & Comments · kind: route · motion tier: Still (safety)

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Send → Report done (report-done, push).  →  **Push navigation & back** (`push`)
- Self-harm → Get help now (get-help, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Push navigation & back (`push`)

**Tier rule:** Still (safety): opacity only, 180 ms. No movement, no bounce, no shake, no confetti.. Longest animation 180 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Post detail  (`post-detail`)
Chapter 05 · Posts & Comments · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Back chevron → Home (home-foryou, push-back).  →  **Push navigation & back** (`push`)
- Reactions count → Who reacted (reactions-list, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)
- Comment field → keyboard + reply.  →  **Press, toggle & chip** (`press`)
- Avatar / name → Profile (profile-other, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Push navigation & back (`push`), Bottom sheet (detents + drag) (`sheet`), Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Photo full screen  (`photo-fullscreen`)
Chapter 05 · Posts & Comments · kind: route · motion tier: Standard · always dark

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Double-tap → zoom. Swipe down → close.  →  **Push navigation & back** (`push`)
- Save → Photos (needs permission).
- Share → Share sheet (share-sheet, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)

**Motion on this screen:** Push navigation & back (`push`), Bottom sheet (detents + drag) (`sheet`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Comments sheet  (`comments-sheet`)
Chapter 05 · Posts & Comments · kind: sheet · motion tier: Standard

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Drag handle → expand.  →  **Bottom sheet (detents + drag)** (`sheet`)
- Swipe a comment left → Reply / Report.  →  **Swipe-to-act row** (`swipe-row`)
- Composer → keyboard.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Bottom sheet (detents + drag) (`sheet`), Swipe-to-act row (`swipe-row`), Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Comment composer · replying  (`comment-typing`)
Chapter 05 · Posts & Comments · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Send arrow enables once text exists.  →  **Press, toggle & chip** (`press`)
- Optimistic insert with silent retry.

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Comment thread  (`comment-thread`)
Chapter 05 · Posts & Comments · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Comment menu · someone else’s  (`comment-menu-other`)
Chapter 05 · Posts & Comments · kind: gesture · motion tier: Standard

**Enter:** `gesture-driven` — tracked 1:1 with the finger; release uses SP.smooth with velocity carry-over
**Exit:** `gesture-release` — reverse gesture

**Interactions → motion**
- Reply → composer with @name (comment-typing, push).  →  **Push navigation & back** (`push`)
- Copy → toast ‘Copied’.  →  **Toast & banner** (`toast`)
- Report → Report reasons (report-reasons, push).  →  **Push navigation & back** (`push`)
- Block → Block confirmation (48) (block-confirm, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)

**Motion on this screen:** Push navigation & back (`push`), Toast & banner (`toast`), Bottom sheet (detents + drag) (`sheet`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Comment menu · your own  (`comment-menu-own`)
Chapter 05 · Posts & Comments · kind: gesture · motion tier: Standard

**Enter:** `gesture-driven` — tracked 1:1 with the finger; release uses SP.smooth with velocity carry-over
**Exit:** `gesture-release` — reverse gesture

**Interactions → motion**
- Edit → composer with the text loaded, ‘Edited’ label after (comment-typing, push).  →  **Push navigation & back** (`push`)
- Delete → ‘Delete comment?’ alert (post-delete-comment, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)

**Motion on this screen:** Push navigation & back (`push`), Bottom sheet (detents + drag) (`sheet`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Delete comment · confirm  (`post-delete-comment`)
Chapter 05 · Posts & Comments · kind: sheet · motion tier: Standard

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Delete → toast ‘Comment deleted’.  →  **Toast & banner** (`toast`)
- Cancel → back.  →  **Bottom sheet (detents + drag)** (`sheet`)

**Motion on this screen:** Toast & banner (`toast`), Bottom sheet (detents + drag) (`sheet`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Comments · none yet and could not load  (`comments-empty`)
Chapter 05 · Posts & Comments · kind: state · motion tier: Standard

**Enter:** `state-swap` — in place: old content opacity → 0 (120 ms), new content 0 → 1 + y 6 → 0 (200 ms). Height animates with layout, SP.smooth
**Exit:** `state-swap` — same

**Interactions → motion**
- Say something nice → keyboard opens.  →  **Press, toggle & chip** (`press`)
- Try again → reloads comments.  →  **Skeleton → content (stagger)** (`skeleton`)

**Motion on this screen:** Press, toggle & chip (`press`), Skeleton → content (stagger) (`skeleton`)

**States:** Empty → icon loop (stops after 20 s); Error → Shake once + inline message (Still tier: no shake)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Post held for review  (`post-held`)
Chapter 05 · Posts & Comments · kind: trigger · motion tier: Standard

**Enter:** `system-takeover` — opacity 0 → 1 · 240 ms. No slide, no illustration loops
**Exit:** `fade-out` — opacity → 0 · 180 ms

**Interactions → motion**
- Edit post → composer (post-edit, push).  →  **Push navigation & back** (`push`)
- Why? → Community guidelines (legal-guidelines, push).  →  **Push navigation & back** (`push`)
- Cleared → push ‘Your post is live’.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Push navigation & back (`push`), Press, toggle & chip (`press`)

**States:** Error → Shake once + inline message (Still tier: no shake)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Post removed · reason, strike and appeal  (`post-removed`)
Chapter 05 · Posts & Comments · kind: route · motion tier: Still (safety)

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Appeal → Appeal (appeal-write, push).  →  **Push navigation & back** (`push`)
- Read guidelines → Community guidelines (legal-guidelines, push).  →  **Push navigation & back** (`push`)
- Strikes → My strikes (my-strikes, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Push navigation & back (`push`)

**Tier rule:** Still (safety): opacity only, 180 ms. No movement, no bounce, no shake, no confetti.. Longest animation 180 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Composer · @mentions and #topics  (`compose-suggest`)
Chapter 05 · Posts & Comments · kind: state · motion tier: Standard

**Enter:** `state-swap` — in place: old content opacity → 0 (120 ms), new content 0 → 1 + y 6 → 0 (200 ms). Height animates with layout, SP.smooth
**Exit:** `state-swap` — same

**Interactions → motion**
- Tap a person → inserts @handle in green.  →  **Press, toggle & chip** (`press`)
- Tap a topic → inserts #topic.  →  **Press, toggle & chip** (`press`)
- Close with Esc / tapping outside.

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Links · preview inside a post  (`link-preview`)
Chapter 05 · Posts & Comments · kind: state · motion tier: Standard

**Enter:** `state-swap` — in place: old content opacity → 0 (120 ms), new content 0 → 1 + y 6 → 0 (200 ms). Height animates with layout, SP.smooth
**Exit:** `state-swap` — same

**Interactions → motion**
- Tap the card → ‘You’re leaving GSU Connect’ sheet (leaving-app, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)
- Open → browser. Cancel → stays.  →  **Press, toggle & chip** (`press`)
- Reported links show a red warning.

**Motion on this screen:** Bottom sheet (detents + drag) (`sheet`), Press, toggle & chip (`press`), State swap (`state-swap`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Links · leaving GSU Connect  (`leaving-app`)
Chapter 05 · Posts & Comments · kind: sheet · motion tier: Standard

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Open link → in-app browser / system browser.
- Cancel → closes.  →  **Bottom sheet (detents + drag)** (`sheet`)

**Motion on this screen:** Bottom sheet (detents + drag) (`sheet`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Who reacted  (`reactions-list`)
Chapter 05 · Posts & Comments · kind: sheet · motion tier: Standard

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Edit post  (`post-edit`)
Chapter 05 · Posts & Comments · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.
