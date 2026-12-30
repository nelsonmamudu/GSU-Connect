# Chapter 04 · Home

For You, Connections and Campus tabs with Moments rings, gold notice rings, the Today card, reactions, polls, sponsored deals and every feed state.

*Benchmarks:* Instagram Home · Threads · X For You/Connections · Snapchat Stories row

39 screens. EXTEND 13, FLAG 1, KEEP 4, NEW 19, REBUILD 2.


---
### P#069 · A#035 · `home-foryou` · Home · For You
**REBUILD** · agent says built

**Purpose.** Everything on campus in one stream: posts from anyone, official notices, sponsored deals and anonymous posts. Anonymous posts are drawn completely differently (dark indigo card, mask label, no face, no name) so nobody ever mistakes one for a person’s post.

**Design notes (interactions).**
* Avatar (top-left) → My profile. Bell → Notifications. Magnifier → Search (recents).
* Your ring → My Moment (viewers). The small + on it → Create menu.
* Tap a ring → Moments viewer (gold ring → Notice story).
* Today card → Campus Today. ‘Directions’ → Campus map.
* Department name on a post → Department page. ⋯ → Post menu.
* Indigo ANONYMOUS card → Anonymous post detail. Reactions are emoji only, never names.
* Sponsored card → Deal detail. ⋯ on it → ‘Why am I seeing this?’.
* Rule: at most 1 anonymous post per 6 items and only in For You. Never in Connections. ‘Show fewer anonymous posts’ lives in Settings → Privacy.

**Way in.** Tab bar (Home).

**Controls and where they go.**
* (avatar / icon) → P#450 `profile-me`
* [Search] → P#222 `search-recent`
* [Bell] → P#486 `notifs`
* Connections → P#071 `home-following`
* Campus → P#072 `home-campus`
* Your moment → P#199 `moment-mine-play` — **corrected DOOR**
* [Plus] → P#194 `create-menu`
* Registry → P#205 `notice-story`
* Amina → P#195 `moments-viewer`
* Hauwa → P#195 `moments-viewer`
* Sani → P#195 `moments-viewer`
* Zainab → P#195 `moments-viewer`
* [CalendarClock] Today · Thu 18 Dec [Flame] 14 CSC 301 · Ope… → P#333 `campus-today` — **corrected D-007**
* Mass Communication → P#104 `home-dept`
* [Ellipsis] → P#078 `post-menu`
* Convocation rehearsal was chaotic but I’m so proud of this … → P#113 `post-detail`
* [Heart] 1.2k → P#076 `home-reactions`
* [MessageCircle] 84 → P#115 `comments-sheet`
* [Repeat2] 31 → P#079 `share-sheet`
* [Send] → P#079 `share-sheet`
* [VenetianMask] [VenetianMask] Anonymous 🔥 Hot Law · 12m [El… → P#130 `pulse-detail`
* [Ellipsis] → P#625 `sponsor-why`
* 15% off · students → P#626 `deal-detail`
* Get deal → P#626 `deal-detail`
* Tab bar: Home · Explore · Create · Chats · Campus
* **REQUIRED (not drawn)** control containing “Today” → P#333 `campus-today` (corrected D-007)

**Agent's note.** Built to design p.69: avatar, the cap mark and the name at the top, search and bell on the right, the three tabs with the green rule under For You, the moment strip, the green TODAY card, then the feed. Deviation, stated: the design's four rings are five here when there are five moments, and the strip's own ring says 'Your moment'. The gold 'Notifications are off' banner now lives here too (design p.67) — it was a screen in Chapter 03 and this is the banner it promised. Open: the design draws a sponsored card in the feed; that row (95) stays dark at launch.

---
### P#070 · A#036 · `home-foryou-anon` · For You · anonymous post up close
**KEEP**

**Purpose.** The anonymous card next to a normal post, to show the contrast: indigo gradient, mask label, no avatar, no name row, large quote type, ‘disappears in 7 days’ footer. Tapping it opens the anonymous thread.

**Design notes (interactions).**
* Card → Anonymous post detail.
* Emoji pills react without revealing who you are.
* ⋯ → Report, Hide, Show fewer anonymous posts.
* Sensitive posts are blurred with ‘Show anyway’ (see Anonymous · sensitive content).

**Way in.** **VARIANT** — An anonymous card inside the feed (max 1 in 6, never on Connections). Tap opens pulse-detail. This frame is a close-up reference of that card, not a route.

**Controls and where they go.**
* (avatar / icon) → P#450 `profile-me`
* [Search] → P#222 `search-recent`
* [Bell] → P#486 `notifs`
* For You → P#069 `home-foryou`
* Connections → P#071 `home-following`
* Campus → P#072 `home-campus`
* Economics → P#104 `home-dept`
* [Ellipsis] → P#078 `post-menu`
* Who’s going to the Economics Week quiz on Saturday? → P#113 `post-detail`
* [Heart] 48 → P#076 `home-reactions`
* [MessageCircle] 12 → P#115 `comments-sheet`
* [Repeat2] 31 → P#079 `share-sheet`
* [Send] → P#079 `share-sheet`
* [VenetianMask] [VenetianMask] Anonymous 🔥 Hot Economics · 9… → P#130 `pulse-detail`
* Law → P#104 `home-dept`
* Thank you to everyone who came for the debate rehearsal! → P#113 `post-detail`
* [Heart] 97 → P#076 `home-reactions`
* [MessageCircle] 9 → P#115 `comments-sheet`
* Tab bar: Home · Explore · Create · Chats · Campus

**Agent's note.** Already in the app and kept as it is: the anonymous card keeps its indigo face, its 'ANONYMOUS' label and the 'Hidden from students · disappears in 5 days' line under the reactions. What Chapter 04 adds is the spacing rule — never two anonymous posts back to back, never one inside Connections — so the For You feed in these shots is the real merge of named and anonymous posts, not a separate tab.

---
### P#071 · A#037 · `home-following` · Home · Connections
**NEW** · agent says built

**Purpose.** Chronological posts from your connections. No algorithm, no anonymous posts. Lightweight and calm.

**Design notes (interactions).**
* Swipe horizontally or tap tab to switch between For You / Connections / Campus.

**Way in.** Tap from P#069 `home-foryou` (Connections), P#070 `home-foryou-anon` (Connections), P#072 `home-campus` (Connections), P#073 `home-loading` (Connections), P#074 `home-refresh` (Connections), P#075 `home-newposts` (Connections) +31 more.

**Controls and where they go.**
* (avatar / icon) → P#450 `profile-me`
* [Search] → P#222 `search-recent`
* [Bell] → P#486 `notifs`
* For You → P#069 `home-foryou`
* Campus → P#072 `home-campus`
* Your moment → P#198 `moments-mine`
* [Plus] → P#194 `create-menu`
* Registry → P#205 `notice-story`
* Amina → P#195 `moments-viewer`
* Hauwa → P#195 `moments-viewer`
* Sani → P#195 `moments-viewer`
* Zainab → P#195 `moments-viewer`
* Nursing Science → P#104 `home-dept`
* [Ellipsis] → P#078 `post-menu`
* Clinical posting week 2. Tired but grateful. 🏥 → P#113 `post-detail`
* (avatar / icon) → P#113 `post-detail`
* [Heart] 312 → P#076 `home-reactions`
* [MessageCircle] 19 → P#115 `comments-sheet`
* [Repeat2] 31 → P#079 `share-sheet`
* [Send] → P#079 `share-sheet`
* Economics → P#104 `home-dept`
* Who’s going to the Economics Week quiz on Saturday? → P#113 `post-detail`
* [Heart] 48 → P#076 `home-reactions`
* [MessageCircle] 12 → P#115 `comments-sheet`
* Computer Science → P#104 `home-dept`
* [Ellipsis] → P#097 `post-own-menu`
* Shipping my first mobile app this weekend 💻 → P#113 `post-detail`
* [Heart] 64 → P#076 `home-reactions`
* [MessageCircle] 7 → P#115 `comments-sheet`
* Tab bar: Home · Explore · Create · Chats · Campus

**Agent's note.** Built to design p.71: the Connections tab is now its own feed filtered to the people this student connected, with the tabs still in place. A connection is stored on this phone (gsu:feed-setup, Chapter 03) and the post rows carry no author id, so the filter joins on the author's name from approvedUsers — the same name the card prints. Consequence, stated plainly: two students with the same name are one filter key until there is a connections table. Open: no connections table, so this is a device-local list, not a two-sided follow.

---
### P#072 · A#038 · `home-campus` · Home · Campus tab
**EXTEND**

**Purpose.** Official and class content in one calm stream: verified notices, class group updates, deadlines. Utility dressed as content.

**Design notes (interactions).**
* Notice card → Notice detail.
* Class update → Class group chat.
* Gold ring = verified office.

**Way in.** Tap from P#069 `home-foryou` (Campus), P#070 `home-foryou-anon` (Campus), P#071 `home-following` (Campus), P#073 `home-loading` (Campus), P#074 `home-refresh` (Campus), P#075 `home-newposts` (Campus) +31 more.

**Controls and where they go.**
* (avatar / icon) → P#450 `profile-me`
* [Search] → P#222 `search-recent`
* [Bell] → P#486 `notifs`
* For You → P#069 `home-foryou`
* Connections → P#071 `home-following`
* First semester examination timetable 2025/2026 is now avail… → P#355 `notice-detail`
* Tab bar: Home · Explore · Create · Chats · Campus

**Agent's note.** The Campus tab exists and renders the stream, and when there is nothing in it it says so — 'Nothing from your offices or classes yet' with a door to the notice board — instead of an empty white page. Open: the design scopes this tab to the student's department and offices; ours is not scoped yet, so a quiet campus looks the same as a campus with nothing for this student. Department scoping is row 104 and it is not built.

---
### P#073 · A#039 · `home-loading` · Home · Loading skeleton
**KEEP** · state: Loading

**Purpose.** Skeleton shimmer in the exact shape of content. No spinners; first paint under 1 s from cache.

**Way in.** **STATE** — First paint of any Home tab before data arrives. Skeletons, no spinner.

**Controls and where they go.**
* (avatar / icon) → P#450 `profile-me`
* [Search] → P#222 `search-recent`
* [Bell] → P#486 `notifs`
* For You → P#069 `home-foryou`
* Connections → P#071 `home-following`
* Campus → P#072 `home-campus`
* Tab bar: Home · Explore · Create · Chats · Campus

**Agent's note.** Already in the app: the skeleton card with its grey bars; the capture is the pure loading state — the events read is empty, so no Today card sits beside the skeleton, as the design shows and 'See my posts' underneath, held until the first page lands. Kept because the design asks for the same shape and the app's shimmer already costs nothing new.

---
### P#074 · A#040 · `home-refresh` · Home · Pull to refresh
**REBUILD** · agent says built · state: Gesture

**Purpose.** Pull-down reveals the GSU mark that spins while loading, then a light haptic on release.

**Design notes (interactions).**
* Pull > 80 pt triggers refresh. Haptic: light tick at threshold.

**Way in.** **GESTURE** — Pull down on any Home tab. Not a route.

**Controls and where they go.**
* (avatar / icon) → P#450 `profile-me`
* [Search] → P#222 `search-recent`
* [Bell] → P#486 `notifs`
* For You → P#069 `home-foryou`
* Connections → P#071 `home-following`
* Campus → P#072 `home-campus`
* Your moment → P#198 `moments-mine`
* [Plus] → P#194 `create-menu`
* Registry → P#205 `notice-story`
* Amina → P#195 `moments-viewer`
* Hauwa → P#195 `moments-viewer`
* Sani → P#195 `moments-viewer`
* Zainab → P#195 `moments-viewer`
* Mass Communication → P#104 `home-dept`
* [Ellipsis] → P#078 `post-menu`
* Convocation rehearsal was chaotic but I’m so proud of this … → P#113 `post-detail`
* (avatar / icon) → P#113 `post-detail`
* [Heart] 1.2k → P#076 `home-reactions`
* [MessageCircle] 84 → P#115 `comments-sheet`
* [Repeat2] 31 → P#079 `share-sheet`
* [Send] → P#079 `share-sheet`
* Tab bar: Home · Explore · Create · Chats · Campus

**Agent's note.** Built to design p.74: the pull row is mounted inside the feed under the tab row, in the flow, so it pushes the moments and the feed down and covers neither. A small green GSU mark sits beside one line of copy that follows the state — 'Pull to update' below the threshold, 'Release to update' at it, 'Updating the gist…' while the reads are out — with the mark turning during the read. No glass pill, no chevron. Difference, stated: the frame is the armed moment of a real mid-gesture pull (the driver holds the touch), and the design's own frame catches the refreshing moment; both states exist and the words match the design at the state they show. Shot at 375 and 320, light and dark.

---
### P#075 · A#041 · `home-newposts` · Home · New posts pill
**NEW** · nothing in the app yet · state: Live

**Purpose.** A floating pill appears when fresh content arrives so the feed never jumps under the thumb.

**Design notes (interactions).**
* Tap pill → scrolls to top and refreshes with a spring.

**Way in.** **STATE** — Floating pill when new posts arrive while scrolled down. Tap = scroll to top + toast 'Back to the top' (wiring rule).

**Controls and where they go.**
* (avatar / icon) → P#450 `profile-me`
* [Search] → P#222 `search-recent`
* [Bell] → P#486 `notifs`
* For You → P#069 `home-foryou`
* Connections → P#071 `home-following`
* Campus → P#072 `home-campus`
* Your moment → P#198 `moments-mine`
* [Plus] → P#194 `create-menu`
* Registry → P#205 `notice-story`
* Amina → P#195 `moments-viewer`
* Hauwa → P#195 `moments-viewer`
* Sani → P#195 `moments-viewer`
* Zainab → P#195 `moments-viewer`
* [CalendarClock] Today · Thu 18 Dec [Flame] 14 CSC 301 · Ope… → P#333 `campus-today`
* Mass Communication → P#104 `home-dept`
* [Ellipsis] → P#078 `post-menu`
* Convocation rehearsal was chaotic but I’m so proud of this … → P#113 `post-detail`
* (avatar / icon) → P#113 `post-detail`
* [Heart] 1.2k → P#076 `home-reactions`
* [MessageCircle] 84 → P#115 `comments-sheet`
* [Repeat2] 31 → P#079 `share-sheet`
* [Send] → P#079 `share-sheet`
* [VenetianMask] [VenetianMask] Anonymous 🔥 Hot Law · 12m [El… → P#130 `pulse-detail`
* [ArrowUp] 12 new → toast "Back to the top"
* Tab bar: Home · Explore · Create · Chats · Campus

---
### P#076 · A#042 · `home-reactions` · Reaction picker (long-press)
**EXTEND** · state: Gesture

**Purpose.** Long-press the heart for five campus reactions. Haptic tick as the finger slides across; selected emoji scales 1.4×.

**Design notes (interactions).**
* Slide and release to react. Slide off to cancel.
* Counts update optimistically.

**Way in.** Tap from P#069 `home-foryou` ([Heart] 1.2k), P#070 `home-foryou-anon` ([Heart] 48), P#070 `home-foryou-anon` ([Heart] 97), P#071 `home-following` ([Heart] 312), P#071 `home-following` ([Heart] 48), P#071 `home-following` ([Heart] 64) +28 more.

**Controls and where they go.**
* (avatar / icon) → P#450 `profile-me`
* [Search] → P#222 `search-recent`
* [Bell] → P#486 `notifs`
* For You → P#069 `home-foryou`
* Connections → P#071 `home-following`
* Campus → P#072 `home-campus`
* Your moment → P#198 `moments-mine`
* [Plus] → P#194 `create-menu`
* Registry → P#205 `notice-story`
* Amina → P#195 `moments-viewer`
* Hauwa → P#195 `moments-viewer`
* Sani → P#195 `moments-viewer`
* Zainab → P#195 `moments-viewer`
* [CalendarClock] Today · Thu 18 Dec [Flame] 14 CSC 301 · Ope… → P#333 `campus-today`
* Mass Communication → P#104 `home-dept`
* [Ellipsis] → P#078 `post-menu`
* Convocation rehearsal was chaotic but I’m so proud of this … → P#113 `post-detail`
* (avatar / icon) → P#113 `post-detail`
* [MessageCircle] 84 → P#115 `comments-sheet`
* [Repeat2] 31 → P#079 `share-sheet`
* [Send] → P#079 `share-sheet`
* [VenetianMask] [VenetianMask] Anonymous 🔥 Hot Law · 12m [El… → P#130 `pulse-detail`
* [House] Home → P#069 `home-foryou`
* 🔥 → P#069 `home-foryou`
* 😂 → P#069 `home-foryou`
* 😭 → P#069 `home-foryou`
* 💀 → P#069 `home-foryou`
* 👏 → P#069 `home-foryou`
* Tab bar: Home · Explore · Create · Chats · Campus

**Agent's note.** Shot to design p.76 at both widths and both themes: reactions are real rows — tapping one writes a reaction and the count moves. The named card carries six ( ❤️ 😂 😮 🙏 🔥), the anonymous card the design's own three (🔥 😂 💀), and the strip sits under the card as the design places it. Difference, stated plainly: the design puts five reactions behind a long-press picker that slides under the thumb; the app shows its reactions inline on the card and has no long-press picker, so the gesture the row is drawn for does not exist. Open: no picker, and the reaction sets differ (six named, three anonymous).

---
### P#077 · A#043 · `home-like-burst` · Double-tap like burst
**EXTEND** · agent says built · state: Gesture

**Purpose.** Double-tap a photo for a heart burst with particles and a medium haptic.

**Way in.** **GESTURE** — Double-tap a photo anywhere (feed, post-detail, photo-fullscreen). Not a route.

**Controls and where they go.**
* (avatar / icon) → P#450 `profile-me`
* [Search] → P#222 `search-recent`
* [Bell] → P#486 `notifs`
* For You → P#069 `home-foryou`
* Connections → P#071 `home-following`
* Campus → P#072 `home-campus`
* Mass Communication → P#104 `home-dept`
* [Ellipsis] → P#078 `post-menu`
* Convocation rehearsal was chaotic but I’m so proud of this … → P#113 `post-detail`
* (avatar / icon) → P#113 `post-detail`
* [Heart] 1.2k → P#076 `home-reactions`
* [MessageCircle] 84 → P#115 `comments-sheet`
* [Repeat2] 31 → P#079 `share-sheet`
* [Send] → P#079 `share-sheet`
* Tab bar: Home · Explore · Create · Chats · Campus

**Agent's note.** Built to design p.77 and now shot mid-flight: the heart lands and seven particles — three like-pink, two brand-green, two gold — fly out on a ring, at 375 and 320, light and dark. The gesture bug is fixed at its cause: the photo carried an onClick that opened the viewer, so the first tap navigated away and the second never reached the double-tap hook. A lone tap now waits out the 320 ms window and opens the viewer only if no second tap arrives, so one tap opens the photo and two taps like it, on both photo surfaces. The particles are Web Animations, so the stylesheet budget does not move, and prefers- reduced-motion still drops them. Difference, stated: these four frames are shot with motio…

---
### P#078 · A#044 · `post-menu` · Post menu (⋯)
**EXTEND** · state: Action sheet

**Purpose.** Native action sheet. Destructive actions in red; Report is always one tap away.

**Design notes (interactions).**
* Report → Report reasons.
* Mute / Not interested trains the feed.
* Own post shows Edit / Delete instead.

**Way in.** Tap from P#069 `home-foryou` ([Ellipsis]), P#070 `home-foryou-anon` ([Ellipsis]), P#071 `home-following` ([Ellipsis]), P#074 `home-refresh` ([Ellipsis]), P#075 `home-newposts` ([Ellipsis]), P#076 `home-reactions` ([Ellipsis]) +17 more.

**Controls and where they go.**
* (avatar / icon) → P#450 `profile-me`
* [Search] → P#222 `search-recent`
* [Bell] → P#486 `notifs`
* For You → P#069 `home-foryou`
* Connections → P#071 `home-following`
* Campus → P#072 `home-campus`
* Your moment → P#198 `moments-mine`
* [Plus] → P#194 `create-menu`
* Registry → P#205 `notice-story`
* Amina → P#195 `moments-viewer`
* Hauwa → P#195 `moments-viewer`
* Sani → P#195 `moments-viewer`
* Zainab → P#195 `moments-viewer`
* [CalendarClock] Today · Thu 18 Dec [Flame] 14 CSC 301 · Ope… → P#333 `campus-today`
* Mass Communication → P#104 `home-dept`
* Convocation rehearsal was chaotic but I’m so proud of this … → P#113 `post-detail`
* (avatar / icon) → P#113 `post-detail`
* [Heart] 1.2k → P#076 `home-reactions`
* [MessageCircle] 84 → P#115 `comments-sheet`
* [Repeat2] 31 → P#079 `share-sheet`
* [Send] → P#079 `share-sheet`
* [VenetianMask] [VenetianMask] Anonymous 🔥 Hot Law · 12m [El… → P#130 `pulse-detail`
* Save post [Bookmark] → toast "Saved to your collection"
* Copy link [Link] → toast "Link copied"
* Not interested [EyeOff] → P#102 `post-hidden`
* Mute Amina [BellOff] → P#102 `post-hidden`
* Report… [Flag] → P#080 `report-reasons`
* Block Amina [Ban] → P#083 `block-confirm`
* Back / close → previous screen (2 controls)
* Tab bar: Home · Explore · Create · Chats · Campus
* **REQUIRED (not drawn)** control containing “Report” → P#080 `report-reasons`

**Agent's note.** Shot to design p.78 at both widths and both themes, with Mute in it: Open full post, Share post, Copy link, Mute this person, Not interested, Report post. Mute writes a device-level mute (lib/postMute) that takes that person's posts out of the discovery feed and flips the row to Unmute on the next open — that second half only became true when row 82 was built: the feed's memo read the mute store without depending on it, so a mute updated the menu and the toast and left the posts on screen. Difference kept: the row says 'Mute this person' rather than the design's 'Mute <name>' when the sheet is opened from a Whisper, whose author is not named; on a named post it prints the name. Row 83's Blo…

---
### P#079 · A#045 · `share-sheet` · Share sheet
**EXTEND** · state: Sheet

**Purpose.** Send inside GSU Connect first (recent chats), then WhatsApp / Status / copy link. Optimised for Nigerian share habits.

**Design notes (interactions).**
* Tap a person to send as a chat card.
* WhatsApp Status shares a branded image card.

**Way in.** Tap from P#069 `home-foryou` ([Repeat2] 31), P#069 `home-foryou` ([Send]), P#070 `home-foryou-anon` ([Repeat2] 31), P#070 `home-foryou-anon` ([Send]), P#071 `home-following` ([Repeat2] 31), P#071 `home-following` ([Send]) +66 more.

**Controls and where they go.**
* (avatar / icon) → P#450 `profile-me`
* [Search] → P#222 `search-recent`
* [Bell] → P#486 `notifs`
* For You → P#069 `home-foryou`
* Connections → P#071 `home-following`
* Campus → P#072 `home-campus`
* Your moment → P#198 `moments-mine`
* [Plus] → P#194 `create-menu`
* Registry → P#205 `notice-story`
* Amina → P#195 `moments-viewer`
* Hauwa → P#195 `moments-viewer`
* Sani → P#195 `moments-viewer`
* Zainab → P#195 `moments-viewer`
* [CalendarClock] Today · Thu 18 Dec [Flame] 14 CSC 301 · Ope… → P#333 `campus-today`
* Mass Communication → P#104 `home-dept`
* [Ellipsis] → P#078 `post-menu`
* Convocation rehearsal was chaotic but I’m so proud of this … → P#113 `post-detail`
* (avatar / icon) → P#113 `post-detail`
* [Heart] 1.2k → P#076 `home-reactions`
* [MessageCircle] 84 → P#115 `comments-sheet`
* [VenetianMask] [VenetianMask] Anonymous 🔥 Hot Law · 12m [El… → P#130 `pulse-detail`
* Back / close → previous screen (2 controls)
* Tab bar: Home · Explore · Create · Chats · Campus

**Agent's note.** Shot to design p.79: 'Share' opens on the post's title line, the four recent classmates as real targets (2E, SF, IS, FA), then Copy link, Mark for resharing, Save on this device and More…. Difference, stated: the design draws WhatsApp and WhatsApp Status as their own branded rows; the app hands those to the phone's own sheet under 'More…' and does not draw a branded image card. Open: no WhatsApp Status card of the app's own.

---
### P#080 · A#046 · `report-reasons` · Report · choose reason
**EXTEND**

**Purpose.** Short, human report flow. Reports go to peer moderators first, then admins. Reporter stays anonymous.

**Design notes (interactions).**
* Select a reason → Details & submit.
* Self-harm shows support resources immediately.

**Way in.** Tap from P#078 `post-menu` (Report… [Flag]), P#106 `dept-menu` ([Flag] Report a problem), P#118 `comment-menu-other` ([Flag] Report [ChevronR…), P#133 `gist-menu-other` ([Flag] Report [ChevronR…), P#144 `anon-comment-menu` ([Flag] Report [ChevronR…), P#159 `sticker-pack-detail` ([Ellipsis]) +11 more.

**Controls and where they go.**
* (avatar / icon) → P#450 `profile-me`
* [Search] → P#222 `search-recent`
* [Bell] → P#486 `notifs`
* For You → P#069 `home-foryou`
* Connections → P#071 `home-following`
* Campus → P#072 `home-campus`
* Your moment → P#198 `moments-mine`
* [Plus] → P#194 `create-menu`
* Registry → P#205 `notice-story`
* Amina → P#195 `moments-viewer`
* Hauwa → P#195 `moments-viewer`
* Sani → P#195 `moments-viewer`
* Zainab → P#195 `moments-viewer`
* [CalendarClock] Today · Thu 18 Dec [Flame] 14 CSC 301 · Ope… → P#333 `campus-today`
* Mass Communication → P#104 `home-dept`
* [Ellipsis] → P#078 `post-menu`
* Convocation rehearsal was chaotic but I’m so proud of this … → P#113 `post-detail`
* (avatar / icon) → P#113 `post-detail`
* [Heart] 1.2k → P#076 `home-reactions`
* [MessageCircle] 84 → P#115 `comments-sheet`
* [Repeat2] 31 → P#079 `share-sheet`
* [Send] → P#079 `share-sheet`
* [VenetianMask] [VenetianMask] Anonymous 🔥 Hot Law · 12m [El… → P#130 `pulse-detail`
* Harassment or bullying [ChevronRight] → P#112 `report-details`
* Hate or discrimination [ChevronRight] → P#112 `report-details`
* Nudity or sexual content [ChevronRight] → P#112 `report-details`
* Misinformation [ChevronRight] → P#112 `report-details`
* Self-harm or suicide [ChevronRight] → P#112 `report-details`
* Spam or scam [ChevronRight] → P#112 `report-details`
* Something else [ChevronRight] → P#112 `report-details`
* Back / close → previous screen (2 controls)
* Tab bar: Home · Explore · Create · Chats · Campus
* **REQUIRED (not drawn)** control containing “Self-harm” → P#081 `report-selfharm`
* **REQUIRED (not drawn)** control containing “Suicide” → P#081 `report-selfharm`

**Agent's note.** Shot to design p.80: the private report sheet — 'Reports are private. Admins review them and may contact you.' over the six reasons (Harassment or bullying, Hate or discrimination, Impersonation, Spam or scam, Misinformation about notices, Something else) with a chevron per row, and the follow- up step that names the chosen reason and asks for confirmation before Send report. Difference, stated: the design routes reports to peer moderators first; the app sends them to the moderation queue the schema actually has. Difference kept: no peer-moderator routing — reports land in the moderation queue the schema has, and the sheet's own subtitle says so ('Admins review them and may contact you'), w…

---
### P#081 · A#347 · `report-selfharm` · Report · self-harm opens help straight away
**NEW** · agent says built · state: Sheet

**Purpose.** Choosing Self-harm or suicide doesn’t continue to ‘Anything else?’. It opens Get help now first, with numbers and a person to talk to, and only then offers to finish the report.

**Design notes (interactions).**
* Get help now → Get help (222).
* Call counselling → phone call.
* Continue with report → Report · add details (57).

**Way in.** **INTENDED** — The wiring table already names it: on report-reasons the control 'Self-harm' goes here. The drawing shows that control without the tap. Build the tap.

**Controls and where they go.**
* [LifeBuoy] Get help now → P#524 `get-help`
* [Phone] Call campus counselling → toast "Calling campus counselling…"
* Continue with the report → P#112 `report-details`
* Back / close → previous screen (1 control)

**Cross-references resolved.** “(222)” = P#524 `get-help`; “(57)” = P#112 `report-details`

**Agent's note.** Built to design p.81 at both widths and both themes: choosing Self-harm or suicide in the report sheet does not go on to the details step. The sheet drops its chrome and puts the card first — the hand-and-heart mark in its red disc, 'You're not alone', the sentence about someone who may hurt themselves, the green 'Get help now' with the lifebuoy inside it, the grey 'Call campus counselling' with the handset, and 'Continue with the report' left behind as plain green text. Two things this capture fixed rather than recorded. The sheet used to retitle itself 'Get help now' with a subtitle, 'Talk to someone first. The report can wait.', which the design does not draw at all: the frame's heading …

---
### P#082 · A#047 · `report-done` · Report submitted
**NEW** · agent says built · state: Success

**Purpose.** Closes the loop: what happens next, with quick Mute/Block follow-ups.

**Way in.** Tap from P#112 `report-details` (Send report), P#488 `notif-rows-more` ([ShieldCheck] Your repo…), P#518 `my-reports` (Post by @sani Action ta…), P#518 `my-reports` (Comment on Clash No act…), P#518 `my-reports` (Chat with @unknown Revi…).

**Controls and where they go.**
* (avatar / icon) → P#450 `profile-me`
* [Search] → P#222 `search-recent`
* [Bell] → P#486 `notifs`
* For You → P#069 `home-foryou`
* Connections → P#071 `home-following`
* Campus → P#072 `home-campus`
* Your moment → P#198 `moments-mine`
* [Plus] → P#194 `create-menu`
* Registry → P#205 `notice-story`
* Amina → P#195 `moments-viewer`
* Hauwa → P#195 `moments-viewer`
* Sani → P#195 `moments-viewer`
* Zainab → P#195 `moments-viewer`
* [CalendarClock] Today · Thu 18 Dec [Flame] 14 CSC 301 · Ope… → P#333 `campus-today`
* Mass Communication → P#104 `home-dept`
* [Ellipsis] → P#078 `post-menu`
* Convocation rehearsal was chaotic but I’m so proud of this … → P#113 `post-detail`
* (avatar / icon) → P#113 `post-detail`
* [Heart] 1.2k → P#076 `home-reactions`
* [MessageCircle] 84 → P#115 `comments-sheet`
* [Repeat2] 31 → P#079 `share-sheet`
* [Send] → P#079 `share-sheet`
* [VenetianMask] [VenetianMask] Anonymous 🔥 Hot Law · 12m [El… → P#130 `pulse-detail`
* [BellOff] Mute Amina → P#069 `home-foryou`
* [Ban] Block Amina → P#083 `block-confirm`
* Done → P#069 `home-foryou`
* Back / close → previous screen (1 control)

**Agent's note.** Built to design p.82 at both widths and both themes, and it replaces the app's own 'Report sent. A moderator will look at it.' toast rather than stacking on it: the sheet opens only once report_confession resolves, and the reported post's menu row behind it becomes a disabled 'Reported'. Drawn as the frame has it — no grabber and no title bar (the design sets grabber={false}, so this sheet is bare where p.81's help card is chromeless), a 72 px soft-green shield with a 38 px mark, the 24 px heading on one line, one sentence, then the design's own button metrics: 52 px tall, 17 px labels, 20 px icons at a 2.4 stroke, Mute grey with a black label, Block grey with a red one, Done filled green. …

---
### P#083 · A#048 · `block-confirm` · Block confirmation
**NEW** · agent says built · state: Alert

**Purpose.** Clear consequences in one sentence. Reversible from Settings.

**Way in.** Tap from P#078 `post-menu` (Block Amina [Ban]), P#082 `report-done` ([Ban] Block Amina), P#118 `comment-menu-other` ([Ban] Block Sani), P#277 `request-open` (Block), P#278 `chat-info` ([Ban] Block Amina), P#456 `person-menu` ([Ban] Block Amina) +1 more.

**Controls and where they go.**
* (avatar / icon) → P#450 `profile-me`
* [Search] → P#222 `search-recent`
* [Bell] → P#486 `notifs`
* For You → P#069 `home-foryou`
* Connections → P#071 `home-following`
* Campus → P#072 `home-campus`
* Your moment → P#198 `moments-mine`
* [Plus] → P#194 `create-menu`
* Registry → P#205 `notice-story`
* Amina → P#195 `moments-viewer`
* Hauwa → P#195 `moments-viewer`
* Sani → P#195 `moments-viewer`
* Zainab → P#195 `moments-viewer`
* [CalendarClock] Today · Thu 18 Dec [Flame] 14 CSC 301 · Ope… → P#333 `campus-today`
* Mass Communication → P#104 `home-dept`
* [Ellipsis] → P#078 `post-menu`
* Convocation rehearsal was chaotic but I’m so proud of this … → P#113 `post-detail`
* (avatar / icon) → P#113 `post-detail`
* [Heart] 1.2k → P#076 `home-reactions`
* [MessageCircle] 84 → P#115 `comments-sheet`
* [Repeat2] 31 → P#079 `share-sheet`
* [Send] → P#079 `share-sheet`
* [VenetianMask] [VenetianMask] Anonymous 🔥 Hot Law · 12m [El… → P#130 `pulse-detail`
* [House] Home → P#069 `home-foryou`
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus

**Agent's note.** Built to design p.83 at both widths and both themes, reached the way the design reaches it: Block in the menu on someone else's post (p.78) opens a card over the feed instead of going on to a reason. The card is the design's own shape — 290 px, centred, one sentence of consequences, then Cancel and a red Block divided by a hairline — drawn with the app's existing alert skin, the pair of classes the sign- out confirm already uses, so no stylesheet changed. What this row actually needed was a migration, because the app could not build Block at all: PUBLIC_CONFESSION_COLUMNS has never selected author_id, deliberately, so every named post on screen was a name with no account behind it and there…

---
### P#084 · A#049 · `home-offline` · Home · Offline
**NEW** · nothing in the app yet · state: Offline

**Purpose.** Cached feed stays readable. A quiet banner explains what will sync. Likes and posts queue and send automatically.

**Design notes (interactions).**
* Queued actions show a clock glyph, then a tick on sync.

**Way in.** **STATE** — No network. Cached feed stays readable; banner; queued likes and posts.

**Controls and where they go.**
* (avatar / icon) → P#450 `profile-me`
* [Search] → P#222 `search-recent`
* [Bell] → P#486 `notifs`
* For You → P#069 `home-foryou`
* Connections → P#071 `home-following`
* Campus → P#072 `home-campus`
* Nursing Science → P#104 `home-dept`
* [Ellipsis] → P#078 `post-menu`
* Clinical posting week 2. Tired but grateful. 🏥 → P#113 `post-detail`
* (avatar / icon) → P#113 `post-detail`
* [Heart] 312 → P#076 `home-reactions`
* [MessageCircle] 19 → P#115 `comments-sheet`
* [Repeat2] 31 → P#079 `share-sheet`
* [Send] → P#079 `share-sheet`
* Tab bar: Home · Explore · Create · Chats · Campus

---
### P#085 · A#050 · `home-poll` · Feed · Poll post (This or That)
**EXTEND** · nothing in the app yet

**Purpose.** One-tap vote with live animated bars. Results appear after voting.

**Design notes (interactions).**
* Tap an option → bar fills and percentage counts up. Haptic: light.

**Way in.** Tap from P#090 `poll-before`, P#182 `quick-poll` (Post).

**Controls and where they go.**
* (avatar / icon) → P#450 `profile-me`
* [Search] → P#222 `search-recent`
* [Bell] → P#486 `notifs`
* For You → P#069 `home-foryou`
* Connections → P#071 `home-following`
* Campus → P#072 `home-campus`
* Economics → P#104 `home-dept`
* [Ellipsis] → P#078 `post-menu`
* Be honest: which is the real GSU breakfast? 👇 → P#113 `post-detail`
* [Heart] 402 → P#076 `home-reactions`
* [MessageCircle] 91 → P#115 `comments-sheet`
* [Repeat2] 31 → P#079 `share-sheet`
* [Send] → P#079 `share-sheet`
* Law → P#104 `home-dept`
* Quick one: where is the best place to print on campus? → P#113 `post-detail`
* [Heart] 62 → P#076 `home-reactions`
* [MessageCircle] 40 → P#115 `comments-sheet`
* Tab bar: Home · Explore · Create · Chats · Campus

**Agent's note.** The poll card is real and it is one component with two states, both shot in this batch: before a vote it draws the three option wells inert with 'Results show after you vote' under them (row 90), and once the vote is cast the chosen well fills at its percentage with a tick and the line ends '· You voted' (row 91). Difference, stated: the design's p.85 frame shows percentages while the poll is still open to the viewer; the app refuses to print a percentage until the viewer has voted, so that frame is reachable here only after voting.

---
### P#086 · A#333 · `post-multi` · Feed · post with several photos
**NEW** · nothing in the app yet

**Purpose.** Up to 10 photos swipe sideways with a count chip and dots. Tapping a photo opens the full-screen viewer at that photo.

**Design notes (interactions).**
* Swipe → next photo; dots + ‘2/3’ chip update.
* Tap a photo → Photo full screen (59).
* Heart, comment, reshare, save sit under the photos like any post.

**Way in.** **VARIANT** — Feed card with several photos. Tapping a photo -> photo-fullscreen at that index.

**Controls and where they go.**
* (avatar / icon) → P#450 `profile-me`
* [Search] → P#222 `search-recent`
* [Bell] → P#486 `notifs`
* For You → P#069 `home-foryou`
* Connections → P#071 `home-following`
* Campus → P#072 `home-campus`
* (avatar / icon) → P#462 `profile-other`
* 1/3 → P#114 `photo-fullscreen`
* [Heart] 1.2k → P#076 `home-reactions`
* [MessageCircle] 84 → P#115 `comments-sheet`
* [Repeat2] 31 → P#092 `reshare-sheet`
* [Bookmark] → toast "Saved to your collection"
* Tab bar: Home · Explore · Create · Chats · Campus

**Cross-references resolved.** “(59)” = P#114 `photo-fullscreen`

---
### P#087 · A#334 · `post-video` · Feed · video post (poster first)
**NEW** · nothing in the app yet

**Purpose.** By default a video shows as a poster frame with a play button: it saves data on campus Wi-Fi and honours Reduce Motion. Autoplay is an opt-in choice in Settings › Data and storage and is never used when Reduce Motion is on.

**Design notes (interactions).**
* Tap the poster → plays in place with sound off; tap again for sound.
* Expand icon → full-screen player with scrubber.
* Hold → pause. Progress bar shows position while playing.
* Autoplay (opt-in, Wi-Fi only) → plays muted when more than half is on screen, never with Reduce Motion.

**Way in.** **VARIANT** — Feed video card. Tap = play; tap card body -> post-detail.

**Controls and where they go.**
* (avatar / icon) → P#450 `profile-me`
* [Search] → P#222 `search-recent`
* [Bell] → P#486 `notifs`
* For You → P#069 `home-foryou`
* Connections → P#071 `home-following`
* Campus → P#072 `home-campus`
* (avatar / icon) → P#462 `profile-other`
* [Heart] 842 → P#076 `home-reactions`
* [MessageCircle] 61 → P#115 `comments-sheet`
* [Repeat2] 12 → P#092 `reshare-sheet`
* [Bookmark] → toast "Saved to your collection"
* Tab bar: Home · Explore · Create · Chats · Campus

---
### P#088 · A#335 · `post-voice-text` · Feed · voice post and coloured text post
**NEW** · nothing in the app yet

**Purpose.** Posts made in Create show their own look: a waveform player for voice, a big-type colour card for text. No photo box is wasted.

**Design notes (interactions).**
* Play → plays in place, speed 1× / 1.5× / 2×.
* Colour card → Post detail.
* Voice masked → tag ‘Voice masked’ shows on anonymous voice posts only.

**Way in.** **VARIANT** — Voice and coloured-text card looks in the feed.

**Controls and where they go.**
* (avatar / icon) → P#450 `profile-me`
* [Search] → P#222 `search-recent`
* [Bell] → P#486 `notifs`
* For You → P#069 `home-foryou`
* Connections → P#071 `home-following`
* Campus → P#072 `home-campus`
* (avatar / icon) → P#462 `profile-other`
* [Heart] 64 → P#076 `home-reactions`
* [MessageCircle] 9 → P#115 `comments-sheet`
* [Repeat2] 2 → P#092 `reshare-sheet`
* [Bookmark] → toast "Saved to your collection"
* Tab bar: Home · Explore · Create · Chats · Campus

**Scenarios (VARIANT-SET).** Two looks. (1) Voice post (waveform) · (2) Coloured text post

---
### P#089 · A#336 · `post-cards` · Feed · event, notice, deal, item, file and shared post cards
**KEEP** · nothing in the app yet

**Purpose.** Everything that isn’t a plain post is still one card family: rounded, one icon tile, one action. Official notices carry the gold ring; deals always say Sponsored.

**Design notes (interactions).**
* Event → Event detail (179). Notice → Notice detail (139).
* Deal → Deal page (269). Item for sale → Listing (163).
* File → Material detail (145). Shared post → the original post.

**Way in.** **VARIANT** — Event/notice/deal/item/file/shared card family. Each card's one button is already wired (Going->event-detail, Read->notice-detail, Get->deal-detail, View->market-listing, Open->book-detail).

**Controls and where they go.**
* (avatar / icon) → P#450 `profile-me`
* [Search] → P#222 `search-recent`
* [Bell] → P#486 `notifs`
* For You → P#069 `home-foryou`
* Connections → P#071 `home-following`
* Campus → P#072 `home-campus`
* [CalendarDays] Faculty Week Night Sat 7:00 PM · Main Audito… → P#435 `event-detail`
* Going → P#435 `event-detail`
* [Megaphone] Hostel allocation closes Friday Official · Regi… → P#355 `notice-detail`
* Read → P#355 `notice-detail`
* [Tag] Jollof Thursday · 15% off Sponsored · Mama Put Kitche… → P#626 `deal-detail`
* Get → P#626 `deal-detail`
* [ShoppingBag] iPhone XR 64GB · ₦185,000 Market · Hostel A ·… → P#401 `market-listing`
* View → P#401 `market-listing`
* [FileText] CSC 301 · Week 5 slides.pdf Study Library · 2.4 … → P#365 `book-detail`
* Open → P#365 `book-detail`
* Tab bar: Home · Explore · Create · Chats · Campus

**Scenarios (VARIANT-SET).** Six card types in one frame. Build one FeedCard component with six kinds. (1) Event card (Going) · (2) Notice card (Read) · (3) Deal card (Get) · (4) Item card (View) · (5) File card (Open) · (6) Shared-post card

**Cross-references resolved.** “(179)” = P#435 `event-detail`; “(139)” = P#355 `notice-detail`; “(269)” = P#626 `deal-detail`; “(163)” = P#401 `market-listing`; “(145)” = P#365 `book-detail`

**Agent's note.** Already in the app and kept: the post card's frame — author row with role chip and department line, the body, then the reaction row under a hairline — is the design's frame. The three-dot menu on the right is the menu row 78 opens from the card surface.

---
### P#090 · A#337 · `poll-before` · Poll · before you vote
**EXTEND**

**Purpose.** Results stay hidden until you vote, so people don’t just follow the crowd. The poll shows time left and how many have voted.

**Design notes (interactions).**
* Tap an option → vote locks in, bars animate in (50).
* ‘See results’ → shows bars without voting (only after it ends).

**Way in.** **STATE** — Poll card before the person votes. Same card as home-poll.

**Controls and where they go.**
* (avatar / icon) → P#450 `profile-me`
* [Search] → P#222 `search-recent`
* [Bell] → P#486 `notifs`
* For You → P#069 `home-foryou`
* Connections → P#071 `home-following`
* Campus → P#072 `home-campus`
* (avatar / icon) → P#462 `profile-other`
* (avatar / icon) → P#085 `home-poll`
* [Heart] 48 → P#076 `home-reactions`
* [MessageCircle] 12 → P#115 `comments-sheet`
* [Repeat2] 3 → P#092 `reshare-sheet`
* [Bookmark] → toast "Saved to your collection"
* Tab bar: Home · Explore · Create · Chats · Campus

**Cross-references resolved.** “(50)” = P#085 `home-poll`

**Agent's note.** Shot to design p.90: the poll before a vote — the three option wells unfilled, the count line under them reading '3 votes · 2d left · Results show after you vote', and the action row beneath. The bars are inert until the vote is cast, exactly as the design draws it. Difference, stated: the design's own frame has five hundred votes and '41%' hidden in the wells; the app prints no percentage until the vote is cast, which is the same rule stated more strictly.

---
### P#091 · A#338 · `poll-final` · Poll · finished
**EXTEND** · state: Final

**Purpose.** When time is up the winner is marked, bars lock and the card says Final results. Voting buttons disappear.

**Design notes (interactions).**
* Winner row → highlighted in green.
* Comments stay open.

**Way in.** **STATE** — Poll card after the end time. Same card.

**Controls and where they go.**
* (avatar / icon) → P#450 `profile-me`
* [Search] → P#222 `search-recent`
* [Bell] → P#486 `notifs`
* For You → P#069 `home-foryou`
* Connections → P#071 `home-following`
* Campus → P#072 `home-campus`
* (avatar / icon) → P#462 `profile-other`
* [Heart] 96 → P#076 `home-reactions`
* [MessageCircle] 40 → P#115 `comments-sheet`
* [Repeat2] 5 → P#092 `reshare-sheet`
* [Bookmark] → toast "Saved to your collection"
* Tab bar: Home · Explore · Create · Chats · Campus

**Agent's note.** Shot to design p.91: the same poll with the vote cast in front of the camera — the chosen well filled at its percentage with a tick, the others greyed, and the count line now ending '· You voted'. Difference, stated: the design's finished state says 'Final results' when the poll closes; the app says 'You voted' while it is open and 'Final results' only once the close time has passed, so this frame is the open-and- voted state.

---
### P#092 · A#339 · `reshare-sheet` · Reshare · choose how
**EXTEND** · nothing in the app yet · agent says built · state: Sheet

**Purpose.** The two-arrows button no longer opens Share. It asks: reshare as is, add your own words, or send it somewhere else.

**Design notes (interactions).**
* Reshare → toast ‘Reshared to your profile’, count +1.
* Add your words → Reshare with a comment.
* Share to… → Share sheet (45).
* Already reshared → the first row becomes ‘Undo reshare’.

**Way in.** Tap from P#086 `post-multi` ([Repeat2] 31), P#087 `post-video` ([Repeat2] 12), P#088 `post-voice-text` ([Repeat2] 2), P#090 `poll-before` ([Repeat2] 3), P#091 `poll-final` ([Repeat2] 5), P#101 `post-states` ([Repeat2] 6) +1 more.

**Controls and where they go.**
* [Repeat2] Reshare Shows on your profile and to your connect… → toast "Reshared to your profile"
* [PenLine] Add your own words Quote this post [ChevronRight] → P#093 `reshare-quote`
* [Share] Share to… [ChevronRight] → P#079 `share-sheet`
* [Undo2] Undo reshare Only shows if you reshared this → toast "Reshare removed"
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus

**Cross-references resolved.** “(45)” = P#079 `share-sheet`

**Agent's note.** Built as the same PostShareSheet the feed's Share post opens — send to a chat, copy link, native share. Open: the design's reshare sheet adds 'Quote post' and 'Repost to my profile'; neither is there, which is row 93.

---
### P#093 · A#340 · `reshare-quote` · Reshare · add your words
**NEW** · nothing in the app yet

**Purpose.** A normal composer with the original post embedded below. The original’s author can’t be tagged out, and deleting the original shows ‘Post unavailable’ in your quote.

**Design notes (interactions).**
* Post → feed shows the reshared card (see Feed · cards).
* Cancel → discards.
* Audience picker works like any post.

**Way in.** Tap from P#092 `reshare-sheet` ([PenLine] Add your own …).

**Controls and where they go.**
* Post → P#069 `home-foryou`
* Back / close → previous screen (1 control)

---
### P#094 · A#341 · `post-reshared` · Feed · a reshared post
**NEW** · nothing in the app yet

**Purpose.** A reshared post shows who reshared it on top, then the original untouched. Tapping the top line opens the resharer’s profile.

**Design notes (interactions).**
* Top line → resharer’s profile.
* Original card → Post detail.
* Undo is in the post menu of your own reshare.

**Way in.** **VARIANT** — A reshared post in the feed. Top line -> profile-other of the resharer; body -> the original post-detail.

**Controls and where they go.**
* (avatar / icon) → P#450 `profile-me`
* [Search] → P#222 `search-recent`
* [Bell] → P#486 `notifs`
* For You → P#069 `home-foryou`
* Connections → P#071 `home-following`
* Campus → P#072 `home-campus`
* Ibrahim Musa reshared → P#462 `profile-other`
* Mass Communication → P#104 `home-dept`
* [Ellipsis] → P#078 `post-menu`
* Convocation rehearsal was chaotic but I’m so proud of this … → P#113 `post-detail`
* [Heart] 1.2k → P#076 `home-reactions`
* [MessageCircle] 84 → P#115 `comments-sheet`
* [Repeat2] 31 → P#079 `share-sheet`
* [Send] → P#079 `share-sheet`
* Tab bar: Home · Explore · Create · Chats · Campus

---
### P#095 · A#051 · `home-sponsored` · Feed · Sponsored deal
**FLAG** · switch `sponsored_posts` (dark at launch)

**Purpose.** Local partners promote inside the feed. Always labelled ‘Sponsored’, square-cornered like a card rather than a post, never uses a student’s avatar. Partners create these themselves in the Partner portal.

**Design notes (interactions).**
* Card → Deal detail.
* Get deal → Deal detail with the ‘show at counter’ code.
* ⋯ → Why am I seeing this? (hide, report, see all deals).
* Partners buy and schedule these in Partner portal → Create deal.

**Way in.** **VARIANT** — Sponsored card. BEHIND SWITCH sponsored_posts (dark): the whole card, the 'Why am I seeing this?' door and sponsor-why vanish when dark.

**Controls and where they go.**
* (avatar / icon) → P#450 `profile-me`
* [Search] → P#222 `search-recent`
* [Bell] → P#486 `notifs`
* For You → P#069 `home-foryou`
* Connections → P#071 `home-following`
* Campus → P#072 `home-campus`
* [Ellipsis] → P#625 `sponsor-why`
* 15% off · students → P#626 `deal-detail`
* Get deal → P#626 `deal-detail`
* Biochemistry → P#104 `home-dept`
* [Ellipsis] → P#078 `post-menu`
* Anyone heading to Gombe Town tomorrow? Let’s share a ride. → P#113 `post-detail`
* [Heart] 22 → P#076 `home-reactions`
* [MessageCircle] 14 → P#115 `comments-sheet`
* [Repeat2] 31 → P#079 `share-sheet`
* [Send] → P#079 `share-sheet`
* Tab bar: Home · Explore · Create · Chats · Campus

---
### P#096 · A#052 · `home-empty-following` · Connections · Empty
**NEW** · state: Empty

**Purpose.** Humour instead of ‘No data’. A single CTA to fix it.

**Way in.** **STATE** — Zero connections or nothing recent. One CTA -> explore-people.

**Controls and where they go.**
* (avatar / icon) → P#450 `profile-me`
* [Search] → P#222 `search-recent`
* [Bell] → P#486 `notifs`
* For You → P#069 `home-foryou`
* Connections → P#071 `home-following`
* Campus → P#072 `home-campus`
* Find people → P#234 `explore-people`
* Tab bar: Home · Explore · Create · Chats · Campus

---
### P#097 · A#053 · `post-own-menu` · Own post menu
**EXTEND** · state: Action sheet

**Purpose.** On your own post the menu swaps Report/Block for Edit, Archive, Turn off comments and Delete.

**Design notes (interactions).**
* Edit → Edit post.
* Delete → confirmation alert with 30-day recovery.

**Way in.** Tap from P#071 `home-following` ([Ellipsis]).

**Controls and where they go.**
* (avatar / icon) → P#450 `profile-me`
* [Search] → P#222 `search-recent`
* [Bell] → P#486 `notifs`
* For You → P#069 `home-foryou`
* Connections → P#071 `home-following`
* Campus → P#072 `home-campus`
* Your moment → P#198 `moments-mine`
* [Plus] → P#194 `create-menu`
* Registry → P#205 `notice-story`
* Amina → P#195 `moments-viewer`
* Hauwa → P#195 `moments-viewer`
* Sani → P#195 `moments-viewer`
* Zainab → P#195 `moments-viewer`
* Computer Science → P#104 `home-dept`
* [Ellipsis] → P#078 `post-menu`
* Faculty Week day 1 and the energy is unmatched #FacultyWeek → P#113 `post-detail`
* (avatar / icon) → P#113 `post-detail`
* [Heart] 212 → P#076 `home-reactions`
* [MessageCircle] 19 → P#115 `comments-sheet`
* [Repeat2] 31 → P#079 `share-sheet`
* [Send] → P#079 `share-sheet`
* Edit [Pencil] → P#128 `post-edit`
* Archive [Archive] → P#100 `post-archived`
* Turn off comments [MessageCircleOff] → P#101 `post-states`
* Pin to profile [Pin] → toast "Pinned to your profile"
* Delete [Trash] → P#098 `post-delete-confirm`
* Back / close → previous screen (2 controls)
* Tab bar: Home · Explore · Create · Chats · Campus

**Agent's note.** Shot to design p.97 at both widths and both themes, on a post the signed-in student wrote: Open post & comments, Share post, Copy link, Edit post, Archive post, Turn off comments, Pin to profile, Delete post. Report, Mute and Not interested leave, because those are things you do to someone else's post. All four owner rows the design draws are now built and each writes its own column on the row, then the sheet re-reads it — so a menu reopened after Archive says Unarchive post, and a card whose comments are closed carries a 'comments off' line, only if the server agreed. What made this row possible is ownership: a confession exposes no author id to a reader, so the menu asks my_confessions, a…

---
### P#102 · A#346 · `post-hidden` · Feed · hidden, muted or ‘not interested’
**EXTEND**

**Purpose.** After the menu action the post folds into one line so the feed doesn’t jump. Undo is right there for 5 seconds.

**Design notes (interactions).**
* Undo → post comes back.
* Mute @amina.b → a different line: ‘You won’t see Amina’s posts’, Undo.
* Why this? → Settings › Choose what my feed shows.

**Way in.** Tap from P#078 `post-menu` (Not interested [EyeOff]), P#078 `post-menu` (Mute Amina [BellOff]), P#133 `gist-menu-other` ([EyeOff] Hide this post), P#208 `clip-menu` ([ThumbsDown] Not intere…).

**Controls and where they go.**
* (avatar / icon) → P#450 `profile-me`
* [Search] → P#222 `search-recent`
* [Bell] → P#486 `notifs`
* For You → P#069 `home-foryou`
* Connections → P#071 `home-following`
* Campus → P#072 `home-campus`
* Economics → P#104 `home-dept`
* [Ellipsis] → P#078 `post-menu`
* Who’s going to the Economics Week quiz on Saturday? → P#113 `post-detail`
* [Heart] 48 → P#076 `home-reactions`
* [MessageCircle] 12 → P#115 `comments-sheet`
* [Repeat2] 31 → P#079 `share-sheet`
* [Send] → P#079 `share-sheet`
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus

**Agent's note.** Shot to design p.102: 'Not interested' takes the post out of the feed without a reload and leaves the undo strip — 'Post hidden for this session. Undo' — where the card was, so the row is the real action and its real result, not a drawing. Difference, stated: the design's frame keeps the hidden card visible with its 'Hidden · Undo' affordance; the app removes the card and puts the affordance in a strip, and the hiding is device-local for the session (lib/postEngagement), not a server flag.

---
### P#103 · A#054 · `home-hashtag` · Hashtag page
**NEW** · nothing in the app yet

**Purpose.** Everything under a tag or event, with a Join button and Top / Recent tabs.

**Way in.** Tap from P#113 `post-detail` (#GSU2025).

**Controls and where they go.**
* Follow → toast "Following this topic"
* Back / close → previous screen (1 control)
* 3 local control(s) (chips, toggles, segments): state change only
* Tab bar: Home · Explore · Create · Chats · Campus
* **REQUIRED (not drawn)** “Top” → local state change
* **REQUIRED (not drawn)** “Recent” → local state change
* **REQUIRED (not drawn)** “Moments” → local state change

---
### P#104 · A#055 · `home-dept` · Department community
**NEW** · nothing in the app yet

**Purpose.** Every department has a home: members, department Clash rank, pinned notices from the HOD and a department-only feed.

**Design notes (interactions).**
* Join / Joined state.
* Clash rank → Leaderboard.

**Way in.** Tap from P#069 `home-foryou` (Mass Communication), P#070 `home-foryou-anon` (Economics), P#070 `home-foryou-anon` (Law), P#071 `home-following` (Nursing Science), P#071 `home-following` (Economics), P#071 `home-following` (Computer Science) +21 more.

**Controls and where they go.**
* [Ellipsis] → P#106 `dept-menu`
* [Check] Joined → P#105 `dept-members`
* [Trophy] Clash rank #1 → P#250 `clash-leaderboard`
* [Ellipsis] → P#078 `post-menu`
* Anyone up for a study group for CSC 301 tonight? → P#113 `post-detail`
* [Heart] 34 → P#076 `home-reactions`
* [MessageCircle] 12 → P#115 `comments-sheet`
* [Repeat2] 31 → P#079 `share-sheet`
* [Send] → P#079 `share-sheet`
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus
* **REQUIRED (not drawn)** control containing “Computer Science” → P#105 `dept-members`

---
### P#105 · A#357 · `dept-members` · Department page · members, leave and recent
**NEW** · nothing in the app yet

**Purpose.** The department community (55) gets its missing pieces: a member list, a menu with Leave, and the Recent and Moments tabs.

**Design notes (interactions).**
* Members → people list with Connect.
* ⋯ → Mute department, Share, Leave.
* Tabs: Top · Recent · Moments.
* Your own department can’t be left; the row says why.

**Way in.** Tap from P#104 `home-dept` ([Check] Joined).

**Controls and where they go.**
* Ibrahim Musa @ ibro_m · 200L Connect → P#462 `profile-other`
* Connect → toast "Connected"
* Hauwa Yusuf @ hauwa.y · 400L Connected → P#462 `profile-other`
* Connected → toast "Connected"
* Chidi Okafor @ chidi.o · 200L Connect → P#462 `profile-other`
* Maryam Isa @ maryam.isa · 400L Connect → P#462 `profile-other`
* Back / close → previous screen (1 control)
* 4 local control(s) (chips, toggles, segments): state change only

**Scenarios (STATE-MATRIX, checked in round 2).** CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: Department page with the Members tab selected: member rows with Connect / Connected and the note 'Your own department can't be left'. Not drawn: Top, Recent and Moments tab bodies; the '...' menu (Mute department, Share, Leave) and the leave confirmation. Build: One route with four tabs (Top, Recent, Moments, Members); '...' opens a sheet. Leave is hidden on your own department (the note replaces it). (1) members · (2) leave · (3) recent

**Cross-references resolved.** “(55)” = P#104 `home-dept`

---
### P#106 · A#667 · `dept-menu` · Department · three-dot menu
**NEW** · nothing in the app yet · state: Sheet

**Purpose.** The department page’s own menu: follow it, mute it, share it, see the rules and report a problem. HODs and class reps see two extra rows (Edit pinned notice, Manage).

**Design notes (interactions).**
* Following → turns the department feed on or off in For You.
* Mute → no notifications from this department.
* Share → Share sheet.
* Department rules → Guidelines.
* Report → Report reasons.

**Way in.** Tap from P#104 `home-dept` ([Ellipsis]).

**Controls and where they go.**
* [BellOff] Mute notifications → toast "Department muted"
* [Share] Share department [ChevronRight] → P#079 `share-sheet`
* [ScrollText] Department rules [ChevronRight] → P#531 `legal-guidelines`
* [Flag] Report a problem → P#080 `report-reasons`
* Back / close → previous screen (1 control)
* 1 local control(s) (chips, toggles, segments): state change only

---
### P#107 · A#358 · `today-states` · Today card · other days
**EXTEND** · nothing in the app yet

**Purpose.** The Today card on Home changes with the day: class now, nothing today, weekend, exam day, and no timetable yet.

**Design notes (interactions).**
* Add my classes → Timetable (135).
* Exam day card → Exams (152).
* Weekend card suggests events and the Daily Drop.

**Way in.** **INTENDED** — The wiring table already names it: on home-foryou the control 'Today' goes here. The drawing shows that control without the tap. Build the tap.

**Controls and where they go.**
* Timetable → P#340 `timetable-day`
* Events → P#434 `events-home`
* Exam details → P#379 `timetable-exams`
* Add classes → P#340 `timetable-day`
* Tab bar: Home · Explore · Create · Chats · Campus

**Scenarios (STATE-MATRIX).** Five looks of the Today card on home-foryou. Not a destination (D-007). (1) Class now · (2) Nothing today · (3) Weekend · (4) Exam day · (5) No timetable yet

**Cross-references resolved.** “(135)” = P#340 `timetable-day`; “(152)” = P#379 `timetable-exams`

**Agent's note.** Partly there: the green TODAY card is real and it renders a class with its code, title, venue and start ('Starts in 439 min'), and it disappears when the day has no classes. Open: the design's three states — now, next, done for today — are not distinguished; ours is one card, and the empty state is simply absent rather than saying 'No classes today'.

---
### P#108 · A#359 · `feed-exam-mode` · Exam season feed
**NEW** · nothing in the app yet

**Purpose.** During exams the feed quietly changes: study tools on top, anonymous and sponsored content turned down, and Focus is one tap away. Students can switch it off.

**Design notes (interactions).**
* Exam countdown → Exams.
* Focus → Focus timer (149).
* Turn off → toast, normal feed returns.

**Way in.** **STATE** — Calendar-driven: active when today falls inside the exam window held in timetable-exams. No door.

**Controls and where they go.**
* (avatar / icon) → P#450 `profile-me`
* [Search] → P#222 `search-recent`
* [Bell] → P#486 `notifs`
* For You → P#069 `home-foryou`
* Connections → P#071 `home-following`
* Campus → P#072 `home-campus`
* Start focus → P#370 `focus-timer`
* Past questions → P#356 `pq-list`
* Biochemistry → P#104 `home-dept`
* [Ellipsis] → P#078 `post-menu`
* Anyone has CSC 301 2023 past questions? → P#113 `post-detail`
* [Heart] 12 → P#076 `home-reactions`
* [MessageCircle] 9 → P#115 `comments-sheet`
* [Repeat2] 31 → P#079 `share-sheet`
* [Send] → P#079 `share-sheet`
* Tab bar: Home · Explore · Create · Chats · Campus

**Cross-references resolved.** “(149)” = P#370 `focus-timer`

---
### P#109 · A#360 · `feed-ends` · Feed · the ends
**KEEP** · state: Empty + End

**Purpose.** Four quiet endings: nothing in For You yet, Campus has no posts, ‘You’re all caught up’, and ‘Couldn’t load more’.

**Design notes (interactions).**
* Find people → People to connect with (101).
* Try again → retries loading.
* Pull down → refresh.

**Way in.** **STATE** — Four endings, each is the bottom of a list (For You empty, Campus empty, caught up, load-more failed).

**Controls and where they go.**
* (avatar / icon) → P#450 `profile-me`
* [Search] → P#222 `search-recent`
* [Bell] → P#486 `notifs`
* For You → P#069 `home-foryou`
* Connections → P#071 `home-following`
* Campus → P#072 `home-campus`
* Find people → P#234 `explore-people`
* Try again → toast "Loading…"
* Tab bar: Home · Explore · Create · Chats · Campus

**Scenarios (STATE-MATRIX).** Four list endings. Each is the last row of a list, not a screen. (1) Nothing in For You yet · (2) Campus has no posts · (3) You're all caught up · (4) Couldn't load more (retry)

**Cross-references resolved.** “(101)” = P#234 `explore-people`

**Agent's note.** Shot to design p.109: the end of the feed — 'You're all caught up. Go to class.' under the last card, See my posts as the door to your own, and the Top of Pulse pill that appears once the page is far enough down to need it. Already in the app, kept because the design's end card carries the same sentence.

---
### P#110 · A#361 · `feed-order` · Feed order · Top or Newest
**NEW** · nothing in the app yet · state: Sheet

**Purpose.** The sort button next to the tabs lets people choose how For You is ordered. Default is Top; the choice is remembered.

**Design notes (interactions).**
* Top → ranked for you.
* Newest → strictly latest first.
* Hide words / Show fewer anonymous posts → Settings.

**Way in.** **DOOR** — [ADD] Sort chip 'Top ⌄' at the right end of the tab strip (For You only). Tap: Opens `feed-order` (sheet). Default Top, remembered per device. (15-door-controls.md #1; picture: docs/handoff/door-frames/home-foryou.jpg)

**Controls and where they go.**
* [SlidersHorizontal] Choose what my feed shows [ChevronRight] → P#506 `settings-anon-feed`
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus

---
### P#111 · A#056 · `home-pending` · Home · account in review
**NEW** · nothing in the app yet · state: Limited

**Purpose.** While waiting for approval the app is read-only: browse, react-locked. A persistent banner shows queue position, and every locked action explains why.

**Design notes (interactions).**
* Tap a locked action → ‘Available after approval’ toast.
* Banner → Pending review screen.

**Way in.** Tap from P#047 `su-pending` (Browse while I wait).

**Controls and where they go.**
* (avatar / icon) → P#450 `profile-me`
* [Search] → P#222 `search-recent`
* [Bell] → P#486 `notifs`
* For You → P#069 `home-foryou`
* Connections → P#071 `home-following`
* Campus → P#072 `home-campus`
* [Hourglass] Your account is in review You’re #12 in the que… → P#047 `su-pending`
* Nursing Science → P#104 `home-dept`
* [Ellipsis] → P#078 `post-menu`
* Clinical posting week 2. Tired but grateful. 🏥 → P#113 `post-detail`
* (avatar / icon) → P#113 `post-detail`
* [Heart] 312 → P#076 `home-reactions`
* [MessageCircle] 19 → P#115 `comments-sheet`
* [Repeat2] 31 → P#079 `share-sheet`
* [Send] → P#079 `share-sheet`
* Tab bar: Home · Explore · Create · Chats · Campus
