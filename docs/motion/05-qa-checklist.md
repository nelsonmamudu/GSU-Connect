# 05 · QA checklist

## Per pattern
- [ ] Values come from tokens (search the diff for numbers like `0.3`, `300`, `cubic-bezier(`; there should be none outside tokens).
- [ ] Press feedback visible ≤ 90 ms.
- [ ] Gesture follows the finger 1:1 and releases on a spring with velocity.
- [ ] Interrupting an animation (tapping mid-flight) never jumps or stalls.
- [ ] Back / dismiss works at every moment of the transition.

## Per screen
- [ ] Enter + exit match `screen-motion.json`.
- [ ] No more than one element runs > 320 ms at once.
- [ ] Loading shows nothing for 150 ms, then skeleton; content staggers once.
- [ ] Tier rules obeyed (grep for confetti / bounce in Quiet / Still / Soft screens → must be zero).

## Accessibility
- [ ] iOS Reduce Motion / Android Remove animations: every pattern uses its twin.
- [ ] Nothing flashes more than 3 times per second.
- [ ] Loops pause when off-screen and when backgrounded.
- [ ] Animated information also exists as text (e.g. ticks have an accessible label “Read”).
- [ ] Focus is moved to the new content after a push / sheet / modal.

## Performance
- [ ] 60 fps screen recording on a mid-range Android: open Home, scroll 10 s, open comments, like 5 posts, open a Moment.
- [ ] No layout thrash: DevTools Performance shows no purple “Layout” bars during animations.
- [ ] Max 3 simultaneous loops, max 30 particles.

## Celebration budget audit
- [ ] Confetti only at: streak 7/30/100, Clash win, Wrapped end, graduation, milestone views.
- [ ] Zero confetti in: Settings, Admin, Anonymous, Safety, Payments, Approvals, Reports.
