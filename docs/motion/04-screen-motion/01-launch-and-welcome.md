# Chapter 01 · Launch & Welcome
**Tier:** Expressive. Allowed: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.

**Signature:** Brand reveal: the Tether logo draws itself, then expands into the first screen. Welcome slides carry slow looping illustrations.

## Chapter rules
- Splash max 700 ms. If the session restore finishes earlier, skip the hold, never later.
- Welcome slides: parallax 0.3x for illustration vs text, loop illustration 2.4s, pause when off-screen.
- Get Started button: Press, then Flow-step into sign-up.

## Screens (5)

### Splash  (`splash`)
Chapter 01 · Launch & Welcome · kind: route · motion tier: Expressive

**Enter:** `splash` — Tether logo draws 0 → 1 in 720 ms, hold ≤ 700 ms max total, emerald circle expands to reveal the next screen 420 ms
**Exit:** `—` — —

**Interactions → motion**
- Auto-advances to Welcome (onb-1, flow-step) on first launch, or straight to Home (home-foryou, fade-through) when a session exists.  →  **Splash — the Tether draws itself** (`splash`)
- Haptic: none. Motion: logo scales 0.9→1 in 280 ms spring.  →  **Splash — the Tether draws itself** (`splash`)

**Motion on this screen:** Splash — the Tether draws itself (`splash`)

**States:** Error → Shake once + inline message (Still tier: no shake)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Welcome 1 · Your people  (`onb-1`)
Chapter 01 · Launch & Welcome · kind: route · motion tier: Expressive

**Enter:** `flow-step` — x: 24% → 0 + opacity 0 → 1 · 280 ms EASE.standard · progress bar width tweens 320 ms
**Exit:** `step-back` — mirror (x: −24%)

**Interactions → motion**
- Swipe left / tap Continue → Welcome 2 (onb-2, flow-step).  →  **Flow step (multi-step forms)** (`flow-step`)
- Skip → Get started (auth-welcome, push).  →  **Push navigation & back** (`push`)
- Collage cards float gently (reduced-motion: static).  →  **Coachmark & illustration loops** (`coach`)

**Motion on this screen:** Flow step (multi-step forms) (`flow-step`), Push navigation & back (`push`), Coachmark & illustration loops (`coach`)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Welcome 2 · Anonymous  (`onb-2`)
Chapter 01 · Launch & Welcome · kind: route · motion tier: Expressive

**Enter:** `flow-step` — x: 24% → 0 + opacity 0 → 1 · 280 ms EASE.standard · progress bar width tweens 320 ms
**Exit:** `step-back` — mirror (x: −24%)

**Interactions → motion**
- Continue → Welcome 3 (onb-3, flow-step).  →  **Flow step (multi-step forms)** (`flow-step`)
- Anonymity line is legal copy mirrored in Terms.

**Motion on this screen:** Flow step (multi-step forms) (`flow-step`)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Welcome 3 · Campus  (`onb-3`)
Chapter 01 · Launch & Welcome · kind: route · motion tier: Expressive

**Enter:** `flow-step` — x: 24% → 0 + opacity 0 → 1 · 280 ms EASE.standard · progress bar width tweens 320 ms
**Exit:** `step-back` — mirror (x: −24%)

**Interactions → motion**
- Get started → Auth landing (auth-welcome, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Push navigation & back (`push`)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.

---

### Get started  (`auth-welcome`)
Chapter 01 · Launch & Welcome · kind: route · motion tier: Expressive

**Enter:** `push` — x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12
**Exit:** `push-back` — interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth

**Interactions → motion**
- Create account → Role picker (su-role, flow-step).  →  **Flow step (multi-step forms)** (`flow-step`)
- I already have an account → Sign in (signin, push).  →  **Push navigation & back** (`push`)
- Just looking → read-only preview feed (pending-review state) (guest-home, push).  →  **Push navigation & back** (`push`)

**Motion on this screen:** Flow step (multi-step forms) (`flow-step`), Push navigation & back (`push`)

**Tier rule:** Expressive: bouncy spring, particles, confetti (1 per milestone), looping illustrations. Longest animation 720 ms.
**Reduced motion:** use each pattern's reduced-motion twin (see pattern library). Keep fades; remove travel, scale, parallax, particles and loops.
