# Chapter 11 · Chats

Inbox, swipe actions, requests, threads with ticks, reactions, replies, voice notes, attachments, groups, course channels and calls.

*Benchmarks:* iMessage · WhatsApp ticks & voice notes · Telegram speed · Discord roles

64 screens. EXTEND 8, FLAG 5, NEW 31, REBUILD 20.


---
### P#272 · A#116 · `chats-list` · Chats · inbox
**NEW** · nothing in the app yet

**Purpose.** Direct, group and course chats in one list. Pinned conversations, unread counts, online presence, read ticks, typing preview.

**Design notes (interactions).**
* Tap row → Thread. Swipe left → Mute / Delete; swipe right → Pin / Read.
* Pencil → New chat.
* Requests pill → Message requests.
* Story rings on avatars → Moments.

**Way in.** Tab bar (Chats).

**Controls and where they go.**
* Edit → P#282 `chats-swipe`
* [Phone] → P#337 `call-list`
* [SquarePen] → P#284 `chat-new`
* [Search] Search → P#276 `chats-search`
* [Inbox] Requests 2 → P#283 `chat-requests`
* Amina Bello 9:14 [CheckCheck] we study together tonight? [P… → P#286 `chat-thread`
* CSC 301 · Class group 9:02 Dr. Abdullahi: Assignment 2 due … → P#327 `chat-course`
* Sani Garba 8:40 Saturday, Faculty hall. DM me 1 → P#286 `chat-thread`
* Zainab Aliyu 8:12 typing… → P#286 `chat-thread`
* Hostel B · Girls [BellOff] Yesterday Who has a spare charge… → P#325 `chat-group`
* Chidi Okafor Yesterday [CheckCheck] Voice message · 0:24 → P#286 `chat-thread`
* 4 local control(s) (chips, toggles, segments): state change only
* Tab bar: Home · Explore · Create · Chats · Campus
* **REQUIRED (not drawn)** “All” → local state change
* **REQUIRED (not drawn)** control containing “Unread” → P#273 `chats-unread`
* **REQUIRED (not drawn)** control containing “Groups” → P#273 `chats-unread`
* **REQUIRED (not drawn)** control containing “Courses” → P#273 `chats-unread`
* **REQUIRED (not drawn)** control containing “Requests” → P#283 `chat-requests`

---
### P#273 · A#414 · `chats-unread` · Chats · Unread, Groups and Courses filters
**REBUILD** · app match D-003 Filter · Unread (proposal)

**Purpose.** Each filter filters the inbox and has its own empty state. Unread empties into ‘You’re all caught up’.

**Design notes (interactions).**
* Unread · Groups · Courses · Requests chips.
* Empty Groups → ‘Start a group’ (120).
* Empty Courses → how class rooms are made (join-class-room).
* Unread count badge matches the chip.

**Way in.** **INTENDED** — The wiring table already names it: on chats-list the control 'Unread' goes here. The drawing shows that control without the tap. Build the tap.

**Controls and where they go.**
* Sani Garba 9:12 Did you see the timetable?? 😭 2 → P#286 `chat-thread`
* Hauwa Yusuf 8:40 Sent a voice note · 0:19 1 → P#286 `chat-thread`
* 4 local control(s) (chips, toggles, segments): state change only
* Tab bar: Home · Explore · Create · Chats · Campus

**Scenarios (STATE-MATRIX).** Three inbox filters, each with its own empty state. Local filter on chats-list, not a route (D-008). (1) Unread (empty: all caught up) · (2) Groups (empty) · (3) Courses (empty)

**Cross-references resolved.** “(120)” = P#285 `group-new`

**Agent's note.** Possible twin: “Filter · Unread”, matched by name. Confirm it by eye before building this row.

---
### P#274 · A#415 · `chats-archived` · Archived chats
**EXTEND** · app match D-015 Archived chats (proposal)

**Purpose.** Archived chats leave the inbox but keep notifications muted by default. A new message brings them back, unless the chat is muted.

**Design notes (interactions).**
* Unarchive → back to inbox.
* Swipe left → Delete.
* Reached from the inbox ‘Archived (3)’ row.

**Way in.** **DOOR** — [ADD] 'Archived' row at the top of the list (only when n > 0). Tap: Opens `chats-archived`. Row is hidden when no chat is archived. The 'Requests 2' chip in the strip is a different list; keep it. (15-door-controls.md #22; picture: docs/handoff/door-frames/chats-list.jpg)

**Controls and where they go.**
* Chidi Okafor [BellOff] Mon Thanks bro, see you Monday → P#286 `chat-thread`
* Blessing Eze [BellOff] Sun Sent the notes ✅ → P#286 `chat-thread`
* Unarchive Chidi → toast "Chat moved to inbox"
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus

**Agent's note.** The app has this screen (“Archived chats”). Bring it to the design, state for state.

---
### P#275 · A#416 · `chat-swipe-actions` · Chats · swipe right and hold
**EXTEND** · app match D-008 Swipe right on a chat (proposal) · state: Gesture

**Purpose.** Swipe right for Pin and Read / Unread. Swipe left for Mute, Archive and Delete. Holding a chat opens the same actions as a menu.

**Design notes (interactions).**
* Pin → chat jumps to the top (max 3).
* Read / Unread → toggles the dot.
* Archive → leaves inbox.
* Hold → context menu.

**Way in.** **GESTURE** — Swipe right: Pin, Read/Unread. Swipe left: Mute, Archive, Delete. Hold = menu.

**Controls and where they go.**
* Sani Garba 9:12 Did you see the timetable?? 😭 2 → P#286 `chat-thread`
* Hauwa Yusuf 8:40 Sent a voice note → P#286 `chat-thread`
* Chidi Okafor Mon Thanks bro → P#286 `chat-thread`
* Tab bar: Home · Explore · Create · Chats · Campus

**Agent's note.** The app has this screen (“Swipe right on a chat”). Bring it to the design, state for state.

---
### P#276 · A#417 · `chats-search` · Chats · search results and nothing found
**NEW** · nothing in the app yet

**Purpose.** Searching looks at names, group names and message text. Results are grouped; no result says so kindly and offers a new chat.

**Design notes (interactions).**
* Result → opens at that message.
* New chat → New chat (119).

**Way in.** Tap from P#272 `chats-list` ([Search] Search).

**Controls and where they go.**
* New chat → P#284 `chat-new`

**Cross-references resolved.** “(119)” = P#284 `chat-new`

---
### P#277 · A#418 · `request-open` · Message request · read before you accept
**NEW** · nothing in the app yet

**Purpose.** Opening a request shows the messages without telling the sender it was read. Accept, Delete, Block and Report all live at the bottom.

**Design notes (interactions).**
* Accept → chat opens, sender gets ‘accepted’.
* Delete → request removed.
* Block / Report → confirm.
* Read receipts are off until accepted.

**Way in.** Tap from P#283 `chat-requests` ([X]).

**Controls and where they go.**
* Blessing Eze → P#278 `chat-info`
* [Phone] → P#328 `chat-call`
* Hi! I’m in your CSC 301 class, do you have the Week 5 slide… → P#322 `chat-reply`
* Sorry to message out of nowhere 🙏 → P#322 `chat-reply`
* Block → P#083 `block-confirm`
* Report → P#319 `chat-report`
* Accept → P#286 `chat-thread`
* Back / close → previous screen (1 control)

---
### P#278 · A#419 · `chat-info` · Chat info · one person
**REBUILD** · app match E-008 Person info (proposal)

**Purpose.** Tapping the header opens chat info, not the profile. Mute, media, starred, disappearing messages, block and report are all here; ‘View profile’ is one row.

**Design notes (interactions).**
* Media, links and files → Media screen.
* Starred messages → Starred.
* Mute → time picker (8 h / 1 week / always).
* Block / Report → confirm.
* View profile → Someone’s profile.

**Way in.** Tap from P#277 `request-open` (Blessing Eze), P#289 `msg-menu-mine` (Amina Bello), P#290 `msg-menu-other` (Amina Bello), P#291 `delete-msg` (Amina Bello), P#292 `msg-deleted` (Amina Bello), P#295 `reactions-all` (Amina Bello) +10 more.

**Controls and where they go.**
* Edit → toast "Edit contact"
* [Phone] Call → P#328 `chat-call`
* [Video] Video → P#328 `chat-call`
* [Search] Search → P#279 `chat-search-in`
* [BellOff] Mute → P#312 `mute-times`
* [Images] Media, links and files 48 [ChevronRight] → P#280 `chat-media`
* [Star] Starred messages 3 [ChevronRight] → P#281 `starred`
* [UserRound] View profile [ChevronRight] → P#462 `profile-other`
* [Lock] Chat privacy How this chat is protected [ChevronRigh… → P#320 `chat-privacy`
* [Ban] Block Amina → P#083 `block-confirm`
* [Flag] Report → P#319 `chat-report`
* Back / close → previous screen (1 control)

**Agent's note.** The app does this job in “Person info” with a different layout. Rebuild to the design.

---
### P#279 · A#420 · `chat-search-in` · Search inside one chat
**EXTEND** · app match E-022 Search inside this chat (proposal)

**Purpose.** A search bar sits over the thread, highlights every match and steps up and down through them with a counter.

**Design notes (interactions).**
* ↑ ↓ → previous / next match.
* Cancel → closes.
* Date jump → calendar.

**Way in.** Tap from P#278 `chat-info` ([Search] Search).

**Controls and where they go.**
* Did you see the timetable ?? 😭 → P#322 `chat-reply`
* yes!! Thursday 8am 9:12 [CheckCheck] → P#288 `chat-menu`
* New timetable is up on the portal → P#322 `chat-reply`
* Back / close → previous screen (1 control)

**Agent's note.** The app has this screen (“Search inside this chat”). Bring it to the design, state for state.

---
### P#280 · A#421 · `chat-media` · Chat info · media, links and files
**REBUILD** · app match E-003 File in a chat (proposal)

**Purpose.** Three tabs: a photo/video grid, links with previews, and files with size and date.

**Design notes (interactions).**
* Photo → viewer (photo-viewer).
* Link → ‘Leaving GSU Connect’.
* File → opens it.

**Way in.** Tap from P#278 `chat-info` ([Images] Media, links a…).

**Controls and where they go.**
* (avatar / icon) → P#298 `photo-viewer`
* [FileText] CSC 301 Week 5.pdf 2.4 MB · Mon → toast "Opening file…"
* [FileSpreadsheet] Timetable.xlsx 180 KB · Sun → toast "Opening file…"
* Back / close → previous screen (1 control)
* 3 local control(s) (chips, toggles, segments): state change only

**Scenarios (STATE-MATRIX, checked in round 2).** CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: Media tab with the photo/video grid AND the Files list underneath it. Not drawn: Links tab (link previews, 'Leaving GSU Connect' note). Build: Three exclusive tabs: Media = grid only; Links = previews; Files = the two file rows as drawn (D-027). Fault D-027. (1) media · (2) links · (3) files

**Agent's note.** Possible twin: “File in a chat”, matched by name. Confirm it by eye before building this row.

---
### P#281 · A#422 · `starred` · Starred messages
**REBUILD** · app match D-046 Starred (proposal)

**Purpose.** Messages you starred, across all chats, newest first. Tap to jump to the message in its chat.

**Design notes (interactions).**
* Tap → jumps to the message.
* Swipe → Unstar.

**Way in.** Tap from P#278 `chat-info` ([Star] Starred messages…).

**Controls and where they go.**
* Amina Bello Mon 9:12 [Star] Thursday 8am for CSC 301, bring… → P#286 `chat-thread`
* Hauwa Yusuf Sun 18:40 [Star] Reg portal opens at 10 tomorrow → P#286 `chat-thread`
* CSC 301 · Class Fri 14:02 [Star] Test is on Friday, chapter… → P#286 `chat-thread`
* Back / close → previous screen (1 control)

**Agent's note.** Possible twin: “Starred”, matched by name. Confirm it by eye before building this row.

---
### P#282 · A#117 · `chats-swipe` · Chats · swipe actions
**NEW** · nothing in the app yet · state: Gesture

**Purpose.** Swipe a row to reveal quick actions. Full swipe commits the first action with a haptic.

**Way in.** Tap from P#272 `chats-list` (Edit).

**Controls and where they go.**
* Amina Bello 9:14 [CheckCheck] we study together tonight? [P… → P#286 `chat-thread`
* [Trash] Delete → P#329 `chat-delete`
* Ibrahim Musa 9:02 Dr. Abdullahi: Assignment 2 due… 4 → P#286 `chat-thread`
* Sani Garba 8:40 Saturday, Faculty hall. DM me 1 → P#286 `chat-thread`
* Zainab Aliyu 8:12 ok see you there! → P#286 `chat-thread`
* Tab bar: Home · Explore · Create · Chats · Campus

---
### P#283 · A#118 · `chat-requests` · Message requests
**REBUILD** · app match D-056 Your message (proposal)

**Purpose.** Messages from non-connections wait here, so the inbox stays clean and safe. Preview without sender knowing.

**Way in.** Tap from P#272 `chats-list` ([Inbox] Requests 2).

**Controls and where they go.**
* Accept → P#286 `chat-thread`
* [X] → P#277 `request-open`
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus

**Agent's note.** Possible twin: “Your message”, matched by name. Confirm it by eye before building this row.

---
### P#284 · A#119 · `chat-new` · New chat
**EXTEND** · app match D-022 New chat (proposal) · state: Sheet

**Purpose.** Pick people or create a group. Suggested: class mates and recent moments viewers.

**Way in.** Tap from P#272 `chats-list` ([SquarePen]), P#276 `chats-search` (New chat), P#330 `chats-empty` (Start a chat), P#365 `book-detail` ([MessageCircle] Ask upl…), P#480 `card-scanned` ([MessageCircle] Message), P#524 `get-help` ([MessageCircle] Chat wi…).

**Controls and where they go.**
* [Users] New group [ChevronRight] → P#307 `group-pick`
* [BookOpen] New class group [ChevronRight] → P#309 `class-group-new`
* Amina Bello Mass Communication → P#286 `chat-thread`
* Ibrahim Musa Computer Science → P#286 `chat-thread`
* Hauwa Yusuf Nursing Science → P#286 `chat-thread`
* Sani Garba Economics → P#286 `chat-thread`
* Zainab Aliyu Law → P#286 `chat-thread`
* Back / close → previous screen (2 controls)
* Tab bar: Home · Explore · Create · Chats · Campus
* **REQUIRED (not drawn)** control containing “New group” → P#307 `group-pick`

**Agent's note.** The app has this screen (“New chat”). Bring it to the design, state for state.

---
### P#285 · A#120 · `group-new` · New group
**EXTEND** · app match D-026 New group (proposal)

**Purpose.** Name, photo and members. Choose Open (anyone from your department can join by link) or Invite-only. Creator becomes admin.

**Design notes (interactions).**
* Add members → People picker.
* Create → Group chat.
* Class groups are created automatically for each course.

**Way in.** Tap from P#194 `create-menu` ([Users] New group [Chev…).

**Controls and where they go.**
* Create group → P#325 `chat-group`
* Back / close → previous screen (1 control)

**Agent's note.** The app has this screen (“New group”). Bring it to the design, state for state.

---
### P#286 · A#121 · `chat-thread` · Chat thread
**NEW** · nothing in the app yet

**Purpose.** Clean bubbles with sent / delivered / read ticks, day separators, reactions and inline media. Fixes the scroll and ‘Latest’ jump issues of the current app.

**Design notes (interactions).**
* Swipe a bubble right → Reply.
* Long-press → Message menu.
* + → Attach. Mic → Voice note.
* Header avatar → Profile. Phone → Call.

**Way in.** Tap from P#201 `moment-reply-sent` (Open chat), P#227 `study-partners` (Connected), P#272 `chats-list` (Amina Bello 9:14 [Check…), P#272 `chats-list` (Sani Garba 8:40 Saturda…), P#272 `chats-list` (Zainab Aliyu 8:12 typin…), P#272 `chats-list` (Chidi Okafor Yesterday …) +32 more.

**Controls and where they go.**
* Amina Bello → P#462 `profile-other`
* [Phone] → P#328 `chat-call`
* Did you see the timetable?? 😭 → P#322 `chat-reply`
* yes!! Thursday 8am for CSC 301 9:12 [CheckCheck] → P#288 `chat-menu`
* Why do they hate us → P#322 `chat-reply`
* we study together tonight? 9:14 [CheckCheck] 😂 → P#288 `chat-menu`
* (avatar / icon) → P#322 `chat-reply`
* [Plus] → P#324 `chat-attach`
* [Mic] → P#323 `chat-voice`
* Back / close → previous screen (1 control)

---
### P#287 · A#122 · `chat-typing` · Chat · typing
**REBUILD** · app match D-035 Typing (proposal) · state: Keyboard

**Purpose.** Composer grows to 5 lines; send button replaces mic once text exists. Typing indicator shown to the other person.

**Way in.** **STATE** — Keyboard open; send replaces mic once text exists.

**Controls and where they go.**
* Amina Bello → P#462 `profile-other`
* [Phone] → P#328 `chat-call`
* Did you see the timetable?? 😭 → P#322 `chat-reply`
* yes!! Thursday 8am 9:12 [CheckCheck] → P#288 `chat-menu`
* 7pm at the library? → P#322 `chat-reply`
* Back / close → previous screen (1 control)

**Agent's note.** Possible twin: “Typing”, matched by name. Confirm it by eye before building this row.

---
### P#288 · A#123 · `chat-menu` · Message menu (long-press)
**NEW** · nothing in the app yet · state: Gesture

**Purpose.** iOS-style context menu: quick reaction bar plus Reply, Copy, Forward, Pin, Delete.

**Way in.** Tap from P#279 `chat-search-in` (yes!! Thursday 8am 9:12…), P#286 `chat-thread` (yes!! Thursday 8am for …), P#286 `chat-thread` (we study together tonig…), P#287 `chat-typing` (yes!! Thursday 8am 9:12…), P#289 `msg-menu-mine` (yes!! Thursday 8am 9:12…), P#290 `msg-menu-other` (yes!! Thursday 8am 9:12…) +17 more.

**Controls and where they go.**
* Amina Bello → P#462 `profile-other`
* [Phone] → P#328 `chat-call`
* Did you see the timetable?? 😭 → P#322 `chat-reply`
* Why do they hate us → P#322 `chat-reply`
* (avatar / icon) → P#322 `chat-reply`
* Back / close → previous screen (1 control)
* **REQUIRED (not drawn)** control containing “Forward” → P#294 `forward-pick`
* **REQUIRED (not drawn)** control containing “Delete” → P#291 `delete-msg`
* **REQUIRED (not drawn)** control containing “Reply” → P#322 `chat-reply`

---
### P#289 · A#423 · `msg-menu-mine` · Message menu · your message
**REBUILD** · app match D-039 Menu on the newest message (proposal) · state: Gesture

**Purpose.** Everything you can do with your own message: React, Reply, Copy, Forward, Star, Edit (15 min), Info, Pin, Delete.

**Design notes (interactions).**
* Edit → composer with the text, ‘Edited’ label after.
* Info → Message info (msg-info).
* Delete → Delete for me / everyone (delete-msg).
* Star → gold star on the bubble.

**Way in.** **GESTURE** — Long-press your own bubble. REPLACES chat-menu (D-013).

**Controls and where they go.**
* Amina Bello → P#278 `chat-info`
* [Phone] → P#328 `chat-call`
* Did you see the timetable?? 😭 → P#322 `chat-reply`
* yes!! Thursday 8am 9:12 [CheckCheck] → P#288 `chat-menu`
* [Plus] → P#324 `chat-attach`
* [Mic] → P#323 `chat-voice`
* Reply [Reply] → P#322 `chat-reply`
* Copy [Copy] → toast "Copied"
* Forward [Forward] → P#294 `forward-pick`
* Star [Star] → toast "Message starred"
* Edit [PenLine] → toast "Editing message"
* Info [Info] → P#293 `msg-info`
* Pin [Pin] → toast "Message pinned"
* Delete [Trash] → P#291 `delete-msg`
* Back / close → previous screen (1 control)

**Agent's note.** The app does this job in “Menu on the newest message” with a different layout. Rebuild to the design.

---
### P#290 · A#424 · `msg-menu-other` · Message menu · someone else’s message
**NEW** · nothing in the app yet · state: Gesture

**Purpose.** A different menu: no Edit, no Info. Report and Delete for me appear instead. Reactions row is the same.

**Design notes (interactions).**
* Report → Report a message.
* Delete for me → removes only on your phone.
* Reply, Copy, Forward, Star as usual.

**Way in.** **GESTURE** — Long-press someone else's bubble. REPLACES chat-menu (D-013).

**Controls and where they go.**
* Amina Bello → P#278 `chat-info`
* [Phone] → P#328 `chat-call`
* Did you see the timetable?? 😭 → P#322 `chat-reply`
* yes!! Thursday 8am 9:12 [CheckCheck] → P#288 `chat-menu`
* [Plus] → P#324 `chat-attach`
* [Mic] → P#323 `chat-voice`
* Reply [Reply] → P#322 `chat-reply`
* Copy [Copy] → toast "Copied"
* Forward [Forward] → P#294 `forward-pick`
* Star [Star] → toast "Message starred"
* Report [Flag] → P#319 `chat-report`
* Delete for me [Trash] → P#291 `delete-msg`
* Back / close → previous screen (1 control)

---
### P#291 · A#425 · `delete-msg` · Delete message · for me or for everyone
**REBUILD** · app match D-054 Delete for me (proposal) · state: Sheet

**Purpose.** Two honest choices. ‘For everyone’ is available for 2 days on your own messages and leaves a ‘This message was deleted’ bubble.

**Design notes (interactions).**
* Delete for everyone → bubble becomes ‘You deleted this message’.
* Delete for me → vanishes on your phone only.
* Cancel → closes.

**Way in.** Tap from P#289 `msg-menu-mine` (Delete [Trash]), P#290 `msg-menu-other` (Delete for me [Trash]).

**Controls and where they go.**
* Amina Bello → P#278 `chat-info`
* [Phone] → P#328 `chat-call`
* yes!! Thursday 8am 9:12 [CheckCheck] → P#288 `chat-menu`
* [Plus] → P#324 `chat-attach`
* [Mic] → P#323 `chat-voice`
* Delete for everyone → P#292 `msg-deleted`
* Delete for me → P#292 `msg-deleted`
* Back / close → previous screen (3 controls)

**Agent's note.** Possible twin: “Delete for me”, matched by name. Confirm it by eye before building this row.

---
### P#292 · A#426 · `msg-deleted` · Deleted message bubble
**NEW** · nothing in the app yet

**Purpose.** What remains after ‘Delete for everyone’: a quiet italic bubble, different for sender and receiver.

**Design notes (interactions).**
* Tap → nothing (can’t be restored).
* Receiver sees ‘This message was deleted’.

**Way in.** Tap from P#291 `delete-msg` (Delete for everyone), P#291 `delete-msg` (Delete for me).

**Controls and where they go.**
* Amina Bello → P#278 `chat-info`
* [Phone] → P#328 `chat-call`
* [Ban] You deleted this message → P#288 `chat-menu`
* [Ban] This message was deleted → P#322 `chat-reply`
* ok talk later 9:14 [CheckCheck] → P#288 `chat-menu`
* [Plus] → P#324 `chat-attach`
* [Mic] → P#323 `chat-voice`
* Back / close → previous screen (1 control)

---
### P#293 · A#427 · `msg-info` · Message info · who has read it
**REBUILD** · app match D-050 Message info (proposal)

**Purpose.** Delivered and read times for your message. In groups, a list of who has read it and who hasn’t.

**Design notes (interactions).**
* Read by → people list.
* Delivered to → remaining.
* Close → back.

**Way in.** Tap from P#289 `msg-menu-mine` (Info [Info]).

**Controls and where they go.**
* Back / close → previous screen (1 control)

**Agent's note.** Possible twin: “Message info”, matched by name. Confirm it by eye before building this row.

---
### P#294 · A#428 · `forward-pick` · Forward · choose chats
**NEW** · nothing in the app yet

**Purpose.** Pick up to five chats or groups, optionally add a note, then Send. A ‘Forwarded’ label shows on the message.

**Design notes (interactions).**
* Tick chats → Send (n).
* Search → filters.
* Sent → toast ‘Forwarded to 3 chats’.

**Way in.** Tap from P#289 `msg-menu-mine` (Forward [Forward]), P#290 `msg-menu-other` (Forward [Forward]).

**Controls and where they go.**
* Send to 3 chats → toast "Forwarded to 3 chats"
* Back / close → previous screen (1 control)

---
### P#295 · A#429 · `reactions-all` · Reactions · all emoji and who reacted
**REBUILD** · app match D-042 All reactions (proposal) · state: Sheet

**Purpose.** Tapping ‘+’ in the reaction bar shows every emoji; tapping a reaction under a bubble lists who reacted.

**Design notes (interactions).**
* Pick an emoji → reacts.
* Tap your own reaction → removes it.

**Way in.** **GESTURE** — The '+' in the reaction bar, or tap the reaction under a bubble.

**Controls and where they go.**
* Amina Bello → P#278 `chat-info`
* [Phone] → P#328 `chat-call`
* Did you see the timetable?? 😭 🔥 3 → P#322 `chat-reply`
* [Plus] → P#324 `chat-attach`
* [Mic] → P#323 `chat-voice`
* Back / close → previous screen (2 controls)
* 4 local control(s) (chips, toggles, segments): state change only

**Agent's note.** Possible twin: “All reactions”, matched by name. Confirm it by eye before building this row.

---
### P#296 · A#430 · `emoji-keyboard` · Emoji and sticker keyboard
**NEW** · nothing in the app yet · state: Keyboard

**Purpose.** The smiley opens emoji, GIFs are a later feature, stickers sit in the third tab. Recents first, search at the top.

**Design notes (interactions).**
* Emoji → types into composer.
* Stickers → sends immediately.
* ABC → back to letters.

**Way in.** **DOOR** — [WIRE] Smiley in the message field. Tap: Opens `emoji-keyboard` (replaces the system keyboard; tabs Emoji | GIF (later) | Stickers, Recents first). (15-door-controls.md #23; picture: docs/handoff/door-frames/chat-thread.jpg)

**Controls and where they go.**
* Amina Bello → P#278 `chat-info`
* [Phone] → P#328 `chat-call`
* Did you see the timetable?? 😭 → P#322 `chat-reply`
* yes!! Thursday 8am 9:12 [CheckCheck] → P#288 `chat-menu`
* Back / close → previous screen (1 control)

---
### P#297 · A#431 · `send-photo` · Send a photo or video · preview
**REBUILD** · app match D-076 Send photo (proposal) · always dark

**Purpose.** After choosing: swipe through up to 10, add a caption, draw or crop, and choose Send once or View once. A progress ring shows on each thumb.

**Design notes (interactions).**
* View once → ① badge; disappears after opened.
* Caption → text under the media.
* Send → bubble with progress ring.

**Way in.** **INTENDED** — The wiring table already names it: on chat-attach the control 'Photos' goes here. The drawing shows that control without the tap. Build the tap.

**Controls and where they go.**
* [ArrowUp] → P#286 `chat-thread`
* Back / close → previous screen (1 control)

**Agent's note.** Possible twin: “Send photo”, matched by name. Confirm it by eye before building this row.

---
### P#298 · A#432 · `photo-viewer` · Open a photo, video or view-once photo
**REBUILD** · app match E-005 View-once photo (proposal) · always dark

**Purpose.** A full-screen viewer with pinch to zoom, save and forward. View-once photos open once, can’t be saved, and notify the sender if a screenshot is taken.

**Design notes (interactions).**
* Swipe down → close.
* Save / Forward (not on view-once).
* View-once opened → ‘Opened’ in the chat.

**Way in.** Tap from P#280 `chat-media`.

**Controls and where they go.**
* Back / close → previous screen (1 control)

**Agent's note.** The app does this job in “View-once photo” with a different layout. Rebuild to the design.

---
### P#299 · A#433 · `send-file-loc` · Files and location in the chat
**REBUILD** · app match E-003 File in a chat (proposal)

**Purpose.** Files show an icon, name, size and a progress ring while sending. A shared place shows a mini map card with ‘Directions’.

**Design notes (interactions).**
* File bubble → opens.
* Location card → Campus map (151).
* Sending progress → ring; failure shows ‘Not sent’.

**Way in.** **INTENDED** — The wiring table already names it: on chat-attach the control 'Location' goes here. The drawing shows that control without the tap. Build the tap.

**Controls and where they go.**
* Amina Bello → P#278 `chat-info`
* [Phone] → P#328 `chat-call`
* [FileText] CSC301_Week5.pdf 2.4 MB · PDF → P#288 `chat-menu`
* [MapPin] Main Gate Directions → → P#322 `chat-reply`
* [MapPin] Main Gate Directions → → P#374 `campus-map`
* [Plus] → P#324 `chat-attach`
* [Mic] → P#323 `chat-voice`
* Back / close → previous screen (1 control)

**Cross-references resolved.** “(151)” = P#374 `campus-map`

**Agent's note.** The app does this job in “File in a chat” with a different layout. Rebuild to the design.

---
### P#300 · A#434 · `chat-poll-make` · Poll in a chat · make and vote
**NEW** · nothing in the app yet · state: Sheet

**Purpose.** From the + menu: a question and up to 6 options, one or many answers, anonymous or not. Votes update live in the bubble.

**Design notes (interactions).**
* Create → poll bubble.
* Tap an option → vote.
* End poll → result frozen.

**Way in.** **INTENDED** — The wiring table already names it: on chat-attach the control 'Poll' goes here. The drawing shows that control without the tap. Build the tap.

**Controls and where they go.**
* Amina Bello → P#278 `chat-info`
* [Phone] → P#328 `chat-call`
* [Plus] → P#324 `chat-attach`
* [Mic] → P#323 `chat-voice`
* Send poll → P#286 `chat-thread`
* Back / close → previous screen (2 controls)
* 1 local control(s) (chips, toggles, segments): state change only

---
### P#301 · A#435 · `chat-contact-event` · Contact and event in a chat
**NEW** · nothing in the app yet

**Purpose.** The app can send both: a contact card with Save and Message, and an event card with Going and Add to calendar. Both are in the + menu.

**Design notes (interactions).**
* Contact → Save to phone / View profile.
* Event → Event detail (179).

**Way in.** **INTENDED** — The wiring table already names it: on chat-attach the control 'Contact' goes here. The drawing shows that control without the tap. Build the tap.

**Controls and where they go.**
* Amina Bello → P#278 `chat-info`
* [Phone] → P#328 `chat-call`
* Hauwa Yusuf Nursing 400L View Save → P#288 `chat-menu`
* Faculty Week Night Sat 14 Mar · 7 PM · Main Auditorium Goin… → P#322 `chat-reply`
* Faculty Week Night Sat 14 Mar · 7 PM · Main Auditorium Goin… → P#435 `event-detail`
* [Plus] → P#324 `chat-attach`
* [Mic] → P#323 `chat-voice`
* Back / close → previous screen (1 control)

**Cross-references resolved.** “(179)” = P#435 `event-detail`

---
### P#302 · A#436 · `voice-locked` · Voice note · locked, listen first, playing
**REBUILD** · app match D-087 Voice note playing (proposal)

**Purpose.** Slide up to lock (hands-free), then Stop to listen before sending, with speed and a view-once toggle. In the bubble it plays with a waveform and 1× / 1.5× / 2×.

**Design notes (interactions).**
* Lock → recording continues without holding.
* Stop → preview with Send / Delete.
* Speed chip in the bubble.
* View once → ① on the send button.

**Way in.** **GESTURE** — Hold the mic, slide up to lock; Stop to listen; then send.

**Controls and where they go.**
* Amina Bello → P#278 `chat-info`
* [Phone] → P#328 `chat-call`
* [Play] 1.5× → P#288 `chat-menu`
* Back / close → previous screen (1 control)

**Scenarios (STATE-MATRIX).** Three recording states of the composer. (1) Locked (hands-free) · (2) Listen first (speed, view-once) · (3) Playing

**Agent's note.** Possible twin: “Voice note playing”, matched by name. Confirm it by eye before building this row.

---
### P#303 · A#437 · `bubble-types` · Bubbles · reply, forwarded, edited and link
**NEW** · nothing in the app yet

**Purpose.** Each variation has its own small header: a quoted reply bar, ‘Forwarded’, ‘Edited’ label, and a link preview card.

**Design notes (interactions).**
* Tap a quote → jumps to the original.
* Edited → shows time of edit.
* Link card → ‘Leaving GSU Connect’.

**Way in.** **VARIANT** — Reply, forwarded, edited and link bubble looks.

**Controls and where they go.**
* Amina Bello → P#278 `chat-info`
* [Phone] → P#328 `chat-call`
* Amina: Did you see the timetable? yes!! Thursday 8am → P#322 `chat-reply`
* Amina: Did you see the timetable? Thursday 8am 9:12 [CheckC… → P#288 `chat-menu`
* [Forward] Forwarded Convocation rehearsal at 4, don’t be la… → P#322 `chat-reply`
* See you in the library 9:13 · Edited [CheckCheck] → P#288 `chat-menu`
* TETFund scholarship 2026/27 tetfund.gov.ng → P#322 `chat-reply`
* TETFund scholarship 2026/27 tetfund.gov.ng → P#126 `leaving-app`
* [Plus] → P#324 `chat-attach`
* [Mic] → P#323 `chat-voice`
* Back / close → previous screen (1 control)

**Scenarios (VARIANT-SET).** Four bubble headers. (1) Quoted reply · (2) Forwarded · (3) Edited · (4) Link preview

---
### P#304 · A#438 · `msg-not-sent` · Message not sent
**REBUILD** · app match D-036 Sent (proposal) · state: Error

**Purpose.** A red ‘!’ on the bubble. Tap it to Try again or Delete. Offline messages wait with a clock and send by themselves when the network returns.

**Design notes (interactions).**
* Try again → resend.
* Delete → removes it.
* Offline → clock icon, ‘Waiting for network’ banner.

**Way in.** **STATE** — Red '!' on a bubble. Tap: Try again or Delete.

**Controls and where they go.**
* Amina Bello → P#278 `chat-info`
* [Phone] → P#328 `chat-call`
* Did you see the timetable?? 😭 → P#322 `chat-reply`
* Try again → toast "Retrying…"
* Delete → toast "Message deleted"
* [Plus] → P#324 `chat-attach`
* [Mic] → P#323 `chat-voice`
* Back / close → previous screen (1 control)

**Agent's note.** Possible twin: “Sent”, matched by name. Confirm it by eye before building this row.

---
### P#305 · A#439 · `chat-new-msgs` · New messages line, ‘Latest’ button and loading older messages
**NEW** · nothing in the app yet

**Purpose.** A line marks where you stopped reading. A floating ‘↓ 12’ button jumps to the latest. Scrolling to the top shows a small loader for older messages.

**Design notes (interactions).**
* Line → disappears after you read.
* ↓ button → scrolls to the bottom.
* Top spinner → loads 50 older.

**Way in.** **STATE** — New-messages line, 'v 12' Latest button and older-messages loading.

**Controls and where they go.**
* Amina Bello → P#278 `chat-info`
* [Phone] → P#328 `chat-call`
* Did you see the timetable?? 😭 → P#322 `chat-reply`
* yes!! Thursday 8am 9:12 [CheckCheck] → P#288 `chat-menu`
* Library 7pm? → P#322 `chat-reply`
* Bring snacks 🍿 → P#322 `chat-reply`
* [ChevronsDown] 12 → toast "Jumped to latest"
* [Plus] → P#324 `chat-attach`
* [Mic] → P#323 `chat-voice`
* Back / close → previous screen (1 control)

**Scenarios (STATE-MATRIX).** Three scroll states. (1) New messages line · (2) Latest button (v 12) · (3) Loading older

---
### P#306 · A#440 · `group-mention` · Group · mention someone
**NEW** · nothing in the app yet · state: Keyboard

**Purpose.** Typing @ lists members; mentioned people get a notification even if the group is muted (unless fully muted).

**Design notes (interactions).**
* Tap a member → inserts @name highlighted.
* Mentions only mode → Chat notifications (214).

**Way in.** **STATE** — Keyboard state when typing @ in a group.

**Controls and where they go.**
* HB Hostel B · Girls → P#326 `group-info`
* [Phone] → P#328 `chat-call`
* Who’s bringing the iron tonight? → P#322 `chat-reply`
* Back / close → previous screen (1 control)

**Cross-references resolved.** “(214)” = P#508 `settings-notifs-chats`

---
### P#307 · A#441 · `group-pick` · New group · choose people
**REBUILD** · app match D-026 New group (proposal)

**Purpose.** Step 1 of 2: pick at least two people from your connections; chosen people appear as chips on top.

**Design notes (interactions).**
* Tick people → chips.
* Next → Group name, photo and who can join.
* Search → connections first.

**Way in.** Tap from P#284 `chat-new` ([Users] New group [Chev…), P#310 `group-info-edit` ([UserPlus] Add people […).

**Controls and where they go.**
* Next → P#308 `group-setup`
* Back / close → previous screen (1 control)

**Agent's note.** Possible twin: “New group”, matched by name. Confirm it by eye before building this row.

---
### P#308 · A#442 · `group-setup` · New group · name, photo and who can join
**NEW** · nothing in the app yet

**Purpose.** Step 2: group name, photo, description and the rules: who can add people, who can write, and whether there’s an invite link.

**Design notes (interactions).**
* Create → the new group chat opens (127).
* Who can add → Admins only / Everyone.
* Invite link → shareable link or QR.

**Way in.** Tap from P#307 `group-pick` (Next), P#310 `group-info-edit` (Edit).

**Controls and where they go.**
* Create → P#325 `chat-group`
* Back / close → previous screen (1 control)
* 4 local control(s) (chips, toggles, segments): state change only

**Scenarios (ONE, checked in round 2).** CHECKED against the frame (round 2) -> **ONE**. Drawn: One form: photo, name, description, Who can add people, Who can write, Invite link switch, people already picked. Not drawn: Nothing; it is a single screen. Build: One route. Create -> the new group chat. Rows open small pickers (Admins / Everyone). (1) name · (2) photo · (3) who can join

**Cross-references resolved.** “(127)” = P#325 `chat-group`

---
### P#309 · A#443 · `class-group-new` · New class group
**REBUILD** · app match D-026 New group (proposal)

**Purpose.** ‘New class group’ lets a class rep or lecturer create an official room for a course. Members are added by course registration plus an invite link.

**Design notes (interactions).**
* Pick course → CSC 301.
* Create → class room opens (129).
* Only class reps and lecturers see this button.

**Way in.** Tap from P#284 `chat-new` ([BookOpen] New class gr…).

**Controls and where they go.**
* Create class group → P#327 `chat-course`
* Back / close → previous screen (1 control)
* 3 local control(s) (chips, toggles, segments): state change only

**Cross-references resolved.** “(129)” = P#327 `chat-course`

**Agent's note.** The app does this job in “New group” with a different layout. Rebuild to the design.

---
### P#310 · A#444 · `group-info-edit` · Group info · edit, add people, member menu and mute time
**NEW** · nothing in the app yet

**Purpose.** The rest of group info: edit name and photo, add people, tap a member for Make admin / Remove, who can write, and mute for 8 hours, 1 week or always.

**Design notes (interactions).**
* Edit → name and photo.
* Member row → Make admin · Remove · Message.
* Who can write → admins only or all.
* Mute → time picker.

**Way in.** Tap from P#326 `group-info` (Edit).

**Controls and where they go.**
* Edit → P#308 `group-setup`
* [UserPlus] Add people [ChevronRight] → P#307 `group-pick`
* [BellOff] Mute Off [ChevronRight] → P#312 `mute-times`
* Hauwa Yusuf Admin [Ellipsis] → P#311 `group-member-menu`
* Zainab Aliyu Law [Ellipsis] → P#311 `group-member-menu`
* Blessing Eze Accounting [Ellipsis] → P#311 `group-member-menu`
* [LogOut] Leave group → P#313 `leave-group`
* Back / close → previous screen (1 control)
* 1 local control(s) (chips, toggles, segments): state change only

**Scenarios (STATE-MATRIX, checked in round 2).** CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: Group info: avatar, Add people, Mute, Who can write, members with '...', Leave group, Edit top right. Not drawn: Edit mode (name and photo), add-people picker, member sheet (Make admin, Remove, Message), mute time picker (8 hours, 1 week, always). Build: Group info is the base; each row opens a sheet; Edit turns name and photo into fields with Save/Cancel. Admin-only rows are hidden for members. (1) edit · (2) add people · (3) member menu · (4) mute time

---
### P#311 · A#445 · `group-member-menu` · Group · member menu
**NEW** · nothing in the app yet · state: Sheet

**Purpose.** Admins see Make admin and Remove; everyone sees Message and View profile.

**Design notes (interactions).**
* Make admin → toast.
* Remove from group → confirm.
* Message → Chat thread.

**Way in.** Tap from P#310 `group-info-edit` (Hauwa Yusuf Admin [Elli…), P#310 `group-info-edit` (Zainab Aliyu Law [Ellip…), P#310 `group-info-edit` (Blessing Eze Accounting…), P#326 `group-info` (Zainab Aliyu Law Admin), P#326 `group-info` (Chidi Okafor Biochemist…), P#326 `group-info` (Blessing Eze Accounting) +1 more.

**Controls and where they go.**
* [MessageCircle] Message → P#286 `chat-thread`
* [UserRound] View profile → P#462 `profile-other`
* [ShieldPlus] Make group admin → toast "Zainab is now an admin"
* [UserMinus] Remove from group → toast "Removed from group"
* Back / close → previous screen (1 control)

---
### P#312 · A#446 · `mute-times` · Mute · choose how long
**NEW** · nothing in the app yet · state: Sheet

**Purpose.** Same picker for a person, a group or a class room: 8 hours, 1 week or always. Mentions can still get through.

**Design notes (interactions).**
* Pick a time → toast ‘Muted for 8 hours’.
* ‘Allow mentions’ keeps @you alerts.

**Way in.** Tap from P#278 `chat-info` ([BellOff] Mute), P#310 `group-info-edit` ([BellOff] Mute Off [Che…), P#545 `chat-notifs-one` ([BellOff] Mute 8 hours …).

**Controls and where they go.**
* 8 hours → toast "Muted for 8 hours"
* 1 week → toast "Muted for 1 week"
* Always → toast "Muted"
* Back / close → previous screen (1 control)
* 1 local control(s) (chips, toggles, segments): state change only

---
### P#313 · A#447 · `leave-group` · Leave group · confirm
**EXTEND** · app match E-035 Leave group · confirm (proposal) · state: Confirm

**Purpose.** Leaving removes you and posts ‘Hauwa left’. Class rooms can’t be left: the button is replaced by an explanation.

**Design notes (interactions).**
* Leave → toast, back to Chats.
* Class rooms: ‘You’re in this room because you registered CSC 301’.

**Way in.** Tap from P#310 `group-info-edit` ([LogOut] Leave group), P#326 `group-info` (Leave group).

**Controls and where they go.**
* Leave → P#272 `chats-list`
* Back / close → previous screen (1 control)

**Agent's note.** The app has this screen (“Leave group · confirm”). Bring it to the design, state for state.

---
### P#314 · A#448 · `join-class-room` · Course rooms · how students get in
**NEW** · nothing in the app yet

**Purpose.** Decision: students are put in automatically from the courses they registered (Fill my feed · step 1). If a course is missing, they can join with the class rep’s link or request to join.

**Design notes (interactions).**
* Request to join → class rep approves (285).
* Already in? Courses filter in Chats (chats-unread).
* Rooms made by course can’t be left.

**Way in.** Tap from P#327 `chat-course` ([Info]).

**Controls and where they go.**
* Request → toast "Request sent to the class rep"
* Back / close → previous screen (1 control)

**Cross-references resolved.** “(285)” = P#644 `classrep-home`

---
### P#315 · A#449 · `official-channel` · Official channel · office writes, students read
**NEW** · nothing in the app yet

**Purpose.** Registry, Bursary and faculty offices post here. Students can react and mute, but not reply publicly. Questions go to the office’s inbox.

**Design notes (interactions).**
* Ask a question → Message the office.
* React → one of 5 safe reactions.
* Mute → keeps official notices in the Notices tab.

**Way in.** Tap from P#349 `notices-list` ([Megaphone] Official ch…), P#620 `mgmt-channel-sent` (View as students see it).

**Controls and where they go.**
* Ask a question → P#286 `chat-thread`
* Back / close → previous screen (1 control)

---
### P#316 · A#450 · `class-chat-extras` · Class chat · info, ‘Seen by’ list and pinned message
**NEW** · nothing in the app yet

**Purpose.** The class room’s info button opens course info; ‘Seen by 62’ opens a list; the pinned message expands and the rep can unpin.

**Design notes (interactions).**
* Seen by → list with names.
* Pinned → full text, Unpin (admins).
* Info → course page (137).

**Way in.** **DOOR** — [WIRE] Three drawn controls: header info, 'Seen by 62', pinned banner. Tap: info -> `class-chat-extras` (course info); 'Seen by 62' -> list sheet; banner -> scroll to the message, long-press on banner (rep only) -> Unpin. (15-door-controls.md #24; picture: docs/handoff/door-frames/chat-course.jpg)

**Controls and where they go.**
* [Info] → P#347 `class-detail`
* Back / close → previous screen (1 control)

**Scenarios (SEPARATE).** Three different surfaces in one frame. Split. (1) Course info sheet · (2) Seen-by list · (3) Pinned message

**Cross-references resolved.** “(137)” = P#347 `class-detail`

---
### P#317 · A#451 · `chat-blocked` · Blocked chat · cannot write
**REBUILD** · app match E-018 Blocked chat (proposal) · state: Blocked

**Purpose.** A blocked chat keeps its history but the composer is replaced by one line and an Unblock button.

**Design notes (interactions).**
* Unblock → composer returns.
* Blocked people can’t see you online or your posts.

**Way in.** **STATE** — Chat with someone you blocked: composer replaced by Unblock.

**Controls and where they go.**
* Amina Bello → P#278 `chat-info`
* [Phone] → P#328 `chat-call`
* Did you see the timetable?? 😭 → P#322 `chat-reply`
* yes!! Thursday 8am 9:12 [CheckCheck] → P#288 `chat-menu`
* Unblock → toast "Amina unblocked"
* Back / close → previous screen (1 control)

**Agent's note.** Possible twin: “Blocked chat”, matched by name. Confirm it by eye before building this row.

---
### P#318 · A#452 · `cant-message` · You can’t message this person
**NEW** · nothing in the app yet

**Purpose.** Two reasons, two honest lines: you’re under 18 and they only accept connections, or they accept messages only from people they’re connected to.

**Design notes (interactions).**
* Connect → sends a connect request.
* Learn why → Privacy settings.
* Under-18 rule can’t be bypassed.

**Way in.** **TRIGGER** — Pressing Message on a person who does not accept it (under-18 rule or privacy). Modal over the previous screen.

**Controls and where they go.**
* [UserPlus] Connect with Maryam → P#463 `profile-private`
* Why can’t I message? → P#504 `settings-privacy`
* Back / close → previous screen (1 control)

---
### P#319 · A#453 · `chat-report` · Report a person, a message or a group
**REBUILD** · app match D-051 Report message (proposal)

**Purpose.** Choose a reason, optionally include the last 5 messages (they’re attached for the reviewers only), and the person isn’t told.

**Design notes (interactions).**
* Reasons → same list as posts.
* Include last 5 messages → on by default.
* Also block → optional.

**Way in.** Tap from P#277 `request-open` (Report), P#278 `chat-info` ([Flag] Report), P#290 `msg-menu-other` (Report [Flag]), P#332 `anon-chat-thread` ([Ellipsis]), P#456 `person-menu` ([Flag] Report [ChevronR…).

**Controls and where they go.**
* Harassment or bullying [ChevronRight] → P#112 `report-details`
* Threats or violence [ChevronRight] → P#112 `report-details`
* Sexual content [ChevronRight] → P#112 `report-details`
* Scam or fake account [ChevronRight] → P#112 `report-details`
* Spam [ChevronRight] → P#112 `report-details`
* Something else [ChevronRight] → P#112 `report-details`
* Back / close → previous screen (1 control)
* 1 local control(s) (chips, toggles, segments): state change only

**Agent's note.** Possible twin: “Report message”, matched by name. Confirm it by eye before building this row.

---
### P#320 · A#454 · `chat-privacy` · Chat privacy · not end-to-end encrypted
**NEW** · nothing in the app yet

**Purpose.** An honest page, linked from Chat info and Privacy settings: messages are encrypted in transit and at rest, but are not end-to-end, and what moderators can see when a message is reported.

**Design notes (interactions).**
* Read the Privacy policy → Privacy.
* Report process → How moderation works (221).
* Disappearing messages are a later feature.

**Way in.** Tap from P#278 `chat-info` ([Lock] Chat privacy How…).

**Controls and where they go.**
* Read the privacy policy → → P#530 `legal-privacy`
* Back / close → previous screen (1 control)

**Cross-references resolved.** “(221)” = P#516 `settings-safety`

---
### P#321 · A#455 · `chat-empty-fail` · New chat with no messages, and chat didn’t load
**NEW** · nothing in the app yet · state: Empty + Error

**Purpose.** A first-message prompt with quick starters, and a failed-load card that keeps the header usable.

**Design notes (interactions).**
* Starter chips → fills the composer.
* Try again → reloads.

**Way in.** **STATE** — New chat with no messages (starters) or the load failed.

**Controls and where they go.**
* Blessing Eze → P#278 `chat-info`
* [Phone] → P#328 `chat-call`
* Try again → toast "Loading…"
* [Plus] → P#324 `chat-attach`
* [Mic] → P#323 `chat-voice`
* Back / close → previous screen (1 control)
* 3 local control(s) (chips, toggles, segments): state change only

**Scenarios (STATE-MATRIX).** Two states of chat-thread. (1) New chat, no messages (starters) · (2) Chat did not load

---
### P#322 · A#124 · `chat-reply` · Swipe to reply
**REBUILD** · app match D-063 Swipe to reply · mid-swipe (proposal) · state: Gesture

**Purpose.** Swipe a bubble to the right; reply arrow pops with a light haptic and the quoted message pins above the composer.

**Way in.** Tap from P#277 `request-open` (Hi! I’m in your CSC 301…), P#277 `request-open` (Sorry to message out of…), P#279 `chat-search-in` (Did you see the timetab…), P#279 `chat-search-in` (New timetable is up on …), P#286 `chat-thread` (Did you see the timetab…), P#286 `chat-thread` (Why do they hate us) +31 more.

**Controls and where they go.**
* Amina Bello → P#462 `profile-other`
* [Phone] → P#328 `chat-call`
* yes!! Thursday 8am 9:12 [CheckCheck] → P#288 `chat-menu`
* Back / close → previous screen (1 control)

**Agent's note.** The app does this job in “Swipe to reply · mid-swipe” with a different layout. Rebuild to the design.

---
### P#323 · A#125 · `chat-voice` · Voice note recording
**NEW** · nothing in the app yet · state: Recording

**Purpose.** Hold the mic: live waveform, timer, slide left to cancel, slide up to lock hands-free.

**Way in.** Tap from P#286 `chat-thread` ([Mic]), P#289 `msg-menu-mine` ([Mic]), P#290 `msg-menu-other` ([Mic]), P#291 `delete-msg` ([Mic]), P#292 `msg-deleted` ([Mic]), P#295 `reactions-all` ([Mic]) +10 more.

**Controls and where they go.**
* Amina Bello → P#462 `profile-other`
* [Phone] → P#328 `chat-call`
* Did you see the timetable?? 😭 → P#322 `chat-reply`
* yes!! Thursday 8am for CSC 301 9:12 [CheckCheck] → P#288 `chat-menu`
* Why do they hate us → P#322 `chat-reply`
* Back / close → previous screen (1 control)

---
### P#324 · A#126 · `chat-attach` · Attach menu
**EXTEND** · app match D-068 Attach menu (proposal) · state: Sheet

**Purpose.** Photo, camera, document, location, poll and sticker in a clean 3-column grid.

**Way in.** Tap from P#286 `chat-thread` ([Plus]), P#289 `msg-menu-mine` ([Plus]), P#290 `msg-menu-other` ([Plus]), P#291 `delete-msg` ([Plus]), P#292 `msg-deleted` ([Plus]), P#295 `reactions-all` ([Plus]) +9 more.

**Controls and where they go.**
* Amina Bello → P#462 `profile-other`
* [Phone] → P#328 `chat-call`
* Did you see the timetable?? 😭 → P#322 `chat-reply`
* yes!! Thursday 8am for CSC 301 9:12 [CheckCheck] → P#288 `chat-menu`
* Why do they hate us → P#322 `chat-reply`
* we study together tonight? 9:14 [CheckCheck] 😂 → P#288 `chat-menu`
* (avatar / icon) → P#322 `chat-reply`
* [Mic] → P#323 `chat-voice`
* Back / close → previous screen (2 controls)
* **REQUIRED (not drawn)** control containing “Poll” → P#300 `chat-poll-make`
* **REQUIRED (not drawn)** control containing “Contact” → P#301 `chat-contact-event`
* **REQUIRED (not drawn)** control containing “Event” → P#301 `chat-contact-event`
* **REQUIRED (not drawn)** control containing “Location” → P#299 `send-file-loc`
* **REQUIRED (not drawn)** control containing “Document” → P#299 `send-file-loc`
* **REQUIRED (not drawn)** control containing “Photos” → P#297 `send-photo`
* **REQUIRED (not drawn)** control containing “Camera” → P#297 `send-photo`

**Agent's note.** The app has this screen (“Attach menu”). Bring it to the design, state for state.

---
### P#325 · A#127 · `chat-group` · Group chat
**NEW** · nothing in the app yet

**Purpose.** Sender names and colours in groups, join/leave system messages and an @mention highlight.

**Way in.** Tap from P#272 `chats-list` (Hostel B · Girls [BellO…), P#285 `group-new` (Create group), P#308 `group-setup` (Create), P#436 `event-going` ([MessagesSquare] Open e…).

**Controls and where they go.**
* Hostel B · Girls → P#326 `group-info`
* thank you!! coming now 🏃🏽‍♀️ 2:10 [CheckCheck] → P#288 `chat-menu`
* [Plus] → P#324 `chat-attach`
* [Mic] → P#323 `chat-voice`
* Back / close → previous screen (1 control)

---
### P#326 · A#128 · `group-info` · Group info
**EXTEND** · app match E-030 Group info (proposal)

**Purpose.** Members with role badges, media, mute, leave and report. Admins can add people and set who can post.

**Way in.** Tap from P#306 `group-mention` (HB Hostel B · Girls), P#325 `chat-group` (Hostel B · Girls), P#644 `classrep-home` ([ShieldExclamationPoint…).

**Controls and where they go.**
* Edit → P#310 `group-info-edit`
* Zainab Aliyu Law Admin → P#311 `group-member-menu`
* Chidi Okafor Biochemistry → P#311 `group-member-menu`
* Blessing Eze Accounting → P#311 `group-member-menu`
* Maryam Isa Microbiology → P#311 `group-member-menu`
* Leave group → P#313 `leave-group`
* Back / close → previous screen (1 control)
* **REQUIRED (not drawn)** control containing “Mute” → P#312 `mute-times`
* **REQUIRED (not drawn)** control containing “Add” → P#307 `group-pick`

**Agent's note.** The app has this screen (“Group info”). Bring it to the design, state for state.

---
### P#327 · A#129 · `chat-course` · Course group · CSC 301
**NEW** · nothing in the app yet

**Purpose.** Class channels with role badges (Lecturer, Class rep), a pinned announcement and a read-count on lecturer posts.

**Design notes (interactions).**
* Pinned bar → full announcement.
* ‘Seen by 62’ → read list for lecturer.

**Way in.** Tap from P#231 `course-page` ([MessagesSquare] Class …), P#272 `chats-list` (CSC 301 · Class group 9…), P#309 `class-group-new` (Create class group), P#344 `deadline-detail` ([MessagesSquare] Discus…), P#347 `class-detail` (Class chat), P#351 `notice-actions` ([MessagesSquare] Talk a…) +2 more.

**Controls and where they go.**
* [Info] → P#314 `join-class-room`
* [Plus] → P#324 `chat-attach`
* [Mic] → P#323 `chat-voice`
* Back / close → previous screen (1 control)

---
### P#328 · A#130 · `chat-call` · Voice call
**NEW** · nothing in the app yet · always dark

**Purpose.** One-to-one voice calls (feature-flagged). Large avatar, mute / speaker / end controls within thumb reach.

**Way in.** Tap from P#277 `request-open` ([Phone]), P#278 `chat-info` ([Phone] Call), P#278 `chat-info` ([Video] Video), P#286 `chat-thread` ([Phone]), P#287 `chat-typing` ([Phone]), P#288 `chat-menu` ([Phone]) +23 more.

**Controls and where they go.**
* [PhoneOff] → P#286 `chat-thread`
* **REQUIRED (not drawn)** control containing “Video” → P#338 `video-call`

---
### P#329 · A#131 · `chat-delete` · Delete conversation
**NEW** · nothing in the app yet · state: Alert

**Purpose.** Clear confirmation: deleting removes the chat only for you.

**Way in.** Tap from P#282 `chats-swipe` ([Trash] Delete).

**Controls and where they go.**
* Amina Bello 9:14 [CheckCheck] we study together tonight? → P#286 `chat-thread`
* [MessageCircle] Chats 3 → P#272 `chats-list`
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus

---
### P#330 · A#132 · `chats-empty` · Chats · empty
**NEW** · nothing in the app yet · state: Empty

**Purpose.** First-run empty inbox nudges the first message.

**Way in.** **STATE** — First-run inbox. CTA -> chat-new.

**Controls and where they go.**
* Start a chat → P#284 `chat-new`
* Tab bar: Home · Explore · Create · Chats · Campus

---
### P#331 · A#610 · `anon-chat-start` · Anonymous chat · start
**FLAG** · switch `anonymous_chat` (dark at launch) · state: Sheet

**Purpose.** Reached from ‘Reply privately’ on an anonymous gist. Both people get a random nickname for this chat only; neither sees the other’s name.

**Design notes (interactions).**
* Start anonymous chat → Anonymous chat.
* Not now → closes.
* Learn how anonymity works → explainer.

**Way in.** Tap from P#133 `gist-menu-other` ([MessageCircleMore] Rep…).

**Controls and where they go.**
* Start anonymous chat → P#332 `anon-chat-thread`
* How anonymity works → P#149 `pulse-explainer`
* Back / close → previous screen (1 control)

---
### P#332 · A#611 · `anon-chat-thread` · Anonymous chat · thread
**FLAG** · switch `anonymous_chat` (dark at launch)

**Purpose.** Looks different from a normal chat on purpose: indigo bubbles, a mask label and nicknames. No profile, no calls, no photos until both agree to reveal.

**Design notes (interactions).**
* Header mask → Anonymous chat info.
* Three dots → End chat, Report, Reveal who I am (both must agree).
* Photos, voice and calls are off.
* Links are blocked.

**Way in.** Tap from P#331 `anon-chat-start` (Start anonymous chat).

**Controls and where they go.**
* [Ellipsis] → P#319 `chat-report`
* [ArrowUp] → toast "Sent"
* Back / close → previous screen (1 control)

---
### P#336 · A#458 · `call-incoming` · Call · incoming, ringing, missed, ended
**FLAG** · switch `voice_calls` (dark at launch) · state: Off at launch · always dark

**Purpose.** Calls are off at launch (feature flag) but the screens are designed: full-screen incoming call, ringing, no answer, missed, failed and ended.

**Design notes (interactions).**
* Accept / Decline.
* Message → decline with a quick reply.
* Missed → shows in the call list and Chats.
* Off at launch: the call and video buttons are hidden.

**Way in.** **FLAGOFF** — Incoming call. BEHIND SWITCH voice_calls (dark). Opened by a call push; hide the call-list door when dark.

**Controls and where they go.**
* [PhoneOff] → P#272 `chats-list`
* [Phone] → P#328 `chat-call`

**Scenarios (SEPARATE).** Four call screens. Split into four frames (switch voice_calls). (1) Incoming · (2) Ringing (outgoing) · (3) Missed · (4) Ended

---
### P#337 · A#459 · `call-list` · Calls · list, missed and failed
**FLAG** · switch `voice_calls` (dark at launch) · state: Off at launch

**Purpose.** The Calls tab inside Chats: missed in red, outgoing and incoming with duration, failed with a retry.

**Design notes (interactions).**
* Tap a row → call again.
* ⓘ → Chat info.

**Way in.** Tap from P#272 `chats-list` ([Phone]).

**Controls and where they go.**
* Amina Bello [PhoneMissed] Missed [Phone] → P#328 `chat-call`
* Hauwa Yusuf [PhoneOutgoing] Outgoing · 12 min [Phone] → P#328 `chat-call`
* Chidi Okafor [PhoneOff] Call failed · Try again [Phone] → P#328 `chat-call`
* Tab bar: Home · Explore · Create · Chats · Campus

**Scenarios (ONE, checked in round 2).** CHECKED against the frame (round 2) -> **ONE**. Drawn: One list with three row kinds: missed (red name), outgoing with duration, failed with 'Try again'. Not drawn: Incoming row with duration (same layout as outgoing). Build: One route (Calls tab in Chats, behind voice_calls). Row kind = missed / outgoing / incoming / failed; the phone icon calls again. (1) list · (2) missed · (3) failed

---
### P#338 · A#460 · `video-call` · Video call
**FLAG** · switch `voice_calls` (dark at launch) · state: Off at launch · always dark

**Purpose.** Self-view tile, switch camera, mute, speaker, end. Poor network shows a banner and drops to audio only.

**Design notes (interactions).**
* Camera off → avatar tile.
* End → call summary in the chat.

**Way in.** **INTENDED** — The wiring table already names it: on chat-call the control 'Video' goes here. The drawing shows that control without the tap. Build the tap.

**Controls and where they go.**
* [PhoneOff] → P#286 `chat-thread`
