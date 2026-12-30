# Chapter 15 · Profile & Identity

Identity card, badges, themes, connect card, connections, private and lecturer profiles.

*Benchmarks:* Instagram profile · Snapchat Bitmoji identity · Apple Fitness badges

36 screens. EXTEND 2, FLAG 6, NEW 20, REBUILD 8.


---
### P#450 · A#183 · `profile-me` · My profile
**EXTEND** · app match H-002 Your profile (proposal)

**Purpose.** Identity card with verified badge, department, streak and earned badges. Grid, Moments highlights and Saved tabs.

**Design notes (interactions).**
* Edit profile → Edit.
* QR → Profile card to share.
* Connections → list. Streak → Streak detail.
* Gear → Settings.

**Way in.** Tap from P#069 `home-foryou`, P#070 `home-foryou-anon`, P#071 `home-following`, P#072 `home-campus`, P#073 `home-loading`, P#074 `home-refresh` +36 more.

**Controls and where they go.**
* [Settings] → P#498 `settings-home`
* Edit profile → P#464 `profile-edit`
* [QrCode] → P#476 `profile-qr`
* (avatar / icon) → P#475 `profile-followers`
* (avatar / icon) → P#256 `streak-detail`
* [IdCard] Connect Card → P#476 `profile-qr`
* [Award] Badges → P#465 `profile-badges`
* [Sparkles] Wrapped → P#258 `wrapped-1`
* [Briefcase] Role tools → P#643 `role-tools`
* [Aperture] → P#452 `profile-moments-tab`
* [CirclePlay] → P#451 `profile-clips`
* [Info] → P#454 `profile-about`
* [Bookmark] → P#484 `profile-saved`
* 1 local control(s) (chips, toggles, segments): state change only
* Tab bar: Home · Explore · Create · Chats · Campus

**Agent's note.** The app has this screen (“Your profile”). Bring it to the design, state for state.

---
### P#451 · A#184 · `profile-clips` · Profile · Clips tab
**NEW** · nothing in the app yet

**Purpose.** A person’s Clips in a 3-column grid with view counts. Tapping opens the Clips viewer on that Clip.

**Design notes (interactions).**
* Tabs: Posts · Moments · Clips.
* Clip → Clips viewer.
* Pinned Clips show first.

**Way in.** Tap from P#450 `profile-me` ([CirclePlay]).

**Controls and where they go.**
* [Play] 12k → P#207 `clips-viewer`
* [Play] 3.4k → P#207 `clips-viewer`
* [Play] 980 → P#207 `clips-viewer`
* [Play] 21k → P#207 `clips-viewer`
* [Play] 640 → P#207 `clips-viewer`
* [Play] 1.2k → P#207 `clips-viewer`
* Back / close → previous screen (1 control)
* 3 local control(s) (chips, toggles, segments): state change only
* Tab bar: Home · Explore · Create · Chats · Campus

---
### P#452 · A#512 · `profile-moments-tab` · Profile · Moments tab and empty profile
**NEW** · nothing in the app yet

**Purpose.** The Moments tab shows Highlights and the last 24 hours. A new profile with nothing yet shows a friendly prompt, not a blank grid.

**Design notes (interactions).**
* Highlight → viewer.
* Share your first post → Create.

**Way in.** Tap from P#450 `profile-me` ([Aperture]).

**Controls and where they go.**
* Share your first post → P#194 `create-menu`
* 4 local control(s) (chips, toggles, segments): state change only
* Tab bar: Home · Explore · Create · Chats · Campus

---
### P#453 · A#513 · `profile-photo-sheet` · Change profile photo · and see it full size
**NEW** · nothing in the app yet · state: Sheet

**Purpose.** Take a photo, choose one, pick a ready-made picture or use initials. Tapping your photo shows it full size with Edit.

**Design notes (interactions).**
* Camera / Library → permission then picker.
* Ready-made → grid of illustrations.
* View full size → zoomable.

**Way in.** Tap from P#464 `profile-edit` (Change photo).

**Controls and where they go.**
* [Camera] Take photo [ChevronRight] → P#063 `perm-camera`
* [Image] Choose from library [ChevronRight] → P#064 `perm-photos`
* [FaceSlightlySmiling] Ready-made pictures [ChevronRight] → toast "Choose a picture"
* [CaseUpper] Use my initials → toast "Choose a picture"
* [Maximize2] View full size → P#114 `photo-fullscreen`
* Back / close → previous screen (1 control)

---
### P#454 · A#645 · `profile-about` · Profile · About tab
**NEW** · nothing in the app yet

**Purpose.** Study details, kept off the photo grid: courses this semester, study place and times, interests, links and ‘Open to’ tags. The owner edits all of it in Edit profile.

**Design notes (interactions).**
* Course → Course page.
* Open to: study partner / project team / tutoring → shows as chips on the profile.
* Link → opens in the in-app browser with a warning.
* Edit (own profile) → Edit profile.

**Way in.** Tap from P#450 `profile-me` ([Info]).

**Controls and where they go.**
* Edit → P#464 `profile-edit`
* [BookOpen] CSC 301 · Operating Systems Dr. Abdullahi · Thu … → P#231 `course-page`
* [BookOpen] CSC 205 · Data Structures Prof. Danjuma · Tue 10… → P#231 `course-page`
* [BookOpen] MTH 201 · Linear Algebra Dr. Yusuf · Wed 2:00 PM… → P#231 `course-page`
* Back / close → previous screen (1 control)
* 4 local control(s) (chips, toggles, segments): state change only

---
### P#455 · A#514 · `edit-profile-more` · Edit profile · courses, study place, links and cover
**NEW** · nothing in the app yet

**Purpose.** The rest of Edit profile: your courses, favourite study place, up to 3 links, cover colour or photo, and a live preview. Name, level and department are corrected in Account.

**Design notes (interactions).**
* Courses → picker.
* Name, level or department wrong? → Request a correction (account-correct).
* Handle taken → inline error.

**Way in.** **DOOR** — [ADD] Four rows continuing the list under 'Profile theme': Courses, Study place, Links, Cover. Tap: Each opens a small editor (no frame exists; spec in U-021 of 07-not-designed). Done saves all, Cancel discards. (15-door-controls.md #28; picture: docs/handoff/door-frames/profile-edit.jpg)

**Controls and where they go.**
* [UserRoundPen] Wrong name, level or department? Request a c… → P#522 `account-correct`
* Back / close → previous screen (2 controls)
* 4 local control(s) (chips, toggles, segments): state change only

**Scenarios (SEPARATE).** Four sub-editors. Split into four sheets. (1) Courses · (2) Study place · (3) Links · (4) Cover

---
### P#456 · A#515 · `person-menu` · Someone’s profile · three-dot menu
**NEW** · nothing in the app yet · state: Sheet

**Purpose.** The three dots no longer jump to ‘Block?’. They open a menu: Share profile, Copy link, Mute, Report, Block.

**Design notes (interactions).**
* Mute → toast and their posts are hidden.
* Report → Report a person (chat-report).
* Block → Block confirmation.

**Way in.** Tap from P#402 `seller-page` ([Ellipsis]).

**Controls and where they go.**
* [Share] Share profile → P#079 `share-sheet`
* [Link] Copy link → toast "Link copied"
* [BellOff] Mute → toast "Amina muted"
* [Flag] Report [ChevronRight] → P#319 `chat-report`
* [Ban] Block Amina → P#083 `block-confirm`
* Back / close → previous screen (1 control)

---
### P#457 · A#516 · `connect-states` · After Connect · connected, stop, request sent, cancel
**NEW** · nothing in the app yet · state: 5 states

**Purpose.** Connect is one tap and one-way: the button becomes ‘Connected’ (tap to stop), or ‘Requested’ on private accounts (tap to cancel). If they connect back, it shows ‘Connected · both’.

**Design notes (interactions).**
* Connected → menu: Stop connecting.
* Requested → Cancel request.
* Connect back → if they connected to you first.
* Connected · both → mutual, can chat without a request.

**Way in.** Tap from P#462 `profile-other` (Connect).

**Controls and where they go.**
* Connect → toast "Connect"
* Connected → toast "Connected"
* Connect back → toast "Connect back"
* Connected · both → toast "Connected · both"
* Requested → toast "Requested"
* Tab bar: Home · Explore · Create · Chats · Campus

**Scenarios (VARIANT-SET, checked in round 2).** CHECKED against the frame (round 2) -> **VARIANT-SET**. Drawn: Five Connect button states, one per row: Connect, Connected, Connect back, Connected - both, Requested. Not drawn: The 'Stop connecting' menu and the 'Cancel request' confirm. Build: One Connect button component with state = none / connected / connect-back / mutual / requested. Used on profile, search rows and people cards. Not a route. (1) connected · (2) stop · (3) request sent · (4) cancel

---
### P#458 · A#517 · `connections-rest` · Connections · both lists, remove, search and none yet
**NEW** · nothing in the app yet

**Purpose.** Two tabs: ‘Connected with you’ (people who connect to you) and ‘You connect with’. Search, remove a person, and an empty state.

**Design notes (interactions).**
* Connect back → mutual.
* Remove → confirm.
* Search → filters.
* Empty → ‘Share your Connect Card’.

**Way in.** **STATE** — Remove, search and empty states of both connection lists.

**Controls and where they go.**
* Hauwa Yusuf Nursing Science · 400L Connect back → P#462 `profile-other`
* Connect back → toast "Connected"
* Sani Garba Economics · 300L Connected → P#462 `profile-other`
* Connected → toast "Connected"
* Zainab Aliyu Law · 100L Connect back → P#462 `profile-other`
* Open my card → P#476 `profile-qr`
* Back / close → previous screen (1 control)
* 2 local control(s) (chips, toggles, segments): state change only

**Scenarios (STATE-MATRIX).** Connections. (1) Both lists · (2) Remove (confirm) · (3) Search · (4) None yet

---
### P#459 · A#518 · `profile-roles` · Profiles · office, club and class rep
**NEW** · nothing in the app yet

**Purpose.** Only students and lecturers were drawn. Offices get a gold badge and service hours, clubs get Join and an events strip, class reps get ‘Class notices’ and ‘Message the rep’.

**Design notes (interactions).**
* Office → Office page.
* Club → Club page.
* Class rep → Post to class (285).

**Way in.** Tap from P#159 `sticker-pack-detail` (GSU Connect), P#355 `notice-detail` (Office of the Registrar…).

**Controls and where they go.**
* [Landmark] Bursary [BadgeCheck] Official office · Verified … → P#377 `office-student-page`
* [Users] GDSC GSU [BadgeCheck] Club · 412 members Events · J… → P#228 `clubs`
* [GraduationCap] Amina Bello [BadgeCheck] Class rep · 300L M… → P#462 `profile-other`
* Back / close → previous screen (1 control)

**Scenarios (VARIANT-SET, checked in round 2).** CHECKED against the frame (round 2) -> **VARIANT-SET**. Drawn: Three profile summary cards: an office (gold badge, hours), a club (Join, events) and a class rep (Class notices, Message). Not drawn: The three full profile pages. Build: One profile header with kind = student / lecturer / office / club / class-rep. Office -> office page, Club -> club page, Class rep -> Post to class. The frame is a sheet of cards, not a screen. (1) office · (2) club · (3) class rep

**Cross-references resolved.** “(285)” = P#644 `classrep-home`

---
### P#460 · A#519 · `profile-missing` · Profile · blocked, deleted or not found
**NEW** · nothing in the app yet

**Purpose.** Three honest states: you blocked them, they blocked you (shown as ‘not found’), or the account was deleted.

**Design notes (interactions).**
* Unblock → toast.
* Go back → previous screen.

**Way in.** **TRIGGER** — Opening a profile that is blocked, deleted or not found.

**Controls and where they go.**
* Unblock → toast "Amina unblocked"
* Back / close → previous screen (1 control)

**Scenarios (STATE-MATRIX).** Three reasons. (1) Blocked · (2) Deleted · (3) Not found

---
### P#461 · A#520 · `saved-collections` · Saved · open one, new collection and remove
**NEW** · nothing in the app yet

**Purpose.** Collections hold saved posts, Clips and files. Create a new one with +, long-press to rename or delete, tap the bookmark again to remove an item.

**Design notes (interactions).**
* New collection → name sheet.
* Item ⋯ → Remove from saved.
* Collection → grid.

**Way in.** **DOOR** — [FIX] The collections are already drawn as the 2x2 grid (earlier register said ADD a row); the + is drawn. Tap: Card -> `saved-collections` (open one). Plus -> 'New collection' sheet (name field + Create). Long-press a card: Rename / Delete. 'All posts' cannot be deleted. (15-door-controls.md #29; picture: docs/handoff/door-frames/profile-saved.jpg)

**Controls and where they go.**
* Back / close → previous screen (1 control)

**Scenarios (STATE-MATRIX).** Saved. (1) Open a collection · (2) New collection · (3) Remove

---
### P#462 · A#185 · `profile-other` · Someone’s profile
**REBUILD** · app match H-002 Your profile (proposal)

**Purpose.** Connect, message and see mutuals. Private accounts show a locked grid until approved.

**Way in.** Tap from P#086 `post-multi`, P#087 `post-video`, P#088 `post-voice-text`, P#090 `poll-before`, P#091 `poll-final`, P#094 `post-reshared` (Ibrahim Musa reshared) +34 more.

**Controls and where they go.**
* [Ellipsis] → P#083 `block-confirm`
* Connect → P#457 `connect-states`
* [MessageCircle] → P#286 `chat-thread`
* (avatar / icon) → P#475 `profile-followers`
* (avatar / icon) → P#256 `streak-detail`
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus
* **REQUIRED (not drawn)** control containing “Amina Bello” → P#457 `connect-states`

**Agent's note.** Possible twin: “Your profile”, matched by name. Confirm it by eye before building this row.

---
### P#463 · A#186 · `profile-private` · Private profile
**REBUILD** · app match H-002 Your profile (proposal) · state: Locked

**Purpose.** Under-18 and private accounts: posts hidden until a connection request is approved.

**Way in.** Tap from P#318 `cant-message` ([UserPlus] Connect with…).

**Controls and where they go.**
* Request to connect → toast "Request sent"
* Back / close → previous screen (1 control)

**Agent's note.** Possible twin: “Your profile”, matched by name. Confirm it by eye before building this row.

---
### P#464 · A#187 · `profile-edit` · Edit profile
**EXTEND** · app match H-010 Edit profile (proposal)

**Purpose.** Photo, name, bio, links and visibility of department and level. Live preview card.

**Way in.** Tap from P#057 `setup-courses` (Wrong?), P#450 `profile-me` (Edit profile), P#454 `profile-about` (Edit), P#468 `profile-frames` (Done), P#498 `settings-home` (Ibrahim Musa Student · …).

**Controls and where they go.**
* Change photo → P#453 `profile-photo-sheet`
* [Palette] Profile theme Emerald [ChevronRight] → P#466 `profile-themes`
* Back / close → previous screen (2 controls)
* 2 local control(s) (chips, toggles, segments): state change only
* **REQUIRED (not drawn)** control containing “Name” → P#522 `account-correct`

**Agent's note.** The app has this screen (“Edit profile”). Bring it to the design, state for state.

---
### P#465 · A#188 · `profile-badges` · Badges
**NEW** · nothing in the app yet

**Purpose.** Earned and locked badges with progress. Equip up to three on your profile.

**Way in.** Tap from P#450 `profile-me` ([Award] Badges).

**Controls and where they go.**
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus

---
### P#466 · A#189 · `profile-themes` · Profile themes (Plus)
**NEW** · nothing in the app yet

**Purpose.** Cosmetic themes and frames only. Core features are never gated. Subscription sheet shows what Plus adds.

**Way in.** Tap from P#464 `profile-edit` ([Palette] Profile theme…), P#471 `plus-paid` (Choose a theme).

**Controls and where they go.**
* Plus → P#473 `plus-manage`
* Emerald → toast "Emerald is applied"
* Sunset [Lock] → P#467 `theme-preview`
* Ocean [Lock] → P#467 `theme-preview`
* Midnight [Lock] → P#467 `theme-preview`
* [CircleDashed] Profile frames [ChevronRight] → P#468 `profile-frames`
* Try GSU Connect Plus → P#469 `plus-sheet`
* Back / close → previous screen (1 control)

---
### P#467 · A#646 · `theme-preview` · Themes · preview before you apply
**NEW** · nothing in the app yet

**Purpose.** Before applying a Plus theme, the student sees their own profile in it with a Try for 24 hours option. Free themes apply at once.

**Design notes (interactions).**
* Apply → Profile with the theme.
* Try for 24 hours → reverts automatically.
* Locked theme + not Plus → GSU Connect Plus.
* Dark / Light toggle shows both modes.

**Way in.** Tap from P#466 `profile-themes` (Sunset [Lock]), P#466 `profile-themes` (Ocean [Lock]), P#466 `profile-themes` (Midnight [Lock]).

**Controls and where they go.**
* Apply Sunset → P#450 `profile-me`
* Try for 24 hours → toast "Trying Sunset for 24 hours"
* Back / close → previous screen (1 control)

---
### P#468 · A#647 · `profile-frames` · Profile frames
**REBUILD** · app match H-002 Your profile (proposal)

**Purpose.** A frame is a ring around the profile photo. Free: Plain, Department colour. Plus: Gold, Aurora, Flame (streak). Earned: Campus Connector, Class rep, Top 10 Clash.

**Design notes (interactions).**
* Frame → live preview on the photo.
* Earned frames show how to unlock them.
* Done → Edit profile.

**Way in.** Tap from P#466 `profile-themes` ([CircleDashed] Profile …).

**Controls and where they go.**
* Done → P#464 `profile-edit`
* Plain free → toast "Plain frame"
* Department free → toast "Department frame"
* Gold Plus → toast "Gold frame"
* Aurora Plus → toast "Aurora frame"
* Flame 14-day streak → toast "Flame frame"
* Connector Earned → toast "Connector frame"
* Back / close → previous screen (1 control)

**Agent's note.** Possible twin: “Your profile”, matched by name. Confirm it by eye before building this row.

---
### P#469 · A#190 · `plus-sheet` · Plus subscription
**FLAG** · switch `gsu_plus` (dark at launch) · state: Sheet

**Purpose.** Cosmetic subscription: themes, badges, custom stickers and streak shields. Student pricing, cancel anytime.

**Way in.** Tap from P#158 `sticker-packs` ([Lock] Plus), P#466 `profile-themes` (Try GSU Connect Plus), P#481 `card-styles` (Unlock with Plus).

**Controls and where they go.**
* ₦500 / month → P#470 `plus-pay`
* Back / close → previous screen (2 controls)

---
### P#470 · A#648 · `plus-pay` · GSU Connect Plus · pay
**FLAG** · switch `gsu_plus` (dark at launch) · state: Sheet

**Purpose.** Monthly ₦500, cancel any time. Paid by card or bank transfer; the plan renews on the same date each month and a reminder is sent 3 days before.

**Design notes (interactions).**
* Pay → Welcome to Plus.
* Declined → Payment failed.
* Change plan: ₦500 / month or ₦4,500 / year.
* Terms link → Plus terms.

**Way in.** Tap from P#469 `plus-sheet` (₦500 / month), P#472 `plus-failed` (Update card), P#473 `plus-manage` ([CreditCard] Change car…).

**Controls and where they go.**
* [CreditCard] Card ····4242 [CircleCheck] → toast "Card selected"
* [Landmark] Bank transfer → toast "Bank transfer selected"
* Pay ₦500 → P#471 `plus-paid`
* Back / close → previous screen (2 controls)
* 2 local control(s) (chips, toggles, segments): state change only

---
### P#471 · A#649 · `plus-paid` · GSU Connect Plus · welcome
**FLAG** · switch `gsu_plus` (dark at launch) · state: Success

**Purpose.** Success. Lists what just unlocked and takes the student straight to themes.

**Design notes (interactions).**
* Pick a theme → Themes.
* Done → Profile.
* Receipt is emailed and saved in Settings.

**Way in.** Tap from P#470 `plus-pay` (Pay ₦500).

**Controls and where they go.**
* Choose a theme → P#466 `profile-themes`
* Done → P#450 `profile-me`

---
### P#472 · A#650 · `plus-failed` · GSU Connect Plus · payment failed
**FLAG** · switch `gsu_plus` (dark at launch) · state: Error

**Purpose.** The first payment failed, or a renewal did. The student keeps Plus for a 5-day grace period after a failed renewal.

**Design notes (interactions).**
* Update card → Pay.
* Maybe later → Profile.
* Grace period shown as a banner on Plus pages.

**Way in.** **STATE** — Payment failed. BEHIND SWITCH gsu_plus.

**Controls and where they go.**
* Update card → P#470 `plus-pay`
* Maybe later → P#450 `profile-me`

---
### P#473 · A#651 · `plus-manage` · GSU Connect Plus · manage
**FLAG** · switch `gsu_plus` (dark at launch)

**Purpose.** Plan, next payment, card and receipts in one place. Cancel is always visible and never more than two taps away.

**Design notes (interactions).**
* Change card → Pay.
* Receipts → saved list.
* Cancel Plus → Confirm.
* Restore purchase for people who paid on another phone.

**Way in.** Tap from P#466 `profile-themes` (Plus), P#474 `plus-cancel` (Keep Plus).

**Controls and where they go.**
* [CreditCard] Change card [ChevronRight] → P#470 `plus-pay`
* [Receipt] Receipts [ChevronRight] → toast "Receipts emailed"
* [RotateCcw] Restore purchase [ChevronRight] → toast "Nothing to restore"
* [CircleX] Cancel Plus → P#474 `plus-cancel`
* Back / close → previous screen (1 control)

---
### P#474 · A#652 · `plus-cancel` · GSU Connect Plus · cancel
**FLAG** · switch `gsu_plus` (dark at launch)

**Purpose.** Cancelling keeps Plus until the end of the paid month. We say what will change and offer a pause; there is no guilt-trip.

**Design notes (interactions).**
* Cancel at end of month → Plus ends 21 Jan.
* Pause for a month → no payment next month.
* Keep Plus → Manage.

**Way in.** Tap from P#473 `plus-manage` ([CircleX] Cancel Plus).

**Controls and where they go.**
* Keep Plus → P#473 `plus-manage`
* Cancel at end of month → toast "Plus will end on 21 Jan"
* Pause for a month instead → toast "Paused for one month"
* Back / close → previous screen (1 control)

---
### P#475 · A#191 · `profile-followers` · Connections
**NEW** · nothing in the app yet

**Purpose.** Connections / Connected tabs with search and inline connect-back.

**Way in.** Tap from P#450 `profile-me`, P#462 `profile-other`.

**Controls and where they go.**
* Connect back → toast "Connected back"
* Connected → toast "Connected"
* Back / close → previous screen (1 control)
* 2 local control(s) (chips, toggles, segments): state change only

---
### P#476 · A#192 · `profile-qr` · My Connect Card · front
**NEW** · nothing in the app yet

**Purpose.** Your member card, drawn like a premium ID: photo, name, handle, department and level, member-since and matric number, with a holographic foil chip. It is a real 3-D card: tap it and it flips over to reveal your QR code. Other students scan the QR to connect with you in person.

**Design notes (interactions).**
* Tap the card → flips 180° with a spring (800 ms) and a light haptic.
* Swipe left/right on the card also flips it.
* Add to Apple Wallet / Google Wallet → Wallet pass.
* Share card → Share sheet (image of the front only; the QR is never shared as an image unless you choose to).
* Scan someone → Scan a QR code.
* Customise → Card styles.

**Way in.** Tap from P#450 `profile-me` ([QrCode]), P#450 `profile-me` ([IdCard] Connect Card), P#458 `connections-rest` (Open my card), P#477 `profile-qr-back` (Flip back).

**Controls and where they go.**
* [Palette] → P#481 `card-styles`
* Tap the card to see the QR side → P#477 `profile-qr-back`
* Reset my QR code → P#478 `connect-card-reset`
* [Wallet] Wallet → P#482 `card-wallet`
* [Share] Share → P#079 `share-sheet`
* [ScanLine] Scan someone’s card → P#235 `qr-scan`
* Back / close → previous screen (1 control)

---
### P#477 · A#193 · `profile-qr-back` · My Connect Card · back (QR)
**REBUILD** · app match H-008 My card · back (proposal)

**Purpose.** The flipped side. A real, scannable QR code (with the GSU Connect mark in the centre) on a white tile, your handle, a ‘Verified GSU student’ line and a barcode-style foil strip. Screen brightness rises automatically while the back is showing.

**Design notes (interactions).**
* Tap again → flips back to the front.
* ‘Code can be reset’ → Reset code confirmation (invalidates old printed copies).
* Scanning opens the Connect flow on the other person’s phone.

**Way in.** Tap from P#476 `profile-qr` (Tap the card to see the…), P#479 `connect-reset-confirm` (Reset).

**Controls and where they go.**
* [Palette] → P#481 `card-styles`
* [ScanLine] Scan someone’s card → P#235 `qr-scan`
* Flip back → P#476 `profile-qr`
* Back / close → previous screen (1 control)

**Agent's note.** Possible twin: “My card · back”, matched by name. Confirm it by eye before building this row.

---
### P#478 · A#521 · `connect-card-reset` · Connect Card · reset my QR code
**NEW** · nothing in the app yet · always dark

**Purpose.** Your code can be reset if it was shared by mistake. The button asks first, explains that old codes stop working, and issues a new one immediately.

**Design notes (interactions).**
* Reset → confirm → new code appears.
* Old links and printed codes stop working.

**Way in.** Tap from P#476 `profile-qr` (Reset my QR code).

**Controls and where they go.**
* [RefreshCw] Reset my QR code → P#479 `connect-reset-confirm`
* Back / close → previous screen (1 control)

---
### P#479 · A#522 · `connect-reset-confirm` · Reset QR code · confirm
**NEW** · nothing in the app yet · state: Confirm · always dark

**Purpose.** One question. The new code works immediately; your handle doesn’t change.

**Design notes (interactions).**
* Reset → toast ‘New code ready’.
* Cancel → back.

**Way in.** Tap from P#478 `connect-card-reset` ([RefreshCw] Reset my QR…).

**Controls and where they go.**
* Reset → P#477 `profile-qr-back`
* Back / close → previous screen (1 control)

---
### P#480 · A#194 · `card-scanned` · After scanning a card
**REBUILD** · app match H-007 My card (proposal)

**Purpose.** The receiving side of the Connect Card: scan someone’s code and their mini profile appears with a Connect button — no need to search for them.

**Design notes (interactions).**
* Connect → request sent (private) or connected instantly (public).
* Message → New chat.
* Done → closes.

**Way in.** Tap from P#235 `qr-scan`.

**Controls and where they go.**
* [UserPlus] Connect → P#462 `profile-other`
* [MessageCircle] Message → P#284 `chat-new`
* Back / close → previous screen (2 controls)

**Agent's note.** Possible twin: “My card”, matched by name. Confirm it by eye before building this row.

---
### P#481 · A#195 · `card-styles` · Card styles
**REBUILD** · app match H-007 My card (proposal)

**Purpose.** Choose how your card looks. Emerald is the default; Midnight, Sunrise and Gold unlock with Plus or Verified.

**Design notes (interactions).**
* Tap a style → live preview.
* Locked → Plus.
* Save → returns to the card.

**Way in.** Tap from P#476 `profile-qr` ([Palette]), P#477 `profile-qr-back` ([Palette]).

**Controls and where they go.**
* Unlock with Plus → P#469 `plus-sheet`
* Back / close → previous screen (2 controls)

**Agent's note.** Possible twin: “My card”, matched by name. Confirm it by eye before building this row.

---
### P#482 · A#196 · `card-wallet` · Add to Wallet
**NEW** · nothing in the app yet · state: Sheet

**Purpose.** Adds the Connect Card as an Apple Wallet / Google Wallet pass so it is one swipe away without opening the app. The pass shows the QR on the back.

**Design notes (interactions).**
* Add → system Wallet sheet.
* The pass updates automatically if you change your photo or handle.

**Way in.** Tap from P#476 `profile-qr` ([Wallet] Wallet).

**Controls and where they go.**
* Add to Apple Wallet → toast "Added to Apple Wallet"
* Add to Google Wallet → toast "Added to Google Wallet"
* Back / close → previous screen (2 controls)

---
### P#483 · A#197 · `profile-lecturer` · Lecturer profile
**REBUILD** · app match H-002 Your profile (proposal)

**Purpose.** Verified staff identity with courses, office hours and ‘Ask a question’. Gold verified seal.

**Way in.** Tap from P#231 `course-page` (Dr. Abdullahi Lecturer …), P#347 `class-detail` (Dr. Abdullahi), P#663 `lect-ask` (Send question).

**Controls and where they go.**
* [BookOpen] CSC 301 · Operating Systems [ChevronRight] → P#327 `chat-course`
* [BookOpen] CSC 205 · Data Structures [ChevronRight] → P#654 `my-classes`
* [Clock] Tue & Thu 2:00–4:00 PM · Room 14 → P#649 `office-hours`
* [MessageCircle] Ask a question → P#663 `lect-ask`
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus

**Agent's note.** Possible twin: “Your profile”, matched by name. Confirm it by eye before building this row.

---
### P#484 · A#198 · `profile-saved` · Saved posts
**REBUILD** · app match H-006 Your posts (proposal)

**Purpose.** Private collections: Past questions, Recipes, Memes. Only you see this.

**Way in.** Tap from P#365 `book-detail` ([BookmarkPlus] Save to …), P#450 `profile-me` ([Bookmark]).

**Controls and where they go.**
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus

**Agent's note.** Possible twin: “Your posts”, matched by name. Confirm it by eye before building this row.

---
### P#485 · A#199 · `profile-requests` · Connection requests
**NEW** · nothing in the app yet

**Purpose.** For private accounts. Approve or delete, with a mutual-friends hint.

**Way in.** Tap from P#504 `settings-privacy` ([UserCheck] Connection …).

**Controls and where they go.**
* Confirm → toast "Request accepted"
* Delete → toast "Request deleted"
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus
