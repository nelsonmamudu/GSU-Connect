# Locked product invariants

Features on this page are **locked by product decision**. A visual redesign may
restyle their chrome, spacing, typography or surrounding layout, but it must
**never remove, flatten or strand** the behaviour below. Each invariant has an
automated guardrail in `tests/` so a redesign cannot silently drop it.

---

## 1. The rotating connect card (locked 2026-12-05)

The flippable **connect card** is a permanent signature of GSU Connect.

### Non-negotiable rules

1. **Reachable from Profile → `My card`.** The Profile (`You`) hero always exposes
   a **`My card`** button alongside **Edit profile** and **Share**.
2. **Lives in the `My connect card` sheet, not inline on the page.** Tapping
   `My card` opens a bottom sheet titled **`My connect card`**. The card must not
   sit inline as a static section in the Profile scroll.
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
