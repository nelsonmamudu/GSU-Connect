# Chapter 02 · Sign in & Sign up
**Tier:** Standard. Allowed: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.

**Signature:** Calm and precise. Steps slide sideways with a progress bar that tweens; errors shake once and stop. Success is a Stamp, never confetti.

## Chapter rules
- Code boxes: each digit drops in with Tap spring, focus ring slides to next box in 120ms.
- Wrong code: Shake (6px, 3 cycles, 320ms) + red underline fade; clear boxes after 400ms.
- Submit button becomes a spinner in place (width morph 220ms), never a separate screen.

## Screens (60)

### Just looking around · guest view  (`guest-home`)
Chapter 02 · Sign in & Sign up · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Like / Comment / Chat / Create → Sign-in gate sheet (guest-gate, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)
- Create account banner → Get started (auth-welcome, push).  →  **Push navigation & back** (`push`)
- Guests never see anonymous posts or class content.

**Motion on this screen:** Bottom sheet (detents + drag) (`sheet`), Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Just looking around · sign-in gate  (`guest-gate`)
Chapter 02 · Sign in & Sign up · kind: sheet · motion tier: Standard

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Create account → Get started (auth-welcome, push).  →  **Push navigation & back** (`push`)
- Sign in → Sign in (signin, push).  →  **Push navigation & back** (`push`)
- Not now → back to the guest feed.  →  **Bottom sheet (detents + drag)** (`sheet`)

**Motion on this screen:** Push navigation & back (`push`), Bottom sheet (detents + drag) (`sheet`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Share link · opened signed out  (`login-lookup`)
Chapter 02 · Sign in & Sign up · kind: trigger · motion tier: Standard

**Enter:** `system-takeover` — opacity 0 → 1 · 240 ms. No slide, no illustration loops
**Exit:** `fade-out` — opacity → 0 · 180 ms

**Interactions → motion**
- Sign in to see more → Sign in, then returns to the shared item (signin, push).  →  **Push navigation & back** (`push`)
- Get the app → Welcome (onb-1, flow-step).  →  **Flow step (multi-step forms)** (`flow-step`)
- Preview shows only public content.

**Motion on this screen:** Push navigation & back (`push`), Flow step (multi-step forms) (`flow-step`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Sign in  (`signin`)
Chapter 02 · Sign in & Sign up · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Tap a field → keyboard state.  →  **Press, toggle & chip** (`press`)
- Forgot password? → Recovery (forgot, push).  →  **Push navigation & back** (`push`)
- Sign in → Home (or Pending review if account not yet approved) (home-foryou, fade-through).  →  **Fade-through** (`fade-through`)
- Face ID button (only shown when App Lock is on) → system prompt.
- First sign-in → ‘Protect with Face ID?’ offer (applock-offer, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Press, toggle & chip (`press`), Push navigation & back (`push`), Fade-through (`fade-through`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Sign in · typing  (`signin-typing`)
Chapter 02 · Sign in & Sign up · kind: state · motion tier: Standard

**Enter:** `state-swap` — in place: old content opacity → 0 (120 ms), new content 0 → 1 + y 6 → 0 (200 ms). Height animates with layout, SP.smooth
**Exit:** `state-swap` — same

**Interactions → motion**
- Return key moves to next field then submits.  →  **Press, toggle & chip** (`press`)
- Show/hide password eye toggles visibility.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Sign in · wrong password  (`signin-error`)
Chapter 02 · Sign in & Sign up · kind: state · motion tier: Standard

**Enter:** `state-swap` — in place: old content opacity → 0 (120 ms), new content 0 → 1 + y 6 → 0 (200 ms). Height animates with layout, SP.smooth
**Exit:** `state-swap` — same

**Interactions → motion**
- Field shakes with a light haptic.  →  **Error shake & offline banner** (`shake`)
- After 5 attempts: temporary lock with countdown.  →  **Progress ring + count** (`progress-ring`)

**Motion on this screen:** Error shake & offline banner (`shake`), Progress ring + count (`progress-ring`)

**States:** Error → Shake once + inline message (Still tier: no shake)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### ‘Are you a person?’ check  (`human-check`)
Chapter 02 · Sign in & Sign up · kind: trigger · motion tier: Standard

**Enter:** `system-takeover` — opacity 0 → 1 · 240 ms. No slide, no illustration loops
**Exit:** `fade-out` — opacity → 0 · 180 ms

**Interactions → motion**
- Slide to complete → continues the sign-in.
- Can’t do it → Contact support (settings-help, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Signed out by the system  (`signout-system`)
Chapter 02 · Sign in & Sign up · kind: trigger · motion tier: Standard

**Enter:** `system-takeover` — opacity 0 → 1 · 240 ms. No slide, no illustration loops
**Exit:** `fade-out` — opacity → 0 · 180 ms

**Interactions → motion**
- Sign in → Sign in (signin, push).  →  **Push navigation & back** (`push`)
- Nothing typed is lost; drafts stay on the phone.

**Motion on this screen:** Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Face ID prompt  (`faceid`)
Chapter 02 · Sign in & Sign up · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Success → Home with haptic success (home-foryou, fade-through).  →  **Fade-through** (`fade-through`)
- Cancel → Sign in (signin, push-back).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Fade-through (`fade-through`), Push navigation & back (`push`)

**States:** Error → Shake once + inline message (Still tier: no shake)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Protect with Face ID (offer)  (`applock-offer`)
Chapter 02 · Sign in & Sign up · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Use Face ID → system prompt, then App Lock is on.
- Not now → Home (home-foryou, fade-through). It can be turned on later in Settings → Privacy & security (settings-privacy, push).  →  **Fade-through** (`fade-through`)
- Appears once per device; never repeats if dismissed twice.

**Motion on this screen:** Fade-through (`fade-through`), Push navigation & back (`push`)

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Face ID · what it is for  (`applock-why`)
Chapter 02 · Sign in & Sign up · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Turn on Face ID → system Face ID prompt (9).
- Not now → Home (home-foryou, fade-through). You can turn it on later in Settings.  →  **Fade-through** (`fade-through`)
- Only appears at sign-in when App Lock is on and the session has ended.

**Motion on this screen:** Fade-through (`fade-through`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### App locked  (`applock-locked`)
Chapter 02 · Sign in & Sign up · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Face ID success → straight to where you were.  →  **The Stamp (check-in success)** (`stamp`)
- Use passcode → device passcode.
- Sign out → Sign out alert (for lost phones) (signout-alert, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)

**Motion on this screen:** The Stamp (check-in success) (`stamp`), Bottom sheet (detents + drag) (`sheet`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Forgot password  (`forgot`)
Chapter 02 · Sign in & Sign up · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Send link → confirmation screen (forgot-sent, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Reset link sent  (`forgot-sent`)
Chapter 02 · Sign in & Sign up · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Open Mail → system Mail app.
- Resend enabled after 30 s.

**Motion on this screen:** —

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Set a new password  (`pw-new`)
Chapter 02 · Sign in & Sign up · kind: trigger · motion tier: Standard

**Enter:** `system-takeover` — opacity 0 → 1 · 240 ms. No slide, no illustration loops
**Exit:** `fade-out` — opacity → 0 · 180 ms

**Interactions → motion**
- Eye icon → shows both fields.  →  **Press, toggle & chip** (`press`)
- Save password → Password changed (pw-done, push).  →  **Push navigation & back** (`push`)
- Link too old → Reset link expired (pw-expired, system-takeover).  →  **System takeover** (`system-takeover`)

**Motion on this screen:** Press, toggle & chip (`press`), Push navigation & back (`push`), System takeover (`system-takeover`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Sign up 1 · Who are you?  (`su-role`)
Chapter 02 · Sign in & Sign up · kind: route · motion tier: Standard

**Enter:** `flow-step` — x: 24% → 0 + opacity 0 → 1 · 280 ms EASE.standard · progress bar width tweens 320 ms
**Exit:** `step-back` — mirror (x: −24%)

**Interactions → motion**
- Tap a card to select (haptic).  →  **Press, toggle & chip** (`press`)
- Continue → ID entry (su-id, flow-step).  →  **Flow step (multi-step forms)** (`flow-step`)

**Motion on this screen:** Press, toggle & chip (`press`), Flow step (multi-step forms) (`flow-step`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Lecturer sign-up  (`su-lecturer`)
Chapter 02 · Sign in & Sign up · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Add course → course picker.  →  **Bottom sheet (detents + drag)** (`sheet`)
- Continue → Staff email confirmation (su-staff-email, push).  →  **Push navigation & back** (`push`)
- Wrong role? → Who are you? (14) (su-role, flow-step).  →  **Flow step (multi-step forms)** (`flow-step`)

**Motion on this screen:** Bottom sheet (detents + drag) (`sheet`), Push navigation & back (`push`), Flow step (multi-step forms) (`flow-step`)

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Staff or office sign-up  (`su-staff`)
Chapter 02 · Sign in & Sign up · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Office → picker (Registry, Bursary, ICT, Security, Faculty office…).  →  **Bottom sheet (detents + drag)** (`sheet`)
- Work email must end in the school domain; a link is sent to confirm it.
- Approved by an admin with the Offices role.

**Motion on this screen:** Bottom sheet (detents + drag) (`sheet`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Applicant sign-up  (`su-applicant`)
Chapter 02 · Sign in & Sign up · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Continue → Recovery email (su-email, flow-step) → Email code → Pending review.  →  **Flow step (multi-step forms)** (`flow-step`)
- When admitted, add matric number from Account to upgrade.

**Motion on this screen:** Flow step (multi-step forms) (`flow-step`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Graduate sign-up  (`su-graduate`)
Chapter 02 · Sign in & Sign up · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Graduation year → wheel picker.  →  **Bottom sheet (detents + drag)** (`sheet`)
- Proof of graduation is optional but speeds review.
- Continue → Recovery email (su-email, flow-step).  →  **Flow step (multi-step forms)** (`flow-step`)

**Motion on this screen:** Bottom sheet (detents + drag) (`sheet`), Flow step (multi-step forms) (`flow-step`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Sign up 2 · Matric number  (`su-id`)
Chapter 02 · Sign in & Sign up · kind: route · motion tier: Standard

**Enter:** `flow-step` — x: 24% → 0 + opacity 0 → 1 · 280 ms EASE.standard · progress bar width tweens 320 ms
**Exit:** `step-back` — mirror (x: −24%)

**Interactions → motion**
- Valid format shows green check + detected department.  →  **The Stamp (check-in success)** (`stamp`)
- Duplicate ID → inline error with Sign in link.  →  **Error shake & offline banner** (`shake`)

**Motion on this screen:** The Stamp (check-in success) (`stamp`), Error shake & offline banner (`shake`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Sign-up · matric number looks wrong  (`su-id-format`)
Chapter 02 · Sign in & Sign up · kind: state · motion tier: Standard

**Enter:** `state-swap` — in place: old content opacity → 0 (120 ms), new content 0 → 1 + y 6 → 0 (200 ms). Height animates with layout, SP.smooth
**Exit:** `state-swap` — same

**Interactions → motion**
- Help link → ‘Where do I find it?’ sheet with a photo of an ID card.  →  **Bottom sheet (detents + drag)** (`sheet`)
- I don’t have one → Applicant sign-up (su-applicant, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Bottom sheet (detents + drag) (`sheet`), Push navigation & back (`push`)

**States:** Error → Shake once + inline message (Still tier: no shake)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Sign-up · this ID already has an account  (`su-id-exists`)
Chapter 02 · Sign in & Sign up · kind: state · motion tier: Standard

**Enter:** `state-swap` — in place: old content opacity → 0 (120 ms), new content 0 → 1 + y 6 → 0 (200 ms). Height animates with layout, SP.smooth
**Exit:** `state-swap` — same

**Interactions → motion**
- Sign in → Sign in with the ID prefilled (signin, push).  →  **Push navigation & back** (`push`)
- Reset password → Forgot password (forgot, push).  →  **Push navigation & back** (`push`)
- This isn’t me → Support form, tagged ‘ID in use’, answered within 24 h (settings-help, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Sign up 3 · Your details  (`su-details`)
Chapter 02 · Sign in & Sign up · kind: route · motion tier: Standard

**Enter:** `flow-step` — x: 24% → 0 + opacity 0 → 1 · 280 ms EASE.standard · progress bar width tweens 320 ms
**Exit:** `step-back` — mirror (x: −24%)

**Interactions → motion**
- Photo tile → Camera/Photos action sheet (su-photo-sheet, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)
- Department → searchable list sheet.  →  **Bottom sheet (detents + drag)** (`sheet`)

**Motion on this screen:** Bottom sheet (detents + drag) (`sheet`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Sign-up · profile photo chooser  (`su-photo-sheet`)
Chapter 02 · Sign in & Sign up · kind: sheet · motion tier: Standard

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Take photo → Camera permission (32) then Camera (perm-camera, camera-up).  →  **Camera-up** (`camera-up`)
- Choose from library → Photo access (33) then the gallery (perm-photos, push).  →  **Push navigation & back** (`push`)
- Use my initials → closes, circle shows IM on green.  →  **Bottom sheet (detents + drag)** (`sheet`)
- Remove photo appears only when one is set.

**Motion on this screen:** Camera-up (`camera-up`), Push navigation & back (`push`), Bottom sheet (detents + drag) (`sheet`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Sign-up · department list  (`su-dept-list`)
Chapter 02 · Sign in & Sign up · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Search → filters faculties and departments live.  →  **Press, toggle & chip** (`press`)
- Tap a department → back to Your details with it filled.  →  **Push navigation & back** (`push`)
- ‘My department isn’t listed’ → type-your-own sheet; Admin · Departments gets a request.  →  **Bottom sheet (detents + drag)** (`sheet`)

**Motion on this screen:** Press, toggle & chip (`press`), Push navigation & back (`push`), Bottom sheet (detents + drag) (`sheet`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Sign-up · level list  (`su-level-list`)
Chapter 02 · Sign in & Sign up · kind: sheet · motion tier: Standard

**Enter:** `sheet` — y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent
**Exit:** `sheet-dismiss` — drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit

**Interactions → motion**
- Tap a level → closes with it selected.  →  **Bottom sheet (detents + drag)** (`sheet`)
- Graduate → also asks for graduation year and continues on the Graduate sign-up (su-graduate, push).  →  **Push navigation & back** (`push`)
- Staff → switches the whole form to the lecturer or office path.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Bottom sheet (detents + drag) (`sheet`), Push navigation & back (`push`), Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Sign-up · handle problems  (`su-handle-taken`)
Chapter 02 · Sign in & Sign up · kind: state · motion tier: Standard

**Enter:** `state-swap` — in place: old content opacity → 0 (120 ms), new content 0 → 1 + y 6 → 0 (200 ms). Height animates with layout, SP.smooth
**Exit:** `state-swap` — same

**Interactions → motion**
- Suggestions → fill the field.  →  **Press, toggle & chip** (`press`)
- Bad characters are rejected as you type, with the rule shown in red.
- Handle can be changed once every 30 days from Edit profile.

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Sign up 4 · Recovery email  (`su-email`)
Chapter 02 · Sign in & Sign up · kind: route · motion tier: Standard

**Enter:** `flow-step` — x: 24% → 0 + opacity 0 → 1 · 280 ms EASE.standard · progress bar width tweens 320 ms
**Exit:** `step-back` — mirror (x: −24%)

**Interactions → motion**
- Continue sends a 6-digit code (next screen variant not shown: standard OTP).

**Motion on this screen:** —

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Email code  (`su-email-code`)
Chapter 02 · Sign in & Sign up · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Auto-advance between boxes; paste fills all six.  →  **Press, toggle & chip** (`press`)
- Resend after 30 s.
- Wrong → shake + message. Expired → ‘Send a new code’.  →  **Error shake & offline banner** (`shake`)

**Motion on this screen:** Press, toggle & chip (`press`), Error shake & offline banner (`shake`), Toast & banner (`toast`)

**States:** Error → Shake once + inline message (Still tier: no shake)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Email code · wrong code  (`su-code-wrong`)
Chapter 02 · Sign in & Sign up · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Boxes → shake + red ring, keyboard stays open.  →  **Error shake & offline banner** (`shake`)
- ‘Send a new code’ → Email code with a fresh 60-second countdown (su-email-code, push).  →  **Push navigation & back** (`push`)
- Wrong 5 times → Too many attempts (237) (state-ratelimit, system-takeover).  →  **System takeover** (`system-takeover`)

**Motion on this screen:** Error shake & offline banner (`shake`), Push navigation & back (`push`), System takeover (`system-takeover`)

**States:** Empty → icon loop (stops after 20 s); Error → Shake once + inline message (Still tier: no shake)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Email code · expired, send again  (`su-code-expired`)
Chapter 02 · Sign in & Sign up · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Send a new code → ‘New code sent’ toast, boxes reset.  →  **Toast & banner** (`toast`)
- Change email → Sign up 4 · Recovery email (su-email, flow-step).  →  **Flow step (multi-step forms)** (`flow-step`)
- Resend is disabled for 60 s after each tap.

**Motion on this screen:** Toast & banner (`toast`), Flow step (multi-step forms) (`flow-step`)

**States:** Error → Shake once + inline message (Still tier: no shake)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Sign up 5 · Password  (`su-password`)
Chapter 02 · Sign in & Sign up · kind: route · motion tier: Standard

**Enter:** `flow-step` — x: 24% → 0 + opacity 0 → 1 · 280 ms EASE.standard · progress bar width tweens 320 ms
**Exit:** `step-back` — mirror (x: −24%)

**Interactions → motion**
- Strong password enables Continue.
- iOS Strong Password suggestion appears above keyboard.

**Motion on this screen:** —

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Sign up 6 · Age & community  (`su-terms`)
Chapter 02 · Sign in & Sign up · kind: route · motion tier: Still (safety)

**Enter:** `flow-step` — x: 24% → 0 + opacity 0 → 1 · 280 ms EASE.standard · progress bar width tweens 320 ms
**Exit:** `step-back` — mirror (x: −24%)

**Interactions → motion**
- Date wheel under 18 → safer-defaults screen (su-under18, system-takeover).  →  **System takeover** (`system-takeover`)
- Terms / Guidelines open in a sheet.

**Motion on this screen:** System takeover (`system-takeover`)

**Tier rule:** Still (safety): opacity only, 180 ms. No movement, no bounce, no shake, no confetti.. Longest animation 180 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Proof you’re at GSU  (`su-proof`)
Chapter 02 · Sign in & Sign up · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- ID card / Letter → camera or photo picker, retake, remove.  →  **Bottom sheet (detents + drag)** (`sheet`)
- Vouch → pick a person; they get a request to Confirm or Decline (su-vouch-pick, push).  →  **Push navigation & back** (`push`)
- Continue without proof → review takes longer.  →  **Press, toggle & chip** (`press`)

**Motion on this screen:** Bottom sheet (detents + drag) (`sheet`), Push navigation & back (`push`), Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Proof · take the photo  (`su-proof-camera`)
Chapter 02 · Sign in & Sign up · kind: route · motion tier: Standard

**Enter:** `camera-up` — sheet-large from the bottom, no tab bar, viewfinder fades in after 120 ms
**Exit:** `sheet-dismiss` — drag-down or ✕, 260 ms

**Interactions → motion**
- Shutter → Review photo (su-proof-review, push).  →  **Push navigation & back** (`push`)
- Flash / flip camera at the top.  →  **Press, toggle & chip** (`press`)
- Choose from library → gallery.

**Motion on this screen:** Push navigation & back (`push`), Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Proof · review, replace or remove  (`su-proof-review`)
Chapter 02 · Sign in & Sign up · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Use this photo → Proof screen with a green tick (su-proof, push).  →  **Push navigation & back** (`push`)
- Retake → Camera (create-camera, camera-up).  →  **Camera-up** (`camera-up`)
- Remove → confirm, then back to Proof with nothing attached.  →  **Modal / alert** (`modal`)

**Motion on this screen:** Push navigation & back (`push`), Camera-up (`camera-up`), Modal / alert (`modal`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Vouch · pick a classmate  (`su-vouch-pick`)
Chapter 02 · Sign in & Sign up · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Search → matric number, name or @handle.  →  **Press, toggle & chip** (`press`)
- Ask → sends the request (202) and opens Waiting.  →  **Press, toggle & chip** (`press`)
- Share a link instead → system share sheet with a one-time link.

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Under-18 safer defaults  (`su-under18`)
Chapter 02 · Sign in & Sign up · kind: trigger · motion tier: Standard

**Enter:** `system-takeover` — opacity 0 → 1 · 240 ms. No slide, no illustration loops
**Exit:** `fade-out` — opacity → 0 · 180 ms

**Interactions → motion**
- Continue applies defaults and proceeds to invite code.
- Defaults can be loosened at 18 automatically.

**Motion on this screen:** —

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Invite code (optional)  (`su-invite`)
Chapter 02 · Sign in & Sign up · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- 6 boxes auto-advance and accept paste.  →  **Press, toggle & chip** (`press`)
- Valid code shows the inviter’s name for trust.

**Motion on this screen:** Press, toggle & chip (`press`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Sign-up · invite code problems  (`su-invite-bad`)
Chapter 02 · Sign in & Sign up · kind: state · motion tier: Standard

**Enter:** `state-swap` — in place: old content opacity → 0 (120 ms), new content 0 → 1 + y 6 → 0 (200 ms). Height animates with layout, SP.smooth
**Exit:** `state-swap` — same

**Interactions → motion**
- Skip for now → Pending review without a code (su-pending, push).  →  **Push navigation & back** (`push`)
- Message changes with the cause: wrong · expired · all used · stopped by the person who made it.

**Motion on this screen:** Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Pending review  (`su-pending`)
Chapter 02 · Sign in & Sign up · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Notify me → push permission (perm-push, push).  →  **Push navigation & back** (`push`)
- Browse while you wait → limited read-only Home (home-pending, push).  →  **Push navigation & back** (`push`)
- Status updates live; approval triggers celebration.  →  **The Stamp (check-in success)** (`stamp`)

**Motion on this screen:** Push navigation & back (`push`), The Stamp (check-in success) (`stamp`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Account not approved  (`su-rejected`)
Chapter 02 · Sign in & Sign up · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Correct and send again → Edit details (su-edit-waiting, push).  →  **Push navigation & back** (`push`)
- Appeal → Appeal (appeal-write, push).  →  **Push navigation & back** (`push`)
- Contact support → Help (settings-help, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Push navigation & back (`push`)

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### More information asked  (`su-moreinfo`)
Chapter 02 · Sign in & Sign up · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Send → Pending review (back in the queue, at the front) (su-pending, push).  →  **Push navigation & back** (`push`)
- Add photo → camera or library.  →  **Shutter → draft tray** (`shutter`)
- Push + email tell them it is waiting for them.

**Motion on this screen:** Push navigation & back (`push`), Shutter → draft tray (`shutter`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### While waiting · edit my details  (`su-edit-waiting`)
Chapter 02 · Sign in & Sign up · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Edit details → fields editable except matric number (needs support).  →  **Press, toggle & chip** (`press`)
- Replace proof → Proof camera (su-proof-camera, camera-up).  →  **Camera-up** (`camera-up`)
- Status → timeline: Sent · In review · Decision.  →  **Press, toggle & chip** (`press`)
- Contact support → Help (settings-help, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Press, toggle & chip (`press`), Camera-up (`camera-up`), Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Approved · welcome  (`su-approved`)
Chapter 02 · Sign in & Sign up · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Confetti + success haptic on enter.  →  **The Stamp (check-in success)** (`stamp`)
- Let’s go → Fill my feed (setup-courses, flow-step).  →  **Flow step (multi-step forms)** (`flow-step`)

**Motion on this screen:** The Stamp (check-in success) (`stamp`), Flow step (multi-step forms) (`flow-step`)

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Sign-up · under 16  (`su-under16`)
Chapter 02 · Sign in & Sign up · kind: trigger · motion tier: Standard

**Enter:** `system-takeover` — opacity 0 → 1 · 240 ms. No slide, no illustration loops
**Exit:** `fade-out` — opacity → 0 · 180 ms

**Interactions → motion**
- Okay → Welcome (onb-1, fade-out).  →  **System takeover** (`system-takeover`)
- Learn why → Guidelines page (legal-guidelines, push).  →  **Push navigation & back** (`push`)
- Birth date entered is never stored.

**Motion on this screen:** System takeover (`system-takeover`), Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Vouch · waiting for the answer  (`su-vouch-wait`)
Chapter 02 · Sign in & Sign up · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Ask someone else → Vouch · pick a classmate (su-vouch-pick, push).  →  **Push navigation & back** (`push`)
- Cancel request → back to Proof.  →  **Push navigation & back** (`push`)
- Answer arrives as a push and a row in Notifications.

**Motion on this screen:** Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Vouch · they said no  (`su-vouch-declined`)
Chapter 02 · Sign in & Sign up · kind: trigger · motion tier: Standard

**Enter:** `system-takeover` — opacity 0 → 1 · 240 ms. No slide, no illustration loops
**Exit:** `fade-out` — opacity → 0 · 180 ms

**Interactions → motion**
- Ask someone else → picker.  →  **Bottom sheet (detents + drag)** (`sheet`)
- Upload ID instead → Proof (su-proof, push).  →  **Push navigation & back** (`push`)
- Skip → Invite code; review will be slower (su-invite, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Bottom sheet (detents + drag) (`sheet`), Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Staff email · link sent  (`su-staff-email`)
Chapter 02 · Sign in & Sign up · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Open Mail → system mail app.
- Resend → disabled 60 s.  →  **Press, toggle & chip** (`press`)
- Link confirmed → ‘Email confirmed’ then Pending review (su-pending, push).  →  **Push navigation & back** (`push`)
- Link older than 24 h → Link expired (next screen) (su-staff-email-expired, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Press, toggle & chip (`press`), Push navigation & back (`push`)

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Staff email · link expired  (`su-staff-email-expired`)
Chapter 02 · Sign in & Sign up · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Send a new link → ‘Link sent’ toast then Link sent screen.  →  **Toast & banner** (`toast`)
- Contact support → Help (223) (settings-help, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Toast & banner (`toast`), Push navigation & back (`push`)

**States:** Error → Shake once + inline message (Still tier: no shake)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Legal · contents  (`legal-contents`)
Chapter 02 · Sign in & Sign up · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Terms of use → Terms (225) (terms-page, push).  →  **Push navigation & back** (`push`)
- Privacy policy → Privacy page (legal-privacy, push).  →  **Push navigation & back** (`push`)
- Community guidelines → Guidelines page (legal-guidelines, push).  →  **Push navigation & back** (`push`)
- Last updated date is always shown.

**Motion on this screen:** Push navigation & back (`push`)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Legal · privacy policy  (`legal-privacy`)
Chapter 02 · Sign in & Sign up · kind: route · motion tier: Still (safety)

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Contents → Legal contents (legal-contents, push).  →  **Push navigation & back** (`push`)
- Download my data → Download my data (220) (settings-download-data, push).  →  **Push navigation & back** (`push`)
- Delete my account → Delete account (227) (delete-account, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Push navigation & back (`push`)

**Tier rule:** Still (safety): opacity only, 180 ms. No movement, no bounce, no shake, no confetti.. Longest animation 180 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Legal · community guidelines  (`legal-guidelines`)
Chapter 02 · Sign in & Sign up · kind: route · motion tier: Still (safety)

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Report something → Report reasons (46) (report-reasons, push).  →  **Push navigation & back** (`push`)
- Appeal a decision → Appeal (appeal-write, push).  →  **Push navigation & back** (`push`)
- Contents → Legal contents (legal-contents, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Push navigation & back (`push`)

**Tier rule:** Still (safety): opacity only, 180 ms. No movement, no bounce, no shake, no confetti.. Longest animation 180 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Sign-up · couldn’t send  (`su-failed`)
Chapter 02 · Sign in & Sign up · kind: state · motion tier: Standard

**Enter:** `state-swap` — in place: old content opacity → 0 (120 ms), new content 0 → 1 + y 6 → 0 (200 ms). Height animates with layout, SP.smooth
**Exit:** `state-swap` — same

**Interactions → motion**
- Try again → resubmits.  →  **Press, toggle & chip** (`press`)
- Save and finish later → closes the app with a ‘Resume sign-up’ card on the Welcome screen.  →  **State swap** (`state-swap`)
- Resume card is also shown after the app is killed mid-way.

**Motion on this screen:** Press, toggle & chip (`press`), State swap (`state-swap`)

**States:** Error → Shake once + inline message (Still tier: no shake)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Reset link expired  (`pw-expired`)
Chapter 02 · Sign in & Sign up · kind: trigger · motion tier: Standard

**Enter:** `system-takeover` — opacity 0 → 1 · 240 ms. No slide, no illustration loops
**Exit:** `fade-out` — opacity → 0 · 180 ms

**Interactions → motion**
- Send me a new link → Reset link sent (13) (forgot-sent, push).  →  **Push navigation & back** (`push`)
- Back to sign in → Sign in (signin, fade-out).  →  **System takeover** (`system-takeover`)

**Motion on this screen:** Push navigation & back (`push`), System takeover (`system-takeover`)

**States:** Error → Shake once + inline message (Still tier: no shake)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Password changed  (`pw-done`)
Chapter 02 · Sign in & Sign up · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Sign in → Sign in with the ID prefilled (signin, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Push navigation & back (`push`)

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### New terms to accept  (`terms-new`)
Chapter 02 · Sign in & Sign up · kind: trigger · motion tier: Still (safety)

**Enter:** `system-takeover` — opacity 0 → 1 · 240 ms. No slide, no illustration loops
**Exit:** `fade-out` — opacity → 0 · 180 ms

**Interactions → motion**
- I accept → Home (home-foryou, fade-through).  →  **Fade-through** (`fade-through`)
- Read the full terms → Legal contents (legal-contents, push).  →  **Push navigation & back** (`push`)
- Not now → Sign out (data kept 30 days) (signout-alert, sheet).  →  **Bottom sheet (detents + drag)** (`sheet`)

**Motion on this screen:** Fade-through (`fade-through`), Push navigation & back (`push`), Bottom sheet (detents + drag) (`sheet`)

**Tier rule:** Still (safety): opacity only, 180 ms. No movement, no bounce, no shake, no confetti.. Longest animation 180 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Recovery email · add later  (`recovery-later`)
Chapter 02 · Sign in & Sign up · kind: route · motion tier: Standard

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Send code → code boxes.  →  **Press, toggle & chip** (`press`)
- Confirmed → green check and ‘Recovery email set’ toast.  →  **The Stamp (check-in success)** (`stamp`)
- Code expired → Send again.  →  **Error shake & offline banner** (`shake`)

**Motion on this screen:** Press, toggle & chip (`press`), The Stamp (check-in success) (`stamp`), Toast & banner (`toast`), Error shake & offline banner (`shake`)

**States:** Success → Stamp (check draws 280 ms)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Account expired or unavailable  (`acct-expired`)
Chapter 02 · Sign in & Sign up · kind: trigger · motion tier: Standard

**Enter:** `system-takeover` — opacity 0 → 1 · 240 ms. No slide, no illustration loops
**Exit:** `fade-out` — opacity → 0 · 180 ms

**Interactions → motion**
- Download my data → Download my data (settings-download-data, push).  →  **Push navigation & back** (`push`)
- Contact support → Help (settings-help, push).  →  **Push navigation & back** (`push`)
- Sign out → Welcome (onb-1, flow-step).  →  **Flow step (multi-step forms)** (`flow-step`)

**Motion on this screen:** Push navigation & back (`push`), Flow step (multi-step forms) (`flow-step`)

**States:** Error → Shake once + inline message (Still tier: no shake)

**Tier rule:** Standard: snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark. Longest animation 480 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.
