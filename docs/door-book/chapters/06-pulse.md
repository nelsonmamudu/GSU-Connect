# Chapter 06 · Anonymous

The anonymous campus feed with trust-building explainer, trending, voice-masked gist and sensitive-content safety.

*Benchmarks:* Fizz · Yik Yak · X trending · Apple Privacy labels

24 screens. FLAG 2, NEW 19, REBUILD 3.


---
### P#129 · A#065 · `pulse-feed` · Anonymous · feed
**NEW** · nothing in the app yet

**Purpose.** The anonymous campus feed. Department filter chips, Hot/New toggle and a floating ‘Say something’ capsule. Indigo identity separates it from named content.

**Design notes (interactions).**
* Chips filter by department.
* Hot / New / Near you segment.
* ‘Say something’ → Anonymous composer.
* Info icon → Anonymity explainer.

**Way in.** Tap from P#145 `anon-near-you` (Use my department inste…), P#146 `anon-states` (All campus), P#150 `pulse-trending` (1 # Examtimetable 12.4k…), P#150 `pulse-trending` (2 # Hostelwater 8.1k gi…), P#150 `pulse-trending` (3 # Thursdayjollof 5.7k…), P#150 `pulse-trending` (4 # Convocation2025 4.2…) +3 more.

**Controls and where they go.**
* [TrendingUp] → P#150 `pulse-trending`
* [Info] → P#149 `pulse-explainer`
* [VenetianMask] [VenetianMask] Anonymous 🔥 Hot Law · 3m [Ell… → P#130 `pulse-detail`
* [VenetianMask] [VenetianMask] Anonymous Computer Science · … → P#130 `pulse-detail`
* [VenetianMask] [VenetianMask] Anonymous Nursing · 25m [Elli… → P#130 `pulse-detail`
* [Ghost] Say something → P#131 `pulse-compose`
* 7 local control(s) (chips, toggles, segments): state change only
* Tab bar: Home · Explore · Create · Chats · Campus
* **REQUIRED (not drawn)** “Hot” → local state change
* **REQUIRED (not drawn)** “New” → local state change
* **REQUIRED (not drawn)** control containing “Near you” → P#145 `anon-near-you`

---
### P#130 · A#066 · `pulse-detail` · Anonymous · post detail
**NEW** · nothing in the app yet

**Purpose.** Full anonymous post with reactions and anonymous comments (behind a server flag). Commenters are numbered per-thread, never identifiable.

**Design notes (interactions).**
* Comment as ‘Anon #3’ — a per-thread alias.
* ⋯ → Report. Management cannot see authors.

**Way in.** Tap from P#069 `home-foryou` ([VenetianMask] [Venetia…), P#070 `home-foryou-anon` ([VenetianMask] [Venetia…), P#075 `home-newposts` ([VenetianMask] [Venetia…), P#076 `home-reactions` ([VenetianMask] [Venetia…), P#078 `post-menu` ([VenetianMask] [Venetia…), P#079 `share-sheet` ([VenetianMask] [Venetia…) +15 more.

**Controls and where they go.**
* Back / close → previous screen (1 control)

---
### P#131 · A#067 · `pulse-compose` · Anonymous · compose
**NEW** · nothing in the app yet · state: Keyboard

**Purpose.** Fast text-first composer. Posting anonymously is the default here, with a clear identity pill and character ring.

**Design notes (interactions).**
* Post enabled with text. Auto-filter runs before publish.
* Add poll / voice / photo from toolbar.
* Under-18 accounts see a disabled state.

**Way in.** Tap from P#129 `pulse-feed` ([Ghost] Say something), P#144 `anon-comment-menu` ([Reply] Reply anonymous…), P#146 `anon-states` (Post something), P#169 `create-captured` ([Ghost]), P#193 `content-types` ([VenetianMask] Anonymou…), P#194 `create-menu` ([VenetianMask] Anonymous) +1 more.

**Controls and where they go.**
* Post → P#142 `gist-sent`
* [Lock] Anonymous · Law → P#149 `pulse-explainer`
* Back / close → previous screen (1 control)

---
### P#132 · A#362 · `gists-mine` · Anonymous · my posts
**REBUILD** · app match C-024 Post · scrolled 1 (proposal)

**Purpose.** Only you can see which anonymous posts are yours. Tap to open, swipe or use ⋯ to delete. Deleting is instant and final.

**Design notes (interactions).**
* Open → Anonymous post detail (66).
* ⋯ → Your own menu (delete).
* Posts disappear 7 days after they were posted.

**Way in.** Tap from P#135 `gist-delete-confirm` (Delete), P#142 `gist-sent` (View my post).

**Controls and where they go.**
* [VenetianMask] [VenetianMask] Anonymous Law · 2d [Ellipsis]… → P#130 `pulse-detail`
* [VenetianMask] [VenetianMask] Anonymous Computer Science · … → P#130 `pulse-detail`
* Back / close → previous screen (1 control)

**Cross-references resolved.** “(66)” = P#130 `pulse-detail`

**Agent's note.** Possible twin: “Post · scrolled 1”, matched by name. Confirm it by eye before building this row.

---
### P#133 · A#363 · `gist-menu-other` · Anonymous post · menu on someone else’s
**REBUILD** · app match C-025 Post menu (proposal) · state: Sheet

**Purpose.** Report, hide, copy link, share, save or show fewer. The three dots are real now.

**Design notes (interactions).**
* Report → Report reasons.
* Hide → folds into ‘Hidden’ line with Undo.
* Show fewer anonymous posts → Settings › Anonymous posts in my feed (212).

**Way in.** **DOOR** — [WIRE] The '...' on every anonymous card (also on pulse-detail header). Tap: Opens `gist-menu-other` (sheet). Report -> report-reasons. 'Reply privately' -> anon-chat-start only when switch anonymous_chat is on, otherwise hide that row. (15-door-controls.md #2; picture: docs/handoff/door-frames/pulse-feed.jpg)

**Controls and where they go.**
* [MessageCircleMore] Reply privately Anonymous chat, no name… → P#331 `anon-chat-start`
* [Flag] Report [ChevronRight] → P#080 `report-reasons`
* [EyeOff] Hide this post → P#102 `post-hidden`
* [Link] Copy link → toast "Link copied"
* [Share] Share → P#079 `share-sheet`
* [Bookmark] Save → toast "Saved to your collection"
* [Minus] Show fewer anonymous posts [ChevronRight] → P#506 `settings-anon-feed`
* Back / close → previous screen (1 control)

**Cross-references resolved.** “(212)” = P#506 `settings-anon-feed`

**Agent's note.** Possible twin: “Post menu”, matched by name. Confirm it by eye before building this row.

---
### P#134 · A#364 · `gist-menu-own` · Anonymous post · menu on your own
**REBUILD** · app match C-025 Post menu (proposal) · state: Sheet

**Purpose.** Only one real action: delete. No edit, so a post can’t be quietly changed after people reacted.

**Design notes (interactions).**
* Delete → confirm → ‘Post deleted’, gone for everyone.

**Way in.** **DOOR** — [WIRE] The '...' on your own card. Tap: Opens `gist-menu-own` (sheet): one row, Delete (red) -> gist-delete-confirm. (15-door-controls.md #3; picture: docs/handoff/door-frames/gists-mine.jpg)

**Controls and where they go.**
* [Link] Copy link → toast "Link copied"
* [Trash] Delete post → P#135 `gist-delete-confirm`
* Back / close → previous screen (1 control)

**Agent's note.** Possible twin: “Post menu”, matched by name. Confirm it by eye before building this row.

---
### P#135 · A#365 · `gist-delete-confirm` · Anonymous post · delete confirm
**NEW** · nothing in the app yet · state: Confirm · always dark

**Purpose.** Deletion is final for anonymous posts. The post disappears for everyone straight away.

**Design notes (interactions).**
* Delete → toast ‘Deleted’, back to My anonymous posts.
* Cancel → stays.

**Way in.** Tap from P#134 `gist-menu-own` ([Trash] Delete post), P#144 `anon-comment-menu` ([Trash] Delete my comme…).

**Controls and where they go.**
* Delete → P#132 `gists-mine`
* Back / close → previous screen (1 control)

---
### P#136 · A#366 · `gist-attach` · Anonymous · add a photo, poll, voice note or topic
**NEW** · nothing in the app yet · always dark

**Purpose.** The four icons under the text box each open a small panel. Photos have faces blurred on request; voice is always masked; polls are the same two-to-four options as normal polls.

**Design notes (interactions).**
* Photo → library (faces auto-blurred option).
* Poll → options editor.
* Voice → record with mask on (can’t be turned off).
* # topic → topic list.

**Way in.** Tap from P#141 `gist-blocked` (Edit text).

**Controls and where they go.**
* Post → P#142 `gist-sent`
* Back / close → previous screen (1 control)

**Scenarios (STATE-MATRIX, checked in round 2).** CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: Anonymous composer with the Poll panel open (question, two options, Add option) and the four icons under it (photo, poll, voice, topic). Not drawn: Photo panel (face-blur option), Voice panel (mask on, cannot be turned off), # Topic list. Build: A panel state of the composer (one open at a time, opened by the four icons). Poll panel as drawn: 2 to 4 options. Voice is always masked. (1) add a photo · (2) poll · (3) voice note or topic

---
### P#137 · A#367 · `gist-media-feed` · Anonymous · photo post and poll post in the feed
**NEW** · nothing in the app yet

**Purpose.** Photo and poll anonymous posts keep the dark indigo look so they’re never mistaken for a person’s post. Faces in photos are blurred by default.

**Design notes (interactions).**
* Photo → full screen with ‘Anonymous’ watermark.
* Poll option → votes anonymously, results appear after.
* Reactions are emoji only, never names.

**Way in.** **VARIANT** — Photo gist and poll gist card looks.

**Controls and where they go.**
* (avatar / icon) → P#450 `profile-me`
* [Search] → P#222 `search-recent`
* [Bell] → P#486 `notifs`
* For You → P#069 `home-foryou`
* Connections → P#071 `home-following`
* Campus → P#072 `home-campus`
* Tab bar: Home · Explore · Create · Chats · Campus

**Scenarios (VARIANT-SET).** Two anonymous card looks. (1) Photo gist · (2) Poll gist

---
### P#138 · A#368 · `gist-react` · Anonymous · reactions
**NEW** · nothing in the app yet · always dark

**Purpose.** The counts are the buttons. After you pick one it fills and the others dim. Long-press shows all emoji. A post nobody has reacted to says so gently.

**Design notes (interactions).**
* Tap 🔥 / 😂 / 💀 → your pick fills, count +1.
* Long-press → all reactions.
* No reactions yet → ‘Be the first’ chip.

**Way in.** **GESTURE** — Tap a count to react; long-press for all emoji. Not a route.

**Controls and where they go.**
* Back / close → previous screen (1 control)

---
### P#139 · A#369 · `gist-under18` · Anonymous · locked for under 18
**NEW** · nothing in the app yet · always dark

**Purpose.** Under-18 accounts can read but not post anonymously. The composer shows why and points to normal posts.

**Design notes (interactions).**
* Post normally → Create menu (85).
* Learn why → Community guidelines.

**Way in.** **STATE** — Composer for an under-18 account: read-only explanation, button 'Post normally' -> create-menu.

**Controls and where they go.**
* Post normally → P#194 `create-menu`
* Learn why → P#531 `legal-guidelines`
* Back / close → previous screen (1 control)

**Cross-references resolved.** “(85)” = P#194 `create-menu`

---
### P#140 · A#370 · `anon-staff-view` · Anonymous · lecturer, staff and management view
**NEW** · nothing in the app yet

**Purpose.** Lecturers and staff can read Anonymous but not post or react. Management sees only totals and themes, never posts.

**Design notes (interactions).**
* Lecturer/staff: read-only, banner explains.
* Management: totals + topics only (Campus insights 263).

**Way in.** **VARIANT** — Role view: lecturer/staff read but cannot post or react; management sees only totals and themes.

**Controls and where they go.**
* [VenetianMask] [VenetianMask] Anonymous Hostels · 1h [Ellip… → P#130 `pulse-detail`
* Open Campus insights → → P#617 `mgmt-insights`
* Back / close → previous screen (1 control)

**Scenarios (STATE-MATRIX, checked in round 2).** CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: Staff banner ('You're reading as staff'), an anonymous card AND the management totals card, all in one frame. Not drawn: The management-only screen (totals and themes, no cards). Build: Two states of the anonymous feed by role: staff/lecturer = banner + feed, read-only, no reactions; management = totals and themes only, never a post (D-024). Never show both blocks to one person. Fault D-024. (1) lecturer · (2) staff · (3) management view

---
### P#141 · A#371 · `gist-blocked` · Anonymous · stopped by the filter
**NEW** · nothing in the app yet · always dark

**Purpose.** If the safety filter catches threats, slurs or a private person’s name, the writer sees exactly what to change. Nothing is posted and the draft is kept.

**Design notes (interactions).**
* Edit text → composer with the flagged part underlined.
* Why? → Community guidelines.
* Appeal → sends the draft to a human.

**Way in.** **TRIGGER** — Post pressed and the safety filter refuses. Stays on compose with what to change.

**Controls and where they go.**
* Edit text → P#136 `gist-attach`
* Why? → P#531 `legal-guidelines`
* Ask a person to look → P#520 `appeal-write`
* Back / close → previous screen (1 control)

---
### P#142 · A#372 · `gist-sent` · Anonymous · post sent
**NEW** · nothing in the app yet · always dark

**Purpose.** A calm confirmation that repeats the promises: it’s anonymous, it leaves after 7 days, and the real rule about identity.

**Design notes (interactions).**
* View my post → My anonymous posts.
* How anonymity works → Explainer (68).

**Way in.** Tap from P#131 `pulse-compose` (Post), P#136 `gist-attach` (Post), P#179 `details-anon-on` (Post).

**Controls and where they go.**
* View my post → P#132 `gists-mine`
* How anonymity works → P#149 `pulse-explainer`

**Cross-references resolved.** “(68)” = P#149 `pulse-explainer`

---
### P#143 · A#373 · `anon-comments-off` · Anonymous · comments switched off (launch setting)
**FLAG** · switch `anonymous_comments` (dark at launch) · state: Flag off · always dark

**Purpose.** At launch anonymous comments are off. The post and detail pages show a quiet line instead of a comment box, and the count is hidden.

**Design notes (interactions).**
* Admin › Feature flags (249) turns comments on later.
* Comment icon is removed from the card while off.

**Way in.** **STATE** — Quiet line shown instead of the comment box while switch anonymous_comments is dark (launch).

**Controls and where they go.**
* Back / close → previous screen (1 control)

**Cross-references resolved.** “(249)” = P#588 `admin-flags`

---
### P#144 · A#374 · `anon-comment-menu` · Anonymous comment · menu (when comments are on)
**FLAG** · switch `anonymous_comments` (dark at launch) · state: Off at launch · always dark

**Purpose.** Reply, report, or delete your own. Your own comments are marked only for you.

**Design notes (interactions).**
* Reply → composer (anonymous).
* Report → Report reasons.
* Delete (own only) → confirm.

**Way in.** **FLAGOFF** — Only exists when anonymous_comments is ON. Dark at launch.

**Controls and where they go.**
* [Reply] Reply anonymously → P#131 `pulse-compose`
* [Flag] Report [ChevronRight] → P#080 `report-reasons`
* [Trash] Delete my comment → P#135 `gist-delete-confirm`
* Back / close → previous screen (1 control)

---
### P#145 · A#375 · `anon-near-you` · Anonymous · Near you
**NEW** · nothing in the app yet · always dark

**Purpose.** ‘Near you’ shows posts from within 1 km of campus blocks. It asks for location first, says what it uses it for, and has a graceful refused state.

**Design notes (interactions).**
* Allow → phone prompt, then the nearby feed.
* Not now / refused → ‘Near you needs location’ with Open Settings and ‘Use my department’.

**Way in.** **INTENDED** — The wiring table already names it: on pulse-feed the control 'Near you' goes here. The drawing shows that control without the tap. Build the tap.

**Controls and where they go.**
* Allow while using the app → P#065 `perm-location`
* Use my department instead → P#129 `pulse-feed`
* Back / close → previous screen (1 control)

---
### P#146 · A#376 · `anon-states` · Anonymous · empty, loading and could not load
**NEW** · nothing in the app yet · state: Loading + Empty · always dark

**Purpose.** Three standard states plus ‘nothing for this department’.

**Design notes (interactions).**
* Post something → composer.
* Try again → reload.
* See all campus → clears the department filter.

**Way in.** **STATE** — Empty, loading, failed, and nothing-for-this-department states of the Anonymous feed.

**Controls and where they go.**
* Post something → P#131 `pulse-compose`
* All campus → P#129 `pulse-feed`
* Back / close → previous screen (1 control)

**Scenarios (STATE-MATRIX).** Four states of pulse-feed. (1) Empty · (2) Loading · (3) Could not load · (4) Nothing for this department

---
### P#147 · A#377 · `anon-off` · Anonymous switched off
**NEW** · nothing in the app yet · state: Flag off · always dark

**Purpose.** If an admin switches Anonymous off (for example during an incident) the tab shows a calm explanation and nothing else.

**Design notes (interactions).**
* Okay → Home.
* Tab stays visible so people aren’t confused.

**Way in.** **FLAGOFF** — An admin turned 'confessions' off while someone is inside Anonymous. If the switch is off BEFORE opening, hide the Anonymous tile on explore-home instead.

**Controls and where they go.**
* Back to Home → P#069 `home-foryou`
* Back / close → previous screen (1 control)

---
### P#148 · A#378 · `anon-search` · Anonymous · search
**NEW** · nothing in the app yet · always dark

**Purpose.** Search inside Anonymous by word or topic. Results use the same dark cards and never show anyone’s name.

**Design notes (interactions).**
* Result → Anonymous post detail.
* Topic chips narrow results.
* No results → ‘Nothing matches’.

**Way in.** **DOOR** — [ADD] Search button in the Anonymous header. Tap: Opens `anon-search` (full screen). Results use the dark cards and never show a name. (15-door-controls.md #4; picture: docs/handoff/door-frames/pulse-feed.jpg)

**Controls and where they go.**
* [VenetianMask] [VenetianMask] Anonymous Science · 3h [Ellip… → P#130 `pulse-detail`
* [VenetianMask] [VenetianMask] Anonymous Law · 1d [Ellipsis]… → P#130 `pulse-detail`
* 4 local control(s) (chips, toggles, segments): state change only

---
### P#149 · A#068 · `pulse-explainer` · How anonymity works
**NEW** · nothing in the app yet · state: Sheet

**Purpose.** The trust screen. Three plain promises plus the moderation path. Linked from every anonymous surface.

**Design notes (interactions).**
* Learn more → full safety page.

**Way in.** Tap from P#129 `pulse-feed` ([Info]), P#131 `pulse-compose` ([Lock] Anonymous · Law), P#142 `gist-sent` (How anonymity works), P#331 `anon-chat-start` (How anonymity works), P#504 `settings-privacy` ([Ghost] How anonymity w…).

**Controls and where they go.**
* Back / close → previous screen (3 controls)
* Tab bar: Home · Explore · Create · Chats · Campus

---
### P#150 · A#069 · `pulse-trending` · Anonymous · trending topics
**NEW** · nothing in the app yet

**Purpose.** What the campus is talking about right now, ranked, with department and volume. Aggregate view mirrors management’s sentiment dashboard.

**Design notes (interactions).**
* Tap a topic → filtered Anonymous feed.

**Way in.** Tap from P#129 `pulse-feed` ([TrendingUp]).

**Controls and where they go.**
* 1 # Examtimetable 12.4k gists [TrendingUp] → P#129 `pulse-feed`
* 2 # Hostelwater 8.1k gists [TrendingUp] → P#129 `pulse-feed`
* 3 # Thursdayjollof 5.7k gists [TrendingUp] → P#129 `pulse-feed`
* 4 # Convocation2025 4.2k gists [Minus] → P#129 `pulse-feed`
* 5 # Transportfares 3.1k gists [TrendingDown] → P#129 `pulse-feed`
* 6 # FacultyWeek 2.6k gists [TrendingUp] → P#129 `pulse-feed`
* 3 local control(s) (chips, toggles, segments): state change only
* Tab bar: Home · Explore · Create · Chats · Campus

---
### P#151 · A#070 · `pulse-hidden` · Anonymous · sensitive content hidden
**NEW** · nothing in the app yet · state: Safety

**Purpose.** Auto-filtered or heavily reported content is blurred with a one-tap reveal. Self-harm content shows support resources instead.

**Design notes (interactions).**
* Show anyway reveals locally. Report → reasons.

**Way in.** **STATE** — A card that is auto-blurred or heavily reported: one-tap reveal. 'See support' -> get-help.

**Controls and where they go.**
* [VenetianMask] [VenetianMask] Anonymous Law · 12m [Ellipsis… → P#130 `pulse-detail`
* See support options → P#524 `get-help`
* Tab bar: Home · Explore · Create · Chats · Campus

---
### P#152 · A#071 · `pulse-voice` · Anonymous · voice gist
**NEW** · nothing in the app yet

**Purpose.** Voice notes in Anonymous are pitch-shifted to protect identity. Waveform player inside the card.

**Design notes (interactions).**
* Play/pause toggles. Speed 1× / 1.5× / 2×.

**Way in.** **VARIANT** — Voice gist card (pitch-shifted audio with waveform).
