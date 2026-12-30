# Chapter 21 · Sponsors & Partners

How a local business becomes a partner, builds a deal, pays, gets reviewed and redeems it, plus what students see: the sponsored card, ‘Why am I seeing this?’ and the deal page.

*Benchmarks:* Instagram Ads Manager · Apple Maps Guides · Uber Eats Partner

12 screens. FLAG 4, NEW 8.


---
### P#625 · A#268 · `sponsor-why` · Why am I seeing this?
**FLAG** · switch `sponsored_posts` (dark at launch) · state: Sheet

**Purpose.** Transparency sheet on every sponsored card. Explains the targeting in one sentence and offers hide, report or see more deals.

**Design notes (interactions).**
* Hide this ad → feed shows a short ‘Ad hidden · Undo’ line.
* Report this ad → Report details.
* See all deals → Deals near you.
* Targeting is only: on campus, department/hostel the partner chose.

**Way in.** Tap from P#069 `home-foryou` ([Ellipsis]), P#095 `home-sponsored` ([Ellipsis]), P#591 `admin-ad-review` ([Ellipsis]), P#632 `sponsor-preview` ([Ellipsis]).

**Controls and where they go.**
* (avatar / icon) → P#450 `profile-me`
* [Search] → P#222 `search-recent`
* [Bell] → P#486 `notifs`
* For You → P#069 `home-foryou`
* Connections → P#071 `home-following`
* Campus → P#072 `home-campus`
* 15% off · students → P#626 `deal-detail`
* Get deal → P#626 `deal-detail`
* [EyeOff] Hide this ad → P#069 `home-foryou`
* [Flag] Report this ad → P#080 `report-reasons`
* See all deals near me → P#372 `deals-list`
* Back / close → previous screen (1 control)

---
### P#626 · A#269 · `deal-detail` · Deal detail
**NEW** · nothing in the app yet

**Purpose.** Partner page for one deal. The QR code is the student’s one-time redemption code; the partner scans it in the Partner app so deals are real and countable.

**Design notes (interactions).**
* Show at counter → code refreshes every 60 s.
* Directions → Campus map.
* Save → Saved deals.
* Report → Report details.
* Share → Share sheet.

**Way in.** Tap from P#069 `home-foryou` (15% off · students), P#069 `home-foryou` (Get deal), P#089 `post-cards` ([Tag] Jollof Thursday ·…), P#089 `post-cards` (Get), P#095 `home-sponsored` (15% off · students), P#095 `home-sponsored` (Get deal) +9 more.

**Controls and where they go.**
* [Share] → P#079 `share-sheet`
* [Bookmark] → P#373 `deal-states`
* [Clock] Valid until Friday, 8 PM → P#373 `deal-states`
* [MapPin] Directions Behind the Main Gate · 4 min walk [Chev… → P#374 `campus-map`
* [Flag] Report this deal [ChevronRight] → P#080 `report-reasons`
* Back / close → previous screen (1 control)

---
### P#627 · A#270 · `sponsor-onboard` · Partner sign-up
**NEW** · switch `partner_portal` (dark at launch) · nothing in the app yet

**Purpose.** Any business near GSU can apply. We verify the business before anything is shown to students. Takes about 3 minutes.

**Design notes (interactions).**
* Business details + owner phone. Category decides which filter chip it appears in.
* Upload a CAC certificate, shop photo or owner ID — any one.
* Submit → In review (usually under 24 h).

**Way in.** Tap from P#372 `deals-list` ([Store] Own a business …).

**Controls and where they go.**
* Submit for review → P#628 `sponsor-submitted`
* Back / close → previous screen (1 control)

---
### P#628 · A#271 · `sponsor-submitted` · Partner · in review
**NEW** · switch `partner_portal` (dark at launch) · nothing in the app yet · state: Waiting

**Purpose.** Honest status screen with a three-step timeline. Push + email when it moves.

**Design notes (interactions).**
* Edit details → back to the form.
* Contact support → Help.
* When approved the partner lands on Partner home.

**Way in.** Tap from P#627 `sponsor-onboard` (Submit for review), P#629 `sponsor-home` (Exam week lunch Waiting…).

**Controls and where they go.**
* Preview Partner home → P#629 `sponsor-home`
* Contact support → P#525 `settings-help`

---
### P#629 · A#272 · `sponsor-home` · Partner home
**FLAG** · switch `sponsored_posts` (dark at launch)

**Purpose.** The partner’s dashboard: reach, taps and redemptions this week, live and scheduled deals, and one big button to create a deal. Also available on the web.

**Design notes (interactions).**
* Create deal → Deal builder.
* A campaign row → Campaign results.
* Scan to redeem → Redeem scanner.
* Account → Billing & receipts.

**Way in.** Tap from P#628 `sponsor-submitted` (Preview Partner home), P#634 `sponsor-paid` (Back to Partner home), P#636 `sponsor-redeem` (Apply discount).

**Controls and where they go.**
* [Plus] Create deal → P#631 `sponsor-create`
* [ScanLine] Redeem → P#636 `sponsor-redeem`
* Jollof Thursday · 15% off Live · ends Fri Live [ChevronRigh… → P#635 `sponsor-results`
* Weekend Combo ₦1,500 Starts Sat Scheduled [ChevronRight] → P#635 `sponsor-results`
* Exam week lunch Waiting for review In review [ChevronRight] → P#628 `sponsor-submitted`
* [Receipt] Billing & receipts [ChevronRight] → P#633 `sponsor-pay`
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus
* **REQUIRED (not drawn)** control containing “Billing” → P#630 `business-billing`

---
### P#630 · A#582 · `business-billing` · Business · billing, receipts and problems
**FLAG** · switch `partner_portal` (dark at launch)

**Purpose.** Billing and receipts, payment failed, deal refused or changes asked, paused campaigns and ‘code already used’. The ‘Billing & receipts’ row now opens this instead of ‘Pay for a deal’.

**Design notes (interactions).**
* View receipt → receipt page.
* Payment failed → Try again or change card.
* Paused → Resume.

**Way in.** Tap from P#635 `sponsor-results` (Pause).

**Controls and where they go.**
* [Receipt] Receipt · Jollof Thursday ₦40,000 · 2 Mar [Chevro… → P#634 `sponsor-paid`
* Try again → toast "Opening payment…"
* Resume → toast "Campaign resumed"
* Create a deal → P#631 `sponsor-create`
* Back / close → previous screen (1 control)

**Scenarios (STATE-MATRIX, checked in round 2).** CHECKED against the frame (round 2) -> **STATE-MATRIX**. Drawn: Billing list: receipt, Payment failed (Try again), Campaign paused (Resume), Create a deal. Not drawn: Receipt page, 'deal refused / changes asked', 'code already used'. Build: One route with row kinds (receipt, failed, paused, refused, changes, code-used). Receipt row -> receipt page. (1) billing · (2) receipts · (3) problems

---
### P#631 · A#273 · `sponsor-create` · Deal builder
**NEW** · switch `partner_portal` (dark at launch) · nothing in the app yet

**Purpose.** Four plain fields and an audience picker. The live preview at the bottom is exactly how the sponsored card will look in For You.

**Design notes (interactions).**
* Audience: Whole campus, Department, Hostel, Level.
* Budget slider shows estimated students reached.
* Preview → Preview & pay.

**Way in.** Tap from P#629 `sponsor-home` ([Plus] Create deal), P#630 `business-billing` (Create a deal), P#635 `sponsor-results` (Duplicate).

**Controls and where they go.**
* Preview → P#632 `sponsor-preview`
* Back / close → previous screen (1 control)

---
### P#632 · A#274 · `sponsor-preview` · Deal preview
**NEW** · switch `partner_portal` (dark at launch) · nothing in the app yet

**Purpose.** What students will see, plus the moderation notes (no misleading claims, price shown clearly).

**Design notes (interactions).**
* Continue → Pay.
* Edit → Deal builder.

**Way in.** Tap from P#631 `sponsor-create` (Preview).

**Controls and where they go.**
* [Ellipsis] → P#625 `sponsor-why`
* 15% off · students → P#626 `deal-detail`
* Get deal → P#626 `deal-detail`
* Continue · ₦6,000 → P#633 `sponsor-pay`
* Back / close → previous screen (2 controls)

---
### P#633 · A#275 · `sponsor-pay` · Pay for a deal
**FLAG** · switch `partner_portal` (dark at launch)

**Purpose.** Simple summary with a bank-transfer or card choice. GSU Connect never touches the student’s money; partners pay GSU Connect only to be shown.

**Design notes (interactions).**
* Pay → processing → In review.
* Failed payment shows a red banner with Try again.

**Way in.** Tap from P#629 `sponsor-home` ([Receipt] Billing & rec…), P#632 `sponsor-preview` (Continue · ₦6,000).

**Controls and where they go.**
* Pay ₦6,000 → P#634 `sponsor-paid`
* Back / close → previous screen (1 control)
* 5 local control(s) (chips, toggles, segments): state change only

---
### P#634 · A#276 · `sponsor-paid` · Deal sent for review
**NEW** · switch `partner_portal` (dark at launch) · nothing in the app yet · state: Success

**Purpose.** Payment received; deal now waiting for a quick moderation check. Refunded in full if rejected.

**Way in.** Tap from P#630 `business-billing` ([Receipt] Receipt · Jol…), P#633 `sponsor-pay` (Pay ₦6,000).

**Controls and where they go.**
* Back to Partner home → P#629 `sponsor-home`
* View receipt → P#635 `sponsor-results`

---
### P#635 · A#277 · `sponsor-results` · Campaign results
**NEW** · switch `partner_portal` (dark at launch) · nothing in the app yet

**Purpose.** A clean chart and four numbers. No student identities, only counts.

**Design notes (interactions).**
* Duplicate → Deal builder.
* Pause → confirm sheet.

**Way in.** Tap from P#629 `sponsor-home` (Jollof Thursday · 15% o…), P#629 `sponsor-home` (Weekend Combo ₦1,500 St…), P#634 `sponsor-paid` (View receipt).

**Controls and where they go.**
* Duplicate → P#631 `sponsor-create`
* Pause → P#630 `business-billing`
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus

---
### P#636 · A#278 · `sponsor-redeem` · Redeem a deal (partner scans)
**NEW** · switch `partner_portal` (dark at launch) · nothing in the app yet · always dark

**Purpose.** The partner points their phone at the student’s deal QR. Success shows a green tick and the discount to apply.

**Design notes (interactions).**
* Scan success → Redeemed.
* Already used → red state with the time it was used.

**Way in.** Tap from P#629 `sponsor-home` ([ScanLine] Redeem).

**Controls and where they go.**
* Apply discount → P#629 `sponsor-home`
