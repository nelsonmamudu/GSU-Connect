# Chapter 08 · Moments, Notices & Clips

24-hour Moments, gold-ring official notice stories and a full-bleed vertical Clips viewer.

*Benchmarks:* Instagram Stories · TikTok For You · Snapchat viewer gestures

25 screens. EXTEND 3, FLAG 3, NEW 17, REBUILD 2.


---
### P#195 · A#086 · `moments-viewer` · Moments viewer
**EXTEND** · app match C-056 Moment viewer (proposal) · always dark

**Purpose.** Full-screen 24-hour stories. Segmented progress, tap right to skip, left to go back, hold to pause, swipe down to close.

**Design notes (interactions).**
* Tap right/left halves → next/prev.
* Swipe up → viewer list (own) or reply.
* Reply field → keyboard. Heart → quick react.
* ⋯ → Mute / Report.

**Way in.** Tap from P#069 `home-foryou` (Amina), P#069 `home-foryou` (Hauwa), P#069 `home-foryou` (Sani), P#069 `home-foryou` (Zainab), P#071 `home-following` (Amina), P#071 `home-following` (Hauwa) +54 more.

**Controls and where they go.**
* (avatar / icon) → P#462 `profile-other`
* [Ellipsis] → P#197 `moment-menu`
* [X] → P#069 `home-foryou`
* Send message… [Heart] [Send] → P#196 `moment-reply`

**Agent's note.** The app has this screen (“Moment viewer”). Bring it to the design, state for state.

---
### P#196 · A#087 · `moment-reply` · Moment · reply & react
**NEW** · nothing in the app yet · state: Keyboard · always dark

**Purpose.** Quick emoji row above the keyboard sends a reaction instantly; text replies go to chat.

**Way in.** Tap from P#195 `moments-viewer` (Send message… [Heart] […).

**Exit.** No Back and no forward door in the drawing. Exit: dismiss/close returns to the screen that opened it (or the route the app was on before a trigger fired). Splash exits by timer.

---
### P#197 · A#088 · `moment-menu` · Moment menu
**NEW** · nothing in the app yet · state: Action sheet · always dark

**Purpose.** Mute someone’s moments, report, or copy link without leaving the viewer.

**Way in.** Tap from P#195 `moments-viewer` ([Ellipsis]).

**Controls and where they go.**
* Mute Hauwa’s moments [BellOff] → toast "Hauwa’s Moments muted"
* Save to my phone [Download] → toast "Saved to your phone"
* Report… [Flag] → P#080 `report-reasons`
* Back / close → previous screen (2 controls)
* **REQUIRED (not drawn)** control containing “Report” → P#080 `report-reasons`

---
### P#198 · A#089 · `moments-mine` · My Moment · viewers
**EXTEND** · app match C-056 Moment viewer (proposal) · always dark

**Purpose.** Swipe up on your own moment to see who watched and who reacted. Screenshot-neutral, no shaming.

**Way in.** Tap from P#069 `home-foryou` (Your moment), P#071 `home-following` (Your moment), P#074 `home-refresh` (Your moment), P#075 `home-newposts` (Your moment), P#076 `home-reactions` (Your moment), P#078 `post-menu` (Your moment) +10 more.

**Controls and where they go.**
* Back / close → previous screen (2 controls)

**Agent's note.** The app has this screen (“Moment viewer”). Bring it to the design, state for state.

---
### P#199 · A#403 · `moment-mine-play` · My Moment · playing
**NEW** · nothing in the app yet · always dark

**Purpose.** Your own Moment shows who has watched (a stack of faces), a delete button, save, and ‘Add another’. Swipe up for the full viewer list.

**Design notes (interactions).**
* Swipe up → Viewers list (89).
* ⋯ → Delete, Save, Who can see.
* + Add another → Create.
* No viewers yet → ‘Nobody yet’ (next screen).

**Way in.** **DOOR** — [WIRE] Your own ring (first in the Moments row). Tap: Ring -> `moment-mine-play` (you watching your own Moment; the viewer stack at its bottom -> `moments-mine`). The small + badge -> create-menu. If you have no live Moment the ring -> create-menu. (15-door-controls.md #11; picture: docs/handoff/door-frames/home-foryou.jpg)

**Controls and where they go.**
* [ChevronUp] Seen by 38 → P#198 `moments-mine`
* Back / close → previous screen (1 control)

**Cross-references resolved.** “(89)” = P#198 `moments-mine`

---
### P#200 · A#404 · `moment-noviewers` · My Moment · nobody has viewed it yet
**NEW** · nothing in the app yet · state: Empty · always dark

**Purpose.** A kind empty state with a nudge to share more, rather than a blank list.

**Design notes (interactions).**
* Share → Share sheet.
* Add another → Create.

**Way in.** **STATE** — Empty state of the viewers sheet.

**Controls and where they go.**
* [Share] Share your Moment → P#079 `share-sheet`
* Back / close → previous screen (1 control)

---
### P#201 · A#405 · `moment-reply-sent` · Moment · reply sent
**EXTEND** · app match C-061 Moment reply sent (proposal) · always dark

**Purpose.** The reply screen finally has a Send button. After sending, the reply goes to chat and a small ‘Sent to Hauwa’ chip shows with an option to open the chat.

**Design notes (interactions).**
* Send → toast + chip.
* Open chat → Chat thread.
* Quick heart → sends a ❤️ without a message.

**Way in.** **STATE** — After Send. Chip 'Sent to Hauwa - Open chat' -> chat-thread.

**Controls and where they go.**
* Open chat → P#286 `chat-thread`

**Agent's note.** The app has this screen (“Moment reply sent”). Bring it to the design, state for state.

---
### P#202 · A#406 · `moment-video` · Video Moment · sound, pause and the 30-second limit
**NEW** · nothing in the app yet · always dark

**Purpose.** Video Moments play with sound if the phone isn’t muted, hold to pause, and show a limit bar while recording.

**Design notes (interactions).**
* Tap speaker → sound on / off.
* Hold → pause with progress.
* Recording stops at 30 s with a gentle haptic.

**Way in.** **VARIANT** — A video Moment: sound, hold-to-pause, 30 s limit bar.

**Exit.** No Back and no forward door in the drawing. Exit: dismiss/close returns to the screen that opened it (or the route the app was on before a trigger fired). Splash exits by timer.

**Scenarios (STATE-MATRIX, checked in round 2).** CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: A video Moment held: pause icon, progress bar, 'Held - release to continue', mute speaker top right. Not drawn: Sound on/off visual (the icon toggles) and the 30-second limit bar (that belongs to the recording screen). Build: Viewer state: playing / held. Speaker toggles sound. The 30 s limit bar is a recording-screen element: build it on the video camera, not here. (1) sound · (2) pause · (3) the 30-second limit

---
### P#203 · A#407 · `moments-history` · My Moments · past Moments and Highlights
**NEW** · nothing in the app yet

**Purpose.** Expired Moments are kept privately in an archive. Pick favourites to keep on your profile as Highlights, or leave them private.

**Design notes (interactions).**
* Select → Add to Highlight.
* Highlight name → edit.
* Delete → permanent.
* Setting ‘Save Moments to archive’ is in Privacy.

**Way in.** **DOOR** — [ADD] Archive button in the 'Viewed by' sheet header; and an 'Archive' ring-tile on profile-moments-tab. Tap: Both open `moments-history` (private archive; Select -> select mode U-008). (15-door-controls.md #12; picture: docs/handoff/door-frames/moments-mine.jpg)

**Controls and where they go.**
* Select → toast "Select Moments"
* [Star] Add 3 to Highlights → toast "Added to Highlights"
* Back / close → previous screen (1 control)

---
### P#204 · A#408 · `moment-states` · Moments · loading, failed and ended
**NEW** · nothing in the app yet · state: Loading · Error · Ended · always dark

**Purpose.** Three viewer states: a shimmer ring while loading, a tap-to-retry card when it fails, and ‘That Moment has ended’ if it expires while open.

**Design notes (interactions).**
* Try again → reloads.
* Ended → advances to the next person automatically.

**Way in.** **STATE** — Loading ring, tap-to-retry on failure, 'That Moment has ended'.

**Controls and where they go.**
* Try again → toast "Loading…"

**Exit.** No Back and no forward door in the drawing. Exit: dismiss/close returns to the screen that opened it (or the route the app was on before a trigger fired). Splash exits by timer.

**Scenarios (STATE-MATRIX).** Three viewer states. (1) Loading ring · (2) Failed (tap to retry) · (3) Ended

---
### P#205 · A#090 · `notice-story` · Official notice story (gold ring)
**NEW** · nothing in the app yet · always dark

**Purpose.** Verified offices post notices as Stories with a gold ring. Tap to read; reactions allowed; read counts reach the office.

**Design notes (interactions).**
* ‘Read full notice’ → Notice detail.
* Gold seal = verified office, approved by admin.

**Way in.** Tap from P#069 `home-foryou` (Registry), P#071 `home-following` (Registry), P#074 `home-refresh` (Registry), P#075 `home-newposts` (Registry), P#076 `home-reactions` (Registry), P#078 `post-menu` (Registry) +9 more.

**Controls and where they go.**
* Read full notice → P#355 `notice-detail`

---
### P#206 · A#409 · `notice-react` · Official notice story · react
**NEW** · nothing in the app yet · always dark

**Purpose.** Gold-ring notice stories can be reacted to with one of five safe reactions (👍 Noted, ✅ Done, ❓ Question, ❤️, 🙏). Replies go to the office’s inbox, not a public thread.

**Design notes (interactions).**
* Tap a reaction → counts to the office only.
* ❓ Question → opens a note to the office (267).
* Read full notice → Notice detail.

**Way in.** **GESTURE** — Reaction row at the bottom of an official notice story (five safe reactions).

**Controls and where they go.**
* Read full notice ↑ → P#355 `notice-detail`
* Back / close → previous screen (1 control)

**Cross-references resolved.** “(267)” = P#624 `office-home`

---
### P#207 · A#091 · `clips-viewer` · Clips viewer
**NEW** · nothing in the app yet · always dark

**Purpose.** Full-bleed vertical campus video. Swipe up for next, double-tap to like, right rail for actions, caption with sound at the bottom.

**Design notes (interactions).**
* Swipe up/down → next/previous clip.
* Right rail: like, comment, share, save.
* Comment → Clips comments sheet. Avatar → Profile.

**Way in.** Tap from P#211 `tip-sent` (Done), P#215 `clips-intro` (Watch Clips), P#216 `clips-how` (Watch Clips), P#451 `profile-clips` ([Play] 12k), P#451 `profile-clips` ([Play] 3.4k), P#451 `profile-clips` ([Play] 980) +3 more.

**Controls and where they go.**
* [Heart] 24.1k → toast "Liked"
* [MessageCircle] 812 → P#219 `clips-comments`
* [Bookmark] 1.2k → P#219 `clips-comments`
* [Send] Share → P#079 `share-sheet`
* Tab bar: Home · Explore · Create · Chats · Campus

---
### P#208 · A#410 · `clip-menu` · Clip · menu
**NEW** · nothing in the app yet · state: Sheet · always dark

**Purpose.** Clips finally have a three-dot button. Report, Not interested, Save, Copy link, Share, plus ‘Remix’ later.

**Design notes (interactions).**
* Not interested → folds the Clip, shows fewer like it.
* Report → Report reasons.
* Save → toast and Saved posts.

**Way in.** **DOOR** — [ADD] '...' button on the Clip. Tap: Opens `clip-menu` (sheet): Report -> report-reasons; Tip creator -> tip-sheet only when creator_tips is on; Copy link; Not interested. (15-door-controls.md #13; picture: docs/handoff/door-frames/clips-viewer.jpg)

**Controls and where they go.**
* [HandCoins] Tip creator [ChevronRight] → P#210 `tip-sheet`
* [Bookmark] Save → toast "Saved to your collection"
* [Link] Copy link → toast "Link copied"
* [Share] Share → P#079 `share-sheet`
* [ThumbsDown] Not interested → P#102 `post-hidden`
* [Flag] Report [ChevronRight] → P#080 `report-reasons`
* Back / close → previous screen (1 control)

---
### P#209 · A#411 · `sound-page` · Sound page
**REBUILD** · app match C-057 Sound on (proposal)

**Purpose.** Tapping ‘Original sound’ opens the sound: who made it, how many Clips use it, and a grid of them. ‘Use this sound’ starts a Clip with it.

**Design notes (interactions).**
* Use this sound → Record a Clip with it pre-selected.
* Play → previews.
* Creator → Profile.

**Way in.** **DOOR** — [WIRE] 'Original sound · name' line under the caption. Tap: Opens `sound-page` (who made it, Clips using it, 'Use this sound'). (15-door-controls.md #14; picture: docs/handoff/door-frames/clips-viewer.jpg)

**Controls and where they go.**
* @amina.b → P#462 `profile-other`
* [Play] Play → toast "Playing sound…"
* [Video] Use this sound → P#217 `clips-create`
* Back / close → previous screen (1 control)

**Agent's note.** Possible twin: “Sound on”, matched by name. Confirm it by eye before building this row.

---
### P#210 · A#594 · `tip-sheet` · Tip a creator · choose an amount
**FLAG** · switch `creator_tips` (dark at launch) · state: Sheet

**Purpose.** Anyone can tip a creator on a Clip or Moment. The creator sees who tipped unless the tipper chooses ‘Hide my name’. Paid with a card or bank transfer.

**Design notes (interactions).**
* Amount chips set the tip; ‘Other’ opens a number pad (min ₦100, max ₦20,000).
* Hide my name → the creator sees ‘A student’.
* Tip → Payment → Sent.
* Payment fails → Tip not sent.

**Way in.** Tap from P#208 `clip-menu` ([HandCoins] Tip creator…), P#212 `tip-failed` (Try again).

**Controls and where they go.**
* ₦200 → toast "₦200 selected"
* ₦500 → toast "₦500 selected"
* ₦1,000 → toast "₦1,000 selected"
* ₦2,000 → toast "₦2,000 selected"
* ₦5,000 → toast "₦5,000 selected"
* Other → toast "Other selected"
* Change → P#212 `tip-failed`
* Send ₦500 tip → P#211 `tip-sent`
* Back / close → previous screen (2 controls)
* 1 local control(s) (chips, toggles, segments): state change only

---
### P#211 · A#595 · `tip-sent` · Tip sent
**FLAG** · switch `creator_tips` (dark at launch) · state: Success

**Purpose.** Confirmation with a receipt line and a share-free thank-you. The creator gets a notification (‘Ibrahim tipped you ₦500’) unless the tip was anonymous.

**Design notes (interactions).**
* Done → back to the Clip.
* View receipt → Payment receipt in Settings.

**Way in.** Tap from P#210 `tip-sheet` (Send ₦500 tip).

**Controls and where they go.**
* Done → P#207 `clips-viewer`
* Save receipt → toast "Receipt saved to Settings"

---
### P#212 · A#596 · `tip-failed` · Tip not sent · payment failed
**FLAG** · switch `creator_tips` (dark at launch) · state: Error

**Purpose.** The card was declined or the network dropped. Nothing was charged; we say so first, then offer another way to pay.

**Design notes (interactions).**
* Try again → Tip sheet.
* Pay by bank transfer → shows an account number valid for 30 minutes.
* Cancel → back to the Clip.

**Way in.** Tap from P#210 `tip-sheet` (Change).

**Controls and where they go.**
* Try again → P#210 `tip-sheet`
* Pay by bank transfer → toast "Bank transfer details ready"
* Back / close → previous screen (1 control)

---
### P#213 · A#412 · `clip-comment-box` · Clip comments · write a comment
**NEW** · nothing in the app yet · always dark

**Purpose.** The comments sheet now has a text box with the keyboard, emoji quick row and Send. Replies thread like post comments.

**Design notes (interactions).**
* Send → comment appears on top.
* Emoji row → inserts.
* Heart a comment → liked.

**Way in.** **STATE** — The same comments sheet with the keyboard open and the text box focused. Door is the comment button on the rail (agent added it).

**Exit.** No Back and no forward door in the drawing. Exit: dismiss/close returns to the screen that opened it (or the route the app was on before a trigger fired). Splash exits by timer.

---
### P#214 · A#413 · `clips-tabs-states` · Clips · Connected tab, empty and loading
**NEW** · nothing in the app yet · state: Empty + Loading · always dark

**Purpose.** ‘Connected’ shows only Clips from people you’re connected with. Empty and loading states are in the same style as Home.

**Design notes (interactions).**
* For you / Connected switch → top of the viewer.
* Find people → People to connect with (101).
* Loading → full-screen shimmer with the first frame blurred.

**Way in.** **STATE** — Connected tab, its empty state, and loading.

**Controls and where they go.**
* Find people → P#234 `explore-people`

**Scenarios (STATE-MATRIX).** Connected tab and its states. (1) Connected tab · (2) Empty · (3) Loading

**Cross-references resolved.** “(101)” = P#234 `explore-people`

---
### P#215 · A#092 · `clips-intro` · What are Clips? (first time)
**NEW** · nothing in the app yet

**Purpose.** A one-time explainer. Clips are short vertical videos (up to 60 s) you swipe through, like TikTok or Reels, but made by students and offices at GSU. They live in their own full-screen feed, separate from posts (permanent) and Moments (24 hours).

**Design notes (interactions).**
* Watch Clips → Clips viewer.
* Make a Clip → Record a Clip.
* Explainer appears once; ‘What are Clips?’ stays in the ⓘ on the Clips screen.
* Where to find Clips: Explore → Clips, a profile’s Clips tab, and hashtag pages.

**Way in.** Tap from P#220 `explore-home` ([Clapperboard] Clips).

**Controls and where they go.**
* Watch Clips → P#207 `clips-viewer`
* Make a Clip → P#217 `clips-create`
* Back / close → previous screen (2 controls)

---
### P#216 · A#590 · `clips-how` · Clips · the full guide
**NEW** · nothing in the app yet

**Purpose.** Answers ‘how do Clips work?’ in one scroll: what a Clip is, how it differs from a post and a Moment, how to make one in four steps, and what happens after you post. Opens from ‘What are Clips?’ and from the Clips ⓘ button.

**Design notes (interactions).**
* Make my first Clip → Record a Clip (93).
* Watch Clips → Clips viewer (91).
* Comparison table is the same wording as Help.

**Way in.** **DOOR** — [FIX] Whole 'Clip vs Moment vs Post?' callout becomes the door, with a closing link 'Read the full guide ›'. Tap: Opens `clips-how`. Also: a row 'How do Clips work?' on content-types (x=34 y=620) and on settings-help (first row group). (15-door-controls.md #15; picture: docs/handoff/door-frames/clips-intro.jpg)

**Controls and where they go.**
* [Video] Make my first Clip → P#217 `clips-create`
* Watch Clips → P#207 `clips-viewer`
* Back / close → previous screen (1 control)

**Cross-references resolved.** “(93)” = P#217 `clips-create`; “(91)” = P#207 `clips-viewer`

---
### P#217 · A#093 · `clips-create` · Record a Clip
**NEW** · nothing in the app yet · always dark

**Purpose.** Camera tuned for video: length 15/30/60 s, speed, timer, effects and music. Hold to record or tap for hands-free. Can import from the gallery.

**Design notes (interactions).**
* Length chips 15 / 30 / 60.
* Red button: tap to start/stop, hold for hold-to-record.
* Music → Music picker. Gallery → Gallery picker.
* Next → Edit & post.

**Way in.** Tap from P#193 `content-types` ([Clapperboard] Clip Sho…), P#194 `create-menu` ([Clapperboard] Clip), P#209 `sound-page` ([Video] Use this sound), P#215 `clips-intro` (Make a Clip), P#216 `clips-how` ([Video] Make my first C…).

**Controls and where they go.**
* [X] → P#192 `create-discard`
* [RefreshCw] → P#165 `clip-tools`
* [Timer] → P#165 `clip-tools`
* [Gauge] → P#165 `clip-tools`
* [Sparkles] → P#165 `clip-tools`
* [Zap] → P#165 `clip-tools`
* [Image] → P#189 `create-gallery`
* (avatar / icon) → P#218 `clips-publish`

---
### P#218 · A#094 · `clips-publish` · Post a Clip
**REBUILD** · app match C-024 Post · scrolled 1 (proposal)

**Purpose.** Cover frame, caption, hashtags, audience and two switches (allow comments, allow others to use my sound). Choose Everyone, Connections or Department.

**Design notes (interactions).**
* Cover → pick a frame.
* Audience → Audience sheet.
* Post → uploading → Clips viewer with your Clip on top.

**Way in.** Tap from P#167 `clip-review` (Next), P#217 `clips-create`.

**Controls and where they go.**
* Post Clip → P#207 `clips-viewer` — **corrected D-009**
* Back / close → previous screen (1 control)
* 4 local control(s) (chips, toggles, segments): state change only
* **REQUIRED (not drawn)** control containing “Post Clip” → P#207 `clips-viewer` (corrected D-009)

**Agent's note.** Possible twin: “Post · scrolled 1”, matched by name. Confirm it by eye before building this row.

---
### P#219 · A#095 · `clips-comments` · Clips · comments
**NEW** · nothing in the app yet · state: Sheet · always dark

**Purpose.** Half-sheet keeps the video playing above. Pinned creator reply and most-liked first.

**Way in.** Tap from P#207 `clips-viewer` ([MessageCircle] 812), P#207 `clips-viewer` ([Bookmark] 1.2k).

**Controls and where they go.**
* Back / close → previous screen (1 control)
