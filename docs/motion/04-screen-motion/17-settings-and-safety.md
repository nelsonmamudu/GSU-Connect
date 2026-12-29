# Chapter 17 · Settings & Safety
**Tier:** Quiet. Allowed: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.

**Signature:** Settings are native and quiet: toggles slide, rows press, destructive confirms use the Modal. No particles, no springs beyond Tap.

## Chapter rules
- Toggle: knob moves with Tap spring, track colour 140ms.
- Destructive confirm = Modal (scale 0.94 → 1, scrim 0.4).
- Delete account: still tier, fades only.

## Screens (39)

### Settings  (`settings-home`)
Chapter 17 · Settings & Safety · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Each row opens its own page.
- Sign out → confirmation alert (signout-alert, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)

**Motion on this screen:** Bottom sheet (detents + drag) (`sheet`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Account  (`settings-account`)
Chapter 17 · Settings & Safety · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Account · devices, sign out everywhere and recovery email  (`settings-devices`)
Chapter 17 · Settings & Safety · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Remove device → confirm → that device is signed out.  →  **Modal / alert** (`modal`)
- Sign out everywhere → confirm, keeps this one.  →  **Modal / alert** (`modal`)
- Recovery email → code to new address.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Modal / alert (`modal`), Press, toggle & chip (`press`)

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Two-step sign-in · set up and sign in with it  (`twostep-setup`)
Chapter 17 · Settings & Safety · kind: route · motion tier: Quiet

**Enter:** `flow-step` — x: 24% → 0 + opacity 0 → 1 · 280 ms EASE.standard · progress bar width tweens 320 ms
**Exit:** `step-back` — mirror (x: −24%)

**Interactions → motion**
- Scan or enter key → authenticator.  →  **Press, toggle & chip** (`press`)
- Type first code → turns on.  →  **Press, toggle & chip** (`press`)
- Spare codes → copy or save.  →  **Press, toggle & chip** (`press`)
- Lost phone → use a spare code.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Data saver · auto-play, upload quality, download and storage  (`data-saver-choices`)
Chapter 17 · Settings & Safety · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Row → radio sheet.  →  **Bottom sheet (detents + drag)** (`sheet`)
- Clear cache → frees space, keeps downloads.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Bottom sheet (detents + drag) (`sheet`), Press, toggle & chip (`press`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Download my data · being prepared and ready  (`download-data-states`)
Chapter 17 · Settings & Safety · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Notify me → push + email.  →  **Press, toggle & chip** (`press`)
- Download → ZIP (JSON + media).  →  **Press, toggle & chip** (`press`)
- Expired → ‘Ask again’.  →  **Error shake & offline banner** (`shake`)

**Motion on this screen:** Press, toggle & chip (`press`), Error shake & offline banner (`shake`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Privacy & anonymity  (`settings-privacy`)
Chapter 17 · Settings & Safety · kind: route · motion tier: Still (safety)

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Still (safety): opacity only, 180 ms. No movement, no bounce, no shake, no confetti.. Longest animation 180 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### App Lock (Face ID / fingerprint)  (`settings-applock`)
Chapter 17 · Settings & Safety · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Toggle → system Face ID prompt to confirm.
- Require: Immediately · 1 min · 5 min · 15 min · 1 hour.
- ‘Also ask before’ lists the sensitive actions.
- Hide in app switcher blurs the preview.
- On Android this row says ‘Fingerprint’ and uses the fingerprint prompt.

**Motion on this screen:** —

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Anonymous posts in my feed  (`settings-anon-feed`)
Chapter 17 · Settings & Safety · kind: sheet · motion tier: Quiet

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Choose Show / Fewer / None. Saved instantly.  →  **Press, toggle & chip** (`press`)
- Reached from Settings → Privacy and from ⋯ on any anonymous card.

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Notification settings  (`settings-notifs`)
Chapter 17 · Settings & Safety · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Messages: always instant. No daily limit exists for chats.
- Smart bundling: very busy groups send one summary (‘23 new in CSC 301’) instead of 23 pushes.
- Per-chat settings → Chat notifications (settings-notifs-chats, push).  →  **Push navigation & back** (`push`)
- Quiet hours → pick times, days and allowed people.  →  **Press, toggle & chip** (`press`)
- Digest limit slider affects only the ‘Nudges’ group.

**Motion on this screen:** Push navigation & back (`push`), Press, toggle & chip (`press`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Chat notifications  (`settings-notifs-chats`)
Chapter 17 · Settings & Safety · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Tap a chat → choose All / Mentions only / Muted.  →  **Press, toggle & chip** (`press`)
- Search finds a chat quickly.
- Muted chats show a bell-slash in the inbox.

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Quiet hours  (`settings-quiet`)
Chapter 17 · Settings & Safety · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Start/End open a time wheel.
- Days: tap to include/exclude.
- Allow: Close friends · Calls · Check-in alerts · Emergency broadcasts (always).

**Motion on this screen:** —

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Appearance  (`settings-appearance`)
Chapter 17 · Settings & Safety · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Appearance · sound, high contrast and ‘solid glass’  (`settings-visual`)
Chapter 17 · Settings & Safety · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Less see-through → bars, sheets and the tab bar turn solid.  →  **Press, toggle & chip** (`press`)
- High contrast → stronger text and borders.  →  **Press, toggle & chip** (`press`)
- Sounds → send, receive and reaction sounds.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Data saver  (`settings-data`)
Chapter 17 · Settings & Safety · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Blocked accounts  (`settings-blocked`)
Chapter 17 · Settings & Safety · kind: route · motion tier: Still (safety)

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Still (safety): opacity only, 180 ms. No movement, no bounce, no shake, no confetti.. Longest animation 180 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Muted accounts  (`settings-muted`)
Chapter 17 · Settings & Safety · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Unmute → toast.  →  **Toast & banner** (`toast`)
- Empty → ‘Nobody muted’.  →  **Empty-state icon loop** (`empty`)

**Motion on this screen:** Toast & banner (`toast`), Empty-state icon loop (`empty`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Download my data  (`settings-download-data`)
Chapter 17 · Settings & Safety · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Request → ‘We’re preparing it’ (up to 24 h).  →  **Press, toggle & chip** (`press`)
- Ready → Download link valid 7 days, asks for Face ID/password.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Safety center  (`settings-safety`)
Chapter 17 · Settings & Safety · kind: route · motion tier: Still (safety)

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Still (safety): opacity only, 180 ms. No movement, no bounce, no shake, no confetti.. Longest animation 180 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### How moderation works · reports, strikes and licences  (`moderation-how`)
Chapter 17 · Settings & Safety · kind: route · motion tier: Still (safety)

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- My reports → list.  →  **Press, toggle & chip** (`press`)
- My strikes → strikes page.  →  **Press, toggle & chip** (`press`)
- Licences → open-source list.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Still (safety): opacity only, 180 ms. No movement, no bounce, no shake, no confetti.. Longest animation 180 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### My reports · list, one report and its result  (`my-reports`)
Chapter 17 · Settings & Safety · kind: route · motion tier: Still (safety)

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Row → result page.  →  **Press, toggle & chip** (`press`)
- Reports are never visible to the person reported.

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Still (safety): opacity only, 180 ms. No movement, no bounce, no shake, no confetti.. Longest animation 180 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### My strikes · how many and when they end  (`my-strikes`)
Chapter 17 · Settings & Safety · kind: route · motion tier: Still (safety)

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Strike → the removed post and appeal.  →  **Press, toggle & chip** (`press`)
- Learn more → Community guidelines (legal-guidelines, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Press, toggle & chip (`press`), Push navigation & back (`push`)

**Tier rule:** Still (safety): opacity only, 180 ms. No movement, no bounce, no shake, no confetti.. Longest animation 180 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Appeal · write it, sent and the answer  (`appeal-write`)
Chapter 17 · Settings & Safety · kind: route · motion tier: Still (safety)

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Send appeal → ‘We’ll answer in 2 days’.  →  **Press, toggle & chip** (`press`)
- Answer: Upheld · Overturned · More info needed.

**Motion on this screen:** Press, toggle & chip (`press`)

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Still (safety): opacity only, 180 ms. No movement, no bounce, no shake, no confetti.. Longest animation 180 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Verification request · add proof, sent and refused  (`verify-request`)
Chapter 17 · Settings & Safety · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Submit → ‘Sent’.  →  **Upload progress → check** (`upload`)
- Refused → reason + try again in 14 days.  →  **Error shake & offline banner** (`shake`)

**Motion on this screen:** Upload progress → check (`upload`), Error shake & offline banner (`shake`)

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Account · correct my name, level or department  (`account-correct`)
Chapter 17 · Settings & Safety · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Level / department → pick and save.  →  **Press, toggle & chip** (`press`)
- Name → request with proof (reviewed).  →  **Press, toggle & chip** (`press`)
- Changes appear in the audit log.

**Motion on this screen:** Press, toggle & chip (`press`)

**States:** Error → Shake once + inline message (Still tier: no shake)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Settings · password mistakes, nobody blocked, under-18 locks, App Lock failures  (`settings-mistakes`)
Chapter 17 · Settings & Safety · kind: reference · motion tier: Still (safety)

**Enter:** `in-place` — no navigation. A component variant: change with 200 ms cross-fade or layout spring
**Exit:** `in-place` — none

**Interactions → motion**
- Locked rows show a padlock + ‘Under 18’.
- Face ID failed 3× → phone passcode.
- No biometrics → ‘Use phone passcode’.

**Motion on this screen:** —

**States:** Error → Shake once + inline message (Still tier: no shake)

**Tier rule:** Still (safety): opacity only, 180 ms. No movement, no bounce, no shake, no confetti.. Longest animation 180 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Get help now  (`get-help`)
Chapter 17 · Settings & Safety · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Call → opens phone dialler with the counselling line.  →  **Press, toggle & chip** (`press`)
- Chat with a counsellor → opens the counselling office chat.  →  **Press, toggle & chip** (`press`)
- Emergency → campus security.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Help & feedback  (`settings-help`)
Chapter 17 · Settings & Safety · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Help · answer, search, contact and bug report  (`help-rest`)
Chapter 17 · Settings & Safety · kind: route · motion tier: Still (safety)

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Contact support → form.  →  **Press, toggle & chip** (`press`)
- Report a bug → includes app version and device (editable).  →  **Press, toggle & chip** (`press`)
- Sent → ticket number and expected reply time.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`)

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Still (safety): opacity only, 180 ms. No movement, no bounce, no shake, no confetti.. Longest animation 180 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### About & independence  (`settings-about`)
Chapter 17 · Settings & Safety · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Terms, Privacy & Guidelines  (`terms-page`)
Chapter 17 · Settings & Safety · kind: route · motion tier: Still (safety)

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Contents → jumps to a section.  →  **Press, toggle & chip** (`press`)
- Share → link to web version.  →  **Press, toggle & chip** (`press`)
- New Terms → shown once as a ‘Please accept’ screen.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Still (safety): opacity only, 180 ms. No movement, no bounce, no shake, no confetti.. Longest animation 180 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Sign out · alert  (`signout-alert`)
Chapter 17 · Settings & Safety · kind: sheet · motion tier: Quiet

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Delete account  (`delete-account`)
Chapter 17 · Settings & Safety · kind: route · motion tier: Still (safety)

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Still (safety): opacity only, 180 ms. No movement, no bounce, no shake, no confetti.. Longest animation 180 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Delete account · password, last question and the 30 days  (`delete-account-rest`)
Chapter 17 · Settings & Safety · kind: route · motion tier: Still (safety)

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Delete my account → date set.  →  **Press, toggle & chip** (`press`)
- Change my mind → Sign in cancels deletion.  →  **Press, toggle & chip** (`press`)
- Matches the Terms: removed after 30 days.

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Still (safety): opacity only, 180 ms. No movement, no bounce, no shake, no confetti.. Longest animation 180 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Delete account · scheduled, change my mind  (`delete-scheduled`)
Chapter 17 · Settings & Safety · kind: route · motion tier: Still (safety)

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Keep my account → cancels.  →  **Press, toggle & chip** (`press`)
- Sign out → account stays in countdown.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Still (safety): opacity only, 180 ms. No movement, no bounce, no shake, no confetti.. Longest animation 180 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Language  (`settings-sheet-lang`)
Chapter 17 · Settings & Safety · kind: sheet · motion tier: Quiet

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Change password  (`settings-password`)
Chapter 17 · Settings & Safety · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Request verification  (`settings-verify`)
Chapter 17 · Settings & Safety · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
No interaction notes yet. Do not invent motion for this screen; ask for a pattern first.

**Motion on this screen:** —

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Notifications for one chat  (`chat-notifs-one`)
Chapter 17 · Settings & Safety · kind: route · motion tier: Quiet

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Choose → saves instantly.  →  **Press, toggle & chip** (`press`)
- Custom tone → Sounds picker.  →  **Bottom sheet (detents + drag)** (`sheet`)
- Mentions can still break through mute (switch).

**Motion on this screen:** Press, toggle & chip (`press`), Bottom sheet (detents + drag) (`sheet`)

**Tier rule:** Quiet: fades and short slides 140–220 ms, tap spring only, charts draw once. Longest animation 320 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.
