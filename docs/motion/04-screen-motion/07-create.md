# Chapter 07 · Create
**Tier:** Standard. Allowed: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.

**Signature:** Camera-first. Shutter flashes, the capture shrinks into the draft tray, composer media can be dragged to reorder, upload turns into a check.

## Chapter rules
- Create (+) button rotates 45° into × while the menu sheet rises (Tab bar + Sheet together).
- Shutter: white flash 90ms, capture scales to 64px and flies to the draft tray along an arc 420ms.
- Upload: bar fills with real progress; at 100% bar morphs to a check (Upload).

## Screens (40)

### Create · Camera  (`create-camera`)
Chapter 07 · Create · kind: route · motion tier: Standard · always dark

**Enter:** `camera-up` — sheet-large from the bottom, no tab bar, viewfinder fades in after 120 ms
**Exit:** `sheet-dismiss` — drag-down or ✕, 260 ms

**Interactions → motion**
- Tap shutter → Preview & edit (create-captured, push).  →  **Push navigation & back** (`push`)
- Hold shutter → record (Video).  →  **Shutter → draft tray** (`shutter`)
- Swipe mode strip or tap: Photo / Video / Text / Poll / Voice.  →  **Tab pill morph + bottom bar** (`tabs`)
- Thumbnail → Gallery (create-gallery, sheet). X → back to Home.  →  **Bottom sheet (detents + drag)** (`sheet`)

**Motion on this screen:** Push navigation & back (`push`), Shutter → draft tray (`shutter`), Tab pill morph + bottom bar (`tabs`), Bottom sheet (detents + drag) (`sheet`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Camera · tools  (`cam-tools`)
Chapter 07 · Create · kind: route · motion tier: Standard · always dark

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Timer → 3 s / 10 s countdown ring.  →  **Progress ring + count** (`progress-ring`)
- Effects → Effects tray.  →  **Bottom sheet (detents + drag)** (`sheet`)
- Zoom pills 0.5× 1× 2× 3×.  →  **Press, toggle & chip** (`press`)
- Gear → camera settings (quality, grid, save originals).  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Progress ring + count (`progress-ring`), Bottom sheet (detents + drag) (`sheet`), Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Edit · text on a photo  (`edit-text`)
Chapter 07 · Create · kind: route · motion tier: Standard · always dark

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Fonts row → switches style.  →  **Press, toggle & chip** (`press`)
- Colour dots → text colour.  →  **Press, toggle & chip** (`press`)
- Drag to bin → deletes the text.
- Done → back to Preview & edit.  →  **Push navigation & back** (`push`)

**Motion on this screen:** Press, toggle & chip (`press`), Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Edit · sticker tray  (`edit-stickers`)
Chapter 07 · Create · kind: sheet · motion tier: Standard · always dark

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Tap → drops onto the photo, drag/pinch to place.  →  **Press, toggle & chip** (`press`)
- Poll / Question sticker → opens its mini editor.  →  **Press, toggle & chip** (`press`)
- Search stickers at the top.

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Edit · drawing  (`edit-draw`)
Chapter 07 · Create · kind: route · motion tier: Standard · always dark

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Undo → removes the last stroke.  →  **Press, toggle & chip** (`press`)
- Done → back to Preview.  →  **Push navigation & back** (`push`)
- Eraser → toggles.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`), Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Edit · music picker  (`edit-music`)
Chapter 07 · Create · kind: sheet · motion tier: Standard · always dark

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Play → preview.  →  **Press, toggle & chip** (`press`)
- Tap a track → added with the lyric / cover sticker.  →  **Press, toggle & chip** (`press`)
- Search by song or artist.

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Edit · crop and rotate  (`edit-crop`)
Chapter 07 · Create · kind: route · motion tier: Standard · always dark

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Aspect chips → snap the frame.  →  **Press, toggle & chip** (`press`)
- Rotate → 90°.  →  **Press, toggle & chip** (`press`)
- Reset → original.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Create · several photos  (`create-multi`)
Chapter 07 · Create · kind: route · motion tier: Standard · always dark

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Tap a thumbnail → edit that photo.  →  **Press, toggle & chip** (`press`)
- Drag → change order.  →  **Drag to arrange** (`reorder`)
- ✕ → remove it.  →  **Press, toggle & chip** (`press`)
- Next → Post details (75) (create-share, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Press, toggle & chip (`press`), Drag to arrange (`reorder`), Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Gallery · albums and limited access  (`gallery-albums`)
Chapter 07 · Create · kind: route · motion tier: Standard · always dark

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Albums ▾ → album list.  →  **Press, toggle & chip** (`press`)
- Manage → system ‘Select more photos’.
- No access → Open Settings (238 style).

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Video · trim and cover  (`video-trim`)
Chapter 07 · Create · kind: route · motion tier: Standard · always dark

**Enter:** `viewer-morph` — source ring/thumbnail → full screen (shared element) · 360 ms EASE.ios · black bg 0 → 1 in 240 ms
**Exit:** `viewer-collapse` — drag-down 120 px scales 1 → 0.9, radius 0 → 28, returns to source · 300 ms

**Interactions → motion**
- Handles → set start/end.  →  **Press, toggle & chip** (`press`)
- Cover → choose frame.  →  **Press, toggle & chip** (`press`)
- Next → Post details (create-share, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Press, toggle & chip (`press`), Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Clips · sounds, speed, timer and effects  (`clip-tools`)
Chapter 07 · Create · kind: route · motion tier: Standard · always dark

**Enter:** `viewer-morph` — source ring/thumbnail → full screen (shared element) · 360 ms EASE.ios · black bg 0 → 1 in 240 ms
**Exit:** `viewer-collapse` — drag-down 120 px scales 1 → 0.9, radius 0 → 28, returns to source · 300 ms

**Interactions → motion**
- Add sound → Sound list (sound-page, push).  →  **Push navigation & back** (`push`)
- Speed → 0.3× 0.5× 1× 2× 3×.  →  **Press, toggle & chip** (`press`)
- Timer → 3 s / 10 s, then hands-free recording.  →  **Press, toggle & chip** (`press`)
- Effects → tray of face and colour effects.  →  **Bottom sheet (detents + drag)** (`sheet`)

**Motion on this screen:** Push navigation & back (`push`), Press, toggle & chip (`press`), Bottom sheet (detents + drag) (`sheet`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Clips · recording in progress  (`clip-recording`)
Chapter 07 · Create · kind: route · motion tier: Standard · always dark

**Enter:** `viewer-morph` — source ring/thumbnail → full screen (shared element) · 360 ms EASE.ios · black bg 0 → 1 in 240 ms
**Exit:** `viewer-collapse` — drag-down 120 px scales 1 → 0.9, radius 0 → 28, returns to source · 300 ms

**Interactions → motion**
- Hold → records a segment.  →  **Shutter → draft tray** (`shutter`)
- ⌫ → delete last segment.  →  **Press, toggle & chip** (`press`)
- ✓ → Review the Clip (clip-review, viewer-morph).  →  **Viewer morph** (`viewer-morph`)

**Motion on this screen:** Shutter → draft tray (`shutter`), Press, toggle & chip (`press`), Viewer morph (`viewer-morph`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Clips · play back, trim and choose the cover  (`clip-review`)
Chapter 07 · Create · kind: route · motion tier: Standard · always dark

**Enter:** `viewer-morph` — source ring/thumbnail → full screen (shared element) · 360 ms EASE.ios · black bg 0 → 1 in 240 ms
**Exit:** `viewer-collapse` — drag-down 120 px scales 1 → 0.9, radius 0 → 28, returns to source · 300 ms

**Interactions → motion**
- Trim → same handles as video trim.  →  **Press, toggle & chip** (`press`)
- Volume → original sound / music mix.  →  **Press, toggle & chip** (`press`)
- Cover → choose frame.  →  **Press, toggle & chip** (`press`)
- Next → Post a Clip (clips-publish, viewer-morph).  →  **Viewer morph** (`viewer-morph`)

**Motion on this screen:** Press, toggle & chip (`press`), Viewer morph (`viewer-morph`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Create · Recording video  (`create-video`)
Chapter 07 · Create · kind: route · motion tier: Standard · always dark

**Enter:** `viewer-morph` — source ring/thumbnail → full screen (shared element) · 360 ms EASE.ios · black bg 0 → 1 in 240 ms
**Exit:** `viewer-collapse` — drag-down 120 px scales 1 → 0.9, radius 0 → 28, returns to source · 300 ms

**Interactions → motion**
- Release or tap stop → Preview (create-captured, push).  →  **Push navigation & back** (`push`)
- Drag finger up/down while holding to zoom.

**Motion on this screen:** Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Preview & edit  (`create-captured`)
Chapter 07 · Create · kind: route · motion tier: Standard · always dark

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Aa → type over photo. Sticker → sticker tray. Pen → draw.  →  **Press, toggle & chip** (`press`)
- Your Moment (24h) → Share to Moment (moment-audience, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)
- Post to feed → Details & audience (create-share, push).  →  **Push navigation & back** (`push`)
- Download saves to Photos.

**Motion on this screen:** Press, toggle & chip (`press`), Bottom sheet (detents + drag) (`sheet`), Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Post details  (`create-share`)
Chapter 07 · Create · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Audience row → Audience sheet (create-audience, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)
- Anonymous switch → explains identity handling.  →  **Press, toggle & chip** (`press`)
- Share → uploads with progress on Home.  →  **Upload progress → check** (`upload`)

**Motion on this screen:** Bottom sheet (detents + drag) (`sheet`), Press, toggle & chip (`press`), Upload progress → check (`upload`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Post details · place search  (`place-search`)
Chapter 07 · Create · kind: sheet · motion tier: Standard

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Tap a place → fills the row.  →  **Press, toggle & chip** (`press`)
- Search → live results.  →  **Press, toggle & chip** (`press`)
- No location access → only campus places shown.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Post details · tag people  (`tag-people`)
Chapter 07 · Create · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Tap a photo → place a tag.  →  **Press, toggle & chip** (`press`)
- Remove my tag → in the post menu of a post you’re tagged in.
- Done → Post details (create-share, push-back).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Press, toggle & chip (`press`), Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Close friends · make and change the list  (`close-friends`)
Chapter 07 · Create · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Add / remove → toggles instantly.  →  **Press, toggle & chip** (`press`)
- Suggested → people you chat with most.  →  **Press, toggle & chip** (`press`)
- Done → back to Audience (76).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Press, toggle & chip (`press`), Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Audience · choose a class group  (`class-group-pick`)
Chapter 07 · Create · kind: sheet · motion tier: Standard

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Tick groups → Done.  →  **Press, toggle & chip** (`press`)
- Class reps can post to their class notice board instead (288).

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Moment · who can see it  (`moment-audience`)
Chapter 07 · Create · kind: sheet · motion tier: Standard

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Connections → default.  →  **Press, toggle & chip** (`press`)
- Close friends → green ring.  →  **Moment ring & gold notice ring** (`ring`)
- Custom → pick people.  →  **Press, toggle & chip** (`press`)
- Share → toast, Moment appears on Home.  →  **Toast & banner** (`toast`)

**Motion on this screen:** Press, toggle & chip (`press`), Moment ring & gold notice ring (`ring`), Toast & banner (`toast`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Voice post · after recording  (`voice-review`)
Chapter 07 · Create · kind: state · motion tier: Standard · always dark

**Enter:** `state-swap` — in place: old content opacity → 0 (120 ms), new content 0 → 1 + y 6 → 0 (200 ms). Height animates with layout, SP.smooth
**Exit:** `state-swap` — same

**Interactions → motion**
- Play → listens back with waveform scrub.  →  **Voice note & audio** (`voice`)
- Try again → discards, back to recording.  →  **State swap** (`state-swap`)
- Mask my voice → switch, plays masked sample.  →  **Press, toggle & chip** (`press`)
- Post → Posted (82) (create-posted, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Voice note & audio (`voice`), State swap (`state-swap`), Press, toggle & chip (`press`), Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Drafts  (`drafts`)
Chapter 07 · Create · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Open → resumes in the right Create screen.  →  **Press, toggle & chip** (`press`)
- Swipe → Delete.  →  **Swipe-to-act row** (`swipe-row`)
- Reached from the ‘Discard?’ sheet and the Create menu.

**Motion on this screen:** Press, toggle & chip (`press`), Swipe-to-act row (`swipe-row`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Upload failed, too long or too big  (`upload-failed`)
Chapter 07 · Create · kind: state · motion tier: Standard

**Enter:** `state-swap` — in place: old content opacity → 0 (120 ms), new content 0 → 1 + y 6 → 0 (200 ms). Height animates with layout, SP.smooth
**Exit:** `state-swap` — same

**Interactions → motion**
- Try again → resumes from where it stopped.  →  **Upload progress → check** (`upload`)
- Trim → Video trim (video-trim, viewer-morph).  →  **Viewer morph** (`viewer-morph`)
- Cancel → keeps it as a draft.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Upload progress → check (`upload`), Viewer morph (`viewer-morph`), Press, toggle & chip (`press`)

**States:** Error → Shake once + inline message (Still tier: no shake)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Post details · ‘Post anonymously’ on  (`details-anon-on`)
Chapter 07 · Create · kind: route · motion tier: Standard · always dark

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Switch off → returns to the normal details.  →  **Press, toggle & chip** (`press`)
- Post → Anonymous post sent (gist-sent, push).  →  **Push navigation & back** (`push`)
- Tag people, location and audience rows are greyed out.

**Motion on this screen:** Press, toggle & chip (`press`), Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Create an event · cover, date, place, who can see, published  (`event-create-2`)
Chapter 07 · Create · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Cover → gallery (create-gallery, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)
- Date & time → wheel pickers.  →  **Bottom sheet (detents + drag)** (`sheet`)
- Who can see → Everyone · My department · Invite only.  →  **Press, toggle & chip** (`press`)
- Publish → ‘Event published’ with share button.  →  **Toast & banner** (`toast`)

**Motion on this screen:** Bottom sheet (detents + drag) (`sheet`), Press, toggle & chip (`press`), Toast & banner (`toast`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Post details · topic  (`topic-pick`)
Chapter 07 · Create · kind: sheet · motion tier: Standard

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Pick one → fills the ‘Topic’ row.  →  **Press, toggle & chip** (`press`)
- None → fine, still posts.  →  **Press, toggle & chip** (`press`)
- Search → filters.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### This or That · quick poll  (`quick-poll`)
Chapter 07 · Create · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Swap → swaps the two sides.  →  **Press, toggle & chip** (`press`)
- Post → feed card (50).  →  **Press, toggle & chip** (`press`)
- Image on either side → gallery (create-gallery, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)

**Motion on this screen:** Press, toggle & chip (`press`), Bottom sheet (detents + drag) (`sheet`)

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Meme maker · choose a template  (`meme-templates`)
Chapter 07 · Create · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Template → Meme editor (meme-edit, push).  →  **Push navigation & back** (`push`)
- Upload your own → Gallery (create-gallery, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)
- Search → filters templates by name.  →  **Press, toggle & chip** (`press`)
- Chips: Trending · Campus · Classic · Mine.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Push navigation & back (`push`), Bottom sheet (detents + drag) (`sheet`), Press, toggle & chip (`press`)

**States:** Empty → icon loop (stops after 20 s)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Meme maker · add your text  (`meme-edit`)
Chapter 07 · Create · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Tap top or bottom text → type. Pinch to resize, drag to move.  →  **Press, toggle & chip** (`press`)
- Font / Colour / Size / Sticker → bottom tool row.  →  **Press, toggle & chip** (`press`)
- Next → Post details (the same page photos use) (create-share, push).  →  **Push navigation & back** (`push`)
- Back → asks before discarding.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`), Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Audience  (`create-audience`)
Chapter 07 · Create · kind: sheet · motion tier: Standard

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Create · Text post  (`create-text`)
Chapter 07 · Create · kind: route · motion tier: Standard · always dark

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Tap palette dot to change background.  →  **Press, toggle & chip** (`press`)
- Aa cycles three type styles.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Create · Poll  (`create-poll`)
Chapter 07 · Create · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Add option (+) up to 4.  →  **Press, toggle & chip** (`press`)
- Duration: 1h / 6h / 24h / 3d.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Create · Voice  (`create-voice`)
Chapter 07 · Create · kind: route · motion tier: Standard · always dark

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Release to preview. Slide left to cancel.  →  **Voice note & audio** (`voice`)
- Voice mask toggle for anonymous posts.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Voice note & audio (`voice`), Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Gallery picker  (`create-gallery`)
Chapter 07 · Create · kind: sheet · motion tier: Standard

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Tap to select (numbered). Next → Edit (create-captured, push).  →  **Push navigation & back** (`push`)
- Albums → switch folder.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Push navigation & back (`push`), Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Posting… (progress)  (`create-uploading`)
Chapter 07 · Create · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Fail → ‘Will send when you’re back’ with Retry.  →  **Error shake & offline banner** (`shake`)

**Motion on this screen:** Error shake & offline banner (`shake`)

**States:** Loading → Skeleton → content stagger (wait 150 ms before showing it)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Posted · success  (`create-posted`)
Chapter 07 · Create · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- View → opens the new post.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`)

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Discard draft?  (`create-discard`)
Chapter 07 · Create · kind: sheet · motion tier: Standard

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**States:** Empty → icon loop (stops after 20 s)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Which one should I use?  (`content-types`)
Chapter 07 · Create · kind: sheet · motion tier: Standard

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Reached from ‘Not sure?’ in the Create menu.
- Each row opens that composer.

**Motion on this screen:** —

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Create menu (+)  (`create-menu`)
Chapter 07 · Create · kind: sheet · motion tier: Standard

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Camera → Camera (create-camera, camera-up).  →  **Camera-up** (`camera-up`)
- Clip → Record a Clip (clips-create, viewer-morph).  →  **Viewer morph** (`viewer-morph`)
- Text · Poll · Voice → their composers (create-text, push).  →  **Push navigation & back** (`push`)
- Anonymous post → Anonymous composer (pulse-compose, push).  →  **Push navigation & back** (`push`)
- Group → New group (group-new, push). Event → Create event (event-create, push). Notice (staff) → Post a notice (notice-create, push). Share a file → Upload to Study Library (library-home, push).  →  **Push navigation & back** (`push`)
- Not sure? → Which one should I use? (content-types, sheet)  →  **Bottom sheet (detents + drag)** (`sheet`)

**Motion on this screen:** Camera-up (`camera-up`), Viewer morph (`viewer-morph`), Push navigation & back (`push`), Bottom sheet (detents + drag) (`sheet`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.
