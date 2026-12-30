# Chapter 15 · Profile & Identity
**Tier:** Standard. Allowed: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.

**Signature:** The identity card flips on drag, rings and badges idle softly, theme changes reveal in a circle from the tap point.

## Chapter rules
- Identity card: drag horizontally = 3D flip (Pass flip), tilt follows pointer ±8°.
- Badge shelf: new badge sheen sweeps once on first view.
- Theme choose: circular reveal from the tapped swatch (Theme).

## Screens (36)

### My profile  (`profile-me`)
Chapter 15 · Profile & Identity · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Edit profile → Edit (profile-edit, push).  →  **Push navigation & back** (`push`)
- QR → Profile card to share (profile-qr, push).  →  **Push navigation & back** (`push`)
- Connections → list (profile-followers, push). Streak → Streak detail.  →  **Push navigation & back** (`push`)
- Gear → Settings (settings-home, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Push navigation & back (`push`)

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Profile · Clips tab  (`profile-clips`)
Chapter 15 · Profile & Identity · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Tabs: Posts · Moments · Clips.
- Clip → Clips viewer (clips-viewer, viewer-morph).  →  **Viewer morph** (`viewer-morph`)
- Pinned Clips show first.

**Motion on this screen:** Viewer morph (`viewer-morph`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Profile · Moments tab and empty profile  (`profile-moments-tab`)
Chapter 15 · Profile & Identity · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Highlight → viewer.  →  **Press, toggle & chip** (`press`)
- Share your first post → Create (create-menu, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)

**Motion on this screen:** Press, toggle & chip (`press`), Bottom sheet (detents + drag) (`sheet`)

**States:** Empty → icon loop (stops after 20 s)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Change profile photo · and see it full size  (`profile-photo-sheet`)
Chapter 15 · Profile & Identity · kind: sheet · motion tier: Standard

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Camera / Library → permission then picker.  →  **Bottom sheet (detents + drag)** (`sheet`)
- Ready-made → grid of illustrations.  →  **Press, toggle & chip** (`press`)
- View full size → zoomable.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Bottom sheet (detents + drag) (`sheet`), Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Profile · About tab  (`profile-about`)
Chapter 15 · Profile & Identity · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Course → Course page (course-page, push).  →  **Push navigation & back** (`push`)
- Open to: study partner / project team / tutoring → shows as chips on the profile.  →  **Press, toggle & chip** (`press`)
- Link → opens in the in-app browser with a warning.  →  **Press, toggle & chip** (`press`)
- Edit (own profile) → Edit profile (profile-edit, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Push navigation & back (`push`), Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Edit profile · courses, study place, links and cover  (`edit-profile-more`)
Chapter 15 · Profile & Identity · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Courses → picker.  →  **Bottom sheet (detents + drag)** (`sheet`)
- Name, level or department wrong? → Request a correction (account-correct, push).
- Handle taken → inline error.  →  **Error shake & offline banner** (`shake`)

**Motion on this screen:** Bottom sheet (detents + drag) (`sheet`), Error shake & offline banner (`shake`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Someone’s profile · three-dot menu  (`person-menu`)
Chapter 15 · Profile & Identity · kind: sheet · motion tier: Standard

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Mute → toast and their posts are hidden.  →  **Toast & banner** (`toast`)
- Report → Report a person (chat-report, push).  →  **Push navigation & back** (`push`)
- Block → Block confirmation (block-confirm, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)

**Motion on this screen:** Toast & banner (`toast`), Push navigation & back (`push`), Bottom sheet (detents + drag) (`sheet`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### After Connect · connected, stop, request sent, cancel  (`connect-states`)
Chapter 15 · Profile & Identity · kind: variant · motion tier: Standard

**Enter:** `in-place` — no navigation. A component variant: change with 200 ms cross-fade or layout spring
**Exit:** `in-place` — none

**Interactions → motion**
- Connected → menu: Stop connecting.  →  **Bottom sheet (detents + drag)** (`sheet`)
- Requested → Cancel request.  →  **Press, toggle & chip** (`press`)
- Connect back → if they connected to you first.  →  **Connect tether** (`follow-tether`)
- Connected · both → mutual, can chat without a request.  →  **Connect tether** (`follow-tether`)

**Motion on this screen:** Bottom sheet (detents + drag) (`sheet`), Press, toggle & chip (`press`), Connect tether (`follow-tether`)

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Connections · both lists, remove, search and none yet  (`connections-rest`)
Chapter 15 · Profile & Identity · kind: state · motion tier: Standard

**Enter:** `state-swap` — in place: old content opacity → 0 (120 ms), new content 0 → 1 + y 6 → 0 (200 ms). Height animates with layout, SP.smooth
**Exit:** `state-swap` — same

**Interactions → motion**
- Connect back → mutual.  →  **Connect tether** (`follow-tether`)
- Remove → confirm.  →  **Modal / alert** (`modal`)
- Search → filters.  →  **Press, toggle & chip** (`press`)
- Empty → ‘Share your Connect Card’.  →  **Empty-state icon loop** (`empty`)

**Motion on this screen:** Connect tether (`follow-tether`), Modal / alert (`modal`), Press, toggle & chip (`press`), Empty-state icon loop (`empty`)

**States:** Empty → icon loop (stops after 20 s)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Profiles · office, club and class rep  (`profile-roles`)
Chapter 15 · Profile & Identity · kind: variant · motion tier: Standard

**Enter:** `in-place` — no navigation. A component variant: change with 200 ms cross-fade or layout spring
**Exit:** `in-place` — none

**Interactions → motion**
- Office → Office page (office-student-page, push).  →  **Push navigation & back** (`push`)
- Club → Club page (clubs, push).  →  **Push navigation & back** (`push`)
- Class rep → Post to class (285) (class-radar-post, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)

**Motion on this screen:** Push navigation & back (`push`), Bottom sheet (detents + drag) (`sheet`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Profile · blocked, deleted or not found  (`profile-missing`)
Chapter 15 · Profile & Identity · kind: trigger · motion tier: Still (safety)

**Enter:** `system-takeover` — opacity 0 → 1 · 240 ms. No slide, no illustration loops
**Exit:** `fade-out` — opacity → 0 · 180 ms

**Interactions → motion**
- Unblock → toast.  →  **Toast & banner** (`toast`)
- Go back → previous screen.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Toast & banner (`toast`), Press, toggle & chip (`press`)

**Tier rule:** Still (safety): opacity only, 180 ms. No movement, no bounce, no shake, no confetti.. Longest animation 180 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Saved · open one, new collection and remove  (`saved-collections`)
Chapter 15 · Profile & Identity · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- New collection → name sheet.  →  **Bottom sheet (detents + drag)** (`sheet`)
- Item ⋯ → Remove from saved.  →  **Press, toggle & chip** (`press`)
- Collection → grid.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Bottom sheet (detents + drag) (`sheet`), Press, toggle & chip (`press`)

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Someone’s profile  (`profile-other`)
Chapter 15 · Profile & Identity · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Private profile  (`profile-private`)
Chapter 15 · Profile & Identity · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Edit profile  (`profile-edit`)
Chapter 15 · Profile & Identity · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Badges  (`profile-badges`)
Chapter 15 · Profile & Identity · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Profile themes (Plus)  (`profile-themes`)
Chapter 15 · Profile & Identity · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Themes · preview before you apply  (`theme-preview`)
Chapter 15 · Profile & Identity · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Apply → Profile with the theme (profile-me, push).  →  **Push navigation & back** (`push`)
- Try for 24 hours → reverts automatically.  →  **Press, toggle & chip** (`press`)
- Locked theme + not Plus → GSU Connect Plus (plus-sheet, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)
- Dark / Light toggle shows both modes.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Push navigation & back (`push`), Press, toggle & chip (`press`), Bottom sheet (detents + drag) (`sheet`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Profile frames  (`profile-frames`)
Chapter 15 · Profile & Identity · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Frame → live preview on the photo.  →  **Press, toggle & chip** (`press`)
- Earned frames show how to unlock them.
- Done → Edit profile (profile-edit, push-back).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Press, toggle & chip (`press`), Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Plus subscription  (`plus-sheet`)
Chapter 15 · Profile & Identity · kind: sheet · motion tier: Standard

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### GSU Connect Plus · pay  (`plus-pay`)
Chapter 15 · Profile & Identity · kind: sheet · motion tier: Standard

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Pay → Welcome to Plus (plus-paid, push).  →  **Push navigation & back** (`push`)
- Declined → Payment failed (plus-failed, state-swap).  →  **State swap** (`state-swap`)
- Change plan: ₦500 / month or ₦4,500 / year.
- Terms link → Plus terms (terms-page, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Push navigation & back (`push`), State swap (`state-swap`)

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### GSU Connect Plus · welcome  (`plus-paid`)
Chapter 15 · Profile & Identity · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Pick a theme → Themes (profile-themes, push).  →  **Push navigation & back** (`push`)
- Done → Profile (profile-me, push-back).  →  **Push navigation & back** (`push`)
- Receipt is emailed and saved in Settings.

**Motion on this screen:** Push navigation & back (`push`)

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### GSU Connect Plus · payment failed  (`plus-failed`)
Chapter 15 · Profile & Identity · kind: state · motion tier: Standard

**Enter:** `state-swap` — in place: old content opacity → 0 (120 ms), new content 0 → 1 + y 6 → 0 (200 ms). Height animates with layout, SP.smooth
**Exit:** `state-swap` — same

**Interactions → motion**
- Update card → Pay (plus-pay, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)
- Maybe later → Profile (profile-me, push).  →  **Push navigation & back** (`push`)
- Grace period shown as a banner on Plus pages.

**Motion on this screen:** Bottom sheet (detents + drag) (`sheet`), Push navigation & back (`push`)

**States:** Error → Shake once + inline message (Still tier: no shake)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### GSU Connect Plus · manage  (`plus-manage`)
Chapter 15 · Profile & Identity · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Change card → Pay (plus-pay, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)
- Receipts → saved list.  →  **Press, toggle & chip** (`press`)
- Cancel Plus → Confirm (plus-cancel, push).  →  **Push navigation & back** (`push`)
- Restore purchase for people who paid on another phone.

**Motion on this screen:** Bottom sheet (detents + drag) (`sheet`), Press, toggle & chip (`press`), Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### GSU Connect Plus · cancel  (`plus-cancel`)
Chapter 15 · Profile & Identity · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Cancel at end of month → Plus ends 21 Jan.  →  **Press, toggle & chip** (`press`)
- Pause for a month → no payment next month.  →  **Press, toggle & chip** (`press`)
- Keep Plus → Manage (plus-manage, push-back).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Press, toggle & chip (`press`), Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Connections  (`profile-followers`)
Chapter 15 · Profile & Identity · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### My Connect Card · front  (`profile-qr`)
Chapter 15 · Profile & Identity · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Tap the card → flips 180° with a spring (800 ms) and a light haptic.  →  **Pass flip (identity card / ticket)** (`passflip`)
- Swipe left/right on the card also flips it.  →  **Pass flip (identity card / ticket)** (`passflip`)
- Add to Apple Wallet / Google Wallet → Wallet pass (card-wallet, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)
- Share card → Share sheet (image of the front only; the QR is never shared as an image unless you choose to) (share-sheet, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)
- Scan someone → Scan a QR code (qr-scan, push).  →  **Push navigation & back** (`push`)
- Customise → Card styles (card-styles, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Pass flip (identity card / ticket) (`passflip`), Bottom sheet (detents + drag) (`sheet`), Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### My Connect Card · back (QR)  (`profile-qr-back`)
Chapter 15 · Profile & Identity · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Tap again → flips back to the front.  →  **Push navigation & back** (`push`)
- ‘Code can be reset’ → Reset code confirmation (invalidates old printed copies) (connect-reset-confirm, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)
- Scanning opens the Connect flow on the other person’s phone.

**Motion on this screen:** Push navigation & back (`push`), Bottom sheet (detents + drag) (`sheet`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Connect Card · reset my QR code  (`connect-card-reset`)
Chapter 15 · Profile & Identity · kind: route · motion tier: Standard · always dark

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Reset → confirm (connect-reset-confirm, sheet) → new code appears.  →  **Bottom sheet (detents + drag)** (`sheet`)
- Old links and printed codes stop working.

**Motion on this screen:** Bottom sheet (detents + drag) (`sheet`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Reset QR code · confirm  (`connect-reset-confirm`)
Chapter 15 · Profile & Identity · kind: sheet · motion tier: Standard · always dark

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Reset → toast ‘New code ready’.  →  **Toast & banner** (`toast`)
- Cancel → back.  →  **Bottom sheet (detents + drag)** (`sheet`)

**Motion on this screen:** Toast & banner (`toast`), Bottom sheet (detents + drag) (`sheet`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### After scanning a card  (`card-scanned`)
Chapter 15 · Profile & Identity · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Connect → request sent (private) or connected instantly (public).  →  **Press, toggle & chip** (`press`)
- Message → New chat (chat-new, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)
- Done → closes.  →  **Push navigation & back** (`push`)

**Motion on this screen:** Press, toggle & chip (`press`), Bottom sheet (detents + drag) (`sheet`), Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Card styles  (`card-styles`)
Chapter 15 · Profile & Identity · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Tap a style → live preview.  →  **Press, toggle & chip** (`press`)
- Locked → Plus (plus-sheet, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)
- Save → returns to the card.  →  **Push navigation & back** (`push`)

**Motion on this screen:** Press, toggle & chip (`press`), Bottom sheet (detents + drag) (`sheet`), Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Add to Wallet  (`card-wallet`)
Chapter 15 · Profile & Identity · kind: sheet · motion tier: Standard

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Add → system Wallet sheet.
- The pass updates automatically if you change your photo or handle.

**Motion on this screen:** —

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Lecturer profile  (`profile-lecturer`)
Chapter 15 · Profile & Identity · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Saved posts  (`profile-saved`)
Chapter 15 · Profile & Identity · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Connection requests  (`profile-requests`)
Chapter 15 · Profile & Identity · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.
