# Chapter 08 · Moments, Notices & Clips
**Tier:** Expressive. Allowed: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.

**Signature:** Full-screen viewers morph from their ring or thumbnail. Segmented progress, tap zones, hold-to-pause, drag-down to dismiss.

## Chapter rules
- Viewer open: ring/thumbnail → full screen Morph 360ms; background fades to black 240ms.
- Tap right/left = next/prev with 90ms cross-fade; hold = pause (progress freezes); drag-down 120px = dismiss.
- Gold notice story: ring colour #f5a300 pulses once on open.

## Screens (25)

### Moments viewer  (`moments-viewer`)
Chapter 08 · Moments, Notices & Clips · kind: route · motion tier: Expressive · always dark

**Enter:** `viewer-morph` — source ring/thumbnail → full screen (shared element) · 360 ms EASE.ios · black bg 0 → 1 in 240 ms
**Exit:** `viewer-collapse` — drag-down 120 px scales 1 → 0.9, radius 0 → 28, returns to source · 300 ms

**Interactions → motion**
- Tap right/left halves → next/prev.  →  **Press, toggle & chip** (`press`)
- Swipe up → viewer list (own) or reply.  →  **Bottom sheet (detents + drag)** (`sheet`)
- Reply field → keyboard. Heart → quick react.  →  **Reaction tray + landing** (`reactions`)
- ⋯ → Mute / Report (moment-menu, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)

**Motion on this screen:** Press, toggle & chip (`press`), Bottom sheet (detents + drag) (`sheet`), Reaction tray + landing (`reactions`)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Moment · reply & react  (`moment-reply`)
Chapter 08 · Moments, Notices & Clips · kind: route · motion tier: Expressive · always dark

**Enter:** `viewer-morph` — source ring/thumbnail → full screen (shared element) · 360 ms EASE.ios · black bg 0 → 1 in 240 ms
**Exit:** `viewer-collapse` — drag-down 120 px scales 1 → 0.9, radius 0 → 28, returns to source · 300 ms

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Moment menu  (`moment-menu`)
Chapter 08 · Moments, Notices & Clips · kind: sheet · motion tier: Expressive · always dark

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### My Moment · viewers  (`moments-mine`)
Chapter 08 · Moments, Notices & Clips · kind: route · motion tier: Expressive · always dark

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### My Moment · playing  (`moment-mine-play`)
Chapter 08 · Moments, Notices & Clips · kind: route · motion tier: Expressive · always dark

**Enter:** `viewer-morph` — source ring/thumbnail → full screen (shared element) · 360 ms EASE.ios · black bg 0 → 1 in 240 ms
**Exit:** `viewer-collapse` — drag-down 120 px scales 1 → 0.9, radius 0 → 28, returns to source · 300 ms

**Interactions → motion**
- Swipe up → Viewers list (89) (moments-mine, push).  →  **Push navigation & back** (`push`)
- ⋯ → Delete, Save, Who can see (moment-menu, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)
- + Add another → Create (create-menu, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)
- No viewers yet → ‘Nobody yet’ (next screen).  →  **Empty-state icon loop** (`empty`)

**Motion on this screen:** Push navigation & back (`push`), Bottom sheet (detents + drag) (`sheet`), Empty-state icon loop (`empty`)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### My Moment · nobody has viewed it yet  (`moment-noviewers`)
Chapter 08 · Moments, Notices & Clips · kind: state · motion tier: Expressive · always dark

**Enter:** `state-swap` — in place: old content opacity → 0 (120 ms), new content 0 → 1 + y 6 → 0 (200 ms). Height animates with layout, SP.smooth
**Exit:** `state-swap` — same

**Interactions → motion**
- Share → Share sheet (share-sheet, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)
- Add another → Create (create-menu, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)

**Motion on this screen:** Bottom sheet (detents + drag) (`sheet`)

**States:** Empty → icon loop (stops after 20 s)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Moment · reply sent  (`moment-reply-sent`)
Chapter 08 · Moments, Notices & Clips · kind: state · motion tier: Expressive · always dark

**Enter:** `state-swap` — in place: old content opacity → 0 (120 ms), new content 0 → 1 + y 6 → 0 (200 ms). Height animates with layout, SP.smooth
**Exit:** `state-swap` — same

**Interactions → motion**
- Send → toast + chip.  →  **Toast & banner** (`toast`)
- Open chat → Chat thread (chat-thread, push).  →  **Press, toggle & chip** (`press`)
- Quick heart → sends a ❤️ without a message.  →  **Reaction tray + landing** (`reactions`)

**Motion on this screen:** Toast & banner (`toast`), Press, toggle & chip (`press`), Reaction tray + landing (`reactions`)

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Video Moment · sound, pause and the 30-second limit  (`moment-video`)
Chapter 08 · Moments, Notices & Clips · kind: variant · motion tier: Expressive · always dark

**Enter:** `in-place` — no navigation. A component variant: change with 200 ms cross-fade or layout spring
**Exit:** `in-place` — none

**Interactions → motion**
- Tap speaker → sound on / off.  →  **Press, toggle & chip** (`press`)
- Hold → pause with progress.  →  **Story viewer (progress, hold, dismiss)** (`story`)
- Recording stops at 30 s with a gentle haptic.

**Motion on this screen:** Press, toggle & chip (`press`), Story viewer (progress, hold, dismiss) (`story`)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### My Moments · past Moments and Highlights  (`moments-history`)
Chapter 08 · Moments, Notices & Clips · kind: route · motion tier: Expressive

**Enter:** `viewer-morph` — source ring/thumbnail → full screen (shared element) · 360 ms EASE.ios · black bg 0 → 1 in 240 ms
**Exit:** `viewer-collapse` — drag-down 120 px scales 1 → 0.9, radius 0 → 28, returns to source · 300 ms

**Interactions → motion**
- Select → Add to Highlight.  →  **Press, toggle & chip** (`press`)
- Highlight name → edit.  →  **Press, toggle & chip** (`press`)
- Delete → permanent.  →  **Press, toggle & chip** (`press`)
- Setting ‘Save Moments to archive’ is in Privacy.

**Motion on this screen:** Press, toggle & chip (`press`)

**States:** Error → Shake once + inline message (Still tier: no shake)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Moments · loading, failed and ended  (`moment-states`)
Chapter 08 · Moments, Notices & Clips · kind: state · motion tier: Expressive · always dark

**Enter:** `state-swap` — in place: old content opacity → 0 (120 ms), new content 0 → 1 + y 6 → 0 (200 ms). Height animates with layout, SP.smooth
**Exit:** `state-swap` — same

**Interactions → motion**
- Try again → reloads.  →  **Skeleton → content (stagger)** (`skeleton`)
- Ended → advances to the next person automatically.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Skeleton → content (stagger) (`skeleton`), Press, toggle & chip (`press`)

**States:** Loading → Skeleton → content stagger (wait 150 ms before showing it); Error → Shake once + inline message (Still tier: no shake)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Official notice story (gold ring)  (`notice-story`)
Chapter 08 · Moments, Notices & Clips · kind: route · motion tier: Expressive · always dark

**Enter:** `viewer-morph` — source ring/thumbnail → full screen (shared element) · 360 ms EASE.ios · black bg 0 → 1 in 240 ms
**Exit:** `viewer-collapse` — drag-down 120 px scales 1 → 0.9, radius 0 → 28, returns to source · 300 ms

**Interactions → motion**
- ‘Read full notice’ → Notice detail (notice-detail, push).  →  **Push navigation & back** (`push`)
- Gold seal = verified office, approved by admin.

**Motion on this screen:** Push navigation & back (`push`)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Official notice story · react  (`notice-react`)
Chapter 08 · Moments, Notices & Clips · kind: gesture · motion tier: Expressive · always dark

**Enter:** `gesture-driven` — tracked 1:1 with the finger; release uses SP.smooth with velocity carry-over
**Exit:** `gesture-release` — reverse gesture

**Interactions → motion**
- Tap a reaction → counts to the office only.  →  **Count ticker** (`ticker`)
- ❓ Question → opens a note to the office (267).  →  **Press, toggle & chip** (`press`)
- Read full notice → Notice detail (notice-detail, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Count ticker (`ticker`), Press, toggle & chip (`press`), Push navigation & back (`push`)

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Clips viewer  (`clips-viewer`)
Chapter 08 · Moments, Notices & Clips · kind: route · motion tier: Expressive · always dark

**Enter:** `viewer-morph` — source ring/thumbnail → full screen (shared element) · 360 ms EASE.ios · black bg 0 → 1 in 240 ms
**Exit:** `viewer-collapse` — drag-down 120 px scales 1 → 0.9, radius 0 → 28, returns to source · 300 ms

**Interactions → motion**
- Swipe up/down → next/previous clip.  →  **Clips pager + mute pop** (`clips`)
- Right rail: like, comment, share, save.
- Comment → Clips comments sheet (clips-comments, sheet). Avatar → Profile (profile-other, push).  →  **Bottom sheet (detents + drag)** (`sheet`)

**Motion on this screen:** Clips pager + mute pop (`clips`), Bottom sheet (detents + drag) (`sheet`), Push navigation & back (`push`)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Clip · menu  (`clip-menu`)
Chapter 08 · Moments, Notices & Clips · kind: sheet · motion tier: Expressive · always dark

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Not interested → folds the Clip, shows fewer like it.  →  **Press, toggle & chip** (`press`)
- Report → Report reasons (report-reasons, push).  →  **Push navigation & back** (`push`)
- Save → toast and Saved posts.  →  **Toast & banner** (`toast`)

**Motion on this screen:** Press, toggle & chip (`press`), Push navigation & back (`push`), Toast & banner (`toast`)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Sound page  (`sound-page`)
Chapter 08 · Moments, Notices & Clips · kind: route · motion tier: Expressive

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Use this sound → Record a Clip with it pre-selected (clips-create, viewer-morph).  →  **Viewer morph** (`viewer-morph`)
- Play → previews.  →  **Press, toggle & chip** (`press`)
- Creator → Profile (profile-other, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Viewer morph (`viewer-morph`), Press, toggle & chip (`press`), Push navigation & back (`push`)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Tip a creator · choose an amount  (`tip-sheet`)
Chapter 08 · Moments, Notices & Clips · kind: sheet · motion tier: Expressive

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Amount chips set the tip; ‘Other’ opens a number pad (min ₦100, max ₦20,000).  →  **Press, toggle & chip** (`press`)
- Hide my name → the creator sees ‘A student’.  →  **Press, toggle & chip** (`press`)
- Tip → Payment → Sent.  →  **Send, bubble & ticks** (`send`)
- Payment fails → Tip not sent (tip-failed, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Press, toggle & chip (`press`), Send, bubble & ticks (`send`), Push navigation & back (`push`)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Tip sent  (`tip-sent`)
Chapter 08 · Moments, Notices & Clips · kind: route · motion tier: Expressive

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Done → back to the Clip.  →  **Push navigation & back** (`push`)
- View receipt → Payment receipt in Settings.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Push navigation & back (`push`), Press, toggle & chip (`press`)

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Tip not sent · payment failed  (`tip-failed`)
Chapter 08 · Moments, Notices & Clips · kind: route · motion tier: Expressive

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Try again → Tip sheet (tip-sheet, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)
- Pay by bank transfer → shows an account number valid for 30 minutes.  →  **Press, toggle & chip** (`press`)
- Cancel → back to the Clip.  →  **Push navigation & back** (`push`)

**Motion on this screen:** Bottom sheet (detents + drag) (`sheet`), Press, toggle & chip (`press`), Push navigation & back (`push`)

**States:** Empty → icon loop (stops after 20 s); Error → Shake once + inline message (Still tier: no shake); Success → Stamp (check draws 280 ms)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Clip comments · write a comment  (`clip-comment-box`)
Chapter 08 · Moments, Notices & Clips · kind: state · motion tier: Expressive · always dark

**Enter:** `state-swap` — in place: old content opacity → 0 (120 ms), new content 0 → 1 + y 6 → 0 (200 ms). Height animates with layout, SP.smooth
**Exit:** `state-swap` — same

**Interactions → motion**
- Send → comment appears on top.  →  **Press, toggle & chip** (`press`)
- Emoji row → inserts.  →  **Press, toggle & chip** (`press`)
- Heart a comment → liked.  →  **Spark like (double-tap)** (`spark-like`)

**Motion on this screen:** Press, toggle & chip (`press`), Spark like (double-tap) (`spark-like`)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Clips · Connected tab, empty and loading  (`clips-tabs-states`)
Chapter 08 · Moments, Notices & Clips · kind: state · motion tier: Expressive · always dark

**Enter:** `state-swap` — in place: old content opacity → 0 (120 ms), new content 0 → 1 + y 6 → 0 (200 ms). Height animates with layout, SP.smooth
**Exit:** `state-swap` — same

**Interactions → motion**
- For you / Connected switch → top of the viewer.  →  **Tab pill morph + bottom bar** (`tabs`)
- Find people → People to connect with (101) (explore-people, push).  →  **Push navigation & back** (`push`)
- Loading → full-screen shimmer with the first frame blurred.  →  **Skeleton → content (stagger)** (`skeleton`)

**Motion on this screen:** Tab pill morph + bottom bar (`tabs`), Push navigation & back (`push`), Skeleton → content (stagger) (`skeleton`)

**States:** Loading → Skeleton → content stagger (wait 150 ms before showing it); Empty → icon loop (stops after 20 s)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### What are Clips? (first time)  (`clips-intro`)
Chapter 08 · Moments, Notices & Clips · kind: route · motion tier: Expressive

**Enter:** `viewer-morph` — source ring/thumbnail → full screen (shared element) · 360 ms EASE.ios · black bg 0 → 1 in 240 ms
**Exit:** `viewer-collapse` — drag-down 120 px scales 1 → 0.9, radius 0 → 28, returns to source · 300 ms

**Interactions → motion**
- Watch Clips → Clips viewer (clips-viewer, viewer-morph).  →  **Viewer morph** (`viewer-morph`)
- Make a Clip → Record a Clip (clips-create, viewer-morph).  →  **Viewer morph** (`viewer-morph`)
- Explainer appears once; ‘What are Clips?’ stays in the ⓘ on the Clips screen.
- Where to find Clips: Explore → Clips, a profile’s Clips tab, and hashtag pages (clips-viewer, viewer-morph).  →  **Viewer morph** (`viewer-morph`)

**Motion on this screen:** Viewer morph (`viewer-morph`)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Clips · the full guide  (`clips-how`)
Chapter 08 · Moments, Notices & Clips · kind: route · motion tier: Expressive

**Enter:** `viewer-morph` — source ring/thumbnail → full screen (shared element) · 360 ms EASE.ios · black bg 0 → 1 in 240 ms
**Exit:** `viewer-collapse` — drag-down 120 px scales 1 → 0.9, radius 0 → 28, returns to source · 300 ms

**Interactions → motion**
- Make my first Clip → Record a Clip (93) (clips-create, viewer-morph).  →  **Viewer morph** (`viewer-morph`)
- Watch Clips → Clips viewer (91) (clips-viewer, viewer-morph).  →  **Viewer morph** (`viewer-morph`)
- Comparison table is the same wording as Help.

**Motion on this screen:** Viewer morph (`viewer-morph`)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Record a Clip  (`clips-create`)
Chapter 08 · Moments, Notices & Clips · kind: route · motion tier: Expressive · always dark

**Enter:** `viewer-morph` — source ring/thumbnail → full screen (shared element) · 360 ms EASE.ios · black bg 0 → 1 in 240 ms
**Exit:** `viewer-collapse` — drag-down 120 px scales 1 → 0.9, radius 0 → 28, returns to source · 300 ms

**Interactions → motion**
- Length chips 15 / 30 / 60.  →  **Press, toggle & chip** (`press`)
- Red button: tap to start/stop, hold for hold-to-record.  →  **Shutter → draft tray** (`shutter`)
- Music → Music picker (edit-music, sheet). Gallery → Gallery picker (create-gallery, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)
- Next → Edit & post (clip-review, viewer-morph).  →  **Viewer morph** (`viewer-morph`)

**Motion on this screen:** Press, toggle & chip (`press`), Shutter → draft tray (`shutter`), Bottom sheet (detents + drag) (`sheet`), Viewer morph (`viewer-morph`)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Post a Clip  (`clips-publish`)
Chapter 08 · Moments, Notices & Clips · kind: route · motion tier: Expressive

**Enter:** `viewer-morph` — source ring/thumbnail → full screen (shared element) · 360 ms EASE.ios · black bg 0 → 1 in 240 ms
**Exit:** `viewer-collapse` — drag-down 120 px scales 1 → 0.9, radius 0 → 28, returns to source · 300 ms

**Interactions → motion**
- Cover → pick a frame.  →  **Press, toggle & chip** (`press`)
- Audience → Audience sheet (create-audience, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)
- Post → uploading → Clips viewer with your Clip on top.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`), Bottom sheet (detents + drag) (`sheet`)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Clips · comments  (`clips-comments`)
Chapter 08 · Moments, Notices & Clips · kind: sheet · motion tier: Expressive · always dark

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.
