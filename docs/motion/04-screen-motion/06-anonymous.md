# Chapter 06 · Anonymous
**Tier:** Soft (Anonymous). Allowed: blur-in Veil, slow fades 320–480 ms, smooth spring only. No bounce, no particles on cards.. Longest animation 480 ms.

**Signature:** Anonymous is quieter and slower: Veil blur-ins, no bounce, no particles on the cards. Identity never animates in. Reactions are emoji only.

## Chapter rules
- Veil: avatar slot shows a mask that dissolves in; never animate a real face/name in this chapter.
- Gist posted: card drops into feed with a soft 8px rise, no confetti (privacy, not party).
- Sensitive-content cover: blur(24px) → tap to reveal 280ms.

## Screens (24)

### Anonymous · feed  (`pulse-feed`)
Chapter 06 · Anonymous · kind: route · motion tier: Soft (Anonymous)

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Chips filter by department.  →  **Press, toggle & chip** (`press`)
- Hot / New / Near you segment.  →  **Tab pill morph + bottom bar** (`tabs`)
- ‘Say something’ → Anonymous composer (pulse-compose, push).  →  **Push navigation & back** (`push`)
- Info icon → Anonymity explainer (pulse-explainer, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)

**Motion on this screen:** Press, toggle & chip (`press`), Tab pill morph + bottom bar (`tabs`), Push navigation & back (`push`), Bottom sheet (detents + drag) (`sheet`)

**Tier rule:** Soft (Anonymous): blur-in Veil, slow fades 320–480 ms, smooth spring only. No bounce, no particles on cards.. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Anonymous · post detail  (`pulse-detail`)
Chapter 06 · Anonymous · kind: route · motion tier: Soft (Anonymous)

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Comment as ‘Anon #3’ — a per-thread alias.
- ⋯ → Report (report-reasons, push). Management cannot see authors.  →  **Push navigation & back** (`push`)

**Motion on this screen:** Push navigation & back (`push`)

**Tier rule:** Soft (Anonymous): blur-in Veil, slow fades 320–480 ms, smooth spring only. No bounce, no particles on cards.. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Anonymous · compose  (`pulse-compose`)
Chapter 06 · Anonymous · kind: route · motion tier: Soft (Anonymous)

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Post enabled with text. Auto-filter runs before publish.
- Add poll / voice / photo from toolbar.  →  **Press, toggle & chip** (`press`)
- Under-18 accounts see a disabled state.

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Soft (Anonymous): blur-in Veil, slow fades 320–480 ms, smooth spring only. No bounce, no particles on cards.. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Anonymous · my posts  (`gists-mine`)
Chapter 06 · Anonymous · kind: route · motion tier: Soft (Anonymous)

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Open → Anonymous post detail (66) (pulse-detail, push).  →  **Push navigation & back** (`push`)
- ⋯ → Your own menu (delete) (gist-menu-own, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)
- Posts disappear 7 days after they were posted.

**Motion on this screen:** Push navigation & back (`push`), Bottom sheet (detents + drag) (`sheet`)

**Tier rule:** Soft (Anonymous): blur-in Veil, slow fades 320–480 ms, smooth spring only. No bounce, no particles on cards.. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Anonymous post · menu on someone else’s  (`gist-menu-other`)
Chapter 06 · Anonymous · kind: sheet · motion tier: Soft (Anonymous)

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Report → Report reasons (report-reasons, push).  →  **Push navigation & back** (`push`)
- Hide → folds into ‘Hidden’ line with Undo.  →  **Press, toggle & chip** (`press`)
- Show fewer anonymous posts → Settings › Anonymous posts in my feed (212).

**Motion on this screen:** Push navigation & back (`push`), Press, toggle & chip (`press`)

**Tier rule:** Soft (Anonymous): blur-in Veil, slow fades 320–480 ms, smooth spring only. No bounce, no particles on cards.. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Anonymous post · menu on your own  (`gist-menu-own`)
Chapter 06 · Anonymous · kind: sheet · motion tier: Soft (Anonymous)

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Delete → confirm (gist-delete-confirm, sheet) → ‘Post deleted’, gone for everyone.  →  **Bottom sheet (detents + drag)** (`sheet`)

**Motion on this screen:** Bottom sheet (detents + drag) (`sheet`)

**Tier rule:** Soft (Anonymous): blur-in Veil, slow fades 320–480 ms, smooth spring only. No bounce, no particles on cards.. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Anonymous post · delete confirm  (`gist-delete-confirm`)
Chapter 06 · Anonymous · kind: sheet · motion tier: Soft (Anonymous) · always dark

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Delete → toast ‘Deleted’, back to My anonymous posts.  →  **Toast & banner** (`toast`)
- Cancel → stays.  →  **Bottom sheet (detents + drag)** (`sheet`)

**Motion on this screen:** Toast & banner (`toast`), Bottom sheet (detents + drag) (`sheet`)

**Tier rule:** Soft (Anonymous): blur-in Veil, slow fades 320–480 ms, smooth spring only. No bounce, no particles on cards.. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Anonymous · add a photo, poll, voice note or topic  (`gist-attach`)
Chapter 06 · Anonymous · kind: route · motion tier: Soft (Anonymous) · always dark

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Photo → library (faces auto-blurred option).  →  **Press, toggle & chip** (`press`)
- Poll → options editor.  →  **Bottom sheet (detents + drag)** (`sheet`)
- Voice → record with mask on (can’t be turned off).  →  **Voice note & audio** (`voice`)
- # topic → topic list.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`), Bottom sheet (detents + drag) (`sheet`), Voice note & audio (`voice`)

**Tier rule:** Soft (Anonymous): blur-in Veil, slow fades 320–480 ms, smooth spring only. No bounce, no particles on cards.. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Anonymous · photo post and poll post in the feed  (`gist-media-feed`)
Chapter 06 · Anonymous · kind: variant · motion tier: Soft (Anonymous)

**Enter:** `in-place` — no navigation. A component variant: change with 200 ms cross-fade or layout spring
**Exit:** `in-place` — none

**Interactions → motion**
- Photo → full screen with ‘Anonymous’ watermark (photo-fullscreen, push).  →  **Push navigation & back** (`push`)
- Poll option → votes anonymously, results appear after.  →  **Poll fill & count** (`poll`)
- Reactions are emoji only, never names.

**Motion on this screen:** Push navigation & back (`push`), Poll fill & count (`poll`)

**Tier rule:** Soft (Anonymous): blur-in Veil, slow fades 320–480 ms, smooth spring only. No bounce, no particles on cards.. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Anonymous · reactions  (`gist-react`)
Chapter 06 · Anonymous · kind: gesture · motion tier: Soft (Anonymous) · always dark

**Enter:** `gesture-driven` — tracked 1:1 with the finger; release uses SP.smooth with velocity carry-over
**Exit:** `gesture-release` — reverse gesture

**Interactions → motion**
- Tap 🔥 / 😂 / 💀 → your pick fills, count +1.  →  **Count ticker** (`ticker`)
- Long-press → all reactions.  →  **Reaction tray + landing** (`reactions`)
- No reactions yet → ‘Be the first’ chip.  →  **Reaction tray + landing** (`reactions`)

**Motion on this screen:** Count ticker (`ticker`), Reaction tray + landing (`reactions`)

**Tier rule:** Soft (Anonymous): blur-in Veil, slow fades 320–480 ms, smooth spring only. No bounce, no particles on cards.. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Anonymous · locked for under 18  (`gist-under18`)
Chapter 06 · Anonymous · kind: state · motion tier: Soft (Anonymous) · always dark

**Enter:** `state-swap` — in place: old content opacity → 0 (120 ms), new content 0 → 1 + y 6 → 0 (200 ms). Height animates with layout, SP.smooth
**Exit:** `state-swap` — same

**Interactions → motion**
- Post normally → Create menu (85) (create-menu, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)
- Learn why → Community guidelines (legal-guidelines, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Bottom sheet (detents + drag) (`sheet`), Push navigation & back (`push`)

**Tier rule:** Soft (Anonymous): blur-in Veil, slow fades 320–480 ms, smooth spring only. No bounce, no particles on cards.. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Anonymous · lecturer, staff and management view  (`anon-staff-view`)
Chapter 06 · Anonymous · kind: variant · motion tier: Soft (Anonymous)

**Enter:** `in-place` — no navigation. A component variant: change with 200 ms cross-fade or layout spring
**Exit:** `in-place` — none

**Interactions → motion**
- Lecturer/staff: read-only, banner explains.
- Management: totals + topics only (Campus insights 263).

**Motion on this screen:** —

**Tier rule:** Soft (Anonymous): blur-in Veil, slow fades 320–480 ms, smooth spring only. No bounce, no particles on cards.. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Anonymous · stopped by the filter  (`gist-blocked`)
Chapter 06 · Anonymous · kind: trigger · motion tier: Still (safety) · always dark

**Enter:** `system-takeover` — opacity 0 → 1 · 240 ms. No slide, no illustration loops
**Exit:** `fade-out` — opacity → 0 · 180 ms

**Interactions → motion**
- Edit text → composer with the flagged part underlined (pulse-compose, push).  →  **Push navigation & back** (`push`)
- Why? → Community guidelines (legal-guidelines, push).  →  **Push navigation & back** (`push`)
- Appeal → sends the draft to a human.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Push navigation & back (`push`), Press, toggle & chip (`press`)

**States:** Empty → icon loop (stops after 20 s)

**Tier rule:** Still (safety): opacity only, 180 ms. No movement, no bounce, no shake, no confetti.. Longest animation 180 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Anonymous · post sent  (`gist-sent`)
Chapter 06 · Anonymous · kind: route · motion tier: Soft (Anonymous) · always dark

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- View my post → My anonymous posts (gists-mine, push).  →  **Push navigation & back** (`push`)
- How anonymity works → Explainer (68) (pulse-explainer, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)

**Motion on this screen:** Push navigation & back (`push`), Bottom sheet (detents + drag) (`sheet`)

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Soft (Anonymous): blur-in Veil, slow fades 320–480 ms, smooth spring only. No bounce, no particles on cards.. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Anonymous · comments switched off (launch setting)  (`anon-comments-off`)
Chapter 06 · Anonymous · kind: state · motion tier: Soft (Anonymous) · always dark

**Enter:** `state-swap` — in place: old content opacity → 0 (120 ms), new content 0 → 1 + y 6 → 0 (200 ms). Height animates with layout, SP.smooth
**Exit:** `state-swap` — same

**Interactions → motion**
- Admin › Feature flags (249) turns comments on later.
- Comment icon is removed from the card while off.

**Motion on this screen:** —

**Tier rule:** Soft (Anonymous): blur-in Veil, slow fades 320–480 ms, smooth spring only. No bounce, no particles on cards.. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Anonymous comment · menu (when comments are on)  (`anon-comment-menu`)
Chapter 06 · Anonymous · kind: sheet · motion tier: Soft (Anonymous) · always dark

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Reply → composer (anonymous).  →  **Press, toggle & chip** (`press`)
- Report → Report reasons (report-reasons, push).  →  **Push navigation & back** (`push`)
- Delete (own only) → confirm.  →  **Modal / alert** (`modal`)

**Motion on this screen:** Press, toggle & chip (`press`), Push navigation & back (`push`), Modal / alert (`modal`)

**Tier rule:** Soft (Anonymous): blur-in Veil, slow fades 320–480 ms, smooth spring only. No bounce, no particles on cards.. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Anonymous · Near you  (`anon-near-you`)
Chapter 06 · Anonymous · kind: route · motion tier: Soft (Anonymous) · always dark

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Allow → phone prompt, then the nearby feed.  →  **Press, toggle & chip** (`press`)
- Not now / refused → ‘Near you needs location’ with Open Settings and ‘Use my department’.  →  **Error shake & offline banner** (`shake`)

**Motion on this screen:** Press, toggle & chip (`press`), Error shake & offline banner (`shake`)

**Tier rule:** Soft (Anonymous): blur-in Veil, slow fades 320–480 ms, smooth spring only. No bounce, no particles on cards.. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Anonymous · empty, loading and could not load  (`anon-states`)
Chapter 06 · Anonymous · kind: state · motion tier: Soft (Anonymous) · always dark

**Enter:** `state-swap` — in place: old content opacity → 0 (120 ms), new content 0 → 1 + y 6 → 0 (200 ms). Height animates with layout, SP.smooth
**Exit:** `state-swap` — same

**Interactions → motion**
- Post something → composer (pulse-compose, push).  →  **Push navigation & back** (`push`)
- Try again → reload.  →  **Skeleton → content (stagger)** (`skeleton`)
- See all campus → clears the department filter.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Push navigation & back (`push`), Skeleton → content (stagger) (`skeleton`), Press, toggle & chip (`press`)

**States:** Loading → Skeleton → content stagger (wait 150 ms before showing it); Empty → icon loop (stops after 20 s)

**Tier rule:** Soft (Anonymous): blur-in Veil, slow fades 320–480 ms, smooth spring only. No bounce, no particles on cards.. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Anonymous switched off  (`anon-off`)
Chapter 06 · Anonymous · kind: route · motion tier: Soft (Anonymous) · always dark

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Okay → Home (home-foryou, push-back).  →  **Push navigation & back** (`push`)
- Tab stays visible so people aren’t confused.

**Motion on this screen:** Push navigation & back (`push`)

**States:** Empty → icon loop (stops after 20 s)

**Tier rule:** Soft (Anonymous): blur-in Veil, slow fades 320–480 ms, smooth spring only. No bounce, no particles on cards.. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Anonymous · search  (`anon-search`)
Chapter 06 · Anonymous · kind: route · motion tier: Soft (Anonymous) · always dark

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Result → Anonymous post detail (pulse-detail, push).  →  **Push navigation & back** (`push`)
- Topic chips narrow results.  →  **Press, toggle & chip** (`press`)
- No results → ‘Nothing matches’.  →  **Empty-state icon loop** (`empty`)

**Motion on this screen:** Push navigation & back (`push`), Press, toggle & chip (`press`), Empty-state icon loop (`empty`)

**Tier rule:** Soft (Anonymous): blur-in Veil, slow fades 320–480 ms, smooth spring only. No bounce, no particles on cards.. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### How anonymity works  (`pulse-explainer`)
Chapter 06 · Anonymous · kind: sheet · motion tier: Soft (Anonymous)

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Learn more → full safety page.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Soft (Anonymous): blur-in Veil, slow fades 320–480 ms, smooth spring only. No bounce, no particles on cards.. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Anonymous · trending topics  (`pulse-trending`)
Chapter 06 · Anonymous · kind: route · motion tier: Soft (Anonymous)

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Tap a topic → filtered Anonymous feed (pulse-feed, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Push navigation & back (`push`)

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Soft (Anonymous): blur-in Veil, slow fades 320–480 ms, smooth spring only. No bounce, no particles on cards.. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Anonymous · sensitive content hidden  (`pulse-hidden`)
Chapter 06 · Anonymous · kind: state · motion tier: Soft (Anonymous)

**Enter:** `state-swap` — in place: old content opacity → 0 (120 ms), new content 0 → 1 + y 6 → 0 (200 ms). Height animates with layout, SP.smooth
**Exit:** `state-swap` — same

**Interactions → motion**
- Show anyway reveals locally. Report → reasons.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Soft (Anonymous): blur-in Veil, slow fades 320–480 ms, smooth spring only. No bounce, no particles on cards.. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Anonymous · voice gist  (`pulse-voice`)
Chapter 06 · Anonymous · kind: variant · motion tier: Soft (Anonymous)

**Enter:** `in-place` — no navigation. A component variant: change with 200 ms cross-fade or layout spring
**Exit:** `in-place` — none

**Interactions → motion**
- Play/pause toggles. Speed 1× / 1.5× / 2×.  →  **Voice note & audio** (`voice`)

**Motion on this screen:** Voice note & audio (`voice`)

**Tier rule:** Soft (Anonymous): blur-in Veil, slow fades 320–480 ms, smooth spring only. No bounce, no particles on cards.. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.
