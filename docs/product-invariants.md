# Locked product invariants

Features on this page are **locked by product decision**. A visual redesign may
restyle their chrome, spacing, typography or surrounding layout, but it must
**never remove, flatten or strand** the behaviour below. Each invariant has an
automated guardrail in `tests/` so a redesign cannot silently drop it.

---

## 1. The rotating connect card (locked 2026-12-05)

The flippable **connect card** is a permanent signature of GSU Connect.

### Non-negotiable rules

1. **Reachable from Profile → inline Member card hero.** Profile
   shows the Final §7.15 green/gold **Member card** hero preview; tapping the
   hero **flips it in place** (tap-to-flip) and the **`Open connect card`**
   action opens the full card. Edit profile and the primary **Share** action
   stay in the hero area above; the `not an official GSU ID` disclaimer stays
   on the hero caption.
2. **Full card lives in the `My connect card` 3D-flip sheet.** The **`Open
   connect card`** action opens a bottom sheet titled **`My connect card`**
   holding the rotating front/back card (the sheet always starts on the front
   face). The inline hero preview and its in-place flip
   must never replace or strand the 3D-flip sheet.
3. **It rotates.** Tapping the hero (or the **`Flip card`** button in the sheet)
   rotates it in 3D (`rotateY(180deg)`, `preserve-3d`, `backface-visibility`)
   between:
   - **Front — your details:** deep-green Harmattan credential with name,
     verified badge, department · level, and member ID.
   - **Back — share:** the member-mark panel headlined `Share to connect.` —
     there is no profile link or scanner in the product, so the real Share
     action (native share / clipboard) is the connection path — plus the
     verified member line when the account is approved and the
     independent-community disclaimer
     (`Not an official GSU ID. Independent student-built community.`).
4. **Reduced motion is honoured.** Under `prefers-reduced-motion: reduce`, flipping
   swaps front/back instantly with no 3D transition.
5. **Shareable from the sheet.** The sheet keeps a **`Share card`** primary action
   (native share sheet where available, clipboard copy + confirmation toast
   otherwise).
6. **Sheet opens on the front face.** Opening `My connect card` (via
   **`Open connect card`**) resets to the front so the member always sees
   their name first.

### Where it lives

- Component: `src/components/ConnectCard.tsx` (`RotatingConnectCard`,
  `ConnectCardFront`, `ConnectCardBack`). Reuse this component in any Profile
  redesign rather than rebuilding or dropping the flip.
- Entry & sheet: `src/components/ProfileView.tsx` (`openConnectCard`,
  `profileSheet === 'card'`, `handleShareCard`).
- Guardrail: `npm run test:connect-card` (`tests/connect-card.test.ts`), part of
  `npm run test:all`.

---

## 2. Pushed routes, display preferences & policy sheets (locked 2026-12-05)

### Non-negotiable rules

1. **Every non-primary destination is a push, not a primary tab.** Profile,
   Settings (`settings` and `settings/<subpage>`), Verification queue (`review`),
   Search, Notifications, Post detail, Announcements, Calendar, Repository, GPA
   and People render inside lazy `src/components/shell/PushedShellLayer.tsx`
   (push `ScreenHeader` + `PushedRoutes`); Back walks
   `subpage → settings → profile → owning primary tab` (`stepShellBack` in
   `src/lib/tabNavigation.ts`). Push runs 420ms `cubic-bezier(.2,.9,.25,1)` with
   the previous screen (primary stage or nested push) parallaxing to
   `translateX(-26%)` + `brightness(.9)`; pop keeps the outgoing screen mounted
   for 360ms (`cubic-bezier(.4,.1,.3,1)`) above the revealed screen. Left-edge
   swipe back (`src/lib/useEdgeSwipeBack.ts`) resumes from finger lift-off;
   mobile chat threads share the same physics via `src/lib/useMobileThreadMotion.ts`.
   Every animation is `backwards` CSS or fill:none WAAPI and frozen layers return
   to normal flow (`display:none` on `[data-resting="true"]`) on finish — never
   leave a resting `transform`/`filter` containing block on stage or front.
2. **Display preferences apply before first paint, and `--ts` scales fonts only.**
   Theme, text scale (`--ts` + `data-text-scale`: S `0.9` · M `1` · L `1.12` ·
   XL `1.25`), Reduce Transparency and Reduce Motion are read by the inline
   script in `index.html` (and shared via `src/lib/displayPrefs.ts`) so a reload
   never flashes the wrong theme or glass opacity. Choosing **Auto** theme clears
   `gsu_theme` so `prefers-color-scheme` wins again. Never scale root `fontSize`
   (layout `rem` boxes must stay 16px-based): `scripts/vite-dynamic-type.mjs`
   wraps every CSS `px`/`rem` `font-size`, `px`/`rem` `line-height` and Tailwind
   `--text-*` token in `calc(... * var(--ts, 1))` exactly once. At XL on ≤400px,
   `.gx-tab-label` collapses to icon-only (buttons keep `aria-label`) and
   `.gx-action-row` / `.gx-sheet-footer > .flex` stack vertically. Reduce
   Transparency / OS reduced-transparency / `data-perf="low"` must keep
   `.glass-bar` unmasked (`mask-image: none`) and `--gx-glass-strong` opaque.
3. **Composers are Final `GlassSheet`s with a header CTA.** Pulse (named 280 /
   whisper 200), Notice, Share a file, New group and Add to schedule all use
   `GlassSheet` (single `role="dialog"`, drag-to-dismiss, Escape/back handling,
   green header action pill). The Pulse composer uses `noValidate` so empty or
   too-short drafts surface the inline `role="alert"` instead of a native tooltip.
   The non-scrolling sheet header must keep `touchAction: 'none'` so mobile
   browsers do not claim vertical pans; >110pt pull (with hysteresis `selection`
   tick) or flick >0.65px/ms dismisses from the current finger offset, shorter
   pulls spring back, and close unmounts on `transitionend` (330ms fallback /
   170ms reduced-motion), never mid-slide.
4. **Haptics follow Final §3.6.** `light` on tab change, like, chip, toggle ·
   `medium` on send and check-in success · `success` on approve/submit ·
   `warning` on destructive alert · `selection` on segmented/picker/drag
   thresholds, never on scroll. Settings → Notifications → Haptics
   (`gsu_haptics_enabled_v1`) gates everything before any native call or
   `gsu:haptic` event.
5. **Static policy sheets are overlays, never shell history entries.** Settings →
   Help → Terms of use / Privacy policy open `#sheet-terms` / `#sheet-privacy` via
   `ListRow dataSheet` delegation in `index.html` without mutating
   `window.location.hash`. `App.tsx` also ignores `popstate` for `#sheet-terms`
   and `#sheet-privacy` so a legal overlay can never pop `settings/help` back to
   `settings` behind the open sheet.

### Guardrails

- `tests/back-button.test.ts` (push stack + policy-sheet hash guard)
- `tests/launch-scope.test.tsx` and `tests/launch-scope-browser.test.mjs`
- `tests/entry.test.ts` (pre-paint display preferences & lazy route groups)
- `tests/phase7-motion-type.test.mjs` (`npm run test:phase7`: Dynamic Type plugin, push/pop rest cleanliness, sheet exit & haptics §3.6, opaque tiers)
