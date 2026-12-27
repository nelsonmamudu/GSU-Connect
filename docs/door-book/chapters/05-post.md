# Chapter 05 · Posts & Comments

Post detail, comments sheet, composer, threads and who-reacted lists.

*Benchmarks:* Instagram comments sheet · Threads replies · TikTok comment drawer

21 screens. EXTEND 2, NEW 17, REBUILD 2.


---
### P#098 · A#342 · `post-delete-confirm` · Delete post · confirm
**EXTEND** · state: Confirm

**Purpose.** Delete moves the post to Recently deleted for 30 days (the Terms say so). It disappears from everyone’s feed now.

**Design notes (interactions).**
* Delete → toast ‘Moved to Recently deleted’, back to profile.
* Cancel → back to the post menu.
* Archive is offered as the gentler choice.

**Way in.** Tap from P#097 `post-own-menu` (Delete [Trash]).

**Controls and where they go.**
* Archive instead → P#100 `post-archived`
* Delete → P#099 `post-recently-deleted`
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus

**Agent's note.** Shot to design p.98 at both widths and both themes, and now shot as the design draws it rather than as the app used to insist. Delete post in the owner's menu swaps that row for the inline confirm — 'Delete this post?' / 'It will be removed for everyone. You can restore it from Recently deleted for 30 days.' with 'Archive instead' beside the red Delete and Cancel underneath — and the promise on the screen is now literally true: the delete is soft. 20261343 stamps deleted_at on the row (it cannot use status, whose live CHECK admits only pending, approved and rejected) and adds and c.deleted_at is null ahead of every branch of can_read_confession(), which is what the read policy runs, so the …

---
### P#099 · A#343 · `post-recently-deleted` · Recently deleted
**NEW** · agent says built

**Purpose.** Deleted posts wait here for 30 days with a countdown. Restore puts them back with their comments and likes.

**Design notes (interactions).**
* Restore → toast, post returns to profile.
* Delete now → permanent, with a final confirm.
* After 30 days they are removed automatically.

**Way in.** Tap from P#098 `post-delete-confirm` (Delete).

**Controls and where they go.**
* Restore → toast "Post restored"
* Back / close → previous screen (1 control)

**Agent's note.** Built to design p.99 at both widths and both themes, because row 98's confirm promises it: Settings › Recently deleted, with the line the frame prints — 'Posts are kept here for 30 days, then deleted for good. Only you can see this.' — and one row per deleted post showing its words, its countdown and a Restore. The post in this capture was deleted through the menu in the same pass, so the countdown reads 30 days left because it is genuinely 30 days old, not because a fixture said so. The data behind it is deliberate: 20261343 keeps deleted rows in my_confessions() and hides them from can_read_confession(), so this is the only screen in the app that can see them, and every other list filters…

---
### P#100 · A#344 · `post-archived` · Archived posts
**NEW** · nothing in the app yet

**Purpose.** Archive hides a post from your profile and feeds without deleting it. Only you can see them here and put them back.

**Design notes (interactions).**
* Unarchive → post returns to its original place on your profile.
* Tap a post → Post detail.
* Reached from Profile › menu › Archive.

**Way in.** Tap from P#097 `post-own-menu` (Archive [Archive]), P#098 `post-delete-confirm` (Archive instead).

**Controls and where they go.**
* Put 1 selected back on my profile → toast "Post restored to your profile"
* Back / close → previous screen (1 control)

---
### P#101 · A#345 · `post-states` · Post · pinned, comments off and edited
**EXTEND** · nothing in the app yet

**Purpose.** Small honest labels: a pin on top of your profile, a lock line when comments are off, and a quiet ‘Edited’ that opens the edit time. Edits stay open for 24 hours.

**Design notes (interactions).**
* Pinned → shows on top of the profile grid with a pin.
* Comments off → comment box replaced by a line.
* Edited → tap shows ‘Edited 12 min ago’.

**Way in.** Tap from P#097 `post-own-menu` (Turn off comments [Mess…).

**Controls and where they go.**
* (avatar / icon) → P#462 `profile-other`
* [Heart] 212 → P#076 `home-reactions`
* [MessageCircle] 34 → P#115 `comments-sheet`
* [Repeat2] 6 → P#092 `reshare-sheet`
* [Bookmark] → toast "Saved to your collection"
* Back / close → previous screen (1 control)

**Scenarios (STATE-MATRIX).** Three badges/looks of post-detail. (1) Pinned · (2) Comments off · (3) Edited label

**Agent's note.** Partly there: the card already changes for pending, hidden and deleted posts, and the copy differs in each. Open: the design collects those states onto one page as a reference; the app spreads them across the feed, so there is no single place to see them and this chapter captured none of them.

---
### P#112 · A#057 · `report-details` · Report · add details
**NEW** · nothing in the app yet

**Purpose.** After choosing a reason, add optional context and send. Self-harm reasons skip this and go straight to ‘Get help now’.

**Design notes (interactions).**
* Send → Report done.
* Self-harm → Get help now.

**Way in.** Tap from P#080 `report-reasons` (Harassment or bullying …), P#080 `report-reasons` (Hate or discrimination …), P#080 `report-reasons` (Nudity or sexual conten…), P#080 `report-reasons` (Misinformation [Chevron…), P#080 `report-reasons` (Self-harm or suicide [C…), P#080 `report-reasons` (Spam or scam [ChevronRi…) +13 more.

**Controls and where they go.**
* Send report → P#082 `report-done`
* Back / close → previous screen (1 control)

---
### P#113 · A#058 · `post-detail` · Post detail
**REBUILD** · app match C-024 Post · scrolled 1 (proposal)

**Purpose.** Full post with engagement summary, reaction faces and threaded comments entry.

**Design notes (interactions).**
* Back chevron → Home.
* Reactions count → Who reacted.
* Comment field → keyboard + reply.
* Avatar / name → Profile.

**Way in.** Tap from P#069 `home-foryou` (Convocation rehearsal w…), P#070 `home-foryou-anon` (Who’s going to the Econ…), P#070 `home-foryou-anon` (Thank you to everyone w…), P#071 `home-following` (Clinical posting week 2…), P#071 `home-following`, P#071 `home-following` (Who’s going to the Econ…) +44 more.

**Controls and where they go.**
* (avatar / icon) → P#462 `profile-other`
* Connected → toast "Connected"
* #GSU2025 → P#103 `home-hashtag`
* (avatar / icon) → P#114 `photo-fullscreen`
* Sani and 1,199 others reacted → P#127 `reactions-list`
* [MessageCircle] 84 → P#115 `comments-sheet`
* [Send] → P#079 `share-sheet`
* Add a comment… → P#116 `comment-typing`
* Back / close → previous screen (1 control)

**Agent's note.** Possible twin: “Post · scrolled 1”, matched by name. Confirm it by eye before building this row.

---
### P#114 · A#059 · `photo-fullscreen` · Photo full screen
**NEW** · nothing in the app yet · always dark

**Purpose.** Pinch to zoom, swipe left/right through a multi-photo post, swipe down to close, tap for Save. Counter shows 2/3.

**Design notes (interactions).**
* Double-tap → zoom. Swipe down → close.
* Save → Photos (needs permission).
* Share → Share sheet.

**Way in.** Tap from P#086 `post-multi` (1/3), P#113 `post-detail`, P#453 `profile-photo-sheet` ([Maximize2] View full s…).

**Controls and where they go.**
* [Download] → toast "Saved to your phone" — **corrected D-005**
* Back / close → previous screen (1 control)

---
### P#115 · A#060 · `comments-sheet` · Comments sheet
**NEW** · nothing in the app yet · state: Sheet

**Purpose.** Instagram-style half sheet over the post so context is never lost. Drag up for full height.

**Design notes (interactions).**
* Drag handle → expand.
* Swipe a comment left → Reply / Report.
* Composer → keyboard.

**Way in.** Tap from P#069 `home-foryou` ([MessageCircle] 84), P#070 `home-foryou-anon` ([MessageCircle] 12), P#070 `home-foryou-anon` ([MessageCircle] 9), P#071 `home-following` ([MessageCircle] 19), P#071 `home-following` ([MessageCircle] 12), P#071 `home-following` ([MessageCircle] 7) +30 more.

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
* [Repeat2] 31 → P#079 `share-sheet`
* [Send] → P#079 `share-sheet`
* [VenetianMask] [VenetianMask] Anonymous 🔥 Hot Law · 12m [El… → P#130 `pulse-detail`
* Reply · View 3 replies → P#117 `comment-thread`
* Add a comment… → P#116 `comment-typing`
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus

---
### P#116 · A#061 · `comment-typing` · Comment composer · replying
**NEW** · nothing in the app yet · state: Keyboard

**Purpose.** Replying shows context chip with cancel. Emoji quick-bar above keyboard.

**Design notes (interactions).**
* Send arrow enables once text exists.
* Optimistic insert with silent retry.

**Way in.** Tap from P#113 `post-detail` (Add a comment…), P#115 `comments-sheet` (Add a comment…), P#118 `comment-menu-other` ([Reply] Reply), P#119 `comment-menu-own` ([PenLine] Edit Availabl…), P#121 `comments-empty` (Write a comment).

**Controls and where they go.**
* Back / close → previous screen (1 control)

---
### P#117 · A#062 · `comment-thread` · Comment thread
**NEW** · nothing in the app yet

**Purpose.** Threaded replies, one level deep, with the original comment pinned on top.

**Way in.** Tap from P#115 `comments-sheet` (Reply · View 3 replies).

**Controls and where they go.**
* Back / close → previous screen (1 control)

---
### P#118 · A#348 · `comment-menu-other` · Comment menu · someone else’s
**NEW** · nothing in the app yet · state: Sheet

**Purpose.** Long-press or ⋯ on another person’s comment.

**Design notes (interactions).**
* Reply → composer with @name.
* Copy → toast ‘Copied’.
* Report → Report reasons.
* Block → Block confirmation (48).

**Way in.** **GESTURE** — Long-press or the ... on another person's comment.

**Controls and where they go.**
* [Reply] Reply → P#116 `comment-typing`
* [Copy] Copy text → toast "Copied"
* [Flag] Report [ChevronRight] → P#080 `report-reasons`
* [Ban] Block Sani → P#083 `block-confirm`
* Back / close → previous screen (1 control)

**Cross-references resolved.** “(48)” = P#083 `block-confirm`

---
### P#119 · A#349 · `comment-menu-own` · Comment menu · your own
**NEW** · nothing in the app yet · state: Sheet

**Purpose.** Edit is free for 15 minutes. Delete asks once.

**Design notes (interactions).**
* Edit → composer with the text loaded, ‘Edited’ label after.
* Delete → ‘Delete comment?’ alert (post-delete-comment).

**Way in.** **GESTURE** — Long-press or the ... on your own comment. Edit free for 15 minutes; Delete -> post-delete-comment.

**Controls and where they go.**
* [PenLine] Edit Available for 15 minutes → P#116 `comment-typing`
* [Copy] Copy text → toast "Copied"
* [Trash] Delete → P#120 `post-delete-comment`
* Back / close → previous screen (1 control)

---
### P#120 · A#350 · `post-delete-comment` · Delete comment · confirm
**NEW** · nothing in the app yet · state: Confirm

**Purpose.** One question, one tap. The comment and its replies are removed.

**Design notes (interactions).**
* Delete → toast ‘Comment deleted’.
* Cancel → back.

**Way in.** Tap from P#119 `comment-menu-own` ([Trash] Delete).

**Controls and where they go.**
* Delete → P#115 `comments-sheet`
* Back / close → previous screen (1 control)

---
### P#121 · A#351 · `comments-empty` · Comments · none yet and could not load
**NEW** · nothing in the app yet · state: Empty + Error

**Purpose.** Two states of the same sheet: a friendly first-comment prompt, and a failed load with Try again.

**Design notes (interactions).**
* Say something nice → keyboard opens.
* Try again → reloads comments.

**Way in.** **STATE** — Zero comments, or the load failed (Try again).

**Controls and where they go.**
* Write a comment → P#116 `comment-typing`
* Try again → toast "Loading comments…"

**Scenarios (STATE-MATRIX).** Two states of comments-sheet. (1) None yet (first-comment prompt) · (2) Could not load (Try again)

---
### P#122 · A#352 · `post-held` · Post held for review
**NEW** · nothing in the app yet

**Purpose.** If a post names a person or trips a rule, the writer sees it is waiting rather than a silent failure. Most are cleared in minutes.

**Design notes (interactions).**
* Edit post → composer.
* Why? → Community guidelines.
* Cleared → push ‘Your post is live’.

**Way in.** **TRIGGER** — After Post, if the server returns 'held for review' instead of 'posted'. Replaces create-posted. Button 'Okay' -> home-foryou.

**Controls and where they go.**
* Edit post → P#128 `post-edit`
* Why was this held? → P#531 `legal-guidelines`
* Back / close → previous screen (1 control)

---
### P#123 · A#353 · `post-removed` · Post removed · reason, strike and appeal
**NEW** · nothing in the app yet

**Purpose.** The page behind the ‘Your post was removed’ row: what was removed, which rule, the strike count and when it ends, and one clear Appeal button.

**Design notes (interactions).**
* Appeal → Appeal (appeal-write).
* Read guidelines → Community guidelines.
* Strikes → My strikes (my-strikes).

**Way in.** Tap from P#519 `my-strikes` ([TriangleExclamationPoi…).

**Controls and where they go.**
* [TriangleExclamationPoint] Strike 1 of 3 Ends on 12 Mar 202… → P#519 `my-strikes`
* Appeal this decision → P#520 `appeal-write`
* Read the guidelines → P#531 `legal-guidelines`
* Back / close → previous screen (1 control)

**Scenarios (ONE, checked in round 2).** CHECKED against the frame (round 2) -> **ONE**. Drawn: One screen: what was removed, the rule, the strike (1 of 3, ends 12 Mar 2027), Appeal and Read the guidelines. Not drawn: Nothing; reason, strike and appeal are three sections of the same screen. Build: One route. Buttons: Appeal this decision -> appeal-write; Read the guidelines -> community guidelines; strike row -> my-strikes. (1) reason · (2) strike · (3) appeal

---
### P#124 · A#354 · `compose-suggest` · Composer · @mentions and #topics
**NEW** · nothing in the app yet

**Purpose.** Typing @ shows people (connections first), typing # shows topics with post counts. The list sits right above the keyboard.

**Design notes (interactions).**
* Tap a person → inserts @handle in green.
* Tap a topic → inserts #topic.
* Close with Esc / tapping outside.

**Way in.** **STATE** — Keyboard state while typing @ or # in create-text, create-share or comment-typing.

**Controls and where they go.**
* Post → P#069 `home-foryou`
* Back / close → previous screen (1 control)

---
### P#125 · A#355 · `link-preview` · Links · preview inside a post
**NEW** · nothing in the app yet

**Purpose.** A pasted link becomes a clean preview card. Tapping asks once before leaving the app, and warns about unknown sites.

**Design notes (interactions).**
* Tap the card → ‘You’re leaving GSU Connect’ sheet.
* Open → browser. Cancel → stays.
* Reported links show a red warning.

**Way in.** **STATE** — Pasted link renders as a preview card; tapping it opens leaving-app.

**Controls and where they go.**
* (avatar / icon) → P#450 `profile-me`
* [Search] → P#222 `search-recent`
* [Bell] → P#486 `notifs`
* For You → P#069 `home-foryou`
* Connections → P#071 `home-following`
* Campus → P#072 `home-campus`
* (avatar / icon) → P#462 `profile-other`
* tetfund.gov.ng TETFund undergraduate scholarship 2026/27 → P#126 `leaving-app`
* [Heart] 73 → P#076 `home-reactions`
* [MessageCircle] 18 → P#115 `comments-sheet`
* [Repeat2] 9 → P#092 `reshare-sheet`
* [Bookmark] → toast "Saved to your collection"
* Tab bar: Home · Explore · Create · Chats · Campus

---
### P#126 · A#356 · `leaving-app` · Links · leaving GSU Connect
**NEW** · nothing in the app yet · state: Sheet

**Purpose.** The only interruption before an outside link. One line, the real address, two buttons.

**Design notes (interactions).**
* Open link → in-app browser / system browser.
* Cancel → closes.

**Way in.** Tap from P#125 `link-preview` (tetfund.gov.ng TETFund …), P#303 `bubble-types` (TETFund scholarship 202…).

**Controls and where they go.**
* Open link → toast "Opening link…"
* Back / close → previous screen (2 controls)

---
### P#127 · A#063 · `reactions-list` · Who reacted
**NEW** · nothing in the app yet · state: Sheet

**Purpose.** Segmented by reaction type. Connect button inline.

**Way in.** Tap from P#113 `post-detail` (Sani and 1,199 others r…).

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
* Connect → toast "Connected"
* Connected → toast "Connected"
* Back / close → previous screen (2 controls)
* 5 local control(s) (chips, toggles, segments): state change only

---
### P#128 · A#064 · `post-edit` · Edit post
**REBUILD** · app match C-024 Post · scrolled 1 (proposal) · state: Keyboard

**Purpose.** Caption, tags and audience can be edited for 24 hours. An ‘Edited’ label appears afterwards. Photos can’t be swapped.

**Way in.** Tap from P#097 `post-own-menu` (Edit [Pencil]), P#122 `post-held` (Edit post).

**Controls and where they go.**
* Done → P#113 `post-detail`
* Back / close → previous screen (1 control)

**Agent's note.** Possible twin: “Post · scrolled 1”, matched by name. Confirm it by eye before building this row.
