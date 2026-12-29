# Chapter 10 · Clash, Daily Drop, Streaks & Wrapped
**Tier:** Expressive. Allowed: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.

**Signature:** The only chapter with a full celebration budget: Ember streaks, confetti, Clash tug-of-war, badge sheen, Wrapped stories.

## Chapter rules
- Streak count: Ticker + Ember burst at milestones (7, 30, 100).
- Clash bar: tug-of-war springs on each vote, leader colour on the left edge.
- Wrapped: Story pattern, slide 5s each, bold type rises 24px with 60ms stagger.
- Celebration budget: maximum 1 confetti per session per milestone.

## Screens (37)

### Sticker packs · mine and discover  (`sticker-packs`)
Chapter 10 · Clash, Daily Drop, Streaks & Wrapped · kind: route · motion tier: Expressive

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Pack → Pack page (sticker-pack-detail, push).  →  **Push navigation & back** (`push`)
- Add / Added toggles the pack in your tray.  →  **Press, toggle & chip** (`press`)
- Plus packs open the GSU Connect Plus sheet if you are not subscribed.
- Reorder with the drag handle in Mine.  →  **Drag to arrange** (`reorder`)

**Motion on this screen:** Push navigation & back (`push`), Press, toggle & chip (`press`), Drag to arrange (`reorder`)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Sticker pack · preview  (`sticker-pack-detail`)
Chapter 10 · Clash, Daily Drop, Streaks & Wrapped · kind: route · motion tier: Expressive

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Tap a sticker → plays its animation.  →  **Press, toggle & chip** (`press`)
- Add to my stickers → added to the tray.  →  **Press, toggle & chip** (`press`)
- Creator name → their profile (profile-other, push).  →  **Push navigation & back** (`push`)
- Report pack → Report reasons (report-reasons, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Press, toggle & chip (`press`), Push navigation & back (`push`)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Campus Clash · hub  (`clash-hub`)
Chapter 10 · Clash, Daily Drop, Streaks & Wrapped · kind: route · motion tier: Expressive

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Vote for your team → +10 points, haptic.  →  **Clash tug-of-war bar** (`clash`)
- Leaderboard → Rankings (clash-leaderboard, push).  →  **Push navigation & back** (`push`)
- Join a challenge → Photo contest / Trivia (contest-entry, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Clash tug-of-war bar (`clash`), Push navigation & back (`push`)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Clash · after you vote  (`clash-voted`)
Chapter 10 · Clash, Daily Drop, Streaks & Wrapped · kind: route · motion tier: Expressive

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Past weeks → list.  →  **Press, toggle & chip** (`press`)
- Share → Share pictures (share-pictures, push).  →  **Push navigation & back** (`push`)
- Hot take → Hot-take poll (clash-hot-take, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Press, toggle & chip (`press`), Push navigation & back (`push`)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Clash · the hot-take poll  (`clash-hot-take`)
Chapter 10 · Clash, Daily Drop, Streaks & Wrapped · kind: route · motion tier: Expressive

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Vote → locks and shows results.  →  **Poll fill & count** (`poll`)
- Share → picture card.  →  **Press, toggle & chip** (`press`)
- Comment → opens discussion.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Poll fill & count (`poll`), Press, toggle & chip (`press`)

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Photo contest · enter, one entry, vote and winner  (`contest-entry`)
Chapter 10 · Clash, Daily Drop, Streaks & Wrapped · kind: route · motion tier: Expressive

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Enter → gallery picker (create-gallery, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)
- Entry → full view with vote button.  →  **Press, toggle & chip** (`press`)
- Winner → badge on profile.  →  **Badge sheen & sparkle** (`badge`)

**Motion on this screen:** Bottom sheet (detents + drag) (`sheet`), Press, toggle & chip (`press`), Badge sheen & sparkle (`badge`)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Daily Drop · played, missed and time ran out  (`drop-states`)
Chapter 10 · Clash, Daily Drop, Streaks & Wrapped · kind: state · motion tier: Expressive

**Enter:** `state-swap` — in place: old content opacity → 0 (120 ms), new content 0 → 1 + y 6 → 0 (200 ms). Height animates with layout, SP.smooth
**Exit:** `state-swap` — same

**Interactions → motion**
- See friends → Friends’ results (friends-drop, push).  →  **Push navigation & back** (`push`)
- Share → Share pictures (share-pictures, push).  →  **Push navigation & back** (`push`)
- Missed day uses a streak shield if you have one.

**Motion on this screen:** Push navigation & back (`push`)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Daily Drop · puzzle and hot-take types  (`drop-types`)
Chapter 10 · Clash, Daily Drop, Streaks & Wrapped · kind: state · motion tier: Expressive

**Enter:** `state-swap` — in place: old content opacity → 0 (120 ms), new content 0 → 1 + y 6 → 0 (200 ms). Height animates with layout, SP.smooth
**Exit:** `state-swap` — same

**Interactions → motion**
- Puzzle → 5 tries on a letter grid.  →  **Press, toggle & chip** (`press`)
- Hot take → Agree / Disagree.  →  **Press, toggle & chip** (`press`)
- Type rotates by day.

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Friends’ Drop results · ranked  (`friends-drop`)
Chapter 10 · Clash, Daily Drop, Streaks & Wrapped · kind: route · motion tier: Expressive

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Row → profile.  →  **Press, toggle & chip** (`press`)
- Challenge → sends the Drop to a friend.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Spotlight · nominate and past winners  (`spotlight-nominate`)
Chapter 10 · Clash, Daily Drop, Streaks & Wrapped · kind: route · motion tier: Expressive

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Send → ‘Nomination sent’.  →  **Toast & banner** (`toast`)
- ‘You were nominated’ → opens Spotlight.  →  **Press, toggle & chip** (`press`)
- Winners → profile.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Toast & banner (`toast`), Press, toggle & chip (`press`)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Streak · lost, and using a shield  (`streak-lost`)
Chapter 10 · Clash, Daily Drop, Streaks & Wrapped · kind: route · motion tier: Expressive

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Use shield → confirm → streak saved.  →  **Modal / alert** (`modal`)
- Start again → resets to 1.  →  **Press, toggle & chip** (`press`)
- Longest streak stays on profile.

**Motion on this screen:** Modal / alert (`modal`), Press, toggle & chip (`press`)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Streak · 7 and 100 days, and chat streaks  (`streak-milestones`)
Chapter 10 · Clash, Daily Drop, Streaks & Wrapped · kind: route · motion tier: Expressive

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Share → picture card.  →  **Press, toggle & chip** (`press`)
- Chat streak → shows next to the name in the inbox.  →  **Ember streak flame** (`ember`)

**Motion on this screen:** Press, toggle & chip (`press`), Ember streak flame (`ember`)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Points · how I earned them  (`points-page`)
Chapter 10 · Clash, Daily Drop, Streaks & Wrapped · kind: route · motion tier: Expressive

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Rows → the feature that earned them.  →  **Press, toggle & chip** (`press`)
- Levels unlock themes and badges.

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Badge page and ‘new badge’  (`badge-page`)
Chapter 10 · Clash, Daily Drop, Streaks & Wrapped · kind: route · motion tier: Expressive

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Pick 3 → on profile.  →  **Press, toggle & chip** (`press`)
- Share → picture.  →  **Press, toggle & chip** (`press`)
- New badge → celebration with confetti.  →  **Confetti (budgeted)** (`confetti`)

**Motion on this screen:** Press, toggle & chip (`press`), Confetti (budgeted) (`confetti`)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Share pictures · how they look outside the app  (`share-pictures`)
Chapter 10 · Clash, Daily Drop, Streaks & Wrapped · kind: route · motion tier: Expressive

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Share → WhatsApp / Status / Instagram / Save.
- Hide my name → toggle.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Clash · leaderboard  (`clash-leaderboard`)
Chapter 10 · Clash, Daily Drop, Streaks & Wrapped · kind: route · motion tier: Expressive

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Clash · photo contest  (`clash-photo`)
Chapter 10 · Clash, Daily Drop, Streaks & Wrapped · kind: route · motion tier: Expressive

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Daily Drop · countdown  (`drop-intro`)
Chapter 10 · Clash, Daily Drop, Streaks & Wrapped · kind: route · motion tier: Expressive

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Play → Daily Drop question (drop-play, viewer-morph).  →  **Viewer morph** (`viewer-morph`)
- Set reminder → local notification at 6:55 PM.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Viewer morph (`viewer-morph`), Press, toggle & chip (`press`)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Daily Drop · question  (`drop-play`)
Chapter 10 · Clash, Daily Drop, Streaks & Wrapped · kind: route · motion tier: Expressive

**Enter:** `viewer-morph` — source ring/thumbnail → full screen (shared element) · 360 ms EASE.ios · black bg 0 → 1 in 240 ms
**Exit:** `viewer-collapse` — drag-down 120 px scales 1 → 0.9, radius 0 → 28, returns to source · 300 ms

**Interactions → motion**
- Tap an answer → instant right/wrong state + haptic.  →  **Press, toggle & chip** (`press`)
- Timer bar depletes; auto-advance on 0.  →  **Progress ring + count** (`progress-ring`)

**Motion on this screen:** Press, toggle & chip (`press`), Progress ring + count (`progress-ring`)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Daily Drop · result card  (`drop-result`)
Chapter 10 · Clash, Daily Drop, Streaks & Wrapped · kind: route · motion tier: Expressive

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Share → Share sheet with the image (share-sheet, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)
- See friends’ results → ranked list.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Bottom sheet (detents + drag) (`sheet`), Press, toggle & chip (`press`)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Spotlight · student of the week  (`spotlight`)
Chapter 10 · Clash, Daily Drop, Streaks & Wrapped · kind: route · motion tier: Expressive

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Nominate someone → nomination sheet.  →  **Bottom sheet (detents + drag)** (`sheet`)
- Connect inline.  →  **Connect tether** (`follow-tether`)

**Motion on this screen:** Bottom sheet (detents + drag) (`sheet`), Connect tether (`follow-tether`)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Streak · detail  (`streak-detail`)
Chapter 10 · Clash, Daily Drop, Streaks & Wrapped · kind: route · motion tier: Expressive

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Use shield → confirm sheet.  →  **Bottom sheet (detents + drag)** (`sheet`)
- Share streak → card.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Bottom sheet (detents + drag) (`sheet`), Press, toggle & chip (`press`)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Streak milestone · 30 days  (`streak-milestone`)
Chapter 10 · Clash, Daily Drop, Streaks & Wrapped · kind: route · motion tier: Expressive · always dark

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Share card → Share sheet (share-sheet, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)

**Motion on this screen:** Bottom sheet (detents + drag) (`sheet`)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### GSU Wrapped · intro  (`wrapped-1`)
Chapter 10 · Clash, Daily Drop, Streaks & Wrapped · kind: route · motion tier: Expressive · always dark

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Tap right → next card. Hold to pause.  →  **Story viewer (progress, hold, dismiss)** (`story`)

**Motion on this screen:** Story viewer (progress, hold, dismiss) (`story`)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### GSU Wrapped · top friend  (`wrapped-2`)
Chapter 10 · Clash, Daily Drop, Streaks & Wrapped · kind: route · motion tier: Expressive · always dark

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Wrapped · your places and times  (`wrapped-3`)
Chapter 10 · Clash, Daily Drop, Streaks & Wrapped · kind: route · motion tier: Expressive

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Tap right half → next card; left half → previous.  →  **Press, toggle & chip** (`press`)
- Hold to pause the progress bar.  →  **Story viewer (progress, hold, dismiss)** (`story`)
- Close → Profile (profile-me, push-back).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Press, toggle & chip (`press`), Story viewer (progress, hold, dismiss) (`story`), Push navigation & back (`push`)

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Wrapped · your circle  (`wrapped-4`)
Chapter 10 · Clash, Daily Drop, Streaks & Wrapped · kind: route · motion tier: Expressive

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Tap a face → their profile.  →  **Press, toggle & chip** (`press`)
- Right half → next card.  →  **Press, toggle & chip** (`press`)
- Hide this card → skipped in the share image.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Wrapped · your summary card  (`wrapped-5`)
Chapter 10 · Clash, Daily Drop, Streaks & Wrapped · kind: route · motion tier: Expressive

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Share → Share sheet with the image (share-sheet, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)
- Save image → Photos.
- Replay → card 1.  →  **Press, toggle & chip** (`press`)
- Close → Profile (profile-me, push-back).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Bottom sheet (detents + drag) (`sheet`), Press, toggle & chip (`press`), Push navigation & back (`push`)

**States:** Empty → icon loop (stops after 20 s)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Wrapped · not ready yet  (`wrapped-not-ready`)
Chapter 10 · Clash, Daily Drop, Streaks & Wrapped · kind: trigger · motion tier: Expressive

**Enter:** `system-takeover` — opacity 0 → 1 · 240 ms. No slide, no illustration loops
**Exit:** `fade-out` — opacity → 0 · 180 ms

**Interactions → motion**
- Remind me → notification on the day it is ready.  →  **Press, toggle & chip** (`press`)
- Back → Profile (profile-me, fade-out).  →  **System takeover** (`system-takeover`)
- Counts down from the semester end date set by the school.  →  **Count ticker** (`ticker`)

**Motion on this screen:** Press, toggle & chip (`press`), System takeover (`system-takeover`), Count ticker (`ticker`)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Live room (audio)  (`live-room`)
Chapter 10 · Clash, Daily Drop, Streaks & Wrapped · kind: route · motion tier: Expressive · always dark

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Raise hand → host approves.  →  **Press, toggle & chip** (`press`)
- Leave quietly → bottom pill.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Live rooms · list  (`live-list`)
Chapter 10 · Clash, Daily Drop, Streaks & Wrapped · kind: route · motion tier: Expressive

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Room → Live room (as a listener) (live-room, push).  →  **Push navigation & back** (`push`)
- Remind me → reminder 10 min before.  →  **Press, toggle & chip** (`press`)
- Start a room → Start a live room (live-start, push).  →  **Push navigation & back** (`push`)
- Rooms by offices carry the gold seal.

**Motion on this screen:** Push navigation & back (`push`), Press, toggle & chip (`press`)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Live rooms · start one  (`live-start`)
Chapter 10 · Clash, Daily Drop, Streaks & Wrapped · kind: route · motion tier: Expressive

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Go live → Host view (live-host, push).  →  **Push navigation & back** (`push`)
- Who can listen: Everyone · Connections · My department.
- Allow hand-raise: listeners can ask to speak.
- Close → asks ‘Discard this room?’.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Push navigation & back (`push`), Press, toggle & chip (`press`)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Live rooms · host tools  (`live-host`)
Chapter 10 · Clash, Daily Drop, Streaks & Wrapped · kind: route · motion tier: Expressive · always dark

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Allow → listener becomes a speaker.  →  **Press, toggle & chip** (`press`)
- Decline → hand lowered quietly.  →  **Press, toggle & chip** (`press`)
- Mic → mute or unmute yourself.  →  **Press, toggle & chip** (`press`)
- Three dots → Room menu (live-menu, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)
- End room → ends for everyone, then Room ended.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`), Bottom sheet (detents + drag) (`sheet`)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Live rooms · you are allowed to speak  (`live-speak-allowed`)
Chapter 10 · Clash, Daily Drop, Streaks & Wrapped · kind: route · motion tier: Expressive · always dark

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Banner appears for 4 seconds with a light haptic.  →  **Toast & banner** (`toast`)
- Mic → mute / unmute.  →  **Press, toggle & chip** (`press`)
- Back to listening → returns to the listener view.  →  **Push navigation & back** (`push`)
- Leave quietly → small bar.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Toast & banner (`toast`), Press, toggle & chip (`press`), Push navigation & back (`push`)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Live rooms · room ended  (`live-ended`)
Chapter 10 · Clash, Daily Drop, Streaks & Wrapped · kind: route · motion tier: Expressive

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Done → Live rooms (live-list, push).  →  **Push navigation & back** (`push`)
- Follow this host → Connect.  →  **Connect tether** (`follow-tether`)
- Rooms are not recorded; there is nothing to replay.

**Motion on this screen:** Push navigation & back (`push`), Connect tether (`follow-tether`)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Live rooms · small bar after ‘Leave quietly’  (`live-minibar`)
Chapter 10 · Clash, Daily Drop, Streaks & Wrapped · kind: route · motion tier: Expressive

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Bar → Live room (live-room, push).  →  **Push navigation & back** (`push`)
- Mute icon → mute the room audio.  →  **Press, toggle & chip** (`press`)
- Cross → leaves and hides the bar.  →  **Press, toggle & chip** (`press`)
- The bar disappears when the room ends.

**Motion on this screen:** Push navigation & back (`push`), Press, toggle & chip (`press`)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Live rooms · three-dot menu  (`live-menu`)
Chapter 10 · Clash, Daily Drop, Streaks & Wrapped · kind: sheet · motion tier: Expressive

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Share room → Share sheet (share-sheet, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)
- Captions → toggles live captions.  →  **Press, toggle & chip** (`press`)
- Report room → Report reasons (report-reasons, push).  →  **Push navigation & back** (`push`)
- Room rules → host’s rules.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Bottom sheet (detents + drag) (`sheet`), Press, toggle & chip (`press`), Push navigation & back (`push`)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.
