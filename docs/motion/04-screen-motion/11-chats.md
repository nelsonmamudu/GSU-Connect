# Chapter 11 · Chats
**Tier:** Standard. Allowed: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.

**Signature:** Messaging is about trust. Sends fly from the composer, ticks cross-fade grey to green, swipe-to-reply tracks the finger, voice has a live waveform.

## Chapter rules
- Inbox row: swipe reveals Mute / Archive / Delete, full swipe commits at 40% width.
- Bubble send: scale 0.85 → 1 + rise 12px, Snappy; ticks cross-fade 140ms.
- Reaction: long-press 350ms → tray scales in with 24ms stagger; landing emoji drops on the bubble.
- Call screens: ringing pulse rings 1.6s loop, 3 rings offset 0.5s.

## Screens (64)

### Chats · inbox  (`chats-list`)
Chapter 11 · Chats · kind: route · motion tier: Standard

**Enter:** `fade-through` — outgoing opacity 1 → 0 in 140 ms, then incoming 0 → 1 + scale 0.98 → 1 in 220 ms
**Exit:** `fade-through` — same, no slide

**Interactions → motion**
- Tap row → Thread (chat-thread, push). Swipe left → Mute / Delete; swipe right → Pin / Read.  →  **Push navigation & back** (`push`)
- Pencil → New chat (chat-new, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)
- Requests pill → Message requests (chat-requests, push).  →  **Push navigation & back** (`push`)
- Story rings on avatars → Moments (moments-viewer, viewer-morph).  →  **Viewer morph** (`viewer-morph`)

**Motion on this screen:** Push navigation & back (`push`), Swipe-to-act row (`swipe-row`), Bottom sheet (detents + drag) (`sheet`), Viewer morph (`viewer-morph`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Chats · Unread, Groups and Courses filters  (`chats-unread`)
Chapter 11 · Chats · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Unread · Groups · Courses · Requests chips.  →  **Press, toggle & chip** (`press`)
- Empty Groups → ‘Start a group’ (120) (group-new, push).  →  **Push navigation & back** (`push`)
- Empty Courses → how class rooms are made (join-class-room, push).  →  **Push navigation & back** (`push`)
- Unread count badge matches the chip.

**Motion on this screen:** Press, toggle & chip (`press`), Push navigation & back (`push`)

**States:** Empty → icon loop (stops after 20 s)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Archived chats  (`chats-archived`)
Chapter 11 · Chats · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Unarchive → back to inbox.  →  **Push navigation & back** (`push`)
- Swipe left → Delete.  →  **Swipe-to-act row** (`swipe-row`)
- Reached from the inbox ‘Archived (3)’ row.

**Motion on this screen:** Push navigation & back (`push`), Swipe-to-act row (`swipe-row`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Chats · swipe right and hold  (`chat-swipe-actions`)
Chapter 11 · Chats · kind: gesture · motion tier: Standard

**Enter:** `gesture-driven` — tracked 1:1 with the finger; release uses SP.smooth with velocity carry-over
**Exit:** `gesture-release` — reverse gesture

**Interactions → motion**
- Pin → chat jumps to the top (max 3).  →  **Press, toggle & chip** (`press`)
- Read / Unread → toggles the dot.  →  **Press, toggle & chip** (`press`)
- Archive → leaves inbox.  →  **Press, toggle & chip** (`press`)
- Hold → context menu.  →  **Bottom sheet (detents + drag)** (`sheet`)

**Motion on this screen:** Press, toggle & chip (`press`), Bottom sheet (detents + drag) (`sheet`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Chats · search results and nothing found  (`chats-search`)
Chapter 11 · Chats · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Result → opens at that message.  →  **Press, toggle & chip** (`press`)
- New chat → New chat (119) (chat-new, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)

**Motion on this screen:** Press, toggle & chip (`press`), Bottom sheet (detents + drag) (`sheet`)

**States:** Empty → icon loop (stops after 20 s)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Message request · read before you accept  (`request-open`)
Chapter 11 · Chats · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Accept → chat opens, sender gets ‘accepted’.  →  **Press, toggle & chip** (`press`)
- Delete → request removed.  →  **Press, toggle & chip** (`press`)
- Block / Report → confirm.  →  **Modal / alert** (`modal`)
- Read receipts are off until accepted.

**Motion on this screen:** Press, toggle & chip (`press`), Modal / alert (`modal`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Chat info · one person  (`chat-info`)
Chapter 11 · Chats · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Media, links and files → Media screen (chat-media, push).  →  **Push navigation & back** (`push`)
- Starred messages → Starred (starred, push).  →  **Push navigation & back** (`push`)
- Mute → time picker (8 h / 1 week / always).  →  **Bottom sheet (detents + drag)** (`sheet`)
- Block / Report → confirm.  →  **Modal / alert** (`modal`)
- View profile → Someone’s profile (profile-other, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Push navigation & back (`push`), Bottom sheet (detents + drag) (`sheet`), Modal / alert (`modal`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Search inside one chat  (`chat-search-in`)
Chapter 11 · Chats · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- ↑ ↓ → previous / next match.  →  **Press, toggle & chip** (`press`)
- Cancel → closes.  →  **Push navigation & back** (`push`)
- Date jump → calendar.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`), Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Chat info · media, links and files  (`chat-media`)
Chapter 11 · Chats · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Photo → viewer (photo-viewer, push).  →  **Push navigation & back** (`push`)
- Link → ‘Leaving GSU Connect’ (leaving-app, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)
- File → opens it.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Push navigation & back (`push`), Bottom sheet (detents + drag) (`sheet`), Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Starred messages  (`starred`)
Chapter 11 · Chats · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Tap → jumps to the message.  →  **Press, toggle & chip** (`press`)
- Swipe → Unstar.  →  **Swipe-to-act row** (`swipe-row`)

**Motion on this screen:** Press, toggle & chip (`press`), Swipe-to-act row (`swipe-row`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Chats · swipe actions  (`chats-swipe`)
Chapter 11 · Chats · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Message requests  (`chat-requests`)
Chapter 11 · Chats · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### New chat  (`chat-new`)
Chapter 11 · Chats · kind: sheet · motion tier: Standard

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### New group  (`group-new`)
Chapter 11 · Chats · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Add members → People picker (group-pick, push).  →  **Push navigation & back** (`push`)
- Create → Group chat (chat-group, push).  →  **Push navigation & back** (`push`)
- Class groups are created automatically for each course.

**Motion on this screen:** Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Chat thread  (`chat-thread`)
Chapter 11 · Chats · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Swipe a bubble right → Reply.  →  **Swipe-to-act row** (`swipe-row`)
- Long-press → Message menu (chat-menu, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)
- + → Attach (chat-attach, sheet). Mic → Voice note (chat-voice, push).  →  **Bottom sheet (detents + drag)** (`sheet`)
- Header avatar → Profile (profile-other, push). Phone → Call (chat-call, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Swipe-to-act row (`swipe-row`), Bottom sheet (detents + drag) (`sheet`), Push navigation & back (`push`)

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Chat · typing  (`chat-typing`)
Chapter 11 · Chats · kind: state · motion tier: Standard

**Enter:** `state-swap` — in place: old content opacity → 0 (120 ms), new content 0 → 1 + y 6 → 0 (200 ms). Height animates with layout, SP.smooth
**Exit:** `state-swap` — same

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Message menu (long-press)  (`chat-menu`)
Chapter 11 · Chats · kind: sheet · motion tier: Standard

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Message menu · your message  (`msg-menu-mine`)
Chapter 11 · Chats · kind: gesture · motion tier: Standard

**Enter:** `gesture-driven` — tracked 1:1 with the finger; release uses SP.smooth with velocity carry-over
**Exit:** `gesture-release` — reverse gesture

**Interactions → motion**
- Edit → composer with the text, ‘Edited’ label after.  →  **Press, toggle & chip** (`press`)
- Info → Message info (msg-info, push).  →  **Push navigation & back** (`push`)
- Delete → Delete for me / everyone (delete-msg, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)
- Star → gold star on the bubble.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`), Push navigation & back (`push`), Bottom sheet (detents + drag) (`sheet`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Message menu · someone else’s message  (`msg-menu-other`)
Chapter 11 · Chats · kind: gesture · motion tier: Standard

**Enter:** `gesture-driven` — tracked 1:1 with the finger; release uses SP.smooth with velocity carry-over
**Exit:** `gesture-release` — reverse gesture

**Interactions → motion**
- Report → Report a message (chat-report, push).  →  **Push navigation & back** (`push`)
- Delete for me → removes only on your phone.  →  **Press, toggle & chip** (`press`)
- Reply, Copy, Forward, Star as usual.

**Motion on this screen:** Push navigation & back (`push`), Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Delete message · for me or for everyone  (`delete-msg`)
Chapter 11 · Chats · kind: sheet · motion tier: Standard

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Delete for everyone → bubble becomes ‘You deleted this message’.  →  **Press, toggle & chip** (`press`)
- Delete for me → vanishes on your phone only.  →  **Press, toggle & chip** (`press`)
- Cancel → closes.  →  **Bottom sheet (detents + drag)** (`sheet`)

**Motion on this screen:** Press, toggle & chip (`press`), Bottom sheet (detents + drag) (`sheet`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Deleted message bubble  (`msg-deleted`)
Chapter 11 · Chats · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Tap → nothing (can’t be restored).
- Receiver sees ‘This message was deleted’.

**Motion on this screen:** —

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Message info · who has read it  (`msg-info`)
Chapter 11 · Chats · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Read by → people list.  →  **Press, toggle & chip** (`press`)
- Delivered to → remaining.  →  **Press, toggle & chip** (`press`)
- Close → back.  →  **Push navigation & back** (`push`)

**Motion on this screen:** Press, toggle & chip (`press`), Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Forward · choose chats  (`forward-pick`)
Chapter 11 · Chats · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Tick chats → Send (n).  →  **Press, toggle & chip** (`press`)
- Search → filters.  →  **Press, toggle & chip** (`press`)
- Sent → toast ‘Forwarded to 3 chats’.  →  **Toast & banner** (`toast`)

**Motion on this screen:** Press, toggle & chip (`press`), Toast & banner (`toast`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Reactions · all emoji and who reacted  (`reactions-all`)
Chapter 11 · Chats · kind: gesture · motion tier: Standard

**Enter:** `gesture-driven` — tracked 1:1 with the finger; release uses SP.smooth with velocity carry-over
**Exit:** `gesture-release` — reverse gesture

**Interactions → motion**
- Pick an emoji → reacts.  →  **Reaction tray + landing** (`reactions`)
- Tap your own reaction → removes it.  →  **Reaction tray + landing** (`reactions`)

**Motion on this screen:** Reaction tray + landing (`reactions`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Emoji and sticker keyboard  (`emoji-keyboard`)
Chapter 11 · Chats · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Emoji → types into composer.  →  **Press, toggle & chip** (`press`)
- Stickers → sends immediately.  →  **Send, bubble & ticks** (`send`)
- ABC → back to letters.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`), Send, bubble & ticks (`send`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Send a photo or video · preview  (`send-photo`)
Chapter 11 · Chats · kind: route · motion tier: Standard · always dark

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- View once → ① badge; disappears after opened.  →  **Press, toggle & chip** (`press`)
- Caption → text under the media.  →  **Press, toggle & chip** (`press`)
- Send → bubble with progress ring.  →  **Upload progress → check** (`upload`)

**Motion on this screen:** Press, toggle & chip (`press`), Upload progress → check (`upload`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Open a photo, video or view-once photo  (`photo-viewer`)
Chapter 11 · Chats · kind: route · motion tier: Standard · always dark

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Swipe down → close.  →  **Push navigation & back** (`push`)
- Save / Forward (not on view-once).
- View-once opened → ‘Opened’ in the chat.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Push navigation & back (`push`), Press, toggle & chip (`press`)

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Files and location in the chat  (`send-file-loc`)
Chapter 11 · Chats · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- File bubble → opens.  →  **Press, toggle & chip** (`press`)
- Location card → Campus map (151) (campus-map, push).  →  **Push navigation & back** (`push`)
- Sending progress → ring; failure shows ‘Not sent’.  →  **Upload progress → check** (`upload`)

**Motion on this screen:** Press, toggle & chip (`press`), Push navigation & back (`push`), Upload progress → check (`upload`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Poll in a chat · make and vote  (`chat-poll-make`)
Chapter 11 · Chats · kind: sheet · motion tier: Standard

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Create → poll bubble.  →  **Send, bubble & ticks** (`send`)
- Tap an option → vote.  →  **Poll fill & count** (`poll`)
- End poll → result frozen.  →  **Poll fill & count** (`poll`)

**Motion on this screen:** Send, bubble & ticks (`send`), Poll fill & count (`poll`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Contact and event in a chat  (`chat-contact-event`)
Chapter 11 · Chats · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Contact → Save to phone / View profile.  →  **Press, toggle & chip** (`press`)
- Event → Event detail (179) (event-detail, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Press, toggle & chip (`press`), Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Voice note · locked, listen first, playing  (`voice-locked`)
Chapter 11 · Chats · kind: gesture · motion tier: Standard

**Enter:** `gesture-driven` — tracked 1:1 with the finger; release uses SP.smooth with velocity carry-over
**Exit:** `gesture-release` — reverse gesture

**Interactions → motion**
- Lock → recording continues without holding.  →  **Voice note & audio** (`voice`)
- Stop → preview with Send / Delete.  →  **Press, toggle & chip** (`press`)
- Speed chip in the bubble.
- View once → ① on the send button.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Voice note & audio (`voice`), Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Bubbles · reply, forwarded, edited and link  (`bubble-types`)
Chapter 11 · Chats · kind: variant · motion tier: Standard

**Enter:** `in-place` — no navigation. A component variant: change with 200 ms cross-fade or layout spring
**Exit:** `in-place` — none

**Interactions → motion**
- Tap a quote → jumps to the original.  →  **Press, toggle & chip** (`press`)
- Edited → shows time of edit.  →  **Press, toggle & chip** (`press`)
- Link card → ‘Leaving GSU Connect’ (leaving-app, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)

**Motion on this screen:** Press, toggle & chip (`press`), Bottom sheet (detents + drag) (`sheet`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Message not sent  (`msg-not-sent`)
Chapter 11 · Chats · kind: state · motion tier: Standard

**Enter:** `state-swap` — in place: old content opacity → 0 (120 ms), new content 0 → 1 + y 6 → 0 (200 ms). Height animates with layout, SP.smooth
**Exit:** `state-swap` — same

**Interactions → motion**
- Try again → resend.  →  **Press, toggle & chip** (`press`)
- Delete → removes it.  →  **Press, toggle & chip** (`press`)
- Offline → clock icon, ‘Waiting for network’ banner.  →  **Toast & banner** (`toast`)

**Motion on this screen:** Press, toggle & chip (`press`), Toast & banner (`toast`)

**States:** Error → Shake once + inline message (Still tier: no shake); Success → Stamp (check draws 280 ms)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### New messages line, ‘Latest’ button and loading older messages  (`chat-new-msgs`)
Chapter 11 · Chats · kind: state · motion tier: Standard

**Enter:** `state-swap` — in place: old content opacity → 0 (120 ms), new content 0 → 1 + y 6 → 0 (200 ms). Height animates with layout, SP.smooth
**Exit:** `state-swap` — same

**Interactions → motion**
- Line → disappears after you read.  →  **Press, toggle & chip** (`press`)
- ↓ button → scrolls to the bottom.  →  **Press, toggle & chip** (`press`)
- Top spinner → loads 50 older.  →  **Skeleton → content (stagger)** (`skeleton`)

**Motion on this screen:** Press, toggle & chip (`press`), Skeleton → content (stagger) (`skeleton`)

**States:** Loading → Skeleton → content stagger (wait 150 ms before showing it)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Group · mention someone  (`group-mention`)
Chapter 11 · Chats · kind: state · motion tier: Standard

**Enter:** `state-swap` — in place: old content opacity → 0 (120 ms), new content 0 → 1 + y 6 → 0 (200 ms). Height animates with layout, SP.smooth
**Exit:** `state-swap` — same

**Interactions → motion**
- Tap a member → inserts @name highlighted.  →  **Press, toggle & chip** (`press`)
- Mentions only mode → Chat notifications (214) (settings-notifs-chats, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Press, toggle & chip (`press`), Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### New group · choose people  (`group-pick`)
Chapter 11 · Chats · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Tick people → chips.  →  **Press, toggle & chip** (`press`)
- Next → Group name, photo and who can join (group-setup, push).  →  **Push navigation & back** (`push`)
- Search → connections first.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`), Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### New group · name, photo and who can join  (`group-setup`)
Chapter 11 · Chats · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Create → the new group chat opens (127).  →  **Press, toggle & chip** (`press`)
- Who can add → Admins only / Everyone.  →  **Press, toggle & chip** (`press`)
- Invite link → shareable link or QR.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### New class group  (`class-group-new`)
Chapter 11 · Chats · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Pick course → CSC 301.  →  **Press, toggle & chip** (`press`)
- Create → class room opens (129).  →  **Press, toggle & chip** (`press`)
- Only class reps and lecturers see this button.

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Group info · edit, add people, member menu and mute time  (`group-info-edit`)
Chapter 11 · Chats · kind: sheet · motion tier: Standard

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Edit → name and photo.  →  **Press, toggle & chip** (`press`)
- Member row → Make admin · Remove · Message.  →  **Press, toggle & chip** (`press`)
- Who can write → admins only or all.  →  **Press, toggle & chip** (`press`)
- Mute → time picker.  →  **Bottom sheet (detents + drag)** (`sheet`)

**Motion on this screen:** Press, toggle & chip (`press`), Bottom sheet (detents + drag) (`sheet`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Group · member menu  (`group-member-menu`)
Chapter 11 · Chats · kind: sheet · motion tier: Standard

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Make admin → toast.  →  **Toast & banner** (`toast`)
- Remove from group → confirm.  →  **Modal / alert** (`modal`)
- Message → Chat thread (chat-thread, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Toast & banner (`toast`), Modal / alert (`modal`), Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Mute · choose how long  (`mute-times`)
Chapter 11 · Chats · kind: sheet · motion tier: Standard

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Pick a time → toast ‘Muted for 8 hours’.  →  **Toast & banner** (`toast`)
- ‘Allow mentions’ keeps @you alerts.

**Motion on this screen:** Toast & banner (`toast`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Leave group · confirm  (`leave-group`)
Chapter 11 · Chats · kind: sheet · motion tier: Standard

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Leave → toast, back to Chats.  →  **Toast & banner** (`toast`)
- Class rooms: ‘You’re in this room because you registered CSC 301’.

**Motion on this screen:** Toast & banner (`toast`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Course rooms · how students get in  (`join-class-room`)
Chapter 11 · Chats · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Request to join → class rep approves (285).  →  **Press, toggle & chip** (`press`)
- Already in? Courses filter in Chats (chats-unread).
- Rooms made by course can’t be left.

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Official channel · office writes, students read  (`official-channel`)
Chapter 11 · Chats · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Ask a question → Message the office.  →  **Press, toggle & chip** (`press`)
- React → one of 5 safe reactions.  →  **Reaction tray + landing** (`reactions`)
- Mute → keeps official notices in the Notices tab.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`), Reaction tray + landing (`reactions`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Class chat · info, ‘Seen by’ list and pinned message  (`class-chat-extras`)
Chapter 11 · Chats · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Seen by → list with names.  →  **Press, toggle & chip** (`press`)
- Pinned → full text, Unpin (admins).  →  **Press, toggle & chip** (`press`)
- Info → course page (137) (course-page, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Press, toggle & chip (`press`), Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Blocked chat · cannot write  (`chat-blocked`)
Chapter 11 · Chats · kind: state · motion tier: Still (safety)

**Enter:** `state-swap` — in place: old content opacity → 0 (120 ms), new content 0 → 1 + y 6 → 0 (200 ms). Height animates with layout, SP.smooth
**Exit:** `state-swap` — same

**Interactions → motion**
- Unblock → composer returns.  →  **Press, toggle & chip** (`press`)
- Blocked people can’t see you online or your posts.

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Still (safety): opacity only, 180 ms. No movement, no bounce, no shake, no confetti.. Longest animation 180 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### You can’t message this person  (`cant-message`)
Chapter 11 · Chats · kind: trigger · motion tier: Standard

**Enter:** `system-takeover` — opacity 0 → 1 · 240 ms. No slide, no illustration loops
**Exit:** `fade-out` — opacity → 0 · 180 ms

**Interactions → motion**
- Connect → sends a connect request.  →  **Send, bubble & ticks** (`send`)
- Learn why → Privacy settings (settings-privacy, push).  →  **Push navigation & back** (`push`)
- Under-18 rule can’t be bypassed.

**Motion on this screen:** Send, bubble & ticks (`send`), Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Report a person, a message or a group  (`chat-report`)
Chapter 11 · Chats · kind: route · motion tier: Still (safety)

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Reasons → same list as posts.  →  **Press, toggle & chip** (`press`)
- Include last 5 messages → on by default.  →  **Press, toggle & chip** (`press`)
- Also block → optional.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Still (safety): opacity only, 180 ms. No movement, no bounce, no shake, no confetti.. Longest animation 180 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Chat privacy · not end-to-end encrypted  (`chat-privacy`)
Chapter 11 · Chats · kind: route · motion tier: Still (safety)

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Read the Privacy policy → Privacy (settings-privacy, push).  →  **Push navigation & back** (`push`)
- Report process → How moderation works (221) (moderation-how, push).  →  **Push navigation & back** (`push`)
- Disappearing messages are a later feature.

**Motion on this screen:** Push navigation & back (`push`)

**Tier rule:** Still (safety): opacity only, 180 ms. No movement, no bounce, no shake, no confetti.. Longest animation 180 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### New chat with no messages, and chat didn’t load  (`chat-empty-fail`)
Chapter 11 · Chats · kind: state · motion tier: Standard

**Enter:** `state-swap` — in place: old content opacity → 0 (120 ms), new content 0 → 1 + y 6 → 0 (200 ms). Height animates with layout, SP.smooth
**Exit:** `state-swap` — same

**Interactions → motion**
- Starter chips → fills the composer.  →  **Press, toggle & chip** (`press`)
- Try again → reloads.  →  **Skeleton → content (stagger)** (`skeleton`)

**Motion on this screen:** Press, toggle & chip (`press`), Skeleton → content (stagger) (`skeleton`)

**States:** Empty → icon loop (stops after 20 s); Error → Shake once + inline message (Still tier: no shake)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Swipe to reply  (`chat-reply`)
Chapter 11 · Chats · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Voice note recording  (`chat-voice`)
Chapter 11 · Chats · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Attach menu  (`chat-attach`)
Chapter 11 · Chats · kind: sheet · motion tier: Standard

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Group chat  (`chat-group`)
Chapter 11 · Chats · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Group info  (`group-info`)
Chapter 11 · Chats · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Course group · CSC 301  (`chat-course`)
Chapter 11 · Chats · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Pinned bar → full announcement.  →  **Press, toggle & chip** (`press`)
- ‘Seen by 62’ → read list for lecturer.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Voice call  (`chat-call`)
Chapter 11 · Chats · kind: route · motion tier: Standard · always dark

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Delete conversation  (`chat-delete`)
Chapter 11 · Chats · kind: sheet · motion tier: Standard

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Chats · empty  (`chats-empty`)
Chapter 11 · Chats · kind: state · motion tier: Standard

**Enter:** `state-swap` — in place: old content opacity → 0 (120 ms), new content 0 → 1 + y 6 → 0 (200 ms). Height animates with layout, SP.smooth
**Exit:** `state-swap` — same

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**States:** Empty → icon loop (stops after 20 s)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Anonymous chat · start  (`anon-chat-start`)
Chapter 11 · Chats · kind: sheet · motion tier: Standard

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Start anonymous chat → Anonymous chat (anon-chat-thread, push).  →  **Push navigation & back** (`push`)
- Not now → closes.  →  **Bottom sheet (detents + drag)** (`sheet`)
- Learn how anonymity works → explainer.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Push navigation & back (`push`), Bottom sheet (detents + drag) (`sheet`), Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Anonymous chat · thread  (`anon-chat-thread`)
Chapter 11 · Chats · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Header mask → Anonymous chat info (chat-info, push).  →  **Push navigation & back** (`push`)
- Three dots → End chat, Report, Reveal who I am (both must agree).  →  **Bottom sheet (detents + drag)** (`sheet`)
- Photos, voice and calls are off.
- Links are blocked.

**Motion on this screen:** Push navigation & back (`push`), Bottom sheet (detents + drag) (`sheet`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Call · incoming, ringing, missed, ended  (`call-incoming`)
Chapter 11 · Chats · kind: route · motion tier: Standard · always dark

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Accept / Decline.  →  **Press, toggle & chip** (`press`)
- Message → decline with a quick reply.  →  **Press, toggle & chip** (`press`)
- Missed → shows in the call list and Chats.  →  **Press, toggle & chip** (`press`)
- Off at launch: the call and video buttons are hidden.

**Motion on this screen:** Press, toggle & chip (`press`), Typing, presence & ringing (`typing`)

**States:** Error → Shake once + inline message (Still tier: no shake)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Calls · list, missed and failed  (`call-list`)
Chapter 11 · Chats · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Tap a row → call again.  →  **Press, toggle & chip** (`press`)
- ⓘ → Chat info (chat-info, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Press, toggle & chip (`press`), Push navigation & back (`push`)

**States:** Error → Shake once + inline message (Still tier: no shake)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Video call  (`video-call`)
Chapter 11 · Chats · kind: route · motion tier: Standard · always dark

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Camera off → avatar tile.  →  **Press, toggle & chip** (`press`)
- End → call summary in the chat.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.
