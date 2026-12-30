# Chapter 10 · Clash, Daily Drop, Streaks & Wrapped

The hook layer: department battles, daily ritual, streaks with milestones, Spotlight, Wrapped and Live rooms.

*Benchmarks:* Duolingo streaks · Wordle share cards · Spotify Wrapped · Clubhouse rooms

37 screens. FLAG 32, NEW 5.


---
### P#158 · A#608 · `sticker-packs` · Sticker packs · mine and discover
**FLAG** · switch `stickers` (dark at launch)

**Purpose.** Where students add sticker packs for chats, Moments and Clips. Free packs are made by GSU Connect; Plus packs are made by students and offices.

**Design notes (interactions).**
* Pack → Pack page.
* Add / Added toggles the pack in your tray.
* Plus packs open the GSU Connect Plus sheet if you are not subscribed.
* Reorder with the drag handle in Mine.

**Way in.** Tap from P#156 `edit-stickers` ([Sticker] Sticker packs…).

**Controls and where they go.**
* Make → P#159 `sticker-pack-detail`
* 🔥😭💀🫡 Campus slang 24 stickers · Free Add → P#159 `sticker-pack-detail`
* Add → toast "Pack added"
* 📚☕😵‍💫🙏 Exam season 18 stickers · Free Added → P#159 `sticker-pack-detail`
* Added → toast "Pack removed"
* 🇳🇬🕺🍛🛵 Naija vibes 30 stickers · Plus Plus → P#159 `sticker-pack-detail`
* [Lock] Plus → P#469 `plus-sheet`
* 🎉🏆🎤🥁 Faculty Week 16 stickers · Free Add → P#159 `sticker-pack-detail`
* Back / close → previous screen (1 control)
* 2 local control(s) (chips, toggles, segments): state change only

---
### P#159 · A#609 · `sticker-pack-detail` · Sticker pack · preview
**FLAG** · switch `stickers` (dark at launch)

**Purpose.** A pack page: every sticker in a grid, who made it, and one button to add it. Stickers can be used in chats, Moments and Clips.

**Design notes (interactions).**
* Tap a sticker → plays its animation.
* Add to my stickers → added to the tray.
* Creator name → their profile.
* Report pack → Report reasons.

**Way in.** Tap from P#158 `sticker-packs` (Make), P#158 `sticker-packs` (🔥😭💀🫡 Campus slang 24 st…), P#158 `sticker-packs` (📚☕😵‍💫🙏 Exam season 18 s…), P#158 `sticker-packs` (🇳🇬🕺🍛🛵 Naija vibes 30 st…), P#158 `sticker-packs` (🎉🏆🎤🥁 Faculty Week 16 st…).

**Controls and where they go.**
* [Ellipsis] → P#080 `report-reasons`
* GSU Connect → P#459 `profile-roles`
* 🔥 → toast "Sticker preview"
* 😭 → toast "Sticker preview"
* 💀 → toast "Sticker preview"
* 🫡 → toast "Sticker preview"
* 😤 → toast "Sticker preview"
* 🥲 → toast "Sticker preview"
* 🤌 → toast "Sticker preview"
* 🫠 → toast "Sticker preview"
* 👀 → toast "Sticker preview"
* 🤝 → toast "Sticker preview"
* 🙌 → toast "Sticker preview"
* 💯 → toast "Sticker preview"
* [Plus] Add to my stickers → toast "Campus slang added to your stickers"
* Back / close → previous screen (1 control)

---
### P#237 · A#104 · `clash-hub` · Campus Clash · hub
**FLAG** · switch `campus_clash` (dark at launch)

**Purpose.** Weekly department vs department battles: polls, trivia and photo contests. Team colours, live score bar, and your department’s rank.

**Design notes (interactions).**
* Vote for your team → +10 points, haptic.
* Leaderboard → Rankings.
* Join a challenge → Photo contest / Trivia.

**Way in.** Tap from P#220 `explore-home` ([Swords] Campus Clash ·…), P#230 `explore-states` ([Trophy] Clash), P#594 `studio-compose` (Preview).

**Controls and where they go.**
* [Trophy] Vote for Science → P#250 `clash-leaderboard`
* [ChartNoAxesColumn] Hot take poll Which faculty throws bett… → P#250 `clash-leaderboard`
* [Camera] Photo contest Best faculty-week outfit +50 → P#251 `clash-photo`
* [Brain] Trivia: Gombe edition 10 questions · 3 min +30 → P#253 `drop-play`
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus
* **REQUIRED (not drawn)** control containing “Science” → P#238 `clash-voted`
* **REQUIRED (not drawn)** control containing “Hot take” → P#239 `clash-hot-take`

---
### P#238 · A#500 · `clash-voted` · Clash · after you vote
**FLAG** · switch `campus_clash` (dark at launch)

**Purpose.** After voting the card shows live bars, ‘Your pick’, the week’s result countdown and last weeks’ winners.

**Design notes (interactions).**
* Past weeks → list.
* Share → Share pictures.
* Hot take → Hot-take poll.

**Way in.** Tap from P#239 `clash-hot-take` (👍 Agree), P#239 `clash-hot-take` (👎 Disagree), P#239 `clash-hot-take` (🤷 Depends).

**Controls and where they go.**
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus

---
### P#239 · A#501 · `clash-hot-take` · Clash · the hot-take poll
**FLAG** · switch `campus_clash` (dark at launch)

**Purpose.** The weekly hot take is a one-sentence poll: Agree, Disagree, ‘Depends’. Results show once you answer and the biggest-disagreement departments.

**Design notes (interactions).**
* Vote → locks and shows results.
* Share → picture card.
* Comment → opens discussion.

**Way in.** **INTENDED** — The wiring table already names it: on clash-hub the control 'Hot take' goes here. The drawing shows that control without the tap. Build the tap.

**Controls and where they go.**
* 👍 Agree → P#238 `clash-voted`
* 👎 Disagree → P#238 `clash-voted`
* 🤷 Depends → P#238 `clash-voted`
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus

---
### P#240 · A#502 · `contest-entry` · Photo contest · enter, one entry, vote and winner
**FLAG** · switch `campus_clash` (dark at launch)

**Purpose.** Enter one photo per week, open an entry to vote (one vote per person), and see the winner announced on Sunday with a gold badge.

**Design notes (interactions).**
* Enter → gallery picker.
* Entry → full view with vote button.
* Winner → badge on profile.

**Way in.** **DOOR** — [FIX] The 'Photo contest' card is already drawn in 'This week's challenges' (earlier register said ADD). Tap: Opens `contest-entry`. Dark: the whole screen is behind campus_clash. (15-door-controls.md #18; picture: docs/handoff/door-frames/clash-hub.jpg)

**Controls and where they go.**
* [Crown] Winner Amina [Heart] 412 → P#251 `clash-photo`
* Sani [Heart] 301 → P#251 `clash-photo`
* Hauwa [Heart] 288 → P#251 `clash-photo`
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus

**Scenarios (STATE-MATRIX).** Four steps of the weekly contest, one contest screen with four states. (1) Enter a photo · (2) Already entered · (3) Vote on an entry · (4) Winner announced

---
### P#241 · A#503 · `drop-states` · Daily Drop · played, missed and time ran out
**FLAG** · switch `daily_drop` (dark at launch)

**Purpose.** After playing: your answer and streak. Missed: a gentle ‘Come back tomorrow’. Time out: the question closes at zero with the correct answer shown.

**Design notes (interactions).**
* See friends → Friends’ results.
* Share → Share pictures.
* Missed day uses a streak shield if you have one.

**Way in.** **STATE** — Played, missed (come back tomorrow) and time-out states of the Drop.

**Controls and where they go.**
* Share result → P#079 `share-sheet`
* Use my shield → P#245 `streak-lost`
* Remind me → P#252 `drop-intro`
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus

**Scenarios (STATE-MATRIX).** Three end states of the Drop. (1) Played (answer + streak) · (2) Missed (come back tomorrow) · (3) Time ran out

---
### P#242 · A#504 · `drop-types` · Daily Drop · puzzle and hot-take types
**FLAG** · switch `daily_drop` (dark at launch)

**Purpose.** Besides trivia the Drop can be a word puzzle (5 letters) or a one-line hot take. Same card, different interaction.

**Design notes (interactions).**
* Puzzle → 5 tries on a letter grid.
* Hot take → Agree / Disagree.
* Type rotates by day.

**Way in.** **STATE** — Word-puzzle and hot-take Drop types. Same route.

**Controls and where they go.**
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus

**Scenarios (VARIANT-SET).** Two more Drop types beside trivia. (1) Word puzzle (5 letters) · (2) One-line hot take

---
### P#243 · A#505 · `friends-drop` · Friends’ Drop results · ranked
**FLAG** · switch `daily_drop` (dark at launch)

**Purpose.** How your connections did today, ranked by speed and score. Only people you’re connected with.

**Design notes (interactions).**
* Row → profile.
* Challenge → sends the Drop to a friend.

**Way in.** **DOOR** — [ADD] Segmented control 'Campus | Friends' under the result card. Tap: 'Friends' swaps the lower area for `friends-drop` (ranked list of connections only). Campus is default and shows the empty area as drawn. (15-door-controls.md #19; picture: docs/handoff/door-frames/drop-result.jpg)

**Controls and where they go.**
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus

---
### P#244 · A#506 · `spotlight-nominate` · Spotlight · nominate and past winners
**FLAG** · switch `spotlight` (dark at launch)

**Purpose.** Nominate someone for Student of the Week with a reason. If you’re nominated you get a quiet notification. Past winners are listed.

**Design notes (interactions).**
* Send → ‘Nomination sent’.
* ‘You were nominated’ → opens Spotlight.
* Winners → profile.

**Way in.** Tap from P#255 `spotlight` ([Send]), P#255 `spotlight` ([Sparkles] Nominate som…).

**Controls and where they go.**
* Send → toast "Nomination sent ✨"
* Back / close → previous screen (1 control)

---
### P#245 · A#507 · `streak-lost` · Streak · lost, and using a shield
**FLAG** · switch `streaks_points` (dark at launch)

**Purpose.** If a day is missed the app offers a shield (2 per month) with a confirm; otherwise it says kindly that the streak reset and shows the longest streak.

**Design notes (interactions).**
* Use shield → confirm → streak saved.
* Start again → resets to 1.
* Longest streak stays on profile.

**Way in.** Tap from P#241 `drop-states` (Use my shield).

**Controls and where they go.**
* [ShieldCheck] Use a shield → toast "Streak saved. 1 shield left"
* Start again → toast "Streak reset to 1"
* Back / close → previous screen (1 control)

---
### P#246 · A#508 · `streak-milestones` · Streak · 7 and 100 days, and chat streaks
**FLAG** · switch `streaks_points` (dark at launch)

**Purpose.** Milestone cards at 7, 30 and 100 days, each with a different badge. Two friends who chat daily share a flame in their chat header.

**Design notes (interactions).**
* Share → picture card.
* Chat streak → shows next to the name in the inbox.

**Way in.** **DOOR** — [ADD] 'Milestones' row under the Streak-shield card. Tap: Opens `streak-milestones`. (15-door-controls.md #20; picture: docs/handoff/door-frames/streak-detail.jpg)

**Controls and where they go.**
* Back / close → previous screen (1 control)

**Scenarios (SEPARATE).** Split into a milestone card per tier plus the chat-streak card. (1) 7-day card · (2) 30-day card · (3) 100-day card · (4) Chat streak (two friends)

---
### P#247 · A#509 · `points-page` · Points · how I earned them
**FLAG** · switch `streaks_points` (dark at launch)

**Purpose.** A single page that explains every ‘+10 pts’ in the app: what earns points, my total, and what points unlock.

**Design notes (interactions).**
* Rows → the feature that earned them.
* Levels unlock themes and badges.

**Way in.** **DOOR** — [ADD] 'Points' chip on profile-me; 'Points' row on streak-detail. Tap: Both open `points-page`. (15-door-controls.md #21; picture: docs/handoff/door-frames/profile-me.jpg)

**Controls and where they go.**
* Back / close → previous screen (1 control)
* 5 local control(s) (chips, toggles, segments): state change only

---
### P#248 · A#510 · `badge-page` · Badge page and ‘new badge’
**FLAG** · switch `streaks_points` (dark at launch)

**Purpose.** Each badge has an art tile, what it is, how to earn it, progress and a ‘Show on my profile’ choice (up to 3). Earning one shows a full-screen celebration.

**Design notes (interactions).**
* Pick 3 → on profile.
* Share → picture.
* New badge → celebration with confetti.

**Way in.** **INTENDED** — The wiring table already names it: on explore-invite the control 'Campus Connector' goes here. The drawing shows that control without the tap. Build the tap.

**Controls and where they go.**
* [Share] Share [ChevronRight] → P#079 `share-sheet`
* Back / close → previous screen (1 control)
* 1 local control(s) (chips, toggles, segments): state change only

---
### P#249 · A#511 · `share-pictures` · Share pictures · how they look outside the app
**FLAG** · switch `streaks_points` (dark at launch)

**Purpose.** Six picture cards made for WhatsApp Status and Instagram: Drop result, streak, GPA, timetable, notice, past question. Always 9:16 with the GSU Connect mark.

**Design notes (interactions).**
* Share → WhatsApp / Status / Instagram / Save.
* Hide my name → toggle.

**Way in.** Tap from P#262 `wrapped-5` ([Share] Share my Wrapped).

**Controls and where they go.**
* [MessageCircle] WhatsApp → toast "Shared"
* [CircleDashed] Status → toast "Shared"
* [Camera] Instagram → toast "Shared"
* [Download] Save → toast "Shared"
* Back / close → previous screen (1 control)

---
### P#250 · A#105 · `clash-leaderboard` · Clash · leaderboard
**FLAG** · switch `campus_clash` (dark at launch)

**Purpose.** Department rankings with podium, live movement arrows and your own department pinned at the bottom.

**Way in.** Tap from P#104 `home-dept` ([Trophy] Clash rank #1), P#237 `clash-hub` ([Trophy] Vote for Scien…), P#237 `clash-hub` ([ChartNoAxesColumn] Hot…), P#254 `drop-result` (Department standings).

**Controls and where they go.**
* Back / close → previous screen (1 control)
* 3 local control(s) (chips, toggles, segments): state change only
* Tab bar: Home · Explore · Create · Chats · Campus

---
### P#251 · A#106 · `clash-photo` · Clash · photo contest
**FLAG** · switch `campus_clash` (dark at launch)

**Purpose.** Grid of entries from both teams. Tap to vote once per contest; fire counter on each entry.

**Way in.** Tap from P#237 `clash-hub` ([Camera] Photo contest …), P#240 `contest-entry` ([Crown] Winner Amina [H…), P#240 `contest-entry` (Sani [Heart] 301), P#240 `contest-entry` (Hauwa [Heart] 288).

**Controls and where they go.**
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus

---
### P#252 · A#107 · `drop-intro` · Daily Drop · countdown
**FLAG** · switch `daily_drop` (dark at launch)

**Purpose.** One campus puzzle or hot take at 7 PM every day. Countdown ring builds anticipation, friends who already played appear as avatars.

**Design notes (interactions).**
* Play → Daily Drop question.
* Set reminder → local notification at 6:55 PM.

**Way in.** Tap from P#230 `explore-states` ([Gift] Daily Drop), P#241 `drop-states` (Remind me), P#253 `drop-play` ([X]).

**Controls and where they go.**
* [Play] Play now (early peek) → P#253 `drop-play`
* [BellPlus] Remind me at 6:55 PM → toast "Reminder set for 6:55 PM"
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus

---
### P#253 · A#108 · `drop-play` · Daily Drop · question
**FLAG** · switch `daily_drop` (dark at launch)

**Purpose.** Timed multiple choice. Colour-coded feedback and a streak-protecting bonus for perfect rounds.

**Design notes (interactions).**
* Tap an answer → instant right/wrong state + haptic.
* Timer bar depletes; auto-advance on 0.

**Way in.** Tap from P#237 `clash-hub` ([Brain] Trivia: Gombe e…), P#252 `drop-intro` ([Play] Play now (early …).

**Controls and where they go.**
* [X] → P#252 `drop-intro`
* 2004 [CircleX] → P#254 `drop-result`
* 2000 [CircleCheck] → P#254 `drop-result`
* 1997 → P#254 `drop-result`
* 2010 → P#254 `drop-result`

---
### P#254 · A#109 · `drop-result` · Daily Drop · result card
**FLAG** · switch `daily_drop` (dark at launch)

**Purpose.** Wordle-style shareable result: squares, score, rank among friends and department. Branded image for WhatsApp Status.

**Design notes (interactions).**
* Share → Share sheet with the image.
* See friends’ results → ranked list.

**Way in.** Tap from P#253 `drop-play` (2004 [CircleX]), P#253 `drop-play` (2000 [CircleCheck]), P#253 `drop-play` (1997), P#253 `drop-play` (2010).

**Controls and where they go.**
* [X] → P#069 `home-foryou`
* [Share] Share my result → P#079 `share-sheet`
* Department standings → P#250 `clash-leaderboard`
* **REQUIRED (not drawn)** control containing “Share” → P#249 `share-pictures`

---
### P#255 · A#110 · `spotlight` · Spotlight · student of the week
**FLAG** · switch `spotlight` (dark at launch)

**Purpose.** Weekly featured student nominated by peers: creator, athlete, entrepreneur. Status and recognition without pressure.

**Design notes (interactions).**
* Nominate someone → nomination sheet.
* Connect inline.

**Way in.** Tap from P#220 `explore-home` ([Star] Spotlight).

**Controls and where they go.**
* [UserPlus] Connect → toast "Connected"
* [Send] → P#244 `spotlight-nominate`
* [Sparkles] Nominate someone for next week → P#244 `spotlight-nominate`
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus

---
### P#256 · A#111 · `streak-detail` · Streak · detail
**FLAG** · switch `streaks_points` (dark at launch)

**Purpose.** The flame grows with days. Calendar heatmap, longest streak and a shield token that saves one missed day.

**Design notes (interactions).**
* Use shield → confirm sheet.
* Share streak → card.

**Way in.** Tap from P#450 `profile-me`, P#462 `profile-other`, P#492 `lockscreen` (Don’t lose your 14-day …).

**Controls and where they go.**
* [Share] → P#257 `streak-milestone`
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus
* **REQUIRED (not drawn)** control containing “Share” → P#249 `share-pictures`
* **REQUIRED (not drawn)** control containing “Shield” → P#245 `streak-lost`

---
### P#257 · A#112 · `streak-milestone` · Streak milestone · 30 days
**FLAG** · switch `streaks_points` (dark at launch) · state: Celebration · always dark

**Purpose.** Confetti, heavy haptic and a shareable card at 7, 30 and 100 days.

**Design notes (interactions).**
* Share card → Share sheet.

**Way in.** Tap from P#256 `streak-detail` ([Share]).

**Controls and where they go.**
* [Share] Share my streak → P#079 `share-sheet`
* Keep going → P#069 `home-foryou`

---
### P#258 · A#113 · `wrapped-1` · GSU Wrapped · intro
**FLAG** · switch `wrapped` (dark at launch) · always dark

**Purpose.** End-of-semester personal recap as swipeable story cards (Spotify Wrapped energy). Highly shareable.

**Design notes (interactions).**
* Tap right → next card. Hold to pause.

**Way in.** Tap from P#262 `wrapped-5` (Replay), P#450 `profile-me` ([Sparkles] Wrapped).

**Controls and where they go.**
* Show me → P#259 `wrapped-2`

---
### P#259 · A#114 · `wrapped-2` · GSU Wrapped · top friend
**NEW** · switch `wrapped` (dark at launch) · nothing in the app yet · always dark

**Purpose.** Second Wrapped card: your top friend, message count and semester stats. Every card is a shareable image.

**Way in.** Tap from P#258 `wrapped-1` (Show me).

**Controls and where they go.**
* (avatar / icon) → P#260 `wrapped-3`
* [Share] Share → P#079 `share-sheet`

---
### P#260 · A#604 · `wrapped-3` · Wrapped · your places and times
**NEW** · switch `wrapped` (dark at launch) · nothing in the app yet

**Purpose.** Card 3 of 5. Where on campus you were most active and when you came alive. Full-bleed colour with one big sentence and three numbers.

**Design notes (interactions).**
* Tap right half → next card; left half → previous.
* Hold to pause the progress bar.
* Close → Profile.

**Way in.** Tap from P#259 `wrapped-2`.

**Controls and where they go.**
* (avatar / icon) → P#261 `wrapped-4`
* Next → P#261 `wrapped-4`

---
### P#261 · A#605 · `wrapped-4` · Wrapped · your circle
**NEW** · switch `wrapped` (dark at launch) · nothing in the app yet

**Purpose.** Card 4 of 5. The three people you talked to most, with a kind line. Only people you are connected to appear; nobody is told they are in your Wrapped.

**Design notes (interactions).**
* Tap a face → their profile.
* Right half → next card.
* Hide this card → skipped in the share image.

**Way in.** Tap from P#260 `wrapped-3`, P#260 `wrapped-3` (Next).

**Controls and where they go.**
* (avatar / icon) → P#262 `wrapped-5`
* 1 Amina Bello Study partner · 2,104 messages → P#462 `profile-other`
* 2 Sani Garba Hostel neighbour · 880 messages → P#462 `profile-other`
* 3 Chidi Okafor Group-project lead · 611 messages → P#462 `profile-other`
* Next → P#262 `wrapped-5`

---
### P#262 · A#606 · `wrapped-5` · Wrapped · your summary card
**NEW** · switch `wrapped` (dark at launch) · nothing in the app yet

**Purpose.** Card 5 of 5. One shareable image that collects the headline numbers. Sharing is the only action; nothing posts without choosing a destination.

**Design notes (interactions).**
* Share → Share sheet with the image.
* Save image → Photos.
* Replay → card 1.
* Close → Profile.

**Way in.** Tap from P#261 `wrapped-4`, P#261 `wrapped-4` (Next).

**Controls and where they go.**
* Save image → toast "Saved to Photos"
* Replay → P#258 `wrapped-1`
* [Share] Share my Wrapped → P#249 `share-pictures`

---
### P#263 · A#607 · `wrapped-not-ready` · Wrapped · not ready yet
**FLAG** · switch `wrapped` (dark at launch) · state: Not ready

**Purpose.** Shown when someone opens Wrapped before the semester ends or with fewer than 14 days of activity. Wrapped is only made at the end of a semester.

**Design notes (interactions).**
* Remind me → notification on the day it is ready.
* Back → Profile.
* Counts down from the semester end date set by the school.

**Way in.** **TRIGGER** — Wrapped tile pressed before the semester ends or with < 14 days of activity. BEHIND SWITCH wrapped.

**Controls and where they go.**
* Remind me when it’s ready → toast "We’ll remind you on 14 March"
* Back / close → previous screen (2 controls)

---
### P#264 · A#115 · `live-room` · Live room (audio)
**NEW** · switch `live_rooms` (dark at launch) · nothing in the app yet · always dark

**Purpose.** Drop-in audio rooms for debates, study sessions and gist nights. Speakers on stage, listeners below, raise-hand control.

**Design notes (interactions).**
* Raise hand → host approves.
* Leave quietly → bottom pill.

**Way in.** Tap from P#265 `live-list` (Live Great debate: Is P…), P#265 `live-list` (Live Study CSC 301: las…), P#268 `live-speak-allowed` (Listen only), P#270 `live-minibar` ([Radio] Is Pidgin ‘prop…).

**Controls and where they go.**
* [ChevronDown] → P#270 `live-minibar`
* [Ellipsis] → P#271 `live-menu`
* [DoorOpen] Leave quietly → P#270 `live-minibar`
* [FaceSlightlySmiling] → toast "Reaction sent 🎉"
* [Hand] → P#268 `live-speak-allowed`

---
### P#265 · A#597 · `live-list` · Live rooms · list
**FLAG** · switch `live_rooms` (dark at launch)

**Purpose.** Rooms happening now, then rooms that start soon. A room is an audio-only conversation hosted by a student, club or office; listeners can raise a hand to speak.

**Design notes (interactions).**
* Room → Live room (as a listener).
* Remind me → reminder 10 min before.
* Start a room → Start a live room.
* Rooms by offices carry the gold seal.

**Way in.** Tap from P#220 `explore-home` ([Radio] Live), P#269 `live-ended` (Back to Live rooms).

**Controls and where they go.**
* Start → P#266 `live-start`
* Live Great debate: Is Pidgin ‘proper’ English? Debate Socie… → P#264 `live-room`
* Live Study CSC 301: last-minute revision Q&A Ibrahim M. · 2… → P#264 `live-room`
* Remind me → toast "Reminder set for 7:50 PM"
* [Mic] Start a room → P#266 `live-start`
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus

---
### P#266 · A#598 · `live-start` · Live rooms · start one
**FLAG** · switch `live_rooms` (dark at launch) · state: Keyboard

**Purpose.** Name the room, pick a topic and who may listen. Rooms by students need a Verified profile; they are not recorded and end automatically after 3 hours.

**Design notes (interactions).**
* Go live → Host view.
* Who can listen: Everyone · Connections · My department.
* Allow hand-raise: listeners can ask to speak.
* Close → asks ‘Discard this room?’.

**Way in.** Tap from P#265 `live-list` (Start), P#265 `live-list` ([Mic] Start a room).

**Controls and where they go.**
* [Radio] Go live → P#267 `live-host`
* Back / close → previous screen (2 controls)
* 9 local control(s) (chips, toggles, segments): state change only

---
### P#267 · A#599 · `live-host` · Live rooms · host tools
**FLAG** · switch `live_rooms` (dark at launch) · always dark

**Purpose.** What the host sees: speakers with mute controls, raised hands waiting to be allowed, and End room. Hosts can promote a listener to speaker or remove anyone.

**Design notes (interactions).**
* Allow → listener becomes a speaker.
* Decline → hand lowered quietly.
* Mic → mute or unmute yourself.
* Three dots → Room menu.
* End room → ends for everyone, then Room ended.

**Way in.** Tap from P#266 `live-start` ([Radio] Go live).

**Controls and where they go.**
* [Ellipsis] → P#271 `live-menu`
* Allow → toast "Hauwa can speak"
* Decline → toast "Hand lowered"
* Allow → toast "Blessing can speak"
* Allow → toast "Maryam can speak"
* [Mic] → toast "Mic muted"
* [UserPlus] → toast "Invite link copied"
* End room → P#269 `live-ended`

---
### P#268 · A#600 · `live-speak-allowed` · Live rooms · you are allowed to speak
**FLAG** · switch `live_rooms` (dark at launch) · state: Speaker · always dark

**Purpose.** After the host allows a raised hand, the listener sees a banner and their mic turns on. They can go back to listening at any time.

**Design notes (interactions).**
* Banner appears for 4 seconds with a light haptic.
* Mic → mute / unmute.
* Back to listening → returns to the listener view.
* Leave quietly → small bar.

**Way in.** Tap from P#264 `live-room` ([Hand]).

**Controls and where they go.**
* [DoorOpen] Leave quietly → P#270 `live-minibar`
* [Mic] → toast "Mic muted"
* Listen only → P#264 `live-room`

---
### P#269 · A#601 · `live-ended` · Live rooms · room ended
**FLAG** · switch `live_rooms` (dark at launch) · state: Ended

**Purpose.** Shown to everyone when the host ends the room or the 3-hour limit is reached. Hosts also see a short summary.

**Design notes (interactions).**
* Done → Live rooms.
* Follow this host → Connect.
* Rooms are not recorded; there is nothing to replay.

**Way in.** Tap from P#267 `live-host` (End room).

**Controls and where they go.**
* Back to Live rooms → P#265 `live-list`
* Connect with Amina → P#462 `profile-other`

---
### P#270 · A#602 · `live-minibar` · Live rooms · small bar after ‘Leave quietly’
**FLAG** · switch `live_rooms` (dark at launch) · state: Mini bar

**Purpose.** Leaving quietly keeps the room playing in a small bar above the tab bar while you use the app. Tap the bar to return; the cross leaves for good.

**Design notes (interactions).**
* Bar → Live room.
* Mute icon → mute the room audio.
* Cross → leaves and hides the bar.
* The bar disappears when the room ends.

**Way in.** Tap from P#264 `live-room` ([ChevronDown]), P#264 `live-room` ([DoorOpen] Leave quietly), P#268 `live-speak-allowed` ([DoorOpen] Leave quietly).

**Controls and where they go.**
* [Radio] Is Pidgin ‘proper’ English? Live · 214 listening [V… → P#264 `live-room`
* [Volume2] → toast "Room audio muted"
* [X] → toast "You left the room"
* Tab bar: Home · Explore · Create · Chats · Campus

---
### P#271 · A#603 · `live-menu` · Live rooms · three-dot menu
**FLAG** · switch `live_rooms` (dark at launch) · state: Sheet

**Purpose.** Options for a room. Hosts see Edit room and End; listeners see Report and Notifications.

**Design notes (interactions).**
* Share room → Share sheet.
* Captions → toggles live captions.
* Report room → Report reasons.
* Room rules → host’s rules.

**Way in.** Tap from P#264 `live-room` ([Ellipsis]), P#267 `live-host` ([Ellipsis]).

**Controls and where they go.**
* [Share] Share room [ChevronRight] → P#079 `share-sheet`
* [ScrollText] Room rules [ChevronRight] → toast "Be respectful. No insults."
* [Flag] Report room → P#080 `report-reasons`
* Back / close → previous screen (1 control)
* 2 local control(s) (chips, toggles, segments): state change only
