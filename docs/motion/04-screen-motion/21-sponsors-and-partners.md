# Chapter 21 · Sponsors & Partners
**Tier:** Standard. Allowed: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.

**Signature:** Sponsored content gets the same motion as organic content, nothing louder. Redeem uses the Stamp. Payments never bounce.

## Chapter rules
- Deal redeem: Stamp.
- Partner dashboards: charts draw once.
- Why am I seeing this: Sheet, no extra motion.

## Screens (12)

### Why am I seeing this?  (`sponsor-why`)
Chapter 21 · Sponsors & Partners · kind: sheet · motion tier: Standard

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Hide this ad → feed shows a short ‘Ad hidden · Undo’ line.  →  **Press, toggle & chip** (`press`)
- Report this ad → Report details (report-details, push).  →  **Push navigation & back** (`push`)
- See all deals → Deals near you (deals-list, push).  →  **Push navigation & back** (`push`)
- Targeting is only: on campus, department/hostel the partner chose.

**Motion on this screen:** Press, toggle & chip (`press`), Push navigation & back (`push`)

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Deal detail  (`deal-detail`)
Chapter 21 · Sponsors & Partners · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Show at counter → code refreshes every 60 s.  →  **Press, toggle & chip** (`press`)
- Directions → Campus map (campus-map, push).  →  **Push navigation & back** (`push`)
- Save → Saved deals (deals-list, push).  →  **Push navigation & back** (`push`)
- Report → Report details (report-details, push).  →  **Push navigation & back** (`push`)
- Share → Share sheet (share-sheet, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)

**Motion on this screen:** Press, toggle & chip (`press`), Push navigation & back (`push`), Bottom sheet (detents + drag) (`sheet`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Partner sign-up  (`sponsor-onboard`)
Chapter 21 · Sponsors & Partners · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Business details + owner phone. Category decides which filter chip it appears in.
- Upload a CAC certificate, shop photo or owner ID — any one.
- Submit → In review (usually under 24 h).  →  **Upload progress → check** (`upload`)

**Motion on this screen:** Upload progress → check (`upload`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Partner · in review  (`sponsor-submitted`)
Chapter 21 · Sponsors & Partners · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Edit details → back to the form.  →  **Push navigation & back** (`push`)
- Contact support → Help (settings-help, push).  →  **Push navigation & back** (`push`)
- When approved the partner lands on Partner home.

**Motion on this screen:** Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Partner home  (`sponsor-home`)
Chapter 21 · Sponsors & Partners · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Create deal → Deal builder (sponsor-create, push).  →  **Push navigation & back** (`push`)
- A campaign row → Campaign results (sponsor-results, push).  →  **Push navigation & back** (`push`)
- Scan to redeem → Redeem scanner (sponsor-redeem, push).  →  **Push navigation & back** (`push`)
- Account → Billing & receipts (business-billing, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Business · billing, receipts and problems  (`business-billing`)
Chapter 21 · Sponsors & Partners · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- View receipt → receipt page.  →  **Press, toggle & chip** (`press`)
- Payment failed → Try again or change card.  →  **Error shake & offline banner** (`shake`)
- Paused → Resume.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`), Error shake & offline banner (`shake`)

**States:** Error → Shake once + inline message (Still tier: no shake)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Deal builder  (`sponsor-create`)
Chapter 21 · Sponsors & Partners · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Audience: Whole campus, Department, Hostel, Level.  →  **Press, toggle & chip** (`press`)
- Budget slider shows estimated students reached.
- Preview → Preview & pay (sponsor-preview, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Press, toggle & chip (`press`), Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Deal preview  (`sponsor-preview`)
Chapter 21 · Sponsors & Partners · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Continue → Pay (sponsor-pay, push).  →  **Push navigation & back** (`push`)
- Edit → Deal builder (sponsor-create, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Pay for a deal  (`sponsor-pay`)
Chapter 21 · Sponsors & Partners · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Pay → processing → In review.  →  **Press, toggle & chip** (`press`)
- Failed payment shows a red banner with Try again.  →  **Error shake & offline banner** (`shake`)

**Motion on this screen:** Press, toggle & chip (`press`), Error shake & offline banner (`shake`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Deal sent for review  (`sponsor-paid`)
Chapter 21 · Sponsors & Partners · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Campaign results  (`sponsor-results`)
Chapter 21 · Sponsors & Partners · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Duplicate → Deal builder (sponsor-create, push).  →  **Push navigation & back** (`push`)
- Pause → confirm sheet.  →  **Bottom sheet (detents + drag)** (`sheet`)

**Motion on this screen:** Push navigation & back (`push`), Bottom sheet (detents + drag) (`sheet`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Redeem a deal (partner scans)  (`sponsor-redeem`)
Chapter 21 · Sponsors & Partners · kind: route · motion tier: Standard · always dark

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Scan success → Redeemed.  →  **Press, toggle & chip** (`press`)
- Already used → red state with the time it was used.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`)

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.
