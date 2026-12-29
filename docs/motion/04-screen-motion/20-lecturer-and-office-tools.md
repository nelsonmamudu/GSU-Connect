# Chapter 20 · Lecturer & Office Tools
**Tier:** Quiet. Allowed: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.

**Signature:** Teaching tools: poll bars fill live, read counts tick, announcements slide in. Quiet tier except the live poll results.

## Chapter rules
- Live class poll: bars fill with Tap spring as votes arrive, numbers Ticker.
- Announcement read count ticks up as people read.
- Nudges: toast only.

## Screens (26)

### Lecturer · Campus home  (`lect-home`)
Chapter 20 · Lecturer & Office Tools · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### My role tools (hub)  (`role-tools`)
Chapter 20 · Lecturer & Office Tools · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Profile → ‘Role tools’ row opens this.  →  **Press, toggle & chip** (`press`)
- Class rep → Class rep home (classrep-home, push). Lecturer → Lecturer home (lect-home, push). Office → Post a notice (notice-create, push). Management → Campus insights (mgmt-insights, push). Moderator → Moderat… (mod-home, push)  →  **Push navigation & back** (`push`)
- A person with two roles sees both cards.

**Motion on this screen:** Press, toggle & chip (`press`), Push navigation & back (`push`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Class rep home  (`classrep-home`)
Chapter 20 · Lecturer & Office Tools · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Approvals → pending classmates (approve/decline).  →  **Press, toggle & chip** (`press`)
- Post to class → Post a notice (class only) (notice-create, push).  →  **Push navigation & back** (`push`)
- Attendance → class attendance.  →  **Press, toggle & chip** (`press`)
- Invite codes → make/stop codes.  →  **Press, toggle & chip** (`press`)
- Group moderation → remove a message or pause someone for a time.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`), Push navigation & back (`push`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Class group · remove a message or pause a student  (`class-moderate`)
Chapter 20 · Lecturer & Office Tools · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Remove message → ‘Message removed’ line in the chat.  →  **Press, toggle & chip** (`press`)
- Pause → timed mute, student sees why.  →  **Press, toggle & chip** (`press`)
- Report → moderators.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Class rep · check my classmates’ sign-ups  (`classrep-approvals`)
Chapter 20 · Lecturer & Office Tools · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Approve → account starts.  →  **Press, toggle & chip** (`press`)
- Send to admin → if unsure.  →  **Press, toggle & chip** (`press`)
- Only students in this class appear.

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Class rep · post to the class and see who read it  (`classrep-post`)
Chapter 20 · Lecturer & Office Tools · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Post to class → students get a push.  →  **Press, toggle & chip** (`press`)
- Seen by → names and times.  →  **Press, toggle & chip** (`press`)
- Needs approval only for emergencies.

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Ambassador · weekly invite codes  (`ambassador-codes`)
Chapter 20 · Lecturer & Office Tools · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Stop code → confirm.  →  **Modal / alert** (`modal`)
- Who joined → list.  →  **Press, toggle & chip** (`press`)
- New codes every Monday.

**Motion on this screen:** Modal / alert (`modal`), Press, toggle & chip (`press`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Lecturer · office hours  (`office-hours`)
Chapter 20 · Lecturer & Office Tools · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Add hours → days and times.  →  **Press, toggle & chip** (`press`)
- Booked slot → student, topic, Cancel.  →  **Press, toggle & chip** (`press`)
- Students book from the lecturer’s profile.

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Lecturer · open a question, answer it and close it  (`lect-answer`)
Chapter 20 · Lecturer & Office Tools · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Make public → appears on class page.  →  **Press, toggle & chip** (`press`)
- Mark closed → done.  →  **Press, toggle & chip** (`press`)
- Assign to TA → optional.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Lecturer · make a class question poll  (`poll-new`)
Chapter 20 · Lecturer & Office Tools · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Start → students get a push.  →  **Press, toggle & chip** (`press`)
- End poll → results frozen.  →  **Poll fill & count** (`poll`)
- Past polls → list.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`), Poll fill & count (`poll`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Lecturer · mark an answer as correct  (`lect-mark-correct`)
Chapter 20 · Lecturer & Office Tools · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Mark correct → tick appears, answer pinned, author told.  →  **Press, toggle & chip** (`press`)
- Mark wrong → asks for a one-line note shown under the answer.  →  **Press, toggle & chip** (`press`)
- Remove mark → undo.  →  **Press, toggle & chip** (`press`)
- Only the course lecturer and the class rep’s approved helpers can mark.

**Motion on this screen:** Press, toggle & chip (`press`)

**States:** Error → Shake once + inline message (Still tier: no shake)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Lecturer · mark a file as correct  (`lect-file-verify`)
Chapter 20 · Lecturer & Office Tools · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Approve → label added, uploader told.  →  **Press, toggle & chip** (`press`)
- Needs changes → note to the uploader.  →  **Press, toggle & chip** (`press`)
- Reject → file hidden pending the uploader’s fix.  →  **Press, toggle & chip** (`press`)
- Opens the file preview first.

**Motion on this screen:** Press, toggle & chip (`press`)

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Lecturer · my classes  (`my-classes`)
Chapter 20 · Lecturer & Office Tools · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Upload file → picker.  →  **Bottom sheet (detents + drag)** (`sheet`)
- Students → list.  →  **Press, toggle & chip** (`press`)
- Attendance → report.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Bottom sheet (detents + drag) (`sheet`), Press, toggle & chip (`press`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Lecturer · sent announcements  (`announce-sent`)
Chapter 20 · Lecturer & Office Tools · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Edit → composer.  →  **Press, toggle & chip** (`press`)
- Delete → confirm.  →  **Modal / alert** (`modal`)
- Attach → file picker.  →  **Bottom sheet (detents + drag)** (`sheet`)

**Motion on this screen:** Press, toggle & chip (`press`), Modal / alert (`modal`), Bottom sheet (detents + drag) (`sheet`)

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Notice · who gets it, with preview  (`notice-audience`)
Chapter 20 · Lecturer & Office Tools · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Choose → chips.  →  **Press, toggle & chip** (`press`)
- Expires → date.  →  **Press, toggle & chip** (`press`)
- Send for approval if you’re not an office.

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Office · open a request or complaint, answer and close  (`office-request-open`)
Chapter 20 · Lecturer & Office Tools · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Reply → the student gets a notification.  →  **Press, toggle & chip** (`press`)
- Assign → another staff member.  →  **Press, toggle & chip** (`press`)
- Close → marks resolved.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Office · lost and found, library hours and new arrivals  (`lostfound-admin`)
Chapter 20 · Lecturer & Office Tools · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Add item → camera + description.  →  **Shutter → draft tray** (`shutter`)
- Give back → asks for ID.  →  **Press, toggle & chip** (`press`)
- Hours → shown on the office page.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Shutter → draft tray (`shutter`), Press, toggle & chip (`press`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Management · make a survey and see results  (`mgmt-survey`)
Chapter 20 · Lecturer & Office Tools · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Make survey → question builder.  →  **Press, toggle & chip** (`press`)
- Results → bars.  →  **Poll fill & count** (`poll`)
- Never shows individual answers.

**Motion on this screen:** Press, toggle & chip (`press`), Poll fill & count (`poll`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Management · open one concern  (`mgmt-concern`)
Chapter 20 · Lecturer & Office Tools · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Assign → an office.  →  **Press, toggle & chip** (`press`)
- Mark addressed → closes.  →  **Push navigation & back** (`push`)
- Never shows authors.

**Motion on this screen:** Press, toggle & chip (`press`), Push navigation & back (`push`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Emergency broadcast · who gets it, how serious, second person confirms  (`emergency-compose`)
Chapter 20 · Lecturer & Office Tools · kind: route · motion tier: Still (safety)

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Send for confirmation → second person gets a push.  →  **Press, toggle & chip** (`press`)
- Confirmed → sent to everyone.  →  **Press, toggle & chip** (`press`)
- All clear → ends the alert.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Still (safety): opacity only, 180 ms. No movement, no bounce, no shake, no confetti.. Longest animation 180 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Moderator · open a report, vote and see the result  (`mod-report-open`)
Chapter 20 · Lecturer & Office Tools · kind: route · motion tier: Still (safety)

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Dismiss / Remove / Remove + strike.
- Second moderator votes → result.  →  **Press, toggle & chip** (`press`)
- Anonymous posts show ‘Author hidden’.

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Still (safety): opacity only, 180 ms. No movement, no bounce, no shake, no confetti.. Longest animation 180 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Ask a lecturer (student side)  (`lect-ask`)
Chapter 20 · Lecturer & Office Tools · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Send → toast ‘Sent’; answer arrives as a notification.  →  **Toast & banner** (`toast`)
- Book office hours → time slots.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Toast & banner (`toast`), Press, toggle & chip (`press`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Post announcement  (`office-post`)
Chapter 20 · Lecturer & Office Tools · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Post a notice (who gets it)  (`notice-create`)
Chapter 20 · Lecturer & Office Tools · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Audience picker shows the exact count before sending.
- Expires: 1 day · 1 week · until I remove it.
- Send → Notice detail (notice-detail, push). Pin, push or silent.  →  **Push navigation & back** (`push`)

**Motion on this screen:** Push navigation & back (`push`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Announcement · read counts  (`office-readcounts`)
Chapter 20 · Lecturer & Office Tools · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Class question poll  (`class-poll`)
Chapter 20 · Lecturer & Office Tools · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.
