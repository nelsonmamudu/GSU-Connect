# Chapter 18 · System States

Offline, error, maintenance, update, suspended, rate-limit, permission denied, 404, toasts and empty-state library.

*Benchmarks:* Apple HIG · Stripe error states · Linear empty states

23 screens. NEW 22, REBUILD 1.


---
### P#546 · A#231 · `state-offline` · Offline (full screen)
**NEW** · nothing in the app yet · state: Offline

**Purpose.** When nothing is cached: friendly message, retry and a list of things that still work offline.

**Way in.** **TRIGGER** — Global: no network where there is nothing cached. Replaces the screen.

**Controls and where they go.**
* [RefreshCw] Try again → toast "Checking connection…"

**Exit.** No Back and no forward door in the drawing. Exit: dismiss/close returns to the screen that opened it (or the route the app was on before a trigger fired). Splash exits by timer.

---
### P#547 · A#232 · `state-error` · Something went wrong
**NEW** · nothing in the app yet · state: Error

**Purpose.** Plain-language error with an error code for support. Never a raw server string.

**Way in.** **TRIGGER** — Global: unexpected failure. Plain words, Try again.

**Controls and where they go.**
* Try again → toast "Trying again…"
* Contact support → P#525 `settings-help`

---
### P#548 · A#233 · `state-slow` · Slow network
**NEW** · nothing in the app yet · state: Degraded

**Purpose.** Low-bandwidth mode: text first, images load on tap, with a calm banner.

**Way in.** **TRIGGER** — Global: banner after 6 s of waiting.

---
### P#549 · A#234 · `state-maintenance` · Maintenance
**NEW** · nothing in the app yet · state: System

**Purpose.** Scheduled maintenance with a clear end time. Read-only cached content stays available.

**Way in.** **TRIGGER** — Server flag 'maintenance'. Replaces every screen.

**Exit.** No Back and no forward door in the drawing. Exit: dismiss/close returns to the screen that opened it (or the route the app was on before a trigger fired). Splash exits by timer.

---
### P#550 · A#235 · `state-update` · Update required
**NEW** · nothing in the app yet · state: System

**Purpose.** Hard-update screen for security fixes; soft prompt otherwise.

**Way in.** **TRIGGER** — Server says build too old. Blocks until updated (Android: flexible update, see android-more).

**Controls and where they go.**
* Update in App Store → P#563 `update-progress`

---
### P#551 · A#236 · `state-blocked` · Account suspended
**NEW** · nothing in the app yet · state: Moderation

**Purpose.** Explains reason, duration and how to appeal, with respect.

**Way in.** **TRIGGER** — Account suspended. Shown on every launch until lifted.

**Controls and where they go.**
* Read guidelines → P#531 `legal-guidelines`
* Appeal decision → P#520 `appeal-write`

---
### P#552 · A#237 · `state-ratelimit` · Too many attempts
**NEW** · nothing in the app yet · state: Security

**Purpose.** Temporary lock with a live countdown after repeated failed sign-ins.

**Way in.** **TRIGGER** — Too many attempts on any form; countdown.

**Controls and where they go.**
* Reset password → P#018 `forgot`

---
### P#553 · A#238 · `state-camera-denied` · Camera permission denied
**NEW** · nothing in the app yet · state: Permission

**Purpose.** Deep-links to Settings with a clear explanation instead of a dead end.

**Way in.** **TRIGGER** — OS refused Camera. Same layout as perm-denied-set.

**Controls and where they go.**
* [Settings] Open Settings → toast "Opening phone Settings…"
* Choose from gallery → P#189 `create-gallery`

---
### P#554 · A#239 · `state-404` · Post not found
**NEW** · nothing in the app yet · state: 404

**Purpose.** Deleted or private content shows a calm explanation.

**Way in.** **TRIGGER** — Link to a post that is gone.

**Controls and where they go.**
* Go to Home → P#069 `home-foryou`
* Back / close → previous screen (1 control)

---
### P#555 · A#240 · `state-toasts` · Toasts & banners
**NEW** · nothing in the app yet · state: Components

**Purpose.** The full notification system: success, error, info, undo and in-app banners.

**Way in.** **REFERENCE** — Reference sheet of toasts and banners. Not a route.

**Exit.** No Back and no forward door in the drawing. Exit: dismiss/close returns to the screen that opened it (or the route the app was on before a trigger fired). Splash exits by timer.

**Scenarios (REFERENCE).** Component sheet. (1) Toasts · (2) Banners

---
### P#556 · A#241 · `state-empty-saved` · Empty states library
**NEW** · nothing in the app yet · state: Components

**Purpose.** Humour-first empty states for saved, requests and search. Same illustration language everywhere.

**Way in.** **REFERENCE** — Empty-state library. Not a route.

**Exit.** No Back and no forward door in the drawing. Exit: dismiss/close returns to the screen that opened it (or the route the app was on before a trigger fired). Splash exits by timer.

**Scenarios (REFERENCE).** Component sheet. (1) Empty-state library

---
### P#557 · A#242 · `state-skeleton-chat` · Chats · loading skeleton
**REBUILD** · app match J-032 Chats · loading (proposal) · state: Loading

**Purpose.** Inbox skeleton while syncing: same row anatomy, shimmer only on text lines.

**Way in.** **STATE** — Loading skeleton of Chats.

**Agent's note.** The app does this job in “Chats · loading” with a different layout. Rebuild to the design.

---
### P#558 · A#540 · `lib-loading` · Library · loading skeletons for every list
**NEW** · nothing in the app yet

**Purpose.** Six skeleton shapes cover all 30 places in the app: feed card, person row, chat row, grid, notice row, settings list. Each place uses the one that matches its real content.

**Design notes (interactions).**
* Shows after 300 ms of waiting, never flashes.
* Replaces spinners everywhere except buttons.

**Way in.** **REFERENCE** — Library: skeletons for every list.

**Controls and where they go.**
* Back / close → previous screen (1 control)

**Scenarios (REFERENCE).** Component sheet. (1) Skeleton per list type

---
### P#559 · A#541 · `lib-errors` · Library · could not load and offline, shared by every place
**NEW** · nothing in the app yet

**Purpose.** Two shared looks (an inline error card and a thin offline banner) used in all 30 places, so we don’t draw them 30 times. Each place only supplies its own words.

**Design notes (interactions).**
* Inline error → Try again.
* Offline banner → shows cached content below it.
* Full-screen versions are the Offline (231) and Error (232) screens.

**Way in.** **REFERENCE** — Library: could-not-load and offline blocks.

**Controls and where they go.**
* Try again → toast "Loading…"
* Back / close → previous screen (1 control)

**Scenarios (REFERENCE).** Component sheet. (1) Could not load · (2) Offline

**Cross-references resolved.** “(231)” = P#546 `state-offline`; “(232)” = P#547 `state-error`

---
### P#560 · A#542 · `lib-forms` · Library · form mistakes and buttons while they work
**NEW** · nothing in the app yet

**Purpose.** Every field has the same three looks: normal, focused, error (red ring and one sentence). Buttons show a spinner and the word ‘Signing in…’, never a frozen tap.

**Design notes (interactions).**
* Error appears after the person leaves the field, not while typing.
* Buttons are disabled and show a spinner while working.

**Way in.** **REFERENCE** — Library: form errors and busy buttons.

**Controls and where they go.**
* Back / close → previous screen (1 control)

**Scenarios (REFERENCE).** Component sheet. (1) Field errors · (2) Busy buttons

---
### P#561 · A#543 · `lib-confirms` · Library · every confirm box
**NEW** · nothing in the app yet

**Purpose.** Nine confirm boxes in one place so the wording stays consistent: Disconnect, delete comment, remove device, leave group, end session, publish to everyone, switch a feature off, refuse a sign-up, suspend a user.

**Design notes (interactions).**
* Red = destructive. Bold = the safe choice.
* Each opens from its own screen.

**Way in.** **REFERENCE** — Library: every confirm box.

**Controls and where they go.**
* Back / close → previous screen (1 control)

**Scenarios (REFERENCE).** Component sheet. (1) Every confirm dialog

---
### P#562 · A#544 · `lib-toasts` · Library · short messages with words and icons
**NEW** · nothing in the app yet

**Purpose.** The full list of toasts and banners: saved, copied, muted, reshared, deleted, sent, failed, updated, connection restored. Always an icon, one short line, 2.2 seconds.

**Design notes (interactions).**
* Undo appears on reversible ones.
* Errors stay until dismissed.

**Way in.** **REFERENCE** — Library: toast wording and icons.

**Controls and where they go.**
* Back / close → previous screen (1 control)

**Scenarios (REFERENCE).** Component sheet. (1) Toast wording and icons

---
### P#563 · A#545 · `update-progress` · Small update · downloading, restart and failed
**NEW** · nothing in the app yet · Android frame

**Purpose.** Android in-app updates: downloading with progress, ‘Restart to update’ when ready, and a failed state. iPhone says ‘Update in App Store’, not Play Store.

**Design notes (interactions).**
* Restart → relaunches.
* Later → asks again tomorrow.
* Failed → Try again.

**Way in.** Tap from P#550 `state-update` (Update in App Store).

**Controls and where they go.**
* Restart to update → toast "Restarting…"
* Try again → toast "Trying again…"

**Exit.** No Back and no forward door in the drawing. Exit: dismiss/close returns to the screen that opened it (or the route the app was on before a trigger fired). Splash exits by timer.

**Scenarios (VARIANT-SET, checked in round 2).** CHECKED against the frame (round 2) -> **VARIANT-SET**. Drawn: Android update banners stacked: Downloading (3.1 MB of 5 MB), Update ready (Restart to update), Update failed (Try again). Not drawn: Later link; the iPhone wording ('Update in App Store'). Build: One banner component with state = downloading / ready / failed, one at a time, Android only. iPhone uses the App Store wording. (1) downloading · (2) restart · (3) failed

---
### P#564 · A#546 · `feature-off` · Feature switched off while you’re using it
**NEW** · nothing in the app yet

**Purpose.** When an admin turns a feature off mid-use the screen softens: ‘Rides is paused’, with a way back, and drafts are kept.

**Design notes (interactions).**
* Back to Home → closes.
* Your draft is saved until it returns.

**Way in.** **FLAGOFF** — A switch flipped off while someone is on that feature's screen. Applies to every FLAG screen.

**Controls and where they go.**
* Back to Home → P#069 `home-foryou`
* Back / close → previous screen (1 control)

---
### P#565 · A#547 · `lib-layouts` · Layouts · small phones, largest text, tablet and computer
**NEW** · nothing in the app yet

**Purpose.** The app is also a website. Under 360 px wide tabs shrink to icons; with the largest text size rows wrap; on tablets and computers the app becomes a three-column layout (nav · feed · detail).

**Design notes (interactions).**
* ≥ 900 px → three columns.
* Largest text → rows grow, nothing is cut.
* ≤ 340 px → tab labels hidden.

**Way in.** **PLATFORM** — Small phones (320), largest text, tablet and computer layouts.

**Controls and where they go.**
* Back / close → previous screen (1 control)

**Scenarios (REFERENCE).** Layout rules. (1) 320 px · (2) Largest text · (3) Tablet · (4) Computer

---
### P#566 · A#587 · `outside-emails` · Emails · code, reset, approved, not approved, reminder and more
**NEW** · nothing in the app yet

**Purpose.** Every email the product sends, in one design: plain, green header, one button. Nine types: code, reset, approved, not approved, reminder, confirm staff email, confirm recovery email, data ready, ticket.

**Design notes (interactions).**
* Same layout for every email.
* Plain-text version always included.
* ‘From Kiluro’ in the footer.

**Way in.** **OUTSIDE** — Emails: code, reset, approved, not approved, reminder, message. Sent by Brevo; not app screens.

**Exit.** No Back and no forward door in the drawing. Exit: dismiss/close returns to the screen that opened it (or the route the app was on before a trigger fired). Splash exits by timer.

**Scenarios (SEPARATE).** Six emails. Not app screens. Split into six email templates. (1) Code · (2) Reset · (3) Approved · (4) Not approved · (5) Reminder · (6) Message

---
### P#567 · A#588 · `outside-website` · Website · front page, download, delete account and page not found
**NEW** · nothing in the app yet

**Purpose.** Four web pages: the front page with Download buttons, the download page (App Store, Play Store, use on web), the delete-account help page, and a friendly 404.

**Design notes (interactions).**
* Download → store pages.
* Use on web → app.
* Delete account page explains the 30-day rule.

**Way in.** **OUTSIDE** — gsuconnect.com front page, download, delete-account page, 404. Web only.

**Exit.** No Back and no forward door in the drawing. Exit: dismiss/close returns to the screen that opened it (or the route the app was on before a trigger fired). Splash exits by timer.

**Scenarios (SEPARATE).** Four web pages. (1) Front page · (2) Download · (3) Delete account · (4) Page not found

---
### P#568 · A#589 · `outside-safety-icons` · Public safety page, app icon, Android splash and store pictures
**NEW** · nothing in the app yet

**Purpose.** ‘How GSU Connect keeps you safe’ without signing in, the new green app icon in light, dark and tinted, the Android opening screen, and five store screenshots. ‘from Kiluro’ appears on the opening screen and in About.

**Design notes (interactions).**
* Icon → rounded square with the two rings.
* Store pictures use the same 6 screens as the atlas.
* ‘from Kiluro’ wordmark at the bottom.

**Way in.** **OUTSIDE** — Public safety page, app icon, Android splash, store pictures.

**Exit.** No Back and no forward door in the drawing. Exit: dismiss/close returns to the screen that opened it (or the route the app was on before a trigger fired). Splash exits by timer.

**Scenarios (SEPARATE).** Four assets. (1) Public safety page · (2) App icon · (3) Android splash · (4) Store pictures
