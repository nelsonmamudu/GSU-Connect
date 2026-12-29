# Chapter 19 · Admin & Management Console
**Tier:** Quiet. Allowed: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.

**Signature:** Dense tools, minimal motion: row swipe, toast confirms, 140ms fades, charts draw once. Power users must never wait on an animation.

## Chapter rules
- Tables: row swipe actions (approve / flag).
- Counts and charts draw once, 500ms.
- Approvals: row collapses (height → 0, 200ms) after the Stamp mini (check draw 180ms).

## Screens (56)

### Admin · dashboard  (`admin-dashboard`)
Chapter 19 · Admin & Management Console · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Number tiles → the list behind them.  →  **Press, toggle & chip** (`press`)
- Every tile opens its tool; role decides which tiles exist.
- Red badges = needs a human today.
- Web console (desktop) shows the same tiles as a sidebar.

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Admin · Users  (`admin-users`)
Chapter 19 · Admin & Management Console · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Search bar and filters (Role · Status · Department).
- Row → User record (admin-user-detail, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Push navigation & back (`push`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Admin · User record  (`admin-user-detail`)
Chapter 19 · Admin & Management Console · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Change role → Roles picker.  →  **Bottom sheet (detents + drag)** (`sheet`)
- Reset password → email link.  →  **Press, toggle & chip** (`press`)
- Suspend → confirm with reason + duration.  →  **Modal / alert** (`modal`)
- End account → destructive confirm + 2-step.  →  **Modal / alert** (`modal`)

**Motion on this screen:** Bottom sheet (detents + drag) (`sheet`), Press, toggle & chip (`press`), Modal / alert (`modal`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Admin · suspend, end account and change level  (`admin-user-actions`)
Chapter 19 · Admin & Management Console · kind: route · motion tier: Still (safety)

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Suspend → reason + confirm.  →  **Modal / alert** (`modal`)
- End account → reason + typed confirmation.  →  **Modal / alert** (`modal`)
- Reset password → toast ‘Reset sent’.  →  **Toast & banner** (`toast`)

**Motion on this screen:** Modal / alert (`modal`), Toast & banner (`toast`)

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Still (safety): opacity only, 180 ms. No movement, no bounce, no shake, no confetti.. Longest animation 180 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Admin · give extra access for a time and take it back  (`admin-grant-access`)
Chapter 19 · Admin & Management Console · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Give access → role + end date.  →  **Press, toggle & chip** (`press`)
- Take back → immediately.  →  **Press, toggle & chip** (`press`)
- Expires automatically.

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Faculty, department and school admins · what a smaller admin sees  (`admin-scoped`)
Chapter 19 · Admin & Management Console · kind: reference · motion tier: Quiet

**Enter:** `in-place` — no navigation. A component variant: change with 200 ms cross-fade or layout spring
**Exit:** `in-place` — none

**Interactions → motion**
- Scope chip → shows the limit.  →  **Press, toggle & chip** (`press`)
- Cannot open Flags, Security or Billing.

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Admin · open, add, edit or close a department or course  (`admin-dept-open`)
Chapter 19 · Admin & Management Console · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Add course → form.  →  **Press, toggle & chip** (`press`)
- Close department → confirm.  →  **Modal / alert** (`modal`)
- Changes are logged.

**Motion on this screen:** Press, toggle & chip (`press`), Modal / alert (`modal`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Admin · Roles & access  (`admin-roles`)
Chapter 19 · Admin & Management Console · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Tap a role → who has it, edit permissions.  →  **Press, toggle & chip** (`press`)
- ‘Give access for a time’ → pick person, role and end date.  →  **Press, toggle & chip** (`press`)
- Every change is audited.

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Admin · approvals queue  (`admin-approvals`)
Chapter 19 · Admin & Management Console · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Admin · sign-up list tools  (`admin-signups`)
Chapter 19 · Admin & Management Console · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Search → name, matric, email.  →  **Press, toggle & chip** (`press`)
- Sort → Newest · Oldest · Waiting longest.  →  **Press, toggle & chip** (`press`)
- Filter → sheet.  →  **Bottom sheet (detents + drag)** (`sheet`)
- Remind → Reminder email sheet (admin-signup-remind, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)
- Class invite link → copy a link for a class rep to share.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`), Bottom sheet (detents + drag) (`sheet`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Admin · sign-up filters  (`admin-signup-filter`)
Chapter 19 · Admin & Management Console · kind: sheet · motion tier: Quiet

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Apply → List (admin-signups, push).  →  **Push navigation & back** (`push`)
- Reset clears everything.

**Motion on this screen:** Push navigation & back (`push`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Admin · reminder email  (`admin-signup-remind`)
Chapter 19 · Admin & Management Console · kind: sheet · motion tier: Quiet

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Send → ‘Reminder queued for 34 people’.  →  **Toast & banner** (`toast`)
- Audience chooses the step people are stuck on.
- Opt-out link is always in the email.

**Motion on this screen:** Toast & banner (`toast`)

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Admin · review account  (`admin-approval-detail`)
Chapter 19 · Admin & Management Console · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Admin · refuse a sign-up or ask for more  (`admin-reject-reasons`)
Chapter 19 · Admin & Management Console · kind: sheet · motion tier: Quiet

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Pick a ready reason or write one.  →  **Press, toggle & chip** (`press`)
- Send → the person gets Not approved (su-rejected, push) or More info asked (su-moreinfo).  →  **Push navigation & back** (`push`)
- Reasons are saved as templates.

**Motion on this screen:** Press, toggle & chip (`press`), Push navigation & back (`push`)

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Admin · open the proof, with signup list tools  (`admin-proof-open`)
Chapter 19 · Admin & Management Console · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Pinch to zoom.
- Match checklist → required before Approve.  →  **Press, toggle & chip** (`press`)
- Reminder email → to waiting people.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Admin · open one report, with hidden text and history  (`admin-report-open`)
Chapter 19 · Admin & Management Console · kind: route · motion tier: Still (safety)

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Tap to reveal → logged.  →  **Press, toggle & chip** (`press`)
- History → previous reports.  →  **Press, toggle & chip** (`press`)
- Anonymous author → request path only from here.

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Still (safety): opacity only, 180 ms. No movement, no bounce, no shake, no confetti.. Longest animation 180 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Admin · anonymous author check, second person’s side  (`admin-anon-second`)
Chapter 19 · Admin & Management Console · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Approve → the first person sees the result.  →  **Press, toggle & chip** (`press`)
- Refuse → request closed with a note.  →  **Press, toggle & chip** (`press`)
- Every step logged.

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Admin · open an appeal and verification request  (`admin-appeal-open`)
Chapter 19 · Admin & Management Console · kind: route · motion tier: Still (safety)

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Overturn → removes the strike.  →  **Press, toggle & chip** (`press`)
- Uphold → closes with a note.  →  **Push navigation & back** (`push`)
- Verification → Approve or Refuse with reason.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`), Push navigation & back (`push`)

**Tier rule:** Still (safety): opacity only, 180 ms. No movement, no bounce, no shake, no confetti.. Longest animation 180 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Admin · open a file or notice, approve or refuse  (`admin-file-review`)
Chapter 19 · Admin & Management Console · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Approve → published.  →  **Press, toggle & chip** (`press`)
- Refuse → reason sent to the uploader.  →  **Press, toggle & chip** (`press`)
- Removed files show their reason to the owner.

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Admin · feature flags  (`admin-flags`)
Chapter 19 · Admin & Management Console · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Admin · switch a feature, confirm and reason  (`admin-flag-confirm`)
Chapter 19 · Admin & Management Console · kind: sheet · motion tier: Quiet

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Switch → reason sheet.  →  **Bottom sheet (detents + drag)** (`sheet`)
- Confirm → flag changes, banner for people in the feature.  →  **Toast & banner** (`toast`)
- Log → audit.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Bottom sheet (detents + drag) (`sheet`), Toast & banner (`toast`), Press, toggle & chip (`press`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Admin · Partners & ads  (`admin-partners`)
Chapter 19 · Admin & Management Console · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Row → Review a deal (admin-ad-review, push).  →  **Push navigation & back** (`push`)
- Partners tab: business verification (CAC, shop photo).
- Billing tab: payments and refunds.

**Motion on this screen:** Push navigation & back (`push`)

**States:** Empty → icon loop (stops after 20 s); Success → Stamp (check draws 280 ms)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Admin · Review a deal  (`admin-ad-review`)
Chapter 19 · Admin & Management Console · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Approve → goes live at the scheduled time.  →  **Press, toggle & chip** (`press`)
- Reject → choose a reason; partner is refunded automatically.  →  **Press, toggle & chip** (`press`)
- Ask for changes → message to partner.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Admin · Study Library review  (`admin-library`)
Chapter 19 · Admin & Management Console · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Open → preview file.  →  **Press, toggle & chip** (`press`)
- Approve · Reject (copyright / wrong course / exam leak) · Mark lecturer-checked.

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Admin · Content studio  (`admin-content`)
Chapter 19 · Admin & Management Console · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Tabs: Clash · Daily Drop · Spotlight.  →  **Tab pill morph + bottom bar** (`tabs`)
- + → composer with preview.  →  **Press, toggle & chip** (`press`)
- Anything without content for tomorrow is flagged red at 6 PM.

**Motion on this screen:** Tab pill morph + bottom bar (`tabs`), Press, toggle & chip (`press`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Admin · write a Clash question, a Drop or a Spotlight  (`studio-compose`)
Chapter 19 · Admin & Management Console · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Type picker → Clash · Drop · Spotlight.  →  **Press, toggle & chip** (`press`)
- Schedule → date and time.  →  **Press, toggle & chip** (`press`)
- Preview → exactly what students see.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Admin · partners tab, billing tab and the reasons for ‘Reject’ and ‘Ask for changes’  (`admin-partner-tabs`)
Chapter 19 · Admin & Management Console · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Reject → reason chips + note.  →  **Press, toggle & chip** (`press`)
- Ask for changes → note to the partner.  →  **Press, toggle & chip** (`press`)
- Billing → invoices.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`)

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Admin and management on a computer  (`admin-web`)
Chapter 19 · Admin & Management Console · kind: reference · motion tier: Quiet

**Enter:** `in-place` — no navigation. A component variant: change with 200 ms cross-fade or layout spring
**Exit:** `in-place` — none

**Interactions → motion**
- Sidebar = Admin tool list.
- Table rows open the detail panel.
- Keyboard shortcuts: / search, J K move, A approve.

**Motion on this screen:** —

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Admin · open one support message, answer, assign and close  (`support-open`)
Chapter 19 · Admin & Management Console · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Saved replies → insert.  →  **Press, toggle & chip** (`press`)
- Assign → teammate.  →  **Press, toggle & chip** (`press`)
- Close → asks for a tag.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`)

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Admin · Anonymous author request  (`admin-anon-reveal`)
Chapter 19 · Admin & Management Console · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Request → reason is mandatory (threat, self-harm, legal order).  →  **Press, toggle & chip** (`press`)
- Second approver gets a push; reveal only after both approve.
- The reveal is logged in the Audit log with both names.
- Students are told this rule in the Anonymous explainer.

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Admin · Appeals  (`admin-appeals`)
Chapter 19 · Admin & Management Console · kind: route · motion tier: Still (safety)

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Row → original post + the student’s message.  →  **Press, toggle & chip** (`press`)
- Uphold · Overturn · Ask for more info.

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Still (safety): opacity only, 180 ms. No movement, no bounce, no shake, no confetti.. Longest animation 180 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Admin · Departments & courses  (`admin-departments`)
Chapter 19 · Admin & Management Console · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Faculty → departments → levels → courses.  →  **Press, toggle & chip** (`press`)
- Retire hides it from new sign-ups but keeps history.

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Admin · groups  (`admin-groups`)
Chapter 19 · Admin & Management Console · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Group → Group admin page (admin-group-open, push).  →  **Push navigation & back** (`push`)
- Filter: Class · Club · Hostel · Student-made · Flagged.  →  **Press, toggle & chip** (`press`)
- Sort: Most reports · Largest · Quiet.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Push navigation & back (`push`), Press, toggle & chip (`press`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Admin · one group  (`admin-group-open`)
Chapter 19 · Admin & Management Console · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Lock group → members can read but not post.  →  **Press, toggle & chip** (`press`)
- Archive → hides the group.  →  **Press, toggle & chip** (`press`)
- Remove member → Confirm.  →  **Modal / alert** (`modal`)
- Transfer ownership → pick a member.  →  **Press, toggle & chip** (`press`)
- All actions are written to the audit log.

**Motion on this screen:** Press, toggle & chip (`press`), Modal / alert (`modal`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Admin · Invite codes  (`admin-invites`)
Chapter 19 · Admin & Management Console · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Code → who joined.  →  **Press, toggle & chip** (`press`)
- Stop code → confirm.  →  **Modal / alert** (`modal`)

**Motion on this screen:** Press, toggle & chip (`press`), Modal / alert (`modal`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Admin · Support inbox  (`admin-support`)
Chapter 19 · Admin & Management Console · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Assign → teammate.  →  **Press, toggle & chip** (`press`)
- Reply → canned answers.  →  **Press, toggle & chip** (`press`)
- Bug → attaches device and version.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Admin · App health  (`admin-health`)
Chapter 19 · Admin & Management Console · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Crash row → stack summary.  →  **Press, toggle & chip** (`press`)
- Force update below version → Update required screen (state-update, system-takeover).  →  **System takeover** (`system-takeover`)
- Maintenance mode → Maintenance screen for everyone (state-maintenance, system-takeover).  →  **System takeover** (`system-takeover`)

**Motion on this screen:** Press, toggle & chip (`press`), System takeover (`system-takeover`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Admin · Two-step sign-in  (`admin-security`)
Chapter 19 · Admin & Management Console · kind: route · motion tier: Quiet

**Enter:** `flow-step` — x: 24% → 0 + opacity 0 → 1 · 280 ms EASE.standard · progress bar width tweens 320 ms
**Exit:** `step-back` — mirror (x: −24%)

**Interactions → motion**
- Authenticator app or SMS code.
- Sessions → end one or all.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Admin · typing the second step at sign-in  (`admin-twostep-signin`)
Chapter 19 · Admin & Management Console · kind: route · motion tier: Quiet

**Enter:** `flow-step` — x: 24% → 0 + opacity 0 → 1 · 280 ms EASE.standard · progress bar width tweens 320 ms
**Exit:** `step-back` — mirror (x: −24%)

**Interactions → motion**
- Code correct → Admin dashboard (admin-dashboard, push).  →  **Push navigation & back** (`push`)
- Use a spare code → one-time code.  →  **Press, toggle & chip** (`press`)
- Lost phone → contact the owner.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Push navigation & back (`push`), Press, toggle & chip (`press`)

**States:** Error → Shake once + inline message (Still tier: no shake)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Admin · moderation queue  (`admin-moderation`)
Chapter 19 · Admin & Management Console · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Admin · comment moderation queue  (`admin-comments`)
Chapter 19 · Admin & Management Console · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Comment → Comment page with context (admin-comment-open, push).  →  **Push navigation & back** (`push`)
- Filters: Reported · Filter-flagged · Anonymous · Under appeal.  →  **Press, toggle & chip** (`press`)
- Bulk: select several → Remove or Keep.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Push navigation & back (`push`), Press, toggle & chip (`press`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Admin · one comment  (`admin-comment-open`)
Chapter 19 · Admin & Management Console · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Keep → closes the reports.  →  **Push navigation & back** (`push`)
- Hide → collapsed with ‘Hidden by moderators’.  →  **Collapsing header** (`collapse`)
- Remove → the author is told which rule.  →  **Press, toggle & chip** (`press`)
- Remove and strike → adds a strike (see Strikes).  →  **Press, toggle & chip** (`press`)
- Escalate → second moderator.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Push navigation & back (`push`), Collapsing header (`collapse`), Press, toggle & chip (`press`)

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Admin · audit log  (`admin-audit`)
Chapter 19 · Admin & Management Console · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Admin · audit record details and filter  (`admin-audit-detail`)
Chapter 19 · Admin & Management Console · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Filter → person · action · date.  →  **Press, toggle & chip** (`press`)
- Export → CSV (owners only).  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Admin · data requests (download, delete, correct)  (`admin-data-requests`)
Chapter 19 · Admin & Management Console · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Fulfil → generates the file.  →  **Press, toggle & chip** (`press`)
- Deletion → shows days left.  →  **Press, toggle & chip** (`press`)
- Due dates turn red when late.

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Admin · blocked words, names and links  (`admin-keywords`)
Chapter 19 · Admin & Management Console · kind: route · motion tier: Still (safety)

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Add word → active in minutes.  →  **Press, toggle & chip** (`press`)
- Test box → shows the filter result.  →  **Press, toggle & chip** (`press`)
- Changes logged.

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Still (safety): opacity only, 180 ms. No movement, no bounce, no shake, no confetti.. Longest animation 180 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Admin · push campaigns and in-app announcements  (`admin-campaigns`)
Chapter 19 · Admin & Management Console · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Audience → count.  →  **Press, toggle & chip** (`press`)
- Schedule or send now.
- All students → needs approval.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Admin · school settings (colours and name for the next school)  (`admin-schools`)
Chapter 19 · Admin & Management Console · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Colours → live preview.  →  **Theme circular reveal** (`theme`)
- Domain → used to validate staff email.  →  **Press, toggle & chip** (`press`)
- Duplicate school → new tenant.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Theme circular reveal (`theme`), Press, toggle & chip (`press`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Management · sentiment insights  (`mgmt-insights`)
Chapter 19 · Admin & Management Console · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Management · attendance trends  (`mgmt-attendance`)
Chapter 19 · Admin & Management Console · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Faculty / level chips → filter.  →  **Press, toggle & chip** (`press`)
- Week bars → tap for that week.  →  **Chart scrub & donut pop** (`chart`)
- Lowest classes → class (name of course only).  →  **Press, toggle & chip** (`press`)
- Export → CSV for the registry.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`), Chart scrub & donut pop (`chart`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Management · write to the official channel  (`mgmt-channel`)
Chapter 19 · Admin & Management Console · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Audience: Everyone · One faculty · One level.  →  **Press, toggle & chip** (`press`)
- Push notification switch (default off).
- Send for approval → Sent.  →  **Press, toggle & chip** (`press`)
- Preview shows the gold-ring card students see.

**Motion on this screen:** Press, toggle & chip (`press`)

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Management · official post waiting for second approval  (`mgmt-channel-sent`)
Chapter 19 · Admin & Management Console · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- View post → Official channel as students see it (official-channel, push).  →  **Push navigation & back** (`push`)
- Edit → back to the writer.  →  **Push navigation & back** (`push`)
- Withdraw → cancels it.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Push navigation & back (`push`), Press, toggle & chip (`press`)

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Management · emergency broadcast  (`mgmt-broadcast`)
Chapter 19 · Admin & Management Console · kind: route · motion tier: Still (safety)

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Still (safety): opacity only, 180 ms. No movement, no bounce, no shake, no confetti.. Longest animation 180 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Moderator home  (`mod-home`)
Chapter 19 · Admin & Management Console · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Row → report with Remove / Dismiss / Remove + strike.  →  **Press, toggle & chip** (`press`)
- What you can’t see: names behind anonymous posts.

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Lecturer · Student questions  (`lect-questions`)
Chapter 19 · Admin & Management Console · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Question → answer.  →  **Press, toggle & chip** (`press`)
- Make public → posts as an announcement (anonymised).  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Office home  (`office-home`)
Chapter 19 · Admin & Management Console · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Requests → answer or close.  →  **Press, toggle & chip** (`press`)
- New notice → who gets it.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.
