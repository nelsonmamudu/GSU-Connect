# 01 · Principles and tokens

## Personality
**Warm, quick, campus-sure.** Movement should feel like a well-run campus: it knows where it is going, never makes you wait, and saves its excitement for moments that earn it.

## Motion tiers (every chapter has one)
| Tier | What is allowed | Longest |
|---|---|---|
| **Expressive** (`expressive`) | bouncy spring, particles, confetti (1 per milestone), looping illustrations | 720 ms |
| **Standard** (`standard`) | snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark | 480 ms |
| **Soft (Anonymous)** (`soft`) | blur-in Veil, slow fades 320–480 ms, smooth spring only. No bounce, no particles on cards. | 480 ms |
| **Quiet** (`quiet`) | fades and short slides 140–220 ms, tap spring only, charts draw once | 320 ms |
| **Still (safety)** (`still`) | opacity only, 180 ms. No movement, no bounce, no shake, no confetti. | 180 ms |

## Chapter tiers and signatures
| Ch | Chapter | Tier | Signature |
|---|---|---|---|
| 01 | Launch & Welcome | Expressive | Brand reveal: the Tether logo draws itself, then expands into the first screen. Welcome slides carry slow looping illustrations. |
| 02 | Sign in & Sign up | Standard | Calm and precise. Steps slide sideways with a progress bar that tweens; errors shake once and stop. Success is a Stamp, never confetti. |
| 03 | Fill My Feed & Permissions | Standard | Choices feel instant (optimistic). Chips pop, the counter ring fills to 5, and “Feed ready” lands with one soft Spark. |
| 04 | Home | Standard | The feed must feel weightless. Pull-to-refresh draws the Tether, likes Spark, counts tick, rings breathe. Nothing blocks scrolling. |
| 05 | Posts & Comments | Standard | Comments rise as a 2-detent sheet that follows the finger. New replies slide in from the keyboard edge and highlight for 1.2s. |
| 06 | Anonymous | Soft (Anonymous) | Anonymous is quieter and slower: Veil blur-ins, no bounce, no particles on the cards. Identity never animates in. Reactions are emoji only. |
| 07 | Create | Standard | Camera-first. Shutter flashes, the capture shrinks into the draft tray, composer media can be dragged to reorder, upload turns into a check. |
| 08 | Moments, Notices & Clips | Expressive | Full-screen viewers morph from their ring or thumbnail. Segmented progress, tap zones, hold-to-pause, drag-down to dismiss. |
| 09 | Explore & Search | Standard | Search expands in place, results stagger in, Connect uses the Tether join. Empty and no-result states have a gentle idle loop. |
| 10 | Clash, Daily Drop, Streaks & Wrapped | Expressive | The only chapter with a full celebration budget: Ember streaks, confetti, Clash tug-of-war, badge sheen, Wrapped stories. |
| 11 | Chats | Standard | Messaging is about trust. Sends fly from the composer, ticks cross-fade grey to green, swipe-to-reply tracks the finger, voice has a live waveform. |
| 12 | Campus Hub | Standard | Utility dressed as content: cards rise in a stagger, rings and GPA numbers count up once, the Today header collapses into a compact bar. |
| 13 | Class Check-in | Expressive | The Stamp lives here. A rotating code ring counts down; success stamps with a haptic; wrong code shakes once and clears. |
| 14 | Marketplace, Ride Share & Events | Standard | Listings morph from card to detail, tickets flip like passes, ride-fare split shows a number ticker. Money screens never bounce. |
| 15 | Profile & Identity | Standard | The identity card flips on drag, rings and badges idle softly, theme changes reveal in a circle from the tap point. |
| 16 | Notifications & Widgets | Standard | New items slide in at the top with a 1.2s tint. Swipe to mark read / delete. Widgets and lock-screen pushes are static art, not animated. |
| 17 | Settings & Safety | Quiet | Settings are native and quiet: toggles slide, rows press, destructive confirms use the Modal. No particles, no springs beyond Tap. |
| 18 | System States | Quiet | Calm, honest, short. Offline banner slides down, errors fade in and shake once, maintenance and suspended screens are still. |
| 19 | Admin & Management Console | Quiet | Dense tools, minimal motion: row swipe, toast confirms, 140ms fades, charts draw once. Power users must never wait on an animation. |
| 20 | Lecturer & Office Tools | Quiet | Teaching tools: poll bars fill live, read counts tick, announcements slide in. Quiet tier except the live poll results. |
| 21 | Sponsors & Partners | Standard | Sponsored content gets the same motion as organic content, nothing louder. Redeem uses the Stamp. Payments never bounce. |
| 22 | Android adaptations | Standard | Same patterns, Material-flavoured edges: predictive back shrinks the page, the shade slides, dialogs scale from the centre. |

## Durations
| Token | Value | Use |
|---|---|---|
| `DUR.instant` | 80 ms | press feedback, tint |
| `DUR.quick` | 140 ms | toggles, chip colour, small fades |
| `DUR.base` | 220 ms | most enters/exits, movement < 48 px |
| `DUR.smooth` | 320 ms | sheets, push, large movement |
| `DUR.calm` | 480 ms | hero reveals, rings and charts drawing |
| `DUR.hero` | 720 ms | splash and first-time reveals only |

## Easings (tweens)
| Token | Curve | Use |
|---|---|---|
| `EASE.standard` | `cubic-bezier(0.2, 0, 0, 1)` | things moving on screen |
| `EASE.enter` | `cubic-bezier(0.05, 0.7, 0.1, 1)` | things arriving (decelerate hard) |
| `EASE.exit` | `cubic-bezier(0.3, 0, 0.8, 0.15)` | things leaving (accelerate) |
| `EASE.ios` | `cubic-bezier(0.32, 0.72, 0, 1)` | push and sheet follow-through |
| `EASE.linear` | `cubic-bezier(0, 0, 1, 1)` | progress bars, shimmer, rotation loops only |

## Springs (finger-driven and “alive” things)
mass = 1. Settle time and overshoot computed from the real physics.
| Token | stiffness / damping | Settles in | Overshoot | Use |
|---|---|---|---|---|
| `SP.tap` | 700 / 40 | 371 ms | 1.7% | press, toggles. No overshoot |
| `SP.snappy` | 520 / 34 | 421 ms | 2.2% | default for UI |
| `SP.smooth` | 300 / 32 | 504 ms | 0.0% | sheets, cards, big surfaces |
| `SP.gentle` | 170 / 24 | 629 ms | 0.0% | ambient, parallax, tilt |
| `SP.bouncy` | 420 / 16 | 829 ms | 25.7% | celebrations ONLY |
| `SP.rubber` | 600 / 45 | 383 ms | 0.0% | snap-back after rubber-band |

CSS version: `--spring-snappy` etc. in `code/motion/motion.css` (generated `linear()` curves).

## Gesture thresholds (same on every screen)
| Token | Value |
|---|---|
| `GESTURE.pressScale` | 0.97 |
| `GESTURE.pressScaleSmall` | 0.92 |
| `GESTURE.longPressMs` | 350 |
| `GESTURE.radialPressMs` | 450 |
| `GESTURE.doubleTapMs` | 280 |
| `GESTURE.swipeReveal` | 24 |
| `GESTURE.swipeCommit` | 72 |
| `GESTURE.swipeCommitFrac` | 0.4 |
| `GESTURE.swipeVelocity` | 600 |
| `GESTURE.sheetDismissFrac` | 0.35 |
| `GESTURE.sheetDismissVelocity` | 800 |
| `GESTURE.pullTrigger` | 84 |
| `GESTURE.pullMax` | 140 |
| `GESTURE.pullResistance` | 0.5 |
| `GESTURE.viewerDismiss` | 120 |
| `GESTURE.edgeBack` | 24 |
| `GESTURE.storyMs` | 5000 |
| `GESTURE.toastMs` | 3000 |

## Stagger
List rows 40 ms, grids/emoji 24 ms, animate at most 8 items, the rest appear instantly. Total stagger never exceeds 320 ms.

## Haptics
| Type | When |
|---|---|
| selection | tab change, picker tick, chip select |
| light | like, toggle, send |
| medium | long-press recognised, swipe armed |
| rigid | sheet snaps to detent, pull armed |
| success | check-in, approved, streak milestone |
| warning | wrong code, validation error |
| error | failed payment/upload (rare) |

## Page transitions
| Id | Enter | Exit | Used for |
|---|---|---|---|
| `push` | x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12 | interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth | default route → route |
| `fade-through` | outgoing opacity 1 → 0 in 140 ms, then incoming 0 → 1 + scale 0.98 → 1 in 220 ms | same, no slide | bottom-bar tab roots (Home, Explore, Chats, Campus) |
| `sheet` | y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent | drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit | kind = sheet, menus, pickers, comments, create menu |
| `modal` | scale 0.94 → 1 + opacity · SP.snappy · scrim 0 → 0.40 | scale 1 → 0.97 + opacity 0 · 160 ms | alerts, confirms, permission prompts, terms |
| `viewer-morph` | source ring/thumbnail → full screen (shared element) · 360 ms EASE.ios · black bg 0 → 1 in 240 ms | drag-down 120 px scales 1 → 0.9, radius 0 → 28, returns to source · 300 ms | Moments, Notice stories, Clips, photo viewer |
| `flow-step` | x: 24% → 0 + opacity 0 → 1 · 280 ms EASE.standard · progress bar width tweens 320 ms | mirror (x: −24%) | sign-up steps, Fill-my-feed 1–4, onboarding slides, forms with N of M |
| `state-swap` | in place: old content opacity → 0 (120 ms), new content 0 → 1 + y 6 → 0 (200 ms). Height animates with layout, SP.smooth | same | loading / empty / error / success states of the same route |
| `camera-up` | sheet-large from the bottom, no tab bar, viewfinder fades in after 120 ms | drag-down or ✕, 260 ms | camera and capture screens |
| `system-takeover` | opacity 0 → 1 · 240 ms. No slide, no illustration loops | opacity → 0 · 180 ms | maintenance, update required, suspended, session ended, terms changed |
| `gesture-driven` | tracked 1:1 with the finger; release uses SP.smooth with velocity carry-over | reverse gesture | screens reached by a gesture (pull-up jump, swipe-back, drag reveal) |
| `in-place` | no navigation. A component variant: change with 200 ms cross-fade or layout spring | none | variant and reference frames |
| `splash` | Tether logo draws 0 → 1 in 720 ms, hold ≤ 700 ms max total, emerald circle expands to reveal the next screen 420 ms | — | cold start only |

## GSU signature motions
| Name | One line | Pattern ids |
|---|---|---|
| **Tether** | A line draws itself between two points. The brand mark, pull-to-refresh, Connect, loading. | `splash`, `pull`, `follow-tether` |
| **Stamp** | Official success slams in with a ripple: scale 1.35 → 1, rotate −8° → 0. Never confetti. | `stamp` |
| **Veil** | Identity blurs away, never slides: Anonymous mode. | `veil` |
| **Ember** | The streak flame: idle flicker, pop and sparks at 7 / 30 / 100. | `ember` |
| **Spark** | The like: heart + campus-colour dots. | `spark-like` |
| **Pass flip** | Identity cards and tickets are physical: drag to flip, tilt follows finger. | `passflip` |
| **Gold ring** | Official notices pulse gold every 2.4 s. | `ring` |
| **Shutter-to-tray** | Captures fly into the draft tray so you know they are saved. | `shutter` |

## Reduced motion (global)
Remove: travel, scale, parallax, rotation, particles, loops, shake. Keep: opacity, colour, progress width (jump). Use `<MotionConfig reducedMotion="user">` plus the CSS media query in `motion.css`. Each pattern lists its own twin.

## Performance budget
- Animate `transform` and `opacity` only on scrolling content.
- Max 3 simultaneous looping animations on screen. Max 30 particles.
- Promote (`will-change: transform`) only during an animation, remove after.
- Frame budget 16.6 ms; record on a mid-range Android and check no frame > 20 ms.
- Preload the next Clip / next story image; never show a spinner between pages.
