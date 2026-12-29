# Chapter 13 · Class Check-in
**Tier:** Expressive. Allowed: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.

**Signature:** The Stamp lives here. A rotating code ring counts down; success stamps with a haptic; wrong code shakes once and clears.

## Chapter rules
- Rotating code ring depletes linearly over 20 s, last 5s turns amber and ticks.
- Success: Stamp (scale 1.35 → 1, rotate −8° → 0, ripple ring) + success haptic.
- Wrong code or GPS flag: Shake once, then calm explanation. Never red flash.

## Screens (16)

### Check-in · enter code  (`checkin-student`)
Chapter 13 · Class Check-in · kind: route · motion tier: Expressive

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Code rotates every 20 s on the lecturer’s screen.  →  **Progress ring + count** (`progress-ring`)
- Scan QR instead → camera (qr-scan, push).  →  **Push navigation & back** (`push`)
- Last box filled → auto submit.  →  **Upload progress → check** (`upload`)

**Motion on this screen:** Progress ring + count (`progress-ring`), Push navigation & back (`push`), Upload progress → check (`upload`)

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Check-in · no class now, already in, closed, no network  (`checkin-states`)
Chapter 13 · Class Check-in · kind: state · motion tier: Expressive

**Enter:** `state-swap` — in place: old content opacity → 0 (120 ms), new content 0 → 1 + y 6 → 0 (200 ms). Height animates with layout, SP.smooth
**Exit:** `state-swap` — same

**Interactions → motion**
- See my timetable → Timetable (timetable-day, push).  →  **Push navigation & back** (`push`)
- Closed → ‘Ask your lecturer’ (lect-ask, push).  →  **Push navigation & back** (`push`)
- Offline → code saved, banner explains.  →  **Toast & banner** (`toast`)

**Motion on this screen:** Push navigation & back (`push`), Toast & banner (`toast`)

**States:** Error → Shake once + inline message (Still tier: no shake); Success → Stamp (check draws 280 ms)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Check-in · ‘Why is this?’ explains the flag  (`checkin-why`)
Chapter 13 · Class Check-in · kind: route · motion tier: Expressive

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Ask lecturer to accept → sends a note, shows in Flagged list (159).  →  **Press, toggle & chip** (`press`)
- Turn on precise location → phone Settings.

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### My attendance · per course and per class  (`attendance-mine`)
Chapter 13 · Class Check-in · kind: route · motion tier: Expressive

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Course → class list.  →  **Press, toggle & chip** (`press`)
- Below 75% → shows how many more classes to attend.  →  **Press, toggle & chip** (`press`)
- Dispute → asks lecturer.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`)

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Lecturer · choose class and time  (`lect-class-pick`)
Chapter 13 · Class Check-in · kind: route · motion tier: Expressive

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Start session → live code (158) (checkin-lecturer-code, push).  →  **Push navigation & back** (`push`)
- Rotating code, GPS check → switches.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Push navigation & back (`push`), Press, toggle & chip (`press`)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Lecturer · Flagged and Absent lists  (`roster-flagged`)
Chapter 13 · Class Check-in · kind: route · motion tier: Expressive

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Accept → marks present.  →  **Press, toggle & chip** (`press`)
- Refuse → marks absent with a reason.  →  **Press, toggle & chip** (`press`)
- Add by hand → search students.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`)

**States:** Error → Shake once + inline message (Still tier: no shake); Success → Stamp (check draws 280 ms)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Lecturer · download list, one student and past sessions  (`attendance-export`)
Chapter 13 · Class Check-in · kind: route · motion tier: Expressive

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Download → system share sheet.
- Student → warn or shout-out.  →  **Press, toggle & chip** (`press`)
- Past sessions → each opens its report.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Check-in · success  (`checkin-success`)
Chapter 13 · Class Check-in · kind: route · motion tier: Expressive

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Check-in · wrong or expired code  (`checkin-wrong`)
Chapter 13 · Class Check-in · kind: route · motion tier: Expressive

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**States:** Error → Shake once + inline message (Still tier: no shake)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Check-in · outside class area  (`checkin-gps`)
Chapter 13 · Class Check-in · kind: route · motion tier: Expressive

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Check-in · lecturer start  (`checkin-lecturer-start`)
Chapter 13 · Class Check-in · kind: route · motion tier: Expressive

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Check-in · live code (lecturer)  (`checkin-lecturer-code`)
Chapter 13 · Class Check-in · kind: route · motion tier: Expressive

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Lecturer · end the session?  (`checkin-end-confirm`)
Chapter 13 · Class Check-in · kind: sheet · motion tier: Expressive

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- End now → Attendance summary (161) (checkin-summary, push).  →  **Push navigation & back** (`push`)
- Keep open → back to the live code.  →  **Bottom sheet (detents + drag)** (`sheet`)

**Motion on this screen:** Push navigation & back (`push`), Bottom sheet (detents + drag) (`sheet`)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Check-in · live roster  (`checkin-roster`)
Chapter 13 · Class Check-in · kind: route · motion tier: Expressive

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Check-in · projector mode  (`checkin-projector`)
Chapter 13 · Class Check-in · kind: route · motion tier: Expressive · always dark

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Attendance summary  (`checkin-summary`)
Chapter 13 · Class Check-in · kind: route · motion tier: Expressive

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.
