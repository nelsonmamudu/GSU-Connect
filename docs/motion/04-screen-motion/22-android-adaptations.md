# Chapter 22 · Android adaptations
**Tier:** Standard. Allowed: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.

**Signature:** Same patterns, Material-flavoured edges: predictive back shrinks the page, the shade slides, dialogs scale from the centre.

## Chapter rules
- Predictive back: page scales to 0.9 and shifts 8px while the back gesture is held.
- Dialogs: scale 0.8 → 1 centre, 200ms standard.
- Notification shade: inline reply slides open with Smooth spring.

## Screens (5)

### Android · Fingerprint unlock  (`android-fingerprint`)
Chapter 22 · Android adaptations · kind: route · motion tier: Standard · Android

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Success → back to where you were.  →  **Push navigation & back** (`push`)
- Use PIN → device PIN.  →  **Press, toggle & chip** (`press`)
- Back gesture on the lock screen exits the app.

**Motion on this screen:** Push navigation & back (`push`), Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Android · Permission dialog  (`android-permission`)
Chapter 22 · Android adaptations · kind: sheet · motion tier: Standard · Android

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Don’t allow twice → ‘Open settings’ banner on the feature.  →  **Toast & banner** (`toast`)
- Android 13+: notifications permission asked after the value screen.

**Motion on this screen:** Toast & banner (`toast`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Android · Notification shade  (`android-notifs`)
Chapter 22 · Android adaptations · kind: route · motion tier: Standard · Android

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Reply inline → sends without opening the app.  →  **Press, toggle & chip** (`press`)
- Long-press → channel settings (Messages, Class, Notices, Nudges).
- Check-in alert has a ‘Check in’ action button.

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Android · Play Store update  (`android-update`)
Chapter 22 · Android adaptations · kind: route · motion tier: Standard · Android

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Android · refused permissions, back button, share and pickers  (`android-more`)
Chapter 22 · Android adaptations · kind: reference · motion tier: Standard · Android

**Enter:** `in-place` — no navigation. A component variant: change with 200 ms cross-fade or layout spring
**Exit:** `in-place` — none

**Interactions → motion**
- Back gesture → previous screen or ‘Press back again to exit’.  →  **Press, toggle & chip** (`press`)
- Photo picker → Android’s own.
- Must-update → Play Store.

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.
