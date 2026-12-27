# Chapter 03 · Fill My Feed & Permissions

Department, interests and five connections so the feed is alive on first open, plus value-first system permission prompts.

*Benchmarks:* Instagram/Threads interest pick · TikTok interest seeding · iOS permission HIG

12 screens. EXTEND 1, NEW 10, REBUILD 1.


---
### P#057 · A#026 · `setup-courses` · Fill my feed 1 · Your courses
**NEW** · agent says built

**Purpose.** Department and level were already given at sign-up, so we never ask again. This step starts from that answer and only asks what we do not know: which courses you actually take, and (optionally) your hostel for Clash.

**Design notes (interactions).**
* Department row is read-only and comes from sign-up. ‘Wrong?’ → Edit profile.
* Courses pre-ticked from your department + level. Untick any you don’t take.
* Hostel is optional and powers the Hostel tab in Clash and Trending.
* Continue → Interests. Skip → Home with the default feed.

**Way in.** Tap from P#051 `su-approved` (Let’s go).

**Controls and where they go.**
* Skip → P#069 `home-foryou`
* Wrong? → P#464 `profile-edit`
* Continue → P#058 `setup-interests`
* 4 local control(s) (chips, toggles, segments): state change only
* **REQUIRED (not drawn)** “Hostel” → local state change
* **REQUIRED (not drawn)** “Off campus” → local state change
* **REQUIRED (not drawn)** control containing “Continue” → P#058 `setup-interests`

**Agent's note.** Built to design p.57: the four-step bar with no back chevron (the design draws none), the plain course list — no card wrapper, hairlines only, as the design lays it out — the read-only 'Computer Science · 200L' row with Lock and Wrong? (opens the real profile editor), six pre-ticked CSC/MTH/STA/GST/PHY rows from our own register and an Add-a-course-code row, then the four Hostel chips and a pinned Continue. Codes are saved through updateOwnStudyProfile into profiles.study_courses — the Study Library's own field, max 8, upper-cased. Open: we hold a register for Computer Science only; another department starts empty and says so instead of guessing.

---
### P#058 · A#027 · `setup-interests` · Fill my feed 2 · Interests
**NEW** · agent says built

**Purpose.** Multi-select interest bubbles. Seeds For You with relevant Anonymous, Clips and events.

**Design notes (interactions).**
* Pick at least 3 to continue.

**Way in.** Tap from P#057 `setup-courses` (Continue).

**Controls and where they go.**
* Skip → P#069 `home-foryou`
* Continue → P#059 `setup-follow`
* Back / close → previous screen (1 control)

**Agent's note.** Built to design p.58: twelve bubbles in the design's order in a 3-column grid, three needed to continue, the count in the foot. The bubbles draw the design's own emoji from the Noto pack (3,750 SVGs, SIL OFL 1.1, pinned 3f09871) through components/ui/NotoEmoji — the earlier line-icon deviation is gone; the interface-emoji guardrail still holds because only bubbles the student taps render bitmap art. The picker the same component feeds lists the 3,722 keys the pack can actually draw: flag glyphs are left out rather than shown as empty tiles, and a flag already stored on a reaction keeps its text glyph. Saved on this phone only: there is no interests column, and nothing ranks For You by them …

---
### P#059 · A#028 · `setup-follow` · Fill my feed 3 · Connect with people
**NEW** · agent says built

**Purpose.** Suggested people from your department, class reps and creators. Connect with 5 to unlock a badge.

**Design notes (interactions).**
* Connect button toggles instantly (optimistic).
* Counter ring fills to 5.

**Way in.** Tap from P#058 `setup-interests` (Continue).

**Controls and where they go.**
* Skip → P#069 `home-foryou`
* Connected → toast "Connected"
* Connect → toast "Connected"
* Continue → P#060 `setup-notifs`
* Back / close → previous screen (1 control)

**Agent's note.** Built to design p.59: the approved directory with the avatar (a photo when the profile has one, initials only when it has none), the name, the Student/Staff role chip, the department · level line, the student's own department first, Connect toggling instantly to Connected, and '3 of 5 · Social Butterfly badge' in the foot. Deferred: there is no follow graph in the schema, so a connection is stored on this phone (gsu:feed-setup) and the other student is not written to. A connections table with two-sided RLS is the work, and it is not in this chapter.

---
### P#060 · A#029 · `setup-notifs` · Fill my feed 4 · Notifications
**NEW** · agent says built

**Purpose.** Value-first pre-permission screen with rhythm preview: chats are always instant; other nudges max 3 a day; quiet at night.

**Design notes (interactions).**
* Turn on → iOS permission alert.
* Not now keeps in-app badges only.

**Way in.** Tap from P#059 `setup-follow` (Continue).

**Controls and where they go.**
* Turn on notifications → P#062 `perm-push`
* Not now → P#061 `setup-done`
* Back / close → previous screen (1 control)

**Agent's note.** Built to design p.60: the orange hero with the design's vibrating bell, the value line (chats instant, 3 a day at most), three preview notifications at 7:30 / 1:00 / 8:00, Turn on notifications and Not now. Turn on opens 62 only after this screen, which is the design's whole point. No switch.

---
### P#061 · A#030 · `setup-done` · Feed ready
**NEW** · agent says built · state: Success

**Purpose.** Reward screen: badge earned, feed pre-filled. Lands the user on Home with the first scroll ready.

**Design notes (interactions).**
* Open my feed → Home For You with a welcome toast.

**Way in.** Tap from P#060 `setup-notifs` (Not now).

**Controls and where they go.**
* Open my feed → P#069 `home-foryou`

**Agent's note.** Built to design p.61: the gold hero with the design's confetti mark (our own DsConfetti — lucide 0.546 has no Confetti or PartyPopper export), Social Butterfly with a NEW pill, and one button, Open my feed, landing on For You; the design has no permissions button, so neither does the screen. Open: the subtitle carries the flow's real counts (6 courses · 4 interests · 3 connections); the design's '240 posts, 18 moments and 3 notices' cannot be true for a new account and is not printed.

---
### P#062 · A#031 · `perm-push` · Permission · Notifications
**REBUILD** · agent says built · state: System

**Purpose.** Native iOS permission alert shown only after the value pre-screen. Allow → Home. Don’t Allow keeps in-app badges.

**Design notes (interactions).**
* Allow / Don’t Allow both continue the flow; we never block on denial.

**Way in.** Tap from P#047 `su-pending` ([Bell] Notify me when a…), P#060 `setup-notifs` (Turn on notifications).

**Controls and where they go.**
* Don’t Allow → P#069 `home-foryou`
* Allow → P#069 `home-foryou`

**Agent's note.** Built to design p.62: the 288 px alert, the design's title and body, Don't Allow and a bold Allow over a dimmed hero. Allow is real: pushEnable() asks the browser, registers the device and mints the token; a refusal goes to 67 and never blocks the flow. The app's old 'Stay in the loop' sheet still exists for the rest of the app.

---
### P#063 · A#032 · `perm-camera` · Permission · Camera
**NEW** · agent says built · state: System

**Purpose.** Asked in context the first time the user opens the camera.

**Design notes (interactions).**
* Allow → live camera.
* Denied → ‘Camera is off’ recovery state with Settings deep link.

**Way in.** Tap from P#030 `su-photo-sheet` ([Camera] Take photo [Ch…), P#453 `profile-photo-sheet` ([Camera] Take photo [Ch…).

**Controls and where they go.**
* Don’t Allow → P#153 `create-camera`
* Allow → P#153 `create-camera`

**Agent's note.** Built to design p.63: the blue hero and the camera alert. Allow calls getUserMedia and stops the track straight away; a refusal goes to 68 with the way to carry on.

---
### P#064 · A#033 · `perm-photos` · Permission · Photos
**NEW** · agent says built · state: System

**Purpose.** Asked when opening the gallery. Limited access is supported.

**Design notes (interactions).**
* Allow → gallery picker.

**Way in.** Tap from P#030 `su-photo-sheet` ([Image] Choose from lib…), P#235 `qr-scan` ([Image] Choose from pho…), P#453 `profile-photo-sheet` ([Image] Choose from lib…).

**Controls and where they go.**
* Don’t Allow → P#189 `create-gallery`
* Allow → P#189 `create-gallery`

**Agent's note.** Built to design p.64 with the indigo hero. Stated plainly in the alert's behaviour: the web has no photo- library permission, so Allow goes on to the feed and the file picker asks for itself when a photo is chosen.

---
### P#065 · A#034 · `perm-location` · Permission · Location
**NEW** · agent says built · state: System

**Purpose.** Only asked when a lecturer enables GPS verification for a class.

**Design notes (interactions).**
* Allow While Using → Check-in.

**Way in.** Tap from P#145 `anon-near-you` (Allow while using the a…).

**Controls and where they go.**
* Don’t Allow → P#380 `checkin-student`
* Allow → P#380 `checkin-student`

**Agent's note.** Built to design p.65: the red hero, 'Allow While Using' calling geolocation.getCurrentPosition — the same read class check-in uses — and 'Never shared with other students' as the design words it.

---
### P#066 · A#328 · `add-to-home` · Add to home screen (web app)
**NEW** · agent says built

**Purpose.** For people using the website on iPhone or Android. The guide adapts to the browser and shows the exact two taps. Dismissed once, never again unless asked from Settings.

**Design notes (interactions).**
* Done → closes.
* Don’t show again → remembered on this phone.
* Appears after the 2nd visit, never on first open.

**Way in.** **TRIGGER** — WEB ONLY, never inside the installed app. Shown once after the 2nd visit on iOS Safari or Android Chrome; dismiss -> back to the feed.

**Controls and where they go.**
* Back / close → previous screen (2 controls)
* 2 local control(s) (chips, toggles, segments): state change only

**Agent's note.** Built to design p.66: our cap mark in the green tile, three numbered steps, the iPhone · Safari / Android · Chrome segment pre-selected from the user agent, Done and Don't show again — and one sheet at a time: the push pre-prompt now stands down while the fill-my-feed flow owns the screen, so this state is the install sheet alone, as the design draws it. Open: the app's existing install gate (PwaInstallGate) still owns the automatic prompt; this screen is the Settings door and the flow's last step.

---
### P#067 · A#329 · `perm-push-off` · Notifications are off · turn them back on
**EXTEND** · agent says built

**Purpose.** After ‘Don’t Allow’ the app can’t ask again, so it shows a small banner with the exact path. It never nags: once a week, and only on Home.

**Design notes (interactions).**
* Open Settings → phone Settings › GSU Connect › Notifications.
* Maybe later → banner hidden for 7 days.

**Way in.** **TRIGGER** — Small banner at the top of notifs and settings-notifs when the OS permission is 'denied'. Tapping the banner opens this guide.

**Controls and where they go.**
* Open Settings → toast "Opening phone Settings…"
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus

**Agent's note.** Built to design p.67: the gold banner, 'Notifications are off', what is missed, Open Settings (the real nativeSettingsOpener) and Maybe later, with the exact path 'Settings › GSU Connect › Notifications › Allow Notifications' written underneath. Built with no back chevron and no go-to-feed button, over the real tab bar the design draws under it (Home active). Deviation, stated: the design also draws this as a small banner on Home, and the Home rebuild (69) does put one there; the design's Chats badge is absent because the fixture has no unread chats.

---
### P#068 · A#330 · `perm-denied-set` · Microphone, photos and location refused
**NEW** · agent says built

**Purpose.** One consistent ‘refused’ screen for every permission, same layout as Camera refused (238). Each says what stops working and gives a way to carry on without it.

**Design notes (interactions).**
* Open Settings → phone Settings.
* Not now → feature stays off, nothing is lost.
* Microphone and Photos have their own Allow box first (iPhone and Android).

**Way in.** **TRIGGER** — After the OS refuses Microphone, Photos or Location at the moment of use (create-voice, chat voice note, create-gallery, anon-near-you). Android 'Don't allow' reaches it too (wiring rule).

**Controls and where they go.**
* Open Settings → toast "Opening phone Settings…"
* Back / close → previous screen (4 controls)

**Scenarios (VARIANT-SET).** One layout, three permissions. (1) Microphone · (2) Photos · (3) Location

**Cross-references resolved.** “(238)” = P#553 `state-camera-denied`

**Agent's note.** Built to design p.68, with one stated deviation: the design draws the composite of all three refusals, so each refusal is its own screen here — three captures, ? setup=denied&kind=mic|photos|location (mic in this sheet, photos and location in 68- refused-photos-*.png and 68-refused-location-*.png) — and it prints only the permission that was actually refused — microphone red, photos blue or location orange — because a state sheet is a design reference and an app screen shows the one real state. Each card says what stops working, with Open Settings and the way to carry on without it (Type a message instead, Use the camera, Type a code); the two actions wrap instead of clipping at 320. Nothin…
