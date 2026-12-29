# Chapter 03 · Fill My Feed & Permissions
**Tier:** Standard. Allowed: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.

**Signature:** Choices feel instant (optimistic). Chips pop, the counter ring fills to 5, and “Feed ready” lands with one soft Spark.

## Chapter rules
- Chips: scale 0.94 → 1 Snappy on select, accent fill cross-fades 140ms.
- Counter ring: stroke-dashoffset tween 320ms per connection; at 5/5 ring pulses once.
- Permission screens use an illustration loop (Coach), never full-screen particles.

## Screens (12)

### Fill my feed 1 · Your courses  (`setup-courses`)
Chapter 03 · Fill My Feed & Permissions · kind: route · motion tier: Standard

**Enter:** `flow-step` — x: 24% → 0 + opacity 0 → 1 · 280 ms EASE.standard · progress bar width tweens 320 ms
**Exit:** `step-back` — mirror (x: −24%)

**Interactions → motion**
- Department row is read-only and comes from sign-up. ‘Wrong?’ → Edit profile (profile-edit, push).  →  **Push navigation & back** (`push`)
- Courses pre-ticked from your department + level. Untick any you don’t take.
- Hostel is optional and powers the Hostel tab in Clash and Trending.
- Continue → Interests (setup-interests, flow-step). Skip → Home with the default feed (home-foryou, fade-through).  →  **Flow step (multi-step forms)** (`flow-step`)

**Motion on this screen:** Push navigation & back (`push`), Flow step (multi-step forms) (`flow-step`), Fade-through (`fade-through`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Fill my feed 2 · Interests  (`setup-interests`)
Chapter 03 · Fill My Feed & Permissions · kind: route · motion tier: Standard

**Enter:** `flow-step` — x: 24% → 0 + opacity 0 → 1 · 280 ms EASE.standard · progress bar width tweens 320 ms
**Exit:** `step-back` — mirror (x: −24%)

**Interactions → motion**
- Pick at least 3 to continue.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Fill my feed 3 · Connect with people  (`setup-follow`)
Chapter 03 · Fill My Feed & Permissions · kind: route · motion tier: Standard

**Enter:** `flow-step` — x: 24% → 0 + opacity 0 → 1 · 280 ms EASE.standard · progress bar width tweens 320 ms
**Exit:** `step-back` — mirror (x: −24%)

**Interactions → motion**
- Connect button toggles instantly (optimistic).  →  **Connect tether** (`follow-tether`)
- Counter ring fills to 5.  →  **Progress ring + count** (`progress-ring`)

**Motion on this screen:** Connect tether (`follow-tether`), Progress ring + count (`progress-ring`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Fill my feed 4 · Notifications  (`setup-notifs`)
Chapter 03 · Fill My Feed & Permissions · kind: route · motion tier: Standard

**Enter:** `flow-step` — x: 24% → 0 + opacity 0 → 1 · 280 ms EASE.standard · progress bar width tweens 320 ms
**Exit:** `step-back` — mirror (x: −24%)

**Interactions → motion**
- Turn on → iOS permission alert.
- Not now keeps in-app badges only.

**Motion on this screen:** —

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Feed ready  (`setup-done`)
Chapter 03 · Fill My Feed & Permissions · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Open my feed → Home For You with a welcome toast (home-foryou, fade-through).  →  **Fade-through** (`fade-through`)

**Motion on this screen:** Fade-through (`fade-through`)

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Permission · Notifications  (`perm-push`)
Chapter 03 · Fill My Feed & Permissions · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Allow / Don’t Allow both continue the flow; we never block on denial.

**Motion on this screen:** —

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Permission · Camera  (`perm-camera`)
Chapter 03 · Fill My Feed & Permissions · kind: route · motion tier: Standard

**Enter:** `camera-up` — sheet-large from the bottom, no tab bar, viewfinder fades in after 120 ms
**Exit:** `sheet-dismiss` — drag-down or ✕, 260 ms

**Interactions → motion**
- Allow → live camera.  →  **Shutter → draft tray** (`shutter`)
- Denied → ‘Camera is off’ recovery state with Settings deep link.  →  **Error shake & offline banner** (`shake`)

**Motion on this screen:** Shutter → draft tray (`shutter`), Error shake & offline banner (`shake`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Permission · Photos  (`perm-photos`)
Chapter 03 · Fill My Feed & Permissions · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Allow → gallery picker (create-gallery, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)

**Motion on this screen:** Bottom sheet (detents + drag) (`sheet`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Permission · Location  (`perm-location`)
Chapter 03 · Fill My Feed & Permissions · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Allow While Using → Check-in (checkin-student, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Add to home screen (web app)  (`add-to-home`)
Chapter 03 · Fill My Feed & Permissions · kind: trigger · motion tier: Standard

**Enter:** `system-takeover` — opacity 0 → 1 · 240 ms. No slide, no illustration loops
**Exit:** `fade-out` — opacity → 0 · 180 ms

**Interactions → motion**
- Done → closes.  →  **System takeover** (`system-takeover`)
- Don’t show again → remembered on this phone.  →  **Press, toggle & chip** (`press`)
- Appears after the 2nd visit, never on first open.

**Motion on this screen:** System takeover (`system-takeover`), Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Notifications are off · turn them back on  (`perm-push-off`)
Chapter 03 · Fill My Feed & Permissions · kind: trigger · motion tier: Standard

**Enter:** `system-takeover` — opacity 0 → 1 · 240 ms. No slide, no illustration loops
**Exit:** `fade-out` — opacity → 0 · 180 ms

**Interactions → motion**
- Open Settings → phone Settings › GSU Connect › Notifications.
- Maybe later → banner hidden for 7 days.  →  **Toast & banner** (`toast`)

**Motion on this screen:** Toast & banner (`toast`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Microphone, photos and location refused  (`perm-denied-set`)
Chapter 03 · Fill My Feed & Permissions · kind: trigger · motion tier: Standard

**Enter:** `system-takeover` — opacity 0 → 1 · 240 ms. No slide, no illustration loops
**Exit:** `fade-out` — opacity → 0 · 180 ms

**Interactions → motion**
- Open Settings → phone Settings.
- Not now → feature stays off, nothing is lost.  →  **Press, toggle & chip** (`press`)
- Microphone and Photos have their own Allow box first (iPhone and Android).

**Motion on this screen:** Press, toggle & chip (`press`)

**States:** Error → Shake once + inline message (Still tier: no shake)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.
