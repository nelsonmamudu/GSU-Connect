# GSU Connect · Motion Book

This pack tells you exactly how everything in GSU Connect **moves**: every transition, gesture, state change and micro-interaction, on all **667 screens** in **22 chapters**.

It is built from two things:
1. **Research**: 92 motion breakdowns on 60fps.design (Instagram, X, Threads, Telegram, WhatsApp, TikTok, plus Reddit, Pinterest, LinkedIn, Discord). Each is mapped to a pattern in `03-research-60fps.md`.
2. **Our own language**: 45 original patterns with a GSU signature: the **Tether** (a line that draws itself to connect two things), the **Stamp** (official success), the **Veil** (anonymous), the **Ember** (streak), the **Spark** (like) and the **Pass flip** (identity card).

## Read in this order
| # | File | What it gives you |
|---|---|---|
| 1 | `01-principles-and-tokens.md` | The rules, the five motion tiers, every duration / easing / spring / gesture number, all page transitions |
| 2 | `code/` | `motion/tokens.ts`, `motion/spring.ts`, `motion/motion.css` and the working demo of every pattern. **Copy these first.** |
| 3 | `02-pattern-library.md` | 45 patterns: trigger, timeline in ms, exact values, haptic, reduced-motion twin, what NOT to do |
| 4 | `04-screen-motion/NN-*.md` | One file per chapter. Every screen: enter, exit, each interaction and the motion it uses |
| 5 | `screen-motion.json` / `.csv` | The same data for scripts |
| 6 | `05-qa-checklist.md` | Definition of done and the 60 fps budget |
| 7 | `03-research-60fps.md` | Where each idea came from and what we changed |
| 8 | `AGENT-PROMPT.md` | Paste this into your build agent |

## The 12 rules
1. **Never hard-code** a duration, curve or spring. Import from `motion/tokens.ts` (or the CSS variables in `motion.css`).
2. **Respond in one frame.** Pressed state is visible within 90 ms of touch-down.
3. **Finger-driven things follow the finger 1:1**, then release on a spring that carries the finger's velocity. Everything else uses a tween.
4. **Transform and opacity only.** Never animate width, height, top, left or box-shadow on anything that scrolls. (Blur only on small elements. Veil is allowed.)
5. **One hero per screen.** Only one element may run longer than 320 ms at a time.
6. **Obey the chapter tier.** Expressive > Standard > Soft > Quiet > Still. A lower tier can never use a higher tier's tools (e.g. no confetti in Quiet).
7. **Celebration budget:** one confetti or particle burst per milestone per session. Never for payments, approvals, reports or Anonymous.
8. **Safety screens are Still.** Reports, self-harm, strikes, suspensions, appeals, emergencies: opacity only, 180 ms, no shake, no bounce.
9. **Optimistic first.** UI flips on tap; confirmation (tether, stamp, tick) follows. Roll back with a calm fade and a toast, never a loud shake.
10. **Every motion has a reduced-motion twin.** Wrap the app in `<MotionConfig reducedMotion="user">` and also honour the CSS media query.
11. **Loops stop.** Pause when off-screen, when the app is backgrounded, and after the pattern's loop limit.
12. **If it is not in this book, don't animate it.** Ask for a pattern first.

## How to read a screen row
```
## Fill my feed 3 · Connect with people  (`setup-follow`)
Chapter 03 · Fill My Feed & Permissions · kind: route · motion tier: Standard
Enter: flow-step — x: 24% → 0 + opacity 0 → 1 · 280 ms EASE.standard · progress bar tweens 320 ms
Exit: step-back
Interactions → motion
- Connect button toggles instantly (optimistic).  →  Connect tether (follow-tether)
- Counter ring fills to 5.  →  Count ticker (ticker)
```
Look the pattern id up in `02-pattern-library.md`, then open the matching demo in `code/demos/`.

## Definition of done (per screen)
- [ ] Enter and exit use the recipe in the screen row. Back gesture is finger-driven where specified.
- [ ] Each listed interaction uses the listed pattern, with token values (no magic numbers).
- [ ] Loading / empty / error / success states use their patterns.
- [ ] Reduced-motion twin verified (Settings → Accessibility → Reduce Motion).
- [ ] 60 fps on a mid-range Android (no dropped frames in the recording).
- [ ] Haptics wired where the pattern lists one.
