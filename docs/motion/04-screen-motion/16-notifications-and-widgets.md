# Chapter 16 · Notifications & Widgets
**Tier:** Standard. Allowed: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.

**Signature:** New items slide in at the top with a 1.2s tint. Swipe to mark read / delete. Widgets and lock-screen pushes are static art, not animated.

## Chapter rules
- New notification row enters from the top with 1.2s accent tint.
- Mark all read: dots shrink to 0 with 20ms stagger.
- Lock-screen and widget frames are static, show them as reference only.

## Screens (12)

### Notifications  (`notifs`)
Chapter 16 · Notifications & Widgets · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Row → target (post, chat, notice).  →  **Press, toggle & chip** (`press`)
- Filter chips: All / Mentions / Official.  →  **Press, toggle & chip** (`press`)
- Gear → Notification settings (settings-notifs, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Press, toggle & chip (`press`), Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Notifications · other row types  (`notif-types`)
Chapter 16 · Notifications & Widgets · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Connection request → Accept / Decline inline.  →  **Connect tether** (`follow-tether`)
- Class moved → Class detail (class-detail, push).  →  **Push navigation & back** (`push`)
- Post removed → explanation + Appeal.  →  **Press, toggle & chip** (`press`)
- Swipe left → dismiss. ‘Mark all read’ top-right.  →  **Push navigation & back** (`push`)

**Motion on this screen:** Connect tether (`follow-tether`), Push navigation & back (`push`), Press, toggle & chip (`press`)

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Notifications · reply, vouch, reminders, results and trip rows  (`notif-rows-more`)
Chapter 16 · Notifications & Widgets · kind: variant · motion tier: Standard

**Enter:** `in-place` — no navigation. A component variant: change with 200 ms cross-fade or layout spring
**Exit:** `in-place` — none

**Interactions → motion**
- Row → opens its screen.  →  **Press, toggle & chip** (`press`)
- Swipe → dismiss.  →  **In-place variant** (`in-place`)
- Could not load → Try again at the bottom.  →  **Skeleton → content (stagger)** (`skeleton`)

**Motion on this screen:** Press, toggle & chip (`press`), In-place variant (`in-place`), Skeleton → content (stagger) (`skeleton`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Notifications · what each filter shows  (`notif-filters`)
Chapter 16 · Notifications & Widgets · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Mentions → @you only.  →  **Press, toggle & chip** (`press`)
- Official → notices from offices.  →  **Press, toggle & chip** (`press`)
- Connects → connect and connect-back rows.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`)

**States:** Empty → icon loop (stops after 20 s)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Vouch request (received)  (`vouch-request`)
Chapter 16 · Notifications & Widgets · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Confirm → the applicant moves up the review queue.  →  **Press, toggle & chip** (`press`)
- Decline → neutral message to the applicant.  →  **Press, toggle & chip** (`press`)
- Report → if the person is a stranger.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Notifications · empty  (`notifs-empty`)
Chapter 16 · Notifications & Widgets · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**States:** Empty → icon loop (stops after 20 s)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### iOS lock screen notifications  (`lockscreen`)
Chapter 16 · Notifications & Widgets · kind: route · motion tier: Standard · always dark

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Tap → deep link to Today / Notice / Streak.
- Long-press shows Check in / Snooze actions.

**Motion on this screen:** —

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Lock screen · Check in and Snooze  (`lockscreen-actions`)
Chapter 16 · Notifications & Widgets · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Check in → Checked in (needs Face ID if App Lock is on).  →  **Press, toggle & chip** (`press`)
- Snooze → Snoozed 10 min (lock-snoozed, push).  →  **Push navigation & back** (`push`)
- Open → Check-in (checkin-student, push).  →  **Push navigation & back** (`push`)
- Android: the same two buttons sit under the notification.

**Motion on this screen:** Press, toggle & chip (`press`), Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Lock screen · snoozed  (`lock-snoozed`)
Chapter 16 · Notifications & Widgets · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Undo → brings it back now.  →  **Press, toggle & chip** (`press`)
- Snooze length is fixed at 10 minutes.

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Home-screen widgets  (`widget`)
Chapter 16 · Notifications & Widgets · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Home-screen widgets · 2 new  (`widget-more`)
Chapter 16 · Notifications & Widgets · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Chats widget → opens that chat.  →  **Press, toggle & chip** (`press`)
- Clash widget → Clash hub (clash-hub, push).  →  **Push navigation & back** (`push`)
- Check-in widget (appears only when live) → Check-in (checkin-student, push).  →  **Push navigation & back** (`push`)
- All widgets refresh at least every 15 minutes and on every push.

**Motion on this screen:** Press, toggle & chip (`press`), Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Widget gallery & settings  (`widget-gallery`)
Chapter 16 · Notifications & Widgets · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Tap a widget → how to add it (long-press the home screen → +).  →  **Press, toggle & chip** (`press`)
- Toggle ‘Show message previews on widgets’ off for privacy.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.
