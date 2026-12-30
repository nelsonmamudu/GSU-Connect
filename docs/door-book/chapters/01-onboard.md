# Chapter 01 · Launch & Welcome

Splash, three-swipe welcome and the single Get Started decision. Shows the feeling of the campus, not a feature list.

*Benchmarks:* Apple onboarding restraint · BeReal ‘show don’t tell’ · Instagram first-run

5 screens. REBUILD 5.


---
### P#001 · A#001 · `splash` · Splash
**REBUILD** · agent says built

**Purpose.** Cold-start screen. Brand mark rises with a soft spring while the offline shell loads (under 1 s).

**Design notes (interactions).**
* Auto-advances to Welcome on first launch, or straight to Home when a session exists.
* Haptic: none. Motion: logo scales 0.9→1 in 280 ms spring.

**Way in.** **LAUNCH** — Cold start. Not a tap. 700 ms max, then route: no session and first run -> onb-1; no session and been before -> signin; session + App Lock on -> applock-locked; session + status pending -> home-pending; otherwise home-foryou.

**Exit.** No Back and no forward door in the drawing. Exit: dismiss/close returns to the screen that opened it (or the route the app was on before a trigger fired). Splash exits by timer.

**Agent's note.** Built to design p.4: the brand wash from #17c98a to #02402c, the 112 px white tile at 30 px radius, 'GSU Connect' at 36/700 and 'Your campus. Your people.' at 17. The tile holds our own cap mark, not the design's rings. The mark rises 0.9 → 1 in 280 ms and the screen is gone in 700 ms. No switch.

---
### P#002 · A#002 · `onb-1` · Welcome 1 · Your people
**REBUILD** · agent says built

**Purpose.** First of three swipeable intros. Shows the feeling, not a feature list: a living collage of campus life.

**Design notes (interactions).**
* Swipe left / tap Continue → Welcome 2.
* Skip → Get started.
* Collage cards float gently (reduced-motion: static).

**Way in.** Tap from P#052 `su-under16` (Okay).

**Controls and where they go.**
* Skip → P#005 `auth-welcome`
* Continue → P#003 `onb-2`

**Agent's note.** Built to design p.4: the design's own three photographs, lifted out of its asset folder (p11 on the steps, p8 at the Meru arch, p7 on the grass), in the design's boxes — 180×250, 160×210, 200×190 at 28 px radius and -6°, +5°, -2°, the bottom card at left-80 / bottom-24, the right one dropped 30 px — with 'Amina reacted' and '14-day streak' at the design's pill positions. Skip at 62, the 7 px dots, 32/700 headline, 52 px Continue. Swipe, dots and Skip move the same carousel. No switch. In dark the page is black, the photographs and their pills are untouched, the dots keep the green and Continue prints a black label on #2BD68C, as the design's dark frame draws it.

---
### P#003 · A#003 · `onb-2` · Welcome 2 · Anonymous
**REBUILD** · agent says built

**Purpose.** Introduces Anonymous and the honest safety promise: nobody can browse who wrote a post. A recorded check needs two people and a safety or legal reason.

**Design notes (interactions).**
* Continue → Welcome 3.
* Anonymity line is legal copy mirrored in Terms.

**Way in.** Tap from P#002 `onb-1` (Continue).

**Controls and where they go.**
* Skip → P#005 `auth-welcome`
* Continue → P#004 `onb-3`

**Agent's note.** Built to design p.4: the cards at the design's insets (20 px margin, 12 px on each card, the second 24 px further in), the 28 px radius, the #14112f → #271e6b → #4b2fb8 gradient with the 1 px dot grid, the 190 px mask watermark at 7 % behind the reactions, the 44 px quote mark in white/15, the '...' menu dots beside the department line, and the design's counts and glyphs — 214 / 98 / 41 / 36 and 402 / 98 / 41 / 36 with the round comment mark — then 'Identity sealed · nobody can browse it' in the design's indigo. On a 320×640 screen the whole block, pill included, scales as one piece so the pill sits clear of the dots. Deviation, stated: at 390×844 the design's own cards run past its 480 px …

---
### P#004 · A#004 · `onb-3` · Welcome 3 · Campus
**REBUILD** · agent says built

**Purpose.** Shows that school life is already inside: timetable, verified notices and check-in appear as cards.

**Design notes (interactions).**
* Get started → Auth landing.

**Way in.** Tap from P#003 `onb-2` (Continue).

**Controls and where they go.**
* Skip → P#005 `auth-welcome`
* Get started → P#005 `auth-welcome`

**Agent's note.** Built to design p.4: the brand-glow 'Next class · 40 min' card, the Registry row inside the design's gold ring (#ffd45c → #f5a300 → #ff8a00, surface gap, dark landmark tile) with the design's gold seal — a filled scalloped badge with a surface tick, not the app's medal glyph — then the check-in row on the design's bright green (#34c759 light, #30d158 dark) with the white tick and the +10 pts pill in the design's accent tone. 'Attendance streak · 9 classes' holds one line at 375, as the design draws it. The Registry glyph is drawn to the design's columns. No switch. In dark the page is black, the glow card and the gold ring are unchanged, and the design's own dark frame overlaps 'School life…

---
### P#005 · A#005 · `auth-welcome` · Get started
**REBUILD** · agent says built

**Purpose.** Single decision screen: create account, sign in, or look around in a limited read-only mode.

**Design notes (interactions).**
* Create account → Role picker.
* I already have an account → Sign in.
* Just looking → read-only preview feed (pending-review state).

**Way in.** Tap from P#002 `onb-1` (Skip), P#003 `onb-2` (Skip), P#004 `onb-3` (Skip), P#004 `onb-3` (Get started), P#006 `guest-home` (Join), P#007 `guest-gate` (Create account) +4 more.

**Controls and where they go.**
* Create account → P#021 `su-role`
* I already have an account → P#009 `signin`
* Just looking around → P#069 `home-foryou`
* **REQUIRED (not drawn)** control containing “Just looking around” → P#006 `guest-home`

**Agent's note.** Built to design p.5: the brand-soft band from the status bar to 474, our cap mark in the 104 px green squircle, 'GSU Connect' at 34/700, then Create account, I already have an account and 'Just looking around' over the legal line. All three doors work: sign-up, sign-in, and the guest view. No switch. In dark the band turns the page's black, the squircle keeps the green, Create account prints a black label and the second button takes #1C1C1E.
