# Chapter 02 · Sign in & Sign up

Matric/staff-ID sign-in, Face ID, recovery, and a six-step sign-up with verification, under-18 safer defaults, invite codes and the pending-review waiting room.

*Benchmarks:* Sign in with Apple · WhatsApp verification · Monzo sign-up progress

60 screens. EXTEND 3, NEW 47, REBUILD 10.


---
### P#006 · A#325 · `guest-home` · Just looking around · guest view
**REBUILD** · agent says built

**Purpose.** What someone with no account can see: public posts, public notices, Clash scores and the explore page. Everything personal is locked and shows a polite gate instead.

**Design notes (interactions).**
* Like / Comment / Chat / Create → Sign-in gate sheet (guest-gate).
* Create account banner → Get started.
* Guests never see anonymous posts or class content.

**Way in.** **INTENDED** — The wiring table already names it: on auth-welcome the control 'Just looking around' goes here. The drawing shows that control without the tap. Build the tap.

**Controls and where they go.**
* Join → P#005 `auth-welcome`
* Amina Bello Mass Communication · 2h Convocation rehearsal w… → P#007 `guest-gate`
* Sani Garba Economics · 2h Economics Week quiz is on Saturda… → P#007 `guest-gate`
* Tab bar: Home · Explore · Create · Chats · Campus

**Agent's note.** Rebuilt to design p.6: the brand-soft banner with the eye and Join, 24 px cards on a hairline ring, a 40 px avatar, 15/600 name, 12 px 'dept · time', 16 px body and the three 21 px glyphs at the design's 24 px gaps, over the app's own glass dock. It reads the real public feed — approved, named posts only, never a whisper or class content (migration 20261338, applied) — and with nothing approved on file this pass's capture is the honest empty card, not a harness post. States: skeleton while reading, the honest empty card, and a failed read with Try again. Open: initials, not faces — confessions stores no author photo. In dark the banner keeps its #072217 tint, the card is #1C1C1E on the blac…

---
### P#007 · A#326 · `guest-gate` · Just looking around · sign-in gate
**REBUILD** · agent says built · state: Sheet

**Purpose.** Any action that needs an account opens this sheet. It names what they tried, so the reason is obvious.

**Design notes (interactions).**
* Create account → Get started.
* Sign in → Sign in.
* Not now → back to the guest feed.

**Way in.** Tap from P#006 `guest-home` (Amina Bello Mass Commun…), P#006 `guest-home` (Sani Garba Economics · …).

**Controls and where they go.**
* Create account → P#005 `auth-welcome`
* Sign in → P#009 `signin`
* Back / close → previous screen (2 controls)
* Tab bar: Home · Explore · Create · Chats · Campus

**Agent's note.** Rebuilt to design p.7: the 380 px sheet with the 60 px tint tile at 20 px radius, 'Join to like this', the 15 px explanation, Create account, Sign in and Not now. It names what was tapped — like, comment, chat or post — and all three doors work: sign-up, sign-in, and back to the feed. In dark the sheet is the #1C1C1E card inset from the page's scrim, the tile keeps its tint and Not now keeps the green.

---
### P#008 · A#331 · `login-lookup` · Share link · opened signed out
**NEW** · agent says built

**Purpose.** A shared post, profile or notice opened from WhatsApp by someone who isn’t signed in. They see a preview and one clear next step, then land exactly where the link pointed after signing in.

**Design notes (interactions).**
* Sign in to see more → Sign in, then returns to the shared item.
* Get the app → Welcome.
* Preview shows only public content.

**Way in.** **TRIGGER** — Deep link ?post= / ?profile= / ?notice= opened with no session. After sign-in the app resumes the same link (agent already built this).

**Controls and where they go.**
* Sign in to see more → P#009 `signin`
* Create account → P#005 `auth-welcome`

**Agent's note.** Built to design p.8: our cap mark in a 36 px gradient tile, 'GSU Connect', then the card that answers a shared link — 21 px title, 15.5 px body, Sign in to see more and Create account. A ?post= link opened signed out lands here, and after signing in the app opens that post. This pass's capture is the not-public card, and that is the truthful frame: the earlier one showed a made-up post by 'Amina Bello' that no database row matches. With the feed applied but nothing approved on file, any shared link resolves to 'This post isn't public' for a guest. Open: the design's reaction counts and its members' note count cannot be drawn — a guest cannot read reactions, so 84 and 1.2k would be invented.…

---
### P#009 · A#006 · `signin` · Sign in
**REBUILD** · agent says built

**Purpose.** Matric number or staff ID plus password. You stay signed in, so Face ID is not a login step. The Face ID button only appears on a phone where App Lock is on and the session has ended.

**Design notes (interactions).**
* Tap a field → keyboard state.
* Forgot password? → Recovery.
* Sign in → Home (or Pending review if account not yet approved).
* Face ID button (only shown when App Lock is on) → system prompt.
* First sign-in → ‘Protect with Face ID?’ offer.

**Way in.** Tap from P#005 `auth-welcome` (I already have an accou…), P#007 `guest-gate` (Sign in), P#008 `login-lookup` (Sign in to see more), P#013 `signout-system` (Sign in), P#014 `faceid` (Enter Password), P#017 `applock-locked` (Use passcode) +5 more.

**Controls and where they go.**
* Forgot password? → P#018 `forgot`
* Sign in → P#015 `applock-offer`
* [ScanFace] Sign in with Face ID → P#014 `faceid`
* Create account → P#021 `su-role`
* Back / close → previous screen (1 control)

**Agent's note.** Rebuilt to design p.9: 32/700 'Welcome back', the design's subtitle, 13 px labels over 54 px wells at 16 px radius, our own ID-card and lock marks, the eye, a 15 px Forgot password?, then Sign in and 'New here? Create account'. Email still signs in. The Face ID button is drawn for the installed app only: a browser tab cannot ask the phone. In dark the wells are #1D1D1F on the black page, Sign in prints a black label on #2BD68C and Forgot password? keeps the green, as the design's dark frame draws them.

---
### P#010 · A#007 · `signin-typing` · Sign in · typing
**EXTEND** · agent says built · state: Keyboard

**Purpose.** Active field state with focus ring. Page content lifts above the keyboard; primary action stays reachable.

**Design notes (interactions).**
* Return key moves to next field then submits.
* Show/hide password eye toggles visibility.

**Way in.** **STATE** — Keyboard open on the sign-in form. Same route, focus state; page lifts above the keyboard.

**Controls and where they go.**
* Sign in → P#069 `home-foryou`
* Back / close → previous screen (1 control)

**Agent's note.** Built to design p.9's keyboard state: the focused well turns to the card colour with a 2 px accent ring, a 13 px reassurance line sits under the ID while it does not yet look like one, Return moves to the password, and the form shrinks by the keyboard's own height so the foot and Sign in stay above it. Captured focused at 375 and 320 with the caret in the password well; a desktop browser draws no OS keyboard, so the panel shows the sheet without the keys. In dark the focused well is #1D1D1F inside the green ring and the dots of the typed password keep the ink's grey.

---
### P#011 · A#008 · `signin-error` · Sign in · wrong password
**REBUILD** · agent says built · state: Error

**Purpose.** Plain-language error. Never exposes raw server strings. Offers one-tap recovery and keeps the typed ID.

**Design notes (interactions).**
* Field shakes with a light haptic.
* After 5 attempts: temporary lock with countdown.

**Way in.** **STATE** — Server answered 'wrong password' or 'no such ID'. Same route; typed ID is kept; red well + message. 'Reset password' goes to forgot.

**Controls and where they go.**
* Forgot password? → P#018 `forgot`
* Try again → toast "Trying again…"
* Reset password by email → P#018 `forgot`
* Back / close → previous screen (1 control)
* **REQUIRED (not drawn)** control containing “Reset password” → P#018 `forgot`

**Agent's note.** Rebuilt to design p.9: the typed ID is kept, the password well turns red under 'That password doesn’t match. 4 tries left.', then Try again and Reset password by email. The app now knows which half failed, so an unknown ID says 'We couldn’t find an account with that ID.' No server string reaches the screen. Shake, light haptic, and the countdown lock at the server's limit. Difference, stated: the design draws its third attempt and prints 2 tries left; this capture is the first, and the app counts down from 5 — the words and the red well are the page's, the number is the app's real one. The lookup and the token call are stubbed for the capture (a registered matric, then the server's own 'Inv…

---
### P#012 · A#327 · `human-check` · ‘Are you a person?’ check
**NEW** · switch `security_captcha_enabled` (dark at launch) · agent says built

**Purpose.** Shown only when sign-in or sign-up looks automated (many tries from one device). A single tap-to-confirm puzzle; no letters to squint at. Switched off by default.

**Design notes (interactions).**
* Slide to complete → continues the sign-in.
* Can’t do it → Contact support.

**Way in.** **TRIGGER** — Shown over signin or su-id only when the risk check trips (many tries from one device). BEHIND SWITCH security_captcha_enabled (dark). The PDF marks it NEW; it must be FLAG (D-014).

**Controls and where they go.**
* I’m having trouble → P#525 `settings-help`
* Back / close → previous screen (1 control)

**Agent's note.** Built to design p.24: 'Quick check', the gradient card with the piece and the gap, the slide knob and 'I’m having trouble' at the foot. Behind security_captcha_enabled, which is OFF at launch — seed row, migration 20261339, written and not applied. Captured by answering the switch on, which is the same read an admin flip makes. Nothing scores the answer yet, which is why it stays off. In dark the page is black, the gradient card keeps its green face, Slide to verify is the #1D1D1F pill and the foot line keeps the green.

---
### P#013 · A#332 · `signout-system` · Signed out by the system
**NEW** · agent says built · state: System

**Purpose.** When a session ends on its own (password changed elsewhere, device removed, 90 days idle) the app says so in one line and goes to Sign in with the ID prefilled.

**Design notes (interactions).**
* Sign in → Sign in.
* Nothing typed is lost; drafts stay on the phone.

**Way in.** **TRIGGER** — Any API call returns session-ended (password changed elsewhere, device removed, 90 days idle). Replaces the current screen; one button -> signin.

**Controls and where they go.**
* Sign in → P#009 `signin`

**Agent's note.** Built to design p.24: the 270 px alert, 'Please sign in again', the one-line reason and a bold Sign in. Shown when a session ends on its own — revoked, expired, password changed elsewhere — and never when the person pressed Sign out; the ID is pre-filled from this phone and drafts stay. Captured through the ?screen=signout door, which sets the same state the event sets. In dark the alert is #1C1C1E over the page's scrim, the sign-in screen behind it dims to #0F0F11 and Sign in keeps the green.

---
### P#014 · A#009 · `faceid` · Face ID prompt
**NEW** · agent says built · state: System

**Purpose.** Native biometric sheet used by App Lock and by sign-in after the session ends. Falls back to the phone passcode, then password, after 3 failures.

**Design notes (interactions).**
* Success → Home with haptic success.
* Cancel → Sign in.

**Way in.** Tap from P#009 `signin` ([ScanFace] Sign in with…), P#016 `applock-why` ([ScanFace] Turn on Face…).

**Controls and where they go.**
* Enter Password → P#009 `signin`
* Back / close → previous screen (1 control)

**Agent's note.** Built to design p.9: the 270 px card at 30 px radius, our own face mark at 64, 'Face ID', 'Sign in to GSU Connect', Enter Password. Drawn only inside the installed app and only when the phone offers a biometric check; ?faceid=1 puts the door on the sign-in screen for the capture, and the panel is that button pressed — the card is the same component the phone opens. A refusal closes the card and puts the caret in the password field. The sensor call itself lands with App Lock (screens 15–17); a browser has no sensor, so the card stays open in the capture. In dark the card is #1C1C1E over the page's scrim, Enter Password keeps the green and the dimmed Sign in sits at #17754D.

---
### P#015 · A#010 · `applock-offer` · Protect with Face ID (offer)
**NEW** · agent says built

**Purpose.** Shown once, right after the first successful sign-in. Explains plainly what Face ID is for here: you stay signed in, Face ID just stops anyone else who picks up your phone.

**Design notes (interactions).**
* Use Face ID → system prompt, then App Lock is on.
* Not now → Home. It can be turned on later in Settings → Privacy & security.
* Appears once per device; never repeats if dismissed twice.

**Way in.** Tap from P#009 `signin` (Sign in).

**Controls and where they go.**
* [ScanFace] Use Face ID → P#069 `home-foryou`
* Not now → P#069 `home-foryou`
* **REQUIRED (not drawn)** control containing “Not now” → P#069 `home-foryou`
* **REQUIRED (not drawn)** control containing “Turn on” → P#014 `faceid`
* **REQUIRED (not drawn)** control containing “Why” → P#016 `applock-why`

**Agent's note.** Rebuilt to design p.15 and measured against the new capture: the card is 338 device px tall — the design's 338 — on #EFEFF0 rather than the old #F2F2F7, with the item text at 17.5 px on a 23.5 px line in a 277 px column, which is what makes the first item break where the design breaks ('Asks only after you leave the app for a / while', then 'changes and / account deletion'). The lock carries its keyhole dot, the key is the design's round bow with two teeth, the shield keeps its tick, and every Face ID mark in the chapter draws dot eyes. At 320 the tile, title and card tighten so the whole card stands clear of the buttons instead of being cut at the fold. Secondary ink is the app's --ink-2 (…

---
### P#016 · A#591 · `applock-why` · Face ID · what it is for
**NEW** · agent says built

**Purpose.** Explains in plain words why Face ID exists when the app stays signed in: it is App Lock, not a login step. Shown from the Face ID offer and from Settings › App Lock.

**Design notes (interactions).**
* Turn on Face ID → system Face ID prompt (9).
* Not now → Home. You can turn it on later in Settings.
* Only appears at sign-in when App Lock is on and the session has ended.

**Way in.** **INTENDED** — The wiring table already names it: on settings-applock the control 'Why' goes here. The drawing shows that control without the tap. Build the tap.

**Controls and where they go.**
* [ScanFace] Turn on Face ID → P#014 `faceid`
* Not now → P#069 `home-foryou`
* Back / close → previous screen (1 control)

**Cross-references resolved.** “(9)” = P#014 `faceid`

**Agent's note.** Rebuilt to design p.16: the title is set at 34 px, so its ink measures 397 by 60 device px against the design's 398 by 60 — it was 374 by 56 at 32 px. The three numbered cards keep the design's line breaks, the Face ID tile in card 2 and the mark in the button use dot eyes, and the clock in card 3 points at two o'clock rather than three. Card 1 is 93 px against the design's 93, cards 2 and 3 112 against 112, and the info box below them 83 against 83. At 320 the type and card padding tighten so card 3 and the info box both sit above the pinned foot. Secondary ink is the app's --ink-2 (#5F6367) where the page prints #86868B — labels, helper and subtitle lines alike — kept darker for contrast;…

---
### P#017 · A#011 · `applock-locked` · App locked
**NEW** · agent says built · state: Locked

**Purpose.** What you see when you come back after the lock time. Face ID runs automatically; the button is only a fallback.

**Design notes (interactions).**
* Face ID success → straight to where you were.
* Use passcode → device passcode.
* Sign out → Sign out alert (for lost phones).

**Way in.** Tap from P#505 `settings-applock` (Preview the lock screen…).

**Controls and where they go.**
* Try Face ID again → P#069 `home-foryou`
* Use passcode → P#009 `signin`

**Agent's note.** Rebuilt to design p.17 to the design's own tile: 196 device px tall from y 568 to 763 (was 192 px from y 550), a 2 device px rim at #4EAF8E over an interior gradient from #30A27B to #2E9271, and an 80 px lock (was 74). With the tile on the design's baseline the gap above the title is the design's 57 px instead of 78, and the 67 px face mark starts at the design's y 1031. The title ink is 533 device px against the design's 534, and the two foot actions sit where the design puts them. At 320 the tile, type and foot tighten so 'Use passcode' is on the screen and the face mark is clear of the buttons. The dark panel shows the same tile in both themes, as the page draws it; the two foot actions …

---
### P#018 · A#012 · `forgot` · Forgot password
**NEW** · agent says built

**Purpose.** Sends a reset link to the recovery email. Never reveals whether an ID exists.

**Design notes (interactions).**
* Send link → confirmation screen.

**Way in.** Tap from P#009 `signin` (Forgot password?), P#011 `signin-error` (Forgot password?), P#011 `signin-error` (Reset password by email), P#028 `su-id-exists` (Reset my password), P#552 `state-ratelimit` (Reset password).

**Controls and where they go.**
* Send reset link → P#019 `forgot-sent`
* Back / close → previous screen (1 control)

**Agent's note.** Rebuilt to design p.18: 'Reset your password' at 35 px with the 18 px two-line subtitle, the 14 px 'Matric / Staff ID' label, one 54 px field carrying GSU/21/CSC/1042 under the 2 px green ring with the ID-card mark, and the green Send reset link in the foot. 'Forgot your password?' and the recovery helper are gone. Field 254–312 against the design's 255–313. Secondary ink is the app's --ink-2 (#5F6367) where the page prints #86868B — labels, helper and subtitle lines alike — kept darker for contrast; it is the chapter's one deliberate colour departure. In dark the well takes #1D1D1F under the green ring and Send reset link prints a black label.

---
### P#019 · A#013 · `forgot-sent` · Reset link sent
**NEW** · agent says built · state: Success

**Purpose.** Confirms delivery with a masked email and a resend timer (real delivery, never a fake success).

**Design notes (interactions).**
* Open Mail → system Mail app.
* Resend enabled after 30 s.

**Way in.** Tap from P#018 `forgot` (Send reset link), P#533 `pw-expired` (Send me a new link).

**Controls and where they go.**
* [Mail] Open Mail → toast "Opening your mail app…"
* Back to sign in → P#009 `signin`
* Back / close → previous screen (1 control)
* **REQUIRED (not drawn)** control containing “Back to sign in” → P#009 `signin`
* **REQUIRED (not drawn)** “Resend” → toast "New link sent"

**Agent's note.** Rebuilt to design p.19 and re-read against this pass's capture: the masked address is the page's six bullets in the body's own grey — 'i••••••@gmail.com' — where the app printed five in near-black, so the first subtitle line now measures 303.5 px against the design's 319 at the same 18 px. 'Back to sign in' drops to 18 px and its ink lands on the design's 112.5 exactly; 'Resend available in 0:24' drops to 14.5 px and lands on 145.5 against 145. The 104 px mail tile, the 209 px title and the 52 px Open Mail button are unchanged, and at 320 the subtitle takes the design's three lines with the whole foot — Open Mail, Back to sign in, the resend line — above the fold. Secondary ink is the app's…

---
### P#020 · A#319 · `pw-new` · Set a new password
**NEW** · agent says built · state: Weak + mismatch

**Purpose.** The page the email link opens. Strength meter, rule checklist and a match check update live. The button stays disabled until all rules pass.

**Design notes (interactions).**
* Eye icon → shows both fields.
* Save password → Password changed (pw-done).
* Link too old → Reset link expired (pw-expired).

**Way in.** **TRIGGER** — Reached by the link in the reset email (outside the app), opened in the app or web. 'Open Mail' on forgot-sent only opens the mail app.

**Controls and where they go.**
* Save password → P#534 `pw-done`
* Back / close → previous screen (1 control)

**Scenarios (STATE-MATRIX, checked in round 2).** CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: Weak strength bar + rule checklist (2 of 3 ticked) and the 'passwords don't match' error on the confirm field, both at once; keyboard area grey. Not drawn: Strong password + match (button enabled), empty state (button disabled), show-password eye on both fields. Build: One route. States: empty / weak / strong; confirm: empty / mismatch / match. Button is disabled until all rules pass and the fields match. Button pinned under the form (D-023). Fault D-023. (1) Weak · (2) mismatch

**Agent's note.** Rebuilt to design p.20: the red strength fill is 104.5 px against the design's 104 (166 device px before), the rule circles are 15 px against the design's 14 (42 before), and the label, the helper and the open rules sit on the design's greys at 400 weight instead of near-black at 600. The 375 layout is untouched — Save password still follows the confirm field — and at 320 the title, labels and both wells tighten so the confirm field and its 'Passwords don't match yet' line both sit above the pinned Save button instead of under it. Secondary ink is the app's --ink-2 (#5F6367) where the page prints #86868B — labels, helper and subtitle lines alike — kept darker for contrast; it is the chapter…

---
### P#021 · A#014 · `su-role` · Sign up 1 · Who are you?
**NEW** · agent says built

**Purpose.** Role decides verification path: students use matric + review, staff use staff ID + admin approval.

**Design notes (interactions).**
* Tap a card to select (haptic).
* Continue → ID entry.

**Way in.** Tap from P#005 `auth-welcome` (Create account), P#009 `signin` (Create account).

**Controls and where they go.**
* [GraduationCap] Student Matric number · reviewed in under 2… → P#026 `su-id`
* [Presentation] Lecturer Staff ID · approved by admin → P#026 `su-id`
* [BuildingComplex] Staff or office Registry, Bursary, ICT, S… → P#026 `su-id`
* [Sparkles] Applicant Not admitted yet? Wait in a read-only … → P#026 `su-id`
* Continue → P#026 `su-id`
* Back / close → previous screen (1 control)
* **REQUIRED (not drawn)** control containing “Lecturer” → P#022 `su-lecturer`
* **REQUIRED (not drawn)** control containing “Staff” → P#023 `su-staff`
* **REQUIRED (not drawn)** control containing “Applicant” → P#024 `su-applicant`

**Agent's note.** Rebuilt to design p.21: the unselected cards are #EFEFF0 rather than the bluish #F2F2F7, Staff or office is the windowed office block with a door in place of the columned temple, and Applicant is the design's sparkle — big four-point star, small plus, dot. The subtitles sit at 15 px in the design's 215 px column, with the Student line held to 196 px so it breaks at the design's 'reviewed in / under 24h', and a soft break after 'read-' so Applicant breaks at the design's hyphen. At 320 the title, icons and card padding tighten so all four cards, Applicant included, sit above Continue. Secondary ink is the app's -- ink-2 (#5F6367) where the page prints #86868B — labels, helper and subtitle li…

---
### P#022 · A#306 · `su-lecturer` · Lecturer sign-up
**NEW** · agent says built

**Purpose.** Staff ID, department and the courses taught. Lecturers are approved by an admin, never automatically, and get lecturer tools only after approval.

**Design notes (interactions).**
* Add course → course picker.
* Continue → Staff email confirmation (su-staff-email).
* Wrong role? → Who are you? (14).

**Way in.** **INTENDED** — The wiring table already names it: on su-role the control 'Lecturer' goes here. The drawing shows that control without the tap. Build the tap.

**Controls and where they go.**
* Continue → P#055 `su-staff-email`
* Back / close → previous screen (1 control)

**Cross-references resolved.** “(14)” = P#021 `su-role`

**Agent's note.** Rebuilt to design p.22 and re-read against this pass's capture: the three wells now take the page's neutral #EFEFF0 (they were drawing the bluish #F2F2F7), each 54 px tall at y 241 / 338 / 435 against the design's 244 / 339 / 435, under 14 px labels and with the design's own field copy. The title keeps the page's break ('Tell us about your / teaching'), the four-step bar shows the design's two green segments at 4 px on 6 px gaps, and the helper line sits 4 px below the design's baseline. The Continue foot is at the design's y 768–818 and its 50 px height. At 320 the helper takes two lines and the last well still clears the pinned foot by 30 px. Secondary ink is the app's --ink-2 (#5F6367) w…

---
### P#023 · A#307 · `su-staff` · Staff or office sign-up
**NEW** · agent says built

**Purpose.** Registry, Bursary, ICT, Security, Library and faculty offices. Needs a work email so official notices can never be faked.

**Design notes (interactions).**
* Office → picker (Registry, Bursary, ICT, Security, Faculty office…).
* Work email must end in the school domain; a link is sent to confirm it.
* Approved by an admin with the Offices role.

**Way in.** Tap from P#055 `su-staff-email` (Use a different email).

**Controls and where they go.**
* Send confirmation link → P#055 `su-staff-email`
* Back / close → previous screen (1 control)

**Agent's note.** Rebuilt to design p.23 and re-read against this pass's capture: the three wells take the page's #EFEFF0 (the app was drawing the bluish #F2F2F7 there) at the design's 54 px and its y 244 / 339 / 435 to within a pixel, so Office, Staff ID and Work email line up with the page. The title keeps its break after 'you' ('Which office are you / with?'), the four-step bar carries two green segments, and Send confirmation link sits in the foot at the design's y 768–818. At 320 the title takes the narrower two-line break and the last well clears the pinned foot by 93 px. Secondary ink is the app's --ink-2 (#5F6367) where the page prints #86868B — labels, helper and subtitle lines alike — kept darker f…

---
### P#024 · A#308 · `su-applicant` · Applicant sign-up
**NEW** · agent says built

**Purpose.** For people without a matric number yet. They can look around, follow the admission news and message the admissions office. The full community unlocks once admitted.

**Design notes (interactions).**
* Continue → Recovery email → Email code → Pending review.
* When admitted, add matric number from Account to upgrade.

**Way in.** Tap from P#027 `su-id-format` (I don’t have a matric n…).

**Controls and where they go.**
* Continue → P#034 `su-email`
* Back / close → previous screen (1 control)

**Agent's note.** Rebuilt to design p.24 and re-read against this pass's capture: the two wells take the page's #EFEFF0 at 54 px, at y 297 and 394 against the design's 296 and 391, with 'Optional, helps us confirm you' under the second and the lavender notice below it at the design's #EAEAFA. The title keeps the page's break ('Welcome, future / Gombe student') and the subtitle its two lines, and the bar's two green segments sit directly under the copy. At 320 the notice ends at y 538 — 26 px clear of the pinned Continue at 564 — and the title takes the narrower break. Secondary ink is the app's --ink-2 (#5F6367) where the page prints #86868B — labels, helper and subtitle lines alike — kept darker for contras…

---
### P#025 · A#309 · `su-graduate` · Graduate sign-up
**NEW** · agent says built

**Purpose.** Alumni keep their GSU circle. The account is flagged Graduate: they can post, connect and chat, but class tools and anonymous posting are off.

**Design notes (interactions).**
* Graduation year → wheel picker.
* Proof of graduation is optional but speeds review.
* Continue → Recovery email.

**Way in.** Tap from P#032 `su-level-list` (Graduate · finished at …).

**Controls and where they go.**
* Continue → P#034 `su-email`
* Back / close → previous screen (1 control)

**Agent's note.** Built to design p.25: 'Graduate' in the centred header over the back chevron, 'You made it. Stay connected.' breaking after 'Stay', one green segment of the four-step bar under it, the three filled wells at 54 px on 16 px radius (GSU/17/ECO/0388 with the ID-card mark, 2021 with the cap, Economics with the book), then the indigo 'GRADUATE BADGE ON YOUR PROFILE' pill — 238 by 20 px at 12 px/700 against the page's 229 by 19.5 — and Continue in the pinned foot at the design's y 768. This is a new route: the app's sign-up has no graduate door, and the matric well is printed rather than typed because the design shows it already known. Difference, stated: the wells begin about 10 px lower than the…

---
### P#026 · A#015 · `su-id` · Sign up 2 · Matric number
**NEW** · agent says built

**Purpose.** Live-validated matric format with a department guess from the code.

**Design notes (interactions).**
* Valid format shows green check + detected department.
* Duplicate ID → inline error with Sign in link.

**Way in.** Tap from P#021 `su-role` ([GraduationCap] Student…), P#021 `su-role` ([Presentation] Lecturer…), P#021 `su-role` ([BuildingComplex] Staff…), P#021 `su-role` ([Sparkles] Applicant No…), P#021 `su-role` (Continue), P#027 `su-id-format` (Continue).

**Controls and where they go.**
* Continue → P#029 `su-details`
* Back / close → previous screen (1 control)

**Agent's note.** Built to design p.26: the '2 of 6' count at the right over a six-segment bar with two green, no centred header because the page has none, the 35 px 'Your matric number', 'Exactly as on your student ID card.', one 54 px well holding GSU/21/CSC/1042 under the 2 px green ring with the ID-card mark and the green tick, then the pale-green guess chip reading 'Looks like Computer Science · 2021 intake' on one line, and Continue in the flow 24 px under it. Difference, stated: the chip is 15 px in an 11 px inset where the page sets 15.5 in 14 — at the page's own measure the string ran past the column and broke to two lines, and one line is what the page shows. Difference, stated: Continue sits 27 px…

---
### P#027 · A#297 · `su-id-format` · Sign-up · matric number looks wrong
**NEW** · agent says built · state: Error

**Purpose.** The pattern is checked as the person types. The error shows the exact shape expected, with an example, so they can find it on their ID card.

**Design notes (interactions).**
* Help link → ‘Where do I find it?’ sheet with a photo of an ID card.
* I don’t have one → Applicant sign-up (su-applicant).

**Way in.** **STATE** — Inline error while typing in su-id when the pattern does not match GSU/yy/DEP/nnnn. Same route.

**Controls and where they go.**
* I don’t have a matric number → P#024 `su-applicant`
* Continue → P#026 `su-id`
* Back / close → previous screen (1 control)

**Agent's note.** Built to design p.27: the centred 'Your matric number' header, 'What’s your matric number?' on two lines with the page's apostrophe, 'It’s printed on your student ID card.', the red ring well holding GSU/21/CSC/104 with the ID-card mark, the 15.5 px error line 'Check the format: GSU/21/CSC/1042 (school / year / dept / number)' breaking exactly where the page breaks it — after '(school /' — then 'I don’t have a matric number' over 'Where do I find it?'. Both lines are real doors: the first returns to the role question, the second opens the format note. Difference, stated: the form sits about 25 px lower than the page's, the app's two-line 35 px title taking more height than the page's. At 32…

---
### P#028 · A#298 · `su-id-exists` · Sign-up · this ID already has an account
**NEW** · agent says built · state: Error

**Purpose.** If someone already registered this matric number the app never reveals who. It offers sign-in, reset, or ‘this isn’t me’, which opens a support case for identity theft.

**Design notes (interactions).**
* Sign in → Sign in with the ID prefilled.
* Reset password → Forgot password.
* This isn’t me → Support form, tagged ‘ID in use’, answered within 24 h.

**Way in.** **STATE** — Server says the ID is registered. Same route, two buttons: Sign in instead -> signin, Reset my password -> forgot.

**Controls and where they go.**
* Sign in instead → P#009 `signin`
* Reset my password → P#018 `forgot`
* This isn’t me → P#525 `settings-help`
* Back / close → previous screen (1 control)

**Agent's note.** Built to design p.28: the centred header, 'You may already have an account' on two lines at 375, 'GSU/21/CSC/1042 is already registered.' on one line in the body's grey, the matric well printed read-only, then the page's pair — 'Sign in instead' on the pale-green tint at 52 px and 'Reset my password' on the fill, 18 px apart — and 'This isn't me' 20 px under them in the brand green at 17/600. Difference, stated: none found against this pass's capture; the page's five blocks are in the page's order at both widths, and where the page has no 320 frame the title simply takes two lines earlier. Secondary ink is the app's --ink-2 (#5F6367) where the page prints #86868B — labels, helper and subtit…

---
### P#029 · A#016 · `su-details` · Sign up 3 · Your details
**NEW** · agent says built

**Purpose.** Name, department, level and optional profile photo. Pickers use native iOS wheels.

**Design notes (interactions).**
* Photo tile → Camera/Photos action sheet.
* Department → searchable list sheet.

**Way in.** Tap from P#026 `su-id` (Continue), P#030 `su-photo-sheet` ([CaseUpper] Use my init…), P#030 `su-photo-sheet` ([Trash] Remove photo), P#031 `su-dept-list` (Computer Science [Check]), P#031 `su-dept-list` (Biochemistry), P#031 `su-dept-list` (Microbiology) +5 more.

**Controls and where they go.**
* Continue → P#034 `su-email`
* Back / close → previous screen (1 control)
* **REQUIRED (not drawn)** control containing “Photo” → P#030 `su-photo-sheet`
* **REQUIRED (not drawn)** control containing “Department” → P#031 `su-dept-list`
* **REQUIRED (not drawn)** control containing “Level” → P#032 `su-level-list`
* **REQUIRED (not drawn)** control containing “Handle” → P#033 `su-handle-taken`

**Agent's note.** Built to design p.29: the '3 of 6' count over a six-segment bar with three green, the 95 px photo circle with its camera mark and the 40 px green add button over the corner, then four wells at 54 px — Full name 'Ibrahim Musa', Display handle 'ibro_m', the 15 px 'gsuconnect.com/ibro_m' line, Department 'Computer Science' and Level '200 Level' with the up/down marks — and Continue in the foot at y 768. Both pickers are real doors: Department opens 31, Level opens 32, and the choice comes back to this screen. Difference, stated: none by measurement at 375 — the avatar starts on the page's line and the wells on the page's. At 320, where the page has no frame, the avatar shrinks to 62 px, the we…

---
### P#030 · A#293 · `su-photo-sheet` · Sign-up · profile photo chooser
**NEW** · agent says built · state: Sheet

**Purpose.** The photo circle on ‘Your details’ opens three choices. Initials are always available, so a photo is never required.

**Design notes (interactions).**
* Take photo → Camera permission (32) then Camera.
* Choose from library → Photo access (33) then the gallery.
* Use my initials → closes, circle shows IM on green.
* Remove photo appears only when one is set.

**Way in.** **INTENDED** — The wiring table already names it: on su-details the control 'Photo' goes here. The drawing shows that control without the tap. Build the tap.

**Controls and where they go.**
* [Camera] Take photo [ChevronRight] → P#063 `perm-camera`
* [Image] Choose from library [ChevronRight] → P#064 `perm-photos`
* [CaseUpper] Use my initials Green circle with IM [ChevronRi… → P#029 `su-details`
* [Trash] Remove photo → P#029 `su-details`
* Back / close → previous screen (1 control)

**Cross-references resolved.** “(32)” = P#063 `perm-camera`; “(33)” = P#064 `perm-photos`

**Agent's note.** Built to design p.30: the four-row sheet over the dimmed details skeleton — Take photo (green), Choose from library (blue), Use my initials (indigo, 'Green circle with IM' on a second line) each with its chevron, then Remove photo (red) with none, as the page draws it. Rows are 52 px on the page's hairlines, the tiles 44 px, the inset 20, the grabber 8 px in, and the sheet is the only white under the scrim. Difference, stated: the sheet is about 34 px shorter than the page's and so starts that much lower — the page's title band is 61 px against the app's 54 — while the rows themselves match. At 320 the sheet takes the full width and its rows stay 52 px. Secondary ink is the app's --ink-2 (#…

---
### P#031 · A#294 · `su-dept-list` · Sign-up · department list
**NEW** · agent says built

**Purpose.** Searchable list grouped by faculty. If a department is missing, the last row lets the person type it and an admin adds it later.

**Design notes (interactions).**
* Search → filters faculties and departments live.
* Tap a department → back to Your details with it filled.
* ‘My department isn’t listed’ → type-your-own sheet; Admin · Departments gets a request.

**Way in.** **INTENDED** — The wiring table already names it: on su-details the control 'Department' goes here. The drawing shows that control without the tap. Build the tap.

**Controls and where they go.**
* Computer Science [Check] → P#029 `su-details`
* Biochemistry → P#029 `su-details`
* Microbiology → P#029 `su-details`
* Mathematics → P#029 `su-details`
* Economics → P#029 `su-details`
* Mass Communication → P#029 `su-details`
* Political Science → P#029 `su-details`
* Law → P#029 `su-details`
* [CirclePlus] My department isn’t listed [ChevronRight] → toast "Request sent to an admin"
* Back / close → previous screen (1 control)

**Scenarios (STATE-MATRIX).** List plus the 'my department is missing' form (typed name goes to an admin). (1) Search + faculty groups · (2) Missing department (type it)

**Agent's note.** Built to design p.31: Cancel at the left of the top strip in the brand green (the page's word, not a chevron), 'Department' centred, the search strip with the page's magnifier, then faculty groups under 13.5 px upper-case heads with 52 px rows on hairlines, the green tick on the selected department, and the orange '+' tile 'My department isn't listed · Tell us' with its chevron pinned under the list. Difference, stated: the strip counts 64 — the app's live department register — where the page prints 38, and nothing is rounded to the page's number. Difference, stated: the page's own list is short enough that its three faculty heads, its ticked Computer Science and Law all fit one screen; the…

---
### P#032 · A#295 · `su-level-list` · Sign-up · level list
**NEW** · agent says built · state: Sheet

**Purpose.** Every level a GSU person can be, including postgraduate, graduate and staff, so nobody has to lie to continue.

**Design notes (interactions).**
* Tap a level → closes with it selected.
* Graduate → also asks for graduation year and continues on the Graduate sign-up (su-graduate).
* Staff → switches the whole form to the lecturer or office path.

**Way in.** **INTENDED** — The wiring table already names it: on su-details the control 'Level' goes here. The drawing shows that control without the tap. Build the tap.

**Controls and where they go.**
* Graduate · finished at GSU → P#025 `su-graduate`
* Back / close → previous screen (1 control)

**Agent's note.** Built to design p.32: the sheet over the dimmed details skeleton with its grabber, 'Your level' centred, and the page's nine rows — 100 to 600 level (600 carrying '(Medicine, Pharmacy)'), Postgraduate, Graduate · finished at GSU and Staff — at 52 px on the page's hairlines, with the page's white below Staff and the green tick on the selected level. Difference, stated: the page writes '200 level' here and '200 Level' on screen 29, so the tick compares without case and the screen returns the list's own spelling. Difference, stated: the sheet's top sits within 10 px of the page's at 375, and at 320 all nine rows still fit above the home bar. Secondary ink is the app's --ink-2 (#5F6367) where t…

---
### P#033 · A#296 · `su-handle-taken` · Sign-up · handle problems
**NEW** · agent says built · state: Error

**Purpose.** Handles are 3 to 20 characters: letters, numbers, dot and underscore. If one is taken we offer three free alternatives so people don’t guess.

**Design notes (interactions).**
* Suggestions → fill the field.
* Bad characters are rejected as you type, with the rule shown in red.
* Handle can be changed once every 30 days from Edit profile.

**Way in.** **STATE** — Handle field error states (taken + three free alternatives, too short, bad characters). Same route. NOT a destination even though the wiring table points the Handle row here.

**Controls and where they go.**
* Continue → P#034 `su-email`
* Back / close → previous screen (1 control)
* 3 local control(s) (chips, toggles, segments): state change only

**Scenarios (STATE-MATRIX).** Error states of the Handle field on su-details. (1) Taken + 3 alternatives · (2) Too short / too long · (3) Bad characters · (4) Reserved name

**Agent's note.** Built to design p.33: the centred 'Your details' header — the page names the step, not the field — 'Pick your @handle' at 35 px, 'This is how people find you.', the 14 px 'Handle' label, the red ring well with its @ mark and the taken value, the 15.5 px '⚠ @ibro_m is taken', then 'Or try this' over a filled well carrying the sparkle and 'ibro.m_csc', the 15 px rule line and the three chips, the selected one black on #0B0F0D. Difference, stated: the chips are 16 px in a 13 px inset and 25 px tall so all three hold the page's one line at 375; at 320, where the page has no frame, they take two lines. Difference, stated: the form sits about 15 px lower than the page's for the same leading reaso…

---
### P#034 · A#017 · `su-email` · Sign up 4 · Recovery email
**NEW** · agent says built

**Purpose.** A real email is required to recover access. Explained in one line, never marketed to.

**Design notes (interactions).**
* Continue sends a 6-digit code (next screen variant not shown: standard OTP).

**Way in.** Tap from P#024 `su-applicant` (Continue), P#025 `su-graduate` (Continue), P#029 `su-details` (Continue), P#033 `su-handle-taken` (Continue), P#037 `su-code-expired` (Use a different email).

**Controls and where they go.**
* Continue → P#035 `su-email-code`
* Back / close → previous screen (1 control)

**Agent's note.** Built to design p.34: the '4 of 6' count over the six-segment bar with four green, 'Add a recovery email' on two lines, the page's two-line subtitle, the 58 px well holding ibrahim.musa@gmail.com under the green ring and the envelope mark, then the info card with the filled green shield the page draws — not an outline — and 'Your matric number stays hidden from other students. Only your name and department show.' at 16 px in the body's grey, and Continue in the flow. Difference, stated: the card's copy takes two lines at 375 as the page's does and three at 320, where the page has no frame. Difference, stated: Continue sits about 26 px lower than the page's. Secondary ink is the app's --ink-…

---
### P#035 · A#018 · `su-email-code` · Email code
**NEW** · agent says built

**Purpose.** Six boxes, resend timer, wrong and expired states. The earlier note said ‘not shown’; it is now drawn.

**Design notes (interactions).**
* Auto-advance between boxes; paste fills all six.
* Resend after 30 s.
* Wrong → shake + message. Expired → ‘Send a new code’.

**Way in.** Tap from P#034 `su-email` (Continue).

**Controls and where they go.**
* Verify → P#038 `su-password`
* Back / close → previous screen (1 control)

**Agent's note.** The six-digit email code, built to design p.35: the five-segment step bar at 5 of 6, 'Enter the 6-digit code', the masked address under it, six boxes with 4 8 2 filled and the green ring on the next empty one, and Verify in the foot. At 320 the title takes two lines and the boxes stay 40 px; in dark the empty boxes are #1C1C1E under the green ring and Verify prints a black label.

---
### P#036 · A#291 · `su-code-wrong` · Email code · wrong code
**NEW** · agent says built · state: Error

**Purpose.** The six boxes shake and turn red. Two tries are left before a 60-second pause. Nothing is cleared except the boxes.

**Design notes (interactions).**
* Boxes → shake + red ring, keyboard stays open.
* ‘Send a new code’ → Email code with a fresh 60-second countdown.
* Wrong 5 times → Too many attempts (237).

**Way in.** Tap from P#037 `su-code-expired` ([Send] Send a new code), P#536 `recovery-later` (Send code).

**Controls and where they go.**
* Send a new code → P#037 `su-code-expired`
* Back / close → previous screen (1 control)

**Cross-references resolved.** “(237)” = P#552 `state-ratelimit`

**Agent's note.** The wrong-code state, built to design p.36: the same header, the four entered boxes ringed red, the red 'That code is wrong, 2 tries left.' line under them, 'Didn't get it? Send a new code' beneath that, and the keypad up. Difference, stated: the app draws its own keypad where the page shows the system one, so the keys are the app's 40 px tiles at both widths.

---
### P#037 · A#292 · `su-code-expired` · Email code · expired, send again
**NEW** · agent says built · state: Expired

**Purpose.** Codes last 10 minutes. After that the boxes are greyed and the only action is Send a new code. A countdown stops people tapping it ten times.

**Design notes (interactions).**
* Send a new code → ‘New code sent’ toast, boxes reset.
* Change email → Sign up 4 · Recovery email.
* Resend is disabled for 60 s after each tap.

**Way in.** Tap from P#036 `su-code-wrong` (Send a new code).

**Controls and where they go.**
* [Send] Send a new code → P#036 `su-code-wrong`
* Use a different email → P#034 `su-email`
* Back / close → previous screen (1 control)

**Agent's note.** The expired code, built to design p.37: 'That code has expired' with the ten-minute line, the five boxes dimmed to the page's grey, 'Send a new code' in the foot with the sparkle mark, and 'Use a different email' under it. Difference, stated: the app keeps the submitted 4 8 2 1 0 readable in the dimmed boxes where the page leaves them blank — the numbers are what the student typed, and hiding them reads as data loss.

---
### P#038 · A#019 · `su-password` · Sign up 5 · Password
**REBUILD** · agent says built

**Purpose.** Live strength meter and rule checklist. Paste from password manager supported.

**Design notes (interactions).**
* Strong password enables Continue.
* iOS Strong Password suggestion appears above keyboard.

**Way in.** Tap from P#035 `su-email-code` (Verify).

**Controls and where they go.**
* Continue → P#039 `su-terms`
* Back / close → previous screen (1 control)

**Agent's note.** The password step, built to design p.38: the six-segment bar at 5 of 6, 'Create a password', the 54 px well with its dots and the eye toggle, and the strength rule — the green rule row with 'Strong' at its right, then the three ticked rules. Verified passwords open Continue in the foot; a short one leaves it dimmed, as the page draws the pair.

---
### P#039 · A#020 · `su-terms` · Sign up 6 · Age & community
**NEW** · agent says built

**Purpose.** 16+ gate and plain-language community promise. Under-18 path applies safer defaults.

**Design notes (interactions).**
* Date wheel under 18 → safer-defaults screen.
* Terms / Guidelines open in a sheet.

**Way in.** Tap from P#038 `su-password` (Continue).

**Controls and where they go.**
* Create account → P#040 `su-proof`
* Back / close → previous screen (1 control)

**Agent's note.** One last thing, built to design p.39: the three-part date wheels with 15 · April · 2003 selected, the three ticked community rules with their marks, the terms line and Create account. At 320 the wheels and rules tighten so the whole list and the foot stay on one screen. In dark the wheel wells take #1D1D1F and Create account prints a black label.

---
### P#040 · A#021 · `su-proof` · Proof you’re at GSU
**REBUILD** · agent says built

**Purpose.** Pick one: ID card photo, admission letter or a vouch from a verified colleague. Optional at sign-up (you can add it later) but it speeds up approval.

**Design notes (interactions).**
* ID card / Letter → camera or photo picker, retake, remove.
* Vouch → pick a person; they get a request to Confirm or Decline.
* Continue without proof → review takes longer.

**Way in.** Tap from P#039 `su-terms` (Create account), P#041 `su-proof-camera` ([Image]), P#042 `su-proof-review` (Use this photo), P#042 `su-proof-review` ([Trash] Remove).

**Controls and where they go.**
* [IdCard] Student ID card photo [ChevronRight] → P#041 `su-proof-camera`
* [FileText] Admission letter [ChevronRight] → P#041 `su-proof-camera`
* [UserCheck] A classmate vouches for me [ChevronRight] → P#490 `vouch-request`
* Continue → P#045 `su-invite`
* Continue without proof → P#045 `su-invite`
* Back / close → previous screen (1 control)

**Agent's note.** The proof chooser, built to design p.40: the three routes in one grouped list — hairlines between rows in the light, a single #1C1C1E card in the dark — at 38 px tiles, with 'Continue without proof' under the foot. Difference, stated: the three marks read 1–2 px larger than the page's, and the row titles sit within half a point of the page's size; the rhythm of the rows is the page's 52/56.

---
### P#041 · A#301 · `su-proof-camera` · Proof · take the photo
**EXTEND** · agent says built

**Purpose.** Full-screen viewfinder with a card-shaped guide. Tips are short: flat, bright, all four corners.

**Design notes (interactions).**
* Shutter → Review photo.
* Flash / flip camera at the top.
* Choose from library → gallery.

**Way in.** Tap from P#040 `su-proof` ([IdCard] Student ID car…), P#040 `su-proof` ([FileText] Admission le…), P#042 `su-proof-review` ([RotateCcw] Retake), P#050 `su-edit-waiting` ([IdCard] Replace my pro…), P#054 `su-vouch-declined` (Upload my ID instead).

**Controls and where they go.**
* [Image] → P#040 `su-proof`
* (avatar / icon) → P#042 `su-proof-review`
* Back / close → previous screen (1 control)

**Agent's note.** The ID viewfinder, built to design p.41: the dashed frame on the near-black field, the three tip pills, the shutter with its ring, and the library and torch marks. The page draws this screen the same in dark, so the app does too — the 375 and 320 dark captures are pixel-identical to the light ones and differ only by the capture tag that records the theme they were shot under. The driver now fails a row whose dark file equals its light file, so this can never again be a silent copy.

---
### P#042 · A#302 · `su-proof-review` · Proof · review, replace or remove
**EXTEND** · agent says built

**Purpose.** After the shot the person sees exactly what the reviewer will see. Only reviewers with the Approvals role can open it, and it is deleted 30 days after a decision.

**Design notes (interactions).**
* Use this photo → Proof screen with a green tick.
* Retake → Camera.
* Remove → confirm, then back to Proof with nothing attached.

**Way in.** Tap from P#041 `su-proof-camera`.

**Controls and where they go.**
* Use this photo → P#040 `su-proof`
* [RotateCcw] Retake → P#041 `su-proof-camera`
* [Trash] Remove → P#040 `su-proof`
* Back / close → previous screen (1 control)

**Agent's note.** The photo check, built to design p.42: the ID card in its rounded frame — the app draws the card, the page photographs one — the purple 'Only the GSU Connect approvals team can see it' notice, and Use this photo, Retake and Remove in the foot. Difference, stated: the card's inner type is within a point of the page's and its subtitle and blurb run a half point under; the card drawing itself is the app's, not the page's photograph.

---
### P#043 · A#303 · `su-vouch-pick` · Vouch · pick a classmate
**NEW** · agent says built

**Purpose.** ‘A classmate vouches for me’ opens a person picker: only verified students from your department are shown. One vouch is enough at sign-up.

**Design notes (interactions).**
* Search → matric number, name or @handle.
* Ask → sends the request (202) and opens Waiting.
* Share a link instead → system share sheet with a one-time link.

**Way in.** Tap from P#053 `su-vouch-wait` (Ask someone else), P#054 `su-vouch-declined` (Ask someone else).

**Controls and where they go.**
* Hauwa Yusuf @hauwa.y · 400L Ask → P#053 `su-vouch-wait`
* Ask → P#053 `su-vouch-wait`
* Sani Garba @sanigarba · 300L Ask → P#053 `su-vouch-wait`
* Zainab Aliyu @zee.aliyu · 100L Ask → P#053 `su-vouch-wait`
* Chidi Okafor @chidi.o · 200L Ask → P#053 `su-vouch-wait`
* Blessing Eze @blessing.e · 300L Ask → P#053 `su-vouch-wait`
* [Link] Share a vouch link instead → toast "Link ready to share"
* Back / close → previous screen (1 control)

**Cross-references resolved.** “(202)” = P#490 `vouch-request`

**Agent's note.** Who can vouch for you, built to design p.43: the search strip, the 'Computer science · verified' head, the six verified classmates at 52 px rows with @handle · level under each name and the Ask pill on the green at every row's right, then 'Share a vouch link instead' in the foot.

---
### P#044 · A#022 · `su-under18` · Under-18 safer defaults
**NEW** · agent says built · state: Variant

**Purpose.** If age is 16–17: private account, no anonymous posting, DMs from connections only. Parent-friendly wording.

**Design notes (interactions).**
* Continue applies defaults and proceeds to invite code.
* Defaults can be loosened at 18 automatically.

**Way in.** **TRIGGER** — After su-terms Continue, if the date of birth makes the person 16-17, show this once before the next step; Continue -> su-proof.

**Controls and where they go.**
* Continue → P#045 `su-invite`
* Back / close → previous screen (1 control)

**Agent's note.** The under-18 safer defaults, built to design p.44: the blue shield tile at the page's size, 'Safer by default' with its two-line subtitle, then the four protections — Private account, Anonymous posting is off, Messages from your connections, Location sharing off — on the page's hairlines in the light and one #1C1C1E card in the dark. At 320 the tile, the title and the rows tighten so the last protection clears the pinned Continue by more than a hundred pixels instead of ending under it.

---
### P#045 · A#023 · `su-invite` · Invite code (optional)
**NEW** · agent says built

**Purpose.** A class rep or ambassador code fast-tracks account review. Skipping is always allowed.

**Design notes (interactions).**
* 6 boxes auto-advance and accept paste.
* Valid code shows the inviter’s name for trust.

**Way in.** Tap from P#040 `su-proof` (Continue), P#040 `su-proof` (Continue without proof), P#044 `su-under18` (Continue), P#053 `su-vouch-wait` (Continue).

**Controls and where they go.**
* Skip → P#047 `su-pending`
* Apply code → P#047 `su-pending`
* Back / close → previous screen (1 control)
* **REQUIRED (not drawn)** control containing “Apply” → P#046 `su-invite-bad`

**Agent's note.** The invite code, built to design p.45 and shot with the keyboard up: six boxes with G S U 7 K filled and the green ring on the last, the black-on-green VALID badge at the field's right, the Amina Bello · Class rep row, Apply code, and the keyboard with return live. A browser cannot raise the system keyboard, so the frame is the app's own keyboard behind a capture-only ?kb=1 door; nothing else in the flow shows it.

---
### P#046 · A#300 · `su-invite-bad` · Sign-up · invite code problems
**NEW** · agent says built · state: Error

**Purpose.** One field, four honest messages. The reason is specific so people know whether to ask for a new code or just skip. Codes are always optional.

**Design notes (interactions).**
* Skip for now → Pending review without a code.
* Message changes with the cause: wrong · expired · all used · stopped by the person who made it.

**Way in.** **STATE** — Error text under the invite-code field after Apply. 'Skip' -> su-pending.

**Controls and where they go.**
* Apply code → toast "Checking the code…"
* Skip for now → P#047 `su-pending`
* Back / close → previous screen (1 control)
* **REQUIRED (not drawn)** control containing “Skip” → P#047 `su-pending`

**Scenarios (STATE-MATRIX).** Four honest messages under the invite field. (1) Code not found · (2) Code used up · (3) Code expired · (4) Code from a blocked chain

**Agent's note.** The invite code with every refusal printed, built to design p.46: the red-ringed well holding CSC200-BH3K2PA, the red line under it, then the four routes — Wrong, Expired, and Stopped — each with what the app would say and its own action, Apply code in the foot and 'Skip for now' beneath. At 320 the four cards still clear the foot.

---
### P#047 · A#024 · `su-pending` · Pending review
**REBUILD** · agent says built · state: Waiting

**Purpose.** A friendly waiting room with queue position, estimated time and a read-only peek so the wait never feels dead.

**Design notes (interactions).**
* Notify me → push permission.
* Browse while you wait → limited read-only Home.
* Status updates live; approval triggers celebration.

**Way in.** Tap from P#045 `su-invite` (Skip), P#045 `su-invite` (Apply code), P#046 `su-invite-bad` (Skip for now), P#049 `su-moreinfo` (Send answer), P#111 `home-pending` ([Hourglass] Your accoun…), P#532 `su-failed` (Try again).

**Controls and where they go.**
* [Bell] Notify me when approved → P#062 `perm-push`
* Browse while I wait → P#111 `home-pending`
* **REQUIRED (not drawn)** control containing “Edit” → P#050 `su-edit-waiting`

**Agent's note.** In review, built to design p.47: the hourglass in its green ring, 'We're reviewing you', the two-line promise, then the three facts — Position in queue #12, Estimated time ~3 hours, Submitted Today, 9:20 AM — on the page's hairlines, with 'Notify me when approved' in the foot and 'Browse while I wait' under it. The queue number and the estimate are printed as the page prints them; the app has no queue service to read a real one from yet.

---
### P#048 · A#316 · `su-rejected` · Account not approved
**REBUILD** · agent says built

**Purpose.** The reason is written by the reviewer in plain words. The person can fix and resend once, or appeal to a second reviewer.

**Design notes (interactions).**
* Correct and send again → Edit details (su-edit-waiting).
* Appeal → Appeal (appeal-write).
* Contact support → Help.

**Way in.** Tap from P#582 `admin-reject-reasons` (Refuse).

**Controls and where they go.**
* Correct and send again → P#050 `su-edit-waiting`
* Appeal this decision → P#520 `appeal-write`
* Contact support → P#525 `settings-help`

**Agent's note.** Not approved, built to design p.48: the red cross tile, 'We couldn't approve this yet', the reason line, the reviewer's note — now in a filled card, #1C1C1E in the dark with the page's icon, label, quote and byline — then Correct and send again, Appeal this decision and Contact support. Difference, stated: the tile measures 98 px against the page's 104.

---
### P#049 · A#317 · `su-moreinfo` · More information asked
**NEW** · agent says built

**Purpose.** When an admin taps ‘Request more info’ the waiting person gets this: the question, a text box, and an optional extra photo.

**Design notes (interactions).**
* Send → Pending review (back in the queue, at the front).
* Add photo → camera or library.
* Push + email tell them it is waiting for them.

**Way in.** Tap from P#582 `admin-reject-reasons` (Ask for more info).

**Controls and where they go.**
* Send answer → P#047 `su-pending`
* Back / close → previous screen (1 control)

**Agent's note.** The reviewer's question, built to design p.49: the green from-the-approvals-team panel with the question and the room, the prefilled answer well with its caret, 'Add a photo (optional)' under it, and Send answer in the foot.

---
### P#050 · A#318 · `su-edit-waiting` · While waiting · edit my details
**REBUILD** · agent says built

**Purpose.** From Pending review the person can fix details, replace the proof, see the status timeline or contact support. Changing details puts them back at the end of the queue only for identity fields.

**Design notes (interactions).**
* Edit details → fields editable except matric number (needs support).
* Replace proof → Proof camera.
* Status → timeline: Sent · In review · Decision.
* Contact support → Help.

**Way in.** Tap from P#048 `su-rejected` (Correct and send again).

**Controls and where they go.**
* [IdCard] Replace my proof [ChevronRight] → P#041 `su-proof-camera`
* [LifeBuoy] Contact support [ChevronRight] → P#525 `settings-help`
* Back / close → previous screen (2 controls)

**Agent's note.** Editing while waiting, built to design p.50: the timeline — Sent, In review with the amber NOW chip, Decision — in a filled card in the dark and on the page's open lines in the light, then the three 54 px fields with their 18 px labels, and the two action rows at 52 px with 32 px tiles. Save sits in the header as the page puts it.

---
### P#051 · A#025 · `su-approved` · Approved · welcome
**NEW** · agent says built · state: Success

**Purpose.** Celebration moment with confetti and the first badge. Leads into Fill my feed.

**Design notes (interactions).**
* Confetti + success haptic on enter.
* Let’s go → Fill my feed.

**Way in.** Tap from P#583 `admin-proof-open` (Approve).

**Controls and where they go.**
* Let’s go → P#057 `setup-courses`

**Agent's note.** Approved, built to design p.51: 48 pieces of confetti over the brand field, the 106 px portrait in its gold ring, 'You're in, Ibrahim.' at 31 px on 320 and 35 px on 375, the 17/22 welcome line, the First Year Explorer chip and Let's go in white. The page draws the celebration the same in both themes — its dark plate differs only on the device shadow outside the screen — so the app's dark frames are pixel- identical to the light ones by design, and the files differ by the capture tag that records the theme. The driver exits non-zero if a dark file equals its light file, which is what caught this pair.

---
### P#052 · A#299 · `su-under16` · Sign-up · under 16
**NEW** · agent says built · state: Blocked

**Purpose.** GSU Connect is for people 16 and over. The screen is kind and final: no argue, no retry with a new date on the same device for 24 hours.

**Design notes (interactions).**
* Okay → Welcome.
* Learn why → Guidelines page (legal-guidelines).
* Birth date entered is never stored.

**Way in.** **TRIGGER** — After su-terms Continue, if age < 16. Final screen, no retry with another date on the same device session; only 'Close' -> auth-welcome.

**Controls and where they go.**
* Okay → P#002 `onb-1`
* Why 16? → P#531 `legal-guidelines`

**Agent's note.** Under 16, built to design p.52: the orange calendar-with-cross tile, 'You're a little early', the two-line copy, the note that the date is not kept, Okay in the foot and Why 16? beneath. In dark the note takes the page's #1C1C1E card.

---
### P#053 · A#304 · `su-vouch-wait` · Vouch · waiting for the answer
**NEW** · agent says built · state: Waiting

**Purpose.** After asking, the person sees who they asked and can cancel or ask someone else. The reviewer is not blocked: the application moves on in parallel.

**Design notes (interactions).**
* Ask someone else → Vouch · pick a classmate.
* Cancel request → back to Proof.
* Answer arrives as a push and a row in Notifications.

**Way in.** Tap from P#043 `su-vouch-pick` (Hauwa Yusuf @hauwa.y · …), P#043 `su-vouch-pick` (Ask), P#043 `su-vouch-pick` (Sani Garba @sanigarba ·…), P#043 `su-vouch-pick` (Zainab Aliyu @zee.aliyu…), P#043 `su-vouch-pick` (Chidi Okafor @chidi.o ·…), P#043 `su-vouch-pick` (Blessing Eze @blessing.…).

**Controls and where they go.**
* Continue → P#045 `su-invite`
* Ask someone else → P#043 `su-vouch-pick`

**Agent's note.** A vouch that is still waiting, built to design p.53: the blue person-check tile, 'Asked Hauwa to vouch', the promise line, then the Hauwa Yusuf row with her portrait, 'Asked just now · no answer yet' and the amber WAITING badge, Continue in the foot and 'Ask someone else' under it.

---
### P#054 · A#305 · `su-vouch-declined` · Vouch · they said no
**NEW** · agent says built · state: Declined

**Purpose.** Kind wording that doesn’t name a reason. The person is told what to do next and that a decline doesn’t count against them.

**Design notes (interactions).**
* Ask someone else → picker.
* Upload ID instead → Proof.
* Skip → Invite code; review will be slower.

**Way in.** **TRIGGER** — A vouch request was declined (push + in-app). Replaces su-vouch-wait; button 'Pick someone else' -> su-vouch-pick.

**Controls and where they go.**
* Ask someone else → P#043 `su-vouch-pick`
* Upload my ID instead → P#041 `su-proof-camera`

**Agent's note.** A vouch that came back no, built to design p.54: the orange person-cross tile, 'Hauwa couldn't vouch', the line that a no is not held against you, 'Ask someone else' in the foot and 'Upload my ID instead' under it.

---
### P#055 · A#310 · `su-staff-email` · Staff email · link sent
**NEW** · agent says built · state: Waiting

**Purpose.** A staff or office account must confirm its work email by tapping a link. The screen checks every few seconds, so confirming on another device updates this one.

**Design notes (interactions).**
* Open Mail → system mail app.
* Resend → disabled 60 s.
* Link confirmed → ‘Email confirmed’ then Pending review.
* Link older than 24 h → Link expired (next screen).

**Way in.** Tap from P#022 `su-lecturer` (Continue), P#023 `su-staff` (Send confirmation link), P#056 `su-staff-email-expired` (Send a new link).

**Controls and where they go.**
* Open Mail → P#056 `su-staff-email-expired`
* Use a different email → P#023 `su-staff`

**Agent's note.** The staff work email, built to design p.55: the blue mail tile, 'Check your work email', the line naming bursary@gsu.edu.ng, Open Mail in the foot and 'Use a different email' under it. At 320 the title takes two lines and the address keeps its line.

---
### P#056 · A#311 · `su-staff-email-expired` · Staff email · link expired
**NEW** · agent says built · state: Expired

**Purpose.** Links last 24 hours. The screen says so plainly and offers one clear action.

**Design notes (interactions).**
* Send a new link → ‘Link sent’ toast then Link sent screen.
* Contact support → Help (223).

**Way in.** Tap from P#055 `su-staff-email` (Open Mail).

**Controls and where they go.**
* Send a new link → P#055 `su-staff-email`
* Contact support → P#525 `settings-help`

**Cross-references resolved.** “(223)” = P#525 `settings-help`

**Agent's note.** The expired staff link, built to design p.56: the orange mail tile with its cross, 'That link has expired', the 24-hour line, 'Send a new link' in the foot and Contact support under it.

---
### P#529 · A#312 · `legal-contents` · Legal · contents
**NEW** · nothing in the app yet

**Purpose.** One door for Terms, Privacy and Community Guidelines. Every ‘Terms’ link in sign-up and Settings opens this or the right section directly.

**Design notes (interactions).**
* Terms of use → Terms (225).
* Privacy policy → Privacy page.
* Community guidelines → Guidelines page.
* Last updated date is always shown.

**Way in.** Tap from P#527 `settings-about` (Terms of service [Chevr…), P#527 `settings-about` (Open-source licences [C…), P#535 `terms-new` (Read the full terms).

**Controls and where they go.**
* [FileText] Terms of use Updated 1 Dec 2026 · 8 min read [Ch… → P#528 `terms-page`
* [ShieldCheck] Privacy policy What we keep and why · 6 min [… → P#530 `legal-privacy`
* [HeartHandshake] Community guidelines How we treat each oth… → P#531 `legal-guidelines`
* [Scale] Open-source licences [ChevronRight] → P#531 `legal-guidelines`
* Back / close → previous screen (1 control)

**Cross-references resolved.** “(225)” = P#528 `terms-page`

---
### P#530 · A#313 · `legal-privacy` · Legal · privacy policy
**REBUILD** · app match A-004 Privacy Policy (proposal)

**Purpose.** Plain-English privacy page: what is collected, who sees it, how long it is kept, how to delete. Written for students, not lawyers.

**Design notes (interactions).**
* Contents → Legal contents.
* Download my data → Download my data (220).
* Delete my account → Delete account (227).

**Way in.** Tap from P#320 `chat-privacy` (Read the privacy policy…), P#527 `settings-about` (Privacy policy [Chevron…), P#529 `legal-contents` ([ShieldCheck] Privacy p…).

**Controls and where they go.**
* Download my data → P#515 `settings-download-data`
* Back / close → previous screen (1 control)

**Cross-references resolved.** “(220)” = P#515 `settings-download-data`; “(227)” = P#539 `delete-account`

**Agent's note.** The app does this job in “Privacy Policy” with a different layout. Rebuild to the design.

---
### P#531 · A#314 · `legal-guidelines` · Legal · community guidelines
**NEW** · nothing in the app yet

**Purpose.** Eight short rules with an example each. This page is what ‘Read guidelines’ and ‘Why was this removed?’ open.

**Design notes (interactions).**
* Report something → Report reasons (46).
* Appeal a decision → Appeal (appeal-write).
* Contents → Legal contents.

**Way in.** Tap from P#052 `su-under16` (Why 16?), P#106 `dept-menu` ([ScrollText] Department…), P#122 `post-held` (Why was this held?), P#123 `post-removed` (Read the guidelines), P#139 `gist-under18` (Learn why), P#141 `gist-blocked` (Why?) +5 more.

**Controls and where they go.**
* Report something → P#080 `report-reasons`
* Back / close → previous screen (1 control)

**Cross-references resolved.** “(46)” = P#080 `report-reasons`

---
### P#532 · A#315 · `su-failed` · Sign-up · couldn’t send
**NEW** · nothing in the app yet · state: Error

**Purpose.** Network lost at the last step. Everything typed is kept on the phone and sending is retried automatically when the signal returns.

**Design notes (interactions).**
* Try again → resubmits.
* Save and finish later → closes the app with a ‘Resume sign-up’ card on the Welcome screen.
* Resume card is also shown after the app is killed mid-way.

**Way in.** **STATE** — Network or server failure on the final submit (the step whose Continue/Skip leads to su-pending). Keep every answer; 'Try again' resubmits.

**Controls and where they go.**
* Try again → P#047 `su-pending`
* Finish later → P#005 `auth-welcome`

---
### P#533 · A#320 · `pw-expired` · Reset link expired
**NEW** · nothing in the app yet · state: Expired

**Purpose.** Links last 30 minutes and work once. The screen explains both and sends a new one in one tap.

**Design notes (interactions).**
* Send me a new link → Reset link sent (13).
* Back to sign in → Sign in.

**Way in.** **TRIGGER** — Reset link older than its life, or already used. Button 'Send a new link' -> forgot.

**Controls and where they go.**
* Send me a new link → P#019 `forgot-sent`
* Back to sign in → P#009 `signin`

**Cross-references resolved.** “(13)” = P#019 `forgot-sent`

---
### P#534 · A#321 · `pw-done` · Password changed
**NEW** · nothing in the app yet · state: Success

**Purpose.** All other devices are signed out after a password change. The screen says so, so nobody is surprised.

**Design notes (interactions).**
* Sign in → Sign in with the ID prefilled.

**Way in.** Tap from P#020 `pw-new` (Save password).

**Controls and where they go.**
* Sign in → P#009 `signin`

---
### P#535 · A#323 · `terms-new` · New terms to accept
**NEW** · nothing in the app yet

**Purpose.** Shown once when the Terms or Privacy change. A summary of what changed, with a link to the full text. People can’t use the app until they accept, but can download their data or sign out.

**Design notes (interactions).**
* I accept → Home.
* Read the full terms → Legal contents.
* Not now → Sign out (data kept 30 days).

**Way in.** **TRIGGER** — After any sign-in or cold start when the accepted Terms version is older than current. Blocks the app until Accept -> where the person was going; Decline -> sign out.

**Controls and where they go.**
* I accept → P#069 `home-foryou`
* Read the full terms → P#529 `legal-contents`

---
### P#536 · A#324 · `recovery-later` · Recovery email · add later
**NEW** · nothing in the app yet

**Purpose.** People who skipped the recovery email at sign-up can add it from Account. It must be confirmed by a code; until then it is marked Unconfirmed.

**Design notes (interactions).**
* Send code → code boxes.
* Confirmed → green check and ‘Recovery email set’ toast.
* Code expired → Send again.

**Way in.** Tap from P#499 `settings-account` (Recovery email i••••@gm…), P#500 `settings-devices` ([Mail] Recovery email i…).

**Controls and where they go.**
* Send code → P#036 `su-code-wrong`
* Back / close → previous screen (1 control)

---
### P#537 · A#322 · `acct-expired` · Account expired or unavailable
**NEW** · nothing in the app yet · state: Blocked

**Purpose.** For example a graduate or staff account that has ended. The screen says who to contact and offers a data download for 30 days.

**Design notes (interactions).**
* Download my data → Download my data.
* Contact support → Help.
* Sign out → Welcome.

**Way in.** **TRIGGER** — Sign-in succeeds but the account is expired, graduated without a Graduate profile, or removed. One button -> contact support.

**Controls and where they go.**
* Download my data → P#515 `settings-download-data`
* Contact support → P#525 `settings-help`
