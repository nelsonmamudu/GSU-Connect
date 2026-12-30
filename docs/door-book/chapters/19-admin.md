# Chapter 19 · Admin & Management Console

Founder/admin tools (approvals, flags, moderation, audit) and management insights, designed for a phone.

*Benchmarks:* Linear · Stripe Dashboard · Discord moderation

56 screens. EXTEND 3, FLAG 2, NEW 46, REBUILD 5.


---
### P#569 · A#243 · `admin-dashboard` · Admin · dashboard
**NEW** · nothing in the app yet

**Purpose.** Founder/admin console, phone-friendly (and mirrored on the web console). Four live numbers, then every tool grouped by job: People, Safety, Business, Content and Platform. Faculty, department and school admins see only the tiles for their own area.

**Design notes (interactions).**
* Number tiles → the list behind them.
* Every tile opens its tool; role decides which tiles exist.
* Red badges = needs a human today.
* Web console (desktop) shows the same tiles as a sidebar.

**Way in.** Tap from P#574 `admin-scoped` (Open dashboard), P#643 `role-tools` ([Settings2] Admin Full …).

**Controls and where they go.**
* Approvals 12 → P#577 `admin-approvals`
* Reports 7 → P#608 `admin-moderation`
* Active 3.4k → P#617 `mgmt-insights`
* Uptime 99.98% → P#605 `admin-health`
* [UserCheck] 12 Approvals → P#577 `admin-approvals`
* [Users] Users → P#570 `admin-users`
* [ShieldExclamationPoint] 7 Moderation → P#608 `admin-moderation`
* [Scale] 3 Appeals → P#599 `admin-appeals`
* [KeyRound] Roles → P#576 `admin-roles`
* [VenetianMask] Anon reveal → P#598 `admin-anon-reveal`
* [ClipboardList] 212 Sign-ups → P#578 `admin-signups`
* [MessageSquareExclamationPoint] 18 Comments → P#609 `admin-comments`
* [UsersRound] 3 Groups → P#601 `admin-groups`
* [Store] 4 Partners & ads → P#590 `admin-partners`
* [LibraryBig] 9 Study Library → P#592 `admin-library`
* [Sparkles] Content studio → P#593 `admin-content`
* [ToggleRight] Feature flags → P#588 `admin-flags`
* [BuildingComplex] Departments → P#600 `admin-departments`
* [Ticket] Invite codes → P#603 `admin-invites`
* [LifeBuoy] 5 Support → P#604 `admin-support`
* [Siren] Broadcast → P#621 `mgmt-broadcast`
* [ScrollText] Audit log → P#611 `admin-audit`
* [ShieldCheck] Security → P#606 `admin-security`
* [FileDown] 2 Data requests → P#613 `admin-data-requests`
* [TextCursorInput] Blocked words → P#614 `admin-keywords`
* [BellRing] Campaigns → P#615 `admin-campaigns`
* [School] School settings → P#616 `admin-schools`
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus

---
### P#570 · A#244 · `admin-users` · Admin · Users
**REBUILD** · app match I-011 Admin · Roles & Users (proposal)

**Purpose.** Search every account by name, matric or phone. Filter by role or status. Tap a person for the full record.

**Design notes (interactions).**
* Search bar and filters (Role · Status · Department).
* Row → User record.

**Way in.** Tap from P#569 `admin-dashboard` ([Users] Users), P#574 `admin-scoped` ([Users] Users 2,480 in …).

**Controls and where they go.**
* Amina Bello GSU/21/MAS/1002 · 300L Class rep [ChevronRight] → P#571 `admin-user-detail`
* Ibrahim Musa GSU/21/COM/1012 · 200L [ChevronRight] → P#571 `admin-user-detail`
* Hauwa Yusuf GSU/21/NUR/1022 · 400L [ChevronRight] → P#571 `admin-user-detail`
* Sani Garba GSU/21/ECO/1032 · 300L Blocked [ChevronRight] → P#571 `admin-user-detail`
* Zainab Aliyu GSU/21/LAW/1042 · 100L [ChevronRight] → P#571 `admin-user-detail`
* Chidi Okafor GSU/21/BIO/1052 · 200L [ChevronRight] → P#571 `admin-user-detail`
* Back / close → previous screen (1 control)
* 4 local control(s) (chips, toggles, segments): state change only
* Tab bar: Home · Explore · Create · Chats · Campus
* **REQUIRED (not drawn)** “All” → local state change
* **REQUIRED (not drawn)** “Students” → local state change
* **REQUIRED (not drawn)** “Staff” → local state change
* **REQUIRED (not drawn)** “Blocked” → local state change

**Agent's note.** The app does this job in “Admin · Roles & Users” with a different layout. Rebuild to the design.

---
### P#571 · A#245 · `admin-user-detail` · Admin · User record
**NEW** · nothing in the app yet

**Purpose.** Everything about one person: identity, role, strikes, devices, recent reports. Actions are grouped and every action asks for a reason that goes into the audit log.

**Design notes (interactions).**
* Change role → Roles picker.
* Reset password → email link.
* Suspend → confirm with reason + duration.
* End account → destructive confirm + 2-step.

**Way in.** Tap from P#570 `admin-users` (Amina Bello GSU/21/MAS/…), P#570 `admin-users` (Ibrahim Musa GSU/21/COM…), P#570 `admin-users` (Hauwa Yusuf GSU/21/NUR/…), P#570 `admin-users` (Sani Garba GSU/21/ECO/1…), P#570 `admin-users` (Zainab Aliyu GSU/21/LAW…), P#570 `admin-users` (Chidi Okafor GSU/21/BIO…).

**Controls and where they go.**
* Role Student [ChevronRight] → P#576 `admin-roles`
* Status Active → P#572 `admin-user-actions`
* Joined Oct 2023 → P#572 `admin-user-actions`
* [KeyRound] Send password reset [ChevronRight] → toast "Reset sent"
* [Ban] Suspend account [ChevronRight] → P#572 `admin-user-actions`
* [Trash] End account [ChevronRight] → P#572 `admin-user-actions`
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus

---
### P#572 · A#565 · `admin-user-actions` · Admin · suspend, end account and change level
**NEW** · nothing in the app yet

**Purpose.** Suspend and End account each ask for a reason and a confirmation; changing department or level logs who did it. ‘Reset sent’ and ‘nobody found’ states are included.

**Design notes (interactions).**
* Suspend → reason + confirm.
* End account → reason + typed confirmation.
* Reset password → toast ‘Reset sent’.

**Way in.** Tap from P#571 `admin-user-detail` (Status Active), P#571 `admin-user-detail` (Joined Oct 2023), P#571 `admin-user-detail` ([Ban] Suspend account […), P#571 `admin-user-detail` ([Trash] End account [Ch…), P#602 `admin-group-open` ([UserMinus] Remove a me…).

**Controls and where they go.**
* Suspend for 7 days → toast "Account suspended"
* Send password reset → toast "Reset sent"
* Back / close → previous screen (1 control)
* 2 local control(s) (chips, toggles, segments): state change only

**Scenarios (STATE-MATRIX, checked in round 2).** CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: Suspend this account: reason, length, audit note, Suspend for 7 days, Send password reset. Not drawn: End account (typed confirmation), change level, 'Reset sent' toast, 'nobody found'. Build: One route per account with action sheets: Suspend (drawn), End account (typed confirm), Change level (logged). Every action writes an audit record. (1) suspend · (2) end account · (3) change level

---
### P#573 · A#566 · `admin-grant-access` · Admin · give extra access for a time and take it back
**NEW** · nothing in the app yet

**Purpose.** Give a person a role for 1 day to 90 days; the list shows who has it and when it ends; Take back is one tap.

**Design notes (interactions).**
* Give access → role + end date.
* Take back → immediately.
* Expires automatically.

**Way in.** Tap from P#576 `admin-roles` ([Timer] Give access for…), P#576 `admin-roles` ([Users] People with ext…).

**Controls and where they go.**
* Take back → toast "Access taken back"
* Give access → toast "Choose a person and role…"
* Back / close → previous screen (1 control)

---
### P#574 · A#567 · `admin-scoped` · Faculty, department and school admins · what a smaller admin sees
**NEW** · nothing in the app yet

**Purpose.** A faculty admin sees only their faculty’s users, approvals, reports and library; the dashboard says so at the top.

**Design notes (interactions).**
* Scope chip → shows the limit.
* Cannot open Flags, Security or Billing.

**Way in.** **PLATFORM** — What a faculty/department/school admin sees (smaller scope). Role variant of the same console.

**Controls and where they go.**
* [Users] Users 2,480 in Science [ChevronRight] → P#570 `admin-users`
* [UserCheck] Approvals 12 waiting [ChevronRight] → P#577 `admin-approvals`
* [Flag] Reports 5 open [ChevronRight] → P#608 `admin-moderation`
* Open dashboard → P#569 `admin-dashboard`
* Back / close → previous screen (1 control)

---
### P#575 · A#568 · `admin-dept-open` · Admin · open, add, edit or close a department or course
**NEW** · nothing in the app yet

**Purpose.** A department page lists its courses and lecturers; add, edit or close each. Closing keeps history but stops new sign-ups.

**Design notes (interactions).**
* Add course → form.
* Close department → confirm.
* Changes are logged.

**Way in.** Tap from P#600 `admin-departments` (Faculty of Science 9 de…), P#600 `admin-departments` (Faculty of Law 1 depart…), P#600 `admin-departments` (Faculty of Management 5…), P#600 `admin-departments` (Add department).

**Controls and where they go.**
* [BookOpen] CSC 301 · Operating Systems Dr. Abdullahi [Chevr… → toast "Opening…"
* [BookOpen] CSC 205 · Data Structures Dr. Musa [ChevronRight] → toast "Opening…"
* Add a course → toast "Course form opened"
* Close department → toast "Needs confirmation"
* Back / close → previous screen (1 control)

**Scenarios (STATE-MATRIX, checked in round 2).** CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: Department page: counts, two course rows, Add a course, Close department. Not drawn: Add / edit course form, lecturers list, close confirm, course item page (U-011). Build: One route; Add a course opens a form sheet; Close department needs the standard confirm and stops new sign-ups only. (1) open · (2) add · (3) edit or close a department or course

---
### P#576 · A#246 · `admin-roles` · Admin · Roles & access
**REBUILD** · app match I-013 Admin · Access (proposal)

**Purpose.** A readable permissions matrix. Smaller admins (faculty, department, school) only ever see their own area. Temporary access can be given for a set time and then ends by itself.

**Design notes (interactions).**
* Tap a role → who has it, edit permissions.
* ‘Give access for a time’ → pick person, role and end date.
* Every change is audited.

**Way in.** Tap from P#569 `admin-dashboard` ([KeyRound] Roles), P#571 `admin-user-detail` (Role Student [ChevronRi…).

**Controls and where they go.**
* [Timer] Give access for a time [ChevronRight] → P#573 `admin-grant-access`
* [Users] People with extra access 4 [ChevronRight] → P#573 `admin-grant-access`
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus

**Agent's note.** The app does this job in “Admin · Access” with a different layout. Rebuild to the design.

---
### P#577 · A#247 · `admin-approvals` · Admin · approvals queue
**NEW** · nothing in the app yet

**Purpose.** Newest first with invite-code trust signal. Approve, reject or request info with templates.

**Way in.** Tap from P#569 `admin-dashboard` (Approvals 12), P#569 `admin-dashboard` ([UserCheck] 12 Approvals), P#574 `admin-scoped` ([UserCheck] Approvals 1…), P#581 `admin-approval-detail` (Approve), P#644 `classrep-home` ([UserCheck] Classmates …).

**Controls and where they go.**
* Hauwa Yusuf GSU/22/ NUR /04 0 1 · 1 h ago Invite [ChevronRi… → P#581 `admin-approval-detail`
* Sani Garba GSU/22/ ECO /04 1 1 · 2 h ago Invite [ChevronRig… → P#581 `admin-approval-detail`
* Zainab Aliyu GSU/22/ LAW /04 2 1 · 3 h ago [ChevronRight] → P#581 `admin-approval-detail`
* Chidi Okafor GSU/22/ BIO /04 3 1 · 4 h ago [ChevronRight] → P#581 `admin-approval-detail`
* Back / close → previous screen (1 control)
* 3 local control(s) (chips, toggles, segments): state change only
* Tab bar: Home · Explore · Create · Chats · Campus
* **REQUIRED (not drawn)** “Staff” → local state change
* **REQUIRED (not drawn)** “Applicants” → local state change

---
### P#578 · A#662 · `admin-signups` · Admin · sign-up list tools
**NEW** · nothing in the app yet

**Purpose.** The approvals list with the tools an admin needs at 2,000 sign-ups a week: search, sort, filter, a reminder email to people stuck at one step and a class invite link.

**Design notes (interactions).**
* Search → name, matric, email.
* Sort → Newest · Oldest · Waiting longest.
* Filter → sheet.
* Remind → Reminder email sheet.
* Class invite link → copy a link for a class rep to share.

**Way in.** Tap from P#569 `admin-dashboard` ([ClipboardList] 212 Sig…), P#579 `admin-signup-filter` (Show 58).

**Controls and where they go.**
* [Mail] → P#580 `admin-signup-remind`
* [SlidersHorizontal] → P#579 `admin-signup-filter`
* Change → toast "Sorted by newest"
* Hauwa Yusuf Nursing Science · waiting 2 d [ChevronRight] → P#581 `admin-approval-detail`
* Sani Garba Economics · waiting 3 d [ChevronRight] → P#581 `admin-approval-detail`
* Zainab Aliyu Law · waiting 4 d [ChevronRight] → P#581 `admin-approval-detail`
* Chidi Okafor Biochemistry · waiting 5 d [ChevronRight] → P#581 `admin-approval-detail`
* [Link] Copy a class invite link → toast "Class invite link copied"
* Back / close → previous screen (1 control)
* 3 local control(s) (chips, toggles, segments): state change only
* Tab bar: Home · Explore · Create · Chats · Campus

---
### P#579 · A#663 · `admin-signup-filter` · Admin · sign-up filters
**NEW** · nothing in the app yet · state: Sheet

**Purpose.** Filters for the sign-up list. Applied filters show as chips and the count updates.

**Design notes (interactions).**
* Apply → List.
* Reset clears everything.

**Way in.** Tap from P#578 `admin-signups` ([SlidersHorizontal]).

**Controls and where they go.**
* Reset → toast "Filters cleared"
* Show 58 → P#578 `admin-signups`
* Back / close → previous screen (1 control)
* 12 local control(s) (chips, toggles, segments): state change only

---
### P#580 · A#664 · `admin-signup-remind` · Admin · reminder email
**NEW** · nothing in the app yet · state: Sheet

**Purpose.** A reminder email to people who started sign-up and stopped. The preview shows exactly what they get; it is sent from the school’s address and can be sent once every 3 days per person.

**Design notes (interactions).**
* Send → ‘Reminder queued for 34 people’.
* Audience chooses the step people are stuck on.
* Opt-out link is always in the email.

**Way in.** Tap from P#578 `admin-signups` ([Mail]).

**Controls and where they go.**
* Send to 34 people → toast "Reminder queued for 34 people"
* Back / close → previous screen (1 control)
* 2 local control(s) (chips, toggles, segments): state change only

---
### P#581 · A#248 · `admin-approval-detail` · Admin · review account
**NEW** · nothing in the app yet

**Purpose.** Everything needed to decide in 10 seconds: ID check, department, invite source, duplicate warnings.

**Way in.** Tap from P#577 `admin-approvals` (Hauwa Yusuf GSU/22/ NUR…), P#577 `admin-approvals` (Sani Garba GSU/22/ ECO …), P#577 `admin-approvals` (Zainab Aliyu GSU/22/ LA…), P#577 `admin-approvals` (Chidi Okafor GSU/22/ BI…), P#578 `admin-signups` (Hauwa Yusuf Nursing Sci…), P#578 `admin-signups` (Sani Garba Economics · …) +2 more.

**Controls and where they go.**
* Matric GSU/21/NUR/0412 → P#583 `admin-proof-open`
* Invite Amina B. (class rep) → P#583 `admin-proof-open`
* Duplicate check None → P#583 `admin-proof-open`
* Age band 18+ → P#583 `admin-proof-open`
* Reject → P#582 `admin-reject-reasons`
* Approve → P#577 `admin-approvals`
* Request more info → P#582 `admin-reject-reasons`
* Back / close → previous screen (1 control)

---
### P#582 · A#569 · `admin-reject-reasons` · Admin · refuse a sign-up or ask for more
**NEW** · nothing in the app yet · state: Sheet

**Purpose.** ‘Reject’ and ‘Request more info’ open a reason sheet with ready-made reasons and a free text box. The text is exactly what the person sees on their Not approved screen.

**Design notes (interactions).**
* Pick a ready reason or write one.
* Send → the person gets Not approved (su-rejected) or More info asked (su-moreinfo).
* Reasons are saved as templates.

**Way in.** Tap from P#581 `admin-approval-detail` (Reject), P#581 `admin-approval-detail` (Request more info), P#583 `admin-proof-open` (Refuse or ask…).

**Controls and where they go.**
* Ask for more info → P#049 `su-moreinfo`
* Refuse → P#048 `su-rejected`
* Back / close → previous screen (1 control)
* 4 local control(s) (chips, toggles, segments): state change only

---
### P#583 · A#570 · `admin-proof-open` · Admin · open the proof, with signup list tools
**NEW** · nothing in the app yet

**Purpose.** Full-screen proof viewer with zoom and a match checklist (name, number, face). The list tools: search, sort, filter, send a reminder email, class invite link.

**Design notes (interactions).**
* Pinch to zoom.
* Match checklist → required before Approve.
* Reminder email → to waiting people.

**Way in.** Tap from P#581 `admin-approval-detail` (Matric GSU/21/NUR/0412), P#581 `admin-approval-detail` (Invite Amina B. (class …), P#581 `admin-approval-detail` (Duplicate check None), P#581 `admin-approval-detail` (Age band 18+).

**Controls and where they go.**
* Approve → P#051 `su-approved`
* Refuse or ask… → P#582 `admin-reject-reasons`
* Back / close → previous screen (1 control)

---
### P#584 · A#571 · `admin-report-open` · Admin · open one report, with hidden text and history
**NEW** · nothing in the app yet

**Purpose.** Shows the hidden text (‘tap to reveal’), the person’s history and strikes, and the actions: Dismiss, Remove, Remove + strike.

**Design notes (interactions).**
* Tap to reveal → logged.
* History → previous reports.
* Anonymous author → request path only from here.

**Way in.** Tap from P#602 `admin-group-open` ([Flag] Open reports 2 […).

**Controls and where they go.**
* Account history 1 strike [ChevronRight] → toast "Opening…"
* Earlier reports 2 dismissed [ChevronRight] → toast "Opening…"
* Remove + strike → toast "Removed with strike"
* Remove → toast "Removed"
* Dismiss → toast "Dismissed"
* Back / close → previous screen (1 control)

**Scenarios (STATE-MATRIX, checked in round 2).** CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: Report with hidden content ('tap to reveal'), Account history, Earlier reports, Remove + strike / Remove / Dismiss. Not drawn: The revealed state; the history pages (U-011). Build: Reveal is logged. History and Earlier reports are pushed lists (spec U-011). (1) open one report · (2) with hidden text · (3) history

---
### P#585 · A#572 · `admin-anon-second` · Admin · anonymous author check, second person’s side
**NEW** · nothing in the app yet

**Purpose.** The anonymous-author check starts from a report (not a tile). The second approver sees the reason and the report, and must approve or refuse; both are recorded in the audit log and the Terms say so.

**Design notes (interactions).**
* Approve → the first person sees the result.
* Refuse → request closed with a note.
* Every step logged.

**Way in.** Tap from P#598 `admin-anon-reveal` (Threat to someone’s saf…), P#598 `admin-anon-reveal` (Self-harm risk), P#598 `admin-anon-reveal` (Legal order), P#598 `admin-anon-reveal` (You · Founder Requested), P#598 `admin-anon-reveal` (Second approver Waiting), P#598 `admin-anon-reveal` (Send for second approval).

**Controls and where they go.**
* Approve the check → toast "Approved. Recorded in the audit log"
* Refuse → toast "Refused. Recorded in the audit log"
* Back / close → previous screen (1 control)

---
### P#586 · A#573 · `admin-appeal-open` · Admin · open an appeal and verification request
**NEW** · nothing in the app yet

**Purpose.** Opening an appeal shows the original decision and the person’s message; decide Uphold or Overturn. Verification requests show the vouches and ID.

**Design notes (interactions).**
* Overturn → removes the strike.
* Uphold → closes with a note.
* Verification → Approve or Refuse with reason.

**Way in.** Tap from P#599 `admin-appeals` (Post removed · harassme…), P#599 `admin-appeals` (Strike 1 Blessing E. · …), P#599 `admin-appeals` (Sign-up rejected Applic…).

**Controls and where they go.**
* Overturn → toast "Appeal upheld. Strike removed"
* Uphold the decision → toast "Decision upheld"
* Back / close → previous screen (1 control)

---
### P#587 · A#574 · `admin-file-review` · Admin · open a file or notice, approve or refuse
**NEW** · nothing in the app yet

**Purpose.** Preview of the uploaded file or notice with Approve, Refuse with reason, and ‘Remove’ for already published files.

**Design notes (interactions).**
* Approve → published.
* Refuse → reason sent to the uploader.
* Removed files show their reason to the owner.

**Way in.** Tap from P#592 `admin-library` (MTH 201 cheat-sheet Ibr…), P#592 `admin-library` (BIO 101 textbook.pdf Ch…), P#592 `admin-library` (PHY 102 past questions …).

**Controls and where they go.**
* Approve → toast "Published"
* Refuse with reason → toast "Refused. Uploader told why"
* Back / close → previous screen (1 control)

---
### P#588 · A#249 · `admin-flags` · Admin · feature flags
**REBUILD** · app match I-018 Admin · Features (proposal)

**Purpose.** Server-side switches for Marketplace, Ride share, Anonymous comments, Voice calls and more. Every flip is audited.

**Way in.** Tap from P#569 `admin-dashboard` ([ToggleRight] Feature f…).

**Controls and where they go.**
* Anonymous → P#589 `admin-flag-confirm`
* Moments → P#589 `admin-flag-confirm`
* Class check-in → P#589 `admin-flag-confirm`
* Marketplace Server guard pending → P#589 `admin-flag-confirm`
* Ride share Guard in progress → P#589 `admin-flag-confirm`
* Anonymous comments → P#589 `admin-flag-confirm`
* Voice calls → P#589 `admin-flag-confirm`
* Back / close → previous screen (1 control)
* 7 local control(s) (chips, toggles, segments): state change only
* Tab bar: Home · Explore · Create · Chats · Campus
* **REQUIRED (not drawn)** control containing “Anonymous comments” → P#589 `admin-flag-confirm`

**Agent's note.** The app does this job in “Admin · Features” with a different layout. Rebuild to the design.

---
### P#589 · A#575 · `admin-flag-confirm` · Admin · switch a feature, confirm and reason
**REBUILD** · app match I-018 Admin · Features (proposal) · state: Confirm

**Purpose.** Switching any flag asks for a reason and shows what will happen to people using it. The change is logged.

**Design notes (interactions).**
* Switch → reason sheet.
* Confirm → flag changes, banner for people in the feature.
* Log → audit.

**Way in.** Tap from P#588 `admin-flags` (Anonymous), P#588 `admin-flags` (Moments), P#588 `admin-flags` (Class check-in), P#588 `admin-flags` (Marketplace Server guar…), P#588 `admin-flags` (Ride share Guard in pro…), P#588 `admin-flags` (Anonymous comments) +1 more.

**Controls and where they go.**
* Switch off → toast "Ride share is off"
* Back / close → previous screen (2 controls)
* 2 local control(s) (chips, toggles, segments): state change only

**Scenarios (STATE-MATRIX, checked in round 2).** CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: Feature flags list dimmed behind a dialog 'Switch Ride share off?' with a reason field and Cancel / Switch off. Not drawn: The 'switch on' version of the dialog. Build: The reason is REQUIRED (the button stays disabled until it is typed). Switching ON uses the same dialog with 'Switch Ride share on?' (D-038). Fault D-038. (1) switch a feature · (2) confirm · (3) reason

**Agent's note.** Possible twin: “Admin · Features”, matched by name. Confirm it by eye before building this row.

---
### P#590 · A#250 · `admin-partners` · Admin · Partners & ads
**FLAG** · switch `partner_portal` (dark at launch)

**Purpose.** Where sponsored deals and new partner businesses are approved. Nothing reaches a student until a human approves it. Includes refunds for rejected deals.

**Design notes (interactions).**
* Row → Review a deal.
* Partners tab: business verification (CAC, shop photo).
* Billing tab: payments and refunds.

**Way in.** Tap from P#569 `admin-dashboard` ([Store] 4 Partners & ads), P#591 `admin-ad-review` (Approve).

**Controls and where they go.**
* Jollof Thursday · 15% off Mama Put Kitchen · ₦6,000 · 40 mi… → P#591 `admin-ad-review`
* Weekend Combo ₦1,500 Mama Put Kitchen · scheduled Sat Appro… → P#591 `admin-ad-review`
* Free binding on projects Print & Copy Hub · ₦3,000 Review [… → P#591 `admin-ad-review`
* Glow Salon · New partner Business verification · CAC attach… → P#591 `admin-ad-review`
* Back / close → previous screen (1 control)
* 3 local control(s) (chips, toggles, segments): state change only
* Tab bar: Home · Explore · Create · Chats · Campus
* **REQUIRED (not drawn)** control containing “Partners” → P#595 `admin-partner-tabs`
* **REQUIRED (not drawn)** control containing “Billing” → P#595 `admin-partner-tabs`

---
### P#591 · A#251 · `admin-ad-review` · Admin · Review a deal
**FLAG** · switch `partner_portal` (dark at launch)

**Purpose.** Moderator view of a partner’s deal exactly as students will see it, with a checklist and ready-made rejection reasons.

**Design notes (interactions).**
* Approve → goes live at the scheduled time.
* Reject → choose a reason; partner is refunded automatically.
* Ask for changes → message to partner.

**Way in.** Tap from P#590 `admin-partners` (Jollof Thursday · 15% o…), P#590 `admin-partners` (Weekend Combo ₦1,500 Ma…), P#590 `admin-partners` (Free binding on project…), P#590 `admin-partners` (Glow Salon · New partne…).

**Controls and where they go.**
* [Ellipsis] → P#625 `sponsor-why`
* 15% off · students → P#626 `deal-detail`
* Get deal → P#626 `deal-detail`
* Reject → P#595 `admin-partner-tabs`
* Approve → P#590 `admin-partners`
* Ask for changes → P#595 `admin-partner-tabs`
* Back / close → previous screen (1 control)
* 4 local control(s) (chips, toggles, segments): state change only

---
### P#592 · A#252 · `admin-library` · Admin · Study Library review
**NEW** · nothing in the app yet

**Purpose.** Uploads waiting for review (auto-scanned first). Class reps can clear their own course; admins handle the rest.

**Design notes (interactions).**
* Open → preview file.
* Approve · Reject (copyright / wrong course / exam leak) · Mark lecturer-checked.

**Way in.** Tap from P#569 `admin-dashboard` ([LibraryBig] 9 Study Li…).

**Controls and where they go.**
* MTH 201 cheat-sheet Ibrahim M. · 1 MB · auto-scan clean Rev… → P#587 `admin-file-review`
* BIO 101 textbook.pdf Chidi O. · 48 MB · possible copyright … → P#587 `admin-file-review`
* PHY 102 past questions Hauwa Y. · 6 MB Review [ChevronRight] → P#587 `admin-file-review`
* Back / close → previous screen (1 control)
* 3 local control(s) (chips, toggles, segments): state change only
* Tab bar: Home · Explore · Create · Chats · Campus

---
### P#593 · A#253 · `admin-content` · Admin · Content studio
**NEW** · nothing in the app yet

**Purpose.** Someone has to write Clash, Daily Drop and Spotlight every day and week. This is that desk: a calendar of what’s scheduled, drafts, and a simple composer.

**Design notes (interactions).**
* Tabs: Clash · Daily Drop · Spotlight.
* + → composer with preview.
* Anything without content for tomorrow is flagged red at 6 PM.

**Way in.** Tap from P#569 `admin-dashboard` ([Sparkles] Content stud…).

**Controls and where they go.**
* [Plus] → P#594 `studio-compose`
* Gombe Trivia #40 Mon [ChevronRight] → P#594 `studio-compose`
* Gombe Trivia #41 Tue [ChevronRight] → P#594 `studio-compose`
* Gombe Trivia #42 Wed [ChevronRight] → P#594 `studio-compose`
* Draft: Campus slang quiz Thu [ChevronRight] → P#594 `studio-compose`
* Nothing scheduled Fri [ChevronRight] → P#594 `studio-compose`
* Back / close → previous screen (1 control)
* 3 local control(s) (chips, toggles, segments): state change only
* Tab bar: Home · Explore · Create · Chats · Campus
* **REQUIRED (not drawn)** control containing “+” → P#594 `studio-compose`
* **REQUIRED (not drawn)** control containing “Clash” → P#594 `studio-compose`
* **REQUIRED (not drawn)** control containing “Spotlight” → P#594 `studio-compose`

---
### P#594 · A#578 · `studio-compose` · Admin · write a Clash question, a Drop or a Spotlight
**NEW** · nothing in the app yet

**Purpose.** The + on the content studio opens a composer per type: a Clash question with options, a Drop (trivia, puzzle or hot take) with the answer, a Spotlight with a name and a reason. Schedule it for a day.

**Design notes (interactions).**
* Type picker → Clash · Drop · Spotlight.
* Schedule → date and time.
* Preview → exactly what students see.

**Way in.** Tap from P#593 `admin-content` ([Plus]), P#593 `admin-content` (Gombe Trivia #40 Mon [C…), P#593 `admin-content` (Gombe Trivia #41 Tue [C…), P#593 `admin-content` (Gombe Trivia #42 Wed [C…), P#593 `admin-content` (Draft: Campus slang qui…), P#593 `admin-content` (Nothing scheduled Fri […).

**Controls and where they go.**
* Schedule → toast "Scheduled for Monday 8:00 AM"
* Preview → P#237 `clash-hub`
* Back / close → previous screen (1 control)

---
### P#595 · A#579 · `admin-partner-tabs` · Admin · partners tab, billing tab and the reasons for ‘Reject’ and ‘Ask for changes’
**NEW** · nothing in the app yet

**Purpose.** Partners list with status, a billing tab with invoices and payments, and the reason sheet used when a deal is refused or sent back.

**Design notes (interactions).**
* Reject → reason chips + note.
* Ask for changes → note to the partner.
* Billing → invoices.

**Way in.** Tap from P#591 `admin-ad-review` (Reject), P#591 `admin-ad-review` (Ask for changes).

**Controls and where they go.**
* Ask for changes → toast "Note sent to the partner"
* Reject deal → toast "Rejected with reason"
* Back / close → previous screen (1 control)

**Scenarios (SEPARATE, checked in round 2).** CHECKED against the frame (round 2) -> **SEPARATE**. Drawn: One partner (Mama Put Kitchen) with two invoices and Ask for changes / Reject deal. Not drawn: The partners list, a billing tab, the reason sheets (chips + note) for Reject and Ask for changes. Build: Three pieces: partner list (route), partner page with Deals / Billing tabs (route, drawn), reason sheet (sheet). (1) partners tab · (2) billing tab · (3) the reasons for ‘Reject’ · (4) ‘Ask for changes’

---
### P#596 · A#580 · `admin-web` · Admin and management on a computer
**NEW** · nothing in the app yet

**Purpose.** The plan calls this a web console. On a computer the same screens use a left sidebar, a table in the middle and a detail panel on the right; the phone version stays for approvals and emergencies.

**Design notes (interactions).**
* Sidebar = Admin tool list.
* Table rows open the detail panel.
* Keyboard shortcuts: / search, J K move, A approve.

**Way in.** **PLATFORM** — Computer layout of the console (>= 1024 px).

**Exit.** No Back and no forward door in the drawing. Exit: dismiss/close returns to the screen that opened it (or the route the app was on before a trigger fired). Splash exits by timer.

---
### P#597 · A#581 · `support-open` · Admin · open one support message, answer, assign and close
**NEW** · nothing in the app yet

**Purpose.** A support thread with the person’s account details beside it, a reply box with saved replies, Assign and Close.

**Design notes (interactions).**
* Saved replies → insert.
* Assign → teammate.
* Close → asks for a tag.

**Way in.** Tap from P#604 `admin-support` (I can’t check in to cla…), P#604 `admin-support` (Wrong department on my …), P#604 `admin-support` (Bug: voice note stuck a…).

**Controls and where they go.**
* Reply → toast "Reply sent"
* Assign → toast "Assigned"
* Close → toast "Closed with tag ‘account’"
* Back / close → previous screen (1 control)
* 3 local control(s) (chips, toggles, segments): state change only

**Scenarios (STATE-MATRIX, checked in round 2).** CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: Support thread: sender, message, saved-reply chips, Reply / Assign / Close. Not drawn: Assign picker, Close tag sheet, reply composer. Build: One route. Reply opens the composer; Assign -> teammate sheet; Close -> tag sheet. (1) open one support message · (2) answer · (3) assign · (4) close

---
### P#598 · A#254 · `admin-anon-reveal` · Admin · Anonymous author request
**NEW** · nothing in the app yet

**Purpose.** The honest version of the anonymity promise: nobody can browse who wrote anonymous posts. A reveal can be requested only for safety or legal reasons, needs a written reason, a second approver, is time-limited and is permanently recorded. The Terms and the ‘How anonymity works’ screen say exactly this.

**Design notes (interactions).**
* Request → reason is mandatory (threat, self-harm, legal order).
* Second approver gets a push; reveal only after both approve.
* The reveal is logged in the Audit log with both names.
* Students are told this rule in the Anonymous explainer.

**Way in.** Tap from P#569 `admin-dashboard` ([VenetianMask] Anon rev…).

**Controls and where they go.**
* Threat to someone’s safety → P#585 `admin-anon-second`
* Self-harm risk → P#585 `admin-anon-second`
* Legal order → P#585 `admin-anon-second`
* You · Founder Requested → P#585 `admin-anon-second`
* Second approver Waiting → P#585 `admin-anon-second`
* Send for second approval → P#585 `admin-anon-second`
* Back / close → previous screen (1 control)

---
### P#599 · A#255 · `admin-appeals` · Admin · Appeals
**NEW** · nothing in the app yet

**Purpose.** Students who disagree with a removal, strike or rejection. A different moderator than the original decides.

**Design notes (interactions).**
* Row → original post + the student’s message.
* Uphold · Overturn · Ask for more info.

**Way in.** Tap from P#569 `admin-dashboard` ([Scale] 3 Appeals).

**Controls and where they go.**
* Post removed · harassment Sani G. · ‘It was a joke between … → P#586 `admin-appeal-open`
* Strike 1 Blessing E. · ‘Wrong account’ New [ChevronRight] → P#586 `admin-appeal-open`
* Sign-up rejected Applicant · ‘My ID was blurry’ Info sent [… → P#586 `admin-appeal-open`
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus

---
### P#600 · A#256 · `admin-departments` · Admin · Departments & courses
**REBUILD** · app match I-016 Admin · Departments (proposal)

**Purpose.** The single catalogue that feeds sign-up, ‘Fill my feed’, timetables and Study Library. Add, edit or retire a department or course.

**Design notes (interactions).**
* Faculty → departments → levels → courses.
* Retire hides it from new sign-ups but keeps history.

**Way in.** Tap from P#569 `admin-dashboard` ([BuildingComplex] Depar…).

**Controls and where they go.**
* Faculty of Science 9 departments 142 courses [ChevronRight] → P#575 `admin-dept-open`
* Faculty of Law 1 department 38 courses [ChevronRight] → P#575 `admin-dept-open`
* Faculty of Management 5 departments 96 courses [ChevronRigh… → P#575 `admin-dept-open`
* Add department → P#575 `admin-dept-open`
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus

**Agent's note.** The app does this job in “Admin · Departments” with a different layout. Rebuild to the design.

---
### P#601 · A#660 · `admin-groups` · Admin · groups
**EXTEND** · app match I-015 Admin · Groups (proposal)

**Purpose.** Every class group, club chat, hostel crew and student group in one list with size, last activity and open reports. Search, sort and filter.

**Design notes (interactions).**
* Group → Group admin page.
* Filter: Class · Club · Hostel · Student-made · Flagged.
* Sort: Most reports · Largest · Quiet.

**Way in.** Tap from P#569 `admin-dashboard` ([UsersRound] 3 Groups).

**Controls and where they go.**
* CSC 301 · Class group Class · active now 128 [ChevronRight] → P#602 `admin-group-open`
* Hostel B · Girls Hostel · 2 open reports 212 [ChevronRight] → P#602 `admin-group-open`
* GDSC GSU Club · active today 412 [ChevronRight] → P#602 `admin-group-open`
* Gist Squad Student-made · 1 report 19 [ChevronRight] → P#602 `admin-group-open`
* Back / close → previous screen (1 control)
* 5 local control(s) (chips, toggles, segments): state change only
* Tab bar: Home · Explore · Create · Chats · Campus

**Agent's note.** The app has this screen (“Admin · Groups”). Bring it to the design, state for state.

---
### P#602 · A#661 · `admin-group-open` · Admin · one group
**EXTEND** · app match I-015 Admin · Groups (proposal)

**Purpose.** Members, admins, recent reports and what an admin may do. Admins cannot read messages; they can lock, archive, remove a member or transfer ownership.

**Design notes (interactions).**
* Lock group → members can read but not post.
* Archive → hides the group.
* Remove member → Confirm.
* Transfer ownership → pick a member.
* All actions are written to the audit log.

**Way in.** Tap from P#601 `admin-groups` (CSC 301 · Class group C…), P#601 `admin-groups` (Hostel B · Girls Hostel…), P#601 `admin-groups` (GDSC GSU Club · active …), P#601 `admin-groups` (Gist Squad Student-made…).

**Controls and where they go.**
* [Lock] Lock group [ChevronRight] → toast "Group locked. Members can read only."
* [Archive] Archive group [ChevronRight] → toast "Group archived"
* [UserMinus] Remove a member [ChevronRight] → P#572 `admin-user-actions`
* [Flag] Open reports 2 [ChevronRight] → P#584 `admin-report-open`
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus

**Agent's note.** The app has this screen (“Admin · Groups”). Bring it to the design, state for state.

---
### P#603 · A#257 · `admin-invites` · Admin · Invite codes
**NEW** · nothing in the app yet

**Purpose.** Class reps and ambassadors make codes; admins see who made what, how many are left and who joined. Stop a code instantly.

**Design notes (interactions).**
* Code → who joined.
* Stop code → confirm.

**Way in.** Tap from P#569 `admin-dashboard` ([Ticket] Invite codes), P#644 `classrep-home` ([Ticket] Invite codes […).

**Controls and where they go.**
* CSC200-8H3KQ2PA Amina B. · 41 of 60 used Active [ChevronRig… → P#648 `ambassador-codes`
* LAW100-X7M4TD9Z Zainab A. · 60 of 60 used Used up [ChevronR… → P#648 `ambassador-codes`
* NUR400-2PQW8LJC Hauwa Y. · stopped Stopped [ChevronRight] → P#648 `ambassador-codes`
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus

---
### P#604 · A#258 · `admin-support` · Admin · Support inbox
**NEW** · nothing in the app yet

**Purpose.** Questions and bug reports from Help & feedback. Tagged by topic, assignable, with canned replies.

**Design notes (interactions).**
* Assign → teammate.
* Reply → canned answers.
* Bug → attaches device and version.

**Way in.** Tap from P#569 `admin-dashboard` ([LifeBuoy] 5 Support).

**Controls and where they go.**
* I can’t check in to class Blessing E. · iOS 18 · 12m Urgent… → P#597 `support-open`
* Wrong department on my profile Chidi O. · 1h [ChevronRight] → P#597 `support-open`
* Bug: voice note stuck at 0:00 Amina B. · Android 14 · 3h [C… → P#597 `support-open`
* Back / close → previous screen (1 control)
* 3 local control(s) (chips, toggles, segments): state change only
* Tab bar: Home · Explore · Create · Chats · Campus
* **REQUIRED (not drawn)** “Mine” → local state change
* **REQUIRED (not drawn)** “Closed” → local state change

---
### P#605 · A#259 · `admin-health` · Admin · App health
**NEW** · nothing in the app yet

**Purpose.** Crashes, slow screens and which app versions are in use. Includes the switches for maintenance mode and force-update.

**Design notes (interactions).**
* Crash row → stack summary.
* Force update below version → Update required screen.
* Maintenance mode → Maintenance screen for everyone.

**Way in.** Tap from P#569 `admin-dashboard` (Uptime 99.98%).

**Controls and where they go.**
* Back / close → previous screen (1 control)
* 8 local control(s) (chips, toggles, segments): state change only
* Tab bar: Home · Explore · Create · Chats · Campus

---
### P#606 · A#260 · `admin-security` · Admin · Two-step sign-in
**NEW** · nothing in the app yet

**Purpose.** Admins and management must use a second step. Shows the device they trust, active sessions and a way to sign out everywhere.

**Design notes (interactions).**
* Authenticator app or SMS code.
* Sessions → end one or all.

**Way in.** Tap from P#569 `admin-dashboard` ([ShieldCheck] Security).

**Controls and where they go.**
* [ShieldCheck] Two-step sign-in → P#607 `admin-twostep-signin`
* [Smartphone] Authenticator app Set up [ChevronRight] → P#501 `twostep-setup`
* iPhone 15 · Gombe This device Now → P#607 `admin-twostep-signin`
* Chrome · Windows 2h ago [ChevronRight] → P#607 `admin-twostep-signin`
* Back / close → previous screen (1 control)
* 1 local control(s) (chips, toggles, segments): state change only
* Tab bar: Home · Explore · Create · Chats · Campus

---
### P#607 · A#577 · `admin-twostep-signin` · Admin · typing the second step at sign-in
**NEW** · nothing in the app yet

**Purpose.** After the password admins type a 6-digit code (or a spare code). Three wrong codes lock the sign-in for 15 minutes.

**Design notes (interactions).**
* Code correct → Admin dashboard.
* Use a spare code → one-time code.
* Lost phone → contact the owner.

**Way in.** Tap from P#606 `admin-security` ([ShieldCheck] Two-step …), P#606 `admin-security` (iPhone 15 · Gombe This …), P#606 `admin-security` (Chrome · Windows 2h ago…).

**Controls and where they go.**
* Back / close → previous screen (1 control)

---
### P#608 · A#261 · `admin-moderation` · Admin · moderation queue
**NEW** · nothing in the app yet

**Purpose.** Reported content with auto-filter score, context and one-tap actions. Anonymous authors are never shown.

**Way in.** Tap from P#569 `admin-dashboard` (Reports 7), P#569 `admin-dashboard` ([ShieldExclamationPoint…), P#574 `admin-scoped` ([Flag] Reports 5 open […).

**Controls and where they go.**
* Dismiss → toast "Dismissed"
* Remove → toast "Removed"
* Remove + strike → toast "Removed with strike"
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus
* **REQUIRED (not drawn)** control containing “tap to reveal” → P#584 `admin-report-open`

---
### P#609 · A#665 · `admin-comments` · Admin · comment moderation queue
**NEW** · nothing in the app yet

**Purpose.** Comments flagged by people or the filter, across posts and anonymous gists. An admin never sees the author of an anonymous comment here.

**Design notes (interactions).**
* Comment → Comment page with context.
* Filters: Reported · Filter-flagged · Anonymous · Under appeal.
* Bulk: select several → Remove or Keep.

**Way in.** Tap from P#569 `admin-dashboard` ([MessageSquareExclamati…).

**Controls and where they go.**
* Blessing Eze Harassment You people are useless, nobody aske… → P#610 `admin-comment-open`
* Sani Garba Spam Message me for the answers to MTH 201, ₦500… → P#610 `admin-comment-open`
* Chidi Okafor Mistaken Lol this is hilarious 😂 On “Hostel B … → P#610 `admin-comment-open`
* Back / close → previous screen (1 control)
* 4 local control(s) (chips, toggles, segments): state change only
* Tab bar: Home · Explore · Create · Chats · Campus

---
### P#610 · A#666 · `admin-comment-open` · Admin · one comment
**NEW** · nothing in the app yet

**Purpose.** The comment, the post it sits under and the reporter’s reason. Choose Keep, Hide, Remove or Remove and strike. Every choice asks for a reason and is saved to the audit log.

**Design notes (interactions).**
* Keep → closes the reports.
* Hide → collapsed with ‘Hidden by moderators’.
* Remove → the author is told which rule.
* Remove and strike → adds a strike (see Strikes).
* Escalate → second moderator.

**Way in.** Tap from P#609 `admin-comments` (Blessing Eze Harassment…), P#609 `admin-comments` (Sani Garba Spam Message…), P#609 `admin-comments` (Chidi Okafor Mistaken L…).

**Controls and where they go.**
* Keep → toast "Kept. Reports closed."
* Hide → toast "Comment hidden"
* Remove → toast "Removed. Author told which rule."
* Remove and add a strike → P#519 `my-strikes`
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus

---
### P#611 · A#262 · `admin-audit` · Admin · audit log
**EXTEND** · app match I-019 Admin · Audit log (proposal)

**Purpose.** Immutable record of approvals, flag changes, blocks and password resets with actor and time.

**Way in.** Tap from P#569 `admin-dashboard` ([ScrollText] Audit log).

**Controls and where they go.**
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus

**Agent's note.** The app has this screen (“Admin · Audit log”). Bring it to the design, state for state.

---
### P#612 · A#576 · `admin-audit-detail` · Admin · audit record details and filter
**NEW** · nothing in the app yet

**Purpose.** One audit row opened: who, what, when, from which device, the before/after values, and filters by person, action and date.

**Design notes (interactions).**
* Filter → person · action · date.
* Export → CSV (owners only).

**Way in.** **DOOR** — [FIX] `admin-audit` is the frame that draws the audit list (4 rows). Earlier register guessed admin-security. Tap: A row opens `admin-audit-detail`. admin-audit itself opens from admin-dashboard ('Audit log') and from the admin tool list. (15-door-controls.md #30; picture: docs/handoff/door-frames/admin-audit.jpg)

**Controls and where they go.**
* Filter the log → toast "Choose person, action, date"
* Back / close → previous screen (1 control)

---
### P#613 · A#583 · `admin-data-requests` · Admin · data requests (download, delete, correct)
**NEW** · nothing in the app yet

**Purpose.** A queue for the legal side: download requests, deletions in their 30-day window, and correction requests, each with a due date so none is missed.

**Design notes (interactions).**
* Fulfil → generates the file.
* Deletion → shows days left.
* Due dates turn red when late.

**Way in.** Tap from P#569 `admin-dashboard` ([FileDown] 2 Data reque…).

**Controls and where they go.**
* Fulfil next request → toast "Preparing file…"
* Back / close → previous screen (1 control)

**Scenarios (ONE, checked in round 2).** CHECKED against the frame (round 2) -> **ONE**. Drawn: Queue of three request kinds (download, delete, correct) with due labels and Fulfil next request. Not drawn: Late (red) due label. Build: One route. Due label turns red when late. Rows open the request. (1) data requests (download · (2) delete · (3) correct)

---
### P#614 · A#584 · `admin-keywords` · Admin · blocked words, names and links
**NEW** · nothing in the app yet

**Purpose.** Lists the safety filter uses for anonymous posts and comments: words, patterns, private names and link domains, with test box to see what would be stopped.

**Design notes (interactions).**
* Add word → active in minutes.
* Test box → shows the filter result.
* Changes logged.

**Way in.** Tap from P#569 `admin-dashboard` ([TextCursorInput] Block…).

**Controls and where they go.**
* [MessageSquareExclamationPoint] Blocked words 74 [ChevronRi… → toast "Opening the list…"
* [UserX] Protected names 31 [ChevronRight] → toast "Opening the list…"
* [Link] Blocked links 23 [ChevronRight] → toast "Opening the list…"
* Add a rule → toast "Rule form opened"
* Back / close → previous screen (1 control)

**Scenarios (ONE, checked in round 2).** CHECKED against the frame (round 2) -> **ONE**. Drawn: Three lists (Blocked words 74, Protected names 31, Blocked links 23), a test sentence with its result, Add a rule. Not drawn: The list pages (U-010). Build: One route. Lists open pages (spec U-010). (1) blocked words · (2) names · (3) links

---
### P#615 · A#585 · `admin-campaigns` · Admin · push campaigns and in-app announcements
**NEW** · nothing in the app yet

**Purpose.** Send a notification or an in-app banner to a group (all, level, department, hostel). Needs a second person for ‘all students’. Shows reach and opens.

**Design notes (interactions).**
* Audience → count.
* Schedule or send now.
* All students → needs approval.

**Way in.** Tap from P#569 `admin-dashboard` ([BellRing] Campaigns).

**Controls and where they go.**
* Schedule → toast "Scheduled"
* Send test to me → toast "Test sent"
* Back / close → previous screen (1 control)

---
### P#616 · A#586 · `admin-schools` · Admin · school settings (colours and name for the next school)
**NEW** · nothing in the app yet

**Purpose.** Everything that changes per school: name, short name, colours, logo, domain for staff email, departments. The next school (FUK Connect) is a copy of this page with new values.

**Design notes (interactions).**
* Colours → live preview.
* Domain → used to validate staff email.
* Duplicate school → new tenant.

**Way in.** Tap from P#569 `admin-dashboard` ([School] School settings).

**Controls and where they go.**
* Add another school → toast "School setup opened"
* Back / close → previous screen (1 control)

---
### P#617 · A#263 · `mgmt-insights` · Management · sentiment insights
**NEW** · nothing in the app yet

**Purpose.** For VC office and deans: aggregate topics, volume and trends. Never identities. Anonymous authors are architecturally unreadable.

**Way in.** Tap from P#140 `anon-staff-view` (Open Campus insights →), P#569 `admin-dashboard` (Active 3.4k), P#643 `role-tools` ([ChartLine] Management …).

**Controls and where they go.**
* Hostel water supply ↑ 38% → P#660 `mgmt-concern`
* Exam timetable clash ↑ 21% → P#660 `mgmt-concern`
* Transport fares ↓ 9% → P#660 `mgmt-concern`
* [CalendarCheck] Attendance trends → P#618 `mgmt-attendance`
* [Megaphone] Official channel → P#619 `mgmt-channel`
* [ClipboardList] Surveys → P#659 `mgmt-survey`
* [Siren] Emergency broadcast → P#621 `mgmt-broadcast`
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus

---
### P#618 · A#657 · `mgmt-attendance` · Management · attendance trends
**NEW** · nothing in the app yet

**Purpose.** Aggregated attendance by faculty, level and week, for deans and the registry. Never names; a class under 10 students is hidden.

**Design notes (interactions).**
* Faculty / level chips → filter.
* Week bars → tap for that week.
* Lowest classes → class (name of course only).
* Export → CSV for the registry.

**Way in.** Tap from P#617 `mgmt-insights` ([CalendarCheck] Attenda…).

**Controls and where they go.**
* [Download] Export for the registry → toast "Report sent to your email"
* Back / close → previous screen (1 control)
* 4 local control(s) (chips, toggles, segments): state change only
* Tab bar: Home · Explore · Create · Chats · Campus

---
### P#619 · A#658 · `mgmt-channel` · Management · write to the official channel
**NEW** · nothing in the app yet · state: Keyboard

**Purpose.** Management and the Registrar post to the school-wide Official channel (read-only for students). A second approver is required for anything sent to everyone.

**Design notes (interactions).**
* Audience: Everyone · One faculty · One level.
* Push notification switch (default off).
* Send for approval → Sent.
* Preview shows the gold-ring card students see.

**Way in.** Tap from P#617 `mgmt-insights` ([Megaphone] Official ch…).

**Controls and where they go.**
* Send → P#620 `mgmt-channel-sent`
* Back / close → previous screen (1 control)
* 4 local control(s) (chips, toggles, segments): state change only

---
### P#620 · A#659 · `mgmt-channel-sent` · Management · official post waiting for second approval
**NEW** · nothing in the app yet · state: Waiting

**Purpose.** The post is saved and waits for the second approver. After approval it appears in the Official channel and in Notices with the office’s gold seal.

**Design notes (interactions).**
* View post → Official channel as students see it.
* Edit → back to the writer.
* Withdraw → cancels it.

**Way in.** Tap from P#619 `mgmt-channel` (Send).

**Controls and where they go.**
* View as students see it → P#315 `official-channel`
* Withdraw → toast "Post withdrawn"

---
### P#621 · A#264 · `mgmt-broadcast` · Management · emergency broadcast
**NEW** · nothing in the app yet

**Purpose.** Approved officials push an urgent notice that bypasses quiet hours. Two-person confirmation.

**Way in.** Tap from P#569 `admin-dashboard` ([Siren] Broadcast), P#617 `mgmt-insights` ([Siren] Emergency broad…).

**Controls and where they go.**
* [Siren] Send to all students → P#661 `emergency-compose`
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus

---
### P#622 · A#265 · `mod-home` · Moderator home
**NEW** · nothing in the app yet · state: Staff

**Purpose.** Reports waiting for a vote. Moderators see the reported item but never anything about the author beyond what the decision needs. Two matching votes decide.

**Design notes (interactions).**
* Row → report with Remove / Dismiss / Remove + strike.
* What you can’t see: names behind anonymous posts.

**Way in.** Tap from P#643 `role-tools` ([ShieldExclamationPoint…).

**Controls and where they go.**
* Harassment · Comment 3 reports · 12m Vote [ChevronRight] → P#662 `mod-report-open`
* Nudity · Photo post 2 reports · 40m Vote [ChevronRight] → P#662 `mod-report-open`
* Spam · Marketplace-style post 6 reports · 1h 1 of 2 [Chevro… → P#662 `mod-report-open`
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus

---
### P#623 · A#266 · `lect-questions` · Lecturer · Student questions
**NEW** · nothing in the app yet

**Purpose.** The lecturer’s side of ‘Ask a question’ on a lecturer profile. Answer privately or turn an answer into an announcement for the whole class.

**Design notes (interactions).**
* Question → answer.
* Make public → posts as an announcement (anonymised).

**Way in.** Tap from P#642 `lect-home` ([MessageCircleQuestionM…).

**Controls and where they go.**
* Will Assignment 2 cover pointers? Ibrahim M. · CSC 201 · 20… → P#650 `lect-answer`
* Can I book office hours Thursday? Zainab A. · 1h Booking [C… → P#650 `lect-answer`
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus

---
### P#624 · A#267 · `office-home` · Office home
**NEW** · nothing in the app yet · state: Staff

**Purpose.** The Registry/Bursary/ICT desk: its channel, requests and complaints from students, lost & found and opening-hours notices.

**Design notes (interactions).**
* Requests → answer or close.
* New notice → who gets it.

**Way in.** Tap from P#643 `role-tools` ([Landmark] Office Notic…).

**Controls and where they go.**
* Transcript request Hauwa Y. · 2h Open [ChevronRight] → P#657 `office-request-open`
* Wrong result displayed Chidi O. · 5h Open [ChevronRight] → P#657 `office-request-open`
* Found: black wallet Faculty of Science · 1d Listed [Chevron… → P#657 `office-request-open`
* New notice → P#665 `notice-create`
* Back / close → previous screen (1 control)
* 3 local control(s) (chips, toggles, segments): state change only
* Tab bar: Home · Explore · Create · Chats · Campus
* **REQUIRED (not drawn)** control containing “Lost” → P#658 `lostfound-admin`
* **REQUIRED (not drawn)** control containing “Notices” → P#664 `office-post`
