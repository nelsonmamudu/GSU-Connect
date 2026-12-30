# code/

```
motion/
  tokens.ts     durations, easings, springs, gesture thresholds, tiers, page transitions
  spring.ts     springLinear(): turn a spring into a CSS linear() easing (no library needed)
  motion.css    generated CSS variables + shared keyframes (shimmer, flicker, wave, pulse-ring…)
demos/
  kit.tsx           Phone stage, Ticker, Count, TetherMark and small helpers
  foundations.tsx   press, push, flow-step, modal, sheet, morph, toast, skeleton, tabs, pull, collapse
  social.tsx        spark-like, ticker, swipe-row, reactions, radial, dots-scrub, poll, follow-tether
  media.tsx         story, ring, bubble-swap, passflip, clips, shutter, reorder
  chat.tsx          send, typing, voice
  reward.tsx        confetti, ember, badge, progress-ring, clash, stamp, sparkle-cta
  system.tsx        splash, coach, empty, shake, veil, theme, chart, upload, seasonal
```

Dependencies: `npm i motion lucide-react`. React 18+.
Every demo is a self-contained React component named `D_<pattern_id>`. Demos import tokens from `../motion/tokens`.
