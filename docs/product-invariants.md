# Locked product invariants

Features on this page are **locked by product decision**. A visual redesign may
restyle their chrome, spacing, typography or surrounding layout, but it must
**never remove, flatten or strand** the behaviour below. Each invariant has an
automated guardrail in `tests/` so a redesign cannot silently drop it.

---

## 1. The rotating connect card (locked 2026-12-05)

The flippable **connect card** is a permanent signature of GSU Connect.

### Non-negotiable rules

1. **Reachable from Profile → inline Member card hero or `My card`.** Profile
   shows the Final §7.15 green/gold **Member card** hero preview with a
   **`My card`** section action; Edit profile and Share stay in the hero above.
2. **Full card lives in the `My connect card` 3D-flip sheet.** Tapping either the
   inline Member card hero or **`My card`** opens a bottom sheet titled
   **`My connect card`** holding the rotating front/back card. The inline preview
   must never replace or strand the 3D-flip sheet.
3. **It rotates.** Tapping the card (or the **`Flip card`** button in the sheet)
   rotates it in 3D (`rotateY(180deg)`, `preserve-3d`, `backface-visibility`)
   between:
   - **Front — your details:** deep-green Harmattan credential with name,
     verified badge, department · level, and member ID.
   - **Back — scan mark:** white scan panel with the deterministic member mark,
     `Scan to connect.`, verified member line, and the independent-community
     disclaimer (`Not an official GSU ID. Independent student-built community.`).
4. **Reduced motion is honoured.** Under `prefers-reduced-motion: reduce`, flipping
   swaps front/back instantly with no 3D transition.
5. **Shareable from the sheet.** The sheet keeps a **`Share card`** primary action
   (native share sheet where available, clipboard copy + confirmation toast
   otherwise).
6. **Sheet opens on the front face.** Opening `My card` resets to the front so
   the member always sees their name first.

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
   and People render in the lazy `PushedRoutes` group with a compact back header;
   Back walks `subpage → settings → profile → owning primary tab`
   (`stepShellBack` in `src/lib/tabNavigation.ts`).
2. **Display preferences apply before first paint.** Theme, text scale (`--ts`),
   Reduce Transparency and Reduce Motion are read by the inline `<head>` script
   in `index.html` (and shared via `src/lib/displayPrefs.ts`) so a reload never
   flashes the wrong theme or glass opacity. Choosing **Auto** theme clears
   `gsu_theme` so `prefers-color-scheme` wins again.
3. **Composers are Final `GlassSheet`s with a header CTA.** Pulse (named 280 /
   whisper 200), Notice, Share a file, New group and Add to schedule all use
   `GlassSheet` (single `role="dialog"`, drag-to-dismiss, Escape/back handling,
   green header action pill). The Pulse composer uses `noValidate` so empty or
   too-short drafts surface the inline `role="alert"` instead of a native tooltip.
4. **Static policy sheets are overlays, never shell history entries.** Settings →
   Help → Terms of use / Privacy policy open `#sheet-terms` / `#sheet-privacy` via
   `ListRow dataSheet` delegation in `index.html` without mutating
   `window.location.hash`. `App.tsx` also ignores `popstate` for `#sheet-terms`
   and `#sheet-privacy` so a legal overlay can never pop `settings/help` back to
   `settings` behind the open sheet.

### Guardrails

- `tests/back-button.test.ts` (push stack + policy-sheet hash guard)
- `tests/launch-scope.test.tsx` and `tests/launch-scope-browser.test.mjs`
- `tests/entry.test.ts` (pre-paint display preferences & lazy route groups)
