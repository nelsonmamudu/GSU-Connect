# Redesign copy

The voice for the redesign: short, sentence case, no filler, the way a student
speaks. This file lists the strings the Chats piece touched or confirmed, so
later pieces stay in the same voice.

## Changed strings

| Screen | Before | Now | Why |
| --- | --- | --- | --- |
| Chats search | "Search chats and people" | "Search chats, people, notices" | The Refined control names the three real result groups. Batch 3 adds chat results to Search, so the label now matches what the field returns. |
| Chats empty state | "Your class room is being set up." / "Open Explore" | "No chats yet" / "Join your class room or message a classmate to get started." / "Start a chat" | Refined's empty state names the real actions: join a class room or message a classmate. The old line claimed a setup step the student cannot see. |
| Chats filter empty | "Nothing unread." / "No class rooms yet." / "No direct messages yet." / "No groups yet." | "All caught up" / "Nothing here" with short bodies and "Show all chats" | Refined's shorter heading and one "Show all chats" recovery work for every filter. |
| Pulse composer | "Whisper something anonymously…" / "Whisper" button | "Say something anonymously…" / "Post" button | Refined marks the anonymous room in the prompt and keeps the submit verb consistent with the named composer. |

The accessible name stays "Search chats by name, department, or matric number",
because a screen reader benefits from the detail the placeholder drops.

## Kept as they are

These strings are product wording or already in the right voice:

- "Chats", "5 unread messages", "You're all caught up"
- "Join class", "All", "Unread", "Classes", "Groups", "Direct"
- "No messages yet.", "Say hello to start the conversation."
- "Pinned · {sender}" with the message text under it
- "Message", "Reply to {first}…", "Edit your message…"
- "Attach photo, document, poll, event or contact", "Take a photo",
  "Record voice note", "Send message"
- "Info", "Class room · 48 members", "Mute", "Search"
- "Media, links and files", "Starred messages", "Notifications", "Privacy",
  "Conversation settings"
- "{n} members", "No members match your search.", "Refreshing members…"
- "Report", "Reports are private. Admins review them and may contact you."
- "Spam or scam", "Harassment or bullying", "Misinformation",
  "Inappropriate content", "Something else"
- "Group invitations", "{name} invited you to this group", "Accept", "Decline"
- "New chat", "New group", "Find people", "Post a notice"
- "Search members", "Search classmates and staff"

## New copy in this piece

Only section labels that the system already used, set to the 11px label style:

- "Start a conversation"
- "Suggested" / "People"
- "Media, links and files"
- "{n} members"

No new sentence copy was added.

## Rules for later pieces

- No eyebrow labels, no numbering, no line that repeats the title.
- No "seamless", "effortless", "unlock", "elevate", "journey".
- No exclamation marks, no emoji.
- A status line names what is happening now: "Opening conversation…",
  "Sending report…", "Saving…".
- An error says what failed and what still holds: "Check your connection and try
  again. Nothing has been deleted."

## Piece 12 — Explore root

- `Find people, books and rides on campus` → `Find a coursemate, study buddy or
  lecturer` (atlas A p103). The old line listed the app's modules next to a
  title that already said Explore; the new one names who the page is for.
- `Same department` → `Same dept` on a rail card. Same fact, fits the 127px card
  without a clipped word.
- Search field: `Name, department or course code` stays from 360px up; below
  360px it reads `Search`, and at 200% text it reads `Search` as well.

## Piece 13 — Explore one tap deeper

- `Campus Market — coming soon` + `Not available in this release` → `Market opens soon`
  with `Books, calculators and lab coats, sold by verified GSU students. You meet
  on campus and pay after you inspect.`
- `Rides & errands — coming soon` + the second card → `Rides open soon` with
  `Share a ride into town or ask a coursemate for an errand. Agree the fare
  before you leave.`
- `Browse people instead` → `Browse people`.
- Search placeholder `People, notices, posts, courses` → `Name, post or course`.
- Removed `Trending on campus` / `Trending searches aren’t available in this
  release.` and the footer that explained which sources are searched.
- Result headers `PEOPLE`, `NOTICES`, `POSTS`, `LIBRARY` → `People`, `Notices`,
  `Posts`, `Library`.
- `Contact Info` → `Contact info`.

## Piece 14 — the notice board

- Empty board: `Notices from admins, lecturers, class reps and department
  helpers appear here. They are not official university communications.` →
  `Notices for your faculty, department and level appear here. They are not
  official university communications.`
- Detail helper: `Acknowledging lets the notice’s reviewers know you have read
  it.` → `Reviewers can see who has read this.`
- Retry: `Retry acknowledgement status` → `Retry`.
- Button on a phone: `Post notice` → `Post`.

## Piece 15 — calendar

- Empty day: "Nothing on this day." + "Add to schedule" (kept; it names the day,
  not the app).
- Empty timetable day: "A free day. / Nothing scheduled. A good day to get ahead."
  (kept).
- Error: "Could not load schedule" + "Retry" (kept).
- Event meta: time, place, department, poster joined by " · " with repeats
  removed; place falls back to "Venue TBA".
- Count: "0 entries", "1 entry", "2 entries".

## Piece 16 — Library

- Search placeholder: "Search course code or title" → "Search materials".
- Empty: "No academic materials uploaded yet" → "No files here yet"; body
  "Be the first to upload…" → "Share past questions, a handout or a lab manual
  for your department."; action "Upload First Material" → "Share a file".
- No results: "Try adjusting your faculty, department, level, or course code
  search." → "Try another course code, or clear a filter."
- Offline empty: "Tap Save offline on any past question…" → "Save a file
  offline to keep it on this phone and read it with no internet."
- Status: "Showing 1 of 2 study materials" → "Showing 1 of 2 files"; hidden
  when nothing is shared.
- Upload sheet: "Attach File (PDF, Handout, Notes, Image — max …)" → "File (PDF,
  image or notes · max …)"; "Scope tier" → "Who can see it".
- Calendar: "Tap + to add a personal class or study block." removed.

## Piece 17 — compose

- Whisper submit: "Whisper" → "Post".
- Create sheet subtitle "Share something with your campus" removed.
- Create section headings: "SOCIAL / CHAT / CAMPUS LIFE" → "Social / Chat /
  Campus life".
- Poll timing: a pill "3 days · one vote each" → plain text.

## Piece 18 — Me and settings

- Section labels: "PREFERENCES / PRIVACY & SAFETY / YOUR CONTENT / SUPPORT"
  → sentence case.
- Appearance: "Adjusts floating navigation bars, sheets and controls." removed.

## Piece 19 — Motion

No words changed.

## Piece 20 — Accessibility and dark appearance

## Piece 21 — Dock clearance, large text, member card

No words changed.

## Piece 23 — Android landing page

The page an Android visitor gets at gsuconnect.com instead of the web app. Plain
English a student reads in ten seconds.

- Title: `GSU Connect for Android`; lead: `Notices, class chats, study files and
  the calendar for Gombe State University students. Free.`; fine print:
  `Independent. Not affiliated with Gombe State University.`
- Features: `Campus notices`, `Class and department chats`, `Resources and
  calendar`, `Market and rides` with a `Soon` badge and `Opening in a later
  release.` Market and rides are not live yet; the page does not promise them.
- Proof heading: `Free and independent`, with four short facts (free, 18+ GSU
  students/graduates/staff, accounts reviewed, chats access-controlled but not
  end-to-end encrypted) taken from the Terms and Privacy Policy.
- Install section keeps the proven wording: `Install it in 4 steps`, `Allow
  installs from this browser`, `App scan recommended`, `Scan app`, and the
  `unknown-app warning` note.
- Removed the old eyebrow `GSU Connect` above the heading. No exclamation marks,
  no emoji, no "seamlessly" / "empower" / rule-of-three slogans.
- The web escape hatch is one plain link: `Open the web version`.
