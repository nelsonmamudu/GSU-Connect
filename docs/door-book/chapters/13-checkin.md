# Chapter 13 · Class Check-in

Rotating-code attendance for students and lecturers: success, wrong code, GPS flag, live roster, projector mode and reports.

*Benchmarks:* Apple Pay haptic success · Zoom roster · Kahoot join code

16 screens. EXTEND 3, KEEP 1, NEW 6, REBUILD 6.


---
### P#380 · A#153 · `checkin-student` · Check-in · enter code
**NEW** · nothing in the app yet

**Purpose.** Big 6-character input for the rotating class code. Auto-submits on the last character, haptic on success. Active class card gives context.

**Design notes (interactions).**
* Code rotates every 20 s on the lecturer’s screen.
* Scan QR instead → camera.
* Last box filled → auto submit.

**Way in.** Tap from P#065 `perm-location` (Don’t Allow), P#065 `perm-location` (Allow), P#229 `qr-results` (Check in), P#333 `campus-today` ([ScanQrCode] Check-in L…), P#347 `class-detail` (Check in), P#382 `checkin-why` ([RefreshCw] Try checkin…).

**Controls and where they go.**
* [ChartPie] → P#383 `attendance-mine`
* [ScanQrCode] → P#235 `qr-scan`
* Success → P#387 `checkin-success`
* Wrong code → P#388 `checkin-wrong`
* Outside class → P#389 `checkin-gps`
* Back / close → previous screen (1 control)

---
### P#381 · A#484 · `checkin-states` · Check-in · no class now, already in, closed, no network
**REBUILD** · agent says built

**Purpose.** Four honest states of the student check-in screen: no open class, already checked in, session closed, and offline (the code is held and sent when the network returns).

**Design notes (interactions).**
* See my timetable → Timetable.
* Closed → ‘Ask your lecturer’.
* Offline → code saved, banner explains.

**Way in.** **STATE** — No class now / already in / session closed / no network.

**Controls and where they go.**
* Timetable → P#340 `timetable-day`
* Try again → toast "Retrying…"
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus

**Scenarios (SEPARATE).** Four student check-in outcomes. Split into four. (1) No class now · (2) Already checked in · (3) Session closed · (4) No network

**Agent's note.** Rebuilt to design p.124 as four separate single-state pages: a student sees only the state that is true now — no class open (the real next class, and a Timetable chip that opens the timetable), already checked in (the record's own time), the session closed (when the server says the window closed) and no network (its Try again reloads the session, never the code page). The design's four-card page is a family, not a screen: the four real captures are shown side by side below as the sheet, and nothing in the app stacks them. The card is tightened one step from p.124 so 'No class is open right now' and its Next line each hold a single line beside the pill at 390 and at 375 (15px title, 12.5px l…

---
### P#382 · A#485 · `checkin-why` · Check-in · ‘Why is this?’ explains the flag
**NEW** · agent says built

**Purpose.** Flagged because the phone was 380 m from LT2. Says how to fix it (turn on precise location, move closer) and lets the student ask the lecturer to accept.

**Design notes (interactions).**
* Ask lecturer to accept → sends a note, shows in Flagged list (159).
* Turn on precise location → phone Settings.

**Way in.** Tap from P#389 `checkin-gps` (I’m in class. Why is th…).

**Controls and where they go.**
* [LocateFixed] Turn on precise location [ChevronRight] → toast "Opening phone Settings…"
* [RefreshCw] Try checking in again [ChevronRight] → P#380 `checkin-student`
* [Send] Ask my lecturer to accept → toast "Note sent to Dr. Abdullahi"
* Back / close → previous screen (1 control)

**Cross-references resolved.** “(159)” = P#393 `checkin-roster`

**Agent's note.** Built to design p.124: the gold distance box, the 150 m rule in words, the two rows (precise location, try again) and the 'Ask my lecturer to accept' foot. The paper-plane and refresh glyphs now match the design icon set.

---
### P#383 · A#486 · `attendance-mine` · My attendance · per course and per class
**NEW** · agent says built

**Purpose.** Every course with percentage and a coloured bar (green ≥ 75%, amber, red). Tap a course to see each class date with present, late, absent or excused.

**Design notes (interactions).**
* Course → class list.
* Below 75% → shows how many more classes to attend.
* Dispute → asks lecturer.

**Way in.** Tap from P#380 `checkin-student` ([ChartPie]).

**Controls and where they go.**
* CSC 301 88 % 8 of 9 classes → P#347 `class-detail`
* CSC 205 72 % 5 of 7 classes · attend 2 more to reach 75% → P#347 `class-detail`
* MTH 201 54 % 6 of 11 classes · at risk → P#347 `class-detail`
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus

**Agent's note.** Built to design p.125: one card per course at the design's 22 px radius, the percentage in the design colour (green, amber, red), the bar and 'n of m classes', with 'attend N more to reach 75%' and 'at risk'. The back is the design's bare green chevron with no glass circle behind it, and the cards sit at the design's 16 px inset. Open: the 'attend N more' line follows the class's real counts — 5 of 7 needs one more class, not the design's two.

---
### P#384 · A#487 · `lect-class-pick` · Lecturer · choose class and time
**REBUILD** · agent says built

**Purpose.** Step one of starting attendance: which class, how long it stays open (5 to 30 minutes), the two switches and Start.

**Design notes (interactions).**
* Start session → live code (158).
* Rotating code, GPS check → switches.

**Way in.** Tap from P#390 `checkin-lecturer-start` ([BookOpen] CSC 301 Oper…), P#390 `checkin-lecturer-start` ([Clock] Open for 15 min…).

**Controls and where they go.**
* Start session → P#391 `checkin-lecturer-code`
* Back / close → previous screen (1 control)
* 6 local control(s) (chips, toggles, segments): state change only

**Cross-references resolved.** “(158)” = P#391 `checkin-lecturer-code`

**Agent's note.** Built to design p.126: no group headings, one line only — 'Class' with 'CSC

---
### P#385 · A#489 · `roster-flagged` · Lecturer · Flagged and Absent lists
**NEW** · agent says built

**Purpose.** Flagged students (wrong place, wrong code) with Accept or Refuse, and the Absent list where the lecturer can add a student by hand.

**Design notes (interactions).**
* Accept → marks present.
* Refuse → marks absent with a reason.
* Add by hand → search students.

**Way in.** **INTENDED** — The wiring table already names it: on checkin-roster the control 'Flagged' goes here. The drawing shows that control without the tap. Build the tap.

**Controls and where they go.**
* Accept → toast "Marked present"
* Refuse → toast "Marked absent"
* [UserPlus] Add a student by hand → toast "Search students to add"
* Back / close → previous screen (1 control)
* 3 local control(s) (chips, toggles, segments): state change only

**Agent's note.** Built to design p.128: 'CSC 301 · live' in the nav with no End, the Present / Flagged / Absent segments, rows at the design's 20 px radius with the reason under the name ('420 m away', 'Phone offline') in the design gold, Accept and Refuse chips and the 'Add a student by hand' pill; the page carries no tab bar, as p.128 does. 'Roster · 62' with End lives on 393 (p.129). Avatars are the app's initials until a student photo is on file.

---
### P#386 · A#490 · `attendance-export` · Lecturer · download list, one student and past sessions
**EXTEND** · agent says built

**Purpose.** Download the class list as CSV or PDF, open one student to see their record and send a warning or a shout-out, and browse past sessions (or ‘nobody yet’).

**Design notes (interactions).**
* Download → system share sheet.
* Student → warn or shout-out.
* Past sessions → each opens its report.

**Way in.** Tap from P#395 `checkin-summary` (Sani Garba 3 of 8 · 38%…), P#395 `checkin-summary` (Zainab Aliyu 5 of 8 · 6…).

**Controls and where they go.**
* [CalendarCheck] Thu 5 Mar CSC 301 · 118 / 142 [ChevronRight] → P#395 `checkin-summary`
* [CalendarCheck] Thu 26 Feb CSC 301 · 131 / 142 [ChevronRigh… → P#395 `checkin-summary`
* [CalendarCheck] Tue 24 Feb CSC 205 · nobody checked in yet … → P#395 `checkin-summary`
* Send a warning → toast "Warning sent"
* Send a shout-out → toast "Shout-out sent 🎉"
* [FileSpreadsheet] Download class list → toast "Preparing CSV…"
* Back / close → previous screen (1 control)

**Scenarios (SEPARATE, checked in round 2).** CHECKED against the frame (round 2) -> **SEPARATE**. Drawn: Past sessions list, a 'One student' block (record, Send a warning, Send a shout-out) and a Download class list button. Not drawn: The CSV/PDF choice sheet; the student record as its own screen. Build: Two screens: attendance-export (sessions + Download -> format sheet) and a pushed student record opened from a student row (D-031). Fault D-031. (1) download list · (2) one student · (3) past sessions

**Agent's note.** Rebuilt to design p.129: past sessions, 'One student' with the real student nearest the line (name, '3 of 8 · 38%'), the Send a warning / Send a shout- out chips, and the grey 'Download class list' foot with the spreadsheet glyph. Open: avatars are initials until a photo is on file.

---
### P#387 · A#154 · `checkin-success` · Check-in · success
**REBUILD** · agent says built · state: Success

**Purpose.** A game moment: big tick, haptic, attendance streak and points. Lecturer’s roster updates live.

**Way in.** Tap from P#380 `checkin-student` (Success), P#493 `lockscreen-actions` ([ScanQrCode] Check in).

**Controls and where they go.**
* Done → P#333 `campus-today`

**Agent's note.** Built to design p.125: full page, 104 px green tick, 'You're checked in!', the class line, the streak and +10 points chips, and the full-width Done at the foot.

---
### P#388 · A#155 · `checkin-wrong` · Check-in · wrong or expired code
**EXTEND** · agent says built · state: Error

**Purpose.** Plain language: codes rotate, so try the new one. Field shakes with an error haptic.

**Way in.** Tap from P#380 `checkin-student` (Wrong code).

**Controls and where they go.**
* Back / close → previous screen (1 control)

**Agent's note.** Rebuilt to design p.125: full page, back chevron, centred 'Class check-in', 24/700 heading, six red ringed digit tiles and the red line with the info icon. No banner, no single field, no green button.

---
### P#389 · A#156 · `checkin-gps` · Check-in · outside class area
**NEW** · agent says built · state: Flag

**Purpose.** If the lecturer enabled GPS, being far from the venue marks the check-in as ‘needs review’ instead of blocking.

**Way in.** Tap from P#380 `checkin-student` (Outside class).

**Controls and where they go.**
* Okay → P#333 `campus-today`
* I’m in class. Why is this? → P#382 `checkin-why`

**Agent's note.** Built to design p.125: orange pin-off hero, 'You seem far from LT2', the flagged-not-blocked sentence, Okay and 'I'm in class. Why is this?'.

---
### P#390 · A#157 · `checkin-lecturer-start` · Check-in · lecturer start
**REBUILD** · agent says built

**Purpose.** Lecturer-only. Choose course, duration and optional GPS radius, then start. Takes three taps.

**Way in.** Tap from P#642 `lect-home` ([ScanQrCode] Start atte…).

**Controls and where they go.**
* [BookOpen] CSC 301 Operating Systems · LT2 [ChevronRight] → P#384 `lect-class-pick`
* [Clock] Open for 15 min [ChevronRight] → P#384 `lect-class-pick`
* [Play] Start session → P#391 `checkin-lecturer-code`
* Back / close → previous screen (1 control)
* 4 local control(s) (chips, toggles, segments): state change only
* Tab bar: Home · Explore · Create · Chats · Campus

**Agent's note.** Rebuilt to design p.126: Class and Open for rows, the rotating code switch, the GPS check switch, and the Start session foot above the app's own tab bar. Content rows line up with the design within 2 px at 2x.

---
### P#391 · A#158 · `checkin-lecturer-code` · Check-in · live code (lecturer)
**REBUILD** · agent says built

**Purpose.** Huge, readable rotating code with a countdown ring and live counter of students checked in.

**Way in.** Tap from P#384 `lect-class-pick` (Start session), P#390 `checkin-lecturer-start` ([Play] Start session).

**Controls and where they go.**
* Project → P#394 `checkin-projector`
* 62 of 128 students checked in [ChevronRight] → P#393 `checkin-roster`
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus
* **REQUIRED (not drawn)** control containing “End” → P#392 `checkin-end-confirm`

**Agent's note.** Rebuilt to design p.126: the 300 px ring, the 58 px code, 'New code in Ns', and the '62 of 128 students checked in' pill that opens the roster. Ring and code match the design box for box; the count pill is within 1 px.

---
### P#392 · A#488 · `checkin-end-confirm` · Lecturer · end the session?
**EXTEND** · agent says built · state: Confirm

**Purpose.** ‘End’ asks first: 58 of 142 have checked in. Ending opens the report; students who arrive after can only ask for acceptance.

**Design notes (interactions).**
* End now → Attendance summary (161).
* Keep open → back to the live code.

**Way in.** **INTENDED** — The wiring table already names it: on checkin-lecturer-code the control 'End' goes here. The drawing shows that control without the tap. Build the tap.

**Controls and where they go.**
* End now → P#395 `checkin-summary`
* Back / close → previous screen (1 control)

**Cross-references resolved.** “(161)” = P#395 `checkin-summary`

**Agent's note.** Built to design p.127: a 290 px alert over the roster, 'End this session?', the checked-in sentence, Keep open in green and End now in red, on a black 40% scrim that covers the whole screen — the tab bar and its centre button are not drawn behind the alert. Open: the sentence wraps in two lines here, three in the design's type.

---
### P#393 · A#159 · `checkin-roster` · Check-in · live roster
**REBUILD** · agent says built

**Purpose.** Students appear in real time with timestamps and GPS flags. Manual add for edge cases.

**Way in.** Tap from P#391 `checkin-lecturer-code` (62 of 128 students chec…).

**Controls and where they go.**
* End → P#395 `checkin-summary`
* Back / close → previous screen (1 control)
* 3 local control(s) (chips, toggles, segments): state change only
* Tab bar: Home · Explore · Create · Chats · Campus
* **REQUIRED (not drawn)** control containing “Flagged” → P#385 `roster-flagged`
* **REQUIRED (not drawn)** control containing “Absent” → P#385 `roster-flagged`

**Agent's note.** Rebuilt to design p.127: 'Roster · 62' with End, the Present / Flagged / Absent segments, avatar rows with the check-in time, and the late mark.

---
### P#394 · A#160 · `checkin-projector` · Check-in · projector mode
**NEW** · agent says built · always dark

**Purpose.** Giant code in high contrast for lecture hall projectors. Includes QR so students can scan instead of typing.

**Way in.** Tap from P#391 `checkin-lecturer-code` (Project).

**Exit.** No Back and no forward door in the drawing. Exit: dismiss/close returns to the screen that opened it (or the route the app was on before a trigger fired). Splash exits by timer.

**Agent's note.** Built to design p.129: black page, letterspaced 'CSC 301 · CHECK IN', the 84 px green code, a 160 px white QR tile and 'gsuconnect.com/in · New code in Ns'. The QR is a real, scannable code; the design draws a placeholder glyph.

---
### P#395 · A#161 · `checkin-summary` · Attendance summary
**KEEP** · agent says built

**Purpose.** Per-class and per-student attendance with export to CSV for the department.

**Way in.** Tap from P#386 `attendance-export` ([CalendarCheck] Thu 5 M…), P#386 `attendance-export` ([CalendarCheck] Thu 26 …), P#386 `attendance-export` ([CalendarCheck] Tue 24 …), P#392 `checkin-end-confirm` (End now), P#393 `checkin-roster` (End), P#644 `classrep-home` ([ClipboardList] Class a…).

**Controls and where they go.**
* Sani Garba 3 of 8 · 38% Low → P#386 `attendance-export`
* Zainab Aliyu 5 of 8 · 62% Watch → P#386 `attendance-export`
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus
* **REQUIRED (not drawn)** control containing “Share” → P#386 `attendance-export`

**Agent's note.** Built to design p.129: 'Attendance report' with the share button, the session count and 86 % average card with one bar per class, and only the students under 75 % with LOW and WATCH pills. Open: avatars are initials until a photo is on file.
