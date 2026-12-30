# AGENT PROMPT — paste this into your build agent

You are implementing motion for **GSU Connect**. The design is already approved; your job is to make it move exactly as specified.

**Inputs (all in this folder):** `00-START-HERE.md`, `01-principles-and-tokens.md`, `02-pattern-library.md`, `04-screen-motion/*.md`, `screen-motion.json`, `code/`.

## Do this, in order
1. Install `motion` (`npm i motion`). Copy `code/motion/*` into the app. Import `motion.css` once at the root. Wrap the app in `<MotionConfig reducedMotion="user">`.
2. Build the shared primitives from `code/demos/foundations.tsx` and `kit.tsx` as real components: `<Pressable>`, `<Sheet>`, `<Modal>`, `<Toast>`, `<Skeleton>`, `<Ticker>`, `<TabPill>`, `<ScreenTransition>`, `<PullToRefresh>`. Screens may only use these, never raw durations.
3. Implement the page transitions (`push`, `fade-through`, `sheet`, `modal`, `viewer-morph`, `flow-step`, `state-swap`, `camera-up`, `system-takeover`) in one router-level wrapper. Choose the transition from `screen-motion.json` field `enter` / `exit` by route slug.
4. Go chapter by chapter (01 → 22). For each screen in `04-screen-motion/NN-*.md`: set the transition, then wire each listed interaction to its pattern. Copy the matching `D_<pattern>` demo and replace the demo content with real data. **Do not change numbers.**
5. After each chapter: record a 60 fps screen capture, then toggle Reduce Motion and verify the twin. Fix before moving on.

## Hard rules
- No hard-coded durations, curves or springs. Tokens only.
- Respect the **tier** of each chapter. Quiet / Still / Soft screens never get bounce, confetti or particles.
- Optimistic UI: flip state on tap, confirm after.
- If a screen has no row, or an interaction has no pattern: **stop and ask**. Do not invent motion.
- Report at the end of each chapter: screens done, patterns used, anything you could not match and why.

## Done when
Every screen in `screen-motion.json` passes the “Definition of done” in `00-START-HERE.md` and the checklist in `05-qa-checklist.md`.
