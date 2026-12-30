# Chapter 12 · Campus Hub
**Tier:** Standard. Allowed: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.

**Signature:** Utility dressed as content: cards rise in a stagger, rings and GPA numbers count up once, the Today header collapses into a compact bar.

## Chapter rules
- Today card: parallax 0.9x on scroll; header collapses at 64px.
- GPA ring and attendance ring draw once on first view, 700ms Calm ease.
- Timetable “now” marker pulses softly (opacity 0.6 ↔ 1, 2s).

## Screens (44)

### Campus · Today  (`campus-today`)
Chapter 12 · Campus Hub · kind: route · motion tier: Standard

**Enter:** `fade-through` — outgoing opacity 1 → 0 in 140 ms, then incoming 0 → 1 + scale 0.98 → 1 in 220 ms
**Exit:** `fade-through` — same, no slide

**Interactions → motion**
- Next-class card → Class detail (class-detail, push).  →  **Push navigation & back** (`push`)
- Tiles → their tools (live badges show unread / live state).  →  **Press, toggle & chip** (`press`)
- Deadlines list → Calendar (calendar-month, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Push navigation & back (`push`), Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Class radar · live class messages  (`class-radar`)
Chapter 12 · Campus Hub · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Post → radar sheet (class-radar-post, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)
- 👍 Confirm → count rises (3 confirms = trusted).  →  **Press, toggle & chip** (`press`)
- Lecturer/class rep post is marked Official.
- Clear → removes your post.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Bottom sheet (detents + drag) (`sheet`), Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Class radar · post, change or clear  (`class-radar-post`)
Chapter 12 · Campus Hub · kind: sheet · motion tier: Standard

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Pick a message → posts to everyone in the class.  →  **Press, toggle & chip** (`press`)
- Change → replaces yours.  →  **Press, toggle & chip** (`press`)
- Clear → removes yours.  →  **Press, toggle & chip** (`press`)
- Lecturers’ posts are labelled Official.

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Campus · Offline recovery  (`campus-offline`)
Chapter 12 · Campus Hub · kind: state · motion tier: Standard

**Enter:** `state-swap` — in place: old content opacity → 0 (120 ms), new content 0 → 1 + y 6 → 0 (200 ms). Height animates with layout, SP.smooth
**Exit:** `state-swap` — same

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**States:** Error → Shake once + inline message (Still tier: no shake)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Timetable · Day  (`timetable-day`)
Chapter 12 · Campus Hub · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Week switch → Week view (timetable-week, push).  →  **Push navigation & back** (`push`)
- Tap a class → Class detail (class-detail, push).  →  **Push navigation & back** (`push`)
- + → add class.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Push navigation & back (`push`), Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Timetable · add, edit and delete a class  (`class-add`)
Chapter 12 · Campus Hub · kind: sheet · motion tier: Standard

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Save → class appears on the day.  →  **Press, toggle & chip** (`press`)
- Import from class rep → picks the official class timetable (285).  →  **Press, toggle & chip** (`press`)
- Delete → ‘Delete this class?’ alert.  →  **Modal / alert** (`modal`)

**Motion on this screen:** Press, toggle & chip (`press`), Modal / alert (`modal`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Timetable · free day, empty and changed classes  (`timetable-free`)
Chapter 12 · Campus Hub · kind: state · motion tier: Standard

**Enter:** `state-swap` — in place: old content opacity → 0 (120 ms), new content 0 → 1 + y 6 → 0 (200 ms). Height animates with layout, SP.smooth
**Exit:** `state-swap` — same

**Interactions → motion**
- Add classes → Add a class (class-add, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)
- Moved → row shows new room in orange.  →  **Press, toggle & chip** (`press`)
- Cancelled → struck through with ‘Cancelled’ badge.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Bottom sheet (detents + drag) (`sheet`), Press, toggle & chip (`press`)

**States:** Empty → icon loop (stops after 20 s)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Calendar · month, events and deadlines  (`calendar-month`)
Chapter 12 · Campus Hub · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Day → list below the grid.  →  **Press, toggle & chip** (`press`)
- + → Add reminder / deadline (deadline-detail, push).  →  **Push navigation & back** (`push`)
- Add to phone calendar → system calendar sheet.

**Motion on this screen:** Press, toggle & chip (`press`), Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Deadline or assignment page  (`deadline-detail`)
Chapter 12 · Campus Hub · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Mark as done → strikes it from Today.  →  **Press, toggle & chip** (`press`)
- Remind me → 1 day · 1 hour before.  →  **Press, toggle & chip** (`press`)
- Class chat → Class room (129) (chat-course, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Press, toggle & chip (`press`), Push navigation & back (`push`)

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Exams · resolve a clash  (`exam-clash`)
Chapter 12 · Campus Hub · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Tap to resolve → this page.  →  **Press, toggle & chip** (`press`)
- Message exams office → chat with the office (267).  →  **Press, toggle & chip** (`press`)
- Mark resolved → clears the warning.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Timetable · Week  (`timetable-week`)
Chapter 12 · Campus Hub · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Class detail  (`class-detail`)
Chapter 12 · Campus Hub · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Class page · files and three-dot menu  (`class-page-menu`)
Chapter 12 · Campus Hub · kind: sheet · motion tier: Standard

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- File → opens it (notice-attachment, push).  →  **Push navigation & back** (`push`)
- Mute class → no class radar alerts.  →  **Press, toggle & chip** (`press`)
- Report → tells the class rep.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Push navigation & back (`push`), Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Notices  (`notices-list`)
Chapter 12 · Campus Hub · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Chip filter by office.  →  **Press, toggle & chip** (`press`)
- Row → Notice detail (notice-detail, push).  →  **Push navigation & back** (`push`)
- Bell on a source → follow/mute.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`), Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Notices · search, filter, follow and mute an office  (`notices-search`)
Chapter 12 · Campus Hub · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Search → results.  →  **Press, toggle & chip** (`press`)
- Follow office → bell fills.  →  **Connect tether** (`follow-tether`)
- Mute office → notices keep arriving silently.  →  **Press, toggle & chip** (`press`)
- Saved / Older → separate lists.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`), Connect tether (`follow-tether`)

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Notice · actions  (`notice-actions`)
Chapter 12 · Campus Hub · kind: sheet · motion tier: Standard

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- I have read this → counts toward the office’s read list (289).  →  **Press, toggle & chip** (`press`)
- Add deadline → Calendar (calendar-month, push).  →  **Push navigation & back** (`push`)
- Discuss → class chat.  →  **Press, toggle & chip** (`press`)
- Copy / Save → toast.  →  **Toast & banner** (`toast`)

**Motion on this screen:** Press, toggle & chip (`press`), Push navigation & back (`push`), Toast & banner (`toast`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Open the attached picture, PDF or Library file  (`notice-attachment`)
Chapter 12 · Campus Hub · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Download → saved offline (My files).  →  **Upload progress → check** (`upload`)
- Share → Share sheet (share-sheet, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)
- Page jump → thumbnails.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Upload progress → check (`upload`), Bottom sheet (detents + drag) (`sheet`), Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Emergency message · what a student sees  (`emergency-student`)
Chapter 12 · Campus Hub · kind: trigger · motion tier: Still (safety) · always dark

**Enter:** `system-takeover` — opacity 0 → 1 · 240 ms. No slide, no illustration loops
**Exit:** `fade-out` — opacity → 0 · 180 ms

**Interactions → motion**
- I’m safe → tells security you’ve seen it.  →  **Press, toggle & chip** (`press`)
- Call security → phone call.
- Can’t be dismissed for 5 seconds so it’s read.

**Motion on this screen:** Press, toggle & chip (`press`)

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Still (safety): opacity only, 180 ms. No movement, no bounce, no shake, no confetti.. Longest animation 180 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Notices I sent · waiting, approved, returned  (`my-submissions`)
Chapter 12 · Campus Hub · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Returned → Edit and send again.  →  **Press, toggle & chip** (`press`)
- Approved → read counts (289).
- Waiting → can cancel.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`)

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Notice detail  (`notice-detail`)
Chapter 12 · Campus Hub · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Past questions  (`pq-list`)
Chapter 12 · Campus Hub · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Past questions · one course  (`pq-course`)
Chapter 12 · Campus Hub · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Year → paper (141).  →  **Press, toggle & chip** (`press`)
- Verified → checked by a lecturer.  →  **The Stamp (check-in success)** (`stamp`)
- Upload → Upload a paper (146) (library-upload, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Press, toggle & chip (`press`), The Stamp (check-in success) (`stamp`), Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Past question · answers, votes and ‘marked correct’  (`pq-answers`)
Chapter 12 · Campus Hub · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Write an answer → composer.  →  **Press, toggle & chip** (`press`)
- ▲ ▼ → vote.  →  **Press, toggle & chip** (`press`)
- Marked correct → green tick (lecturer only).  →  **Press, toggle & chip** (`press`)
- Report → Report reasons (report-reasons, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Press, toggle & chip (`press`), Push navigation & back (`push`)

**States:** Error → Shake once + inline message (Still tier: no shake)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Past question · detail  (`pq-detail`)
Chapter 12 · Campus Hub · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### GPA calculator  (`gpa-calc`)
Chapter 12 · Campus Hub · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### GPA · add or change a course  (`gpa-add-course`)
Chapter 12 · Campus Hub · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Save → recalculates instantly.  →  **Press, toggle & chip** (`press`)
- Delete → removes the course.  →  **Press, toggle & chip** (`press`)
- Grade picker → A to F.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### GPA · all semesters, goal and saved history  (`gpa-history`)
Chapter 12 · Campus Hub · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Semester → course list.  →  **Press, toggle & chip** (`press`)
- Goal → edit target.  →  **Press, toggle & chip** (`press`)
- Share GPA card → Share pictures (share-pictures, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Press, toggle & chip (`press`), Push navigation & back (`push`)

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### GPA · result card  (`gpa-result`)
Chapter 12 · Campus Hub · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Study Library  (`library-home`)
Chapter 12 · Campus Hub · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Tabs: Notes · Past questions · Slides & books · Mine.  →  **Tab pill morph + bottom bar** (`tabs`)
- Course chips filter to one course.  →  **Press, toggle & chip** (`press`)
- File → Material detail. + (book-detail, push) → Upload.  →  **Push navigation & back** (`push`)
- ‘Past questions’ tab opens the full Past questions list.
- Search covers title, course code and uploader.

**Motion on this screen:** Tab pill morph + bottom bar (`tabs`), Press, toggle & chip (`press`), Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Material detail  (`book-detail`)
Chapter 12 · Campus Hub · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Download → saves for offline (shown in Mine).  →  **Upload progress → check** (`upload`)
- Save → adds to a Saved collection.  →  **Press, toggle & chip** (`press`)
- Share → Share sheet / class chat (share-sheet, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)
- ⋯ → Report (wrong course, copyright, wrong answers).  →  **Bottom sheet (detents + drag)** (`sheet`)
- ‘Ask uploader’ opens a chat request.

**Motion on this screen:** Upload progress → check (`upload`), Press, toggle & chip (`press`), Bottom sheet (detents + drag) (`sheet`)

**States:** Error → Shake once + inline message (Still tier: no shake)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Upload study material  (`library-upload`)
Chapter 12 · Campus Hub · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Choose file → system file picker.
- Type: Notes · Slides · Past question · Textbook · Assignment.  →  **Press, toggle & chip** (`press`)
- Upload → Sent for review (library-upload-done, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Press, toggle & chip (`press`), Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Upload sent  (`library-upload-done`)
Chapter 12 · Campus Hub · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### My files  (`library-mine`)
Chapter 12 · Campus Hub · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Tab: Uploads / Downloads.  →  **Tab pill morph + bottom bar** (`tabs`)
- Upload row → Material detail (Edit, Delete) (book-detail, push).  →  **Push navigation & back** (`push`)
- Swipe left → Remove from device.  →  **Swipe-to-act row** (`swipe-row`)

**Motion on this screen:** Tab pill morph + bottom bar (`tabs`), Push navigation & back (`push`), Swipe-to-act row (`swipe-row`)

**States:** Error → Shake once + inline message (Still tier: no shake)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### My files · space used and removing a file  (`offline-files`)
Chapter 12 · Campus Hub · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Remove → frees space.  →  **Press, toggle & chip** (`press`)
- Clear all → confirm.  →  **Modal / alert** (`modal`)
- Download quality → Data saver (settings-data, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Press, toggle & chip (`press`), Modal / alert (`modal`), Push navigation & back (`push`)

**States:** Error → Shake once + inline message (Still tier: no shake)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Focus timer  (`focus-timer`)
Chapter 12 · Campus Hub · kind: route · motion tier: Standard · always dark

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Focus · before, paused, finished, stop early, with a friend  (`focus-states`)
Chapter 12 · Campus Hub · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Start → countdown ring.  →  **Progress ring + count** (`progress-ring`)
- Pause → ring greys.  →  **Moment ring & gold notice ring** (`ring`)
- Stop early → confirm, keeps minutes studied.  →  **Modal / alert** (`modal`)
- Finished → points and streak.  →  **Ember streak flame** (`ember`)

**Motion on this screen:** Progress ring + count (`progress-ring`), Moment ring & gold notice ring (`ring`), Modal / alert (`modal`), Ember streak flame (`ember`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Campus Deals (partners)  (`deals-list`)
Chapter 12 · Campus Hub · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Deal → Deal detail (deal-detail, push).  →  **Push navigation & back** (`push`)
- ‘Own a business near GSU?’ → Partner sign-up (sponsor-onboard, push).  →  **Push navigation & back** (`push`)
- Filters: Food · Printing · Beauty · Tech · Transport.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Push navigation & back (`push`), Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Deals · code already used and offer ended  (`deal-states`)
Chapter 12 · Campus Hub · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- See similar → Campus Deals list (deals-list, push).  →  **Push navigation & back** (`push`)
- Used code can’t be shown again.

**Motion on this screen:** Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Campus map & directions  (`campus-map`)
Chapter 12 · Campus Hub · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Map · search, place page, where I am and location off  (`map-places`)
Chapter 12 · Campus Hub · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Place page → Directions (campus-map, push).  →  **Push navigation & back** (`push`)
- Where I am → centers the map.  →  **Press, toggle & chip** (`press`)
- Location off → shows the campus without the dot.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Push navigation & back (`push`), Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Offices and partners · list and office page  (`office-student`)
Chapter 12 · Campus Hub · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Ask for help → Request form (office-student-page, push).  →  **Push navigation & back** (`push`)
- Complaint or feedback → Complaint form (office-student-page, push).  →  **Push navigation & back** (`push`)
- Lost and found → list and post.  →  **Press, toggle & chip** (`press`)
- Message → chat.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Push navigation & back (`push`), Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Office page · request, complaint, lost and found  (`office-student-page`)
Chapter 12 · Campus Hub · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Send request → Request sent with tracking.  →  **Press, toggle & chip** (`press`)
- Anonymous complaint → identity hidden from the office.  →  **Veil (Anonymous mode)** (`veil`)
- Lost & found → browse, post, claim.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`), Veil (Anonymous mode) (`veil`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Study Library · tabs, one course, search and empty  (`library-states`)
Chapter 12 · Campus Hub · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Tab → filters the file list.  →  **Tab pill morph + bottom bar** (`tabs`)
- My file ⋯ → Edit / Delete.  →  **Bottom sheet (detents + drag)** (`sheet`)
- Removed file → reason + appeal.  →  **Press, toggle & chip** (`press`)
- Nothing found → ‘Upload it yourself’ (library-upload, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Tab pill morph + bottom bar (`tabs`), Bottom sheet (detents + drag) (`sheet`), Press, toggle & chip (`press`), Push navigation & back (`push`)

**States:** Empty → icon loop (stops after 20 s)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Timetable · Exams  (`timetable-exams`)
Chapter 12 · Campus Hub · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.
