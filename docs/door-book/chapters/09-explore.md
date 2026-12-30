# Chapter 09 · Explore & Search

Discovery hub, search states (recent, typing, results, empty) and people to connect with.

*Benchmarks:* Instagram Explore · TikTok Discover · Apple Spotlight search

17 screens. EXTEND 1, NEW 12, REBUILD 4.


---
### P#220 · A#096 · `explore-home` · Explore
**REBUILD** · app match G-001 Explore · People (proposal)

**Purpose.** Discovery hub: search, shortcuts (Anonymous, Clips, Events, Marketplace, Ride share), Clash scoreboard, trending and people to connect with.

**Design notes (interactions).**
* Search bar → Search (keyboard).
* Shortcut tiles → their hubs.
* Clash card → Clash hub.
* Photo grid → Post detail / Clips.

**Way in.** Tab bar (Explore).

**Controls and where they go.**
* [Search] Search people, gist, courses → P#222 `search-recent`
* [Ghost] Anonymous → P#129 `pulse-feed`
* [Clapperboard] Clips → P#215 `clips-intro`
* [Ticket] Events → P#434 `events-home`
* [ShoppingBag] Market → P#396 `market-home`
* [Car] Ride share → P#416 `rides-home`
* [LibraryBig] Study Library → P#364 `library-home`
* [Tag] Deals → P#372 `deals-list`
* [Star] Spotlight → P#255 `spotlight`
* [Radio] Live → P#265 `live-list`
* [ScanLine] Scan → P#235 `qr-scan`
* [Swords] Campus Clash · Week 3 2d left Science vs Arts 58% … → P#237 `clash-hub`
* Tab bar: Home · Explore · Create · Chats · Campus
* **REQUIRED (not drawn)** control containing “Study partners” → P#227 `study-partners`
* **REQUIRED (not drawn)** control containing “Clubs” → P#228 `clubs`

**Agent's note.** Possible twin: “Explore · People”, matched by name. Confirm it by eye before building this row.

---
### P#221 · A#097 · `search-focus` · Search · focused
**NEW** · nothing in the app yet · state: Keyboard

**Purpose.** Recent searches, suggested topics and live autocomplete. Clear-all in one tap.

**Design notes (interactions).**
* Type → live results (People / Posts / Courses).
* Tap recent → results. X removes one.

**Way in.** Tap from P#356 `pq-list` ([Search] Course code or…).

**Controls and where they go.**
* [Search] exam timetable [ArrowUpLeft] → P#223 `search-results`
* [Search] exam hall seating [ArrowUpLeft] → P#223 `search-results`
* [Search] exam past questions CSC [ArrowUpLeft] → P#223 `search-results`
* [Search] exam anxiety tips [ArrowUpLeft] → P#223 `search-results`
* Back / close → previous screen (1 control)

---
### P#222 · A#098 · `search-recent` · Search · recents & trending
**NEW** · nothing in the app yet

**Purpose.** Before typing: recent searches with removal and a trending list.

**Way in.** Tap from P#069 `home-foryou` ([Search]), P#070 `home-foryou-anon` ([Search]), P#071 `home-following` ([Search]), P#072 `home-campus` ([Search]), P#073 `home-loading` ([Search]), P#074 `home-refresh` ([Search]) +33 more.

**Controls and where they go.**
* Clear all → toast "Search history cleared"
* [Clock] Dr. Abdullahi [X] → P#223 `search-results`
* [Clock] MTH 201 past questions [X] → P#223 `search-results`
* [Clock] Hostel B [X] → P#223 `search-results`
* [Clock] xyzzy [X] → P#233 `search-empty`
* #FacultyWeek → P#223 `search-results`
* #ExamSeason → P#223 `search-results`
* Convocation → P#223 `search-results`
* Jollof Thursday → P#223 `search-results`
* Ride share → P#223 `search-results`
* #GSU2025 → P#223 `search-results`
* Back / close → previous screen (1 control)
* **REQUIRED (not drawn)** control containing “Dr. Abdullahi” → P#223 `search-results`

---
### P#223 · A#099 · `search-results` · Search results
**EXTEND** · app match G-025 Search results (proposal)

**Purpose.** Tabbed results: Top, People, Posts, Courses, Places. People rows show department and a connect button.

**Way in.** Tap from P#221 `search-focus` ([Search] exam timetable…), P#221 `search-focus` ([Search] exam hall seat…), P#221 `search-focus` ([Search] exam past ques…), P#221 `search-focus` ([Search] exam anxiety t…), P#222 `search-recent` ([Clock] Dr. Abdullahi […), P#222 `search-recent` ([Clock] MTH 201 past qu…) +7 more.

**Controls and where they go.**
* Connect → toast "Connected"
* Back / close → previous screen (1 control)
* 5 local control(s) (chips, toggles, segments): state change only
* **REQUIRED (not drawn)** “Top” → local state change
* **REQUIRED (not drawn)** control containing “People” → P#224 `search-people-tab`
* **REQUIRED (not drawn)** “Posts” → local state change
* **REQUIRED (not drawn)** control containing “Courses” → P#231 `course-page`
* **REQUIRED (not drawn)** control containing “Places” → P#375 `map-places`
* **REQUIRED (not drawn)** control containing “Notices” → P#350 `notices-search`

**Agent's note.** The app has this screen (“Search results”). Bring it to the design, state for state.

---
### P#224 · A#491 · `search-people-tab` · Search results · People, Posts, Courses and Places tabs
**NEW** · nothing in the app yet

**Purpose.** Each tab has its own result row. People rows have Connect; Courses open a course page; Places open the map. Filters sit at the top right.

**Design notes (interactions).**
* Filters → Faculty · Department · Level · Role (explore-filters).
* Person → profile. Course → Course page (course-page).
* Place → Campus map.

**Way in.** Tap from P#225 `explore-filters` (Show 28 results).

**Controls and where they go.**
* [SlidersHorizontal] → P#225 `explore-filters`
* Ibrahim Musa Computer Science · 200L · 14 mutuals Connect → P#462 `profile-other`
* Connect → toast "Connected"
* Chidi Okafor Biochemistry · 200L · 3 mutuals Connected → P#462 `profile-other`
* Connected → toast "Connected"
* Maryam Isa Microbiology · 400L Connect → P#462 `profile-other`
* 5 local control(s) (chips, toggles, segments): state change only

**Scenarios (STATE-MATRIX, checked in round 2).** CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: Search with 'ibra' typed, chip row (Top, People, Posts, Courses, Places), People rows with Connect; the grey area is the keyboard. Not drawn: Posts, Courses and Places result rows; the Filters sheet (explore-filters is its own frame). Build: One route, five tabs. People rows: Connect / Connected. Courses -> course-page; Places -> campus-map; filters icon -> explore-filters. (1) People · (2) Posts · (3) Courses · (4) Places tabs

---
### P#225 · A#492 · `explore-filters` · Search · filters
**REBUILD** · app match G-010 Filters (proposal) · state: Sheet

**Purpose.** Faculty, department, level and role. Applied filters show as chips; Reset clears all.

**Design notes (interactions).**
* Show results → applies.
* Role: Students, Lecturers, Class reps, Offices.

**Way in.** Tap from P#224 `search-people-tab` ([SlidersHorizontal]).

**Controls and where they go.**
* Show 28 results → P#224 `search-people-tab`
* Back / close → previous screen (2 controls)
* 12 local control(s) (chips, toggles, segments): state change only

**Agent's note.** Possible twin: “Filters”, matched by name. Confirm it by eye before building this row.

---
### P#226 · A#493 · `reps-lecturers` · Class reps and lecturers lists
**NEW** · nothing in the app yet

**Purpose.** ‘Creators’, ‘Class reps’ and ‘Lecturers’ cards on People to connect with open their own lists, filtered to your faculty by default.

**Design notes (interactions).**
* Row → profile.
* Message a class rep → chat.
* Lecturers show office hours.

**Way in.** **DOOR** — [ADD] Two cards 'Class reps' and 'Lecturers' above the grid (For you tab). Tap: Each opens `reps-lecturers` with its segment preselected (the segmented control there is Class reps | Lecturers | Creators; the Creators tab here keeps its own tab). (15-door-controls.md #16; picture: docs/handoff/door-frames/explore-people.jpg)

**Controls and where they go.**
* Amina Bello 300L Mass Comm · Class rep Connect → P#462 `profile-other`
* Connect → toast "Connected"
* Sani Garba 300L Economics · Class rep Connect → P#462 `profile-other`
* Blessing Eze 300L Accounting · Class rep Connect → P#462 `profile-other`
* Back / close → previous screen (1 control)
* 3 local control(s) (chips, toggles, segments): state change only

---
### P#227 · A#494 · `study-partners` · Study partners
**NEW** · nothing in the app yet

**Purpose.** Matches students taking the same courses at the same level. Invite one with a message; when they accept you’re connected and a study chat opens.

**Design notes (interactions).**
* Invite → ‘Invite sent’.
* Connected → Chat.
* Courses used for matching are your registered courses.

**Way in.** **INTENDED** — The wiring table already names it: on explore-home the control 'Study partners' goes here. The drawing shows that control without the tap. Build the tap.

**Controls and where they go.**
* Invite → toast "Study invite sent"
* Invite sent → toast "Invite already sent"
* Connected → P#286 `chat-thread`
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus

---
### P#228 · A#495 · `clubs` · Clubs and societies · list, page, join and create
**NEW** · nothing in the app yet

**Purpose.** Clubs have a page with members, events and posts. Anyone can join public clubs; creating one needs 5 founding members and an office approval.

**Design notes (interactions).**
* Join → ‘Joined’ and the club chat opens.
* Create a club → form with founding members.
* Events → Event detail.

**Way in.** Tap from P#459 `profile-roles` ([Users] GDSC GSU [Badge…).

**Controls and where they go.**
* Join → toast "Joined. Club chat opened"
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus

**Scenarios (SEPARATE, checked in round 2).** CHECKED against the frame (round 2) -> **SEPARATE**. Drawn: The clubs list only: a two-column grid of club cards, Join buttons, '+' top right. Not drawn: The club page (members, events, posts), the Joined state, the create form with five founding members. Build: Three screens: clubs (list, drawn), club page (not drawn: header, Join, Members / Events / Posts tabs, same pattern as dept-members) and club-create (not drawn: name, about, add five founding members, Submit for office approval). (1) list · (2) page · (3) join · (4) create

---
### P#229 · A#496 · `qr-results` · After a QR scan · ticket, class and ‘not our code’
**NEW** · nothing in the app yet

**Purpose.** Scanning isn’t only for people. A ticket opens its check-in result, a class code opens check-in, anything else says kindly that it isn’t a GSU Connect code.

**Design notes (interactions).**
* Ticket → Valid / Already used.
* Class code → Check in.
* Not ours → ‘This isn’t a GSU Connect code’, Scan again.

**Way in.** Tap from P#235 `qr-scan` ([Flashlight]).

**Controls and where they go.**
* Check in guest → toast "Guest checked in ✓"
* Check in → P#380 `checkin-student`
* Scan again → P#235 `qr-scan`
* Back / close → previous screen (1 control)

**Scenarios (STATE-MATRIX, checked in round 2).** CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: Three outcomes stacked as cards: Ticket valid (Check in guest), Class found (Check in), 'This isn't a GSU Connect code' (Scan again). Not drawn: Ticket already used; a full-screen result layout (each outcome is drawn as a card). Build: One route with ONE result at a time: ticket valid / ticket used / class code / not ours. The stacked frame is a legend, not a list (D-041). Fault D-041. (1) ticket · (2) class · (3) ‘not our code’

---
### P#230 · A#497 · `explore-states` · Explore · launch version, empty, loading and failed
**NEW** · nothing in the app yet · state: Flags + states

**Purpose.** At launch Explore hides the Market and Rides tiles (feature flags). It also has loading shimmer, empty and could-not-load states.

**Design notes (interactions).**
* Tiles reappear when the admin turns the flag on.
* Try again → reload.

**Way in.** **STATE** — Launch version (Market and Rides tiles removed because their switches are dark), empty, loading, failed.

**Controls and where they go.**
* [Trophy] Clash → P#237 `clash-hub`
* [Gift] Daily Drop → P#252 `drop-intro`
* [CalendarDays] Events → P#434 `events-home`
* [Tag] Deals → P#372 `deals-list`
* Try again → toast "Loading…"
* Tab bar: Home · Explore · Create · Chats · Campus

**Scenarios (STATE-MATRIX).** Launch version plus three states of explore-home. (1) Launch (Market + Rides tiles absent) · (2) Empty · (3) Loading · (4) Failed

---
### P#231 · A#498 · `course-page` · Course page
**NEW** · nothing in the app yet

**Purpose.** What a course result opens: lecturer, schedule, files, the class room, past questions and the people taking it.

**Design notes (interactions).**
* Join class room → Class room.
* Files → Study Library.
* Lecturer → profile.

**Way in.** Tap from P#454 `profile-about` ([BookOpen] CSC 301 · Op…), P#454 `profile-about` ([BookOpen] CSC 205 · Da…), P#454 `profile-about` ([BookOpen] MTH 201 · Li…).

**Controls and where they go.**
* Dr. Abdullahi Lecturer · office hours Tue & Thu [ChevronRig… → P#483 `profile-lecturer`
* [MessagesSquare] Class room [ChevronRight] → P#327 `chat-course`
* [Library] Study Library files [ChevronRight] → P#378 `library-states`
* [FileQuestionMark] Past questions [ChevronRight] → P#357 `pq-course`
* [CalendarClock] Thu 8:00 · LT3 [ChevronRight] → P#347 `class-detail`
* Back / close → previous screen (1 control)

---
### P#232 · A#499 · `invites-mine` · My invites · codes left, used and finished
**NEW** · nothing in the app yet

**Purpose.** A student’s or ambassador’s own list: codes left this week, who joined with each, and ‘all used’ when the allowance is gone.

**Design notes (interactions).**
* Copy / Share → toast or share sheet.
* Code row → who joined.
* All used → ‘More next Monday’.

**Way in.** **DOOR** — [ADD] 'My invites' row under the Campus Connector progress bar. Tap: Opens `invites-mine`. Sub line: '3 codes left this week'; after all used: 'All used'. (15-door-controls.md #17; picture: docs/handoff/door-frames/explore-invite.jpg)

**Controls and where they go.**
* Copy → toast "Code copied"
* Invite friends → P#236 `explore-invite`
* Back / close → previous screen (1 control)

**Scenarios (STATE-MATRIX, checked in round 2).** CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: Counters (7 left this week, 3 joined, 0 waiting), a codes list with one active and one ALL USED code, Invite friends. Not drawn: The 'all used' state: counters at 0 left, Invite friends disabled, text 'More next Monday'. Build: One route. Allowance 10 per week. At 0 left the button is disabled and the footer says 'More arrive next Monday'. A code row opens who joined. (1) codes left · (2) used · (3) finished

---
### P#233 · A#100 · `search-empty` · Search · no results
**REBUILD** · app match G-025 Search results (proposal) · state: Empty

**Purpose.** Helpful empty state with spelling tips and a way to ask the campus.

**Way in.** Tap from P#222 `search-recent` ([Clock] xyzzy [X]).

**Controls and where they go.**
* Ask anonymously → P#131 `pulse-compose`
* Back / close → previous screen (1 control)

**Agent's note.** The app does this job in “Search results” with a different layout. Rebuild to the design.

---
### P#234 · A#101 · `explore-people` · People to connect with
**REBUILD** · app match G-002 People · scrolled 1 (proposal)

**Purpose.** Suggestions grouped by department, class reps and creators. Card carousel with mutuals.

**Way in.** Tap from P#096 `home-empty-following` (Find people), P#109 `feed-ends` (Find people), P#214 `clips-tabs-states` (Find people).

**Controls and where they go.**
* [UserPlus] → P#236 `explore-invite`
* Connect → toast "Connected"
* Back / close → previous screen (1 control)
* 3 local control(s) (chips, toggles, segments): state change only
* Tab bar: Home · Explore · Create · Chats · Campus

**Agent's note.** Possible twin: “People · scrolled 1”, matched by name. Confirm it by eye before building this row.

---
### P#235 · A#102 · `qr-scan` · Scan QR
**NEW** · nothing in the app yet · always dark

**Purpose.** One scanner for profile QR codes, event tickets and class check-in QR. Detects the type and routes automatically.

**Design notes (interactions).**
* Detected profile → Profile.
* Detected ticket → Ticket check.
* Detected class QR → Check-in success.

**Way in.** Tap from P#220 `explore-home` ([ScanLine] Scan), P#229 `qr-results` (Scan again), P#380 `checkin-student` ([ScanQrCode]), P#476 `profile-qr` ([ScanLine] Scan someone…), P#477 `profile-qr-back` ([ScanLine] Scan someone…).

**Controls and where they go.**
* [Flashlight] → P#229 `qr-results`
* (avatar / icon) → P#480 `card-scanned`
* [Image] Choose from photos → P#064 `perm-photos`
* Back / close → previous screen (1 control)

---
### P#236 · A#103 · `explore-invite` · Invite friends
**NEW** · nothing in the app yet · state: Sheet

**Purpose.** Class reps and ambassadors share a personal invite code. Each approved friend fast-tracks review and earns the inviter progress toward a badge.

**Way in.** Tap from P#232 `invites-mine` (Invite friends), P#234 `explore-people` ([UserPlus]).

**Controls and where they go.**
* [Copy] Copy → toast "Code copied"
* [MessageCircle] Share on WhatsApp → P#079 `share-sheet`
* [Share] More options → P#079 `share-sheet`
* Back / close → previous screen (2 controls)
* Tab bar: Home · Explore · Create · Chats · Campus
* **REQUIRED (not drawn)** control containing “Campus Connector” → P#248 `badge-page`
