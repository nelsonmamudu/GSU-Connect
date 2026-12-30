# Chapter 20 · Lecturer & Office Tools

Teaching dashboard, announcements with read counts, nudges and live class polls.

*Benchmarks:* Google Classroom · Slack announcements · Mentimeter

26 screens. NEW 23, REBUILD 3.


---
### P#642 · A#283 · `lect-home` · Lecturer · Campus home
**REBUILD** · app match I-035 Campus for a lecturer (proposal)

**Purpose.** Lecturers see their classes, start attendance, post announcements and view question polls from one dashboard.

**Way in.** Tap from P#643 `role-tools` ([Presentation] Lecturer…).

**Controls and where they go.**
* [ScanQrCode] Start attendance CSC 301 · LT2 · 8:00 AM [Chev… → P#390 `checkin-lecturer-start`
* [Users] CSC 301 128 students [ChevronRight] → P#327 `chat-course`
* [Users] CSC 205 96 students [ChevronRight] → P#654 `my-classes`
* [Megaphone] Post announcement [ChevronRight] → P#664 `office-post`
* [Send] Sent announcements 12 [ChevronRight] → P#655 `announce-sent`
* [ChartNoAxesColumn] Question poll [ChevronRight] → P#667 `class-poll`
* [Clock] Office hours [ChevronRight] → P#649 `office-hours`
* [MessageCircleQuestionMark] Student questions 2 [ChevronRig… → P#623 `lect-questions`
* [BadgeCheck] Mark answers and files [ChevronRight] → P#652 `lect-mark-correct`
* Tab bar: Home · Explore · Create · Chats · Campus
* **REQUIRED (not drawn)** control containing “CSC 205” → P#654 `my-classes`
* **REQUIRED (not drawn)** control containing “Office hours” → P#649 `office-hours`

**Agent's note.** The app does this job in “Campus for a lecturer” with a different layout. Rebuild to the design.

---
### P#643 · A#284 · `role-tools` · My role tools (hub)
**NEW** · nothing in the app yet

**Purpose.** Where every staff role finds its tools. It appears in Profile and Settings only for people whose role needs it, so no one else sees a dead door. Fixes: the lecturer, office, management, moderator and admin screens now all have a way in.

**Design notes (interactions).**
* Profile → ‘Role tools’ row opens this.
* Class rep → Class rep home. Lecturer → Lecturer home. Office → Post a notice. Management → Campus insights. Moderator → Moderation. Admin → Admin console.
* A person with two roles sees both cards.

**Way in.** Tap from P#450 `profile-me` ([Briefcase] Role tools), P#498 `settings-home` ([Briefcase] Role tools …).

**Controls and where they go.**
* [GraduationCap] Class rep Approve classmates · post to clas… → P#644 `classrep-home`
* [Presentation] Lecturer My classes · check-in · announcemen… → P#642 `lect-home`
* [Landmark] Office Notices · requests · lost & found [Chevro… → P#624 `office-home`
* [ChartLine] Management Campus insights · emergency broadcas… → P#617 `mgmt-insights`
* [ShieldExclamationPoint] Moderator Reports waiting for your… → P#622 `mod-home`
* [Settings2] Admin Full console [ChevronRight] → P#569 `admin-dashboard`
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus

---
### P#644 · A#285 · `classrep-home` · Class rep home
**NEW** · nothing in the app yet

**Purpose.** One place for a class rep’s jobs: check classmates’ sign-ups, post to the class and see who read it, class attendance, invite codes and look after the class group.

**Design notes (interactions).**
* Approvals → pending classmates (approve/decline).
* Post to class → Post a notice (class only).
* Attendance → class attendance.
* Invite codes → make/stop codes.
* Group moderation → remove a message or pause someone for a time.

**Way in.** Tap from P#643 `role-tools` ([GraduationCap] Class r…).

**Controls and where they go.**
* [UserCheck] Classmates waiting 6 [ChevronRight] → P#577 `admin-approvals`
* [Megaphone] Post to class See who read it [ChevronRight] → P#665 `notice-create`
* [ClipboardList] Class attendance [ChevronRight] → P#395 `checkin-summary`
* [Ticket] Invite codes [ChevronRight] → P#603 `admin-invites`
* [ShieldExclamationPoint] Look after the class group [Chevro… → P#326 `group-info`
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus
* **REQUIRED (not drawn)** control containing “Remove” → P#645 `class-moderate`
* **REQUIRED (not drawn)** control containing “sign-ups” → P#646 `classrep-approvals`
* **REQUIRED (not drawn)** control containing “Post” → P#647 `classrep-post`

---
### P#645 · A#549 · `class-moderate` · Class group · remove a message or pause a student
**NEW** · nothing in the app yet

**Purpose.** Class reps and lecturers can remove a message or stop someone writing for 1 hour, 1 day or the rest of the term. The row on Class rep home now opens this.

**Design notes (interactions).**
* Remove message → ‘Message removed’ line in the chat.
* Pause → timed mute, student sees why.
* Report → moderators.

**Way in.** **INTENDED** — The wiring table already names it: on classrep-home the control 'Remove' goes here. The drawing shows that control without the tap. Build the tap.

**Controls and where they go.**
* Remove message → toast "Message removed"
* Pause Sani for 1 day → toast "Sani can’t write until tomorrow"
* Report to moderators → toast "Sent to moderators"
* Back / close → previous screen (1 control)

---
### P#646 · A#550 · `classrep-approvals` · Class rep · check my classmates’ sign-ups
**REBUILD** · app match I-040 Class rep · sign-ups (proposal)

**Purpose.** A page with only the class rep’s own class (not the whole school): who is waiting, their proof, Approve or Send to admin.

**Design notes (interactions).**
* Approve → account starts.
* Send to admin → if unsure.
* Only students in this class appear.

**Way in.** **INTENDED** — The wiring table already names it: on classrep-home the control 'sign-ups' goes here. The drawing shows that control without the tap. Build the tap.

**Controls and where they go.**
* Approve → toast "Approved"
* Ask admin → toast "Sent to admin"
* Approve all with proof → toast "3 approved"
* Back / close → previous screen (1 control)

**Agent's note.** The app does this job in “Class rep · sign-ups” with a different layout. Rebuild to the design.

---
### P#647 · A#551 · `classrep-post` · Class rep · post to the class and see who read it
**NEW** · nothing in the app yet

**Purpose.** A class version of the notice page: audience is fixed to the class, the preview shows exactly what students see, and a ‘Seen by’ list follows.

**Design notes (interactions).**
* Post to class → students get a push.
* Seen by → names and times.
* Needs approval only for emergencies.

**Way in.** **INTENDED** — The wiring table already names it: on classrep-home the control 'Post' goes here. The drawing shows that control without the tap. Build the tap.

**Controls and where they go.**
* see names → P#666 `office-readcounts`
* Post to class → P#666 `office-readcounts`
* Back / close → previous screen (1 control)
* 1 local control(s) (chips, toggles, segments): state change only

---
### P#648 · A#552 · `ambassador-codes` · Ambassador · weekly invite codes
**NEW** · nothing in the app yet

**Purpose.** Ambassadors get 20 codes a week: how many are left, who joined with each, and stopped codes.

**Design notes (interactions).**
* Stop code → confirm.
* Who joined → list.
* New codes every Monday.

**Way in.** Tap from P#603 `admin-invites` (CSC200-8H3KQ2PA Amina B…), P#603 `admin-invites` (LAW100-X7M4TD9Z Zainab …), P#603 `admin-invites` (NUR400-2PQW8LJC Hauwa Y…).

**Controls and where they go.**
* Stop → toast "Code stopped"
* Make a new code → toast "Code GSU5M8 created"
* Back / close → previous screen (1 control)

---
### P#649 · A#553 · `office-hours` · Lecturer · office hours
**NEW** · nothing in the app yet

**Purpose.** Set days, times and room; students book 15-minute slots; the lecturer sees the day’s bookings. The buttons on the lecturer home now open this.

**Design notes (interactions).**
* Add hours → days and times.
* Booked slot → student, topic, Cancel.
* Students book from the lecturer’s profile.

**Way in.** Tap from P#483 `profile-lecturer` ([Clock] Tue & Thu 2:00–…), P#642 `lect-home` ([Clock] Office hours [C…), P#663 `lect-ask` ([CalendarClock] Book of…).

**Controls and where they go.**
* Cancel → toast "Booking cancelled"
* Change office hours → toast "Opening editor…"
* Back / close → previous screen (1 control)

---
### P#650 · A#554 · `lect-answer` · Lecturer · open a question, answer it and close it
**NEW** · nothing in the app yet

**Purpose.** Opening a student question shows it, a text box to answer, a switch to make the answer public (for the whole class) and ‘Mark closed’.

**Design notes (interactions).**
* Make public → appears on class page.
* Mark closed → done.
* Assign to TA → optional.

**Way in.** Tap from P#623 `lect-questions` (Will Assignment 2 cover…), P#623 `lect-questions` (Can I book office hours…).

**Controls and where they go.**
* Send answer → toast "Answer sent"
* Mark closed → toast "Question closed"
* Back / close → previous screen (1 control)
* 1 local control(s) (chips, toggles, segments): state change only

**Scenarios (ONE, checked in round 2).** CHECKED against the frame (round 2) -> **ONE**. Drawn: A student question, the answer box, 'Make answer public', Send answer, Mark closed. Not drawn: Assign to TA (optional) and the closed state. Build: One route. Assign to TA is a row under the switch. (1) open a question · (2) answer it · (3) close it

---
### P#651 · A#555 · `poll-new` · Lecturer · make a class question poll
**NEW** · nothing in the app yet

**Purpose.** A new poll: question, options, how long it’s open. Then End poll, past polls, and the page students answer on.

**Design notes (interactions).**
* Start → students get a push.
* End poll → results frozen.
* Past polls → list.

**Way in.** **INTENDED** — The wiring table already names it: on class-poll the control 'End' goes here. The drawing shows that control without the tap. Build the tap.

**Controls and where they go.**
* Start poll → toast "Poll is live"
* End poll now → toast "Poll ended"
* Back / close → previous screen (1 control)

---
### P#652 · A#655 · `lect-mark-correct` · Lecturer · mark an answer as correct
**NEW** · nothing in the app yet

**Purpose.** On a past-question page the lecturer sees Mark correct / Mark wrong on every student answer. A marked answer shows a ‘Lecturer verified’ tick to everyone and pins to the top.

**Design notes (interactions).**
* Mark correct → tick appears, answer pinned, author told.
* Mark wrong → asks for a one-line note shown under the answer.
* Remove mark → undo.
* Only the course lecturer and the class rep’s approved helpers can mark.

**Way in.** Tap from P#642 `lect-home` ([BadgeCheck] Mark answe…).

**Controls and where they go.**
* Remove mark → toast "Mark removed"
* Mark correct → toast "Marked as correct. Students are told."
* Mark wrong → toast "Marked as wrong, with a note"
* [FileText] Files waiting for your approval · 3 [ChevronRigh… → P#653 `lect-file-verify`
* Back / close → previous screen (1 control)

---
### P#653 · A#656 · `lect-file-verify` · Lecturer · mark a file as correct
**NEW** · nothing in the app yet

**Purpose.** In Study Library the lecturer can approve a student’s notes or solutions so other students know they are reliable. Approved files get a ‘Lecturer approved’ label.

**Design notes (interactions).**
* Approve → label added, uploader told.
* Needs changes → note to the uploader.
* Reject → file hidden pending the uploader’s fix.
* Opens the file preview first.

**Way in.** Tap from P#652 `lect-mark-correct` ([FileText] Files waitin…).

**Controls and where they go.**
* [BadgeCheck] Approve as correct → toast "Approved. The uploader is told."
* Ask for changes → toast "Note sent to the uploader"
* Reject → toast "File hidden until fixed"
* Back / close → previous screen (1 control)

---
### P#654 · A#556 · `my-classes` · Lecturer · my classes
**NEW** · nothing in the app yet

**Purpose.** Each class opens its own page: students, files you uploaded and attendance. CSC 205 opens now too.

**Design notes (interactions).**
* Upload file → picker.
* Students → list.
* Attendance → report.

**Way in.** Tap from P#483 `profile-lecturer` ([BookOpen] CSC 205 · Da…), P#642 `lect-home` ([Users] CSC 205 96 stud…).

**Controls and where they go.**
* [BookOpen] CSC 301 · Operating Systems 142 students · Thu 8… → P#347 `class-detail`
* [BookOpen] CSC 205 · Data Structures 96 students · Tue 10:0… → P#347 `class-detail`
* Upload a file to a class → toast "Choose a file…"
* Back / close → previous screen (1 control)

---
### P#655 · A#557 · `announce-sent` · Lecturer · sent announcements
**NEW** · nothing in the app yet

**Purpose.** A list of what you sent with read counts; open one to edit, delete or attach a file.

**Design notes (interactions).**
* Edit → composer.
* Delete → confirm.
* Attach → file picker.

**Way in.** Tap from P#642 `lect-home` ([Send] Sent announcemen…).

**Controls and where they go.**
* [Megaphone] Test moved to Monday Read by 96 of 142 · 2h [Ch… → P#666 `office-readcounts`
* [Megaphone] Lab 3 is posted Read by 130 of 142 · 3d [Chevro… → P#666 `office-readcounts`
* New announcement → P#664 `office-post`
* Back / close → previous screen (1 control)

---
### P#656 · A#558 · `notice-audience` · Notice · who gets it, with preview
**NEW** · nothing in the app yet

**Purpose.** The list to choose from (faculties, departments, levels, courses, hostels) and a live preview of the notice as students see it.

**Design notes (interactions).**
* Choose → chips.
* Expires → date.
* Send for approval if you’re not an office.

**Way in.** Tap from P#664 `office-post` ([Pin] Pin to top), P#664 `office-post` ([Paperclip] Attach file…), P#664 `office-post` ([BellRing] Send push).

**Controls and where they go.**
* Send → P#354 `my-submissions`
* Back / close → previous screen (1 control)
* 3 local control(s) (chips, toggles, segments): state change only

---
### P#657 · A#559 · `office-request-open` · Office · open a request or complaint, answer and close
**NEW** · nothing in the app yet

**Purpose.** Opening one shows the student (or ‘Anonymous’), the message, history, internal notes, and Reply, Assign, Close.

**Design notes (interactions).**
* Reply → the student gets a notification.
* Assign → another staff member.
* Close → marks resolved.

**Way in.** Tap from P#624 `office-home` (Transcript request Hauw…), P#624 `office-home` (Wrong result displayed …), P#624 `office-home` (Found: black wallet Fac…).

**Controls and where they go.**
* Reply → toast "Reply sent"
* Assign → toast "Assigned to Mr. Bala"
* Close → toast "Marked resolved"
* Back / close → previous screen (1 control)

**Scenarios (ONE, checked in round 2).** CHECKED against the frame (round 2) -> **ONE**. Drawn: Request header, message, internal note, Reply / Assign / Close. Not drawn: History list. Build: One route; history is a collapsible section under the message. (1) open a request or complaint · (2) answer · (3) close

---
### P#658 · A#560 · `lostfound-admin` · Office · lost and found, library hours and new arrivals
**NEW** · nothing in the app yet

**Purpose.** Add a found item with photo, give it back (with the claimant’s ID) and set opening hours that students see on the office page.

**Design notes (interactions).**
* Add item → camera + description.
* Give back → asks for ID.
* Hours → shown on the office page.

**Way in.** **INTENDED** — The wiring table already names it: on office-home the control 'Lost' goes here. The drawing shows that control without the tap. Build the tap.

**Controls and where they go.**
* Give back → toast "Marked returned"
* Add a found item → toast "Opening camera…"
* Back / close → previous screen (1 control)
* 3 local control(s) (chips, toggles, segments): state change only

**Scenarios (SEPARATE, checked in round 2).** CHECKED against the frame (round 2) -> **SEPARATE**. Drawn: Found items with Give back, a Library hours row, Add a found item. Not drawn: Add-item form (camera + description), give-back ID check, hours editor. Build: Four pieces: this list (drawn), add-item sheet, give-back sheet (asks for ID), hours editor. (1) lost · (2) found · (3) library hours · (4) new arrivals

---
### P#659 · A#561 · `mgmt-survey` · Management · make a survey and see results
**NEW** · nothing in the app yet

**Purpose.** Short surveys to students (3 to 8 questions). Results are aggregate only, with response rate and department split.

**Design notes (interactions).**
* Make survey → question builder.
* Results → bars.
* Never shows individual answers.

**Way in.** Tap from P#617 `mgmt-insights` ([ClipboardList] Surveys).

**Controls and where they go.**
* New survey → toast "Opening builder…"
* Back / close → previous screen (1 control)

---
### P#660 · A#562 · `mgmt-concern` · Management · open one concern
**NEW** · nothing in the app yet

**Purpose.** A concern is a theme from many posts (for example ‘hostel water’). Opening it shows counts and trend, never who wrote the posts, and who it’s been assigned to.

**Design notes (interactions).**
* Assign → an office.
* Mark addressed → closes.
* Never shows authors.

**Way in.** Tap from P#617 `mgmt-insights` (Hostel water supply ↑ 3…), P#617 `mgmt-insights` (Exam timetable clash ↑ …), P#617 `mgmt-insights` (Transport fares ↓ 9%).

**Controls and where they go.**
* Assign to an office → toast "Assigned"
* Mark addressed → toast "Marked addressed"
* Back / close → previous screen (1 control)

---
### P#661 · A#563 · `emergency-compose` · Emergency broadcast · who gets it, how serious, second person confirms
**NEW** · nothing in the app yet

**Purpose.** Choose audience (all, hostels, a faculty), severity (Info, Warning, Emergency), write it, then a second authorised person must confirm before it sends. After: ‘All clear’.

**Design notes (interactions).**
* Send for confirmation → second person gets a push.
* Confirmed → sent to everyone.
* All clear → ends the alert.

**Way in.** Tap from P#621 `mgmt-broadcast` ([Siren] Send to all stu…).

**Controls and where they go.**
* Ask Registrar to confirm → toast "Confirmation requested"
* Send ‘All clear’ → toast "All clear sent"
* Back / close → previous screen (1 control)

**Scenarios (SEPARATE, checked in round 2).** CHECKED against the frame (round 2) -> **SEPARATE**. Drawn: The waiting state: 'Needs a second person', a three-step progress list, Ask Registrar to confirm and Send 'All clear'. Not drawn: The compose form (audience, severity, text) and the second person's confirm screen; sent state. Build: Three screens: compose form (not drawn: audience chips, severity chips, text, Ask to confirm), status (drawn; Send 'All clear' appears only after Sent), confirm screen for the second person (D-039). Fault D-039. (1) who gets it · (2) how serious · (3) second person confirms

---
### P#662 · A#564 · `mod-report-open` · Moderator · open a report, vote and see the result
**NEW** · nothing in the app yet

**Purpose.** A report page shows the reported content, the reason, the history of the account and the strikes. Two moderators vote; they never see who wrote an anonymous post.

**Design notes (interactions).**
* Dismiss / Remove / Remove + strike.
* Second moderator votes → result.
* Anonymous posts show ‘Author hidden’.

**Way in.** Tap from P#622 `mod-home` (Harassment · Comment 3 …), P#622 `mod-home` (Nudity · Photo post 2 r…), P#622 `mod-home` (Spam · Marketplace-styl…).

**Controls and where they go.**
* Remove + strike → toast "Vote recorded: remove + strike"
* Remove → toast "Vote recorded: remove"
* Dismiss → toast "Vote recorded: dismiss"
* Back / close → previous screen (1 control)

**Scenarios (STATE-MATRIX, checked in round 2).** CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: Report to vote on: content, author hidden, 1 remove 0 dismiss, Remove + strike / Remove / Dismiss. Not drawn: The result state after the second vote; 'you voted' state. Build: One route. After your vote the buttons lock; the second moderator's vote closes the report and shows the result. (1) open a report · (2) vote · (3) see the result

---
### P#663 · A#286 · `lect-ask` · Ask a lecturer (student side)
**NEW** · nothing in the app yet

**Purpose.** A student asks a question from the lecturer’s profile or from class detail. Rate-limited to 3 open questions per student.

**Design notes (interactions).**
* Send → toast ‘Sent’; answer arrives as a notification.
* Book office hours → time slots.

**Way in.** Tap from P#347 `class-detail` ([MessageCircleQuestionM…), P#483 `profile-lecturer` ([MessageCircle] Ask a q…).

**Controls and where they go.**
* Send question → P#483 `profile-lecturer`
* [CalendarClock] Book office hours instead → P#649 `office-hours`
* Back / close → previous screen (3 controls)

---
### P#664 · A#287 · `office-post` · Post announcement
**NEW** · nothing in the app yet · state: Keyboard

**Purpose.** Verified offices and lecturers post to a class or the whole school with read-counts. Preview shows the gold-ring card.

**Way in.** Tap from P#642 `lect-home` ([Megaphone] Post announ…), P#655 `announce-sent` (New announcement).

**Controls and where they go.**
* Publish → P#666 `office-readcounts`
* [Pin] Pin to top → P#656 `notice-audience`
* [Paperclip] Attach file [ChevronRight] → P#656 `notice-audience`
* [BellRing] Send push → P#656 `notice-audience`
* Back / close → previous screen (1 control)
* 2 local control(s) (chips, toggles, segments): state change only

---
### P#665 · A#288 · `notice-create` · Post a notice (who gets it)
**REBUILD** · app match I-031 Post a notice (proposal)

**Purpose.** Audience, expiry and preview for official notices. Class reps reach their class; offices reach the school, a faculty, a department or a level.

**Design notes (interactions).**
* Audience picker shows the exact count before sending.
* Expires: 1 day · 1 week · until I remove it.
* Send → Notice detail. Pin, push or silent.

**Way in.** Tap from P#194 `create-menu` ([Megaphone] Post a noti…), P#354 `my-submissions` (Edit and send again), P#624 `office-home` (New notice), P#644 `classrep-home` ([Megaphone] Post to cla…).

**Controls and where they go.**
* Send notice → P#355 `notice-detail`
* Back / close → previous screen (1 control)
* 4 local control(s) (chips, toggles, segments): state change only
* **REQUIRED (not drawn)** control containing “Send to” → P#656 `notice-audience`
* **REQUIRED (not drawn)** control containing “Expires” → P#656 `notice-audience`

**Agent's note.** The app does this job in “Post a notice” with a different layout. Rebuild to the design.

---
### P#666 · A#289 · `office-readcounts` · Announcement · read counts
**NEW** · nothing in the app yet

**Purpose.** See who read it and who didn’t, with a one-tap nudge to the unread group.

**Way in.** Tap from P#647 `classrep-post` (see names), P#647 `classrep-post` (Post to class), P#655 `announce-sent` ([Megaphone] Test moved …), P#655 `announce-sent` ([Megaphone] Lab 3 is po…), P#664 `office-post` (Publish).

**Controls and where they go.**
* [BellRing] Nudge 36 unread → toast "Nudge sent"
* Sani Garba Last seen 2d ago → toast "Nudge sent"
* Blessing Eze Last seen 5h ago → toast "Nudge sent"
* Back / close → previous screen (1 control)

---
### P#667 · A#290 · `class-poll` · Class question poll
**NEW** · nothing in the app yet

**Purpose.** Anonymous live poll to the class during a lecture, with real-time results on the lecturer’s phone.

**Way in.** Tap from P#642 `lect-home` ([ChartNoAxesColumn] Que…).

**Controls and where they go.**
* Back / close → previous screen (1 control)
* **REQUIRED (not drawn)** control containing “End” → P#651 `poll-new`
