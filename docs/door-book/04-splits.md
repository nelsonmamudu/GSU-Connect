# 04 · Frames that hold several scenarios

How: **STATE-MATRIX** one route, several states · **VARIANT-SET** one component, several kinds · **SEPARATE** split into real screens/frames · **REFERENCE** component sheet, no route. 'auto' = detected from the title; confirm against the frame.

## P#020 `pw-new` · Set a new password — STATE-MATRIX (checked, round 2)
CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: Weak strength bar + rule checklist (2 of 3 ticked) and the 'passwords don't match' error on the confirm field, both at once; keyboard area grey. Not drawn: Strong password + match (button enabled), empty state (button disabled), show-password eye on both fields. Build: One route. States: empty / weak / strong; confirm: empty / mismatch / match. Button is disabled until all rules pass and the fields match. Button pinned under the form (D-023). Fault D-023.

1. Weak
2. mismatch

## P#031 `su-dept-list` · Sign-up · department list — STATE-MATRIX
List plus the 'my department is missing' form (typed name goes to an admin).

1. Search + faculty groups
2. Missing department (type it)

## P#033 `su-handle-taken` · Sign-up · handle problems — STATE-MATRIX
Error states of the Handle field on su-details.

1. Taken + 3 alternatives
2. Too short / too long
3. Bad characters
4. Reserved name

## P#046 `su-invite-bad` · Sign-up · invite code problems — STATE-MATRIX
Four honest messages under the invite field.

1. Code not found
2. Code used up
3. Code expired
4. Code from a blocked chain

## P#068 `perm-denied-set` · Microphone, photos and location refused — VARIANT-SET
One layout, three permissions.

1. Microphone
2. Photos
3. Location

## P#088 `post-voice-text` · Feed · voice post and coloured text post — VARIANT-SET
Two looks.

1. Voice post (waveform)
2. Coloured text post

## P#089 `post-cards` · Feed · event, notice, deal, item, file and shared post cards — VARIANT-SET
Six card types in one frame. Build one FeedCard component with six kinds.

1. Event card (Going)
2. Notice card (Read)
3. Deal card (Get)
4. Item card (View)
5. File card (Open)
6. Shared-post card

## P#101 `post-states` · Post · pinned, comments off and edited — STATE-MATRIX
Three badges/looks of post-detail.

1. Pinned
2. Comments off
3. Edited label

## P#105 `dept-members` · Department page · members, leave and recent — STATE-MATRIX (checked, round 2)
CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: Department page with the Members tab selected: member rows with Connect / Connected and the note 'Your own department can't be left'. Not drawn: Top, Recent and Moments tab bodies; the '...' menu (Mute department, Share, Leave) and the leave confirmation. Build: One route with four tabs (Top, Recent, Moments, Members); '...' opens a sheet. Leave is hidden on your own department (the note replaces it).

1. members
2. leave
3. recent

## P#107 `today-states` · Today card · other days — STATE-MATRIX
Five looks of the Today card on home-foryou. Not a destination (D-007).

1. Class now
2. Nothing today
3. Weekend
4. Exam day
5. No timetable yet

## P#109 `feed-ends` · Feed · the ends — STATE-MATRIX
Four list endings. Each is the last row of a list, not a screen.

1. Nothing in For You yet
2. Campus has no posts
3. You're all caught up
4. Couldn't load more (retry)

## P#121 `comments-empty` · Comments · none yet and could not load — STATE-MATRIX
Two states of comments-sheet.

1. None yet (first-comment prompt)
2. Could not load (Try again)

## P#123 `post-removed` · Post removed · reason, strike and appeal — ONE (checked, round 2)
CHECKED against the frame (round 2) -> **ONE**. Drawn: One screen: what was removed, the rule, the strike (1 of 3, ends 12 Mar 2027), Appeal and Read the guidelines. Not drawn: Nothing; reason, strike and appeal are three sections of the same screen. Build: One route. Buttons: Appeal this decision -> appeal-write; Read the guidelines -> community guidelines; strike row -> my-strikes.

1. reason
2. strike
3. appeal

## P#136 `gist-attach` · Anonymous · add a photo, poll, voice note or topic — STATE-MATRIX (checked, round 2)
CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: Anonymous composer with the Poll panel open (question, two options, Add option) and the four icons under it (photo, poll, voice, topic). Not drawn: Photo panel (face-blur option), Voice panel (mask on, cannot be turned off), # Topic list. Build: A panel state of the composer (one open at a time, opened by the four icons). Poll panel as drawn: 2 to 4 options. Voice is always masked.

1. add a photo
2. poll
3. voice note or topic

## P#137 `gist-media-feed` · Anonymous · photo post and poll post in the feed — VARIANT-SET
Two anonymous card looks.

1. Photo gist
2. Poll gist

## P#140 `anon-staff-view` · Anonymous · lecturer, staff and management view — STATE-MATRIX (checked, round 2)
CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: Staff banner ('You're reading as staff'), an anonymous card AND the management totals card, all in one frame. Not drawn: The management-only screen (totals and themes, no cards). Build: Two states of the anonymous feed by role: staff/lecturer = banner + feed, read-only, no reactions; management = totals and themes only, never a post (D-024). Never show both blocks to one person. Fault D-024.

1. lecturer
2. staff
3. management view

## P#146 `anon-states` · Anonymous · empty, loading and could not load — STATE-MATRIX
Four states of pulse-feed.

1. Empty
2. Loading
3. Could not load
4. Nothing for this department

## P#165 `clip-tools` · Clips · sounds, speed, timer and effects — STATE-MATRIX (checked, round 2)
CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: Record screen with the right tool rail (Flip, Speed, Timer, Effects, Flash), the Add sound pill, the speed panel open (0.3x to 3x) and the 15s/30s/60s length chooser. Not drawn: Sound list, Timer panel (3 s / 10 s), Effects tray. Build: Panels over the camera, one at a time. Sound list is a sheet; Speed and Timer are the pill rows as drawn; Effects is a tray. Closing a panel returns to the plain camera.

1. sounds
2. speed
3. timer
4. effects

## P#167 `clip-review` · Clips · play back, trim and choose the cover — STATE-MATRIX (checked, round 2)
CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: Looping preview with the tool rail (Trim, Volume, Cover, Text, Effects), the sound row and the volume mix bars. Not drawn: Trim handles state, cover-frame picker. Build: Preview is the base state. Trim shows the same handles as video trim; Cover shows a filmstrip; Volume is the mix bars as drawn. Next -> clips-publish.

1. play back
2. trim
3. choose the cover

## P#180 `event-create-2` · Create an event · cover, date, place, who can see, published — STATE-MATRIX (checked, round 2)
CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: Second step of the form: cover with 'Change cover', Starts / Ends / Place / Who can see rows, an inline date strip, Publish top right. Not drawn: Place search, audience list (Everyone / My department / Invite only), time wheels, the 'Event published' result with Share. Build: One route (step 2). Rows open sheets (date and time wheels, place search, audience list). Publish -> 'Event published' as a success state of the same route (a full-screen result with Share and View event). Publish lives here only (D-022).

1. cover
2. date
3. place
4. who can see
5. published

## P#202 `moment-video` · Video Moment · sound, pause and the 30-second limit — STATE-MATRIX (checked, round 2)
CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: A video Moment held: pause icon, progress bar, 'Held - release to continue', mute speaker top right. Not drawn: Sound on/off visual (the icon toggles) and the 30-second limit bar (that belongs to the recording screen). Build: Viewer state: playing / held. Speaker toggles sound. The 30 s limit bar is a recording-screen element: build it on the video camera, not here.

1. sound
2. pause
3. the 30-second limit

## P#204 `moment-states` · Moments · loading, failed and ended — STATE-MATRIX
Three viewer states.

1. Loading ring
2. Failed (tap to retry)
3. Ended

## P#214 `clips-tabs-states` · Clips · Connected tab, empty and loading — STATE-MATRIX
Connected tab and its states.

1. Connected tab
2. Empty
3. Loading

## P#224 `search-people-tab` · Search results · People, Posts, Courses and Places tabs — STATE-MATRIX (checked, round 2)
CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: Search with 'ibra' typed, chip row (Top, People, Posts, Courses, Places), People rows with Connect; the grey area is the keyboard. Not drawn: Posts, Courses and Places result rows; the Filters sheet (explore-filters is its own frame). Build: One route, five tabs. People rows: Connect / Connected. Courses -> course-page; Places -> campus-map; filters icon -> explore-filters.

1. People
2. Posts
3. Courses
4. Places tabs

## P#228 `clubs` · Clubs and societies · list, page, join and create — SEPARATE (checked, round 2)
CHECKED against the frame (round 2) -> **SEPARATE**. Drawn: The clubs list only: a two-column grid of club cards, Join buttons, '+' top right. Not drawn: The club page (members, events, posts), the Joined state, the create form with five founding members. Build: Three screens: clubs (list, drawn), club page (not drawn: header, Join, Members / Events / Posts tabs, same pattern as dept-members) and club-create (not drawn: name, about, add five founding members, Submit for office approval).

1. list
2. page
3. join
4. create

## P#229 `qr-results` · After a QR scan · ticket, class and ‘not our code’ — STATE-MATRIX (checked, round 2)
CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: Three outcomes stacked as cards: Ticket valid (Check in guest), Class found (Check in), 'This isn't a GSU Connect code' (Scan again). Not drawn: Ticket already used; a full-screen result layout (each outcome is drawn as a card). Build: One route with ONE result at a time: ticket valid / ticket used / class code / not ours. The stacked frame is a legend, not a list (D-041). Fault D-041.

1. ticket
2. class
3. ‘not our code’

## P#230 `explore-states` · Explore · launch version, empty, loading and failed — STATE-MATRIX
Launch version plus three states of explore-home.

1. Launch (Market + Rides tiles absent)
2. Empty
3. Loading
4. Failed

## P#232 `invites-mine` · My invites · codes left, used and finished — STATE-MATRIX (checked, round 2)
CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: Counters (7 left this week, 3 joined, 0 waiting), a codes list with one active and one ALL USED code, Invite friends. Not drawn: The 'all used' state: counters at 0 left, Invite friends disabled, text 'More next Monday'. Build: One route. Allowance 10 per week. At 0 left the button is disabled and the footer says 'More arrive next Monday'. A code row opens who joined.

1. codes left
2. used
3. finished

## P#240 `contest-entry` · Photo contest · enter, one entry, vote and winner — STATE-MATRIX
Four steps of the weekly contest, one contest screen with four states.

1. Enter a photo
2. Already entered
3. Vote on an entry
4. Winner announced

## P#241 `drop-states` · Daily Drop · played, missed and time ran out — STATE-MATRIX
Three end states of the Drop.

1. Played (answer + streak)
2. Missed (come back tomorrow)
3. Time ran out

## P#242 `drop-types` · Daily Drop · puzzle and hot-take types — VARIANT-SET
Two more Drop types beside trivia.

1. Word puzzle (5 letters)
2. One-line hot take

## P#246 `streak-milestones` · Streak · 7 and 100 days, and chat streaks — SEPARATE
Split into a milestone card per tier plus the chat-streak card.

1. 7-day card
2. 30-day card
3. 100-day card
4. Chat streak (two friends)

## P#273 `chats-unread` · Chats · Unread, Groups and Courses filters — STATE-MATRIX
Three inbox filters, each with its own empty state. Local filter on chats-list, not a route (D-008).

1. Unread (empty: all caught up)
2. Groups (empty)
3. Courses (empty)

## P#280 `chat-media` · Chat info · media, links and files — STATE-MATRIX (checked, round 2)
CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: Media tab with the photo/video grid AND the Files list underneath it. Not drawn: Links tab (link previews, 'Leaving GSU Connect' note). Build: Three exclusive tabs: Media = grid only; Links = previews; Files = the two file rows as drawn (D-027). Fault D-027.

1. media
2. links
3. files

## P#302 `voice-locked` · Voice note · locked, listen first, playing — STATE-MATRIX
Three recording states of the composer.

1. Locked (hands-free)
2. Listen first (speed, view-once)
3. Playing

## P#303 `bubble-types` · Bubbles · reply, forwarded, edited and link — VARIANT-SET
Four bubble headers.

1. Quoted reply
2. Forwarded
3. Edited
4. Link preview

## P#305 `chat-new-msgs` · New messages line, ‘Latest’ button and loading older messages — STATE-MATRIX
Three scroll states.

1. New messages line
2. Latest button (v 12)
3. Loading older

## P#308 `group-setup` · New group · name, photo and who can join — ONE (checked, round 2)
CHECKED against the frame (round 2) -> **ONE**. Drawn: One form: photo, name, description, Who can add people, Who can write, Invite link switch, people already picked. Not drawn: Nothing; it is a single screen. Build: One route. Create -> the new group chat. Rows open small pickers (Admins / Everyone).

1. name
2. photo
3. who can join

## P#310 `group-info-edit` · Group info · edit, add people, member menu and mute time — STATE-MATRIX (checked, round 2)
CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: Group info: avatar, Add people, Mute, Who can write, members with '...', Leave group, Edit top right. Not drawn: Edit mode (name and photo), add-people picker, member sheet (Make admin, Remove, Message), mute time picker (8 hours, 1 week, always). Build: Group info is the base; each row opens a sheet; Edit turns name and photo into fields with Save/Cancel. Admin-only rows are hidden for members.

1. edit
2. add people
3. member menu
4. mute time

## P#316 `class-chat-extras` · Class chat · info, ‘Seen by’ list and pinned message — SEPARATE
Three different surfaces in one frame. Split.

1. Course info sheet
2. Seen-by list
3. Pinned message

## P#321 `chat-empty-fail` · New chat with no messages, and chat didn’t load — STATE-MATRIX
Two states of chat-thread.

1. New chat, no messages (starters)
2. Chat did not load

## P#336 `call-incoming` · Call · incoming, ringing, missed, ended — SEPARATE
Four call screens. Split into four frames (switch voice_calls).

1. Incoming
2. Ringing (outgoing)
3. Missed
4. Ended

## P#337 `call-list` · Calls · list, missed and failed — ONE (checked, round 2)
CHECKED against the frame (round 2) -> **ONE**. Drawn: One list with three row kinds: missed (red name), outgoing with duration, failed with 'Try again'. Not drawn: Incoming row with duration (same layout as outgoing). Build: One route (Calls tab in Chats, behind voice_calls). Row kind = missed / outgoing / incoming / failed; the phone icon calls again.

1. list
2. missed
3. failed

## P#341 `class-add` · Timetable · add, edit and delete a class — STATE-MATRIX (checked, round 2)
CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: The 'New class' form sheet: course, day, time, room, repeats, remind me, Save class, Import from my class rep. Not drawn: Edit mode (same form with a Delete button) and the 'Delete this class?' alert. Build: One sheet, two modes. Edit shows Delete (red) under Save; Delete -> confirm alert -> row removed with toast.

1. add
2. edit
3. delete a class

## P#342 `timetable-free` · Timetable · free day, empty and changed classes — STATE-MATRIX
Three looks of the timetable.

1. Free day
2. Empty (no classes added)
3. Changed classes

## P#343 `calendar-month` · Calendar · month, events and deadlines — ONE (checked, round 2)
CHECKED against the frame (round 2) -> **ONE**. Drawn: Month grid with coloured dots, a selected day and its list (class, assignment), Add to phone calendar, '+' top right. Not drawn: A colour legend for the dots (class, deadline, event, exam). Build: One route. Dot colours = class (blue), deadline (red), event (green), exam (orange). Tap a day to fill the list. '+' -> add reminder.

1. month
2. events
3. deadlines

## P#348 `class-page-menu` · Class page · files and three-dot menu — SEPARATE
A files list and a menu share a frame.

1. Files list
2. Three-dot menu

## P#350 `notices-search` · Notices · search, filter, follow and mute an office — STATE-MATRIX (checked, round 2)
CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: Notices with the search box empty, filter chips (All, Registry, Bursary, Faculty, ICT), two offices with Following / Muted, Older notices. Not drawn: Search typing with results; Saved view. Build: One route. Typing replaces the body with results; chips filter by office; Following / Muted are the office toggles.

1. search
2. filter
3. follow
4. mute an office

## P#354 `my-submissions` · Notices I sent · waiting, approved, returned — STATE-MATRIX (checked, round 2)
CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: Three tabs; the Returned tab with one returned notice, office note and Edit and send again / Delete. Not drawn: Waiting tab (Cancel) and Approved tab (read count). Build: One route, three tabs. Returned -> Edit and send again; Approved -> read counts; Waiting -> Cancel.

1. waiting
2. approved
3. returned

## P#358 `pq-answers` · Past question · answers, votes and ‘marked correct’ — STATE-MATRIX
Answer list looks.

1. Answers
2. Votes
3. Marked correct

## P#362 `gpa-history` · GPA · all semesters, goal and saved history — STATE-MATRIX (checked, round 2)
CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: Three stat cards (Cumulative 4.12, Goal 4.50, Needed next 4.71), an EMPTY chart, two semester rows, Share my GPA card. Not drawn: The chart bars; the goal edit sheet; the semester course list. Build: Chart: one bar per semester with a dashed goal line (D-028). Use the same CGPA as the Campus tile; the cumulative must lie between the semester GPAs (D-040). Fault D-028, D-040.

1. all semesters
2. goal
3. saved history

## P#369 `offline-files` · My files · space used and removing a file — STATE-MATRIX
Storage screen.

1. Space used
2. Remove a file (confirm)

## P#371 `focus-states` · Focus · before, paused, finished, stop early, with a friend — STATE-MATRIX (checked, round 2)
CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: Paused state (ring at 14:32, Resume, Stop early) plus a 'Focusing with Hauwa - live' row and a 'Finished: 45 min' card on the same frame. Not drawn: Before start, stop-early confirm, finished screen on its own. Build: Five states of one route: before, running, paused, stop-early confirm, finished (the result card replaces the ring, D-025). 'With a friend' is a row that appears only when a friend joined. Fault D-025.

1. before
2. paused
3. finished
4. stop early
5. with a friend

## P#375 `map-places` · Map · search, place page, where I am and location off — STATE-MATRIX (checked, round 2)
CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: Campus map with a search pill, pins, a 'you are here' dot and a bottom place card with Go. Not drawn: Search results list, the full place page (hours, photos), the location-off note. Build: One route. Tapping a pin raises the place card; the card opens the place page. Location off: no dot and a one-line note under the search pill.

1. search
2. place page
3. where I am
4. location off

## P#377 `office-student-page` · Office page · request, complaint, lost and found — SEPARATE (checked, round 2)
CHECKED against the frame (round 2) -> **SEPARATE**. Drawn: Office page: three tiles (Ask for help, Complaint, Lost and found), 'Your open requests', AND a New complaint form (anonymous switch) inline. Not drawn: Request form, lost-and-found browse / post / claim, status trackers. Build: Office page = the three tiles + open requests. The tiles open: request form (sheet), complaint form (sheet, anonymous switch), lost-and-found list (route). The inline complaint form is removed from the page (D-033). Fault D-033.

1. request
2. complaint
3. lost
4. found

## P#378 `library-states` · Study Library · tabs, one course, search and empty — STATE-MATRIX (checked, round 2)
CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: Notes tab with a file row, a REMOVED file and the 'Why it was removed' card, plus the Slides empty state on the same frame. Not drawn: Search results, the '...' menu (Edit / Delete), the appeal. Build: Notes tab = file list incl. the removed row and its reason card; Slides tab = 'No slides for CSC 301 yet' (D-026). '...' opens Edit / Delete. Fault D-026.

1. tabs
2. one course
3. search
4. empty

## P#381 `checkin-states` · Check-in · no class now, already in, closed, no network — SEPARATE
Four student check-in outcomes. Split into four.

1. No class now
2. Already checked in
3. Session closed
4. No network

## P#386 `attendance-export` · Lecturer · download list, one student and past sessions — SEPARATE (checked, round 2)
CHECKED against the frame (round 2) -> **SEPARATE**. Drawn: Past sessions list, a 'One student' block (record, Send a warning, Send a shout-out) and a Download class list button. Not drawn: The CSV/PDF choice sheet; the student record as its own screen. Build: Two screens: attendance-export (sessions + Download -> format sheet) and a pushed student record opened from a student row (D-031). Fault D-031.

1. download list
2. one student
3. past sessions

## P#455 `edit-profile-more` · Edit profile · courses, study place, links and cover — SEPARATE
Four sub-editors. Split into four sheets.

1. Courses
2. Study place
3. Links
4. Cover

## P#457 `connect-states` · After Connect · connected, stop, request sent, cancel — VARIANT-SET (checked, round 2)
CHECKED against the frame (round 2) -> **VARIANT-SET**. Drawn: Five Connect button states, one per row: Connect, Connected, Connect back, Connected - both, Requested. Not drawn: The 'Stop connecting' menu and the 'Cancel request' confirm. Build: One Connect button component with state = none / connected / connect-back / mutual / requested. Used on profile, search rows and people cards. Not a route.

1. connected
2. stop
3. request sent
4. cancel

## P#458 `connections-rest` · Connections · both lists, remove, search and none yet — STATE-MATRIX
Connections.

1. Both lists
2. Remove (confirm)
3. Search
4. None yet

## P#459 `profile-roles` · Profiles · office, club and class rep — VARIANT-SET (checked, round 2)
CHECKED against the frame (round 2) -> **VARIANT-SET**. Drawn: Three profile summary cards: an office (gold badge, hours), a club (Join, events) and a class rep (Class notices, Message). Not drawn: The three full profile pages. Build: One profile header with kind = student / lecturer / office / club / class-rep. Office -> office page, Club -> club page, Class rep -> Post to class. The frame is a sheet of cards, not a screen.

1. office
2. club
3. class rep

## P#460 `profile-missing` · Profile · blocked, deleted or not found — STATE-MATRIX
Three reasons.

1. Blocked
2. Deleted
3. Not found

## P#461 `saved-collections` · Saved · open one, new collection and remove — STATE-MATRIX
Saved.

1. Open a collection
2. New collection
3. Remove

## P#488 `notif-rows-more` · Notifications · reply, vouch, reminders, results and trip rows — VARIANT-SET
Row types.

1. Reply
2. Vouch
3. Reminder
4. Result
5. Trip

## P#500 `settings-devices` · Account · devices, sign out everywhere and recovery email — STATE-MATRIX (checked, round 2)
CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: Devices: this phone, other devices with a bin, Recovery email with Change, 'Sign out everywhere else'. Not drawn: Remove-device confirm, sign-out-everywhere confirm, recovery email change with code. Build: One route; both destructive actions use the standard confirm alert; Change opens a sheet that sends a code to the new address.

1. devices
2. sign out everywhere
3. recovery email

## P#502 `data-saver-choices` · Data saver · auto-play, upload quality, download and storage — ONE (checked, round 2)
CHECKED against the frame (round 2) -> **ONE**. Drawn: Three groups on one screen: Auto-play videos (Wi-Fi only / Always / Never), Upload quality (Standard / High) and Storage with Clear cache. Not drawn: The Downloads group (Wi-Fi only / Always). Build: Build the inline radio groups as drawn, add a Downloads group between Upload quality and Storage. The text's 'each row opens a radio sheet' is dropped (D-034). Fault D-034.

1. auto-play
2. upload quality
3. download
4. storage

## P#511 `settings-visual` · Appearance · sound, high contrast and ‘solid glass’ — ONE (checked, round 2)
CHECKED against the frame (round 2) -> **ONE**. Drawn: Accessibility screen with five switches (Less see-through, High contrast, Sounds, Haptics, Reduce motion) and a glass / solid preview. Not drawn: Nothing. Build: Build five as drawn (D-032). Preview card shows glass and solid. Fault D-032.

1. sound
2. high contrast
3. ‘solid glass’

## P#517 `moderation-how` · How moderation works · reports, strikes and licences — ONE (checked, round 2)
CHECKED against the frame (round 2) -> **ONE**. Drawn: Four numbered steps (You report, A person looks, A decision, You can appeal) and two links (My reports, My strikes). Not drawn: Licences row. Build: One route, text only. Add 'Open-source licences' as the last row.

1. reports
2. strikes
3. licences

## P#518 `my-reports` · My reports · list, one report and its result — STATE-MATRIX (checked, round 2)
CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: List of three reports with status chips (Action taken, No action needed, Reviewing). Not drawn: Report result page; empty state ('You haven't reported anything'). Build: One route. Status words: Received, Reviewing, Action taken, No action needed (the drawing's words win, D-035). Row -> result page. Fault D-035.

1. list
2. one report
3. its result

## P#520 `appeal-write` · Appeal · write it, sent and the answer — STATE-MATRIX (checked, round 2)
CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: Write state: text box with 74 / 500, Add proof, Send; the grey area is the keyboard. Not drawn: Sent ('Under review', 'We'll answer in 2 days') and the three answers (Upheld, Overturned, More info needed). Build: One route with three states: write, sent, answered. The answer also arrives as a notification.

1. write it
2. sent
3. the answer

## P#521 `verify-request` · Verification request · add proof, sent and refused — STATE-MATRIX (checked, round 2)
CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: Three-step path (two vouches, ID photo, we review) AND the refused card ('Not yet', blurry ID) with a Submit request button. Not drawn: Sent state, Verified state, the other ways (class rep, ID). Build: States: start / sent / verified / refused. In refused the primary button is 'Try again in 14 days' and disabled until then (D-036). Fault D-036.

1. add proof
2. sent
3. refused

## P#523 `settings-mistakes` · Settings · password mistakes, nobody blocked, under-18 locks, App Lock failures — REFERENCE (checked, round 2)
CHECKED against the frame (round 2) -> **REFERENCE**. Drawn: A sheet titled 'States' with four cards: wrong password, no blocked accounts, under-18 locked rows, App Lock failed. Not drawn: Nothing; each card belongs to another screen. Build: Not a route (D-037). Build each card inside its parent: settings-password (errors), blocked-accounts (empty text), settings-privacy (padlock rows for under 18), applock-locked (Use phone passcode / Try again). Fault D-037.

1. password mistakes
2. nobody blocked
3. under-18 locks
4. App Lock failures

## P#526 `help-rest` · Help · answer, search, contact and bug report — SEPARATE (checked, round 2)
CHECKED against the frame (round 2) -> **SEPARATE**. Drawn: The contact-support form (topic, message, screenshot, device info) only. Not drawn: Help answer page ('Was this useful?'), search results, bug form, 'Sent' confirmation with ticket number. Build: Four screens: help-answer, help-search, help-contact (drawn; the bug form is the same form with the topic 'Bug' and device info), help-sent.

1. answer
2. search
3. contact
4. bug report

## P#540 `delete-account-rest` · Delete account · password, last question and the 30 days — ONE (checked, round 2)
CHECKED against the frame (round 2) -> **ONE**. Drawn: Warning (30 days), password field, optional reason list, Delete my account (red). Not drawn: The final date screen (that is delete-scheduled, its own frame). Build: One route. Delete -> delete-scheduled.

1. password
2. last question
3. the 30 days

## P#555 `state-toasts` · Toasts & banners — REFERENCE
Component sheet.

1. Toasts
2. Banners

## P#556 `state-empty-saved` · Empty states library — REFERENCE
Component sheet.

1. Empty-state library

## P#558 `lib-loading` · Library · loading skeletons for every list — REFERENCE
Component sheet.

1. Skeleton per list type

## P#559 `lib-errors` · Library · could not load and offline, shared by every place — REFERENCE
Component sheet.

1. Could not load
2. Offline

## P#560 `lib-forms` · Library · form mistakes and buttons while they work — REFERENCE
Component sheet.

1. Field errors
2. Busy buttons

## P#561 `lib-confirms` · Library · every confirm box — REFERENCE
Component sheet.

1. Every confirm dialog

## P#562 `lib-toasts` · Library · short messages with words and icons — REFERENCE
Component sheet.

1. Toast wording and icons

## P#563 `update-progress` · Small update · downloading, restart and failed — VARIANT-SET (checked, round 2)
CHECKED against the frame (round 2) -> **VARIANT-SET**. Drawn: Android update banners stacked: Downloading (3.1 MB of 5 MB), Update ready (Restart to update), Update failed (Try again). Not drawn: Later link; the iPhone wording ('Update in App Store'). Build: One banner component with state = downloading / ready / failed, one at a time, Android only. iPhone uses the App Store wording.

1. downloading
2. restart
3. failed

## P#565 `lib-layouts` · Layouts · small phones, largest text, tablet and computer — REFERENCE
Layout rules.

1. 320 px
2. Largest text
3. Tablet
4. Computer

## P#566 `outside-emails` · Emails · code, reset, approved, not approved, reminder and more — SEPARATE
Six emails. Not app screens. Split into six email templates.

1. Code
2. Reset
3. Approved
4. Not approved
5. Reminder
6. Message

## P#567 `outside-website` · Website · front page, download, delete account and page not found — SEPARATE
Four web pages.

1. Front page
2. Download
3. Delete account
4. Page not found

## P#568 `outside-safety-icons` · Public safety page, app icon, Android splash and store pictures — SEPARATE
Four assets.

1. Public safety page
2. App icon
3. Android splash
4. Store pictures

## P#572 `admin-user-actions` · Admin · suspend, end account and change level — STATE-MATRIX (checked, round 2)
CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: Suspend this account: reason, length, audit note, Suspend for 7 days, Send password reset. Not drawn: End account (typed confirmation), change level, 'Reset sent' toast, 'nobody found'. Build: One route per account with action sheets: Suspend (drawn), End account (typed confirm), Change level (logged). Every action writes an audit record.

1. suspend
2. end account
3. change level

## P#575 `admin-dept-open` · Admin · open, add, edit or close a department or course — STATE-MATRIX (checked, round 2)
CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: Department page: counts, two course rows, Add a course, Close department. Not drawn: Add / edit course form, lecturers list, close confirm, course item page (U-011). Build: One route; Add a course opens a form sheet; Close department needs the standard confirm and stops new sign-ups only.

1. open
2. add
3. edit or close a department or course

## P#584 `admin-report-open` · Admin · open one report, with hidden text and history — STATE-MATRIX (checked, round 2)
CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: Report with hidden content ('tap to reveal'), Account history, Earlier reports, Remove + strike / Remove / Dismiss. Not drawn: The revealed state; the history pages (U-011). Build: Reveal is logged. History and Earlier reports are pushed lists (spec U-011).

1. open one report
2. with hidden text
3. history

## P#589 `admin-flag-confirm` · Admin · switch a feature, confirm and reason — STATE-MATRIX (checked, round 2)
CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: Feature flags list dimmed behind a dialog 'Switch Ride share off?' with a reason field and Cancel / Switch off. Not drawn: The 'switch on' version of the dialog. Build: The reason is REQUIRED (the button stays disabled until it is typed). Switching ON uses the same dialog with 'Switch Ride share on?' (D-038). Fault D-038.

1. switch a feature
2. confirm
3. reason

## P#595 `admin-partner-tabs` · Admin · partners tab, billing tab and the reasons for ‘Reject’ and ‘Ask for changes’ — SEPARATE (checked, round 2)
CHECKED against the frame (round 2) -> **SEPARATE**. Drawn: One partner (Mama Put Kitchen) with two invoices and Ask for changes / Reject deal. Not drawn: The partners list, a billing tab, the reason sheets (chips + note) for Reject and Ask for changes. Build: Three pieces: partner list (route), partner page with Deals / Billing tabs (route, drawn), reason sheet (sheet).

1. partners tab
2. billing tab
3. the reasons for ‘Reject’
4. ‘Ask for changes’

## P#597 `support-open` · Admin · open one support message, answer, assign and close — STATE-MATRIX (checked, round 2)
CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: Support thread: sender, message, saved-reply chips, Reply / Assign / Close. Not drawn: Assign picker, Close tag sheet, reply composer. Build: One route. Reply opens the composer; Assign -> teammate sheet; Close -> tag sheet.

1. open one support message
2. answer
3. assign
4. close

## P#613 `admin-data-requests` · Admin · data requests (download, delete, correct) — ONE (checked, round 2)
CHECKED against the frame (round 2) -> **ONE**. Drawn: Queue of three request kinds (download, delete, correct) with due labels and Fulfil next request. Not drawn: Late (red) due label. Build: One route. Due label turns red when late. Rows open the request.

1. data requests (download
2. delete
3. correct)

## P#614 `admin-keywords` · Admin · blocked words, names and links — ONE (checked, round 2)
CHECKED against the frame (round 2) -> **ONE**. Drawn: Three lists (Blocked words 74, Protected names 31, Blocked links 23), a test sentence with its result, Add a rule. Not drawn: The list pages (U-010). Build: One route. Lists open pages (spec U-010).

1. blocked words
2. names
3. links

## P#630 `business-billing` · Business · billing, receipts and problems — STATE-MATRIX (checked, round 2)
CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: Billing list: receipt, Payment failed (Try again), Campaign paused (Resume), Create a deal. Not drawn: Receipt page, 'deal refused / changes asked', 'code already used'. Build: One route with row kinds (receipt, failed, paused, refused, changes, code-used). Receipt row -> receipt page.

1. billing
2. receipts
3. problems

## P#641 `android-more` · Android · refused permissions, back button, share and pickers — SEPARATE
Six Android-only moments in one frame.

1. Refused permission (Don't ask again)
2. Predictive back
3. System share sheet
4. Photo picker
5. Date and time pickers
6. Flexible update

## P#650 `lect-answer` · Lecturer · open a question, answer it and close it — ONE (checked, round 2)
CHECKED against the frame (round 2) -> **ONE**. Drawn: A student question, the answer box, 'Make answer public', Send answer, Mark closed. Not drawn: Assign to TA (optional) and the closed state. Build: One route. Assign to TA is a row under the switch.

1. open a question
2. answer it
3. close it

## P#657 `office-request-open` · Office · open a request or complaint, answer and close — ONE (checked, round 2)
CHECKED against the frame (round 2) -> **ONE**. Drawn: Request header, message, internal note, Reply / Assign / Close. Not drawn: History list. Build: One route; history is a collapsible section under the message.

1. open a request or complaint
2. answer
3. close

## P#658 `lostfound-admin` · Office · lost and found, library hours and new arrivals — SEPARATE (checked, round 2)
CHECKED against the frame (round 2) -> **SEPARATE**. Drawn: Found items with Give back, a Library hours row, Add a found item. Not drawn: Add-item form (camera + description), give-back ID check, hours editor. Build: Four pieces: this list (drawn), add-item sheet, give-back sheet (asks for ID), hours editor.

1. lost
2. found
3. library hours
4. new arrivals

## P#661 `emergency-compose` · Emergency broadcast · who gets it, how serious, second person confirms — SEPARATE (checked, round 2)
CHECKED against the frame (round 2) -> **SEPARATE**. Drawn: The waiting state: 'Needs a second person', a three-step progress list, Ask Registrar to confirm and Send 'All clear'. Not drawn: The compose form (audience, severity, text) and the second person's confirm screen; sent state. Build: Three screens: compose form (not drawn: audience chips, severity chips, text, Ask to confirm), status (drawn; Send 'All clear' appears only after Sent), confirm screen for the second person (D-039). Fault D-039.

1. who gets it
2. how serious
3. second person confirms

## P#662 `mod-report-open` · Moderator · open a report, vote and see the result — STATE-MATRIX (checked, round 2)
CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: Report to vote on: content, author hidden, 1 remove 0 dismiss, Remove + strike / Remove / Dismiss. Not drawn: The result state after the second vote; 'you voted' state. Build: One route. After your vote the buttons lock; the second moderator's vote closes the report and shows the result.

1. open a report
2. vote
3. see the result

