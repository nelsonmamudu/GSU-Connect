# Liquid Glass design pass

Open `index.html` in a browser (it is self-contained; screenshots are in `shots/`).
It holds the research, the 13-app review, the A / B / Refined / current comparison,
the change list, a live lab with the real spring curves, and what is left to do.

## Changes in this branch

App
- `src/styles/liquid.css` (new) — spring tokens (`linear()` with cubic-bezier fallback), fingertip glow, directional specular rim, thumb lift, soft scroll-edge, menu pop, folded dock.
- `src/lib/liquidGlass.ts` (new) — one delegated pointer listener, writes `--lg-x/--lg-y` and `data-lg-down`.
- `src/components/shell/TabBar.tsx` — dock folds to the current tab on scroll, thumb stretch scales with distance, spring thumb, hidden tabs are `inert`, tap the folded dock to unfold.
- `src/components/ui/AnchoredActions.tsx` — menu grows out of the tapped control (measures layout size, not the animated rect).
- `src/components/shell/ScreenHeader.tsx` — `lg-scroll-edge` under the collapsing title bar.

Landing (`landing/`)
- `.glass` / `.glass-dark` rebuilt as a Liquid Glass material with opaque fallbacks (reduced transparency, high contrast, no backdrop-filter).
- Nav condenses into a floating capsule on scroll; active-section pill glides between links; spring press on buttons; glow on nav and mobile sticky bar.

No backend, auth, storage or security code touched. No new `backdrop-filter` outside `glass.css`.

## Checks

`tsc`, `check:perf`, `check:targets`, `check:type`, `lint:hooks`, `test:liquid-glass`, `test:phase7`,
`test:design-guards`, `test:palette`, `test:launch-scope`, and headless-Chromium `test:touch-targets`,
`test:reduced-motion`, `test:prototype-alignment`, `test:chats-list` all pass.
`test:chat-thread` has 3 failing geometry subtests (bubble radius `20px` expected, `22px 22px 8px` painted); this is a stale
assertion from the previous Chats commit, not part of this branch.
