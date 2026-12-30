# Chapter 14 · Marketplace, Ride Share & Events

Listings, selling, ride share to destinations outside GSU (split the fare) with trip chat, events and QR tickets.

*Benchmarks:* Facebook Marketplace · Uber · Eventbrite · Apple Wallet tickets

54 screens. FLAG 38, NEW 16.


---
### P#396 · A#162 · `market-home` · Marketplace
**FLAG** · switch `marketplace` (dark at launch)

**Purpose.** Buy and sell on campus: phones, books, fashion, food. Verified-student sellers and meet-up spots on campus for safety.

**Design notes (interactions).**
* Card → Listing detail.
* + Sell → Create listing.
* Category chips filter.

**Way in.** Tap from P#220 `explore-home` ([ShoppingBag] Market), P#399 `market-nothing` (Notify me when one is l…), P#414 `market-cant-18` (Okay), P#415 `market-cant-unverified` (Not now).

**Controls and where they go.**
* [Heart] → P#404 `market-saved`
* [Store] → P#409 `market-mine`
* [Plus] → P#405 `market-sell`
* [Search] Search the market → P#397 `market-search`
* [Smartphone] Phones → P#398 `market-category`
* ₦185,000 iPhone XR 64GB Hostel A · 1 h → P#401 `market-listing`
* ₦6,500 Engineering Maths Faculty · 2 h → P#401 `market-listing`
* ₦12,000 Ankara set Main gate · 3 h → P#401 `market-listing`
* ₦4,000 Desk lamp Hostel B · 4 h → P#401 `market-listing`
* 4 local control(s) (chips, toggles, segments): state change only
* Tab bar: Home · Explore · Create · Chats · Campus
* **REQUIRED (not drawn)** “All” → local state change
* **REQUIRED (not drawn)** “Phones” → local state change
* **REQUIRED (not drawn)** “Books” → local state change
* **REQUIRED (not drawn)** “Fashion” → local state change
* **REQUIRED (not drawn)** “Food” → local state change
* **REQUIRED (not drawn)** control containing “₦” → P#401 `market-listing`

---
### P#397 · A#612 · `market-search` · Market · search (typing and results)
**FLAG** · switch `marketplace` (dark at launch) · state: Keyboard

**Purpose.** Typing shows suggestions from titles and categories, then results as a grid. The keyboard stays up until the user scrolls.

**Design notes (interactions).**
* Suggestion → Results.
* Result → Listing detail.
* Filters → price, condition, hostel / gate.
* Clear (x) → empties the field.

**Way in.** Tap from P#396 `market-home` ([Search] Search the mar…).

**Controls and where they go.**
* ₦185,000 iPhone XR 64GB Hostel A · 1 h → P#401 `market-listing`
* ₦260,000 iPhone 11 128GB Library · 2 h → P#401 `market-listing`
* ₦12,000 Ankara set Main gate · 3 h → P#401 `market-listing`
* ₦4,000 Desk lamp Hostel B · 4 h → P#401 `market-listing`
* Back / close → previous screen (2 controls)
* 4 local control(s) (chips, toggles, segments): state change only

---
### P#398 · A#613 · `market-category` · Market · one category
**FLAG** · switch `marketplace` (dark at launch)

**Purpose.** A category page (here Phones) with sort and filters. Categories: Phones, Books, Fashion, Food, Furniture, Services, Other.

**Design notes (interactions).**
* Sort → Newest · Price low · Price high · Near me.
* Filters → same sheet as search.
* Item → Listing detail.
* Back → Market.

**Way in.** Tap from P#396 `market-home` ([Smartphone] Phones), P#399 `market-nothing` (Clear filters).

**Controls and where they go.**
* [ArrowUpDown] → toast "Sorted by newest"
* ₦185,000 iPhone XR 64GB Hostel A · 1 h → P#401 `market-listing`
* ₦92,000 Tecno Camon 19 Hostel C · 2 h → P#401 `market-listing`
* ₦120,000 Samsung A32 Main gate · 3 h → P#401 `market-listing`
* ₦78,000 Infinix Hot 12 Faculty · 4 h → P#401 `market-listing`
* Back / close → previous screen (1 control)
* 5 local control(s) (chips, toggles, segments): state change only
* Tab bar: Home · Explore · Create · Chats · Campus

---
### P#399 · A#614 · `market-nothing` · Market · nothing found
**FLAG** · switch `marketplace` (dark at launch) · state: Empty

**Purpose.** No results. We suggest fewer filters, show the closest matches and let the student ask for what they want.

**Design notes (interactions).**
* Clear filters → Results.
* Post a request → Create listing (as a ‘Wanted’ item).
* Notify me → alert when a match appears.

**Way in.** **STATE** — Search or filter with no result. BEHIND SWITCH marketplace.

**Controls and where they go.**
* Notify me when one is listed → P#396 `market-home`
* Clear filters → P#398 `market-category`
* Back / close → previous screen (2 controls)

---
### P#400 · A#615 · `market-loading` · Market · loading
**FLAG** · switch `marketplace` (dark at launch) · state: Loading

**Purpose.** Skeleton cards keep the grid’s shape while results load. After 8 seconds of waiting, a ‘Taking longer than usual’ line appears with Try again.

**Design notes (interactions).**
* Pull down → reload.
* No spinner; shimmer only.
* Offline → Offline banner and last results.

**Way in.** **STATE** — Skeleton. BEHIND SWITCH marketplace.

**Controls and where they go.**
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus

---
### P#401 · A#163 · `market-listing` · Listing detail
**NEW** · switch `marketplace` (dark at launch) · nothing in the app yet

**Purpose.** Photo carousel, price, condition, verified seller card and Message seller. Safe-meetup tip built in.

**Way in.** Tap from P#089 `post-cards` ([ShoppingBag] iPhone XR…), P#089 `post-cards` (View), P#396 `market-home` (₦185,000 iPhone XR 64GB…), P#396 `market-home` (₦6,500 Engineering Math…), P#396 `market-home` (₦12,000 Ankara set Main…), P#396 `market-home` (₦4,000 Desk lamp Hostel…) +15 more.

**Controls and where they go.**
* [Heart] → toast "Saved to your collection"
* [Ellipsis] → P#403 `market-report-item`
* Sani Garba Economics · 24 sales [ChevronRight] → P#402 `seller-page`
* [MessageCircle] Message seller → P#286 `chat-thread`
* Back / close → previous screen (1 control)

---
### P#402 · A#624 · `seller-page` · Seller page
**FLAG** · switch `marketplace` (dark at launch)

**Purpose.** What the seller card on a listing opens: the seller’s verified badge, rating, items for sale and a Message button. Reporting a seller is in the three dots.

**Design notes (interactions).**
* Message → Chat.
* Item → Listing detail.
* Three dots → Block, Report.
* Rating shows only after 3 sales.

**Way in.** Tap from P#401 `market-listing` (Sani Garba Economics · …).

**Controls and where they go.**
* [Ellipsis] → P#456 `person-menu`
* [MessageCircle] Message → P#286 `chat-thread`
* Profile → P#462 `profile-other`
* ₦185,000 iPhone XR 64GB Hostel A · 1 h → P#401 `market-listing`
* ₦4,000 Desk lamp Hostel B · 2 h → P#401 `market-listing`
* Back / close → previous screen (1 control)

---
### P#403 · A#625 · `market-report-item` · Report an item
**FLAG** · switch `marketplace` (dark at launch) · state: Sheet

**Purpose.** A short list of reasons specific to the Market. Reports are reviewed by moderators; the seller is not told who reported.

**Design notes (interactions).**
* Reason → Details → Sent.
* Scam or fake → also hides the seller’s listings while reviewed.
* Block seller → Confirm.

**Way in.** Tap from P#401 `market-listing` ([Ellipsis]).

**Controls and where they go.**
* [ShieldExclamationPoint] Scam or fake item [ChevronRight] → P#112 `report-details`
* [Ban] Not allowed (weapons, drugs, exam papers) [ChevronRig… → P#112 `report-details`
* [BadgeDollarSign] Wrong price or misleading [ChevronRight] → P#112 `report-details`
* [Copy] Duplicate listing [ChevronRight] → P#112 `report-details`
* [CircleQuestionMark] Something else [ChevronRight] → P#112 `report-details`
* Back / close → previous screen (1 control)

---
### P#404 · A#626 · `market-saved` · Saved items
**FLAG** · switch `marketplace` (dark at launch)

**Purpose.** Everything the student saved from the Market, newest first. A sold item stays for 7 days with a ‘Sold’ tag, then disappears.

**Design notes (interactions).**
* Item → Listing detail.
* Heart → unsave.
* Price drop shows a green tag and sends a push.

**Way in.** Tap from P#396 `market-home` ([Heart]).

**Controls and where they go.**
* [Heart] ↓ ₦5,000 ₦185,000 iPhone XR 64GB Hostel A → P#401 `market-listing`
* [Heart] Sold ₦12,000 Ankara set Main gate → P#401 `market-listing`
* [Heart] ₦6,500 Engineering Maths Faculty → P#401 `market-listing`
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus

---
### P#405 · A#164 · `market-sell` · Create listing
**FLAG** · switch `marketplace` (dark at launch)

**Purpose.** Photos first, then title, price, category and meetup spot. Boost option for visibility.

**Way in.** Tap from P#396 `market-home` ([Plus]), P#409 `market-mine` ([Plus]).

**Controls and where they go.**
* Publish → P#406 `market-waiting`
* Back / close → previous screen (1 control)
* **REQUIRED (not drawn)** “Add” → toast "Choose a photo…"

---
### P#406 · A#616 · `market-waiting` · After Publish · waiting for review
**FLAG** · switch `marketplace` (dark at launch) · state: Waiting

**Purpose.** Every first listing and every listing with a price above ₦100,000 is checked within 15 minutes. The seller sees where it is in the queue.

**Design notes (interactions).**
* See my items → My items.
* Edit while waiting → Edit item (review restarts).
* Cancel review → removes the listing.

**Way in.** Tap from P#405 `market-sell` (Publish).

**Controls and where they go.**
* See my items → P#409 `market-mine`
* Skip ahead (preview of approval) → P#407 `market-live`

---
### P#407 · A#617 · `market-live` · After Publish · your listing is live
**FLAG** · switch `marketplace` (dark at launch) · state: Live

**Purpose.** Approved. The seller can share it, boost it or go to My items. A push says ‘Your iPhone XR is live’.

**Design notes (interactions).**
* Share → Share sheet.
* Boost → Boost options.
* Done → My items.

**Way in.** Tap from P#406 `market-waiting` (Skip ahead (preview of …).

**Controls and where they go.**
* iPhone XR 64GB ₦185,000 Live [ChevronRight] → P#401 `market-listing`
* [Share] Share listing → P#079 `share-sheet`
* [Rocket] Boost it → P#413 `market-boost`
* Done → P#409 `market-mine`

---
### P#408 · A#618 · `market-refused` · After Publish · listing refused
**FLAG** · switch `marketplace` (dark at launch) · state: Refused

**Purpose.** A refused listing says exactly why and how to fix it. Repeated refusals add a strike (see Strikes).

**Design notes (interactions).**
* Fix and resend → Edit item.
* I disagree → Appeal (Settings › Safety).
* Delete → removes the draft.

**Way in.** **TRIGGER** — Publish refused by the filter. BEHIND SWITCH marketplace.

**Controls and where they go.**
* Photo of a stranger’s phone ₦185,000 Refused [ChevronRight] → P#410 `market-edit`
* Fix and send again → P#410 `market-edit`
* I disagree → P#520 `appeal-write`
* Back / close → previous screen (1 control)

---
### P#409 · A#619 · `market-mine` · My items · list
**FLAG** · switch `marketplace` (dark at launch)

**Purpose.** Everything the student sells in tabs: Live, Waiting, Sold and Drafts. Each row opens Edit; the row shows views and saves.

**Design notes (interactions).**
* Row → Edit item.
* + → Create listing.
* Sold tab → history with the sale price.
* Empty tab → ‘Nothing here yet’.

**Way in.** Tap from P#396 `market-home` ([Store]), P#406 `market-waiting` (See my items), P#407 `market-live` (Done), P#411 `market-sold-sheet` (Confirm sale), P#412 `market-remove-confirm` (Remove).

**Controls and where they go.**
* [Plus] → P#405 `market-sell`
* iPhone XR 64GB ₦185,000 Live · 48 views · 6 saves [ChevronR… → P#410 `market-edit`
* Ankara set ₦12,000 Live · 21 views [ChevronRight] → P#410 `market-edit`
* Desk lamp ₦4,000 Under review [ChevronRight] → P#410 `market-edit`
* Back / close → previous screen (1 control)
* 4 local control(s) (chips, toggles, segments): state change only
* Tab bar: Home · Explore · Create · Chats · Campus

---
### P#410 · A#620 · `market-edit` · My items · edit one item
**FLAG** · switch `marketplace` (dark at launch)

**Purpose.** The same form as Create listing, with item actions underneath. Changing the price or photos of a live item re-opens review for 15 minutes.

**Design notes (interactions).**
* Save → My items.
* Mark as sold → Sold sheet.
* Boost → Boost options.
* Remove listing → Confirm.

**Way in.** Tap from P#408 `market-refused` (Photo of a stranger’s p…), P#408 `market-refused` (Fix and send again), P#409 `market-mine` (iPhone XR 64GB ₦185,000…), P#409 `market-mine` (Ankara set ₦12,000 Live…), P#409 `market-mine` (Desk lamp ₦4,000 Under …), P#412 `market-remove-confirm` (Keep).

**Controls and where they go.**
* Save → toast "Changes saved"
* [BadgeCheck] Mark as sold [ChevronRight] → P#411 `market-sold-sheet`
* [Rocket] Boost [ChevronRight] → P#413 `market-boost`
* [Trash] Remove listing → P#412 `market-remove-confirm`
* Back / close → previous screen (1 control)

---
### P#411 · A#621 · `market-sold-sheet` · My items · mark as sold
**FLAG** · switch `marketplace` (dark at launch) · state: Sheet

**Purpose.** Closes the listing and asks who bought it (optional) so both people can rate each other.

**Design notes (interactions).**
* Pick a buyer → they get a rating request.
* Sold outside GSU Connect → no rating.
* Confirm → moves to Sold.

**Way in.** Tap from P#410 `market-edit` ([BadgeCheck] Mark as so…).

**Controls and where they go.**
* Sani Garba Messaged you today [CircleCheck] → toast "Sani Garba selected"
* Zainab Aliyu Messaged you today → toast "Zainab Aliyu selected"
* Sold outside the app → toast "Marked as sold"
* Confirm sale → P#409 `market-mine`
* Back / close → previous screen (1 control)

---
### P#412 · A#622 · `market-remove-confirm` · My items · remove listing
**FLAG** · switch `marketplace` (dark at launch) · state: Confirm

**Purpose.** Removing is permanent for the listing; saves and messages stay in chats.

**Design notes (interactions).**
* Remove → My items.
* Keep → Edit item.

**Way in.** Tap from P#410 `market-edit` ([Trash] Remove listing).

**Controls and where they go.**
* Keep → P#410 `market-edit`
* Remove → P#409 `market-mine`

---
### P#413 · A#623 · `market-boost` · My items · boost a listing
**FLAG** · switch `marketplace` (dark at launch)

**Purpose.** Boost pins a listing to the top of its category. Priced in naira, paid by card or transfer; it never hides other sellers’ items.

**Design notes (interactions).**
* Choose 1, 3 or 7 days → Pay → Boost running.
* No refund once the boost has started.
* Boost shows a ‘Boosted’ tag.

**Way in.** Tap from P#407 `market-live` ([Rocket] Boost it), P#410 `market-edit` ([Rocket] Boost [Chevron…).

**Controls and where they go.**
* iPhone XR 64GB ₦185,000 Live [ChevronRight] → P#401 `market-listing`
* 1 day About 2× more views ₦300 → toast "1 day boost selected"
* 3 days About 4× more views ₦700 → toast "3 days boost selected"
* 7 days About 6× more views ₦1,200 → toast "7 days boost selected"
* Pay ₦700 → P#438 `ticket-pay`
* Back / close → previous screen (1 control)

---
### P#414 · A#627 · `market-cant-18` · Not allowed to sell · under 18
**FLAG** · switch `marketplace` (dark at launch) · state: Blocked

**Purpose.** Under-18 accounts can browse and save but cannot sell. The screen is kind, says why, and says when it changes.

**Design notes (interactions).**
* Okay → Market.
* Learn about safer defaults → explainer.
* Turning 18 unlocks selling automatically.

**Way in.** **TRIGGER** — Under-18 account taps Sell. BEHIND SWITCH marketplace.

**Controls and where they go.**
* Okay → P#396 `market-home`
* Why this rule? → P#531 `legal-guidelines`

---
### P#415 · A#628 · `market-cant-unverified` · Not allowed to sell · not Verified yet
**FLAG** · switch `marketplace` (dark at launch) · state: Blocked

**Purpose.** Selling needs a Verified profile (student ID approved). Students who are waiting see where their approval stands.

**Design notes (interactions).**
* Get Verified → Verification request.
* Not now → Market.
* Approval pending → shows the queue position.

**Way in.** **TRIGGER** — Member who is not yet Verified taps Sell. BEHIND SWITCH marketplace.

**Controls and where they go.**
* Get Verified → P#521 `verify-request`
* Not now → P#396 `market-home`

---
### P#416 · A#165 · `rides-home` · Ride share · Find a trip
**FLAG** · switch `rides` (dark at launch)

**Purpose.** For trips that leave GSU — Gombe Town, the motor park, the airport, home for the weekend. Find people going the same way and split the fare. There are no rides inside the campus.

**Design notes (interactions).**
* Destination chips filter trips.
* Trip card → Trip details.
* Offer a trip → Offer form.
* Tabs: Find · My trips · Requests.
* Always starts at a GSU gate; the app never arranges rides within campus.

**Way in.** Tap from P#220 `explore-home` ([Car] Ride share), P#426 `rides-requested` (Back to trips), P#431 `rides-leave` (Leave trip), P#432 `rides-rate` (Done).

**Controls and where they go.**
* [Plus] → P#422 `rides-offer`
* [Search] Where to? → P#417 `rides-where`
* Chidi O. Taxi · 2 of 4 seats ₦800 per person GSU Main Gate … → P#425 `rides-request`
* Sani G. Keke · 1 of 3 seats ₦600 per person GSU Main Gate B… → P#425 `rides-request`
* Hauwa Y. Car · 3 of 4 seats ₦2,500 per person GSU Main Gate… → P#425 `rides-request`
* [BellPlus] Notify me when someone goes to Kano → P#433 `rides-empty`
* 8 local control(s) (chips, toggles, segments): state change only
* Tab bar: Home · Explore · Create · Chats · Campus
* **REQUIRED (not drawn)** “Anywhere” → local state change
* **REQUIRED (not drawn)** “Gombe” → local state change
* **REQUIRED (not drawn)** “Motor park” → local state change
* **REQUIRED (not drawn)** “Airport” → local state change
* **REQUIRED (not drawn)** “Other city” → local state change

---
### P#417 · A#629 · `rides-where` · Ride share · type from and to
**FLAG** · switch `rides` (dark at launch) · state: Keyboard

**Purpose.** Two fields. ‘From’ is always a GSU gate (pre-filled); ‘To’ is typed and suggests places outside the campus. Nothing is arranged within GSU.

**Design notes (interactions).**
* To field → suggestions: Gombe Town, Motor park, Airport, Other city.
* Swap is disabled: trips always start at a gate.
* Find trips → Results or Nobody near.

**Way in.** Tap from P#416 `rides-home` ([Search] Where to?).

**Controls and where they go.**
* Gombe Town 12 km · 5 trips this week → P#425 `rides-request`
* Gombe Motor Park 10 km · 3 trips → P#425 `rides-request`
* Gombe Airport 18 km · 1 trip → P#425 `rides-request`
* Try “Kano” (no trips yet) → P#418 `rides-nobody`
* Back / close → previous screen (2 controls)

---
### P#418 · A#630 · `rides-nobody` · Ride share · nobody going that way yet
**FLAG** · switch `rides` (dark at launch) · state: Empty

**Purpose.** No trip matches. The student can post their own trip so others can join, or get told when someone posts one.

**Design notes (interactions).**
* Post my trip → Offer a trip.
* Notify me → alert when a trip appears.
* Change time → back to search.

**Way in.** Tap from P#417 `rides-where` (Try “Kano” (no trips ye…).

**Controls and where they go.**
* Post my trip → P#422 `rides-offer`
* Notify me instead → toast "We’ll tell you when a trip appears"
* Back / close → previous screen (1 control)

---
### P#419 · A#631 · `rides-accepted` · Ride share · request accepted
**FLAG** · switch `rides` (dark at launch) · state: Accepted

**Purpose.** The organiser accepted. A trip chat opens with everyone going, the meeting gate and time are pinned, and the fare split is shown.

**Design notes (interactions).**
* Open trip chat → Trip chat.
* Meeting gate → Campus map.
* Leave trip → Confirm.
* A push sent: ‘Chidi accepted you’.

**Way in.** **TRIGGER** — Driver accepts: push + this state of rides-tracking. BEHIND SWITCH rides.

**Controls and where they go.**
* GSU Main Gate · see on map → P#374 `campus-map`
* [MessageCircle] Open trip chat → P#428 `rides-chat`
* Leave trip → P#431 `rides-leave`

---
### P#420 · A#632 · `rides-arrived` · Ride share · arrived
**FLAG** · switch `rides` (dark at launch) · state: Arrived

**Purpose.** Shown on the trip’s end time or when the organiser taps ‘We’ve arrived’. It leads straight to paying your share and rating.

**Design notes (interactions).**
* Pay my share → Pay.
* Share ends automatically; live location stops.
* Report a problem → Report reasons.

**Way in.** **TRIGGER** — Driver at the gate: state of rides-tracking. BEHIND SWITCH rides.

**Controls and where they go.**
* Pay my share · ₦800 → P#421 `rides-pay`
* Report a problem → P#080 `report-reasons`

---
### P#421 · A#633 · `rides-pay` · Ride share · pay my share
**FLAG** · switch `rides` (dark at launch)

**Purpose.** GSU Connect does not take the fare. Each person pays the organiser directly by bank transfer or cash, then marks it paid; the organiser confirms.

**Design notes (interactions).**
* Bank transfer → shows account to copy.
* Cash → marks as ‘Paying cash’.
* I’ve paid → Rate your trip.
* Organiser confirms later; a dispute opens a report.

**Way in.** Tap from P#420 `rides-arrived` (Pay my share · ₦800).

**Controls and where they go.**
* [Landmark] Bank transfer Chidi O. · Opay 810 555 0142 [Circ… → toast "Bank transfer selected"
* [Banknote] Cash Hand it over on arrival → toast "Cash selected"
* I’ve paid → P#432 `rides-rate`
* Copy account number → toast "Account number copied"
* Back / close → previous screen (1 control)

---
### P#422 · A#166 · `rides-offer` · Ride share · Offer a trip
**NEW** · switch `rides` (dark at launch) · nothing in the app yet

**Purpose.** The organiser’s side. Someone already going out of town (own car, or booking a taxi) posts it so others can join and share the cost. The same form works for ‘I need a group to share a taxi’.

**Design notes (interactions).**
* From is fixed to a GSU gate (Main Gate / Back Gate / Hostel Gate).
* Cost: Split equally (default) or Fixed price per seat.
* Publish → Trip live; requests arrive in Requests.

**Way in.** Tap from P#416 `rides-home` ([Plus]), P#418 `rides-nobody` (Post my trip), P#433 `rides-empty` (Offer a trip).

**Controls and where they go.**
* Publish trip → P#423 `rides-published`
* Back / close → previous screen (1 control)

---
### P#423 · A#167 · `rides-published` · Trip published
**NEW** · switch `rides` (dark at launch) · nothing in the app yet · state: Success

**Purpose.** Confirms the trip is visible to students. Requests will notify the organiser.

**Way in.** Tap from P#422 `rides-offer` (Publish trip).

**Controls and where they go.**
* View join requests → P#424 `rides-inbox`
* Share to my class group → P#079 `share-sheet`

---
### P#424 · A#168 · `rides-inbox` · Ride share · Join requests
**FLAG** · switch `rides` (dark at launch)

**Purpose.** The organiser’s inbox: each request shows trust signals (verified, trips taken, rating) and one-tap Accept or Decline.

**Design notes (interactions).**
* Accept → traveller joins the trip chat.
* Decline → optional reason.
* Profile peek → Profile.

**Way in.** Tap from P#423 `rides-published` (View join requests), P#488 `notif-rows-more` ([Car] Sani wants to joi…).

**Controls and where they go.**
* Decline → toast "Request declined"
* Accept → P#428 `rides-chat`
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus
* **REQUIRED (not drawn)** control containing “Accept” → P#427 `rides-tracking`

---
### P#425 · A#169 · `rides-request` · Trip details
**NEW** · switch `rides` (dark at launch) · nothing in the app yet

**Purpose.** Everything needed to decide: route, meeting gate and time, who is going, how the fare is split and the safety rules. Joining sends a request to the organiser.

**Design notes (interactions).**
* Request to join → Request sent.
* Split fare ⓘ → Fare split sheet.
* Organiser profile → Profile.
* Report → Report reasons.
* Meeting point → Campus map.

**Way in.** Tap from P#416 `rides-home` (Chidi O. Taxi · 2 of 4 …), P#416 `rides-home` (Sani G. Keke · 1 of 3 s…), P#416 `rides-home` (Hauwa Y. Car · 3 of 4 s…), P#417 `rides-where` (Gombe Town 12 km · 5 tr…), P#417 `rides-where` (Gombe Motor Park 10 km …), P#417 `rides-where` (Gombe Airport 18 km · 1…).

**Controls and where they go.**
* [Flag] → P#080 `report-reasons`
* [ChevronRight] → P#462 `profile-other`
* [MapPin] Meet at GSU Main Gate Beside the security post [Ch… → P#374 `campus-map`
* (avatar / icon) → P#429 `rides-split`
* Request to join → P#426 `rides-requested`
* Back / close → previous screen (1 control)
* 3 local control(s) (chips, toggles, segments): state change only

---
### P#426 · A#170 · `rides-requested` · Request sent
**NEW** · switch `rides` (dark at launch) · nothing in the app yet · state: Waiting

**Purpose.** The traveller waits for the organiser. Usually answered in minutes; auto-expires 2 hours before departure.

**Way in.** Tap from P#425 `rides-request` (Request to join).

**Controls and where they go.**
* Back to trips → P#416 `rides-home`
* Cancel request → P#431 `rides-leave`

---
### P#427 · A#171 · `rides-tracking` · Trip · confirmed
**FLAG** · switch `rides` (dark at launch)

**Purpose.** Once accepted: the trip chat, meeting gate and a ‘share my trip’ button for safety. On the day it turns into live meeting-point help.

**Design notes (interactions).**
* Open trip chat → Trip group chat.
* Share trip → Share with a trusted contact.
* I’m at the gate → tells the group.
* Leave trip → Leave confirmation.

**Way in.** Tap from P#428 `rides-chat` ([Info]), P#428 `rides-chat` ([Pin] Sat 9:00 AM · Mai…), P#431 `rides-leave` (Stay).

**Controls and where they go.**
* [MessagesSquare] Trip chat Chidi: Please be at the gate by … → P#428 `rides-chat`
* [ShieldCheck] Share trip with a trusted contact [ChevronRig… → P#430 `rides-safety`
* [Split] Split the fare [ChevronRight] → P#429 `rides-split`
* [Star] Rate this trip After you arrive [ChevronRight] → P#432 `rides-rate`
* [MapPin] I’m at the gate → toast "Others can see you’re at the gate"
* Leave trip → P#431 `rides-leave`
* Back / close → previous screen (1 control)
* Tab bar: Home · Explore · Create · Chats · Campus
* **REQUIRED (not drawn)** “I'm at the gate” → toast "Others can see you’re at the gate"
* **REQUIRED (not drawn)** control containing “Leave trip” → P#431 `rides-leave`

---
### P#428 · A#172 · `rides-chat` · Trip chat
**FLAG** · switch `rides` (dark at launch)

**Purpose.** A small group chat created per trip. Pinned message holds time, gate and fare. Closes 24 hours after the trip.

**Design notes (interactions).**
* Pinned banner → Trip details.
* Location pin button shares a live location for 30 min.
* Everyone can mute or leave.

**Way in.** Tap from P#419 `rides-accepted` ([MessageCircle] Open tr…), P#424 `rides-inbox` (Accept), P#427 `rides-tracking` ([MessagesSquare] Trip c…).

**Controls and where they go.**
* [Info] → P#427 `rides-tracking`
* [Pin] Sat 9:00 AM · Main Gate · ₦800 each → P#427 `rides-tracking`
* Hi all, I’ll book the taxi at 8:45. 8:12 → P#322 `chat-reply`
* Perfect. I’ll be at the gate by 8:50. 8:14 [CheckCheck] → P#288 `chat-menu`
* Please carry exact change for the split 🙏 8:20 → P#322 `chat-reply`
* [MapPin] → P#430 `rides-safety`
* Back / close → previous screen (1 control)
* 1 local control(s) (chips, toggles, segments): state change only

---
### P#429 · A#173 · `rides-split` · Split the fare
**FLAG** · switch `rides` (dark at launch) · state: Sheet

**Purpose.** A tiny calculator so nobody argues. It never moves money; each traveller pays the driver and ticks ‘paid’.

**Design notes (interactions).**
* Total cost is editable by the organiser.
* Each person marks themselves paid; the organiser can tick for others.
* Copy summary → clipboard for the chat.

**Way in.** Tap from P#425 `rides-request`, P#427 `rides-tracking` ([Split] Split the fare …).

**Controls and where they go.**
* Mark myself as paid → toast "Marked as paid"
* Back / close → previous screen (2 controls)

---
### P#430 · A#174 · `rides-safety` · Trip safety
**FLAG** · switch `rides` (dark at launch) · state: Sheet

**Purpose.** Send your trip details to someone you trust before you leave, and get one-tap help if something feels wrong.

**Design notes (interactions).**
* Share trip → system share sheet with a tracking link valid until the trip ends.
* Emergency → call campus security or the police.
* Report a problem → Report reasons.

**Way in.** Tap from P#427 `rides-tracking` ([ShieldCheck] Share tri…), P#428 `rides-chat` ([MapPin]).

**Controls and where they go.**
* [Share] Share trip with a trusted contact → P#079 `share-sheet`
* [MapPinned] Share live location (30 min) → toast "Sharing live location for 30 min"
* [Phone] Call campus security → toast "Calling campus security…"
* Report a problem → P#080 `report-reasons`
* Back / close → previous screen (2 controls)
* **REQUIRED (not drawn)** control containing “Report” → P#080 `report-reasons`

---
### P#431 · A#175 · `rides-leave` · Leave this trip?
**NEW** · switch `rides` (dark at launch) · nothing in the app yet · state: Alert

**Purpose.** Confirmation with a late-cancel note so organisers are not left stranded.

**Design notes (interactions).**
* Leave → trip removed, organiser notified.
* Within 3 h of departure the organiser sees ‘late cancel’.

**Way in.** Tap from P#419 `rides-accepted` (Leave trip), P#426 `rides-requested` (Cancel request), P#427 `rides-tracking` (Leave trip).

**Controls and where they go.**
* Stay → P#427 `rides-tracking`
* Leave trip → P#416 `rides-home`
* Back / close → previous screen (1 control)

---
### P#432 · A#176 · `rides-rate` · How was the trip?
**FLAG** · switch `rides` (dark at launch)

**Purpose.** Short, kind feedback after a trip. Only the organiser and co-travellers see it; it builds the trust numbers on profiles.

**Design notes (interactions).**
* Thumbs up/down per person.
* Report a problem → Report reasons.
* Done → Ride share.

**Way in.** Tap from P#421 `rides-pay` (I’ve paid), P#427 `rides-tracking` ([Star] Rate this trip A…).

**Controls and where they go.**
* Done → P#416 `rides-home`
* Report a problem → P#080 `report-reasons`
* Back / close → previous screen (1 control)
* 6 local control(s) (chips, toggles, segments): state change only
* **REQUIRED (not drawn)** control containing “Done” → P#069 `home-foryou`

---
### P#433 · A#177 · `rides-empty` · Ride share · no trips yet
**FLAG** · switch `rides` (dark at launch) · state: Empty

**Purpose.** When nobody is going where you want. Offers a trip alert and a quick offer button.

**Design notes (interactions).**
* Notify me → Alert saved toast.
* Offer a trip → Offer form.

**Way in.** Tap from P#416 `rides-home` ([BellPlus] Notify me wh…).

**Controls and where they go.**
* Offer a trip → P#422 `rides-offer`
* [BellPlus] Notify me → toast "We’ll tell you when a trip appears"
* Tab bar: Home · Explore · Create · Chats · Campus

---
### P#434 · A#178 · `events-home` · Events
**NEW** · nothing in the app yet

**Purpose.** Parties, concerts, talks and faculty events. Free or ticketed with fee-transparent checkout.

**Way in.** Tap from P#107 `today-states` (Events), P#220 `explore-home` ([Ticket] Events), P#230 `explore-states` ([CalendarDays] Events).

**Controls and where they go.**
* [Ticket] → P#441 `tickets-mine`
* ₦1,500 Faculty Week Night Sat · 7 PM · Faculty hall → P#435 `event-detail`
* Free Tech Talk: AI in Nigeria Mon · 2 PM · LT4 → P#435 `event-detail`
* 4 local control(s) (chips, toggles, segments): state change only
* Tab bar: Home · Explore · Create · Chats · Campus
* **REQUIRED (not drawn)** “This week” → local state change
* **REQUIRED (not drawn)** “Parties” → local state change
* **REQUIRED (not drawn)** “Academic” → local state change
* **REQUIRED (not drawn)** “Sports” → local state change
* **REQUIRED (not drawn)** control containing “Faculty Week” → P#435 `event-detail`
* **REQUIRED (not drawn)** control containing “₦” → P#435 `event-detail`

---
### P#435 · A#179 · `event-detail` · Event detail & ticket
**NEW** · nothing in the app yet

**Purpose.** Going / interested counts with friends, map and a Get ticket button.

**Way in.** Tap from P#089 `post-cards` ([CalendarDays] Faculty …), P#089 `post-cards` (Going), P#180 `event-create-2` (Publish), P#301 `chat-contact-event` (Faculty Week Night Sat …), P#434 `events-home` (₦1,500 Faculty Week Nig…), P#434 `events-home` (Free Tech Talk: AI in N…) +3 more.

**Controls and where they go.**
* [Share] → P#079 `share-sheet`
* [Check] I’m going → P#436 `event-going`
* Get ticket · ₦1,500 → P#437 `event-ticket`
* Back / close → previous screen (1 control)
* **REQUIRED (not drawn)** control containing “Get ticket” → P#438 `ticket-pay`

---
### P#436 · A#180 · `event-going` · Event · I’m going
**NEW** · nothing in the app yet · state: Joined

**Purpose.** Free events don’t need a ticket. ‘I’m going’ adds it to your calendar, shows friends going and opens the event group chat.

**Design notes (interactions).**
* Going / Interested / Can’t go.
* Group chat → Event group chat.
* Add to calendar → system sheet.

**Way in.** Tap from P#435 `event-detail` ([Check] I’m going).

**Controls and where they go.**
* [MessagesSquare] Open event chat [ChevronRight] → P#325 `chat-group`
* [CalendarPlus] Add to calendar [ChevronRight] → toast "Added to your calendar"
* Back / close → previous screen (1 control)
* 3 local control(s) (chips, toggles, segments): state change only

---
### P#437 · A#181 · `event-ticket` · Ticket (QR)
**NEW** · nothing in the app yet

**Purpose.** Wallet-style ticket with QR for entry. Brightness boosts automatically.

**Way in.** Tap from P#435 `event-detail` (Get ticket · ₦1,500), P#438 `ticket-pay` (Pay ₦1,575), P#441 `tickets-mine`.

**Controls and where they go.**
* Back / close → previous screen (1 control)

---
### P#438 · A#634 · `ticket-pay` · Pay for a ticket
**FLAG** · switch `paid_tickets` (dark at launch) · state: Sheet

**Purpose.** Checkout with a visible fee line. Paid by card or bank transfer through the school’s payment partner; free events skip this screen.

**Design notes (interactions).**
* Pay → Ticket.
* Card declined → Payment failed.
* Quantity − / + (max 4).
* Promo code field opens a keyboard.

**Way in.** Tap from P#413 `market-boost` (Pay ₦700), P#439 `ticket-pay-failed` (Try again), P#439 `ticket-pay-failed` (Use bank transfer).

**Controls and where they go.**
* [Minus] → toast "1 ticket"
* [Plus] → toast "2 tickets"
* [CreditCard] Card ····4242 Visa [CircleCheck] → toast "Card ····4242 selected"
* [Landmark] Bank transfer Pay from your bank app → toast "Bank transfer selected"
* Pay ₦1,575 → P#437 `event-ticket`
* See refund rules → P#440 `ticket-refund`
* Back / close → previous screen (2 controls)

---
### P#439 · A#635 · `ticket-pay-failed` · Pay for a ticket · payment failed
**FLAG** · switch `paid_tickets` (dark at launch) · state: Error

**Purpose.** Says what happened, that the ticket is held for 10 minutes, and gives two ways forward.

**Design notes (interactions).**
* Try again → Checkout.
* Pay by bank transfer → Checkout.
* Cancel → Event.

**Way in.** **STATE** — Payment failed. BEHIND SWITCH paid_tickets.

**Controls and where they go.**
* Try again → P#438 `ticket-pay`
* Use bank transfer → P#438 `ticket-pay`
* Cancel → P#435 `event-detail`

---
### P#440 · A#636 · `ticket-refund` · Pay for a ticket · refund
**FLAG** · switch `paid_tickets` (dark at launch)

**Purpose.** Refund request and status. Full refund up to 48 hours before the event; always full if the organiser cancels.

**Design notes (interactions).**
* Request refund → Sent, 3 to 5 working days.
* Status steps: Requested → Approved → Paid back.
* Not eligible shows the date the window closed.

**Way in.** Tap from P#438 `ticket-pay` (See refund rules), P#443 `event-cancelled` (See my refund).

**Controls and where they go.**
* Back to my tickets → P#441 `tickets-mine`
* Back / close → previous screen (1 control)

---
### P#441 · A#637 · `tickets-mine` · My tickets · list
**FLAG** · switch `paid_tickets` (dark at launch)

**Purpose.** Going tickets first, then past ones. A Hosting tab lists events the student organises.

**Design notes (interactions).**
* Ticket → Ticket (QR).
* Past tab → used and cancelled tickets.
* Hosting → Event owner page.
* Add to Wallet is on the ticket.

**Way in.** Tap from P#434 `events-home` ([Ticket]), P#440 `ticket-refund` (Back to my tickets), P#448 `event-cancel-confirm` (Cancel event).

**Controls and where they go.**
* [Plus] → P#449 `event-create`
* (avatar / icon) → P#437 `event-ticket`
* Tech Talk: AI in Nigeria Mon · 2 PM · 86 going [ChevronRigh… → P#444 `event-owner`
* Back / close → previous screen (1 control)
* 3 local control(s) (chips, toggles, segments): state change only
* Tab bar: Home · Explore · Create · Chats · Campus

---
### P#442 · A#638 · `ticket-used` · My tickets · a used ticket
**FLAG** · switch `paid_tickets` (dark at launch) · state: Used

**Purpose.** After the door scan the ticket greys out, the QR is replaced by a tick and the scan time. It stays under Past.

**Design notes (interactions).**
* Back → Past tickets.
* Rate this event → short thumbs rating.

**Way in.** **STATE** — A used ticket row. BEHIND SWITCH paid_tickets.

**Controls and where they go.**
* Rate this event → toast "Thanks for rating"
* Back / close → previous screen (1 control)

---
### P#443 · A#639 · `event-cancelled` · My tickets · event cancelled
**FLAG** · switch `paid_tickets` (dark at launch) · state: Cancelled

**Purpose.** When an organiser cancels, every ticket holder gets this screen and a push. Refunds are automatic and full.

**Design notes (interactions).**
* See refund → Refund.
* Remove from list → hides it.
* The reason comes from the organiser.

**Way in.** **STATE** — Cancelled event row with refund line. BEHIND SWITCH paid_tickets.

**Controls and where they go.**
* See my refund → P#440 `ticket-refund`
* Remove from list → toast "Removed from your list"
* Back / close → previous screen (1 control)

---
### P#444 · A#640 · `event-owner` · Event owner · overview
**NEW** · nothing in the app yet

**Purpose.** The organiser’s page for one event: going and checked-in counts, quick actions, and the money taken for ticketed events.

**Design notes (interactions).**
* Guest list → Guest list.
* Scan tickets → Scanner.
* Edit → Edit event.
* Cancel event → Confirm.
* Share → Share sheet.

**Way in.** Tap from P#441 `tickets-mine` (Tech Talk: AI in Nigeri…), P#447 `event-edit` (Save), P#448 `event-cancel-confirm` (Keep event).

**Controls and where they go.**
* [Share] → P#079 `share-sheet`
* [ScanLine] Scan tickets at the door [ChevronRight] → P#446 `event-scan`
* [Users] Guest list 86 [ChevronRight] → P#445 `event-guests`
* [Pencil] Edit event [ChevronRight] → P#447 `event-edit`
* [CalendarX] Cancel event → P#448 `event-cancel-confirm`
* Back / close → previous screen (1 control)

---
### P#445 · A#641 · `event-guests` · Event owner · guest list
**NEW** · nothing in the app yet

**Purpose.** Everyone going, searchable, with check-in status. The organiser can message all guests or remove one (refund is automatic).

**Design notes (interactions).**
* Search → filter by name.
* Filter chips: All · Checked in · Not yet.
* Guest → profile.
* Message all → notice to every guest.

**Way in.** Tap from P#444 `event-owner` ([Users] Guest list 86 […).

**Controls and where they go.**
* [Send] → toast "Message sent to all guests"
* Back / close → previous screen (1 control)
* 3 local control(s) (chips, toggles, segments): state change only

---
### P#446 · A#642 · `event-scan` · Event owner · scan tickets at the door
**NEW** · nothing in the app yet · always dark

**Purpose.** Camera opens straight to a scan frame. A valid ticket shows a green tick and the guest’s name for 2 seconds; used or fake tickets show red with a sound.

**Design notes (interactions).**
* Valid → tick and name.
* Already used → red with the time it was used.
* Enter code by hand → keyboard for the 12-character code.
* Torch → lights the camera.

**Way in.** Tap from P#444 `event-owner` ([ScanLine] Scan tickets…).

**Controls and where they go.**
* [Keyboard] Enter code → toast "Type the code"
* [Zap] → toast "Torch on"

**Exit.** No Back and no forward door in the drawing. Exit: dismiss/close returns to the screen that opened it (or the route the app was on before a trigger fired). Splash exits by timer.

---
### P#447 · A#643 · `event-edit` · Event owner · edit event
**NEW** · nothing in the app yet · state: Keyboard

**Purpose.** Same form as Create an event. Changing date, place or price notifies every guest; changing price never affects tickets already paid.

**Design notes (interactions).**
* Save → Event owner page, guests notified.
* Date / place / price show a ‘Guests will be told’ note.

**Way in.** Tap from P#444 `event-owner` ([Pencil] Edit event [Ch…).

**Controls and where they go.**
* Save → P#444 `event-owner`
* Back / close → previous screen (1 control)

---
### P#448 · A#644 · `event-cancel-confirm` · Event owner · cancel the event
**NEW** · nothing in the app yet · state: Confirm

**Purpose.** A destructive action with the consequence spelled out: guests are told and any ticket money is refunded automatically.

**Design notes (interactions).**
* Cancel event → all guests notified, tickets refunded.
* Keep event → Event owner page.

**Way in.** Tap from P#444 `event-owner` ([CalendarX] Cancel event).

**Controls and where they go.**
* Keep event → P#444 `event-owner`
* Cancel event → P#441 `tickets-mine`

---
### P#449 · A#182 · `event-create` · Create an event
**NEW** · nothing in the app yet

**Purpose.** For societies, departments and students. Free events use ‘I’m going’; paid tickets come later.

**Design notes (interactions).**
* Cover photo, name, place, time.
* Visibility: Campus / Department / Invite-only.
* Publish → Event detail with share link.

**Way in.** Tap from P#194 `create-menu` ([CalendarPlus] Create a…), P#441 `tickets-mine` ([Plus]).

**Controls and where they go.**
* Publish event → P#435 `event-detail`
* Back / close → previous screen (1 control)
