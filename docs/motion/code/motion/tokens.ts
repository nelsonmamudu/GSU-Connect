/**
 * GSU Connect · Motion tokens (single source of truth)
 * Units: seconds for durations (framer-motion / `motion` convention), px for distances.
 * Build from these. Never hard-code a duration, curve or spring in a screen.
 */

/** Durations (seconds). Pick by distance travelled, not by taste. */
export const DUR = {
  instant: 0.08, // press feedback, tint
  quick: 0.14, //  toggles, chip colour, small fades
  base: 0.22, //   most enters/exits, small movement (<48px)
  smooth: 0.32, // large movement, sheets, push
  calm: 0.48, //   hero reveals, charts drawing, rings
  hero: 0.72, //   splash / first-time reveals only
} as const;

/** Cubic-bezier curves for tweens (anything that is NOT finger-driven). */
type Bez = [number, number, number, number];
export const EASE: Record<"standard" | "enter" | "exit" | "ios" | "linear", Bez> = {
  standard: [0.2, 0, 0, 1], //   things moving on screen
  enter: [0.05, 0.7, 0.1, 1], // things arriving (decelerate hard)
  exit: [0.3, 0, 0.8, 0.15], //  things leaving (accelerate)
  ios: [0.32, 0.72, 0, 1], //    push / sheet follow-through curve
  linear: [0, 0, 1, 1], //       progress bars, shimmer, rotation loops only
};

/** Springs (finger-driven or "alive" things). stiffness / damping, mass = 1. */
export const SP = {
  tap: { type: "spring", stiffness: 700, damping: 40 }, //    press feedback, toggles. No overshoot.
  snappy: { type: "spring", stiffness: 520, damping: 34 }, //  default for UI. ~2% overshoot.
  smooth: { type: "spring", stiffness: 300, damping: 32 }, //  sheets, cards, big surfaces. No overshoot.
  gentle: { type: "spring", stiffness: 170, damping: 24 }, //  ambient, large objects, parallax.
  bouncy: { type: "spring", stiffness: 420, damping: 16 }, //  celebrations ONLY (like, streak, badge).
  rubber: { type: "spring", stiffness: 600, damping: 45 }, //  snap-back after rubber-band.
} as const;

/** Gesture thresholds. Same numbers on every screen. */
export const GESTURE = {
  pressScale: 0.97, //          buttons and cards
  pressScaleSmall: 0.92, //     icons, chips, reaction emoji
  longPressMs: 350, //          reactions / context menu
  radialPressMs: 450, //        radial quick actions
  doubleTapMs: 280, //          like
  swipeReveal: 24, //           px before the action icon appears
  swipeCommit: 72, //           px to arm an action (icon scale pops, haptic tick)
  swipeCommitFrac: 0.4, //      or 40% of the row width
  swipeVelocity: 600, //        px/s flick commits regardless of distance
  sheetDismissFrac: 0.35, //    drag past 35% of sheet height closes
  sheetDismissVelocity: 800, // px/s flick closes
  pullTrigger: 84, //           px to arm refresh
  pullMax: 140, //              px max visual stretch
  pullResistance: 0.5, //       finger px → content px
  viewerDismiss: 120, //        px drag-down to close a full-screen viewer
  edgeBack: 24, //              px edge zone for interactive back swipe
  storyMs: 5000, //             default segment length (photos)
  toastMs: 3000, //             toast visible time (6000 with an action)
} as const;

/** Stagger rules. Total stagger budget never exceeds 320 ms. */
export const STAGGER = {
  list: 0.04, //  rows
  grid: 0.024, // tiles / emoji
  cap: 8, //      animate at most 8 items, the rest appear instantly
} as const;

/** Haptics (iOS UIFeedbackGenerator / Android HapticFeedbackConstants). */
export const HAPTIC = {
  selection: "selection · tab change, picker tick, chip select",
  light: "impact light · like, toggle, send",
  medium: "impact medium · long-press recognised, swipe armed",
  rigid: "impact rigid · sheet snaps to detent, pull armed",
  success: "notification success · check-in, approved, streak milestone",
  warning: "notification warning · wrong code, validation error",
  error: "notification error · failed payment/upload (rare)",
} as const;

/** Motion tiers. Each chapter has one. The tier caps what is allowed. */
export const TIERS = {
  expressive: {
    label: "Expressive",
    allow: "bouncy spring, particles, confetti (1 per milestone), looping illustrations",
    spring: "snappy / bouncy",
    maxMs: 720,
  },
  standard: {
    label: "Standard",
    allow: "snappy + smooth springs, micro-bounce on like/confirm only, no particles except Spark",
    spring: "snappy / smooth",
    maxMs: 480,
  },
  soft: {
    label: "Soft (Anonymous)",
    allow: "blur-in Veil, slow fades 320–480 ms, smooth spring only. No bounce, no particles on cards.",
    spring: "smooth / gentle",
    maxMs: 480,
  },
  quiet: {
    label: "Quiet",
    allow: "fades and short slides 140–220 ms, tap spring only, charts draw once",
    spring: "tap",
    maxMs: 320,
  },
  still: {
    label: "Still (safety)",
    allow: "opacity only, 180 ms. No movement, no bounce, no shake, no confetti.",
    spring: "none",
    maxMs: 180,
  },
} as const;

export const COLOR = {
  acc: "#00875a",
  accDark: "#2bd68c",
  gold: "#f5a300",
  pink: "#ff2d55",
  indigo: "#5856d6",
  blue: "#007aff",
  orange: "#ff9500",
  purple: "#af52de",
  teal: "#19a7b8",
} as const;

/** Page transitions. Used by every screen via its `enter` / `exit` recipe. */
export const TRANSITIONS = [
  { id: "push", enter: "x: 100% → 0 · 340 ms · EASE.ios · outgoing page x: 0 → −30% + dim 0 → 0.12", exit: "interactive edge-swipe (24 px zone) follows the finger; release uses SP.smooth", use: "default route → route" },
  { id: "fade-through", enter: "outgoing opacity 1 → 0 in 140 ms, then incoming 0 → 1 + scale 0.98 → 1 in 220 ms", exit: "same, no slide", use: "bottom-bar tab roots (Home, Explore, Chats, Campus)" },
  { id: "sheet", enter: "y: 100% → detent · SP.smooth · scrim 0 → 0.35 · haptic rigid at detent", exit: "drag > 35% height or flick > 800 px/s, or scrim tap · 220 ms EASE.exit", use: "kind = sheet, menus, pickers, comments, create menu" },
  { id: "modal", enter: "scale 0.94 → 1 + opacity · SP.snappy · scrim 0 → 0.40", exit: "scale 1 → 0.97 + opacity 0 · 160 ms", use: "alerts, confirms, permission prompts, terms" },
  { id: "viewer-morph", enter: "source ring/thumbnail → full screen (shared element) · 360 ms EASE.ios · black bg 0 → 1 in 240 ms", exit: "drag-down 120 px scales 1 → 0.9, radius 0 → 28, returns to source · 300 ms", use: "Moments, Notice stories, Clips, photo viewer" },
  { id: "flow-step", enter: "x: 24% → 0 + opacity 0 → 1 · 280 ms EASE.standard · progress bar width tweens 320 ms", exit: "mirror (x: −24%)", use: "sign-up steps, Fill-my-feed 1–4, onboarding slides, forms with N of M" },
  { id: "state-swap", enter: "in place: old content opacity → 0 (120 ms), new content 0 → 1 + y 6 → 0 (200 ms). Height animates with layout, SP.smooth", exit: "same", use: "loading / empty / error / success states of the same route" },
  { id: "camera-up", enter: "sheet-large from the bottom, no tab bar, viewfinder fades in after 120 ms", exit: "drag-down or ✕, 260 ms", use: "camera and capture screens" },
  { id: "system-takeover", enter: "opacity 0 → 1 · 240 ms. No slide, no illustration loops", exit: "opacity → 0 · 180 ms", use: "maintenance, update required, suspended, session ended, terms changed" },
  { id: "gesture-driven", enter: "tracked 1:1 with the finger; release uses SP.smooth with velocity carry-over", exit: "reverse gesture", use: "screens reached by a gesture (pull-up jump, swipe-back, drag reveal)" },
  { id: "in-place", enter: "no navigation. A component variant: change with 200 ms cross-fade or layout spring", exit: "none", use: "variant and reference frames" },
  { id: "splash", enter: "Tether logo draws 0 → 1 in 720 ms, hold ≤ 700 ms max total, emerald circle expands to reveal the next screen 420 ms", exit: "—", use: "cold start only" },
] as const;
