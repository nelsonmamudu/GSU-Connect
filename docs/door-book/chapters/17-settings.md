# Chapter 17 · Settings & Safety

Native inset-grouped settings: account, privacy, notifications, appearance, data saver, safety centre, about and delete account.

*Benchmarks:* iOS Settings · Apple Privacy · Instagram Safety

39 screens. EXTEND 8, NEW 27, REBUILD 4.


---
### P#498 · A#208 · `settings-home` · Settings
**EXTEND** · app match H-021 Settings (proposal)

**Purpose.** Apple-style inset grouped list. Account at top, then privacy, notifications, appearance and help.

**Design notes (interactions).**
* Each row opens its own page.
* Sign out → confirmation alert.

**Way in.** Tap from P#450 `profile-me` ([Settings]), P#541 `delete-scheduled` (Keep my account).

**Controls and where they go.**
* Ibrahim Musa Student · GSU/21/CSC/•••• [ChevronRight] → P#464 `profile-edit`
* [User] Account [ChevronRight] → P#499 `settings-account`
* [Lock] Privacy & anonymity [ChevronRight] → P#504 `settings-privacy`
* [Bell] Notifications [ChevronRight] → P#507 `settings-notifs`
* [Moon] Appearance [ChevronRight] → P#510 `settings-appearance`
* [Signal] Data saver On [ChevronRight] → P#512 `settings-data`
* [ShieldCheck] Safety center [ChevronRight] → P#516 `settings-safety`
* [CircleQuestionMark] Help & feedback [ChevronRight] → P#525 `settings-help`
* [Languages] Language English [ChevronRight] → P#542 `settings-sheet-lang`
* [Briefcase] Role tools [ChevronRight] → P#643 `role-tools`
* [BadgeCheck] Request verification [ChevronRight] → P#544 `settings-verify`
* [Info] About & independence [ChevronRight] → P#527 `settings-about`
* Sign out → P#538 `signout-alert`
* Back / close → previous screen (1 control)

**Agent's note.** The app has this screen (“Settings”). Bring it to the design, state for state.

---
### P#499 · A#209 · `settings-account` · Account
**REBUILD** · app match H-023 Account security (proposal)

**Purpose.** Matric/staff ID (read-only), recovery email, password and linked devices. Delete account at the bottom.

**Way in.** Tap from P#498 `settings-home` ([User] Account [Chevron…), P#515 `settings-download-data` (Request my data).

**Controls and where they go.**
* Matric number GSU/21/CSC/1042 → P#522 `account-correct`
* Recovery email i••••@gmail.com [ChevronRight] → P#536 `recovery-later`
* Password Changed 2 months ago [ChevronRight] → P#543 `settings-password`
* App Lock · Face ID Locks the app when you leave. You stay s… → P#505 `settings-applock`
* [Smartphone] iPhone 15 · This device Gombe · active now → P#500 `settings-devices`
* [Smartphone] Tecno Spark 10 Last active 3 days ago Remove → P#500 `settings-devices`
* Remove → P#500 `settings-devices`
* [FileArchive] Download my data [ChevronRight] → P#515 `settings-download-data`
* Delete account [ChevronRight] → P#539 `delete-account`
* Back / close → previous screen (1 control)

**Agent's note.** Possible twin: “Account security”, matched by name. Confirm it by eye before building this row.

---
### P#500 · A#526 · `settings-devices` · Account · devices, sign out everywhere and recovery email
**NEW** · nothing in the app yet

**Purpose.** See each device, remove one (with a question first) or sign out everywhere. Change the recovery email with a code sent to the new address.

**Design notes (interactions).**
* Remove device → confirm → that device is signed out.
* Sign out everywhere → confirm, keeps this one.
* Recovery email → code to new address.

**Way in.** Tap from P#499 `settings-account` ([Smartphone] iPhone 15 …), P#499 `settings-account` ([Smartphone] Tecno Spar…), P#499 `settings-account` (Remove).

**Controls and where they go.**
* [Trash] → toast "Device removed"
* [Mail] Recovery email i••••m@gmail.com Change [ChevronRight] → P#536 `recovery-later`
* Sign out everywhere else → toast "Signed out of all other devices"
* Back / close → previous screen (1 control)

**Scenarios (STATE-MATRIX, checked in round 2).** CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: Devices: this phone, other devices with a bin, Recovery email with Change, 'Sign out everywhere else'. Not drawn: Remove-device confirm, sign-out-everywhere confirm, recovery email change with code. Build: One route; both destructive actions use the standard confirm alert; Change opens a sheet that sends a code to the new address. (1) devices · (2) sign out everywhere · (3) recovery email

---
### P#501 · A#527 · `twostep-setup` · Two-step sign-in · set up and sign in with it
**NEW** · nothing in the app yet

**Purpose.** Optional for everyone, required for admins: scan a code with an authenticator app, type the first code, save 8 spare codes. At sign-in a code box appears after the password.

**Design notes (interactions).**
* Scan or enter key → authenticator.
* Type first code → turns on.
* Spare codes → copy or save.
* Lost phone → use a spare code.

**Way in.** Tap from P#606 `admin-security` ([Smartphone] Authentica…).

**Controls and where they go.**
* Turn on → toast "Two-step sign-in is on"
* Back / close → previous screen (1 control)

---
### P#502 · A#528 · `data-saver-choices` · Data saver · auto-play, upload quality, download and storage
**NEW** · nothing in the app yet

**Purpose.** Pickers for each row on Data saver: Auto-play (Wi-Fi only / Always / Never), Upload quality (Standard / High), Downloads (Wi-Fi only) and Storage used with Clear cache.

**Design notes (interactions).**
* Row → radio sheet.
* Clear cache → frees space, keeps downloads.

**Way in.** Tap from P#512 `settings-data` (Data saver), P#512 `settings-data` (Auto-play videos Wi-Fi …), P#512 `settings-data` (Upload quality Standard…), P#512 `settings-data` (Download media Photos o…).

**Controls and where they go.**
* Clear cache → toast "Cache cleared · 128 MB freed"
* Back / close → previous screen (1 control)

**Scenarios (ONE, checked in round 2).** CHECKED against the frame (round 2) -> **ONE**. Drawn: Three groups on one screen: Auto-play videos (Wi-Fi only / Always / Never), Upload quality (Standard / High) and Storage with Clear cache. Not drawn: The Downloads group (Wi-Fi only / Always). Build: Build the inline radio groups as drawn, add a Downloads group between Upload quality and Storage. The text's 'each row opens a radio sheet' is dropped (D-034). Fault D-034. (1) auto-play · (2) upload quality · (3) download · (4) storage

---
### P#503 · A#529 · `download-data-states` · Download my data · being prepared and ready
**REBUILD** · app match H-052 Download my data (proposal)

**Purpose.** A request takes up to 24 hours. The page shows progress, then a download button valid for 7 days, and an email as well.

**Design notes (interactions).**
* Notify me → push + email.
* Download → ZIP (JSON + media).
* Expired → ‘Ask again’.

**Way in.** Tap from P#515 `settings-download-data` (Format ZIP · JSON + med…), P#515 `settings-download-data` (Ready in Up to 24 hours).

**Controls and where they go.**
* [Download] Download → toast "Downloading…"
* Back / close → previous screen (1 control)

**Agent's note.** Possible twin: “Download my data”, matched by name. Confirm it by eye before building this row.

---
### P#504 · A#210 · `settings-privacy` · Privacy & anonymity
**NEW** · nothing in the app yet

**Purpose.** Private account, who can message, activity status and a clear anonymity explainer.

**Way in.** Tap from P#318 `cant-message` (Why can’t I message?), P#498 `settings-home` ([Lock] Privacy & anonym…), P#506 `settings-anon-feed` (Done).

**Controls and where they go.**
* [Ghost] How anonymity works [ChevronRight] → P#149 `pulse-explainer`
* [UserCheck] Connection requests 3 [ChevronRight] → P#485 `profile-requests`
* [Ban] Blocked accounts 2 [ChevronRight] → P#513 `settings-blocked`
* [BellOff] Muted accounts 2 [ChevronRight] → P#514 `settings-muted`
* [VenetianMask] Anonymous posts in For You Show [ChevronRigh… → P#506 `settings-anon-feed`
* [ScanFace] App Lock · Face ID After 1 min [ChevronRight] → P#505 `settings-applock`
* Back / close → previous screen (1 control)
* 9 local control(s) (chips, toggles, segments): state change only
* **REQUIRED (not drawn)** “Who can message” → local state change

---
### P#505 · A#211 · `settings-applock` · App Lock (Face ID / fingerprint)
**NEW** · nothing in the app yet

**Purpose.** The answer to ‘why Face ID if I stay signed in?’. Signing in proves who you are once. App Lock protects the phone you are signed in on. It locks the app after the time you pick and re-checks Face ID before sensitive actions.

**Design notes (interactions).**
* Toggle → system Face ID prompt to confirm.
* Require: Immediately · 1 min · 5 min · 15 min · 1 hour.
* ‘Also ask before’ lists the sensitive actions.
* Hide in app switcher blurs the preview.
* On Android this row says ‘Fingerprint’ and uses the fingerprint prompt.

**Way in.** Tap from P#499 `settings-account` (App Lock · Face ID Lock…), P#504 `settings-privacy` ([ScanFace] App Lock · F…).

**Controls and where they go.**
* [ScanFace] Use Face ID → P#523 `settings-mistakes`
* Immediately → P#523 `settings-mistakes`
* After 1 minute → P#523 `settings-mistakes`
* After 5 minutes → P#523 `settings-mistakes`
* After 1 hour → P#523 `settings-mistakes`
* Changing my password → P#523 `settings-mistakes`
* Deleting my account → P#523 `settings-mistakes`
* Opening Blocked & Muted lists → P#523 `settings-mistakes`
* Hide preview in app switcher → P#523 `settings-mistakes`
* Preview the lock screen [ChevronRight] → P#017 `applock-locked`
* See the Android version [ChevronRight] → P#637 `android-fingerprint`
* Back / close → previous screen (1 control)
* 5 local control(s) (chips, toggles, segments): state change only
* **REQUIRED (not drawn)** control containing “Why” → P#016 `applock-why`

---
### P#506 · A#212 · `settings-anon-feed` · Anonymous posts in my feed
**NEW** · nothing in the app yet · state: Sheet

**Purpose.** Per-person control over how many anonymous posts appear in For You. Anonymous posts never appear in Connections.

**Design notes (interactions).**
* Choose Show / Fewer / None. Saved instantly.
* Reached from Settings → Privacy and from ⋯ on any anonymous card.

**Way in.** Tap from P#110 `feed-order` ([SlidersHorizontal] Cho…), P#133 `gist-menu-other` ([Minus] Show fewer anon…), P#504 `settings-privacy` ([VenetianMask] Anonymou…).

**Controls and where they go.**
* (avatar / icon) → P#450 `profile-me`
* [Search] → P#222 `search-recent`
* [Bell] → P#486 `notifs`
* For You → P#069 `home-foryou`
* Connections → P#071 `home-following`
* Campus → P#072 `home-campus`
* [VenetianMask] [VenetianMask] Anonymous Law · 12m [Ellipsis… → P#130 `pulse-detail`
* Done → P#504 `settings-privacy`
* Back / close → previous screen (1 control)

---
### P#507 · A#213 · `settings-notifs` · Notification settings
**EXTEND** · app match H-034 Notification settings (proposal)

**Purpose.** Built around messaging. Chats are never capped or delayed. The ‘3 a day’ limit only applies to low-priority nudges (reactions, streaks, Clash, Daily Drop). Class reminders, official notices and check-in alerts are always allowed.

**Design notes (interactions).**
* Messages: always instant. No daily limit exists for chats.
* Smart bundling: very busy groups send one summary (‘23 new in CSC 301’) instead of 23 pushes.
* Per-chat settings → Chat notifications.
* Quiet hours → pick times, days and allowed people.
* Digest limit slider affects only the ‘Nudges’ group.

**Way in.** Tap from P#486 `notifs` ([SlidersHorizontal]), P#498 `settings-home` ([Bell] Notifications [C…).

**Controls and where they go.**
* [BellRing] Per-chat settings [ChevronRight] → P#508 `settings-notifs-chats`
* [Smartphone] Preview on lock screen [ChevronRight] → P#492 `lockscreen`
* [Moon] Quiet hours 10 PM – 7 AM [ChevronRight] → P#509 `settings-quiet`
* Back / close → previous screen (1 control)
* 13 local control(s) (chips, toggles, segments): state change only

**Agent's note.** The app has this screen (“Notification settings”). Bring it to the design, state for state.

---
### P#508 · A#214 · `settings-notifs-chats` · Chat notifications
**NEW** · nothing in the app yet

**Purpose.** Per-conversation control for people who are in dozens of groups: All messages, Mentions only, or Muted (8 hours, 1 week, always).

**Design notes (interactions).**
* Tap a chat → choose All / Mentions only / Muted.
* Search finds a chat quickly.
* Muted chats show a bell-slash in the inbox.

**Way in.** Tap from P#507 `settings-notifs` ([BellRing] Per-chat set…).

**Controls and where they go.**
* CSC 301 · Class group Mentions only [ChevronRight] → P#545 `chat-notifs-one`
* Hostel A Crew Muted · 1 week [ChevronRight] → P#545 `chat-notifs-one`
* Amina Bello All messages [ChevronRight] → P#545 `chat-notifs-one`
* Gist Squad Muted · always [ChevronRight] → P#545 `chat-notifs-one`
* Dr. Abdullahi All messages [ChevronRight] → P#545 `chat-notifs-one`
* Back / close → previous screen (1 control)

---
### P#509 · A#215 · `settings-quiet` · Quiet hours
**EXTEND** · app match H-036 Quiet hours on (proposal)

**Purpose.** Set the times and days, then choose who can still reach you. Messages from allowed people, calls and class check-in alerts break through; everything else waits.

**Design notes (interactions).**
* Start/End open a time wheel.
* Days: tap to include/exclude.
* Allow: Close friends · Calls · Check-in alerts · Emergency broadcasts (always).

**Way in.** Tap from P#507 `settings-notifs` ([Moon] Quiet hours 10 P…).

**Controls and where they go.**
* Back / close → previous screen (1 control)
* 10 local control(s) (chips, toggles, segments): state change only

**Agent's note.** The app has this screen (“Quiet hours on”). Bring it to the design, state for state.

---
### P#510 · A#216 · `settings-appearance` · Appearance
**EXTEND** · app match H-038 Appearance (proposal)

**Purpose.** System / Light / Dark, accent colour from the school pack, and text size preview. Large text is fully supported.

**Way in.** Tap from P#498 `settings-home` ([Moon] Appearance [Chev…).

**Controls and where they go.**
* Reduce motion → P#511 `settings-visual`
* Haptics → P#511 `settings-visual`
* [LayoutGrid] Widgets [ChevronRight] → P#497 `widget-gallery`
* Back / close → previous screen (1 control)
* 2 local control(s) (chips, toggles, segments): state change only
* **REQUIRED (not drawn)** “Light” → local state change
* **REQUIRED (not drawn)** “Dark” → local state change
* **REQUIRED (not drawn)** “Auto” → local state change
* **REQUIRED (not drawn)** control containing “See-through” → P#511 `settings-visual`

**Agent's note.** The app has this screen (“Appearance”). Bring it to the design, state for state.

---
### P#511 · A#525 · `settings-visual` · Appearance · sound, high contrast and ‘solid glass’
**NEW** · nothing in the app yet

**Purpose.** The three switches the plan and today’s app have: Sounds, High contrast, and Less see-through (solid instead of glass). The last one is protected by the project’s own accessibility rules and stays.

**Design notes (interactions).**
* Less see-through → bars, sheets and the tab bar turn solid.
* High contrast → stronger text and borders.
* Sounds → send, receive and reaction sounds.

**Way in.** Tap from P#510 `settings-appearance` (Reduce motion), P#510 `settings-appearance` (Haptics).

**Controls and where they go.**
* Back / close → previous screen (1 control)
* 5 local control(s) (chips, toggles, segments): state change only

**Scenarios (ONE, checked in round 2).** CHECKED against the frame (round 2) -> **ONE**. Drawn: Accessibility screen with five switches (Less see-through, High contrast, Sounds, Haptics, Reduce motion) and a glass / solid preview. Not drawn: Nothing. Build: Build five as drawn (D-032). Preview card shows glass and solid. Fault D-032. (1) sound · (2) high contrast · (3) ‘solid glass’

---
### P#512 · A#217 · `settings-data` · Data saver
**NEW** · nothing in the app yet

**Purpose.** Works on 3G: compress media, load photos on tap, auto-play only on Wi-Fi. Shows monthly data used.

**Way in.** Tap from P#498 `settings-home` ([Signal] Data saver On …).

**Controls and where they go.**
* Data saver → P#502 `data-saver-choices`
* Auto-play videos Wi-Fi only [ChevronRight] → P#502 `data-saver-choices`
* Upload quality Standard [ChevronRight] → P#502 `data-saver-choices`
* Download media Photos only [ChevronRight] → P#502 `data-saver-choices`
* Back / close → previous screen (1 control)
* 1 local control(s) (chips, toggles, segments): state change only

---
### P#513 · A#218 · `settings-blocked` · Blocked accounts
**NEW** · nothing in the app yet

**Purpose.** Review and unblock. Blocked people are never notified.

**Way in.** Tap from P#504 `settings-privacy` ([Ban] Blocked accounts …).

**Controls and where they go.**
* Unblock → toast "Unblocked"
* Back / close → previous screen (1 control)

---
### P#514 · A#219 · `settings-muted` · Muted accounts
**NEW** · nothing in the app yet

**Purpose.** People can be muted from posts, Moments and profiles, but there was no list to undo it. Now there is.

**Design notes (interactions).**
* Unmute → toast.
* Empty → ‘Nobody muted’.

**Way in.** Tap from P#504 `settings-privacy` ([BellOff] Muted account…).

**Controls and where they go.**
* Sani Garba Posts and Moments muted Unmute → toast "Unmuted"
* Zainab Aliyu Moments muted Unmute → toast "Unmuted"
* Back / close → previous screen (1 control)

---
### P#515 · A#220 · `settings-download-data` · Download my data
**EXTEND** · app match H-052 Download my data (proposal) · state: Request

**Purpose.** A copy of your posts, chats you are in, profile and settings as a ZIP. Prepared in the background; a notification says when it’s ready.

**Design notes (interactions).**
* Request → ‘We’re preparing it’ (up to 24 h).
* Ready → Download link valid 7 days, asks for Face ID/password.

**Way in.** Tap from P#499 `settings-account` ([FileArchive] Download …), P#530 `legal-privacy` (Download my data), P#537 `acct-expired` (Download my data).

**Controls and where they go.**
* Format ZIP · JSON + media → P#503 `download-data-states`
* Ready in Up to 24 hours → P#503 `download-data-states`
* Request my data → P#499 `settings-account`

**Agent's note.** The app has this screen (“Download my data”). Bring it to the design, state for state.

---
### P#516 · A#221 · `settings-safety` · Safety center
**NEW** · nothing in the app yet

**Purpose.** Plain-language safety hub: how moderation works, report status, support lines and the monthly safety summary.

**Way in.** Tap from P#498 `settings-home` ([ShieldCheck] Safety ce…).

**Controls and where they go.**
* [HeartHandshake] Get help now Counselling & emergency lines… → P#524 `get-help`
* [Flag] My reports 2 resolved · 1 in review [ChevronRight] → P#518 `my-reports`
* [Gavel] How moderation works [ChevronRight] → P#517 `moderation-how`
* [HeartPulse] Support & counselling [ChevronRight] → P#524 `get-help`
* [FileText] Community guidelines [ChevronRight] → P#531 `legal-guidelines`
* Reports reviewed 1,204 → P#517 `moderation-how`
* Median review time 3.1 hours → P#517 `moderation-how`
* Back / close → previous screen (1 control)

---
### P#517 · A#533 · `moderation-how` · How moderation works · reports, strikes and licences
**NEW** · nothing in the app yet

**Purpose.** Plain explanation: who reviews, how long it takes, what the outcomes are, and what a strike means. Links to My reports, My strikes and Licences.

**Design notes (interactions).**
* My reports → list.
* My strikes → strikes page.
* Licences → open-source list.

**Way in.** Tap from P#516 `settings-safety` ([Gavel] How moderation …), P#516 `settings-safety` (Reports reviewed 1,204), P#516 `settings-safety` (Median review time 3.1 …).

**Controls and where they go.**
* [ListChecks] My reports [ChevronRight] → P#518 `my-reports`
* [TriangleExclamationPoint] My strikes [ChevronRight] → P#519 `my-strikes`
* Back / close → previous screen (1 control)

**Scenarios (ONE, checked in round 2).** CHECKED against the frame (round 2) -> **ONE**. Drawn: Four numbered steps (You report, A person looks, A decision, You can appeal) and two links (My reports, My strikes). Not drawn: Licences row. Build: One route, text only. Add 'Open-source licences' as the last row. (1) reports · (2) strikes · (3) licences

---
### P#518 · A#534 · `my-reports` · My reports · list, one report and its result
**NEW** · nothing in the app yet

**Purpose.** Every report I made with status: Received, Reviewed, Action taken or No action. Tap for the result and what to do next.

**Design notes (interactions).**
* Row → result page.
* Reports are never visible to the person reported.

**Way in.** Tap from P#516 `settings-safety` ([Flag] My reports 2 res…), P#517 `moderation-how` ([ListChecks] My reports…).

**Controls and where they go.**
* Post by @sani Action taken · post removed [ChevronRight] → P#082 `report-done`
* Comment on Clash No action needed [ChevronRight] → P#082 `report-done`
* Chat with @unknown Reviewing [ChevronRight] → P#082 `report-done`
* Back / close → previous screen (1 control)

**Scenarios (STATE-MATRIX, checked in round 2).** CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: List of three reports with status chips (Action taken, No action needed, Reviewing). Not drawn: Report result page; empty state ('You haven't reported anything'). Build: One route. Status words: Received, Reviewing, Action taken, No action needed (the drawing's words win, D-035). Row -> result page. Fault D-035. (1) list · (2) one report · (3) its result

---
### P#519 · A#535 · `my-strikes` · My strikes · how many and when they end
**NEW** · nothing in the app yet

**Purpose.** Three strikes in 90 days suspend an account for 7 days. The page shows each strike, its reason, and the date it expires.

**Design notes (interactions).**
* Strike → the removed post and appeal.
* Learn more → Community guidelines.

**Way in.** Tap from P#123 `post-removed` ([TriangleExclamationPoi…), P#517 `moderation-how` ([TriangleExclamationPoi…), P#610 `admin-comment-open` (Remove and add a strike).

**Controls and where they go.**
* [TriangleExclamationPoint] Bullying or harassment 12 Dec 20… → P#123 `post-removed`
* Back / close → previous screen (1 control)

---
### P#520 · A#536 · `appeal-write` · Appeal · write it, sent and the answer
**NEW** · nothing in the app yet

**Purpose.** A text box (500 characters) and optional proof. After sending: ‘Under review’; the answer arrives as a notification with the outcome and, if upheld, the strike is removed.

**Design notes (interactions).**
* Send appeal → ‘We’ll answer in 2 days’.
* Answer: Upheld · Overturned · More info needed.

**Way in.** Tap from P#048 `su-rejected` (Appeal this decision), P#123 `post-removed` (Appeal this decision), P#141 `gist-blocked` (Ask a person to look), P#408 `market-refused` (I disagree), P#551 `state-blocked` (Appeal decision).

**Controls and where they go.**
* Send → toast "Appeal sent. We’ll answer within 2 days"
* Back / close → previous screen (1 control)

**Scenarios (STATE-MATRIX, checked in round 2).** CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: Write state: text box with 74 / 500, Add proof, Send; the grey area is the keyboard. Not drawn: Sent ('Under review', 'We'll answer in 2 days') and the three answers (Upheld, Overturned, More info needed). Build: One route with three states: write, sent, answered. The answer also arrives as a notification. (1) write it · (2) sent · (3) the answer

---
### P#521 · A#537 · `verify-request` · Verification request · add proof, sent and refused
**NEW** · nothing in the app yet

**Purpose.** The blue-tick path: pick a way (two vouches, class rep, ID), add proof, submit. Status shows Sent, then Verified or ‘Not yet’ with the reason and what to do.

**Design notes (interactions).**
* Submit → ‘Sent’.
* Refused → reason + try again in 14 days.

**Way in.** Tap from P#415 `market-cant-unverified` (Get Verified), P#544 `settings-verify` (Submit for review).

**Controls and where they go.**
* Submit request → toast "Request submitted"
* Back / close → previous screen (1 control)

**Scenarios (STATE-MATRIX, checked in round 2).** CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: Three-step path (two vouches, ID photo, we review) AND the refused card ('Not yet', blurry ID) with a Submit request button. Not drawn: Sent state, Verified state, the other ways (class rep, ID). Build: States: start / sent / verified / refused. In refused the primary button is 'Try again in 14 days' and disabled until then (D-036). Fault D-036. (1) add proof · (2) sent · (3) refused

---
### P#522 · A#538 · `account-correct` · Account · correct my name, level or department
**NEW** · nothing in the app yet

**Purpose.** ‘Wrong?’ on the courses screen leads here. Name and matric need support proof; level and department can be corrected immediately and are logged.

**Design notes (interactions).**
* Level / department → pick and save.
* Name → request with proof (reviewed).
* Changes appear in the audit log.

**Way in.** Tap from P#455 `edit-profile-more` ([UserRoundPen] Wrong na…), P#499 `settings-account` (Matric number GSU/21/CS…).

**Controls and where they go.**
* Back / close → previous screen (2 controls)

---
### P#523 · A#539 · `settings-mistakes` · Settings · password mistakes, nobody blocked, under-18 locks, App Lock failures
**NEW** · nothing in the app yet

**Purpose.** Four small states that were missing: wrong current password and mismatch, ‘You haven’t blocked anyone’, an under-18 account with locked rows and why, and App Lock when Face ID fails or the phone has no biometrics.

**Design notes (interactions).**
* Locked rows show a padlock + ‘Under 18’.
* Face ID failed 3× → phone passcode.
* No biometrics → ‘Use phone passcode’.

**Way in.** Tap from P#505 `settings-applock` ([ScanFace] Use Face ID), P#505 `settings-applock` (Immediately), P#505 `settings-applock` (After 1 minute), P#505 `settings-applock` (After 5 minutes), P#505 `settings-applock` (After 1 hour), P#505 `settings-applock` (Changing my password) +4 more.

**Controls and where they go.**
* Use phone passcode → toast "Use phone passcode"
* Try again → toast "Trying Face ID again"
* Back / close → previous screen (1 control)

**Scenarios (REFERENCE, checked in round 2).** CHECKED against the frame (round 2) -> **REFERENCE**. Drawn: A sheet titled 'States' with four cards: wrong password, no blocked accounts, under-18 locked rows, App Lock failed. Not drawn: Nothing; each card belongs to another screen. Build: Not a route (D-037). Build each card inside its parent: settings-password (errors), blocked-accounts (empty text), settings-privacy (padlock rows for under 18), applock-locked (Use phone passcode / Try again). Fault D-037. (1) password mistakes · (2) nobody blocked · (3) under-18 locks · (4) App Lock failures

---
### P#524 · A#222 · `get-help` · Get help now
**NEW** · nothing in the app yet

**Purpose.** Appears immediately when someone reports self-harm, searches for it, or taps ‘Support & counselling’. Warm tone, one-tap calls, no jargon.

**Design notes (interactions).**
* Call → opens phone dialler with the counselling line.
* Chat with a counsellor → opens the counselling office chat.
* Emergency → campus security.

**Way in.** Tap from P#081 `report-selfharm` ([LifeBuoy] Get help now), P#151 `pulse-hidden` (See support options), P#516 `settings-safety` ([HeartHandshake] Get he…), P#516 `settings-safety` ([HeartPulse] Support & …).

**Controls and where they go.**
* [Phone] Call the counselling line Mon–Fri · 8 AM – 6 PM [Ch… → toast "Calling…"
* [MessageCircle] Chat with a counsellor [ChevronRight] → P#284 `chat-new`
* [Siren] Campus security (emergency) [ChevronRight] → toast "Calling campus security…"
* Back / close → previous screen (1 control)

---
### P#525 · A#223 · `settings-help` · Help & feedback
**NEW** · nothing in the app yet

**Purpose.** Searchable help, contact support and report a bug with an automatic diagnostic attachment.

**Way in.** Tap from P#012 `human-check` (I’m having trouble), P#028 `su-id-exists` (This isn’t me), P#048 `su-rejected` (Contact support), P#050 `su-edit-waiting` ([LifeBuoy] Contact supp…), P#056 `su-staff-email-expired` (Contact support), P#498 `settings-home` ([CircleQuestionMark] He…) +3 more.

**Controls and where they go.**
* I forgot my password [ChevronRight] → P#526 `help-rest`
* Why is my account in review? [ChevronRight] → P#526 `help-rest`
* How do I check in to class? [ChevronRight] → P#526 `help-rest`
* [MessageCircle] Contact support [ChevronRight] → P#526 `help-rest`
* [Bug] Report a bug [ChevronRight] → P#526 `help-rest`
* Back / close → previous screen (1 control)
* **REQUIRED (not drawn)** control containing “Search” → P#526 `help-rest`

---
### P#526 · A#532 · `help-rest` · Help · answer, search, contact and bug report
**NEW** · nothing in the app yet

**Purpose.** A help answer page with ‘Was this useful?’, search results, a contact form with a screenshot option, a bug form with device info, and a ‘Sent’ confirmation.

**Design notes (interactions).**
* Contact support → form.
* Report a bug → includes app version and device (editable).
* Sent → ticket number and expected reply time.

**Way in.** Tap from P#525 `settings-help` (I forgot my password [C…), P#525 `settings-help` (Why is my account in re…), P#525 `settings-help` (How do I check in to cl…), P#525 `settings-help` ([MessageCircle] Contact…), P#525 `settings-help` ([Bug] Report a bug [Che…).

**Controls and where they go.**
* Send → toast "Sent. Ticket #4821 · reply in ~1 day"
* Back / close → previous screen (1 control)

**Scenarios (SEPARATE, checked in round 2).** CHECKED against the frame (round 2) -> **SEPARATE**. Drawn: The contact-support form (topic, message, screenshot, device info) only. Not drawn: Help answer page ('Was this useful?'), search results, bug form, 'Sent' confirmation with ticket number. Build: Four screens: help-answer, help-search, help-contact (drawn; the bug form is the same form with the topic 'Bug' and device info), help-sent. (1) answer · (2) search · (3) contact · (4) bug report

---
### P#527 · A#224 · `settings-about` · About & independence
**REBUILD** · app match H-057 About (proposal)

**Purpose.** Version, legal, and a visible ‘Not affiliated with GSU’ line with the four-point independence promise.

**Way in.** Tap from P#498 `settings-home` ([Info] About & independ…).

**Controls and where they go.**
* [FileText] Terms, Privacy & Guidelines [ChevronRight] → P#528 `terms-page`
* Terms of service [ChevronRight] → P#529 `legal-contents`
* Privacy policy [ChevronRight] → P#530 `legal-privacy`
* Open-source licences [ChevronRight] → P#529 `legal-contents`
* Back / close → previous screen (1 control)

**Agent's note.** Possible twin: “About”, matched by name. Confirm it by eye before building this row.

---
### P#528 · A#225 · `terms-page` · Terms, Privacy & Guidelines
**NEW** · nothing in the app yet

**Purpose.** The reading page opened from sign-up, Safety, About and Account paused. A table of contents sheet, readable type and a ‘Last updated’ date. The Terms state the anonymous-author rule exactly as the Admin reveal screen implements it.

**Design notes (interactions).**
* Contents → jumps to a section.
* Share → link to web version.
* New Terms → shown once as a ‘Please accept’ screen.

**Way in.** Tap from P#527 `settings-about` ([FileText] Terms, Priva…), P#529 `legal-contents` ([FileText] Terms of use…).

**Controls and where they go.**
* Back / close → previous screen (1 control)
* **REQUIRED (not drawn)** control containing “Contents” → P#529 `legal-contents`

---
### P#538 · A#226 · `signout-alert` · Sign out · alert
**NEW** · nothing in the app yet · state: Alert

**Purpose.** Single confirm; keeps drafts on device.

**Way in.** Tap from P#498 `settings-home` (Sign out).

**Controls and where they go.**
* Sign out → P#005 `auth-welcome`
* Back / close → previous screen (1 control)

---
### P#539 · A#227 · `delete-account` · Delete account
**EXTEND** · app match H-053 Delete account (proposal) · state: Destructive

**Purpose.** Two-step confirmation: type DELETE, then final alert. Explains what is removed and the 30-day window.

**Way in.** Tap from P#499 `settings-account` (Delete account [Chevron…).

**Controls and where they go.**
* Delete my account → P#540 `delete-account-rest`
* Back / close → previous screen (2 controls)

**Agent's note.** The app has this screen (“Delete account”). Bring it to the design, state for state.

---
### P#540 · A#530 · `delete-account-rest` · Delete account · password, last question and the 30 days
**NEW** · nothing in the app yet

**Purpose.** After the first ‘Delete’ the person types their password, answers one last question and sees the date their data will go. They can change their mind any time before that.

**Design notes (interactions).**
* Delete my account → date set.
* Change my mind → Sign in cancels deletion.
* Matches the Terms: removed after 30 days.

**Way in.** Tap from P#539 `delete-account` (Delete my account).

**Controls and where they go.**
* Delete my account → P#541 `delete-scheduled`
* Back / close → previous screen (1 control)

**Scenarios (ONE, checked in round 2).** CHECKED against the frame (round 2) -> **ONE**. Drawn: Warning (30 days), password field, optional reason list, Delete my account (red). Not drawn: The final date screen (that is delete-scheduled, its own frame). Build: One route. Delete -> delete-scheduled. (1) password · (2) last question · (3) the 30 days

---
### P#541 · A#531 · `delete-scheduled` · Delete account · scheduled, change my mind
**REBUILD** · app match H-053 Delete account (proposal)

**Purpose.** The final screen says the exact date and offers ‘Keep my account’. Signing in during the 30 days restores everything.

**Design notes (interactions).**
* Keep my account → cancels.
* Sign out → account stays in countdown.

**Way in.** Tap from P#540 `delete-account-rest` (Delete my account).

**Controls and where they go.**
* Keep my account → P#498 `settings-home`
* Sign out → P#005 `auth-welcome`

**Agent's note.** Possible twin: “Delete account”, matched by name. Confirm it by eye before building this row.

---
### P#542 · A#228 · `settings-sheet-lang` · Language
**EXTEND** · app match H-047 Language (proposal) · state: Sheet

**Purpose.** English with light Pidgin and Hausa interface options, never forced.

**Way in.** Tap from P#498 `settings-home` ([Languages] Language En…).

**Controls and where they go.**
* Back / close → previous screen (2 controls)
* 3 local control(s) (chips, toggles, segments): state change only

**Agent's note.** The app has this screen (“Language”). Bring it to the design, state for state.

---
### P#543 · A#229 · `settings-password` · Change password
**EXTEND** · app match H-026 Change password (proposal) · state: Keyboard

**Purpose.** Current password, new password with live rules, and sign-out-everywhere option.

**Way in.** Tap from P#499 `settings-account` (Password Changed 2 mont…).

**Controls and where they go.**
* Save → P#523 `settings-mistakes`
* Back / close → previous screen (1 control)

**Agent's note.** The app has this screen (“Change password”). Bring it to the design, state for state.

---
### P#544 · A#230 · `settings-verify` · Request verification
**NEW** · nothing in the app yet

**Purpose.** Lecturers, offices and class reps request a verified badge. Staff ID is checked by an admin; gold is reserved for official offices.

**Way in.** Tap from P#498 `settings-home` ([BadgeCheck] Request ve…).

**Controls and where they go.**
* Submit for review → P#521 `verify-request`
* Back / close → previous screen (1 control)
* 3 local control(s) (chips, toggles, segments): state change only

---
### P#545 · A#461 · `chat-notifs-one` · Notifications for one chat
**NEW** · nothing in the app yet

**Purpose.** Per-chat control: All messages, Mentions only, or Mute for 8 hours, 1 week or always. These rows on Chat notifications now open this.

**Design notes (interactions).**
* Choose → saves instantly.
* Custom tone → Sounds picker.
* Mentions can still break through mute (switch).

**Way in.** Tap from P#508 `settings-notifs-chats` (CSC 301 · Class group M…), P#508 `settings-notifs-chats` (Hostel A Crew Muted · 1…), P#508 `settings-notifs-chats` (Amina Bello All message…), P#508 `settings-notifs-chats` (Gist Squad Muted · alwa…), P#508 `settings-notifs-chats` (Dr. Abdullahi All messa…).

**Controls and where they go.**
* [BellOff] Mute 8 hours · 1 week · always [ChevronRight] → P#312 `mute-times`
* [EighthNote] Notification sound Pop [ChevronRight] → toast "Choose a sound"
* Back / close → previous screen (1 control)
* 4 local control(s) (chips, toggles, segments): state change only
