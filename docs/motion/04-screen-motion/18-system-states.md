# Chapter 18 · System States
**Tier:** Quiet. Allowed: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.

**Signature:** Calm, honest, short. Offline banner slides down, errors fade in and shake once, maintenance and suspended screens are still.

## Chapter rules
- Offline banner slides down 220ms from the top safe area and pushes content.
- Toast: spring up from the bottom above the tab bar, 3s, swipe to dismiss.
- Maintenance / Update / Suspended: 240ms fade, no loop, no illustration motion.

## Screens (23)

### Offline (full screen)  (`state-offline`)
Chapter 18 · System States · kind: trigger · motion tier: Quiet

**Enter:** `system-takeover` — opacity 0 → 1 · 240 ms. No slide, no illustration loops
**Exit:** `fade-out` — opacity → 0 · 180 ms

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**States:** Empty → icon loop (stops after 20 s); Error → Shake once + inline message (Still tier: no shake)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Something went wrong  (`state-error`)
Chapter 18 · System States · kind: trigger · motion tier: Quiet

**Enter:** `system-takeover` — opacity 0 → 1 · 240 ms. No slide, no illustration loops
**Exit:** `fade-out` — opacity → 0 · 180 ms

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**States:** Error → Shake once + inline message (Still tier: no shake)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Slow network  (`state-slow`)
Chapter 18 · System States · kind: trigger · motion tier: Quiet

**Enter:** `system-takeover` — opacity 0 → 1 · 240 ms. No slide, no illustration loops
**Exit:** `fade-out` — opacity → 0 · 180 ms

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Maintenance  (`state-maintenance`)
Chapter 18 · System States · kind: trigger · motion tier: Quiet

**Enter:** `system-takeover` — opacity 0 → 1 · 240 ms. No slide, no illustration loops
**Exit:** `fade-out` — opacity → 0 · 180 ms

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Update required  (`state-update`)
Chapter 18 · System States · kind: trigger · motion tier: Quiet

**Enter:** `system-takeover` — opacity 0 → 1 · 240 ms. No slide, no illustration loops
**Exit:** `fade-out` — opacity → 0 · 180 ms

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Account suspended  (`state-blocked`)
Chapter 18 · System States · kind: trigger · motion tier: Still (safety)

**Enter:** `system-takeover` — opacity 0 → 1 · 240 ms. No slide, no illustration loops
**Exit:** `fade-out` — opacity → 0 · 180 ms

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Still (safety): opacity only, 180 ms. No movement, no bounce, no shake, no confetti.. Longest animation 180 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Too many attempts  (`state-ratelimit`)
Chapter 18 · System States · kind: trigger · motion tier: Quiet

**Enter:** `system-takeover` — opacity 0 → 1 · 240 ms. No slide, no illustration loops
**Exit:** `fade-out` — opacity → 0 · 180 ms

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**States:** Error → Shake once + inline message (Still tier: no shake)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Camera permission denied  (`state-camera-denied`)
Chapter 18 · System States · kind: trigger · motion tier: Quiet

**Enter:** `system-takeover` — opacity 0 → 1 · 240 ms. No slide, no illustration loops
**Exit:** `fade-out` — opacity → 0 · 180 ms

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**States:** Error → Shake once + inline message (Still tier: no shake)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Post not found  (`state-404`)
Chapter 18 · System States · kind: trigger · motion tier: Quiet

**Enter:** `system-takeover` — opacity 0 → 1 · 240 ms. No slide, no illustration loops
**Exit:** `fade-out` — opacity → 0 · 180 ms

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Toasts & banners  (`state-toasts`)
Chapter 18 · System States · kind: reference · motion tier: Quiet

**Enter:** `in-place` — no navigation. A component variant: change with 200 ms cross-fade or layout spring
**Exit:** `in-place` — none

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**States:** Error → Shake once + inline message (Still tier: no shake); Success → Stamp (check draws 280 ms)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Empty states library  (`state-empty-saved`)
Chapter 18 · System States · kind: reference · motion tier: Quiet

**Enter:** `in-place` — no navigation. A component variant: change with 200 ms cross-fade or layout spring
**Exit:** `in-place` — none

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**States:** Empty → icon loop (stops after 20 s); Success → Stamp (check draws 280 ms)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Chats · loading skeleton  (`state-skeleton-chat`)
Chapter 18 · System States · kind: state · motion tier: Quiet

**Enter:** `state-swap` — in place: old content opacity → 0 (120 ms), new content 0 → 1 + y 6 → 0 (200 ms). Height animates with layout, SP.smooth
**Exit:** `state-swap` — same

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**States:** Loading → Skeleton → content stagger (wait 150 ms before showing it)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Library · loading skeletons for every list  (`lib-loading`)
Chapter 18 · System States · kind: reference · motion tier: Quiet

**Enter:** `in-place` — no navigation. A component variant: change with 200 ms cross-fade or layout spring
**Exit:** `in-place` — none

**Interactions → motion**
- Shows after 300 ms of waiting, never flashes.
- Replaces spinners everywhere except buttons.

**Motion on this screen:** —

**States:** Loading → Skeleton → content stagger (wait 150 ms before showing it)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Library · could not load and offline, shared by every place  (`lib-errors`)
Chapter 18 · System States · kind: reference · motion tier: Quiet

**Enter:** `in-place` — no navigation. A component variant: change with 200 ms cross-fade or layout spring
**Exit:** `in-place` — none

**Interactions → motion**
- Inline error → Try again.  →  **Error shake & offline banner** (`shake`)
- Offline banner → shows cached content below it.  →  **Error shake & offline banner** (`shake`)
- Full-screen versions are the Offline (231) and Error (232) screens.

**Motion on this screen:** Error shake & offline banner (`shake`)

**States:** Error → Shake once + inline message (Still tier: no shake)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Library · form mistakes and buttons while they work  (`lib-forms`)
Chapter 18 · System States · kind: reference · motion tier: Quiet

**Enter:** `in-place` — no navigation. A component variant: change with 200 ms cross-fade or layout spring
**Exit:** `in-place` — none

**Interactions → motion**
- Error appears after the person leaves the field, not while typing.
- Buttons are disabled and show a spinner while working.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`)

**States:** Error → Shake once + inline message (Still tier: no shake); Success → Stamp (check draws 280 ms)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Library · every confirm box  (`lib-confirms`)
Chapter 18 · System States · kind: reference · motion tier: Quiet

**Enter:** `in-place` — no navigation. A component variant: change with 200 ms cross-fade or layout spring
**Exit:** `in-place` — none

**Interactions → motion**
- Red = destructive. Bold = the safe choice.
- Each opens from its own screen.

**Motion on this screen:** —

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Library · short messages with words and icons  (`lib-toasts`)
Chapter 18 · System States · kind: reference · motion tier: Quiet

**Enter:** `in-place` — no navigation. A component variant: change with 200 ms cross-fade or layout spring
**Exit:** `in-place` — none

**Interactions → motion**
- Undo appears on reversible ones.
- Errors stay until dismissed.

**Motion on this screen:** —

**States:** Error → Shake once + inline message (Still tier: no shake); Success → Stamp (check draws 280 ms)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Small update · downloading, restart and failed  (`update-progress`)
Chapter 18 · System States · kind: variant · motion tier: Quiet · Android

**Enter:** `in-place` — no navigation. A component variant: change with 200 ms cross-fade or layout spring
**Exit:** `in-place` — none

**Interactions → motion**
- Restart → relaunches.  →  **Press, toggle & chip** (`press`)
- Later → asks again tomorrow.  →  **Press, toggle & chip** (`press`)
- Failed → Try again.  →  **Error shake & offline banner** (`shake`)

**Motion on this screen:** Press, toggle & chip (`press`), Error shake & offline banner (`shake`)

**States:** Loading → Skeleton → content stagger (wait 150 ms before showing it); Error → Shake once + inline message (Still tier: no shake)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Feature switched off while you’re using it  (`feature-off`)
Chapter 18 · System States · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Back to Home → closes.  →  **Push navigation & back** (`push`)
- Your draft is saved until it returns.

**Motion on this screen:** Push navigation & back (`push`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Layouts · small phones, largest text, tablet and computer  (`lib-layouts`)
Chapter 18 · System States · kind: reference · motion tier: Quiet

**Enter:** `in-place` — no navigation. A component variant: change with 200 ms cross-fade or layout spring
**Exit:** `in-place` — none

**Interactions → motion**
- ≥ 900 px → three columns.  →  **Press, toggle & chip** (`press`)
- Largest text → rows grow, nothing is cut.  →  **Press, toggle & chip** (`press`)
- ≤ 340 px → tab labels hidden.

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Emails · code, reset, approved, not approved, reminder and more  (`outside-emails`)
Chapter 18 · System States · kind: reference · motion tier: Quiet

**Enter:** `in-place` — no navigation. A component variant: change with 200 ms cross-fade or layout spring
**Exit:** `in-place` — none

**Interactions → motion**
- Same layout for every email.
- Plain-text version always included.
- ‘From Kiluro’ in the footer.

**Motion on this screen:** —

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Website · front page, download, delete account and page not found  (`outside-website`)
Chapter 18 · System States · kind: reference · motion tier: Still (safety)

**Enter:** `in-place` — no navigation. A component variant: change with 200 ms cross-fade or layout spring
**Exit:** `in-place` — none

**Interactions → motion**
- Download → store pages.  →  **Press, toggle & chip** (`press`)
- Use on web → app.  →  **Press, toggle & chip** (`press`)
- Delete account page explains the 30-day rule.

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Still (safety): opacity only, 180 ms. No movement, no bounce, no shake, no confetti.. Longest animation 180 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Public safety page, app icon, Android splash and store pictures  (`outside-safety-icons`)
Chapter 18 · System States · kind: reference · motion tier: Still (safety)

**Enter:** `in-place` — no navigation. A component variant: change with 200 ms cross-fade or layout spring
**Exit:** `in-place` — none

**Interactions → motion**
- Icon → rounded square with the two rings.  →  **Press, toggle & chip** (`press`)
- Store pictures use the same 6 screens as the atlas.
- ‘from Kiluro’ wordmark at the bottom.

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Still (safety): opacity only, 180 ms. No movement, no bounce, no shake, no confetti.. Longest animation 180 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.
