# Chapter 16 · Notifications & Widgets

Activity feed, empty state, iOS lock-screen pushes and home-screen widgets.

*Benchmarks:* iOS Notification Center · Instagram Activity · iOS widgets

12 screens. EXTEND 1, NEW 10, REBUILD 1.


---
### P#486 · A#200 · `notifs` · Notifications
**EXTEND** · app match G-030 Notifications (proposal)

**Purpose.** Grouped by time and type, with avatars stacked for multiples. Official notices carry a gold seal. Swipe to dismiss.

**Design notes (interactions).**
* Row → target (post, chat, notice).
* Filter chips: All / Mentions / Official.
* Gear → Notification settings.

**Way in.** Tap from P#069 `home-foryou` ([Bell]), P#070 `home-foryou-anon` ([Bell]), P#071 `home-following` ([Bell]), P#072 `home-campus` ([Bell]), P#073 `home-loading` ([Bell]), P#074 `home-refresh` ([Bell]) +34 more.

**Controls and where they go.**
* [SlidersHorizontal] → P#507 `settings-notifs`
* Official → P#491 `notifs-empty`
* Registry posted: Exam timetable 2025/26 2m → P#355 `notice-detail`
* Amina and 4 others reacted to your post 🔥 38m → P#113 `post-detail`
* Sani mentioned you in a comment 1h → P#113 `post-detail`
* Chidi connected with you 2h Connect → P#113 `post-detail`
* Connect → toast "Connected back"
* See earlier activity → P#487 `notif-types`
* 3 local control(s) (chips, toggles, segments): state change only
* Tab bar: Home · Explore · Create · Chats · Campus
* **REQUIRED (not drawn)** “All” → local state change
* **REQUIRED (not drawn)** “Mentions” → local state change
* **REQUIRED (not drawn)** control containing “Official” → P#489 `notif-filters`

**Agent's note.** The app has this screen (“Notifications”). Bring it to the design, state for state.

---
### P#487 · A#201 · `notif-types` · Notifications · other row types
**NEW** · nothing in the app yet

**Purpose.** Rows the first version never drew: connection request, group invitation, vouch request, class moved, event reminder, deadline, Daily Drop, report result, post removed, account approved.

**Design notes (interactions).**
* Connection request → Accept / Decline inline.
* Class moved → Class detail.
* Post removed → explanation + Appeal.
* Swipe left → dismiss. ‘Mark all read’ top-right.

**Way in.** Tap from P#486 `notifs` (See earlier activity).

**Controls and where they go.**
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus
* **REQUIRED (not drawn)** “Accept” → toast "Accepted"
* **REQUIRED (not drawn)** “Decline” → toast "Declined"
* **REQUIRED (not drawn)** control containing “Join” → P#325 `chat-group`
* **REQUIRED (not drawn)** “Ignore” → toast "Dismissed"
* **REQUIRED (not drawn)** control containing “Play now” → P#253 `drop-play`
* **REQUIRED (not drawn)** control containing “Why” → P#123 `post-removed`
* **REQUIRED (not drawn)** control containing “Appeal” → P#520 `appeal-write`
* **REQUIRED (not drawn)** “Mark all” → toast "All marked as read"

---
### P#488 · A#523 · `notif-rows-more` · Notifications · reply, vouch, reminders, results and trip rows
**NEW** · nothing in the app yet

**Purpose.** Every row type, each with an action: reply, vouch request, event reminder, deadline, Clash, report result, strike, verification result, trip request. Swipe a row to dismiss it.

**Design notes (interactions).**
* Row → opens its screen.
* Swipe → dismiss.
* Could not load → Try again at the bottom.

**Way in.** **VARIANT** — More notification row types (reply, vouch, reminders, results, trip).

**Controls and where they go.**
* Mark all read → toast "All marked as read"
* [MessageCircle] Hauwa replied to your comment “Same here 😭”… → P#113 `post-detail`
* [UserCheck] Chidi asked you to vouch for him Tap to answer … → P#490 `vouch-request`
* [CalendarClock] Faculty Week Night starts in 1 hour Main Au… → P#435 `event-detail`
* [FileText] Assignment 2 is due tomorrow CSC 301 · 3h → P#344 `deadline-detail`
* [ShieldCheck] Your report was reviewed We removed the post … → P#082 `report-done`
* [BadgeCheck] You’re Verified Two classmates vouched · 2d → P#450 `profile-me`
* [Car] Sani wants to join your trip Gombe Town · Sat 9 AM · … → P#424 `rides-inbox`
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus

**Scenarios (VARIANT-SET).** Row types. (1) Reply · (2) Vouch · (3) Reminder · (4) Result · (5) Trip

---
### P#489 · A#524 · `notif-filters` · Notifications · what each filter shows
**NEW** · nothing in the app yet

**Purpose.** Mentions, Official and Connects each show their own content. ‘Official’ no longer opens the empty page by mistake.

**Design notes (interactions).**
* Mentions → @you only.
* Official → notices from offices.
* Connects → connect and connect-back rows.

**Way in.** **INTENDED** — The wiring table already names it: on notifs the control 'Official' goes here. The drawing shows that control without the tap. Build the tap.

**Controls and where they go.**
* [Landmark] Registry · Official Hostel allocation closes Fri… → P#355 `notice-detail`
* [Landmark] Bursary · Official Clearance deadline extended t… → P#355 `notice-detail`
* [Landmark] ICT · Official Portal maintenance Saturday 2–4 A… → P#355 `notice-detail`
* Back / close → previous screen (1 control)
* 4 local control(s) (chips, toggles, segments): state change only
* Tab bar: Home · Explore · Create · Chats · Campus

---
### P#490 · A#202 · `vouch-request` · Vouch request (received)
**NEW** · nothing in the app yet

**Purpose.** The other end of ‘a classmate vouches for me’. The person asked sees who is asking, their details, and decides.

**Design notes (interactions).**
* Confirm → the applicant moves up the review queue.
* Decline → neutral message to the applicant.
* Report → if the person is a stranger.

**Way in.** Tap from P#040 `su-proof` ([UserCheck] A classmate…), P#488 `notif-rows-more` ([UserCheck] Chidi asked…).

**Controls and where they go.**
* Yes, vouch for her → P#486 `notifs`
* I don’t know her → P#486 `notifs`
* Back / close → previous screen (2 controls)

---
### P#491 · A#203 · `notifs-empty` · Notifications · empty
**REBUILD** · app match G-030 Notifications (proposal) · state: Empty

**Purpose.** Friendly empty state; no guilt.

**Way in.** Tap from P#486 `notifs` (Official).

**Agent's note.** Possible twin: “Notifications”, matched by name. Confirm it by eye before building this row. Friendly empty state; no guilt.

---
### P#492 · A#204 · `lockscreen` · iOS lock screen notifications
**NEW** · nothing in the app yet · always dark

**Purpose.** Rich push notifications: morning class reminder, official notice and streak warning. Max 3 a day.

**Design notes (interactions).**
* Tap → deep link to Today / Notice / Streak.
* Long-press shows Check in / Snooze actions.

**Way in.** Tap from P#507 `settings-notifs` ([Smartphone] Preview on…).

**Controls and where they go.**
* Class in 40 min now CSC 301 · LT2 · Dr. Abdullahi. Tap to c… → P#493 `lockscreen-actions`
* Registry 2m First semester exam timetable is out. → P#355 `notice-detail`
* Don’t lose your 14-day flame 🔥 8:00 PM Post a Moment today … → P#256 `streak-detail`

---
### P#493 · A#653 · `lockscreen-actions` · Lock screen · Check in and Snooze
**NEW** · nothing in the app yet

**Purpose.** Press and hold (or pull down) the ‘Class in 40 min’ notification and two buttons appear. Check in only works inside the class window and place; otherwise it opens the app.

**Design notes (interactions).**
* Check in → Checked in (needs Face ID if App Lock is on).
* Snooze → Snoozed 10 min.
* Open → Check-in.
* Android: the same two buttons sit under the notification.

**Way in.** Tap from P#492 `lockscreen` (Class in 40 min now CSC…), P#494 `lock-snoozed` (Undo).

**Controls and where they go.**
* [ScanQrCode] Check in → P#387 `checkin-success`
* [AlarmClock] Snooze → P#494 `lock-snoozed`

---
### P#494 · A#654 · `lock-snoozed` · Lock screen · snoozed
**NEW** · nothing in the app yet · state: Snoozed

**Purpose.** After Snooze the notification disappears and returns in 10 minutes. It returns once more at most and stops when the class starts.

**Design notes (interactions).**
* Undo → brings it back now.
* Snooze length is fixed at 10 minutes.

**Way in.** Tap from P#493 `lockscreen-actions` ([AlarmClock] Snooze).

**Controls and where they go.**
* Undo → P#493 `lockscreen-actions`

---
### P#495 · A#205 · `widget` · Home-screen widgets
**NEW** · nothing in the app yet

**Purpose.** Next-class widget, Streak widget and Daily Drop countdown widget for the iOS home screen.

**Way in.** Tap from P#497 `widget-gallery` ([CalendarClock] Next cl…), P#497 `widget-gallery` ([Flame] Streak Small [C…), P#497 `widget-gallery` ([Brain] Daily Drop Medi…).

**Exit.** No Back and no forward door in the drawing. Exit: dismiss/close returns to the screen that opened it (or the route the app was on before a trigger fired). Splash exits by timer.

---
### P#496 · A#206 · `widget-more` · Home-screen widgets · 2 new
**NEW** · nothing in the app yet

**Purpose.** Two more widgets: Chats (unread messages from your favourite people, tap to open that chat) and Clash scoreboard (your department’s rank and live gap). Plus a Check-in widget that lights up only when your class check-in window is open.

**Design notes (interactions).**
* Chats widget → opens that chat.
* Clash widget → Clash hub.
* Check-in widget (appears only when live) → Check-in.
* All widgets refresh at least every 15 minutes and on every push.

**Way in.** Tap from P#497 `widget-gallery` ([MessageCircle] Chats S…), P#497 `widget-gallery` ([Trophy] Campus Clash M…).

**Exit.** No Back and no forward door in the drawing. Exit: dismiss/close returns to the screen that opened it (or the route the app was on before a trigger fired). Splash exits by timer.

---
### P#497 · A#207 · `widget-gallery` · Widget gallery & settings
**NEW** · nothing in the app yet

**Purpose.** Where users learn about widgets. Lists all five with sizes and a preview, and explains how to add one. Lives in Settings → Appearance → Widgets.

**Design notes (interactions).**
* Tap a widget → how to add it (long-press the home screen → +).
* Toggle ‘Show message previews on widgets’ off for privacy.

**Way in.** Tap from P#510 `settings-appearance` ([LayoutGrid] Widgets [C…).

**Controls and where they go.**
* [CalendarClock] Next class Small · Medium [ChevronRight] → P#495 `widget`
* [Flame] Streak Small [ChevronRight] → P#495 `widget`
* [Brain] Daily Drop Medium [ChevronRight] → P#495 `widget`
* [MessageCircle] Chats Small · Medium · New [ChevronRight] → P#496 `widget-more`
* [Trophy] Campus Clash Medium · New [ChevronRight] → P#496 `widget-more`
* Back / close → previous screen (1 control)
* 1 local control(s) (chips, toggles, segments): state change only
