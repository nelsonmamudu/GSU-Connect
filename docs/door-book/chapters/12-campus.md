# Chapter 12 · Campus Hub

Today dashboard, timetable, notices, past questions, GPA, Study Library, focus, deals and campus map. Utility dressed as content.

*Benchmarks:* Apple Wallet cards · Apple Health summary · Notion Calendar · Citymapper

44 screens. EXTEND 2, NEW 33, REBUILD 9.


---
### P#333 · A#133 · `campus-today` · Campus · Today
**REBUILD** · app match F-001 Campus (proposal)

**Purpose.** The utility hub designed as a dashboard of cards, never a menu of tools. Greeting, next class, live badges on every tile.

**Design notes (interactions).**
* Next-class card → Class detail.
* Tiles → their tools (live badges show unread / live state).
* Deadlines list → Calendar.

**Way in.** Tab bar (Campus).

**Controls and where they go.**
* [CalendarDays] → P#346 `timetable-week`
* Directions → P#374 `campus-map`
* Class radar · 3 live messages in CSC 301 [ChevronRight] → P#334 `class-radar`
* [CalendarDays] Timetable 3 today → P#340 `timetable-day`
* [Megaphone] Notices 5 new → P#349 `notices-list`
* [FileQuestionMark] Past questions 1.2k files → P#356 `pq-list`
* [Calculator] GPA CGPA 4.31 → P#360 `gpa-calc`
* [LibraryBig] Study Library Notes · Past Qs → P#364 `library-home`
* [ScanQrCode] Check-in Live now → P#380 `checkin-student`
* [Timer] Focus 25 min → P#370 `focus-timer`
* [Tag] Deals 6 near you → P#372 `deals-list`
* [FileCheckCorner] Assignment 2 · CSC 301 Due Fri 5:00 PM 2d… → P#344 `deadline-detail`
* [Wallet] Bursary clearance Closes Fri 2d [ChevronRight] → P#355 `notice-detail`
* Tab bar: Home · Explore · Create · Chats · Campus
* **REQUIRED (not drawn)** control containing “Class group” → P#327 `chat-course`

**Agent's note.** Possible twin: “Campus”, matched by name. Confirm it by eye before building this row.

---
### P#334 · A#456 · `class-radar` · Class radar · live class messages
**NEW** · nothing in the app yet

**Purpose.** A live strip on Campus Today: ‘Lecturer is here’, ‘Moved to LT3’, ‘Cancelled’, or an exam countdown. Students post, anyone in the class can confirm, the lecturer’s post wins. Live in the app today.

**Design notes (interactions).**
* Post → radar sheet.
* 👍 Confirm → count rises (3 confirms = trusted).
* Lecturer/class rep post is marked Official.
* Clear → removes your post.

**Way in.** Tap from P#333 `campus-today` (Class radar · 3 live me…).

**Controls and where they go.**
* [Radio] Lecturer is here CSC 301 · LT2 · Dr. Abdullahi Offi… → P#335 `class-radar-post`
* [MoveRight] Moved to LT3 MTH 201 · from LT1 Hauwa · 14m · 5… → P#335 `class-radar-post`
* [CircleX] Cancelled GST 212 · no class today Class rep · 1h… → P#335 `class-radar-post`
* [Timer] Exam in 2 days CSC 301 · Fri 9:00 · LT2 Auto → P#335 `class-radar-post`
* Tab bar: Home · Explore · Create · Chats · Campus

---
### P#335 · A#457 · `class-radar-post` · Class radar · post, change or clear
**NEW** · nothing in the app yet · state: Sheet

**Purpose.** Four one-tap messages. Posting asks you to be in the class (GPS or check-in). You can change or clear your own message.

**Design notes (interactions).**
* Pick a message → posts to everyone in the class.
* Change → replaces yours.
* Clear → removes yours.
* Lecturers’ posts are labelled Official.

**Way in.** Tap from P#334 `class-radar` ([Radio] Lecturer is her…), P#334 `class-radar` ([MoveRight] Moved to LT…), P#334 `class-radar` ([CircleX] Cancelled GST…), P#334 `class-radar` ([Timer] Exam in 2 days …).

**Controls and where they go.**
* [Radio] Lecturer is here → toast "Posted to CSC 301"
* [MoveRight] Class moved… Choose the new room → toast "Posted to CSC 301"
* [CircleX] Class cancelled → toast "Posted to CSC 301"
* [Clock] Lecturer is late → toast "Posted to CSC 301"
* [Undo2] Clear my message → toast "Your message was cleared"
* Back / close → previous screen (1 control)

---
### P#339 · A#134 · `campus-offline` · Campus · Offline recovery
**NEW** · nothing in the app yet · state: Offline

**Purpose.** Never blank. Last synced timetable and notices render from cache with a clear sync button.

**Way in.** **STATE** — No network on the Campus tab: cached timetable and notices plus a Sync button.

**Controls and where they go.**
* [CalendarClock] Today · Thu 18 Dec [Flame] 14 CSC 301 · Ope… → P#333 `campus-today`
* [RefreshCw] Try again → toast "Checking connection…"
* Tab bar: Home · Explore · Create · Chats · Campus
* **REQUIRED (not drawn)** control containing “Contact support” → P#525 `settings-help`

---
### P#340 · A#135 · `timetable-day` · Timetable · Day
**REBUILD** · app match F-012 Timetable (proposal)

**Purpose.** Day view with a timeline, live ‘now’ marker, venue and lecturer. Add a class manually or import from class rep.

**Design notes (interactions).**
* Week switch → Week view.
* Tap a class → Class detail.
* + → add class.

**Way in.** Tap from P#107 `today-states` (Timetable), P#107 `today-states` (Add classes), P#333 `campus-today` ([CalendarDays] Timetabl…), P#341 `class-add` (Save class), P#381 `checkin-states` (Timetable).

**Controls and where they go.**
* 8:00 9:40 CSC 301 Next · 40m Operating Systems [MapPin] LT2 → P#347 `class-detail`
* 11:00 12:40 MTH 201 Linear Algebra [MapPin] LT5 → P#347 `class-detail`
* 2:00 3:40 GST 212 Entrepreneurship [MapPin] Hall A → P#347 `class-detail`
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus
* **REQUIRED (not drawn)** control containing “+” → P#341 `class-add`

**Agent's note.** Possible twin: “Timetable”, matched by name. Confirm it by eye before building this row.

---
### P#341 · A#462 · `class-add` · Timetable · add, edit and delete a class
**NEW** · nothing in the app yet · state: Sheet

**Purpose.** The + on the timetable opens one form: course, day, time, room, lecturer, repeat, reminder. Editing is the same form with a Delete button; ‘Import from class rep’ pulls the official timetable.

**Design notes (interactions).**
* Save → class appears on the day.
* Import from class rep → picks the official class timetable (285).
* Delete → ‘Delete this class?’ alert.

**Way in.** Tap from P#342 `timetable-free` (Add or import classes).

**Controls and where they go.**
* Save class → P#340 `timetable-day`
* [Download] Import from my class rep → toast "Importing class timetable…"
* Back / close → previous screen (1 control)
* 2 local control(s) (chips, toggles, segments): state change only

**Scenarios (STATE-MATRIX, checked in round 2).** CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: The 'New class' form sheet: course, day, time, room, repeats, remind me, Save class, Import from my class rep. Not drawn: Edit mode (same form with a Delete button) and the 'Delete this class?' alert. Build: One sheet, two modes. Edit shows Delete (red) under Save; Delete -> confirm alert -> row removed with toast. (1) add · (2) edit · (3) delete a class

**Cross-references resolved.** “(285)” = P#644 `classrep-home`

---
### P#342 · A#463 · `timetable-free` · Timetable · free day, empty and changed classes
**NEW** · nothing in the app yet

**Purpose.** A free day shows a calm card; an empty timetable invites an import; a moved or cancelled class is marked on the row with the new room or a strike-through.

**Design notes (interactions).**
* Add classes → Add a class.
* Moved → row shows new room in orange.
* Cancelled → struck through with ‘Cancelled’ badge.

**Way in.** **STATE** — Free day / no classes yet / changed classes.

**Controls and where they go.**
* Add or import classes → P#341 `class-add`
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus

**Scenarios (STATE-MATRIX).** Three looks of the timetable. (1) Free day · (2) Empty (no classes added) · (3) Changed classes

---
### P#343 · A#464 · `calendar-month` · Calendar · month, events and deadlines
**NEW** · nothing in the app yet

**Purpose.** A real month view: dots for classes, deadlines, events and exams; tap a day to see its list. Add a reminder or send an item to the phone’s calendar.

**Design notes (interactions).**
* Day → list below the grid.
* + → Add reminder / deadline.
* Add to phone calendar → system calendar sheet.

**Way in.** Tap from P#351 `notice-actions` ([CalendarPlus] Put the …).

**Controls and where they go.**
* [FileText] Assignment 2 due 5:00 PM · CSC 301 [ChevronRight] → P#344 `deadline-detail`
* [CalendarPlus] Add to phone calendar → toast "Added to your phone calendar"
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus

**Scenarios (ONE, checked in round 2).** CHECKED against the frame (round 2) -> **ONE**. Drawn: Month grid with coloured dots, a selected day and its list (class, assignment), Add to phone calendar, '+' top right. Not drawn: A colour legend for the dots (class, deadline, event, exam). Build: One route. Dot colours = class (blue), deadline (red), event (green), exam (orange). Tap a day to fill the list. '+' -> add reminder. (1) month · (2) events · (3) deadlines

---
### P#344 · A#465 · `deadline-detail` · Deadline or assignment page
**NEW** · nothing in the app yet

**Purpose.** One page per deadline: course, what to submit, how, time left, a reminder switch, and a link to the class chat. Marked done by the student.

**Design notes (interactions).**
* Mark as done → strikes it from Today.
* Remind me → 1 day · 1 hour before.
* Class chat → Class room (129).

**Way in.** Tap from P#333 `campus-today` ([FileCheckCorner] Assig…), P#343 `calendar-month` ([FileText] Assignment 2…), P#488 `notif-rows-more` ([FileText] Assignment 2…).

**Controls and where they go.**
* [MessagesSquare] Discuss in class chat [ChevronRight] → P#327 `chat-course`
* [CalendarPlus] Add to phone calendar → toast "Added to your phone calendar"
* Mark as done → toast "Marked as done ✓"
* Back / close → previous screen (1 control)
* 1 local control(s) (chips, toggles, segments): state change only

**Cross-references resolved.** “(129)” = P#327 `chat-course`

---
### P#345 · A#466 · `exam-clash` · Exams · resolve a clash
**NEW** · nothing in the app yet

**Purpose.** When two papers overlap the app says so, shows both, and tells the student exactly who to contact. It can send a prefilled message to the exam office.

**Design notes (interactions).**
* Tap to resolve → this page.
* Message exams office → chat with the office (267).
* Mark resolved → clears the warning.

**Way in.** **INTENDED** — The wiring table already names it: on timetable-exams the control 'Tap to resolve' goes here. The drawing shows that control without the tap. Build the tap.

**Controls and where they go.**
* [MessageCircle] Message exams office → P#286 `chat-thread`
* I’ve sorted it → toast "Marked resolved"
* Back / close → previous screen (1 control)

**Cross-references resolved.** “(267)” = P#624 `office-home`

---
### P#346 · A#136 · `timetable-week` · Timetable · Week
**REBUILD** · app match F-012 Timetable (proposal)

**Purpose.** Compact week grid for planning. Colours by course.

**Way in.** Tap from P#333 `campus-today` ([CalendarDays]).

**Controls and where they go.**
* (avatar / icon) → P#379 `timetable-exams`
* Back / close → previous screen (1 control)
* 3 local control(s) (chips, toggles, segments): state change only
* Tab bar: Home · Explore · Create · Chats · Campus
* **REQUIRED (not drawn)** “Day” → local state change

**Agent's note.** Possible twin: “Timetable”, matched by name. Confirm it by eye before building this row.

---
### P#347 · A#137 · `class-detail` · Class detail
**NEW** · nothing in the app yet

**Purpose.** Everything about one class: where, who, files, class chat, attendance streak, and one-tap Check in when live.

**Way in.** Tap from P#231 `course-page` ([CalendarClock] Thu 8:0…), P#316 `class-chat-extras` ([Info]), P#340 `timetable-day` (8:00 9:40 CSC 301 Next …), P#340 `timetable-day` (11:00 12:40 MTH 201 Lin…), P#340 `timetable-day` (2:00 3:40 GST 212 Entre…), P#383 `attendance-mine` (CSC 301 88 % 8 of 9 cla…) +4 more.

**Controls and where they go.**
* Dr. Abdullahi → P#483 `profile-lecturer`
* Check in → P#380 `checkin-student`
* Class chat → P#327 `chat-course`
* [FileText] Week 5 · Process scheduling.pdf Dr. Abdullahi · … → P#352 `notice-attachment`
* [FileQuestionMark] Past questions (2019–2024) 12 papers [Ch… → P#356 `pq-list`
* [MessageCircleQuestionMark] Ask Dr. Abdullahi a question [C… → P#663 `lect-ask`
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus

---
### P#348 · A#467 · `class-page-menu` · Class page · files and three-dot menu
**NEW** · nothing in the app yet

**Purpose.** Files list with type, size and date; the ⋯ offers Add to calendar, Mute this class, Share and Report a problem with the course info.

**Design notes (interactions).**
* File → opens it (notice-attachment).
* Mute class → no class radar alerts.
* Report → tells the class rep.

**Way in.** **DOOR** — [FIX] The '...' is already drawn in the header (earlier register said ADD). Menu rows per the design: Add to calendar, Mute this class, Share, Report a problem with the course info. Tap: Opens `class-page-menu` (sheet). 'Leave class' is not designed: do not build it; membership comes from the course list. (15-door-controls.md #25; picture: docs/handoff/door-frames/class-detail.jpg)

**Controls and where they go.**
* [FileText] Week 5 · Process scheduling.pdf 2.4 MB · Mon → P#352 `notice-attachment`
* [Presentation] Week 4 · Slides.pptx 5.1 MB · last week → P#352 `notice-attachment`
* [FileSpreadsheet] Lab results.xlsx 180 KB → P#352 `notice-attachment`
* [Flag] Report a problem with this page → toast "Thanks, the class rep will check"
* Back / close → previous screen (1 control)
* 4 local control(s) (chips, toggles, segments): state change only

**Scenarios (SEPARATE).** A files list and a menu share a frame. (1) Files list · (2) Three-dot menu

---
### P#349 · A#138 · `notices-list` · Notices
**REBUILD** · app match F-028 Notice Board (proposal)

**Purpose.** Verified announcements from offices, filterable by source. Gold seal and read-status. Unread items get a leading dot.

**Design notes (interactions).**
* Chip filter by office.
* Row → Notice detail.
* Bell on a source → follow/mute.

**Way in.** Tap from P#333 `campus-today` ([Megaphone] Notices 5 n…).

**Controls and where they go.**
* [Megaphone] Official channel → P#315 `official-channel`
* [Landmark] Offices → P#376 `office-student`
* Registry · 2m Exam timetable 2025/26 released → P#355 `notice-detail`
* Bursary · 1h Clearance deadline extended to Friday → P#355 `notice-detail`
* Faculty of Science · 3h Practical makeup for PHY 102 → P#355 `notice-detail`
* Library · 1d Extended hours during exams → P#355 `notice-detail`
* Back / close → previous screen (1 control)
* 5 local control(s) (chips, toggles, segments): state change only
* Tab bar: Home · Explore · Create · Chats · Campus
* **REQUIRED (not drawn)** “All” → local state change
* **REQUIRED (not drawn)** “Registry” → local state change
* **REQUIRED (not drawn)** “Bursary” → local state change
* **REQUIRED (not drawn)** “Faculty” → local state change
* **REQUIRED (not drawn)** control containing “Study Library” → P#364 `library-home`

**Agent's note.** Possible twin: “Notice Board”, matched by name. Confirm it by eye before building this row.

---
### P#350 · A#468 · `notices-search` · Notices · search, filter, follow and mute an office
**NEW** · nothing in the app yet

**Purpose.** Search all notices, filter by office or faculty, follow an office (all its notices notify) or mute it. Saved and Older sit under the filter.

**Design notes (interactions).**
* Search → results.
* Follow office → bell fills.
* Mute office → notices keep arriving silently.
* Saved / Older → separate lists.

**Way in.** **INTENDED** — The wiring table already names it: on search-results the control 'Notices' goes here. The drawing shows that control without the tap. Build the tap.

**Controls and where they go.**
* Following → toast "Following Registry"
* Muted → toast "Bursary unmuted"
* [Megaphone] Hostel allocation closes Friday Registry · 2h [… → P#355 `notice-detail`
* [Megaphone] 2026/27 clearance extended Bursary · 3d [Chevro… → P#355 `notice-detail`
* Back / close → previous screen (1 control)
* 5 local control(s) (chips, toggles, segments): state change only
* Tab bar: Home · Explore · Create · Chats · Campus

**Scenarios (STATE-MATRIX, checked in round 2).** CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: Notices with the search box empty, filter chips (All, Registry, Bursary, Faculty, ICT), two offices with Following / Muted, Older notices. Not drawn: Search typing with results; Saved view. Build: One route. Typing replaces the body with results; chips filter by office; Following / Muted are the office toggles. (1) search · (2) filter · (3) follow · (4) mute an office

---
### P#351 · A#469 · `notice-actions` · Notice · actions
**NEW** · nothing in the app yet · state: Sheet

**Purpose.** ‘I have read this’ tells the office (read counts), plus talk about it in the class chat, put its deadline in the calendar, react, copy and save.

**Design notes (interactions).**
* I have read this → counts toward the office’s read list (289).
* Add deadline → Calendar.
* Discuss → class chat.
* Copy / Save → toast.

**Way in.** **INTENDED** — The wiring table already names it: on notice-detail the control 'Share' goes here. The drawing shows that control without the tap. Build the tap.

**Controls and where they go.**
* [CheckCheck] I have read this → toast "Marked as read"
* [CalendarPlus] Put the deadline in my calendar → P#343 `calendar-month`
* [MessagesSquare] Talk about it in class chat → P#327 `chat-course`
* [Bookmark] Save → toast "Notice saved"
* [Copy] Copy text → toast "Copied"
* Back / close → previous screen (1 control)

**Cross-references resolved.** “(289)” = P#666 `office-readcounts`

---
### P#352 · A#470 · `notice-attachment` · Open the attached picture, PDF or Library file
**NEW** · nothing in the app yet

**Purpose.** A full-screen reader with pinch to zoom, page counter, share and download. The same viewer opens Study Library files.

**Design notes (interactions).**
* Download → saved offline (My files).
* Share → Share sheet.
* Page jump → thumbnails.

**Way in.** Tap from P#347 `class-detail` ([FileText] Week 5 · Pro…), P#348 `class-page-menu` ([FileText] Week 5 · Pro…), P#348 `class-page-menu` ([Presentation] Week 4 ·…), P#348 `class-page-menu` ([FileSpreadsheet] Lab r…).

**Controls and where they go.**
* Back / close → previous screen (1 control)

---
### P#353 · A#471 · `emergency-student` · Emergency message · what a student sees
**NEW** · nothing in the app yet · always dark

**Purpose.** A full-screen red takeover above everything, even over Do Not Disturb. It says who sent it, what to do, and has one button: ‘I’m safe’ (optional).

**Design notes (interactions).**
* I’m safe → tells security you’ve seen it.
* Call security → phone call.
* Can’t be dismissed for 5 seconds so it’s read.

**Way in.** **TRIGGER** — Server push of type 'emergency' from management or security. Full screen over anything. Dismiss only with 'I've read this'.

**Controls and where they go.**
* I’m safe → toast "Security has been told you’re safe"
* [Phone] Call security → toast "Calling campus security…"

**Exit.** No Back and no forward door in the drawing. Exit: dismiss/close returns to the screen that opened it (or the route the app was on before a trigger fired). Splash exits by timer.

---
### P#354 · A#472 · `my-submissions` · Notices I sent · waiting, approved, returned
**NEW** · nothing in the app yet

**Purpose.** Class reps and lecturers can see where their notices are: waiting for the office to approve, approved and sent, or returned with a reason to fix.

**Design notes (interactions).**
* Returned → Edit and send again.
* Approved → read counts (289).
* Waiting → can cancel.

**Way in.** Tap from P#656 `notice-audience` (Send).

**Controls and where they go.**
* Edit and send again → P#665 `notice-create`
* Delete → toast "Submission deleted"
* Back / close → previous screen (1 control)
* 3 local control(s) (chips, toggles, segments): state change only

**Scenarios (STATE-MATRIX, checked in round 2).** CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: Three tabs; the Returned tab with one returned notice, office note and Edit and send again / Delete. Not drawn: Waiting tab (Cancel) and Approved tab (read count). Build: One route, three tabs. Returned -> Edit and send again; Approved -> read counts; Waiting -> Cancel. (1) waiting · (2) approved · (3) returned

**Cross-references resolved.** “(289)” = P#666 `office-readcounts`

---
### P#355 · A#139 · `notice-detail` · Notice detail
**EXTEND** · app match F-038 Notice detail (proposal)

**Purpose.** Clean reading view with attachment, reactions and a share-as-card button. Offices see read counts.

**Way in.** Tap from P#072 `home-campus` (First semester examinat…), P#089 `post-cards` ([Megaphone] Hostel allo…), P#089 `post-cards` (Read), P#205 `notice-story` (Read full notice), P#206 `notice-react` (Read full notice ↑), P#333 `campus-today` ([Wallet] Bursary cleara…) +12 more.

**Controls and where they go.**
* Office of the Registrar Official · 18 Dec · 3,412 read → P#459 `profile-roles`
* Back / close → previous screen (1 control)
* **REQUIRED (not drawn)** control containing “Share” → P#351 `notice-actions`
* **REQUIRED (not drawn)** control containing “Download” → P#352 `notice-attachment`

**Agent's note.** The app has this screen (“Notice detail”). Bring it to the design, state for state.

---
### P#356 · A#140 · `pq-list` · Past questions
**REBUILD** · app match F-046 Library · Past questions (proposal)

**Purpose.** Course-first library with upvoted answers. ‘Exam season’ mode surfaces on Home as shareable cards.

**Way in.** Tap from P#108 `feed-exam-mode` (Past questions), P#333 `campus-today` ([FileQuestionMark] Past…), P#347 `class-detail` ([FileQuestionMark] Past…).

**Controls and where they go.**
* [Search] Course code or title → P#221 `search-focus`
* [FileQuestionMark] CSC 301 Operating Systems · 12 papers [C… → P#359 `pq-detail`
* [FileQuestionMark] MTH 201 Linear Algebra II · 9 papers [Ch… → P#359 `pq-detail`
* [FileQuestionMark] GST 212 Entrepreneurship · 7 papers [Che… → P#359 `pq-detail`
* [FileQuestionMark] PHY 102 General Physics II · 15 papers [… → P#359 `pq-detail`
* Back / close → previous screen (1 control)
* 4 local control(s) (chips, toggles, segments): state change only
* Tab bar: Home · Explore · Create · Chats · Campus
* **REQUIRED (not drawn)** “My courses” → local state change
* **REQUIRED (not drawn)** “200L” → local state change
* **REQUIRED (not drawn)** “300L” → local state change
* **REQUIRED (not drawn)** “Verified” → local state change
* **REQUIRED (not drawn)** control containing “CSC” → P#357 `pq-course`
* **REQUIRED (not drawn)** control containing “upload” → P#366 `library-upload`

**Agent's note.** The app does this job in “Library · Past questions” with a different layout. Rebuild to the design.

---
### P#357 · A#473 · `pq-course` · Past questions · one course
**NEW** · nothing in the app yet

**Purpose.** Opening a course shows all its papers by year with the session and a verified tick, not one question at a time.

**Design notes (interactions).**
* Year → paper (141).
* Verified → checked by a lecturer.
* Upload → Upload a paper (146).

**Way in.** Tap from P#231 `course-page` ([FileQuestionMark] Past…).

**Controls and where they go.**
* [Upload] → P#366 `library-upload`
* [FileQuestionMark] 2025/26 · First semester [BadgeCheck] Ve… → P#359 `pq-detail`
* [FileQuestionMark] 2024/25 · Second semester [BadgeCheck] V… → P#359 `pq-detail`
* [FileQuestionMark] 2024/25 · First semester Student upload … → P#359 `pq-detail`
* [FileQuestionMark] 2023/24 · First semester [BadgeCheck] Ve… → P#359 `pq-detail`
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus

**Cross-references resolved.** “(141)” = P#359 `pq-detail`; “(146)” = P#366 `library-upload`

---
### P#358 · A#474 · `pq-answers` · Past question · answers, votes and ‘marked correct’
**NEW** · nothing in the app yet

**Purpose.** Students write answers, vote them up, and a lecturer can mark one correct with a green tick. Wrong or harmful answers can be reported.

**Design notes (interactions).**
* Write an answer → composer.
* ▲ ▼ → vote.
* Marked correct → green tick (lecturer only).
* Report → Report reasons.

**Way in.** **DOOR** — [ADD] 'All answers' row after the two Top answers. Tap: Opens `pq-answers`. (15-door-controls.md #26; picture: docs/handoff/door-frames/pq-detail.jpg)

**Controls and where they go.**
* [PenLine] Write an answer → toast "Write your answer"
* Back / close → previous screen (1 control)

**Scenarios (STATE-MATRIX).** Answer list looks. (1) Answers · (2) Votes · (3) Marked correct

---
### P#359 · A#141 · `pq-detail` · Past question · detail
**NEW** · nothing in the app yet

**Purpose.** Paper preview with upvotable answers and a lecturer-verified badge.

**Way in.** Tap from P#356 `pq-list` ([FileQuestionMark] CSC …), P#356 `pq-list` ([FileQuestionMark] MTH …), P#356 `pq-list` ([FileQuestionMark] GST …), P#356 `pq-list` ([FileQuestionMark] PHY …), P#357 `pq-course` ([FileQuestionMark] 2025…), P#357 `pq-course` ([FileQuestionMark] 2024…) +2 more.

**Controls and where they go.**
* Back / close → previous screen (1 control)

---
### P#360 · A#142 · `gpa-calc` · GPA calculator
**EXTEND** · app match F-057 GPA calculator (proposal)

**Purpose.** Add courses with units and grades; live CGPA ring with a goal slider. Saved per semester.

**Way in.** Tap from P#333 `campus-today` ([Calculator] GPA CGPA 4…), P#362 `gpa-history` ([GraduationCap] 300L · …), P#362 `gpa-history` ([GraduationCap] 200L · …).

**Controls and where they go.**
* Done → P#363 `gpa-result`
* Back / close → previous screen (1 control)
* 3 local control(s) (chips, toggles, segments): state change only
* Tab bar: Home · Explore · Create · Chats · Campus
* **REQUIRED (not drawn)** control containing “Add course” → P#361 `gpa-add-course`
* **REQUIRED (not drawn)** control containing “Cumulative” → P#362 `gpa-history`
* **REQUIRED (not drawn)** control containing “Goal” → P#362 `gpa-history`

**Agent's note.** The app has this screen (“GPA calculator”). Bring it to the design, state for state.

---
### P#361 · A#476 · `gpa-add-course` · GPA · add or change a course
**NEW** · nothing in the app yet

**Purpose.** Course name, units and grade picker. Grades follow the GSU 5-point scale. Edit and delete work on the same sheet.

**Design notes (interactions).**
* Save → recalculates instantly.
* Delete → removes the course.
* Grade picker → A to F.

**Way in.** **INTENDED** — The wiring table already names it: on gpa-calc the control 'Add course' goes here. The drawing shows that control without the tap. Build the tap.

**Controls and where they go.**
* Back / close → previous screen (2 controls)

---
### P#362 · A#477 · `gpa-history` · GPA · all semesters, goal and saved history
**NEW** · nothing in the app yet

**Purpose.** Every saved semester with its GPA, a cumulative line, and a goal tracker that says what GPA is needed next to reach it.

**Design notes (interactions).**
* Semester → course list.
* Goal → edit target.
* Share GPA card → Share pictures.

**Way in.** Tap from P#363 `gpa-result` (Save to semester history).

**Controls and where they go.**
* [GraduationCap] 300L · First semester 4.30 [ChevronRight] → P#360 `gpa-calc`
* [GraduationCap] 200L · Second semester 4.20 [ChevronRight] → P#360 `gpa-calc`
* [Share] Share my GPA card [ChevronRight] → P#079 `share-sheet`
* Back / close → previous screen (1 control)

**Scenarios (STATE-MATRIX, checked in round 2).** CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: Three stat cards (Cumulative 4.12, Goal 4.50, Needed next 4.71), an EMPTY chart, two semester rows, Share my GPA card. Not drawn: The chart bars; the goal edit sheet; the semester course list. Build: Chart: one bar per semester with a dashed goal line (D-028). Use the same CGPA as the Campus tile; the cumulative must lie between the semester GPAs (D-040). Fault D-028, D-040. (1) all semesters · (2) goal · (3) saved history

---
### P#363 · A#143 · `gpa-result` · GPA · result card
**NEW** · nothing in the app yet

**Purpose.** Shareable result card with class-of-degree projection. Private by default; sharing is opt-in.

**Way in.** Tap from P#360 `gpa-calc` (Done).

**Controls and where they go.**
* [Share] Share my result → P#079 `share-sheet`
* Save to semester history → P#362 `gpa-history`
* Back / close → previous screen (1 control)

---
### P#364 · A#144 · `library-home` · Study Library
**REBUILD** · app match F-045 Library (proposal)

**Purpose.** Everything you study from, in one searchable place: course notes, past questions, slides and textbooks, assignments. Material is uploaded by students, class reps and lecturers; lecturer-checked files get a green tick. No physical-library system needed.

**Design notes (interactions).**
* Tabs: Notes · Past questions · Slides & books · Mine.
* Course chips filter to one course.
* File → Material detail. + → Upload.
* ‘Past questions’ tab opens the full Past questions list.
* Search covers title, course code and uploader.

**Way in.** Tap from P#220 `explore-home` ([LibraryBig] Study Libr…), P#333 `campus-today` ([LibraryBig] Study Libr…), P#367 `library-upload-done` (Back to Study Library).

**Controls and where they go.**
* [FolderOpen] → P#368 `library-mine`
* [FileText] CSC 201 · Arrays & Pointers Lecture notes · 24 p… → P#365 `book-detail`
* [FileText] MTH 201 · Eigenvalues summary Study guide · 9 pa… → P#365 `book-detail`
* [FileText] STA 211 · 2023/24 exam Past question · with answ… → P#365 `book-detail`
* [FileText] GST 212 · Pitch deck template Slides · 18 slides… → P#365 `book-detail`
* [Upload] Upload → P#366 `library-upload`
* 9 local control(s) (chips, toggles, segments): state change only
* Tab bar: Home · Explore · Create · Chats · Campus
* **REQUIRED (not drawn)** “All courses” → local state change
* **REQUIRED (not drawn)** control containing “CSC” → P#378 `library-states`
* **REQUIRED (not drawn)** control containing “MTH” → P#378 `library-states`
* **REQUIRED (not drawn)** control containing “STA” → P#378 `library-states`
* **REQUIRED (not drawn)** control containing “GST” → P#378 `library-states`
* **REQUIRED (not drawn)** “Notes” → local state change
* **REQUIRED (not drawn)** “Past” → local state change

**Agent's note.** Possible twin: “Library”, matched by name. Confirm it by eye before building this row.

---
### P#365 · A#145 · `book-detail` · Material detail
**NEW** · nothing in the app yet

**Purpose.** One file: preview of the first page, who uploaded it, whether a lecturer checked it, and the actions students actually want — Download for offline, Save, Share.

**Design notes (interactions).**
* Download → saves for offline (shown in Mine).
* Save → adds to a Saved collection.
* Share → Share sheet / class chat.
* ⋯ → Report (wrong course, copyright, wrong answers).
* ‘Ask uploader’ opens a chat request.

**Way in.** Tap from P#089 `post-cards` ([FileText] CSC 301 · We…), P#089 `post-cards` (Open), P#364 `library-home` ([FileText] CSC 201 · Ar…), P#364 `library-home` ([FileText] MTH 201 · Ei…), P#364 `library-home` ([FileText] STA 211 · 20…), P#364 `library-home` ([FileText] GST 212 · Pi…) +4 more.

**Controls and where they go.**
* [Ellipsis] → P#080 `report-reasons`
* [BookmarkPlus] Save to collection [ChevronRight] → P#484 `profile-saved`
* [Share] Share to class chat [ChevronRight] → P#079 `share-sheet`
* [MessageCircle] Ask uploader a question [ChevronRight] → P#284 `chat-new`
* [ArrowDownToLine] Download · 3.2 MB → P#368 `library-mine`
* Back / close → previous screen (1 control)

---
### P#366 · A#146 · `library-upload` · Upload study material
**NEW** · nothing in the app yet

**Purpose.** Share notes with your course. Five fields and a rule reminder. Uploads are scanned automatically and reviewed by the class rep or an admin before they appear.

**Design notes (interactions).**
* Choose file → system file picker.
* Type: Notes · Slides · Past question · Textbook · Assignment.
* Upload → Sent for review.

**Way in.** Tap from P#194 `create-menu` ([FileUp] Share a file S…), P#357 `pq-course` ([Upload]), P#364 `library-home` ([Upload] Upload), P#378 `library-states` (Upload the first one).

**Controls and where they go.**
* Upload for review → P#367 `library-upload-done`
* Back / close → previous screen (1 control)

---
### P#367 · A#147 · `library-upload-done` · Upload sent
**REBUILD** · app match F-056 After upload (proposal) · state: Success

**Purpose.** Confirms it is in review and tells the student when it will be live.

**Way in.** Tap from P#366 `library-upload` (Upload for review).

**Controls and where they go.**
* See my uploads → P#368 `library-mine`
* Back to Study Library → P#364 `library-home`

**Agent's note.** Possible twin: “After upload”, matched by name. Confirm it by eye before building this row.

---
### P#368 · A#148 · `library-mine` · My files
**REBUILD** · app match F-051 File preview (proposal)

**Purpose.** Everything you uploaded or downloaded in one place, with review status and offline availability.

**Design notes (interactions).**
* Tab: Uploads / Downloads.
* Upload row → Material detail (Edit, Delete).
* Swipe left → Remove from device.

**Way in.** Tap from P#364 `library-home` ([FolderOpen]), P#365 `book-detail` ([ArrowDownToLine] Downl…), P#367 `library-upload-done` (See my uploads), P#378 `library-states` ([FileText] OS notes · C…).

**Controls and where they go.**
* [FileText] Arrays & Pointers Live · 312 downloads Live [Che… → P#365 `book-detail`
* [FileText] MTH 201 cheat-sheet In review Review [ChevronRig… → P#365 `book-detail`
* [FileText] Old STA 211 paper Removed · duplicate Removed [C… → P#365 `book-detail`
* [FileText] Eigenvalues summary 9 pages · 1.1 MB [WifiOff] [… → P#365 `book-detail`
* Back / close → previous screen (1 control)
* 2 local control(s) (chips, toggles, segments): state change only
* Tab bar: Home · Explore · Create · Chats · Campus

**Agent's note.** Possible twin: “File preview”, matched by name. Confirm it by eye before building this row.

---
### P#369 · A#475 · `offline-files` · My files · space used and removing a file
**NEW** · nothing in the app yet

**Purpose.** A bar shows how much space offline files use. Swipe a file to remove it from the phone; the cloud copy stays.

**Design notes (interactions).**
* Remove → frees space.
* Clear all → confirm.
* Download quality → Data saver.

**Way in.** **DOOR** — [FIX] Earlier register said 'My files row on library-mine'; library-mine IS the My files screen. Doors: a 'Manage' link on the 'Downloaded for offline' header, and a 'Downloads' row on settings-data. Tap: Both open `offline-files` (space used bar, swipe a file to remove from the phone). (15-door-controls.md #27; picture: docs/handoff/door-frames/library-mine.jpg)

**Controls and where they go.**
* [Trash] → toast "Removed from this phone"
* Remove all downloads → toast "All downloads removed"
* Back / close → previous screen (1 control)

**Scenarios (STATE-MATRIX).** Storage screen. (1) Space used · (2) Remove a file (confirm)

---
### P#370 · A#149 · `focus-timer` · Focus timer
**NEW** · nothing in the app yet · always dark

**Purpose.** Pomodoro-style focus with Do Not Disturb for chats. Study together with a friend adds a shared timer.

**Way in.** Tap from P#108 `feed-exam-mode` (Start focus), P#333 `campus-today` ([Timer] Focus 25 min).

**Controls and where they go.**
* [Pause] Pause → P#371 `focus-states`
* [Users] Study with a friend → P#371 `focus-states`
* Back / close → previous screen (1 control)
* 3 local control(s) (chips, toggles, segments): state change only
* **REQUIRED (not drawn)** “25 min” → local state change
* **REQUIRED (not drawn)** “45 min” → local state change
* **REQUIRED (not drawn)** “60 min” → local state change

---
### P#371 · A#478 · `focus-states` · Focus · before, paused, finished, stop early, with a friend
**NEW** · nothing in the app yet · state: 5 states

**Purpose.** Five states of the Focus timer. With a friend, both timers sync and a small avatar shows who is still focusing.

**Design notes (interactions).**
* Start → countdown ring.
* Pause → ring greys.
* Stop early → confirm, keeps minutes studied.
* Finished → points and streak.

**Way in.** Tap from P#370 `focus-timer` ([Pause] Pause), P#370 `focus-timer` ([Users] Study with a fr…).

**Controls and where they go.**
* [Play] Resume → toast "Resumed"
* Stop early → toast "Stopped. 10 min counted"
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus

**Scenarios (STATE-MATRIX, checked in round 2).** CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: Paused state (ring at 14:32, Resume, Stop early) plus a 'Focusing with Hauwa - live' row and a 'Finished: 45 min' card on the same frame. Not drawn: Before start, stop-early confirm, finished screen on its own. Build: Five states of one route: before, running, paused, stop-early confirm, finished (the result card replaces the ring, D-025). 'With a friend' is a row that appears only when a friend joined. Fault D-025. (1) before · (2) paused · (3) finished · (4) stop early · (5) with a friend

---
### P#372 · A#150 · `deals-list` · Campus Deals (partners)
**NEW** · nothing in the app yet

**Purpose.** Local partners near campus with student discounts. Distance, hours and a ‘show at counter’ code. Businesses can apply to appear here.

**Design notes (interactions).**
* Deal → Deal detail.
* ‘Own a business near GSU?’ → Partner sign-up.
* Filters: Food · Printing · Beauty · Tech · Transport.

**Way in.** Tap from P#220 `explore-home` ([Tag] Deals), P#230 `explore-states` ([Tag] Deals), P#333 `campus-today` ([Tag] Deals 6 near you), P#373 `deal-states` (See similar deals), P#625 `sponsor-why` (See all deals near me).

**Controls and where they go.**
* Food Mama Put Kitchen 15% off · 300m → P#626 `deal-detail`
* Printing Print & Copy Hub Free binding · 150m → P#626 `deal-detail`
* Beauty Glow Salon 10% off · 1.1 km → P#626 `deal-detail`
* [Store] Own a business near GSU? Reach 12,000 students. Bec… → P#627 `sponsor-onboard`
* Back / close → previous screen (1 control)
* 5 local control(s) (chips, toggles, segments): state change only
* Tab bar: Home · Explore · Create · Chats · Campus
* **REQUIRED (not drawn)** “All” → local state change
* **REQUIRED (not drawn)** “Food” → local state change
* **REQUIRED (not drawn)** “Printing” → local state change
* **REQUIRED (not drawn)** “Beauty” → local state change
* **REQUIRED (not drawn)** “Tech” → local state change
* **REQUIRED (not drawn)** control containing “Mama Put” → P#626 `deal-detail`

---
### P#373 · A#479 · `deal-states` · Deals · code already used and offer ended
**NEW** · nothing in the app yet

**Purpose.** Two honest endings on the deal page: ‘You already used this’ with the date, and ‘This offer ended’ with similar deals.

**Design notes (interactions).**
* See similar → Campus Deals list.
* Used code can’t be shown again.

**Way in.** Tap from P#626 `deal-detail` ([Bookmark]), P#626 `deal-detail` ([Clock] Valid until Fri…).

**Controls and where they go.**
* See similar deals → P#372 `deals-list`
* Back / close → previous screen (1 control)

---
### P#374 · A#151 · `campus-map` · Campus map & directions
**NEW** · nothing in the app yet

**Purpose.** Simple vector campus map with building labels. Tapping a class venue opens walking directions.

**Way in.** Tap from P#299 `send-file-loc` ([MapPin] Main Gate Dire…), P#333 `campus-today` (Directions), P#419 `rides-accepted` (GSU Main Gate · see on …), P#425 `rides-request` ([MapPin] Meet at GSU Ma…), P#626 `deal-detail` ([MapPin] Directions Beh…).

**Controls and where they go.**
* [Navigation] Go → toast "Opening directions…"
* Tab bar: Home · Explore · Create · Chats · Campus

---
### P#375 · A#480 · `map-places` · Map · search, place page, where I am and location off
**NEW** · nothing in the app yet

**Purpose.** Search a place, tap a pin for its page (hours, photos, directions), a ‘you are here’ dot, and a polite note when location is off.

**Design notes (interactions).**
* Place page → Directions.
* Where I am → centers the map.
* Location off → shows the campus without the dot.

**Way in.** **INTENDED** — The wiring table already names it: on search-results the control 'Places' goes here. The drawing shows that control without the tap. Build the tap.

**Controls and where they go.**
* [Navigation] Go → toast "Opening directions…"
* Tab bar: Home · Explore · Create · Chats · Campus

**Scenarios (STATE-MATRIX, checked in round 2).** CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: Campus map with a search pill, pins, a 'you are here' dot and a bottom place card with Go. Not drawn: Search results list, the full place page (hours, photos), the location-off note. Build: One route. Tapping a pin raises the place card; the card opens the place page. Location off: no dot and a one-line note under the search pill. (1) search · (2) place page · (3) where I am · (4) location off

---
### P#376 · A#481 · `office-student` · Offices and partners · list and office page
**NEW** · nothing in the app yet

**Purpose.** The student side of every office: hours, contacts, and four things you can do: ask for help, send a complaint, lost and found, or message them.

**Design notes (interactions).**
* Ask for help → Request form.
* Complaint or feedback → Complaint form.
* Lost and found → list and post.
* Message → chat.

**Way in.** Tap from P#349 `notices-list` ([Landmark] Offices).

**Controls and where they go.**
* [Landmark] Registry Open now · Mon–Fri 8–4 [ChevronRight] → P#377 `office-student-page`
* [Banknote] Bursary Open now · Mon–Fri 8–4 [ChevronRight] → P#377 `office-student-page`
* [ShieldCheck] Security 24 hours [ChevronRight] → P#377 `office-student-page`
* [Laptop] ICT Closed · opens 8:00 [ChevronRight] → P#377 `office-student-page`
* Back / close → previous screen (1 control)
* 2 local control(s) (chips, toggles, segments): state change only
* Tab bar: Home · Explore · Create · Chats · Campus

---
### P#377 · A#482 · `office-student-page` · Office page · request, complaint, lost and found
**NEW** · nothing in the app yet

**Purpose.** From an office page a student can send a request, file a complaint (optionally anonymous) or check lost and found. Each has its own status tracker.

**Design notes (interactions).**
* Send request → Request sent with tracking.
* Anonymous complaint → identity hidden from the office.
* Lost & found → browse, post, claim.

**Way in.** Tap from P#376 `office-student` ([Landmark] Registry Ope…), P#376 `office-student` ([Banknote] Bursary Open…), P#376 `office-student` ([ShieldCheck] Security …), P#376 `office-student` ([Laptop] ICT Closed · o…), P#459 `profile-roles` ([Landmark] Bursary [Bad…).

**Controls and where they go.**
* [Clock] Your open requests Hostel key replacement · In prog… → toast "Opening your request…"
* Send → toast "Complaint sent. Tracking #C-2041"
* Back / close → previous screen (1 control)
* 1 local control(s) (chips, toggles, segments): state change only

**Scenarios (SEPARATE, checked in round 2).** CHECKED against the frame (round 2) -> **SEPARATE**. Drawn: Office page: three tiles (Ask for help, Complaint, Lost and found), 'Your open requests', AND a New complaint form (anonymous switch) inline. Not drawn: Request form, lost-and-found browse / post / claim, status trackers. Build: Office page = the three tiles + open requests. The tiles open: request form (sheet), complaint form (sheet, anonymous switch), lost-and-found list (route). The inline complaint form is removed from the page (D-033). Fault D-033. (1) request · (2) complaint · (3) lost · (4) found

---
### P#378 · A#483 · `library-states` · Study Library · tabs, one course, search and empty
**NEW** · nothing in the app yet

**Purpose.** The four tabs (Notes, Past Qs, Slides, Books), a course page, search results, nothing found, edit or delete my own file, and why a file was removed.

**Design notes (interactions).**
* Tab → filters the file list.
* My file ⋯ → Edit / Delete.
* Removed file → reason + appeal.
* Nothing found → ‘Upload it yourself’.

**Way in.** Tap from P#231 `course-page` ([Library] Study Library…).

**Controls and where they go.**
* [FileText] OS notes · Chapter 3 By you · 1.1 MB · 42 downlo… → P#368 `library-mine`
* Upload the first one → P#366 `library-upload`
* Back / close → previous screen (1 control)
* 4 local control(s) (chips, toggles, segments): state change only
* Tab bar: Home · Explore · Create · Chats · Campus

**Scenarios (STATE-MATRIX, checked in round 2).** CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: Notes tab with a file row, a REMOVED file and the 'Why it was removed' card, plus the Slides empty state on the same frame. Not drawn: Search results, the '...' menu (Edit / Delete), the appeal. Build: Notes tab = file list incl. the removed row and its reason card; Slides tab = 'No slides for CSC 301 yet' (D-026). '...' opens Edit / Delete. Fault D-026. (1) tabs · (2) one course · (3) search · (4) empty

---
### P#379 · A#152 · `timetable-exams` · Timetable · Exams
**REBUILD** · app match F-012 Timetable (proposal)

**Purpose.** Exam countdown cards sorted by date with seat/hall, plus ‘add to Calendar’ and clash detection.

**Way in.** Tap from P#107 `today-states` (Exam details), P#346 `timetable-week`.

**Controls and where they go.**
* Back / close → previous screen (1 control)
* 3 local control(s) (chips, toggles, segments): state change only
* Tab bar: Home · Explore · Create · Chats · Campus
* **REQUIRED (not drawn)** control containing “Tap to resolve” → P#345 `exam-clash`

**Agent's note.** Possible twin: “Timetable”, matched by name. Confirm it by eye before building this row.
