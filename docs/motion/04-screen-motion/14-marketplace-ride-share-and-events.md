# Chapter 14 · Marketplace, Ride Share & Events
**Tier:** Standard. Allowed: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.

**Signature:** Listings morph from card to detail, tickets flip like passes, ride-fare split shows a number ticker. Money screens never bounce.

## Chapter rules
- Listing card → detail uses shared Morph on the photo (360ms).
- Ticket: Pass flip on drag, QR brightens to full on tap.
- Fare split: numbers tick when passengers change.
- Payment/confirm uses Stamp, no bounce.

## Screens (54)

### Marketplace  (`market-home`)
Chapter 14 · Marketplace, Ride Share & Events · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Card → Listing detail (market-listing, push).  →  **Push navigation & back** (`push`)
- + Sell → Create listing (market-sell, push).  →  **Push navigation & back** (`push`)
- Category chips filter.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Push navigation & back (`push`), Shared-element morph (`morph`), Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Market · search (typing and results)  (`market-search`)
Chapter 14 · Marketplace, Ride Share & Events · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Suggestion → Results (search-results, push).  →  **Push navigation & back** (`push`)
- Result → Listing detail (market-listing, push).  →  **Push navigation & back** (`push`)
- Filters → price, condition, hostel / gate.  →  **Press, toggle & chip** (`press`)
- Clear (x) → empties the field.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Push navigation & back (`push`), Shared-element morph (`morph`), Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Market · one category  (`market-category`)
Chapter 14 · Marketplace, Ride Share & Events · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Sort → Newest · Price low · Price high · Near me.  →  **Press, toggle & chip** (`press`)
- Filters → same sheet as search.  →  **Bottom sheet (detents + drag)** (`sheet`)
- Item → Listing detail (market-listing, push).  →  **Push navigation & back** (`push`)
- Back → Market (market-home, push-back).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Press, toggle & chip (`press`), Bottom sheet (detents + drag) (`sheet`), Push navigation & back (`push`), Shared-element morph (`morph`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Market · nothing found  (`market-nothing`)
Chapter 14 · Marketplace, Ride Share & Events · kind: state · motion tier: Standard

**Enter:** `state-swap` — in place: old content opacity → 0 (120 ms), new content 0 → 1 + y 6 → 0 (200 ms). Height animates with layout, SP.smooth
**Exit:** `state-swap` — same

**Interactions → motion**
- Clear filters → Results (search-results, push).  →  **Push navigation & back** (`push`)
- Post a request → Create listing (as a ‘Wanted’ item) (market-sell, push).  →  **Push navigation & back** (`push`)
- Notify me → alert when a match appears.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Push navigation & back (`push`), Press, toggle & chip (`press`)

**States:** Empty → icon loop (stops after 20 s)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Market · loading  (`market-loading`)
Chapter 14 · Marketplace, Ride Share & Events · kind: state · motion tier: Standard

**Enter:** `state-swap` — in place: old content opacity → 0 (120 ms), new content 0 → 1 + y 6 → 0 (200 ms). Height animates with layout, SP.smooth
**Exit:** `state-swap` — same

**Interactions → motion**
- Pull down → reload.  →  **Pull to refresh + end-of-feed jump (Tether)** (`pull`)
- No spinner; shimmer only.  →  **Skeleton → content (stagger)** (`skeleton`)
- Offline → Offline banner and last results.  →  **Toast & banner** (`toast`)

**Motion on this screen:** Pull to refresh + end-of-feed jump (Tether) (`pull`), Skeleton → content (stagger) (`skeleton`), Toast & banner (`toast`)

**States:** Loading → Skeleton → content stagger (wait 150 ms before showing it)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Listing detail  (`market-listing`)
Chapter 14 · Marketplace, Ride Share & Events · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Seller page  (`seller-page`)
Chapter 14 · Marketplace, Ride Share & Events · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Message → Chat (chat-thread, push).  →  **Push navigation & back** (`push`)
- Item → Listing detail (market-listing, push).  →  **Push navigation & back** (`push`)
- Three dots → Block, Report.  →  **Bottom sheet (detents + drag)** (`sheet`)
- Rating shows only after 3 sales.

**Motion on this screen:** Push navigation & back (`push`), Shared-element morph (`morph`), Bottom sheet (detents + drag) (`sheet`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Report an item  (`market-report-item`)
Chapter 14 · Marketplace, Ride Share & Events · kind: sheet · motion tier: Still (safety)

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Reason → Details → Sent.  →  **Press, toggle & chip** (`press`)
- Scam or fake → also hides the seller’s listings while reviewed.  →  **Press, toggle & chip** (`press`)
- Block seller → Confirm (block-confirm, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)

**Motion on this screen:** Press, toggle & chip (`press`), Bottom sheet (detents + drag) (`sheet`)

**Tier rule:** Still (safety): opacity only, 180 ms. No movement, no bounce, no shake, no confetti.. Longest animation 180 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Saved items  (`market-saved`)
Chapter 14 · Marketplace, Ride Share & Events · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Item → Listing detail (market-listing, push).  →  **Push navigation & back** (`push`)
- Heart → unsave.  →  **Spark like (double-tap)** (`spark-like`)
- Price drop shows a green tag and sends a push.

**Motion on this screen:** Push navigation & back (`push`), Shared-element morph (`morph`), Spark like (double-tap) (`spark-like`)

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Create listing  (`market-sell`)
Chapter 14 · Marketplace, Ride Share & Events · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### After Publish · waiting for review  (`market-waiting`)
Chapter 14 · Marketplace, Ride Share & Events · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- See my items → My items (market-mine, push).  →  **Push navigation & back** (`push`)
- Edit while waiting → Edit item (review restarts) (market-edit, push).  →  **Push navigation & back** (`push`)
- Cancel review → removes the listing.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Push navigation & back (`push`), Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### After Publish · your listing is live  (`market-live`)
Chapter 14 · Marketplace, Ride Share & Events · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Share → Share sheet (share-sheet, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)
- Boost → Boost options (market-boost, push).  →  **Push navigation & back** (`push`)
- Done → My items (market-mine, push-back).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Bottom sheet (detents + drag) (`sheet`), Push navigation & back (`push`)

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### After Publish · listing refused  (`market-refused`)
Chapter 14 · Marketplace, Ride Share & Events · kind: trigger · motion tier: Standard

**Enter:** `system-takeover` — opacity 0 → 1 · 240 ms. No slide, no illustration loops
**Exit:** `fade-out` — opacity → 0 · 180 ms

**Interactions → motion**
- Fix and resend → Edit item (market-edit, push).  →  **Push navigation & back** (`push`)
- I disagree → Appeal (Settings › Safety) (appeal-write, push).  →  **Push navigation & back** (`push`)
- Delete → removes the draft.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Push navigation & back (`push`), Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### My items · list  (`market-mine`)
Chapter 14 · Marketplace, Ride Share & Events · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Row → Edit item (market-edit, push).  →  **Push navigation & back** (`push`)
- + → Create listing (market-sell, push).  →  **Push navigation & back** (`push`)
- Sold tab → history with the sale price.  →  **Tab pill morph + bottom bar** (`tabs`)
- Empty tab → ‘Nothing here yet’.  →  **Empty-state icon loop** (`empty`)

**Motion on this screen:** Push navigation & back (`push`), Tab pill morph + bottom bar (`tabs`), Empty-state icon loop (`empty`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### My items · edit one item  (`market-edit`)
Chapter 14 · Marketplace, Ride Share & Events · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Save → My items (market-mine, push).  →  **Push navigation & back** (`push`)
- Mark as sold → Sold sheet (market-sold-sheet, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)
- Boost → Boost options (market-boost, push).  →  **Push navigation & back** (`push`)
- Remove listing → Confirm (market-remove-confirm, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)

**Motion on this screen:** Push navigation & back (`push`), Bottom sheet (detents + drag) (`sheet`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### My items · mark as sold  (`market-sold-sheet`)
Chapter 14 · Marketplace, Ride Share & Events · kind: sheet · motion tier: Standard

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Pick a buyer → they get a rating request.  →  **Press, toggle & chip** (`press`)
- Sold outside GSU Connect → no rating.  →  **Press, toggle & chip** (`press`)
- Confirm → moves to Sold.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### My items · remove listing  (`market-remove-confirm`)
Chapter 14 · Marketplace, Ride Share & Events · kind: sheet · motion tier: Standard

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Remove → My items (market-mine, push).  →  **Push navigation & back** (`push`)
- Keep → Edit item (market-edit, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### My items · boost a listing  (`market-boost`)
Chapter 14 · Marketplace, Ride Share & Events · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Choose 1, 3 or 7 days → Pay → Boost running.  →  **Press, toggle & chip** (`press`)
- No refund once the boost has started.
- Boost shows a ‘Boosted’ tag.

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Not allowed to sell · under 18  (`market-cant-18`)
Chapter 14 · Marketplace, Ride Share & Events · kind: trigger · motion tier: Standard

**Enter:** `system-takeover` — opacity 0 → 1 · 240 ms. No slide, no illustration loops
**Exit:** `fade-out` — opacity → 0 · 180 ms

**Interactions → motion**
- Okay → Market (market-home, fade-out).  →  **System takeover** (`system-takeover`)
- Learn about safer defaults → explainer.  →  **Press, toggle & chip** (`press`)
- Turning 18 unlocks selling automatically.

**Motion on this screen:** System takeover (`system-takeover`), Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Not allowed to sell · not Verified yet  (`market-cant-unverified`)
Chapter 14 · Marketplace, Ride Share & Events · kind: trigger · motion tier: Standard

**Enter:** `system-takeover` — opacity 0 → 1 · 240 ms. No slide, no illustration loops
**Exit:** `fade-out` — opacity → 0 · 180 ms

**Interactions → motion**
- Get Verified → Verification request (settings-verify, push).  →  **Push navigation & back** (`push`)
- Not now → Market (market-home, push).  →  **Push navigation & back** (`push`)
- Approval pending → shows the queue position.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Push navigation & back (`push`), Press, toggle & chip (`press`)

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Ride share · Find a trip  (`rides-home`)
Chapter 14 · Marketplace, Ride Share & Events · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Destination chips filter trips.  →  **Press, toggle & chip** (`press`)
- Trip card → Trip details (rides-request, push).  →  **Push navigation & back** (`push`)
- Offer a trip → Offer form (rides-offer, push).  →  **Push navigation & back** (`push`)
- Tabs: Find · My trips · Requests.  →  **Tab pill morph + bottom bar** (`tabs`)
- Always starts at a GSU gate; the app never arranges rides within campus.

**Motion on this screen:** Press, toggle & chip (`press`), Push navigation & back (`push`), Tab pill morph + bottom bar (`tabs`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Ride share · type from and to  (`rides-where`)
Chapter 14 · Marketplace, Ride Share & Events · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- To field → suggestions: Gombe Town, Motor park, Airport, Other city.  →  **Press, toggle & chip** (`press`)
- Swap is disabled: trips always start at a gate.
- Find trips → Results or Nobody near.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`)

**States:** Empty → icon loop (stops after 20 s)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Ride share · nobody going that way yet  (`rides-nobody`)
Chapter 14 · Marketplace, Ride Share & Events · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Post my trip → Offer a trip (rides-offer, push).  →  **Push navigation & back** (`push`)
- Notify me → alert when a trip appears.  →  **Press, toggle & chip** (`press`)
- Change time → back to search.  →  **Push navigation & back** (`push`)

**Motion on this screen:** Push navigation & back (`push`), Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Ride share · request accepted  (`rides-accepted`)
Chapter 14 · Marketplace, Ride Share & Events · kind: trigger · motion tier: Standard

**Enter:** `system-takeover` — opacity 0 → 1 · 240 ms. No slide, no illustration loops
**Exit:** `fade-out` — opacity → 0 · 180 ms

**Interactions → motion**
- Open trip chat → Trip chat (rides-chat, push).  →  **Push navigation & back** (`push`)
- Meeting gate → Campus map (campus-map, push).  →  **Push navigation & back** (`push`)
- Leave trip → Confirm (rides-leave, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)
- A push sent: ‘Chidi accepted you’.

**Motion on this screen:** Push navigation & back (`push`), Bottom sheet (detents + drag) (`sheet`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Ride share · arrived  (`rides-arrived`)
Chapter 14 · Marketplace, Ride Share & Events · kind: trigger · motion tier: Standard

**Enter:** `system-takeover` — opacity 0 → 1 · 240 ms. No slide, no illustration loops
**Exit:** `fade-out` — opacity → 0 · 180 ms

**Interactions → motion**
- Pay my share → Pay (rides-pay, push).  →  **Push navigation & back** (`push`)
- Share ends automatically; live location stops.
- Report a problem → Report reasons (report-reasons, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Ride share · pay my share  (`rides-pay`)
Chapter 14 · Marketplace, Ride Share & Events · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Bank transfer → shows account to copy.  →  **Press, toggle & chip** (`press`)
- Cash → marks as ‘Paying cash’.  →  **Press, toggle & chip** (`press`)
- I’ve paid → Rate your trip (rides-rate, push).  →  **Push navigation & back** (`push`)
- Organiser confirms later; a dispute opens a report.

**Motion on this screen:** Press, toggle & chip (`press`), Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Ride share · Offer a trip  (`rides-offer`)
Chapter 14 · Marketplace, Ride Share & Events · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- From is fixed to a GSU gate (Main Gate / Back Gate / Hostel Gate).
- Cost: Split equally (default) or Fixed price per seat.  →  **Press, toggle & chip** (`press`)
- Publish → Trip live; requests arrive in Requests (rides-published, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Press, toggle & chip (`press`), Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Trip published  (`rides-published`)
Chapter 14 · Marketplace, Ride Share & Events · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Ride share · Join requests  (`rides-inbox`)
Chapter 14 · Marketplace, Ride Share & Events · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Accept → traveller joins the trip chat.  →  **Press, toggle & chip** (`press`)
- Decline → optional reason.  →  **Press, toggle & chip** (`press`)
- Profile peek → Profile (profile-other, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Press, toggle & chip (`press`), Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Trip details  (`rides-request`)
Chapter 14 · Marketplace, Ride Share & Events · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Request to join → Request sent (rides-requested, push).  →  **Push navigation & back** (`push`)
- Split fare ⓘ → Fare split sheet (rides-split, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)
- Organiser profile → Profile (profile-other, push).  →  **Push navigation & back** (`push`)
- Report → Report reasons (report-reasons, push).  →  **Push navigation & back** (`push`)
- Meeting point → Campus map (campus-map, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Push navigation & back (`push`), Bottom sheet (detents + drag) (`sheet`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Request sent  (`rides-requested`)
Chapter 14 · Marketplace, Ride Share & Events · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Trip · confirmed  (`rides-tracking`)
Chapter 14 · Marketplace, Ride Share & Events · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Open trip chat → Trip group chat (rides-chat, push).  →  **Push navigation & back** (`push`)
- Share trip → Share with a trusted contact (share-sheet, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)
- I’m at the gate → tells the group.  →  **Press, toggle & chip** (`press`)
- Leave trip → Leave confirmation (rides-leave, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)

**Motion on this screen:** Push navigation & back (`push`), Bottom sheet (detents + drag) (`sheet`), Press, toggle & chip (`press`)

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Trip chat  (`rides-chat`)
Chapter 14 · Marketplace, Ride Share & Events · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Pinned banner → Trip details (rides-request, push).  →  **Push navigation & back** (`push`)
- Location pin button shares a live location for 30 min.
- Everyone can mute or leave.

**Motion on this screen:** Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Split the fare  (`rides-split`)
Chapter 14 · Marketplace, Ride Share & Events · kind: sheet · motion tier: Standard

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Total cost is editable by the organiser.
- Each person marks themselves paid; the organiser can tick for others.
- Copy summary → clipboard for the chat.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Trip safety  (`rides-safety`)
Chapter 14 · Marketplace, Ride Share & Events · kind: sheet · motion tier: Still (safety)

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Share trip → system share sheet with a tracking link valid until the trip ends.
- Emergency → call campus security or the police.  →  **Press, toggle & chip** (`press`)
- Report a problem → Report reasons (report-reasons, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Press, toggle & chip (`press`), Push navigation & back (`push`)

**States:** Error → Shake once + inline message (Still tier: no shake)

**Tier rule:** Still (safety): opacity only, 180 ms. No movement, no bounce, no shake, no confetti.. Longest animation 180 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Leave this trip?  (`rides-leave`)
Chapter 14 · Marketplace, Ride Share & Events · kind: sheet · motion tier: Standard

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Leave → trip removed, organiser notified.  →  **Press, toggle & chip** (`press`)
- Within 3 h of departure the organiser sees ‘late cancel’.

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### How was the trip?  (`rides-rate`)
Chapter 14 · Marketplace, Ride Share & Events · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Thumbs up/down per person.  →  **Press, toggle & chip** (`press`)
- Report a problem → Report reasons (report-reasons, push).  →  **Push navigation & back** (`push`)
- Done → Ride share (rides-home, push-back).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Press, toggle & chip (`press`), Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Ride share · no trips yet  (`rides-empty`)
Chapter 14 · Marketplace, Ride Share & Events · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Notify me → Alert saved toast.  →  **Toast & banner** (`toast`)
- Offer a trip → Offer form (rides-offer, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Toast & banner (`toast`), Push navigation & back (`push`)

**States:** Empty → icon loop (stops after 20 s)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Events  (`events-home`)
Chapter 14 · Marketplace, Ride Share & Events · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Event detail & ticket  (`event-detail`)
Chapter 14 · Marketplace, Ride Share & Events · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Event · I’m going  (`event-going`)
Chapter 14 · Marketplace, Ride Share & Events · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Going / Interested / Can’t go.
- Group chat → Event group chat (chat-group, push).  →  **Push navigation & back** (`push`)
- Add to calendar → system sheet.

**Motion on this screen:** Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Ticket (QR)  (`event-ticket`)
Chapter 14 · Marketplace, Ride Share & Events · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Pay for a ticket  (`ticket-pay`)
Chapter 14 · Marketplace, Ride Share & Events · kind: sheet · motion tier: Standard

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Pay → Ticket (event-ticket, push).  →  **Push navigation & back** (`push`)
- Card declined → Payment failed (ticket-pay-failed, state-swap).  →  **State swap** (`state-swap`)
- Quantity − / + (max 4).  →  **Press, toggle & chip** (`press`)
- Promo code field opens a keyboard.

**Motion on this screen:** Push navigation & back (`push`), Shared-element morph (`morph`), State swap (`state-swap`), Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Pay for a ticket · payment failed  (`ticket-pay-failed`)
Chapter 14 · Marketplace, Ride Share & Events · kind: state · motion tier: Standard

**Enter:** `state-swap` — in place: old content opacity → 0 (120 ms), new content 0 → 1 + y 6 → 0 (200 ms). Height animates with layout, SP.smooth
**Exit:** `state-swap` — same

**Interactions → motion**
- Try again → Checkout (ticket-pay, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)
- Pay by bank transfer → Checkout (ticket-pay, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)
- Cancel → Event (event-detail, state-swap).  →  **State swap** (`state-swap`)

**Motion on this screen:** Bottom sheet (detents + drag) (`sheet`), State swap (`state-swap`)

**States:** Error → Shake once + inline message (Still tier: no shake)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Pay for a ticket · refund  (`ticket-refund`)
Chapter 14 · Marketplace, Ride Share & Events · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Request refund → Sent, 3 to 5 working days.  →  **Press, toggle & chip** (`press`)
- Status steps: Requested → Approved → Paid back.
- Not eligible shows the date the window closed.

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### My tickets · list  (`tickets-mine`)
Chapter 14 · Marketplace, Ride Share & Events · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Ticket → Ticket (QR) (event-ticket, push).  →  **Push navigation & back** (`push`)
- Past tab → used and cancelled tickets.  →  **Tab pill morph + bottom bar** (`tabs`)
- Hosting → Event owner page (event-owner, push).  →  **Push navigation & back** (`push`)
- Add to Wallet is on the ticket.

**Motion on this screen:** Push navigation & back (`push`), Shared-element morph (`morph`), Tab pill morph + bottom bar (`tabs`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### My tickets · a used ticket  (`ticket-used`)
Chapter 14 · Marketplace, Ride Share & Events · kind: state · motion tier: Standard

**Enter:** `state-swap` — in place: old content opacity → 0 (120 ms), new content 0 → 1 + y 6 → 0 (200 ms). Height animates with layout, SP.smooth
**Exit:** `state-swap` — same

**Interactions → motion**
- Back → Past tickets (tickets-mine, push).  →  **Push navigation & back** (`push`)
- Rate this event → short thumbs rating.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Push navigation & back (`push`), Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### My tickets · event cancelled  (`event-cancelled`)
Chapter 14 · Marketplace, Ride Share & Events · kind: state · motion tier: Standard

**Enter:** `state-swap` — in place: old content opacity → 0 (120 ms), new content 0 → 1 + y 6 → 0 (200 ms). Height animates with layout, SP.smooth
**Exit:** `state-swap` — same

**Interactions → motion**
- See refund → Refund (ticket-refund, push).  →  **Push navigation & back** (`push`)
- Remove from list → hides it.  →  **Press, toggle & chip** (`press`)
- The reason comes from the organiser.

**Motion on this screen:** Push navigation & back (`push`), Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Event owner · overview  (`event-owner`)
Chapter 14 · Marketplace, Ride Share & Events · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Guest list → Guest list (event-guests, push).  →  **Push navigation & back** (`push`)
- Scan tickets → Scanner (event-scan, push).  →  **Push navigation & back** (`push`)
- Edit → Edit event (event-edit, push).  →  **Push navigation & back** (`push`)
- Cancel event → Confirm (event-cancel-confirm, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)
- Share → Share sheet (share-sheet, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)

**Motion on this screen:** Push navigation & back (`push`), Bottom sheet (detents + drag) (`sheet`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Event owner · guest list  (`event-guests`)
Chapter 14 · Marketplace, Ride Share & Events · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Search → filter by name.  →  **Press, toggle & chip** (`press`)
- Filter chips: All · Checked in · Not yet.  →  **Press, toggle & chip** (`press`)
- Guest → profile.  →  **Press, toggle & chip** (`press`)
- Message all → notice to every guest.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Event owner · scan tickets at the door  (`event-scan`)
Chapter 14 · Marketplace, Ride Share & Events · kind: route · motion tier: Standard · always dark

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Valid → tick and name.  →  **Press, toggle & chip** (`press`)
- Already used → red with the time it was used.  →  **Press, toggle & chip** (`press`)
- Enter code by hand → keyboard for the 12-character code.  →  **Press, toggle & chip** (`press`)
- Torch → lights the camera.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Event owner · edit event  (`event-edit`)
Chapter 14 · Marketplace, Ride Share & Events · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Save → Event owner page, guests notified (event-owner, push).  →  **Push navigation & back** (`push`)
- Date / place / price show a ‘Guests will be told’ note.

**Motion on this screen:** Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Event owner · cancel the event  (`event-cancel-confirm`)
Chapter 14 · Marketplace, Ride Share & Events · kind: sheet · motion tier: Standard

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Cancel event → all guests notified, tickets refunded.  →  **Press, toggle & chip** (`press`)
- Keep event → Event owner page (event-owner, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Press, toggle & chip (`press`), Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Create an event  (`event-create`)
Chapter 14 · Marketplace, Ride Share & Events · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Cover photo, name, place, time.
- Visibility: Campus / Department / Invite-only.
- Publish → Event detail with share link (event-detail, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.
